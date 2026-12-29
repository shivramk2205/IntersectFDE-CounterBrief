# CounterBrief

## [Open CounterBrief live →](https://shivramk2205.github.io/IntersectFDE-CounterBrief/)

**No installation or sign-in.** Start with Prakash M in Madurai, open **Outlets** and search **OA0812**. The first visit downloads the browser runtime and sample data.

**Every visit has a purpose.** CounterBrief helps a field sales manager choose which outlets fit the day, prepare a question from billing evidence and turn a counter conversation into a dated commitment.

[![Verify CounterBrief](https://github.com/shivramk2205/IntersectFDE-CounterBrief/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/shivramk2205/IntersectFDE-CounterBrief/actions/workflows/verify.yml) · [Watch the narrated demo · 6:30](https://shivramk2205.github.io/IntersectFDE-CounterBrief/demo.html) · [Download the recording](media/CounterBrief.mp4) · [Demo script](DEMO-SCRIPT.md)

[Launch the app](https://shivramk2205.github.io/IntersectFDE-CounterBrief/) · [Try the guided walkthrough](#try-the-workflow) · [Run locally with Docker](#quick-start)

[![CounterBrief Today dashboard with Prakash's four-stop Madurai route](screenshots/Today1440.png)](https://shivramk2205.github.io/IntersectFDE-CounterBrief/)

**Try Counter Copilot** · On Today, choose the second stop under **Today’s route**. The highlighted marker, score explanation and conversation guide follow your selection. Explore the five questions, expand the billing comparison or open **Prep in 20s** for a numbered brief with source records. Choosing a stop leaves the saved order intact.

**Inside the demo** · [Voiceover transcript](media/NARRATION.md) · [English captions](media/CounterBrief.srt)

The **6:30** walkthrough follows Prakash from one billing discrepancy to a saved callback. The MP4 includes 12 chapters, an AI-generated English voice and selectable captions.

| Time | What to watch |
| --- | --- |
| 0:30 | Trace the branch’s June and July billing rows. |
| 1:00 | Select a new stop in Counter Copilot and inspect the sources behind its question. |
| 1:30 | Build a 90-minute beat and inspect the priority score. |
| 2:11 | Compare three planners, stress-test 1,000 mornings, then remove disruptions. |
| 2:41 | Trade points for time on the Pareto frontier and inspect indexed SQL and distance reuse. |
| 3:18 | Pin OA0812 and compare the revised route. |
| 3:59 | Distinguish two counters at the same coordinates. |
| 4:21 | Turn a rough note into a reviewed commitment and replan the remaining day. |
| 5:01 | Trace the Friday callback to its visit, then compare routes and predictive models in Intelligence Lab. |
| 5:48 | Inspect coverage and the Madurai town alias in Insights. |

## Quick start

**[Use the live demo](https://shivramk2205.github.io/IntersectFDE-CounterBrief/)** in a modern browser with JavaScript, WebAssembly and browser storage enabled. Your visits, plans and follow-ups survive refreshes in that browser profile. They do not sync across devices. Use sample notes only. A separate private window starts a fresh workspace.

**Run locally with Docker** if you want the HTTP server, a persistent SQLite volume or optional provider configuration. From the repository root with Docker Compose v2 running, execute

```sh
docker compose up --build
```

Open [localhost:8000](http://localhost:8000). The first run may pull the pinned Python image. The container serves the included ES modules, initializes SQLite, imports the four supplied CSVs and loads the precomputed model outputs. No host Python, Node, API key, model training, environment file or separate frontend process is needed. Check [health](http://localhost:8000/health). Ctrl+C stops the service. The named volume keeps visits and tasks for the next run.

## Can a 77-minute plan fit into 90 minutes?

Open **Beat Planner → Day simulator** with Prakash M and the initial 90-minute budget. The same workspace is available from **Intelligence Lab**. Try **Show safer route**, compare the two plans, then select **No disruption** to see which assumptions drive the difference.

[![Day simulator comparing priority, planned time and simulated completion](screenshots/Simulator1440.png)](https://shivramk2205.github.io/IntersectFDE-CounterBrief/)

| Decision | What the reviewer can inspect |
|---|---|
| Auto optimize | Run nearest neighbour, greedy and beam search under identical constraints. The highest-scoring feasible route wins, with time and travel breaking ties. |
| Digital twin | Inspect the current territory, pins, exclusions, available minutes and stop-by-stop delay timeline without writing a visit. |
| Monte Carlo | Change travel delay, extra visit time and owner availability. Compare the proportion finishing on time with the proportion meeting every owner within budget. |
| Pareto frontier | Pick a dot to compare minutes and priority among sampled routes. Preview the selected strategy and stop cap before accepting. |
| Execution intelligence | Inspect SQLite’s query plan, returned rows, route timings and distance-cache counts in **Under the hood**. |

On a fresh Madurai workspace, Beam wins with **108.6 points in 77 minutes**. With up to 40% travel delay, up to six extra minutes per visit and 10% owner unavailability, **573 of 1,000 simulations** finish within budget. The 90th percentile is 96 minutes. The three-stop alternative scores 82.9 points in 57 minutes with a 71-minute 90th percentile. The trial grid groups one mark per simulation by outcome. Green means every owner was met within budget, violet means the route finished on time with a missed owner, and orange means overtime. These figures describe adjustable assumptions. They have not been calibrated against field delays.

Across 12 clean territories at 90 minutes, Auto chose Greedy six times and Beam six times. It collected **1,312.0 priority points** versus 1,293.8 for Greedy alone. This is a comparison of the defined objective, with additional computation for Auto. It gives no estimate of sales uplift. [Methods and limitations](docs/ENGINEERING.md#day-simulator)

## Try the workflow

1. **Today** opens with Prakash M · BDM002 · Madurai. Look at the next stop, its reason and the time available.
2. **Outlets** → search **OA0812** → **Brief** → **Billing rows**. Compare [the original rows](data/billing-monthly.csv#L2127-L2128) to the question. July gained 13 units but billed ₹3,000 less than June. Mix and pricing are hypotheses.
3. **Beat Planner** → **90 min** → **Accept new beat**. Pin OA0812 from Outlets. On a fresh benchmark the branch replaces Ganesh Cellpoint, changing 80 minutes to 85. Inspect the comparison before accepting.
4. **Start visit** → **Confirm OA0812**. OA0169 shares the counter location. Review five prompts, enter a note and verify the owner and due date. **Follow-ups** links the task back to the saved visit.
5. **Intelligence Lab** compares algorithms and explains why predictive risk stayed advisory. **Insights** separates legacy reports from app visits. On mobile, use **More**.

[Recording checklist](DEMO-CHECKLIST.md) · [Word-for-word script](DEMO-SCRIPT.md) · [All screenshots](screenshots/)

| Source evidence | What-if comparison | Shared counter |
|---|---|---|
| ![Source](screenshots/Source.png) | ![Comparison](screenshots/WhatIf.png) | ![Identity](screenshots/Identity.png) |

## Business problem and product decisions

A rep faces a scarce resource, time. A long outlet list hides the cost of driving to the next counter. A remark like “will order next week” in V00674 lacks an accountable owner and deadline. The product links those two decisions through one workflow.

**Plan → Prepare → Confirm → Capture → Replan → Follow up**

The planner explains the cost of changing a route. The identity sheet keeps co-located outlets separate. Saving a visit and its optional task is atomic. If connectivity fails on submission, the browser queues the confirmed payload and retries with the same request ID.

## Architecture

```mermaid
flowchart LR
  CSV[Four CSVs] --> Catalog[Validated catalog]
  Catalog --> DB[(SQLite volume)]
  Catalog --> Solver[Three route strategies]
  Catalog --> Train[Offline CPU experiment]
  Train --> Export[Metrics and predictions]
  Export --> Solver
  UI[Mobile and desktop ES modules] <-->|JSON| API[Python HTTP service]
  API <--> DB
  API --> Solver
  API --> Tools[Read-only Copilot tools]
  Tools --> Catalog
  Tools -. Optional validated ranking .-> Provider[Compatible LLM]
  UI --> Queue[IndexedDB retry queue]
  Queue --> API
```

## Data engineering

The supplied demonstration snapshot includes 820 outlets, 12 BDMs, 2,142 billing rows from February through July 2026, and 5,904 reported visits. Codes identify records. Normalized Town and Territory infer assignment. The Madurai total includes 51 literal matches and 16 Mdu aliases. The app retains 77 unknown statuses, 811 missing durations and 108 unmapped records. It identifies 20 shared-coordinate clusters without merging customers. Missing billing, recorded zero and signed amounts remain distinct.

## Route optimization

Each strategy considers the same eligible outlets and the same outward time budget. Greedy evaluates each candidate at every insertion position. Beam retains up to 12 feasible paths. A shortest mandatory pin order seeds the search. None guarantees a global optimum.

| Madurai · 90 minutes | Stops | Priority | Travel min | Total min |
|---|---:|---:|---:|---:|
| Nearest neighbour | 5 | 71.4 | 12.7 | 88 |
| Greedy priority | 4 | 107.1 | 19.9 | 80 |
| Beam search | 4 | 108.6 | 16.6 | 77 |

Across all 12 territories at 90 minutes, greedy captured 1,293.8 points versus 1,233.2 for beam and 793.0 for nearest. All [108 clean runs](benchmarks.json) respected budget. Priority reflects explicit business preferences, without a revenue interpretation.

## Billing lapse experiment

The target is no positive billed INR recorded next month for an outlet positive in the current or previous month. Missing target rows count as an absence of recorded positive billing. This definition cannot establish churn. July was held out, with 50 positives among 329 eligible outlets.

| July model | Precision@20 | Recall@20 | Average precision | ROC-AUC | Brier ↓ |
|---|---:|---:|---:|---:|---:|
| Decline rule | 35% | 14% | .233 | .693 | .422 |
| Logistic regression | 95% | 38% | .817 | .911 | .058 |
| XGBoost | 95% | 38% | .821 | .907 | .060 |

**Business rules drive recommendations.** XGBoost missed the predefined June validation threshold against logistic regression. Its historical August estimates and log-odds contributions remain visible for inspection. See [evaluation and settings](model/evaluation.json) and [engineering notes](docs/ENGINEERING.md).

## AI and evidence

Local tools retrieve exact rows, parse bounded planning requests, prepare checklist questions and draft commitments. An optional provider can reorder approved questions. The validator rejects unsupported IDs, added prose and incomplete permutations. No model can save a visit or task. The default experience is deterministic and key-free. [AI usage and corrections](AI-USAGE.md)

## Testing and deployment

GitHub Pages serves the browser edition from the [gh-pages branch](https://github.com/shivramk2205/IntersectFDE-CounterBrief/tree/gh-pages). A Web Worker runs the same Python API functions, routing algorithms and SQLite schema through Pyodide. The browser uses the supplied CSVs, model exports and local Copilot rules. Only the user-created tables are saved to browser storage. Clearing site data removes that profile’s changes.

To rebuild the static files, run `python3 pages/build.py _site` from the project root. The builder verifies the pinned runtime files and packages the application, demo data and separate video player. Publish the contents of `_site` at the root of `gh-pages` after testing. Updating `main` alone does not replace the deployed build.

[GitHub Actions](https://github.com/shivramk2205/IntersectFDE-CounterBrief/actions/workflows/verify.yml) checks the actual Compose startup, API, database restart and browser flow. See the run for the tested SHA and timings. [Verification matrix](VERIFICATION.md) distinguishes local checks from hosted verification. The optional local fallback is `python3 run.py` with Python 3.11+.

## Assumptions and deliberate exclusions

- Default assumptions are 15 minutes per stop and 20 km/h over straight-line legs with no return. Hold and Inactive require manual selection. The current local date controls commitments. The historical snapshot ends in July.
- The supplied data is a demonstration fixture. A self-confirmed outlet and checklist cannot prove physical attendance or an owner conversation. GPS/OTP proof, payments and causal sales forecasts are excluded. No outstanding balance is available.
- Demo profiles share access. The app is intended for trusted local review. Do not host it publicly with operational data. Offline cold start, real-time traffic and production access controls are outside this version.

## Next steps

Pilot with reps to measure wrong-outlet corrections, promised actions completed by their due date and estimated versus reported travel. Add authentication, retention controls, device conflict resolution and longer chronological validation before expanding the pilot.

## Author

**Shivram Krishnamoorthy** · PSG · [GitHub](https://github.com/shivramk2205)
