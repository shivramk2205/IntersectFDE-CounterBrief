# AI usage and review

OpenAI Codex (GPT-6) read the supplied instructions, source files and existing application, proposed the implementation choices, authored the code and documentation, and ran the checks below. No additional coding model was used.

- Python, SQLite and shell checks profiled raw counts, normalized keys and dates, compared the original CSVs byte for byte, and exercised persistence and route constraints.
- Scikit-learn and XGBoost trained the logistic and tree experiments locally on CPU. A second training run produced byte-identical artifacts. The application reads predictions from the exported snapshot rather than running training at startup.
- The initial in-app browser test covered the original MVP. Playwright Chromium later exercised the redesigned app, including the entire mobile flow, manager views, task changes, offline retry and responsive screenshots. Codex reviewed images and corrected observed issues. Rollup checked the ES module build. Prettier and Ruff formatted source.
- The optional OpenAI-compatible adapter was tested with simulated responses and an unavailable provider. No funded model endpoint was called. Local prep, exact-key retrieval, note parsing and planning are deterministic. Configured generation can reorder only a validated list of prepared questions.

## Observed mistakes and fixes

1. The original MVP returned an empty HTTP response for its first Madurai plan. A direct handler call showed IndexError from reading a second field on a one-field fallback for missing billing. Membership checks preserved absent months. During the scoring redesign a separate TypeError exposed a missing denominator when the prior row was absent. The normalized loss now defaults to zero without a comparison. Sparse billing tests and all-territory runs exercise both cases.
2. The first redesigned mobile screenshot showed the Outlets tab highlighted over the old Beat page. A toast read “points is not defined”. I imported the shared scoring helper, then reran navigation with a directory-specific selector. The same review caught benchmark labels breaking into individual letters. I fixed table sizing and checked the new screenshots.
3. The first browser journey stalled in the reschedule sheet. No task request reached the server. An input named id shadowed form.id. Using getAttribute('id') fixed form dispatch, including the source-row form. The rerun completed rescheduling, completion, reopening and reload.
4. The supplied analysis flagged an earlier 51-record Madurai count. I reproduced that result with case normalization only, then verified the 16 Mdu records bring the territory to 67. The snapshot regression test checks both counts. The initial assumption that casing was the only issue would have hidden 16 candidate counters and their tasks. Grouping the raw Town values exposed the separate abbreviation. catalog.town maps Mdu before matching the territory. Evidence.test_snapshot in test_app.py checks the literal and normalized populations.

5. The original quantity extractor recognized “5 units” but missed the requested rehearsal wording “five units”. Reviewing the digit-only pattern exposed the gap. I added number words through twelve and verified the exact supplied sentence with Evidence.test_spoken_quantity and the real browser rehearsal.

## Design and release decisions

Codex helped turn the time budget into insertion, nearest-neighbour and beam-search implementations. The clean solver benchmark compares all three on the same inputs. Codex also wrote the point-in-time features, evaluation gate, native contribution export, responsive ES module views, Compose setup, GitHub workflow and Playwright rehearsal. The MP4 is a recording of the application running against a temporary database. FFmpeg converts browser video to H.264. There is no generated narration.

## Scope of verification

Review was performed by the coding assistant and automated checks. Shivram specified the business workflow, reviewed the architecture choice and confirmed redistribution rights. Independent human acceptance testing, a hardware phone test and live LLM inference are not claimed. Docker is checked separately on the hosted runner. See VERIFICATION.md for the feature matrix and remaining limitations.
