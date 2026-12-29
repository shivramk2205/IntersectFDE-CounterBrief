"""Build the public browser edition into a dedicated output folder."""
import hashlib
import html
import re
import shutil
import sys
import urllib.request
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
out = Path(sys.argv[1]).resolve()
if out == ROOT or out == HERE:
    raise ValueError("Use a separate output directory")
runtime = out / "runtime"
runtime.mkdir(parents=True, exist_ok=True)
for line in (HERE / "runtime.sha256").read_text().splitlines():
    digest, name = line.split()
    file = runtime / name
    if not file.exists():
        urllib.request.urlretrieve("https://cdn.jsdelivr.net/pyodide/v0.27.7/full/" + name, file)
    if hashlib.sha256(file.read_bytes()).hexdigest() != digest:
        raise ValueError(name)
for name in ["visuals.js", "twin.js", "app.js", "ui.js", "icons.js", "planner.js", "analytics.js", "visit.js",
             "queue.js", "index.html", "style.css", "inter.woff2", "ICON-LICENSE.txt", "FONT-LICENSE.txt"]:
    shutil.copyfile(ROOT / name, out / name)
for name in ["worker.js", "browser.js"]:
    shutil.copyfile(HERE / name, out / name)
with zipfile.ZipFile(out / "counterbrief.zip", "w", zipfile.ZIP_DEFLATED) as archive:
    for name in ["intelligence.py", "app.py", "storage.py", "catalog.py", "routing.py", "copilot.py",
                 "templates.json", "model/evaluation.json", "model/predictions.json",
                 "data/bdms.csv", "data/billing-monthly.csv", "data/outlets.csv", "data/visit-log.csv"]:
        archive.write(ROOT / name, name)
    archive.write(HERE / "bridge.py", "bridge.py")
index = out / "index.html"
index.write_text(index.read_text().replace('src="./app.js"', 'src="./browser.js"').replace(
    'Preparing your territory…', 'Opening CounterBrief…<br><small>First visit downloads the local workspace. Changes stay in this browser.</small>'))
(out / ".nojekyll").touch()
for notice in HERE.glob("*-LICENSE.txt"):
    shutil.copyfile(notice, out / notice.name)
(out / "runtime" / "NOTICE.txt").write_text(
    "Pyodide 0.27.7 (MPL 2.0). Source: https://github.com/pyodide/pyodide/tree/0.27.7\n"
    "Python 3.12.7. See ../PYTHON-LICENSE.txt and ../PYODIDE-LICENSE.txt.\n"
    "SQLite is in the public domain.\n"
)

# Keep the large recording separate from the app and its worker bundle.
media = ROOT / "media"
shutil.copyfile(media / "CounterBrief.mp4", out / "CounterBrief.mp4")
shutil.copyfile(ROOT / "screenshots/Today1440.png", out / "today.png")
captions = (media / "CounterBrief.srt").read_text(encoding="utf-8")
(out / "captions.vtt").write_text(
    "WEBVTT\n\n" + re.sub(r"(\d\d:\d\d:\d\d),(\d{3})", r"\1.\2", captions),
    encoding="utf-8",
)
chapters = re.findall(
    r"^## (\d+):(\d\d) · (.+)$",
    (media / "NARRATION.md").read_text(encoding="utf-8"),
    re.MULTILINE,
)
buttons = "\n".join(
    f'<button data-at="{int(m) * 60 + int(s)}"><time>{m}:{s}</time>{html.escape(title)}</button>'
    for m, s, title in chapters
)
template = (HERE / "demo.html").read_text(encoding="utf-8")
(out / "demo.html").write_text(template.replace("<!--CHAPTERS-->", buttons), encoding="utf-8")
