# CounterBrief · extended voice script · 6:30

Use the desktop layout and the [rehearsal checklist](DEMO-CHECKLIST.md). Speak only the blockquotes. The action lines are cues. The [recorded demo](media/CounterBrief.mp4) follows this sequence with a separate [synthetic narration transcript](media/NARRATION.md). This version is for a personal presentation. Use a clean demonstration database.

## 00:00–00:25 · Today

**Show** Today with Prakash M · Madurai · BDM002 selected. Point to 67 outlets, the next visit and the route. At 00:21 choose **Outlets** and type **OA0812**. The innovation is a single daily decision view.

> Hi, I’m Shivram Krishnamoorthy from PSG. Imagine you’re Prakash, a business development manager covering sixty-seven outlets in Madurai. You’ve got ninety minutes before your next meeting. Where do you go, and what will you ask when you get there? I built CounterBrief to connect those two decisions. Let’s start with one real row from the assignment.

## 00:25–01:00 · Trace a supplied row

**Click** Meenakshi Traders - Branch → **Brief** → **Billing rows**. The billing-monthly.csv drawer shows the original OA0812 records. Point to the last two rows, then the question. At 00:57 choose **Close** → **Today**.

> This is Meenakshi Traders, the branch ending in eight one two. I’ll open its billing rows. June shows thirty-five units and forty-five lakh fifteen thousand rupees billed. In July it’s forty-eight units and forty-five lakh twelve thousand. That’s thirteen extra units, yet the billed value actually fell by three thousand rupees. So I’d ask the owner what changed in product mix or pricing. We don’t have individual product records, so that’s a question we can investigate.

## 01:00–01:30 · Counter Copilot

**Click** Sri Krishna Electronics under **Today’s route**. Choose **Next question** and expand **Compare June and July**. Open the sources link, point to the numbered brief and close it.

> Watch the second stop. When I select Sri Krishna Electronics, the marker moves and Copilot changes its question. Units went from thirty-four to twelve. I can ask about handset demand, then check the billing figures behind that question. The quick brief separates what changed from what still needs clarification. Prakash can start a useful conversation without guessing why sales fell.

## 01:30–02:11 · Plan a constrained route

**Click** Today → **Build my beat**. Keep Kumaran Agencies · OA0052 and Greedy priority. Click **90 min** → **Accept new beat**. Open **Why this stop?** for Thangam Telecom, then **Close**. Show the second stop. Keep the original beat for comparison.

> Back on Today, I’ll build Prakash’s beat. I’m starting at Kumaran Agencies with ninety minutes. Each visit gets fifteen minutes, plus estimated travel. The planner tries each eligible outlet in every possible position and looks for the most priority gained per extra minute. Here we get Thangam Telecom, Sri Krishna Electronics, Karpagam Cellpoint and Ganesh Cellpoint in eighty minutes. Why Thangam? There was earlier billing, followed by two months without positive billing recorded. That’s worth checking. At Sri Krishna, units dropped from thirty-four to twelve. Those are two quite different conversations.

## 02:11–03:15 · Stress-test the plan

**Click** Day simulator. Point to Beam and the trial grid. Click **No disruption**, then **Reset assumptions**. Under **Time vs priority** select **57 min**. Inspect the buffer, maximum-delay timeline and **Under the hood**. Click **Back to beat** and open Outlets.

> The highest priority route looks comfortable at seventy-seven minutes. But how often will it finish on time? Each dot is one simulated morning. With these assumptions, five hundred and seventy-three out of a thousand finish on time. Only two hundred and forty-one also meet every owner. Remove the disruptions and all thousand finish on time. That’s a useful check on the simulation.
>
> Now I’ll restore the assumptions. Each point here trades time for priority. The fifty-seven minute option leaves thirty-three minutes spare. Nine in ten simulated days finish within seventy-one minutes. There’s also a stop-by-stop timeline for maximum delays. Under the hood, SQLite selects sixty-seven records from eight hundred and twenty. The trace shows the index and how often the planner reuses distances. I can explore this without replacing the original plan.

## 03:15–03:50 · Explore a different beat

**Enter** OA0812 in Outlets. Click **Pin**. Show the changed outlet chips and comparison. At 03:42 click **Accept new beat**. Scroll to Meenakshi Traders - Branch and click its name. This is a reversible, computed alternative.

> Suppose Prakash knows the branch owner is available today. I’ll pin that outlet. Look at the two routes. Meenakshi replaces Ganesh Cellpoint. Both plans have four stops, but the new one takes eighty-five minutes and leaves five minutes spare. The score falls from a hundred and seven point one to ninety-six point nine. Those points express our business preferences. They don’t predict revenue. I can decide whether the opportunity is worth that trade-off. I’ll accept it.

## 03:50–04:25 · Identify the right counter

**Click** **Prep me in 20 seconds** → **Start visit**. Compare OA0812 and OA0169. Point to July billing and the matching signals. At 04:20 click **Confirm OA0812**. Five contextual prompts appear.

> Here’s the short briefing before I walk in. Now there’s a problem with relying on location. These two outlets share coordinates, the owner’s name and a phone number. The branch has forty-eight units in July. The other code has no July row. Combining them would put the conversation against the wrong history. CounterBrief keeps them separate and makes me confirm the code. That records my selection. It can’t prove that I met the owner.

## 04:25–05:15 · Capture the visit

**Type** “Check demand and margin” in the first answer. Click **Capture outcome →**. Keep **Productive conversation**, 15 minutes. Paste the following note exactly.

```text
The owner requested five units and asked for a better margin. I promised to check with the distributor and call him on Friday.
```

**Click** **Review & draft**. Verify 5 requested units, Prakash M and the next Friday. Keep **Save a commitment** checked. Click **Save visit**. Show the remaining beat, then **Follow-ups** → **Visit #1** → **Close**. The next screen is Intelligence Lab.

> The mobile specialist checklist has five prompts. I’ll capture the owner’s concern in plain English. The owner requested five units and asked for a better margin. I promised to check with the distributor and call him on Friday. Watch what happens when I review it. Five units are requested. I haven’t confirmed an order. The local parser suggests me as the owner and resolves Friday to a date I can correct. Saving writes the visit and commitment together. The planner updates the remaining time. In Follow-ups I can open the original visit and see exactly where that promise came from.

## 05:15–05:50 · Test the engineering choices

**Open** **Intelligence Lab**. Show the Madurai 90-minute comparison and scroll to **Billing lapse risk**. Focus on the July holdout and the activation rule. Then select **Insights**.

> I compared three strategies under the same constraints. Here beam search gets a hundred and eight point six points, just ahead of greedy. Across all twelve territories, greedy wins overall. I also trained a model to predict a missing positive billing record next month. On the July test, nineteen of its top twenty matched that outcome. But logistic regression matched that too, and XGBoost missed my earlier validation threshold. That’s why risk stays advisory.

## 05:50–06:10 · Inspect coverage

**Show** Insights → **All territories** and **All**. Point to the structured visit, open task and legacy count. Scroll to the coverage and outcome tables. Return to **Today**.

> Management sees the new visit and open commitment separately from five thousand nine hundred and four historical reports. Eight hundred and eleven reports lack a duration. I’d flag those as missing evidence. Drawing conclusions about an individual rep from those gaps would be unfair.

## 06:10–06:30 · Close

**Show** Today and its revised next stop. Leave the screen still. Explain the scope decision, reviewer startup and pilot measure.

> I deliberately left out payment collection because the source files don’t establish what anyone owes. To try CounterBrief, run docker compose up, double dash build, and open localhost on port eight thousand. In a pilot, I’d measure how often promised actions actually get completed on time. Thank you.
