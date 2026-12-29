"""Exercise the planner extension with isolated SQLite state."""

import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import app
import intelligence
import storage


class Intelligence(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        db = patch.object(storage, "DB", str(Path(temp.name) / "demo.sqlite"))
        db.start()
        self.addCleanup(db.stop)
        storage.init()

    def call(self, path="/twin", **payload):
        return app.api(path, {"bdm": "BDM002", **payload})

    def test_auto_across_territories(self):
        for bdm in app.bdms:
            with self.subTest(bdm=bdm):
                result = self.call("/plan", bdm=bdm, method="Auto")
                self.assertEqual(len(result["comparisons"]), 3)
                self.assertEqual(
                    result["points"], max(x["points"] for x in result["comparisons"])
                )
                self.assertLessEqual(result["total"], 90)
                self.assertEqual(result["violations"], 0)

    def test_frontier_reproduces_every_preview(self):
        result = self.call()
        self.assertEqual(result["winner"], "Beam")
        self.assertEqual(result["query"]["rows"], 820)
        self.assertEqual(result["query"]["matched"], 67)
        self.assertIn("ix_town", " ".join(result["query"]["plan"]))
        prev = 0
        points = -1
        for choice in result["choices"]:
            self.assertGreater(choice["total"], prev)
            self.assertGreater(choice["points"], points)
            prev, points = choice["total"], choice["points"]
            preview = self.call("/plan", method=choice["method"], limit=choice["limit"])
            self.assertEqual(preview["route"], choice["route"])
        self.assertEqual((prev, points), (77, 108.6))

    def test_sampled_dominance(self):
        rows = [
            dict(total=t, points=p, travel=0, route=["X"])
            for t, p in [(2, 9), (2, 10), (3, 10), (4, 8), (5, 11)]
        ]
        self.assertEqual(intelligence.frontier(rows), [rows[1], rows[-1]])

    def test_read_only_and_repeatable(self):
        before = self.call("/state")
        a = self.call()["choices"][-1]
        b = self.call()["choices"][-1]
        for key in ["success", "ontime", "p90", "timeline", "contacts"]:
            self.assertEqual(a[key], b[key])
        self.assertEqual((a["ontime"], a["p90"], a["success"]), (57.3, 96, 24.1))
        self.assertEqual(self.call("/state")["route"], before["route"])
        db = storage.connect()
        self.addCleanup(db.close)
        for table in ("beats", "visits", "tasks", "capture"):
            self.assertEqual(
                db.execute("SELECT COUNT(*) FROM " + table).fetchone()[0], 0
            )

    def test_extremes_and_pins(self):
        rows = self.call(delay=0, extra=0, absent=0, pins=["OA0812"], skip=["OA0728"])[
            "choices"
        ]
        for x in rows:
            self.assertEqual(x["success"], 100)
            self.assertEqual(x["p90"], x["total"])
            self.assertIn("OA0812", x["route"])
            self.assertNotIn("OA0728", x["route"])
            self.assertAlmostEqual(
                x["timeline"][-1]["depart"],
                x["travel"] + 15 * len(x["route"]),
                delta=0.11,
            )
        for x in self.call(absent=100)["choices"]:
            self.assertEqual((x["contacts"], x["success"]), (0, 0))

    def test_invalid_and_infeasible(self):
        for params in [
            dict(extra=-1),
            dict(absent=101),
            dict(delay="nan"),
            dict(extra=1.5),
            dict(budget=0),
            dict(budget=1, pins=["OA0812"]),
        ]:
            with self.assertRaises(ValueError):
                self.call(**params)
        self.assertIn(
            "conflict", self.call("/plan", budget=1, pins=["OA0812"], method="Auto")
        )

    def test_persist_auto_on_restart(self):
        chosen = self.call("/accept", method="Auto", pins=["OA0812"])
        storage.init()
        saved = self.call("/state")
        self.assertEqual(saved["route"], chosen["route"])
        self.assertEqual(saved["cfg"]["method"], "Auto")
        self.assertIn("OA0812", saved["route"])
