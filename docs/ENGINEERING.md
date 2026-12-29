# Engineering decisions and evidence

## Architecture

```mermaid
flowchart LR
    CSV[Four source CSVs] --> C[Validated catalog]
    C --> DB[(SQLite)]
    C --> R[Priority and route solvers]
    C --> T[Offline CPU training]
    T --> M[Fingerprint, predictions and evaluation]
    M --> R
    UI[Mobile ES modules] <-->|JSON| API[Python HTTP service]
    API <--> DB
    API --> R
    API --> A[Read-only Copilot tools]
    A --> C
    A --> V[Evidence validator]
    V <-. optional prompt ranking .-> L[Compatible provider]
    UI --> Q[IndexedDB retry queue]
    Q --> API
```

The existing Python stack keeps reviewer startup small. The threaded HTTP server uses a connection per request. SQLite serializes writes inside immediate transactions. A visit, confirmation, responses, optional commitment and remaining beat update commit together. A unique client request ID prevents duplicate submissions. Tasks reference their visit, which supplies outlet, BDM and creation time. Completion stores a timestamp. The daily beat stores its constraints and ordered codes as JSON. Responses are also JSON. The app uses normalized master, monthly, legacy, visit, capture, task, model and prediction tables. It deliberately avoids a database dependency outside the local file.

The interface uses app.js for application state transitions and events, ui.js for shared controls and the geographic plot, planner.js for Today, routing, search and tasks, visit.js for the visit steps, analytics.js for management and evaluation, and queue.js for pending submissions. Runtime does not require a frontend build. QA also bundles the module graph independently.

## Data and lineage

catalog.py reads the unmodified UTF-8 CSVs, checks snapshot dimensions and unique master, visit and billing keys, normalizes fields and retains original rows by ID. Imported history and predictions refresh separately from user-created records. No duplicate customers are merged. Launch intentionally fails on an unexpected snapshot shape. Adapting to a rolling feed requires an explicit ingestion revision.

| Check | Observed |
|---|---:|
| BDMs / outlets | 12 / 820 |
| Billing rows / legacy visits | 2,142 / 5,904 |
| Recorded outlet-months | 43.5% |
| Outlets with no rows | 328 |
| Missing duration / phone / status | 811 / 57 / 77 |
| Alias rows resolved | 133 |
| Coordinates missing or unusable | 108 |
| Shared-coordinate clusters | 20 |
| Possible duplicate pairs | 23 |
| Explicit zero / negative unit rows | 41 / 0 |

Town ownership is inferred from normalized territory, never from historical visitors. Trimmed, case-insensitive aliases cover CBE, Mdu, Madras, Nellai, Tanjore, Tiruchirappalli and Tiruppur. Madurai has 51 literal matches plus 16 Mdu rows. Dates parse as YYYY-MM-DD or DD/MM/YYYY. Blank duration remains unknown. Unknown status stays distinct from active. Credit terms preserve COD, numeric days and unknown. Call links require a normalized Indian mobile number. Possible identity matches use common town plus exact or nearby coordinates within 75 metres, or a similar normalized name with the same phone or owner. A branch suffix is removed for similarity only. Same-location alternatives remain distinct codes. Manual confirmation is always available and required.

July has 279 outlets with positive billed INR. 528 have no positive INR recorded across June and July. Missing months are inconclusive. Zero and signed observations remain distinct from absent rows. Signed handling is regression-tested with a synthetic negative row. Billing does not establish cash collection, outstanding balance or actual inactivity.

## Route decisions

We maximize captured priority under a time and stop limit using three heuristics. The default is greedy. All use the same candidates, weights and Haversine legs from a mapped outlet. The first geocoded territory record is the default origin. There is no return leg. Service defaults to 15 minutes and speed to 20 km/h. Costs are compared before rounding. Total minutes round up, travel displays one decimal. Coordinates outside geographic bounds, non-numbers and (0,0) are manual-only. Hold and Inactive require explicit pins. Today’s completed outlets, excluded outlets, origin and zero-point records are omitted from automatic candidates. Pins can include the origin but cannot override completion or missing coordinates.

| Component | Default rule |
|---|---|
| Due · 60 | Any open commitment due today or earlier. No dependence on billing. |
| Decline · 30 | Relative unit loss, capped at 100%, using two observed months. Denominator at least one. |
| Reactivate · 20 | Positive INR before June followed by two months without positive INR. Replaces decline. |
| Potential · 10 | Earlier peak units divided by 40, capped at one. |
| Visit gap · 8 | Days since latest report divided by 90, capped at one. Half weight for legacy-only evidence, zero without history. |
| Risk · 12 | Disabled by validation. If eligible and activated, probability times observed share contributes only above the existing decline score. Excluded for reactivation. |

Each component rounds to one decimal. Weights are configurable assumptions. They carry no revenue or causal interpretation. Enumerating at most five pins gives the shortest feasible mandatory sequence. Nearest appends the closest feasible next stop. Greedy considers every remaining candidate at every insertion point and maximizes points per additional minute. Beam expands insertions, prunes infeasible routes, and retains up to 12 paths ranked by points, cost and code order. Ties use deterministic outlet and position ordering. None guarantees a global optimum.

After a visit, deduct reported minutes and rounded-up straight-line travel from the current origin. Move the origin to the visited outlet if mapped. Manual records with no coordinates deduct service only. Preserve completed history, keep the feasible remainder, and propose a fresh route. Restore returns to that feasible remainder. Tasks and accepted plans persist. A new local day resets the beat. Refresh an open tab after midnight. Device timestamps, server save times, notes, reported duration and manual identity selection are distinct evidence.

### Clean solver benchmark

Run `python3 benchmark.py` to reproduce the [108 runs](../benchmarks.json) against a temporary database dated 29 December 2026. All use default settings, without pins or open tasks. There were zero budget violations. Timings vary by hardware.

| Madurai, 90 minutes | Stops | Points | Travel min | Total min | Runtime ms |
|---|---:|---:|---:|---:|---:|
| Nearest | 5 | 71.4 | 12.7 | 88 | 1.378 |
| Greedy | 4 | 107.1 | 19.9 | 80 | 1.458 |
| Beam | 4 | 108.6 | 16.6 | 77 | 19.518 |

| Budget per territory | Nearest points | Greedy points | Beam points |
|---|---:|---:|---:|
| 60 min | 504.6 | 896.8 | 852.5 |
| 90 min | 793.0 | 1,293.8 | 1,233.2 |
| 120 min | 849.4 | 1,569.9 | 1,563.7 |

Greedy wins on aggregate here even though beam wins this Madurai example. Beam can discard short paths with lower immediate scores. The Lab includes live tasks and completed outlets, so results after a demo can differ.

## Billing lapse experiment

Predict no positive INR row next month, conditional on positive INR this month or last. A missing target counts as no recorded positive billing. The 14 numeric features in features.py include current and previous units and INR, changes, observed-unit mean and volatility, positive frequency, recency, value per unit, row flags and observed share. Use at most three months through the cutoff. A missing row is encoded with zero-valued inputs plus presence indicators. The decline baseline compares these encoded units. Undated status, future information, outlet ID and unreliable visit history are excluded.

March and April cutoffs train 920 rows, with May cutoff predicting June for 367 outlets. Only activate XGBoost if its validation average precision beats each baseline by at least 0.03, P@20 is no worse and Brier is no higher. June AP was 0.2762 for the rule, 0.8000 for logistic and 0.7955 for XGBoost. The gate failed. The final fit uses 1,287 March–May rows, followed by the untouched June cutoff and July target. No tuning on July. There are 50 positive labels among 329 eligible outlets (15.2%).

| July test | P@10 | P@20 | R@20 | PR-AUC¹ | ROC-AUC | Brier | TN / FP / FN / TP |
|---|---:|---:|---:|---:|---:|---:|---|
| Decline rule | 60% | 35% | 14% | .2326 | .6934 | .4225 | 147 / 132 / 7 / 43 |
| Logistic | 100% | 95% | 38% | .8168 | .9106 | .0575 | 274 / 5 / 12 / 38 |
| XGBoost | 100% | 95% | 38% | .8205 | .9067 | .0604 | 272 / 7 / 13 / 37 |

¹ Average precision summarizes the precision-recall curve. Confusion threshold is 0.5. Ranking ties preserve outlet code order. Undefined AUC or recall renders as a dash. A single holdout month and overlapping outlet populations limit generalization. Risk is advisory only. July inputs generate an August historical estimate, not a current-day prediction. The top three native XGBoost contributions are in log odds, not causal explanations.

The repository includes model/lapse.json, predictions.json and evaluation.json under model/. Evaluation contains the feature schema, fitted configuration and snapshot fingerprint. Startup checks the fingerprint and suppresses mismatched predictions. Reproduction is optional and requires Python 3.11, an isolated environment and a working OpenMP runtime for XGBoost (libomp on macOS).

```sh
python3.11 -m venv .venv
.venv/bin/python -m pip install -r requirements-training.txt
.venv/bin/python train.py
```

## Copilot and field reliability

The bounded tools in copilot.py retrieve exact-key evidence, interpret short planning commands, prepare outlet-type checklists and draft a commitment from English notes. The templates in templates.json are assumptions. Change them without exceeding five prompts. Relative weekdays mean the next occurrence, including next week when today matches. Review all dates and people. Tamil text can be entered, but extraction was designed for English. Number words zero through twelve and digit quantities are supported.

Default operation is deterministic. For optional ranking, configure LLM_PROVIDER as openai or openai-compatible, LLM_MODEL, LLM_API_KEY and optionally LLM_BASE_URL (base ending in /v1). Compose reads .env. For local Python export variables in the shell. Only Prep makes a provider call, limited to one request with a five-second socket timeout. The provider receives source IDs, outlet code, missing months, computed change and approved questions. Notes, contacts and owner are withheld. Its response must echo the exact IDs and return a complete permutation of question indices. Additional claims, numbers, dates or prose cannot enter the brief through this interface. Errors fall back to local ordering. No model has a database write tool.

If connectivity fails during confirmed submission, IndexedDB stores the payload on that device. The pending indicator allows retry. Reconnect retries automatically on an idle screen. Sync is acknowledged only after server success. Reopening the app requires the server. This is not an installable offline PWA. Pending notes are sensitive local data. A rejected queued submission may require intervention, particularly across a date change.

## Testing and next steps

Run `python3 -m unittest -v` from the project root. The tests use temporary stores. For optional browser checks with Node 24 and npm, install Playwright 1.62.1 locally without saving a package manifest, install its Chromium runtime, then run `python3 qa/run.py`. The runner starts isolated servers and refreshes screenshots. Set CB_SINGLE_PROCESS=1 only for a constrained Chromium test host. See [verification](../VERIFICATION.md) for actual results.

Deliberate omissions include authentication, GPS or OTP proof, QR, voice, payment processing, live roads, fraud scores and causal revenue forecasts. The SVG map uses projected coordinates with zoom and clickable markers. It has no street tiles or turn-by-turn directions. The prototype loads whole territory snapshots and has no multi-device conflict resolution. Before deployment, prioritize access control, retention, sync conflict handling, pagination, consent, longer longitudinal validation and a field trial of actual route costs.

## Implementation map for reviewers

| Decision and user need | Inputs → technique → result | Why this choice, evidence and boundary | Source |
|---|---|---|---|
| Preserve outlet identity while cleaning the territory | CSV keys and aliases → normalized towns and original row IDs → 67 Madurai outlets | Stable codes prevent cross-branch billing. The literal count is only 51. The territory assignment is inferred. | catalog.py · rows, town, legacy, raw and quality |
| Resolve a shared counter | Town, coordinates, lexical similarity, owner and phone → same-town candidate pairs → explicit code choice | Cheap for 820 records. Pair search is quadratic and similarity cannot confirm identity. OA0169 retains a separate history. | catalog.py · normalized, distance and pairs. visit.js · identity. storage.py · save |
| Decide where a limited beat should go | Rewarded stops plus service and path cost → open orienteering under a cardinality cap → ordered codes | Haversine gives reproducible straight-line legs offline. This ignores traffic, opening hours and return trips. See the exact 14/15-minute test. | routing.py · options, solve, cost and km. catalog.py · distance |
| Separate urgency and uncertainty | Commitments, changes, history and observed share → bounded components → explainable score | Missing months never create a measured decline. Legacy gap is discounted. The inactive risk gate means there is no learned boost in this release. | routing.py · priority. visit.js · breakdown |
| Compare practical solver choices | Same candidate pool → append closest, insert by score/time, or retain 12 paths → comparable points and costs | Greedy is quick. Beam explores alternatives but sacrifices low immediate scores. See benchmarks.json and the interactive Lab. | routing.py · solve. app.py · benchmark. analytics.js · lab |
| Make an exception without losing the plan | New pins, exclusions and time → read-only solve → stop, travel, time, due and score differences | Lets the rep inspect the OA0812 trade-off before accepting. The comparison does not predict sales. | app.js · simulate and act. planner.js · routeDiff. app.py · persist |
| Recover after a short or long visit | Confirmed code and elapsed time → deduct service and travel, trim infeasible remainder, solve again → optional replacement | Completed stops stay excluded. Time is reported. Quick outcomes, refresh and duplicate-request tests cover the path. | app.py · api /visit. storage.py · load. app.js · handle |
| Estimate a lapse with limited history | Three-month windows and observed flags → standardized logistic regression and shallow CPU trees → probability of no positive next row | Tabular features work with the small sample. A future-row mutation test checks cutoff isolation. No independent multi-season validation exists. | features.py · features and sample. train.py · data, fit, evaluate |
| Explain an individual risk | July inputs → native pred_contribs → three largest absolute feature effects | Signed log-odds show direction without causal claims. No eligible recent positive record means no prediction. | train.py · values and risk. storage.py · predictions. visit.js · breakdown |
| Ground the conversation | Exact outlet, months, legacy IDs and tasks → research and five type-specific questions → validated prompt order | Bounded in-process functions, no autonomous loops. Optional provider can reorder only existing questions. Tests inject an invalid code, extra claim, malformed order and timeout. | copilot.py · research, conversation, planning, prepare, validate. templates.json |
| Convert a note into a dated action | English pattern matches and visit date → suggested action, person and date → editable review | Requested units never create an order. Ambiguous dates need review. No arbitrary text is executed. | copilot.py · draft. visit.js · review. storage.py · save |
| Recover a failed write | Confirmed form and UUID → IndexedDB queue → retried transaction | A retry cannot create the same request twice. Device storage and a later connection are necessary. | queue.js · queue, pending, remove. app.js · sync. storage.py · save |
| Inspect operational coverage | Distinct IDs, positive billing, reported history and new visits → territory and type aggregates | Managers can inspect supporting rows. Counts do not establish visit quality or misconduct. | analytics.js · insights. app.js · source. app.py · api |

## Day simulator

The live browser and HTTP service both call `app.api("/twin", ...)`. The endpoint reads the current territory and applies the draft controls and weights in memory. Its response contains the compared routes, frontier, scenarios, timeline and execution measurements. It never records a visit, changes a commitment or accepts a beat. The route-level digital twin has no real-time telemetry. It models an outward itinerary using the same Haversine distances, speed, per-stop service duration and constraints as the planner.

### Choosing and comparing routes

`routing.portfolio` compares the final feasible candidates from all three strategies. The key is descending priority, ascending whole minutes, ascending displayed travel and finally route codes for deterministic ties. Auto is an opt-in portfolio search. It spends the compute time for all methods, without training a selector or claiming an exact optimum. The original greedy default remains available for reproducing the walkthrough.

`routing.solve` records each strategy’s winning partial route after mandatory pins and at each additional stop. At most 15 non-empty candidates are sampled under the five-stop cap. `intelligence.frontier` orders candidates by increasing minutes and decreasing points within a minute. A route survives only if it improves on the best score seen so far. Equal pairs collapse to a representative. This takes O(n log n) time and O(n) extra space for n samples. The axes use planned whole minutes and priority. Risk is displayed separately. Routes outside this sampled frontier may still be preferable under a different objective.

`twin.js` provides chart and keyboard-accessible button selection. Previewing a frontier point sets the method and stop cap that reproduce it. Accepting the preview uses the normal planner transaction. Preview Auto instead retains the original cap and enables portfolio selection for later replanning. The preview is recomputed against current data, so intervening visits can change the result.

### Stress assumptions

`intelligence.scenario` resets a local random generator to 2205 for each route. Common draws by stop position help compare alternatives. For each of 1,000 trials it samples one uniform day-wide travel uplift from zero to the selected percentage. At each stop, independent draws determine owner availability and uniform extra service minutes. An unavailable owner consumes the smaller of three minutes and the configured service time. The simulation continues through all planned stops even after overtime. The maximum-delay timeline assumes everyone is present.

The finish percentage counts routes ending within the budget. The all-owner percentage counts trials in which every conversation finished within budget. Expected visits is the mean number of such conversations per trial. Shorter service when an owner is absent can improve the time metric while reducing actual contact. The displayed 90th percentile rounds up the 900th sorted duration. The suggested alternative maximizes priority among frontier candidates whose 90th percentile fits. Unavailable owners, travel delays and overruns are adjustable assumptions. A production version would compare them with timestamped field observations, model different outlets and validate the distributions prospectively.

### Execution measurements

`storage.init` adds the covering index `ix_town(town, code)` idempotently. `storage.load` retrieves territory codes in SQLite before constructing Python records. The manager’s all-territory view retains all codes. `intelligence.profile` compares SQL filtering against a full ordered code and town read followed by Python filtering, checks equality and reports the actual SQLite query plan. This deliberately executes both paths in the simulator only. Rows shown count the records returned to Python. The counters for the bounded distance cache cover the route comparison interval and may include concurrent requests. Timings use a monotonic performance clock. They are sensitive to cache state, runtime and device. The display makes no guaranteed speedup claim.

### Clean snapshot results

| Budget | Auto chooses Greedy | Auto chooses Beam | Total points | Budget violations |
|---|---:|---:|---:|---:|
| 60 min | 7 | 5 | 908.9 | 0 |
| 90 min | 6 | 6 | 1,312.0 | 0 |
| 120 min | 4 | 8 | 1,603.1 | 0 |

Each row uses all 12 territories with the initial controls, no visits or pins and the same weights. Nearest won none of these comparisons. These are internal priority totals. The existing 108-run benchmark continues to report the underlying three strategies separately.
