# How AI helped build CounterBrief

I used **OpenAI Codex (GPT-6)** throughout development, **OpenAI Sound** for the demo voice and **Whisper tiny.en** for a transcription check. Codex wrote substantial parts of the implementation, tests and documentation. The most useful check on its work was a question anyone can answer with the supplied spreadsheet.

## Where did sixteen shops go?

The first AI-assisted analysis counted **51** Madurai outlets. The dashboard showed **67**. The original search ignored case and assumed everyone wrote the town name in full.

Grouping the original `Town` values in [outlets.csv](data/outlets.csv) after trimming spaces and lowercasing exposed the discrepancy.

| Raw spelling after case folding | Outlets |
| --- | ---: |
| madurai | 51 |
| mdu | 16 |
| **Prakash’s territory** | **67** |

The route planner could have produced a perfectly feasible route while overlooking almost a quarter of the territory. A promise due at one of those shops would never have entered the candidate list.

The fix lives in [catalog.town](catalog.py). It resolves known aliases before matching a town to a BDM. The original rows stay intact so a reviewer can trace the result. [Evidence.test_snapshot](test_app.py) independently checks the literal count of 51 and the normalized total of 67.

To reproduce the check inside the running container, run `docker compose exec counterbrief python3 -m unittest test_app.Evidence.test_snapshot`.

## What I asked each tool to do

| Tool | Work delegated | How the result was checked |
| --- | --- | --- |
| Codex · data and architecture | Inspect the four CSVs, design a local Python and SQLite application, separate imported history from new visits and link follow-ups to their source visit. | Compare raw counts, test shared coordinates, retry a save and restart the service. |
| Codex · planning | Implement nearest neighbour, greedy insertion and beam search. Show the cost of pinning a stop before changing the plan. | Run all three methods across 12 territories and three budgets. Check every run for time violations and inspect the actual stop changes. |
| Codex · modelling | Write chronological billing features, logistic and XGBoost training code, evaluation and feature contributions. | Reproduce the exported predictions. Keep risk out of ranking after XGBoost missed the June validation threshold. |
| Codex · interface and debugging | Build the mobile and desktop views, evidence drawers, five questions, draft extraction and offline submission queue. | Run Playwright journeys against disposable databases, inspect screenshots and check that reconnecting saves just once. |
| Codex · delivery | Write the Docker configuration, GitHub Actions checks, documentation, demo automation and narration script. | Launch on a clean Ubuntu runner, check HTTP responses and restart persistence. Compare the walkthrough with the supplied rows. |
| OpenAI Sound · narration | Read a timed English script using a synthetic catalog voice. | Align the voice track with the recorded screens and check duration, audio levels and playback decoding. The narrator is synthetic. |

I used faster-whisper locally to compare the rendered sections with the script. Its transcript flagged a possible repetition of “five units” in the note scene. I edited the phrase and checked the revised transcript for a single request and the Friday callback. Speech recognition can mishear names, so the captions use the scripted names and outlet codes.

Python, SQLite, scikit-learn, XGBoost, Playwright and FFmpeg performed the data processing, fitting, testing and media work. The screen recording shows the actual application on a temporary database. For the dark interface revision, Codex changed the navigation, route and billing graphics, and Playwright camera cues. I chose the dark command-center direction. The edit reuses earlier Sound narration where the workflow is unchanged and adds three new voice segments covering Copilot, simulated outcomes and the route trade-off. FFmpeg adds a chapter guide in the sidebar, embedded chapters and English captions. The guide appears only in the video.

Codex also packaged the existing Python functions for GitHub Pages using Pyodide, added browser-local persistence and ran Playwright against the hosted demo. No API key or external language model is used by the browser edition.

## A second mistake found during rehearsal

The note extractor understood “5 units” but missed “five units” in the actual demo sentence. The original pattern accepted digits only. [copilot.draft](copilot.py) now handles number words through twelve. [Evidence.test_spoken_quantity](test_app.py) checks the sentence, and the browser rehearsal checks that the review screen shows five units. The rep still confirms the draft.

## What runs when a reviewer opens the app?

The default walkthrough needs no AI account or API key. Local code retrieves evidence by outlet ID, builds questions from templates and extracts a draft from a short English note. An optional OpenAI-compatible provider can reorder approved questions. Tests simulated valid responses, unavailable service and invalid evidence. No live provider call was verified. The machine learning experiment uses exported predictions.

Shivram specified the field workflow, supplied the demo scenario and confirmed redistribution rights. Codex and automated checks performed the technical verification described here. Independent human acceptance testing and physical phone testing remain open. See the [feature matrix](VERIFICATION.md) for scope.

## Post-take-home extension · Day simulator

After the initial take-home, I asked Codex to extend the released app with five connected planning tools and keep the same free deployment. This additional work falls outside the original eight-hour scope.

Codex implemented the three-solver comparison, the read-only route scenario, seeded Monte Carlo trials, a sampled Pareto frontier and the indexed SQLite comparison. It wrote the tests and browser controls, recorded the updated workflow with Playwright and updated the documentation. Sound generated the additional narration in the same synthetic voice. The simulator uses local mathematics and the original data. Its uncertainty inputs are explicit assumptions, with no learned probability model.

One review caught a misleading recommendation. The initial interface called the highest-scoring route inside the 90th-percentile budget “safer” even if a reviewer had already picked a shorter route that also met the budget. The action now offers a higher score in that case. Automated checks also compare every displayed frontier choice with a fresh planner preview, verify no simulation writes into visit history, and exercise both zero disruption and complete owner unavailability.

## Interface design pass

Codex authored the animated SVG filament, route selection, question navigation, numbered preparation guide, strategy cards and trial visualization. The filament and background lines are decorative. The map markers come from outlet coordinates. Trial marks aggregate the simulator results into three mutually exclusive outcomes. The public Copilot continues to use local rules and outlet-specific evidence. No new model was trained for the redesign.
