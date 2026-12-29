# CounterBrief · narrated walkthrough

[Play the video](CounterBrief.mp4) · [English subtitles](CounterBrief.srt)

This edited transcript follows the synthetic narrator. The application screens were recorded in Playwright.

## 0:00 · A morning in Madurai

Imagine you have ninety minutes, sixty-seven shops, and a promise to call one owner back. Where do you start?

This is CounterBrief, built by Shivram Krishnamoorthy at PSG. Let's follow Prakash through a morning in Madurai.

Watch how one billing record changes his route, his conversation, and what he does next.

Under Outlets, he searches for OA0812, the Meenakshi Traders branch. Let's open its billing rows.

## 0:30 · The billing puzzle

Here's the puzzle. The branch sold more units in July, but the total billed value went down.

Look at June. Thirty-five units, worth ₹45,15,000.

In July, forty-eight units, worth ₹45,12,000.

That's thirteen more units and three thousand rupees less. So Prakash can ask, did customers switch models, or did the discount change?

## 1:00 · Counter Copilot

Before Prakash walks in, what should he actually ask?

Watch Counter Copilot as I select the second stop on his route.

I can try another opening question, then check the numbers behind it.

That matters when a shopkeeper asks, where did you get that from?

The visit prep brings the evidence and the next steps together.

Prakash still decides how to start the conversation.

## 1:30 · Planning ninety minutes

Now, how does he decide which shops deserve a visit? Open Beat, and give the planner ninety minutes.

It tries each shop at different points along the route. Each time, it picks the insertion that adds the most priority for every extra minute.

Open Why this stop, and the score breaks down. A promise that's due gets priority. An old visit report carries less weight than a confirmed visit.

The four stops take eighty minutes, including about twenty minutes of travel. That's an estimate from straight-line distances. Live traffic was deliberately left out because the data doesn't support it.

## 2:11 · Stress-testing the route

Seventy-seven minutes sounds comfortable. But what if a visit runs long?

Beam search wins on priority points. Let's see how often it finishes on time.

Each dot represents one of a thousand simulated mornings, with delays and owner availability.

Five hundred and seventy-three finish on time. Only two hundred and forty-one also meet every owner.

Take away the disruptions, and every run finishes within budget. That's our sanity check.

## 2:41 · Trade-offs and execution

Back under the original assumptions, each point here is a different trade-off.

Let's give up some priority and pick the fifty-seven minute route.

That leaves thirty-three minutes spare. Nine out of ten runs finish within seventy-one minutes.

We can even follow the journey stop by stop.

Behind the scenes, an index narrows eight hundred and twenty outlets to sixty-seven.

The execution trace shows what gets reused.

## 3:11 · The cost of a pin

But Prakash knows something the planner doesn't. The branch owner can meet him today. Let's pin that shop.

Watch the comparison. Meenakshi Traders comes in, Ganesh Cellpoint drops out, and the trip grows from eighty to eighty-five minutes.

The score falls from 107.1 to 96.9. Those are priority points, not rupees.

That's why the preview matters. Prakash can see exactly what he's giving up, then accept the change while the owner is available.

## 3:46 · Two shops at one location

Back at the branch, the brief turns the billing change into a question. The rep can check the evidence behind it.

Now start a visit. See those two choices? Both shops have exactly the same coordinates.

Even a perfect GPS reading couldn't tell us which counter Prakash is standing at. A wrong guess would put today's promise on the wrong account.

CounterBrief keeps each shop's history under its own outlet code. Prakash checks the branch details, then confirms the code ending in eight one two.

## 4:21 · From notes to a promise

Five questions guide the conversation. Prakash wants to understand demand and margin.

Listen to how little he needs to type when the conversation ends.

The owner requested five units and asked for a better margin.

I promised to check with the distributor and call him on Friday.

The local parser picks out five units and drafts a follow-up.

Prakash checks the wording, the person responsible, and the date before he saves.

## 4:56 · Following up and comparing routes

The plan now adjusts to the time left. And here's Friday's call in Follow-ups.

Open the original visit and you can see why that call matters. The promise stays attached to the branch.

How do we know the planner helps? In the Intelligence Lab, compare the same ninety minutes in Madurai. The nearest route fits five stops.

Greedy fits four, but captures more priority. Beam search keeps several routes open and edges ahead here. Across all twelve territories, greedy wins overall.

## 5:30 · Testing the model and checking the data

There's another useful result. On July data, both logistic regression and XGBoost found nineteen billing lapses in their top twenty.

The more complex model missed its earlier validation target. So the live planner still uses rules that Prakash can inspect.

In Insights, a manager can see coverage and outstanding commitments. But even a simple count needs checking. An early AI analysis found only fifty-one Madurai shops.

Grouping the raw town names revealed sixteen more under the abbreviation Mdu. A regression test now protects the full count of sixty-seven.

## 6:12 · Try it yourself

That's CounterBrief. One billing clue becomes a better question, a deliberate change of route, and a promise someone can follow up.

To try it, run `docker compose up --build`. Open localhost:8000. No API key required.
