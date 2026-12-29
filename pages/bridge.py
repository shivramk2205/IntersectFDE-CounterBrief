"""Use the same SQLite transactions and API as Docker. Persist only user tables."""
import json
from contextlib import closing

import app
import storage

storage.init()
tables = ("visits", "capture", "tasks", "beats")
current = None


def call(path, payload, snapshot):
    global current
    if current != snapshot:
        records = json.loads(snapshot)
        with closing(storage.connect()) as db, db:
            for table in reversed(tables):
                db.execute(f"DELETE FROM {table}")
            for table in tables:
                for row in records.get(table, []):
                    keys = ",".join("?" for _ in row)
                    db.execute(f"INSERT INTO {table} VALUES ({keys})", row)
        current = snapshot
    response = app.api("/" + path, json.loads(payload))
    if path in {"accept", "visit", "complete", "task"}:
        current = None
        with closing(storage.connect()) as db:
            current = json.dumps({
                table: [list(row) for row in db.execute(f"SELECT * FROM {table}")]
                for table in tables
            })
    return json.dumps(dict(response=response, snapshot=current))
