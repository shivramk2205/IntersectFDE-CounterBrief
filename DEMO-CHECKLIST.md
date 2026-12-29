# Recording checklist

## Before sharing the screen

- Use a fresh checkout or a separate Compose project with an unused named volume. Ensure port 8000 is free. Avoid the database used for personal exploration. Open only the application in a clean desktop browser profile. Hide bookmarks, notifications and other windows.
- Run `docker compose up --build`. Wait for [health](http://localhost:8000/health) to say ok and modelLoaded. No key is required. Open [Today](http://localhost:8000). Use the full desktop sidebar at 1440 × 900 or larger. Leave the script on a second screen.
- Set Prakash M · Madurai · BDM002. Confirm 67 outlets, no visits today, no tasks and a 90-minute budget. Origin OA0052, maximum five, 15 minutes each, 20 km/h, greedy priority, initial weights. Check no pending sync and no pins.
- Keep [the original billing CSV](data/billing-monthly.csv) available in a second tab at lines 2127–2128. The on-camera path **Outlets → OA0812 → Brief → Billing rows** opens the same values from the app. Original numbers are 35 / 4515000 and 48 / 4512000.
- Copy the text below before recording. Keep the microphone off for a silent rehearsal, then test your voice level before the final take.

```text
The owner requested five units and asked for a better margin. I promised to check with the distributor and call him on Friday.
```

## Rehearse the checkpoints

| Clock | Expected screen and evidence |
|---|---|
| 00:00 | Today. Thangam Telecom is first. |
| 00:25 | Billing rows. +13 units and −₹3,000. V00674 appears in the branch history as a reported complaint. |
| 01:00 | Select Sri Krishna Electronics · OA0215. Next question → Compare June and July → sources. Verify 34 then 12 units. |
| 01:30 | Beat Planner. OA0728 → OA0215 → OA0673 → OA0772. 80 minutes and 107.1 points. |
| 02:11 | Day simulator. Beam scores 108.6 in 77 min. Default simulated on-time rate 57.3%. No disruption → 100%. Reset assumptions → 57.3%. Select 57 min, inspect the 33-minute buffer and SQL index, then Back to beat. |
| 03:15 | Pin OA0812. The fourth stop changes, adding 4.2 travel minutes and reducing priority by 10.2. Accept at 85 minutes. |
| 03:50 | Branch brief → Prep → Start visit. Both OA0169 and OA0812 share 9.886453, 78.094188. Confirm OA0812. |
| 04:25 | First answer “Check demand and margin”. Paste the note. Review five requested units, margin, action, Prakash M and next Friday. For the recorded date of 29 December 2026 that is 1 January 2027. |
| 04:56 | Save. The recording goes directly to the pinned branch, so 53 minutes remain after its estimated travel and reported service. Follow-ups → Visit #1. |
| 05:15 | Intelligence Lab. Madurai scores 71.4, 107.1 and 108.6. July n=329. Both learned models have 95% precision at 20. Risk stays out of ranking. |
| 05:50 | Insights. 820 outlets, 5,904 legacy reports, one app visit and one open task. |
| 06:10 | Today. Explain payments exclusion and the startup command. |

## Recovery without losing records

- If the beat differs, check date, profile, weights, origin, pending previews and visits already recorded today. Select **Restore previous beat** for an unaccepted scenario. A previous save is persistent. Avoid repeating it.
- For a clean retake, stop the old stack with Ctrl+C and use a new project name, for example `docker compose -p cb-take-two up --build`. Use a fresh browser profile to isolate IndexedDB. Never remove the existing volume. For a local Python rehearsal, set COUNTERBRIEF_DB to a fresh, writable filename before launching.
- If the network drops, keep the form open. Check the pending indicator before retrying. After reconnect, inspect Follow-ups for a single record. A device queue is not proof of sync.
- If the app cannot load, use the [narrated walkthrough](media/CounterBrief.mp4) as a clearly identified backup. No live provider, GPS permission or map server is needed.
- For a separate adaptive demo after the take, start another stop, confirm its code, choose **Owner unavailable**, review and save. Check the updated budget. Do not mix these records into a fresh take.
