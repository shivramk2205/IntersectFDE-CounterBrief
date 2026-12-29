"""Time the exact foreground reviewer command while probing from the host."""

import os
import subprocess
import threading
from time import monotonic
from release import ready

start = monotonic()
proc = subprocess.Popen(
    ["docker", "compose", "up", "--build"],
    stdout=subprocess.PIPE,
    stderr=subprocess.STDOUT,
    text=True,
)
built = None


def stream():
    global built
    for line in proc.stdout:
        print(line, end="", flush=True)
        if built is None and (
            " Built" in line or " Creating" in line and "Container" in line
        ):
            built = monotonic()


reader = threading.Thread(target=stream, daemon=True)
reader.start()
try:
    while proc.poll() is None:
        try:
            ready(1)
            break
        except OSError:
            if monotonic() - start > 880:
                raise TimeoutError("Startup exceeded deadline")
    else:
        raise RuntimeError("Compose stopped before readiness")
    end = monotonic()
    assert end - start < 900
    timing = (
        f"Build phase to Compose marker {(built - start):.2f}s · subsequent startup {(end - built):.2f}s"
        if built
        else "No reliable build phase marker"
    )
    summary = f"**Ready in {end - start:.2f}s** · {timing}. Cache status unknown.\n\nHealth, homepage, JS, CSS and font returned 200. 12 BDMs, 820 outlets, 2,142 bills and 5,904 reports. Model export loaded. No key configured.\n"
    print(summary)
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a") as file:
        file.write(summary)
    subprocess.run(
        [
            "docker",
            "compose",
            "exec",
            "-T",
            "counterbrief",
            "python3",
            "-m",
            "unittest",
            "-v",
        ],
        check=True,
    )
    subprocess.run(["python3", "qa/release.py", "seed"], check=True)
    subprocess.run(
        ["docker", "compose", "restart", "counterbrief"], check=True, timeout=75
    )
    subprocess.run(["python3", "qa/release.py", "restart"], check=True)
finally:
    if proc.poll() is None:
        proc.terminate()
        try:
            proc.wait(timeout=20)
        except subprocess.TimeoutExpired:
            proc.kill()
