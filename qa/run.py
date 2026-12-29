"""Optional development checks. Launch one clean store per scenario."""

import os
from pathlib import Path
import subprocess
import sys
import tempfile

root = Path(__file__).resolve().parents[1]
for scenario in sys.argv[1:] or ["journey", "controls", "offline", "shots", "twin", "copilot"]:
    if scenario not in ["journey", "controls", "offline", "shots", "twin", "copilot"]:
        sys.exit("Unknown scenario")
    with tempfile.TemporaryDirectory() as tmp:
        server = subprocess.Popen(
            [sys.executable, "run.py"],
            cwd=root,
            env=dict(
                os.environ,
                COUNTERBRIEF_DB=str(Path(tmp) / "test.sqlite"),
                PORT="0",
                LLM_PROVIDER="",
            ),
            stdout=subprocess.PIPE,
            text=True,
        )
        try:
            url = server.stdout.readline().strip().split()[-1]
            subprocess.run(
                ["node", str(root / "qa" / (scenario + ".cjs"))],
                cwd=root / "screenshots",
                env=dict(os.environ, URL=url),
                check=True,
            )
        finally:
            server.terminate()
            server.wait()
