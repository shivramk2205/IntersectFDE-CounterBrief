"""Run against a clean temporary store, without changing the reviewer's beat."""

import json
import tempfile
from contextlib import closing
from pathlib import Path

import app
import storage


def run():
    with tempfile.TemporaryDirectory() as tmp:
        original = storage.DB
        try:
            storage.DB = Path(tmp) / "benchmark.sqlite"
            storage.init()
            with closing(storage.connect()) as db:
                return app.benchmark(db, "2026-12-29", {"budget": 120})
        finally:
            storage.DB = original


if __name__ == "__main__":
    print(json.dumps(run(), indent=2))
