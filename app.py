"""CounterBrief HTTP boundary and daily beat lifecycle."""

import json
import math
import os
import sqlite3
from contextlib import closing
from datetime import date, datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import copilot
from catalog import (
    ROOT,
    bdms,
    counts,
    distance,
    months,
    quality,
    raw,
    shops,
    town,
)
from intelligence import experiment
from routing import METHODS, WEIGHTS, options, priority, require, solve
from storage import OUTCOMES, active, connect, evaluation, init, load, matched, save


def plan(area, p):
    return solve(area, options(area, p))


def persist(db, bdm, day, cfg, route):
    db.execute(
        "INSERT OR REPLACE INTO beats VALUES(?,?,?,?)",
        (bdm, day, json.dumps(cfg), json.dumps(route)),
    )


def benchmark(db, day, p):
    results = []
    for b, (_, territory) in bdms.items():
        area = load(db, town(territory), day, p.get("weights", WEIGHTS))
        for budget in sorted(set([60, 90, int(p.get("budget", 90))])):
            for name in METHODS:
                cfg = options(
                    area,
                    dict(budget=budget, method=name, weights=p.get("weights", WEIGHTS)),
                )
                results.append(
                    dict(bdm=b, budget=budget, method=name, **solve(area, cfg))
                )
    return results


def api(path, p):
    b = p["bdm"]
    require(b in bdms)
    day = date.today().isoformat()
    territory = town(bdms[b][1])
    with closing(connect()) as db, db:
        if path == "/source":
            return raw[p["id"]]
        if path == "/insights":
            return dict(area=load(db, None, day), quality=quality)
        if path == "/lab":
            options(shops, p)
            return dict(
                results=benchmark(db, day, p),
                evaluation=evaluation if matched else None,
                quality=quality,
                counts=counts,
            )
        if path == "/draft":
            return copilot.draft(p["note"], bdms[b][0], date.today())
        if path in ("/visit", "/task", "/complete", "/accept"):
            db.execute("BEGIN IMMEDIATE")
        row = db.execute(
            "SELECT * FROM beats WHERE bdm=? AND day=?", (b, day)
        ).fetchone()
        existing = json.loads(row["cfg"]) if row else {}
        area = load(db, territory, day, existing.get("weights", WEIGHTS))
        if path == "/prep":
            return copilot.prepare(p["code"], area[p["code"]])
        cfg = options(area, p if path in ("/plan", "/accept", "/twin") else existing)
        if path in ("/plan", "/accept", "/twin"):
            for o in area.values():
                o["scores"] = priority(o, day, cfg["weights"], active)
        if path == "/twin":
            return experiment(db, territory, area, cfg, p)
        if path == "/visit":
            if save(db, p, area):
                k = p["code"]
                cost = int(p.get("elapsed", 15))
                if area[k]["xy"]:
                    cost += math.ceil(distance(cfg["start"], k) * 60 / cfg["speed"])
                    cfg["start"] = k
                cfg["budget"] = max(0, cfg["budget"] - cost)
                cfg["pins"] = [x for x in cfg["pins"] if x != k]
                previous = (
                    json.loads(row["route"])
                    if row
                    else solve(area, options(area, existing))["route"]
                )
                area = load(db, territory, day, cfg["weights"])
                remaining = [x for x in previous if x != k and not area[x]["completed"]]
                while remaining and solve(area, cfg, remaining)["violations"]:
                    removable = [x for x in remaining if x not in cfg["pins"]]
                    if not removable:
                        remaining = []
                        break
                    remaining.remove(removable[-1])
                persist(db, b, day, cfg, remaining)
                row = db.execute(
                    "SELECT * FROM beats WHERE bdm=? AND day=?", (b, day)
                ).fetchone()
        elif path in ("/task", "/complete"):
            k = p["code"]
            require(k in area)
            task = next((t for t in area[k]["tasks"] if t["id"] == p["id"]), None)
            require(task is not None)
            op = p.get("op", "complete")
            if op == "reschedule":
                due = date.fromisoformat(p["due"])
                require(due >= date.today() and not task["done"])
                db.execute(
                    "UPDATE tasks SET due=? WHERE id=?", (due.isoformat(), task["id"])
                )
            else:
                require(op in ("complete", "reopen"))
                db.execute(
                    "UPDATE tasks SET done=? WHERE id=?",
                    (
                        datetime.now().isoformat(timespec="seconds")
                        if op == "complete"
                        else None,
                        task["id"],
                    ),
                )
            area = load(db, territory, day, cfg["weights"])
        else:
            require(path in ("/state", "/plan", "/accept"))
        if p.get("instruction") and path == "/plan":
            result = copilot.planning(area, cfg, p["instruction"])
        else:
            result = solve(area, cfg)
        if path == "/accept":
            require(not result.get("conflict"), "Resolve pinned stops first.")
            persist(db, b, day, cfg, result["route"])
        if row and path not in ("/plan", "/accept") and not result.get("conflict"):
            fixed = json.loads(row["route"])
            if set(cfg["pins"]) <= set(fixed):
                result = solve(area, cfg, fixed)
        for k, o in area.items():
            o["brief"] = copilot.conversation(k, o)
        return dict(
            area=area,
            bdms=bdms,
            months=months,
            today=day,
            now=datetime.now().isoformat(timespec="seconds"),
            cfg=cfg,
            bdm=b,
            outcomes=OUTCOMES,
            configured=copilot.configured(),
            active=active,
            **result,
        )


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def reply(self, data, mime="application/json", status=200):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
        print(
            json.dumps(
                dict(
                    method=self.command,
                    path=self.path.split("?")[0][:40],
                    status=status,
                )
            ),
            flush=True,
        )

    def do_GET(self):
        if self.path == "/health":
            with closing(connect()) as db:
                self.reply(
                    json.dumps(
                        dict(
                            ok=all(
                                db.execute("SELECT count(*) FROM " + table).fetchone()[
                                    0
                                ]
                                == counts[source]
                                for table, source in [
                                    ("bdms", "bdms"),
                                    ("outlets", "outlets"),
                                    ("billing", "billing-monthly"),
                                    ("legacy", "visit-log"),
                                ]
                            ),
                            snapshot=counts,
                            modelLoaded=matched
                            and bool(
                                db.execute("SELECT 1 FROM risks LIMIT 1").fetchone()
                            ),
                            inference="precomputed",
                        )
                    ).encode()
                )
            return
        name = self.path[1:].split("?")[0] or "index.html"
        files = {
            "index.html": "text/html; charset=utf-8",
            "style.css": "text/css",
            "inter.woff2": "font/woff2",
            **{p.name: "text/javascript; charset=utf-8" for p in ROOT.glob("*.js")},
        }
        if name not in files:
            return self.reply(b"{}", status=404)
        self.reply((ROOT / name).read_bytes(), files[name])

    def do_POST(self):
        try:
            require(self.headers.get_content_type() == "application/json")
            n = int(self.headers["Content-Length"])
            require(0 < n <= 65536)
            result = api(self.path, json.loads(self.rfile.read(n)))
            self.reply(json.dumps(result, allow_nan=False).encode())
        except (
            ValueError,
            TypeError,
            KeyError,
            AttributeError,
            OverflowError,
            IndexError,
        ) as e:
            self.reply(
                json.dumps(
                    {
                        "error": str(e)
                        if isinstance(e, ValueError)
                        else "Invalid input or unknown record."
                    }
                ).encode(),
                status=400,
            )
        except sqlite3.Error:
            self.reply(
                b'{"error":"Storage unavailable. Check the database and retry."}',
                status=503,
            )


def main():
    init()
    server = ThreadingHTTPServer(
        (os.getenv("BIND", "127.0.0.1"), int(os.getenv("PORT", "8000"))), Handler
    )
    print(f"CounterBrief http://localhost:{server.server_port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
