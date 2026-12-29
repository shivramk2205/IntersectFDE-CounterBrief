import json
import os
import sqlite3
from contextlib import closing
from datetime import date, datetime

from catalog import ROOT, bdms, fingerprint, raw, shops
from routing import WEIGHTS, priority, require

DB = os.environ.get("COUNTERBRIEF_DB", ROOT / "counterbrief.sqlite")
evaluation = json.loads((ROOT / "model/evaluation.json").read_text())
matched = evaluation["fingerprint"] == fingerprint
predictions = (
    json.loads((ROOT / "model/predictions.json").read_text()) if matched else {}
)
active = matched and evaluation["active"]
OUTCOMES = [
    "Productive conversation",
    "Order discussed",
    "Order recorded",
    "Follow-up needed",
    "Shop closed",
    "Owner unavailable",
    "Issue escalated",
    "No order",
    "Visit notes",
]


def connect():
    db = sqlite3.connect(DB)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    return db


def init():
    with closing(connect()) as db, db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS bdms(code TEXT PRIMARY KEY,source TEXT);
        CREATE TABLE IF NOT EXISTS outlets(code TEXT PRIMARY KEY,town TEXT,source TEXT);
        CREATE TABLE IF NOT EXISTS billing(code TEXT REFERENCES outlets,month TEXT,units INTEGER,inr INTEGER,PRIMARY KEY(code,month));
        CREATE TABLE IF NOT EXISTS legacy(id TEXT PRIMARY KEY,code TEXT REFERENCES outlets,bdm TEXT REFERENCES bdms,day TEXT,source TEXT);
        CREATE TABLE IF NOT EXISTS models(hash TEXT PRIMARY KEY,metadata TEXT);
        CREATE TABLE IF NOT EXISTS risks(code TEXT PRIMARY KEY REFERENCES outlets,hash TEXT REFERENCES models,prediction TEXT);
        CREATE TABLE IF NOT EXISTS visits(id INTEGER PRIMARY KEY,code TEXT REFERENCES outlets,bdm TEXT REFERENCES bdms,
            stamp TEXT,outcome TEXT,confirmation TEXT,answers TEXT);
        CREATE TABLE IF NOT EXISTS tasks(id INTEGER PRIMARY KEY,visit INTEGER UNIQUE REFERENCES visits(id),action TEXT,owner TEXT,due TEXT,done TEXT);
        CREATE TABLE IF NOT EXISTS capture(visit INTEGER PRIMARY KEY REFERENCES visits(id),request TEXT UNIQUE,started TEXT,
            note TEXT,elapsed INTEGER,confirmed TEXT REFERENCES outlets);
        CREATE TABLE IF NOT EXISTS beats(bdm TEXT REFERENCES bdms,day TEXT,cfg TEXT,route TEXT,PRIMARY KEY(bdm,day));
        CREATE INDEX IF NOT EXISTS ix_town ON outlets(town,code);
        CREATE INDEX IF NOT EXISTS ix_visit ON visits(code,stamp);
        CREATE INDEX IF NOT EXISTS ix_due ON tasks(done,due);
        CREATE INDEX IF NOT EXISTS ix_legacy ON legacy(code,day);
        """)
        db.executemany(
            "INSERT INTO bdms VALUES(?,?) ON CONFLICT(code) DO UPDATE SET source=excluded.source",
            [(k, json.dumps(raw[k])) for k in bdms],
        )
        db.executemany(
            "INSERT INTO outlets VALUES(?,?,?) ON CONFLICT(code) DO UPDATE SET town=excluded.town,source=excluded.source",
            [(k, o["town"], json.dumps(raw[k])) for k, o in shops.items()],
        )
        for table in ("billing", "legacy", "risks"):
            db.execute("DELETE FROM " + table)
        db.executemany(
            "INSERT INTO billing VALUES(?,?,?,?)",
            [(k, m, *b) for k, o in shops.items() for m, b in o["bills"].items()],
        )
        db.executemany(
            "INSERT INTO legacy VALUES(?,?,?,?,?)",
            [
                (v["id"], k, v["bdm"], v["day"], json.dumps(raw[v["id"]]))
                for k, o in shops.items()
                for v in o["history"]
            ],
        )
        if matched:
            db.execute(
                "INSERT OR REPLACE INTO models VALUES(?,?)",
                (fingerprint, json.dumps(evaluation)),
            )
            db.executemany(
                "INSERT INTO risks VALUES(?,?,?)",
                [(k, fingerprint, json.dumps(v)) for k, v in predictions.items()],
            )
        require(
            not db.execute("PRAGMA foreign_key_check").fetchall(),
            "Invalid source links",
        )


def save(db, p, area):
    k = p["code"]
    require(k in area and p.get("confirmed") == k, "Confirm the selected outlet first.")
    outcome = p["outcome"]
    require(outcome in OUTCOMES)
    answers = (
        {} if outcome in ["Owner unavailable", "Shop closed"] else p.get("answers", {})
    )
    require(
        isinstance(answers, dict)
        and len(answers) <= 5
        and all(isinstance(v, str) and len(v) <= 500 for v in answers.values())
    )
    secondary = p.get("secondary", [])
    require(
        isinstance(secondary, list)
        and len(secondary) <= 2
        and len(set(secondary)) == len(secondary)
        and all(
            x in ("Follow-up needed", "Issue escalated") and x != outcome
            for x in secondary
        )
        and not (secondary and outcome in ("Owner unavailable", "Shop closed")),
        "Incompatible outcomes.",
    )
    outcome = " · ".join([outcome, *secondary])
    rid = p.get("request")
    require(isinstance(rid, str) and 8 <= len(rid) <= 100, "Missing visit request ID.")
    prior = db.execute(
        "SELECT code,bdm FROM capture JOIN visits ON visits.id=visit WHERE request=?",
        (rid,),
    ).fetchone()
    if prior:
        require((prior["code"], prior["bdm"]) == (k, p["bdm"]))
        return False
    stamp = datetime.now().isoformat(timespec="seconds")
    started = datetime.fromisoformat(p.get("started", stamp)).isoformat(
        timespec="seconds"
    )
    note = p.get("note", "")
    elapsed = int(p.get("elapsed", 15))
    require(0 <= elapsed <= 1440 and isinstance(note, str) and len(note) <= 2000)
    visit = db.execute(
        "INSERT INTO visits VALUES(NULL,?,?,?,?,?,?)",
        (k, p["bdm"], stamp, outcome, "Self-confirmed", json.dumps(answers)),
    ).lastrowid
    db.execute(
        "INSERT INTO capture VALUES(?,?,?,?,?,?)",
        (visit, rid, started, note, elapsed, k),
    )
    if p.get("task") is not None:
        t = p["task"]
        action, owner = t["action"].strip(), t["owner"].strip()
        due = date.fromisoformat(t["due"])
        require(
            0 < len(action) <= 500 and 0 < len(owner) <= 100 and due >= date.today(),
            "Supply an action, owner and date from today.",
        )
        require(
            not db.execute(
                "SELECT 1 FROM tasks JOIN visits ON visit=visits.id WHERE code=? AND done IS NULL AND lower(action)=lower(?) AND lower(owner)=lower(?) AND due=?",
                (k, action, owner, due.isoformat()),
            ).fetchone(),
            "An identical open commitment already exists.",
        )
        db.execute(
            "INSERT INTO tasks VALUES(NULL,?,?,?,?,NULL)",
            (visit, action, owner, due.isoformat()),
        )
    return True


def load(db, territory, today, weights=WEIGHTS):
    codes = (
        (
            r[0]
            for r in db.execute(
                "SELECT code FROM outlets WHERE town=? ORDER BY code", (territory,)
            )
        )
        if territory
        else shops
    )
    area = {
        k: dict(shops[k], visits=[], tasks=[], risk=predictions.get(k), today=today)
        for k in codes
    }
    for r in db.execute(
        "SELECT tasks.*,code,bdm,stamp FROM tasks JOIN visits ON visits.id=visit ORDER BY due"
    ):
        if r["code"] in area:
            area[r["code"]]["tasks"].append(dict(r))
    for r in db.execute(
        "SELECT visits.*,note,elapsed,started FROM visits LEFT JOIN capture ON visit=visits.id ORDER BY id DESC"
    ):
        if r["code"] in area:
            area[r["code"]]["visits"].append(dict(r))
    for o in area.values():
        o["completed"] = any(v["stamp"][:10] == today for v in o["visits"])
        o["scores"] = priority(o, today, weights, active)
    return area
