"""CounterBrief local, single-user server."""

import csv
import math
import os
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent

SPEED = float(os.environ.get("SPEED_KMH", "20"))
if not 0 < SPEED < math.inf:
    raise ValueError("SPEED_KMH must be positive and finite")
VISIT = 15
ALIASES = dict(
    madras="chennai",
    mdu="madurai",
    cbe="coimbatore",
    tanjore="thanjavur",
    nellai="tirunelveli",
    tiruchirappalli="trichy",
    tiruppur="tirupur",
)


def town(s):
    key = " ".join(s.lower().split())
    return ALIASES.get(key, key)


def legacy(s):
    return (
        datetime.strptime(s, "%d/%m/%Y" if "/" in s else "%Y-%m-%d").date().isoformat()
    )


def coords(a, b):
    try:
        a, b = float(a), float(b)
        if abs(a) <= 90 and abs(b) <= 180 and (a or b):
            return a, b
    except (TypeError, ValueError):
        pass


def rows(name):
    with (ROOT / "data" / (name + ".csv")).open(encoding="utf-8-sig", newline="") as f:
        yield from csv.DictReader(f)


bdms = {r["BDM Code"]: [r["Name"], r["Territory"]] for r in rows("bdms")}
shops = {
    r["Outlet Code"]: dict(
        name=r["Outlet Name"],
        kind=r["Type"],
        town=town(r["Town"]),
        status=r["Status"].strip().title() or "Unknown",
        xy=coords(r["Latitude"], r["Longitude"]),
        history=[],
        bills={},
    )
    for r in rows("outlets")
}
months = set()
for r in rows("billing-monthly"):
    months.add(r["Month"])
    shops[r["Outlet Code"]]["bills"][r["Month"]] = [int(r["Units"]), int(r["Value"])]
months = sorted(months)
for r in rows("visit-log"):
    shops[r["Outlet Code"]]["history"].append(
        dict(
            id=r["Visit ID"],
            bdm=r["BDM Code"],
            day=legacy(r["Visit Date"]),
            time=r["Check In"],
            duration=r["Duration (mins)"] or None,
            purpose=r["Purpose"],
            note=r["Remarks"],
        )
    )
for outlet in shops.values():
    outlet["history"].sort(key=lambda v: (v["day"], v["time"]), reverse=True)


import hashlib
import re
from collections import Counter
from difflib import SequenceMatcher
from functools import lru_cache

sources = {
    file: list(rows(file))
    for file in ("bdms", "outlets", "billing-monthly", "visit-log")
}
counts = {k: len(v) for k, v in sources.items()}
if (
    list(counts.values()) != [12, 820, 2142, 5904]
    or len(shops) != 820
    or len(bdms) != 12
):
    raise ValueError("Unexpected snapshot counts or duplicate master keys")
if sum(len(o["bills"]) for o in shops.values()) != 2142:
    raise ValueError("Duplicate outlet-month")
fingerprint = hashlib.sha256(
    b"".join((ROOT / "data" / f"{k}.csv").read_bytes() for k in sources)
).hexdigest()
raw = {}
for file, entries in sources.items():
    for r in entries:
        key = r.get("Visit ID") or (
            r["Outlet Code"] + "@" + r["Month"]
            if "Month" in r
            else r.get("Outlet Code") or r["BDM Code"]
        )
        if key in raw:
            raise ValueError("Repeated source key")
        raw[key] = r
for k, o in shops.items():
    r = raw[k]
    phone = re.sub(r"\D", "", r["Phone"])
    if len(phone) == 12 and phone.startswith("91"):
        phone = phone[2:]
    credit = r["Credit Days"].split(" ")[0]
    o.update(
        owner=r["Owner Name"],
        phone=phone if re.fullmatch("[6-9][0-9]{9}", phone) else "",
        credit=int(credit) if credit.isdigit() else credit or None,
        candidates=[],
    )
    if not any(o["town"] == town(t) for _, t in bdms.values()):
        raise ValueError("Unassigned town")


@lru_cache(maxsize=50000)
def distance(a, b):
    x, y, u, v = map(math.radians, (*shops[a]["xy"], *shops[b]["xy"]))
    h = (
        math.sin((x - u) / 2) ** 2
        + math.cos(x) * math.cos(u) * math.sin((y - v) / 2) ** 2
    )
    return 12742 * math.asin(math.sqrt(min(1, h)))


def normalized(s):
    return re.sub(r"[^a-z0-9]", "", s.lower().replace("branch", ""))


pairs = []
for a, x in shops.items():
    for b, y in shops.items():
        if a >= b or x["town"] != y["town"]:
            continue
        d = distance(a, b) if x["xy"] and y["xy"] else None
        phone = bool(x["phone"] and x["phone"] == y["phone"])
        owner = bool(x["owner"] and normalized(x["owner"]) == normalized(y["owner"]))
        if not (phone or owner or (d is not None and d <= 0.075)):
            continue
        similar = (
            SequenceMatcher(None, normalized(x["name"]), normalized(y["name"])).ratio()
            >= 0.83
        )
        if (d is None or d > 0.075) and not (similar and (phone or owner)):
            continue
        reasons = [
            label
            for flag, label in [
                (d == 0, "Shared coordinates"),
                (d and d <= 0.075, "Within 75 m"),
                (similar, "Similar name"),
                (owner, "Same owner name"),
                (phone, "Same phone"),
            ]
            if flag
        ]
        for obj, key in [(x, b), (y, a)]:
            obj["candidates"].append(dict(code=key, reasons=reasons))
        pairs.append((a, b, similar and (owner or phone)))
quality = {
    "Missing durations": sum(not r["Duration (mins)"] for r in sources["visit-log"]),
    "Missing outlet phones": sum(not r["Phone"].strip() for r in sources["outlets"]),
    "Missing statuses": sum(o["status"] == "Unknown" for o in shops.values()),
    "Town aliases resolved": sum(
        r["Town"].strip().lower() in ALIASES for r in sources["outlets"]
    ),
    "Shared coordinate clusters": sum(
        n > 1 for n in Counter(o["xy"] for o in shops.values() if o["xy"]).values()
    ),
    "Possible duplicate pairs": sum(int(flag) for _, _, flag in pairs),
    "Missing or invalid coordinates": sum(not o["xy"] for o in shops.values()),
    "No billing rows": sum(not o["bills"] for o in shops.values()),
    "Zero unit rows": sum(int(r["Units"]) == 0 for r in sources["billing-monthly"]),
    "Negative unit rows": sum(int(r["Units"]) < 0 for r in sources["billing-monthly"]),
    "Recorded outlet-months (%)": round(
        100 * counts["billing-monthly"] / (len(shops) * len(months)), 1
    ),
}
