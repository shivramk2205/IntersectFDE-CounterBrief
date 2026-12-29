"""Probe only a disposable review environment. Invoked by GitHub Actions."""

import json
import os
import sys
from time import monotonic, sleep
from urllib.request import Request, urlopen

BASE = os.environ.get("URL", "http://127.0.0.1:8000")
EXPECTED = {"bdms": 12, "outlets": 820, "billing-monthly": 2142, "visit-log": 5904}
BRANCH = "OA0812"


def request(path, payload=None):
    data = (
        None if payload is None else json.dumps({"bdm": "BDM002", **payload}).encode()
    )
    with urlopen(
        Request(BASE + path, data, {"Content-Type": "application/json"}), timeout=6
    ) as r:
        assert r.status == 200
        body = r.read()
        return (
            json.loads(body)
            if r.headers.get_content_type() == "application/json"
            else body
        )


def ready(limit):
    end = monotonic() + limit
    while True:
        try:
            health = request("/health")
            assert (
                health["ok"]
                and health["snapshot"] == EXPECTED
                and health["modelLoaded"]
            )
            assert b"CounterBrief" in request("/") and b"function" in request("/app.js")
            assert request("/style.css") and request("/inter.woff2")
            state = request("/state", {})
            assert len(state["area"]) == 67 and not state["configured"]
            assert state["area"][BRANCH]["risk"]["drivers"]
            print("Ready", json.dumps(health))
            return state
        except OSError:
            if monotonic() > end:
                raise
            sleep(0.5)


def verify(stage):
    s = ready(60)
    o = s["area"][BRANCH]
    if stage == "restart":
        assert len(o["visits"]) == 1 and len(o["tasks"]) == 1
        assert o["tasks"][0]["action"] == "CI persistence check"
        assert not s["area"]["OA0169"]["visits"]
        print("Restart preserved one visit and one commitment")
        return
    assert stage == "seed" and not o["visits"] and not o["tasks"]
    assert o["brief"]["delta"] == [13, -3000]
    assert o["xy"] == s["area"]["OA0169"]["xy"]
    assert request("/source", {"id": "OA0812@2026-07"})["Value"] == "4512000"
    twin = request("/twin", {"budget": 90})
    assert twin["trials"] == 1000 and twin["query"]["matched"] == 67
    assert twin["winner"] == "Beam" and twin["choices"][-1]["p90"] == 96
    assert "ix_town" in " ".join(twin["query"]["plan"])
    print("Simulator, Auto, Monte Carlo, frontier and indexed territory lookup passed")
    for method in ("Nearest", "Greedy", "Beam", "Auto"):
        p = request("/plan", dict(method=method, budget=90, pins=[BRANCH]))
        assert BRANCH in p["route"] and p["total"] <= 90
    lab = request("/lab", {"budget": 120})
    assert len(lab["results"]) == 108 and all(
        x["total"] <= x["budget"] for x in lab["results"]
    )
    assert lab["evaluation"]["test"]["n"] == 329
    payload = dict(
        code=BRANCH,
        confirmed=BRANCH,
        request="release-check-0001",
        outcome="Follow-up needed",
        task=dict(action="CI persistence check", owner="Reviewer", due=s["today"]),
    )
    for _ in range(2):
        r = request("/visit", payload)
        assert len(r["area"][BRANCH]["visits"]) == 1
    print("Passed import, identity, billing, solver, evaluation and retry checks")


if __name__ == "__main__":
    verify(sys.argv[1])
