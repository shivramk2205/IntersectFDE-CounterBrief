import json
import os
import subprocess
import sys
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError
from urllib.request import Request, urlopen

import app
import catalog
import copilot
import features
import routing

BRANCH = "OA0812"
OTHER = "OA0169"


class Data(unittest.TestCase):
    def test_aliases_and_dates(self):
        for a, b in [
            ("Madras", "Chennai"),
            ("Mdu", "Madurai"),
            ("Cbe", "Coimbatore"),
            ("Tanjore", "Thanjavur"),
            ("Nellai", "Tirunelveli"),
            ("Tiruchirappalli", "Trichy"),
            ("Tiruppur", "Tirupur"),
        ]:
            self.assertEqual(app.town(" " + a.upper() + "  "), app.town(b))
        self.assertEqual(catalog.legacy("03/07/2026"), catalog.legacy("2026-07-03"))
        self.assertTrue(
            any(v["duration"] is None for o in app.shops.values() for v in o["history"])
        )

    def test_demo(self):
        o = app.shops[BRANCH]
        self.assertEqual(o["status"], "Unknown")
        self.assertEqual(o["xy"], app.shops[OTHER]["xy"])
        self.assertEqual(o["bills"]["2026-06"], [35, 4515000])
        self.assertEqual(o["bills"]["2026-07"], [48, 4512000])
        self.assertTrue(
            any(
                v["id"] == "V00674" and v["note"] == "will order next week"
                for v in o["history"]
            )
        )

    def test_sparse_and_signed(self):
        o = {"bills": {"2026-05": [3, 200]}, "history": [], "visits": []}

        def scores(item, tasks, today):
            parts = routing.priority(
                dict(item, tasks=tasks), today, routing.WEIGHTS, False
            )
            return [parts[k] for k in ("Due", "Decline", "Reactivate")]

        self.assertEqual(scores(o, [], "2026-12-01"), [0, 0, 20])
        self.assertNotIn("2026-07", o["bills"])
        o["bills"].update({"2026-06": [0, 0], "2026-07": [-1, -100]})
        t = dict(done=None, due="2026-11-30")
        self.assertEqual(scores(o, [t], "2026-12-01"), [60, 0, 20])
        t["done"] = "2026-12-01"
        self.assertEqual(scores(o, [t], "2026-12-01"), [0, 0, 20])
        for xy in [("", ""), ("nan", 40), (93, 10), (0, 0), (2, -185)]:
            self.assertIsNone(catalog.coords(*xy))

    def test_boundary_and_status(self):
        area = {k: dict(app.shops[k], scores=[0, 30, 0]) for k in (OTHER, BRANCH)}
        p = dict(start=OTHER, budget=15)
        self.assertEqual(app.plan(area, p)["route"], [BRANCH])
        self.assertEqual(app.plan(area, dict(p, budget=14))["route"], [])
        self.assertEqual(
            app.plan(area, dict(p, budget=14, pins=[BRANCH]))["conflict"], 15
        )
        for status in ["Hold", "Inactive"]:
            area[BRANCH]["status"] = status
            self.assertEqual(app.plan(area, p)["route"], [])
        self.assertEqual(app.plan(area, dict(p, pins=[BRANCH]))["route"], [BRANCH])


class Server(unittest.TestCase):
    def start(self):
        self.proc = subprocess.Popen(
            [sys.executable, "app.py"],
            stdout=subprocess.PIPE,
            text=True,
            env=dict(os.environ, PORT="0", COUNTERBRIEF_DB=self.db, SPEED_KMH="20"),
        )
        self.url = self.proc.stdout.readline().strip().split()[-1]

    def stop(self):
        self.proc.terminate()
        self.proc.wait(timeout=5)
        self.proc.stdout.close()

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.db = str(Path(folder.name) / "test.sqlite")
        self.start()
        self.addCleanup(self.stop)

    def post(self, path="/plan", **kw):
        payload = json.dumps({"bdm": "BDM002", **kw}).encode()
        with urlopen(
            Request(self.url + path, payload, {"Content-Type": "application/json"}),
            timeout=5,
        ) as r:
            return json.load(r)

    def test_territories_and_insertion(self):
        seen = []
        for bdm in app.bdms:
            p = self.post(bdm=bdm)
            seen.extend(p["area"])
            self.assertLessEqual(len(p["route"]), 5)
            self.assertLessEqual(p["total"], 90)
            for k in p["route"]:
                self.assertTrue(p["area"][k]["xy"])
                self.assertNotIn(p["area"][k]["status"], ["Hold", "Inactive"])
        self.assertEqual(sorted(seen), sorted(app.shops))
        p = self.post()
        self.assertEqual(p["route"], ["OA0728", "OA0215", "OA0673", "OA0772"])
        self.assertIn(BRANCH, p["area"])
        new = self.post(pins=[BRANCH], skip=["OA0728"])
        self.assertIn(BRANCH, new["route"])
        self.assertNotIn("OA0728", new["route"])
        self.assertEqual(self.post(budget=1)["route"], [])

    def test_transaction_restart_and_quick_outcome(self):
        task = dict(
            action="Review order", owner="Prakash M", due=date.today().isoformat()
        )
        p = dict(
            request="test-request-01",
            code=BRANCH,
            confirmed=BRANCH,
            outcome="Visit notes",
            task=task,
            answers={"Next?": "Call"},
        )
        for bad in [dict(p, confirmed=OTHER), dict(p, task=dict(task, owner=" "))]:
            with self.assertRaises(HTTPError) as err:
                self.post("/visit", **bad)
            self.assertEqual(err.exception.code, 400)
            err.exception.close()
        self.assertEqual(self.post()["area"][BRANCH]["visits"], [])
        self.post("/visit", **p)
        self.stop()
        self.start()
        area = self.post()["area"]
        self.assertEqual(area[OTHER]["visits"], [])
        self.assertEqual(area[BRANCH]["visits"][0]["confirmation"], "Self-confirmed")
        saved = area[BRANCH]["tasks"][0]
        self.assertEqual(saved["action"], task["action"])
        self.post("/complete", code=BRANCH, id=saved["id"])
        for outcome in ["Shop closed", "Owner unavailable"]:
            self.post(
                "/visit",
                request="test-" + outcome,
                code=BRANCH,
                confirmed=BRANCH,
                outcome=outcome,
            )
        self.stop()
        self.start()
        o = self.post()["area"][BRANCH]
        self.assertTrue(o["tasks"][0]["done"])
        self.assertEqual(len(o["visits"]), 3)
        self.assertEqual(o["visits"][0]["answers"], "{}")

    def test_compatible_outcomes(self):
        payload = dict(
            code=BRANCH,
            confirmed=BRANCH,
            request="multi-outcome",
            secondary=["Issue escalated"],
        )
        with self.assertRaises(HTTPError) as error:
            self.post("/visit", outcome="Shop closed", **payload)
        error.exception.close()
        state = self.post("/visit", outcome="Order discussed", **payload)
        self.assertEqual(
            state["area"][BRANCH]["visits"][0]["outcome"],
            "Order discussed · Issue escalated",
        )

    def test_retry_and_adaptation(self):
        before = self.post("/accept", pins=[BRANCH])
        p = dict(
            code=BRANCH,
            confirmed=BRANCH,
            outcome="Shop closed",
            elapsed=2,
            request="retry-0001",
        )
        first = self.post("/visit", **p)
        retry = self.post("/visit", **p)
        self.assertEqual(len(retry["area"][BRANCH]["visits"]), 1)
        self.assertLess(first["cfg"]["budget"], before["cfg"]["budget"])
        self.assertEqual(first["cfg"], retry["cfg"])
        self.assertNotIn(BRANCH, retry["route"])
        self.assertEqual(self.post("/state")["cfg"]["start"], BRANCH)

    def test_due_and_actions(self):
        p = self.post(
            "/visit",
            code=BRANCH,
            confirmed=BRANCH,
            request="test-due",
            outcome="Follow-up needed",
            task=dict(action="Call", owner="P", due=date.today().isoformat()),
        )
        self.assertEqual(p["area"][BRANCH]["scores"]["Due"], 60)
        for op, points in [("complete", 0), ("reopen", 60), ("reschedule", 0)]:
            p = self.post(
                "/task",
                id=1,
                op=op,
                code=BRANCH,
                due=(date.today() + timedelta(days=1)).isoformat(),
            )
            self.assertEqual(p["area"][BRANCH]["scores"]["Due"], points)
        with self.assertRaises(HTTPError) as err:
            self.post("/task", id=1, op="complete", code=OTHER)
        err.exception.close()

    def test_lab_feasibility(self):
        r = self.post("/lab", budget=24)["results"]
        self.assertEqual(len(r), 108)
        self.assertTrue(
            all(not x["violations"] and x["total"] <= x["budget"] for x in r)
        )

    def test_source_and_plan_instruction(self):
        self.assertEqual(self.post("/source", id=BRANCH + "@2026-07")["Units"], "48")
        p = self.post(instruction="Pin OA0812 for 2 hours")
        self.assertIn(BRANCH, p["route"])
        self.assertEqual(p["cfg"]["budget"], 120)
        self.assertFalse(self.post("/state")["cfg"]["pins"])


class Evidence(unittest.TestCase):
    def test_snapshot(self):
        self.assertEqual(list(catalog.counts.values()), [12, 820, 2142, 5904])
        self.assertEqual(catalog.quality["Missing durations"], 811)
        self.assertEqual(catalog.quality["Shared coordinate clusters"], 20)
        self.assertEqual(
            sum(
                r["Town"].strip().lower() == "madurai"
                for r in catalog.sources["outlets"]
            ),
            51,
        )
        self.assertEqual(sum(o["town"] == "madurai" for o in app.shops.values()), 67)

    def test_no_future_leakage(self):
        bills = app.shops[BRANCH]["bills"]
        self.assertEqual(
            features.features(bills, 4),
            features.features(dict(bills, **{"2026-07": [-50, 0]}), 4),
        )
        self.assertEqual(features.features(bills, 4)[:2], [35, 4515000])
        self.assertIsNone(features.features({}, 5))
        self.assertEqual(len(list(features.sample(4))), 329)
        self.assertEqual(sum(y for k, x, y in features.sample(4)), 50)
        self.assertEqual(catalog.fingerprint, app.evaluation["fingerprint"])

    def test_checklists(self):
        for k, o in app.shops.items():
            e = copilot.conversation(k, dict(o, tasks=[]))
            self.assertTrue(1 <= len(e["prompts"]) <= 5)
            self.assertTrue(all(catalog.raw[r]["Outlet Code"] == k for r in e["refs"]))
        self.assertIn(OTHER, [v["code"] for v in app.shops[BRANCH]["candidates"]])

    def test_invalid_llm_output(self):
        o = dict(app.shops[BRANCH], tasks=[])
        e = copilot.conversation(BRANCH, o)
        base = dict(code=BRANCH, refs=e["refs"], order=list(range(5)))
        for bad in [
            dict(base, code=OTHER),
            dict(base, refs=["V00001"]),
            dict(base, order=[0] * 5),
            dict(base, order=[0, 1, 2, 3, 4, 5]),
            dict(base, claim="Balance due 5000"),
        ]:
            with self.assertRaises(ValueError):
                copilot.validate(bad, e)
        with patch.dict(os.environ, {}, clear=True):
            self.assertEqual(copilot.prepare(BRANCH, o)["mode"], "Local rules")
        with (
            patch.dict(
                os.environ,
                dict(LLM_PROVIDER="openai", LLM_API_KEY="dummy", LLM_MODEL="dummy"),
            ),
            patch("copilot.urlopen", side_effect=TimeoutError),
        ):
            self.assertIn("fallback", copilot.prepare(BRANCH, o)["mode"])

    def test_provider_success(self):
        import io

        o = dict(app.shops[BRANCH], tasks=[])
        e = copilot.conversation(BRANCH, o)
        content = json.dumps(dict(code=BRANCH, refs=e["refs"], order=[4, 3, 2, 1, 0]))
        response = io.BytesIO(
            json.dumps(dict(choices=[dict(message=dict(content=content))])).encode()
        )
        with (
            patch.dict(
                os.environ,
                dict(LLM_PROVIDER="openai", LLM_API_KEY="dummy", LLM_MODEL="dummy"),
            ),
            patch("copilot.urlopen", return_value=response) as call,
        ):
            self.assertEqual(copilot.prepare(BRANCH, o)["prompts"], e["prompts"][::-1])
            self.assertNotIn(o["phone"], call.call_args.args[0].data.decode())

    def test_extraction(self):
        d = copilot.draft(
            "Owner wants 5 units, asked for better margin. I promised to call on Friday.",
            "Prakash M",
            date(2026, 12, 29),
        )
        self.assertEqual(
            (d["units"], d["owner"], d["due"]), ("5", "Prakash M", "2027-01-01")
        )
        self.assertTrue(d["missing"])
        self.assertFalse(copilot.draft("Needs support", "P", date.today())["due"])

    def test_spoken_quantity(self):
        result = copilot.draft(
            "The owner requested five units and asked for a better margin. I promised to check with the distributor and call him on Friday.",
            "Prakash M",
            date(2026, 12, 29),
        )
        self.assertEqual(result["units"], "5")
        self.assertEqual(result["due"], "2027-01-01")
        self.assertIn("margin", result["blocker"])

    def test_solvers(self):
        area = {
            k: dict(o, scores=[5])
            for k, o in app.shops.items()
            if o["town"] == "madurai"
        }
        for method in routing.METHODS:
            for budget in (0, 14, 15, 37, 60, 120):
                cfg = routing.options(
                    area, dict(start=OTHER, pins=[BRANCH], method=method, budget=budget)
                )
                result = routing.solve(area, cfg)
                self.assertLessEqual(result["total"], budget)
                self.assertEqual(result["route"], routing.solve(area, cfg)["route"])
                if budget >= 15:
                    self.assertIn(BRANCH, result["route"])
                else:
                    self.assertEqual(result["conflict"], 15)
