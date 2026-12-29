# CounterBrief verification report

Reviewed 29 December 2026 on macOS arm64. Tests ran on temporary SQLite files. No reviewer data is seeded. Outcomes below describe a local internship demonstration.

| Feature | Implementation status | Technology used | Verification performed | Remaining limitations |
|---|---|---|---|---|
| Startup and ingestion | Implemented and verified | Python 3.14.3, csv, SQLite | Fresh extraction, HTTP health, 12 / 820 / 2,142 / 5,904, restart and alias regression | Fixed snapshot shape, local files |
| Desktop and mobile shell | Implemented and verified | ES modules, CSS, local Inter, Lucide | Seven views at six widths, profile changes, navigation, screenshots | Chromium emulation only, no formal WCAG audit |
| Today, search and outlet brief | Implemented and verified | DOM, exact outlet keys, SVG | Search OA0812, compare both months, source lookup, five prompts | Data ends in July 2026 |
| Geographic planner | Implemented and verified | Haversine, SVG, three Python solvers | 108 clean runs, zoom, marker, stop, service and weight controls | Straight lines, zoom without street tiles or live positioning |
| What-if and adaptive replanning | Implemented and verified | Constraint solver, daily SQLite plan | Pin, remove, assume closed, conflict, accept, restore, quick outcome, refresh | Uses reported elapsed time, single-device workflow |
| Outlet identity | Implemented and verified | Proximity and identity rules | Switched between OA0812 and OA0169, rejected mismatched confirmation | Manual evidence only, no physical verification |
| Visit and task memory | Implemented and verified | Transactional SQLite, unique request IDs | Draft, compatible flags, rollback, retries, two process restarts, originating visit, reschedule, complete, reopen | One new commitment per visit |
| Structured retrieval and local Copilot | Implemented and verified | Python tools, JSON templates, exact references | All outlet prompts, note parsing, Friday rollover, supported planning commands | Narrow English rules, no general-purpose chat |
| Optional provider request | Implemented but unverified | OpenAI-compatible chat completions | Mock response, timeout and invalid-reference rejection passed | Live endpoint not exercised. Only approved question ordering is delegated |
| Billing lapse experiment | Implemented and verified | CPU XGBoost 2.1.4 and scikit-learn 1.6.1 | Two training runs, byte comparison, cutoff leakage test, native contributions, evaluation and Lab | Single holdout month. Risk disabled in prioritization |
| Insights and Lab | Implemented and verified | Aggregates, SVG, HTML tables | Territory and layer filters, raw source, benchmark rerun and infeasibility simulation | Demo views accessible without role enforcement |
| Offline capture | Partially implemented | IndexedDB, UUID and reconnect handling | Playwright switched network off before Save, then on, verified one visit after reload | Confirmed submissions only. No installable shell or offline cold start |
| Auto optimize | Implemented | Portfolio of three existing solvers | Constraint and objective tests across 12 territories, acceptance and reload | Runs all three and has no optimality certificate |
| Digital twin and Monte Carlo | Implemented | In-memory route timeline and 1,000 seeded trials per choice | No writes, repeatability, extreme inputs, owner outcomes, pin conflicts | Delays and absences are illustrative |
| Pareto frontier | Implemented | Non-dominated time and priority pairs | Dominance tests, route reproduction, interactive selection and reload | Covers sampled routes only |
| Execution intelligence | Implemented | SQLite covering index, query plan and cache counters | Checked 820 source rows and 67 equivalent results, live index plan | Single-run timings vary |
| Compose delivery | See [live verification](https://github.com/shivramk2205/IntersectFDE-CounterBrief/actions/workflows/verify.yml) | Python slim image, named volume and health check | Clean runner times Compose and checks a restart | Docker CLI unavailable on local Mac |
| Dark field workspace | Implemented | CSS, SVG, JavaScript | Six viewport widths, desktop and mobile screenshots, route time dial, monthly values and Copilot | Single dark theme. Charts use the supplied data snapshot. |
| QR, GPS proof, in-app voice capture, theme switching, payments and admin access control | Not implemented | None | No claims made | Outside this demo |

## Recorded checks

- `python3 -m unittest -v` passed all 26 tests. Cases include signed synthetic billing, exact 14/15-minute cutoffs, missing records, all territories, incompatible outcomes, task and request isolation, chronological features, failure fallback and invalid evidence.
- `python3 benchmark.py` produced 108 results across 12 territories, 3 methods and 60/90/120 minutes. No budget violations. [Full JSON](benchmarks.json) includes codes, leg distances, runtime and due counts.
- `python train.py` ran twice in an isolated Python 3.11 environment. A recursive diff of both model directories found no differences. [Evaluation and schema](model/evaluation.json) contain the exact metrics. [README](README.md) explains the decision to retain rule-based ranking.
- Rollup WASM bundled the app.js import graph to an unshipped QA file. The delivered interface serves those same source modules directly.
- `python3 qa/run.py` ran the journey, control, offline and screenshot scripts on disposable SQLite stores. The main journey checked browser exceptions and console errors. Chromium ran in single-process headless mode after standard browser launches failed on this host. Screenshots cover 390 × 844, 768 × 1024 and 1440 × 900. Responsive checks also covered 360 × 800, 430 × 900 and 1280 × 900. The test asserts no document overflow. Wide analytics tables scroll inside their own panels.
- The tests cover representative controls and workflows. They do not exhaust every input combination, assistive device, external phone handler, slow network or provider.

## Clean-machine procedure

1. Extract into a new writable directory without an existing database. For the local path use Python 3.11+ and run `python3 run.py`. Alternatively, with Docker running, execute `docker compose up --build` in a fresh Compose project.
2. Open [health](http://localhost:8000/health) and verify ok, modelLoaded and the four source counts. Open [Today](http://localhost:8000), check BDM002 and the July snapshot, and follow [DEMO-SCRIPT.md](DEMO-SCRIPT.md).
3. Save a commitment, stop and restart using the same command and storage. Reopen the branch. Confirm exactly one visit and its task. Complete it and refresh. Verify OA0169 remains independent.
4. Optional developer browser setup with Node 24 and npm in this directory uses `npm install --no-save --package-lock=false playwright@1.62.1`, `npx playwright install chromium`, then `python3 qa/run.py`. Optional model training prerequisites are in docs/ENGINEERING.md. Neither setup is required to launch the app.

## Release audit

The SHA-256 input fingerprint uses the original CSV bytes. The repository excludes CSVs from line-ending conversion. During the release audit all four copies matched the supplied files, and a fresh benchmark run matched all 108 stored results after removing variable runtime fields. With the training environment installed, `python qa/verify_model.py` reloads the fitted booster, compares all 292 exported probabilities and recomputes the July XGBoost average precision, ROC-AUC, Brier score and confusion matrix.

The reviewer command is exercised by [.github/workflows/verify.yml](.github/workflows/verify.yml) before any development setup. It uses a unique project and volume on Ubuntu, reports the commit and time to usable HTTP responses, runs the container's tests, saves twice with one request key, restarts and proves that one record survived. Only then does it install browser test tooling. Timings are environment-specific and no cold-cache assumption is made.

## Live browser edition

[Open the public demo](https://shivramk2205.github.io/IntersectFDE-CounterBrief/) · [Pages deployment](https://github.com/shivramk2205/IntersectFDE-CounterBrief/actions/runs/52485422209)

Playwright Chromium exercised the public URL with the journey and controls scripts and a longer wait allowance for network loading. The fresh browser opened Today with BDM002, 67 outlets and four planned stops. The journey checked billing, pinning, branch confirmation, capture, task operations, reload, owner unavailable, replanning, Lab, Insights and switching profiles. The controls suite covered search, filters, simulation, chart interaction and manual commitment creation. The browser edition uses local storage for changes. These checks provide no assurance of cross-device sync or multi-user access control.


## Simulator checks

Run `python3 -m unittest -v` for the backend checks and `python3 qa/run.py twin` with the browser prerequisites above for the interactive journey. The hosted release probe also checks the simulator before seeding its isolated database. [Desktop](screenshots/Simulator1440.png) · [Mobile](screenshots/Simulator390.png) · [Query plan](screenshots/Execution390.png)

The [extended Pages deployment](https://github.com/shivramk2205/IntersectFDE-CounterBrief/actions/runs/52509666328) passed the public simulator, controls and visit journeys in Chromium. Tests confirmed that changing assumptions updates the risk result, selecting an efficient point reproduces its route, accepting Auto survives a reload, and the public execution panel exposes the covering index. Local responsive runs checked the existing seven screens at six widths. The simulator was checked at 390 and 1440 pixels.

## Copilot interface

Run `python3 qa/run.py copilot` with the browser prerequisites above. The test switches among all four starting stops, cycles through 20 questions, checks the outlet targeted by the visit and evidence controls, verifies the four preparation sections, opens the billing comparison and checks reduced motion. It also checks six viewport widths and the default trial counts of 241, 332 and 427. The chart groups the outcomes by category rather than chronological trial order.

## Dark workspace and video

The [dark workspace deployment](https://github.com/shivramk2205/IntersectFDE-CounterBrief/actions/runs/52515902473) passed the mobile smoke and Copilot scenarios against the public URL. The local browser suite exercised 360, 390, 430, 768, 1280 and 1440 pixel widths. The recording uses a separate 1920 × 1080 Chromium session with the local server and temporary SQLite storage. Its sidebar chapter guide is added in post-production.

For a new silent capture, run the app against a fresh demo database and run `URL=http://localhost:8000 node qa/rehearse.cjs` with the Playwright setup above. The script writes `tour.webm` in the working directory. Set `QUICK=1` to check the interactions without waiting for the narration or saving video.

The [chapter player](https://shivramk2205.github.io/IntersectFDE-CounterBrief/demo.html) is built separately from the in-browser app. The app does not download the video on startup. To test playback, run `URL=https://shivramk2205.github.io/IntersectFDE-CounterBrief/ node qa/player.cjs`. The test uses a browser with H.264 support and checks the chapter count, caption count, duration and playback after seeking at desktop and phone widths. A local static host must support HTTP byte ranges for seeking.
