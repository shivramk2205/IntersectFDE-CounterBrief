"""Read-only tools. A provider can select reviewed prompts, never author facts or write."""

import json
import os
import re
from datetime import timedelta
from urllib.request import Request, urlopen

from catalog import ROOT, months, raw
from routing import require, solve

templates = json.loads((ROOT / "templates.json").read_text())
if not all(1 <= len(x) <= 5 for x in templates.values()):
    raise ValueError("Use one to five questions per template.")


def money(n):
    s = str(abs(n))
    tail = s[-3:]
    s = s[:-3]
    while s:
        tail = s[-2:] + "," + tail
        s = s[:-2]
    return "₹" + tail


def research(code, o):
    a, b = [o["bills"].get(m) for m in months[-2:]]
    refs = (
        [code]
        + [code + "@" + m for m in months if m in o["bills"]]
        + [v["id"] for v in o["history"][:3]]
    )
    require(all(raw[r]["Outlet Code"] == code for r in refs))
    return dict(
        code=code,
        refs=refs,
        delta=[b[0] - a[0], b[1] - a[1]] if a and b else None,
        missing=[m for m in months if m not in o["bills"]],
        open=[t["id"] for t in o["tasks"] if not t["done"]],
    )


def conversation(code, o):
    e = research(code, o)
    q = templates[o["kind"]].copy()
    change = "A month is missing. Check the billing record before comparing."
    if e["delta"] is not None:
        u, v = e["delta"]
        change = f"July vs June · {u:+d} units · {'−' if v < 0 else '+' if v else ''}{money(v)} billed."
        if u > 0 and v < 0:
            q[0] = (
                f"You billed {u} more units in July while billed value fell by {money(v)}. What changed in product mix or pricing?"
            )
        else:
            q[0] = change + " What drove that result?"
    else:
        q[0] = "Can we clarify the missing billing records?"
    return dict(**e, change=change, prompts=q, mode="Local rules")


def configured():
    return os.getenv("LLM_PROVIDER", "").lower() in (
        "openai",
        "openai-compatible",
    ) and bool(os.getenv("LLM_API_KEY") and os.getenv("LLM_MODEL"))


def validate(result, e):
    require(isinstance(result, dict) and set(result) == {"code", "refs", "order"})
    require(result["code"] == e["code"] and result["refs"] == e["refs"])
    order = result["order"]
    require(isinstance(order, list) and all(type(i) == int for i in order))
    require(sorted(order) == list(range(len(e["prompts"]))) and 1 <= len(order) <= 5)
    return [e["prompts"][i] for i in order]


def prepare(code, o):
    e = conversation(code, o)
    if not configured():
        return e
    try:
        safe = {k: e[k] for k in ("code", "refs", "delta", "missing", "prompts")}
        body = dict(
            model=os.environ["LLM_MODEL"],
            response_format={"type": "json_object"},
            messages=[
                dict(
                    role="system",
                    content="Prioritize the visit questions. Return JSON only with code and refs copied exactly and order a permutation of zero-based prompt indices.",
                ),
                dict(role="user", content=json.dumps(safe)),
            ],
        )
        url = os.getenv("LLM_BASE_URL", "").rstrip("/") or "https://api.openai.com/v1"
        req = Request(
            url + "/chat/completions",
            json.dumps(body).encode(),
            {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + os.environ["LLM_API_KEY"],
            },
        )
        with urlopen(req, timeout=5) as r:
            result = json.loads(json.load(r)["choices"][0]["message"]["content"])
        e["prompts"] = validate(result, e)
        e["mode"] = "LLM-ranked · evidence checked"
    except Exception:
        e["mode"] = "Local fallback · provider unavailable or response rejected"
    return e


def planning(area, cfg, request):
    text = request.lower()
    m = re.search(r"\b(\d+)\s*(hour|hr|min)", text)
    if m:
        cfg["budget"] = int(m[1]) * (60 if m[2] != "min" else 1)
        require(1 <= cfg["budget"] <= 1440)
    code = re.search(r"\boa\d{4}\b", text)
    if code:
        k = code[0].upper()
        require(
            k in area and area[k]["xy"], "Use a mapped outlet code from this territory."
        )
        cfg["pins"] = [x for x in cfg["pins"] if x != k]
        cfg["skip"] = [x for x in cfg["skip"] if x != k]
        cfg["skip" if re.search("remove|exclude|closed", text) else "pins"].append(k)
        require(len(cfg["pins"]) <= cfg["limit"], "Remove one pin first.")
    require(m or code, "Try “Pin OA0812 for 90 min” or “Remove OA0812”.")
    return solve(area, cfg)


def draft(note, owner, day):
    require(
        isinstance(note, str) and 0 < len(note.strip()) <= 2000, "Enter a short note."
    )

    def match(pattern):
        m = re.search(pattern, note, re.I)
        return m[1].strip(" .") if m else ""

    words = (
        "zero one two three four five six seven eight nine ten eleven twelve".split()
    )
    units = match(
        r"\b(\d+|" + "|".join(words) + r")\s+(?:units?|phones?|handsets?)\b"
    ).lower()
    if units in words:
        units = str(words.index(units))
    blocker = match(
        r"([^,.]*(?:margin|delay|discount|problem|stock gap|issue|blocked|pricing)[^,.]*)"
    )
    action = match(
        r"(?:promised to|will|need to|agreed to|action:)\s*([^.;]+)"
    ) or match(r"\b((?:call|send|check|review|follow up)\b[^.;]*)")
    who = (
        owner
        if re.search(r"\bI (promised|will|agreed)", note, re.I)
        else match(r"\b([A-Za-z]+) will\b")
    )
    due = match(r"\b(\d{4}-\d\d-\d\d)\b")
    missing = []
    if not due:
        when = match(
            r"\b(today|tomorrow|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b"
        ).lower()
        if when:
            days = "monday tuesday wednesday thursday friday saturday sunday".split()
            offset = {"today": 0, "tomorrow": 1}.get(when)
            if offset is None:
                offset = (days.index(when) - day.weekday()) % 7 or 7
                missing.append("Confirm the next " + when.title())
            due = (day + timedelta(days=offset)).isoformat()
    if not who or who.lower() in ("they", "he", "she", "we", "owner"):
        who = ""
        missing.append("Assign an owner")
    if not action:
        missing.append("Specify the next action")
    if not due:
        missing.append("Choose a due date")
    return dict(
        summary=note[:240],
        support=note,
        units=units,
        blocker=blocker,
        action=action,
        owner=who,
        due=due,
        missing=missing,
    )
