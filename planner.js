import { filament, spark } from "./visuals.js";
import {
  points,
  mon,
  S,
  h,
  icon,
  btn,
  options,
  openTasks,
  due,
  empty,
  label,
  metric,
  top,
  reason,
  comparison,
  map,
  timeline,
  day,
} from "./ui.js";
export function tasks(d) {
  return Object.entries(d.area)
    .flatMap(([k, o]) => o.tasks.map((t) => ({ ...t, k, name: o.name })))
    .sort((a, b) => a.due.localeCompare(b.due));
}
export function taskCard(t) {
  return `<section class="task"><div class="row"><strong>${h(t.action)}</strong><b class="${!t.done && t.due < S.data.today ? "red" : ""}">${t.done ? "Complete" : day(t.due, true)}</b></div>
 <p>${h(t.owner)} · ${btn("brief", h(t.name), t.k, "link")}</p><div class="actions">${t.done ? btn("reopen", "Reopen", t.id, "soft", "undo-2") : btn("complete", "Complete", t.id, "soft", "check") + btn("reschedule", "Reschedule", t.id, "plain") + (S.data.area[t.k].xy && !S.data.area[t.k].completed ? btn("urgent", "Add to beat", t.k, "plain", "pin") : "")}${btn("origin", "Visit #" + t.visit, t.visit, "link")}</div></section>`;
}
export function today() {
  const d = S.data,
    k = d.route.includes(S.focusStop) ? S.focusStop : d.route[0],
    o = d.area[k],
    hour = +d.now.slice(11, 13),
    list = tasks(d).filter((t) => !t.done && t.due <= d.today);
  const completed = Object.values(d.area).filter((o) => o.completed).length;
  const focused = d.route.indexOf(k);
  const question = S.question || 0;
  const n = d.route.length + completed;
  const used = Math.min(100, (100 * d.total) / Math.max(d.cfg.budget, 1));
  const budgetDial = `<div class="budgetDial" aria-label="${d.total} minutes planned of ${d.cfg.budget}">
    <svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><circle cx="40" cy="40" r="34" pathLength="100" stroke-dasharray="${used} 100"/></svg>
    <strong>${d.total}<small>min</small></strong></div>`;
  const summary = (symbol, name, value) =>
    `<div class="dayMetric"><i>${icon(symbol, 19)}</i>${metric(name, value)}</div>`;

  return (
    top(
      `Good ${hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"}, ${h(d.bdms[d.bdm][0].split(" ")[0])}.`,
      `${d.bdms[d.bdm][1]} · ${Object.keys(d.area).length} outlets · ${day(d.today, true)}`,
      btn("nav", "Build my beat", "Beat", "outline", "route"),
    ) +
    `<div class="stats dayMetrics">${summary("route", "Planned stops", d.route.length)}${summary("store", "Visited today", completed)}${summary("list-checks", "Follow-ups due", list.length)}${summary("navigation", "Time available", d.cfg.budget + " min")}<progress max="${n || 1}" value="${completed}" aria-label="Route progress"></progress></div>
 <div class="columns daily"><div class="stack"><section class="card feature signal">
 <div class="copilotTitle">${spark} Counter Copilot <span>${h(o?.brief.mode || "Local rules")}</span></div>
 ${
   o
     ? `<div class="signalTop"><div><small>${focused === 0 ? "Next visit" : "Selected visit"} · ${String(focused + 1).padStart(2, "0")} / ${String(d.route.length).padStart(2, "0")}</small>
 <h2>${h(o.name)}</h2><p>${k} · ${h(o.kind)}</p><div class="leg">${icon("navigation", 15)} ${d.legs[focused]} km <em></em>${d.cfg.service} min visit</div></div>${filament()}</div>
 <div class="signalNote"><div><strong>Why this stop</strong>${btn("why", "See score", k, "link", "arrow-right")}</div><p>${reason(o)}${openTasks(o).length ? "<br>" + h(openTasks(o)[0].action) : ""}</p></div>
 <div class="actions">${btn("visit", "Start visit", k, "primary", "arrow-right")}${btn("prep", "Prep in 20s", k, "outline", "book-open")}${btn("brief", "View brief", k, "link")}</div>`
     : empty(
         "Ready for a new beat",
         d.conflict
           ? "Pinned visits exceed your available time."
           : "No remaining stops fit.",
         btn("nav", "Edit beat", "Beat", "primary"),
       )
 }</section>
 ${
   o
     ? `<section class="card opener"><div class="row">${label("Conversation starter", "book-open")}${btn("prep", o.brief.refs.length + " sources", k, "link", "file-text")}</div><p aria-live="polite">“${h(o.brief.prompts[question])}”</p>
<div class="questionNav"><div>${o.brief.prompts.map((_, i) => `<button data-a="question" data-k="${i}" aria-label="Question ${i + 1}" aria-pressed="${question === i}"><i></i></button>`).join("")}</div>
${btn("question", question === o.brief.prompts.length - 1 ? "First question" : "Next question", (question + 1) % o.brief.prompts.length, "link", "arrow-right")}</div>
<details><summary>Compare June and July</summary>${comparison(o)}</details></section>`
     : ""
 }
 <section class="card"><div class="row"><h2>Needs attention</h2>${btn("nav", "All tasks", "Tasks", "link")}</div>${list.slice(0, 3).map(taskCard).join("") || empty("All caught up", "No overdue or due commitments today.")}</section></div>
 <div class="stack"><section class="card dayRoute"><div class="routeHeading">${budgetDial}<div><h2>Today’s route</h2><p>${d.travel} min travel · ${Math.max(0,d.cfg.budget-d.total)} min spare</p></div>${btn("nav", "Edit beat", "Beat", "link", "route")}</div>${map(d)}<div class="stopHeader">Choose a stop for Copilot</div>${d.route.map((k, i) => `<button class="focusRow" data-a="focusStop" data-k="${k}" aria-pressed="${i === focused}"><span class="num">${i + 1}</span><strong>${h(d.area[k].name)}</strong><small>${d.legs[i]} km</small>${icon("arrow-right", 15)}</button>`).join("")}<div class="simEntry">${btn("openTwin", "Stress-test route", "", "soft", "flask-conical")}</div></section></div></div>
 <div class="actions card quick">${btn("nav", "Find an outlet", "Outlets", "plain", "search")}${btn("unplanned", "Record unplanned visit", "", "plain", "plus")}${btn("capture", "Capture a follow-up", "", "plain", "list-checks")}</div>`
  );
}
export function routeDiff(a, d) {
  const added = d.route.filter((k) => !a.route.includes(k)),
    lost = a.route.filter((k) => !d.route.includes(k));
  const names = (x) => x.map((k) => h(d.area[k].name)).join(", ");
  const delta = (n) => (n > 0 ? "+" : "") + Number(n.toFixed(1));
  const strip = (route, title, changed) =>
    `<div class="routeStrip"><small>${title}</small><div>${route.map((k, i) => btn("brief", h(d.area[k].name), k, changed.includes(k) ? "changed" : "")).join("<span>→</span>") || "<small>No stops</small>"}</div></div>`;
  const metrics = [
    ["Stops", a.route.length, d.route.length],
    ["Total min", a.total, d.total],
    ["Travel min", a.travel, d.travel],
    ["Priority", a.points, d.points],
    ["Due tasks", a.due, d.due],
  ];
  return `<section class="card simulation"><div class="row">${label("Explore a different beat", "layers")}<b class="${d.conflict ? "red" : ""}">${d.conflict ? "Conflict" : "Feasible"}</b></div>
 ${
   d.conflict
     ? `<div class="warn">Pins require ${d.conflict} min. You have ${d.cfg.budget} min. Unpin a stop or increase your budget.</div>`
     : `<h2>${added.length ? "Add " + names(added) : lost.length ? "Shorter stop list" : "Same outlets"}${lost.length ? " · Remove " + names(lost) : ""}</h2>
 <p>${delta(d.total - a.total)} minutes overall, ${delta(d.travel - a.travel)} travel minutes and ${delta(d.points - a.points)} priority points. ${d.cfg.budget - d.total} minutes remain.</p>
 ${strip(a.route, "Current", lost)}${strip(d.route, "Proposed", added)}
 <div class="scroll"><table><thead><tr><th>Measure</th><th>Current</th><th>Proposed</th><th>Change</th></tr></thead><tbody>${metrics.map(([name, x, y]) => `<tr><td>${name}</td><td>${x}</td><td><strong>${y}</strong></td><td>${delta(y - x)}</td></tr>`).join("")}</tbody></table></div>`
 }
 <div class="actions">${d.conflict ? "" : btn("accept", "Accept new beat", "", "primary", "check")}${btn("restore", "Restore previous beat", "", "outline", "undo-2")}</div></section>`;
}
export function beat() {
  const d = S.preview || S.data,
    c = d.cfg;
  const choices = Object.fromEntries(
    Object.entries(d.area)
      .filter(([, o]) => o.xy)
      .map(([k, o]) => [k, o.name + " · " + k])
      .sort((a, b) => a[1].localeCompare(b[1])),
  );
  return (
    top(
      "Beat planner",
      "Explore a different beat before changing your day.",
      `<div class="actions">${btn("openTwin", "Day simulator", "", "primary", "flask-conical")}${btn("urgentSearch", "Add urgent visit", "", "outline", "plus")}</div>`,
    ) +
    `<form id="controls" class="card"><div class="fields"><label>Starting outlet<select name="start">${options(choices, c.start)}</select></label><label>Minutes available<input type="number" name="budget" min="0" max="1440" required value="${c.budget}"></label><label>Strategy<select name="method">${options({ Nearest: "Nearest neighbour", Greedy: "Greedy priority", Beam: "Beam search", Auto: "Auto optimize" }, c.method)}</select></label></div>
 <div class="actions">${[60, 90, 120, 240].map((x) => btn("budget", x < 120 ? x + " min" : x / 60 + " hr", x, c.budget === x ? "selected" : "soft")).join("")}${btn("custom", "Custom", "", "plain")}<button class="primary">Preview beat</button></div>
 <details><summary>Visit time, speed, stops & priority weights</summary><div class="fields">${[
   ["service", "Visit minutes", 180],
   ["speed", "Speed km/h", 150],
   ["limit", "Max stops", 5],
 ]
   .map(
     ([k, name, max]) =>
       `<label>${name}<input required type="number" min="1" max="${max}" name="${k}" value="${c[k]}"></label>`,
   )
   .join("")}
 ${Object.entries(c.weights)
   .map(
     ([k, v]) =>
       `<label>${k}<input required type="number" name="w_${k}" min="0" max="100" value="${v}"></label>`,
   )
   .join(
     "",
   )}</div><p>Weights are point caps. Risk is currently ${d.active ? "enabled" : "excluded by validation"}. Reported history carries half the visit-gap weight.</p></details>
 <details><summary>Counter Copilot · plan with a short instruction</summary><label>Local rules · use a code or time<input name="instruction" placeholder="Pin OA0812 for 90 min"></label><button class="outline">Preview instruction</button></details>
 ${c.pins.length || c.skip.length ? `<div class="actions">${c.pins.map((k) => btn("pin", "Unpin " + k, k, "soft")).join("")}${c.skip.map((k) => btn("undoSkip", "Restore " + k, k, "plain")).join("")}</div>` : ""}</form>
 ${d.selected ? `<p class="callout">Auto selected ${h(d.selected)} · ${d.comparisons.map((x) => x.method + " " + x.points + " pts").join(" · ")}. Highest priority wins, then shortest time.</p>` : ""}
 ${S.preview ? routeDiff(S.data, d) : d.conflict ? `<p class="warn">Your pins require ${d.conflict} minutes.</p>` : ""}
 <div class="columns reverse"><section class="card"><div class="row"><h2>${S.preview ? "Proposed" : "Current"} route</h2><b>${d.route.length} stops</b></div>
 ${timeline(d)}</section><div class="stack"><section class="card sticky"><h2>${d.total} / ${c.budget} min</h2><p><span class="journeyTime">${d.travel} min travel</span> · <span class="visitTime">${d.route.length * c.service} min visiting</span> · ${d.points} pts</p><div class="allocation" aria-hidden="true"><i style="width:${100*d.travel/c.budget}%"></i><i style="width:${100*d.route.length*c.service/c.budget}%"></i></div>${map(d)}<p>Outward estimate at ${c.speed} km/h. No return leg, road routing or traffic.</p>${btn("nav", "Pin or exclude outlets", "Outlets", "link", "store")}</section></div></div>`
  );
}
export function inbox() {
  return (
    top(
      "Follow-ups",
      S.data.bdms[S.bdm][1] + " · Switch territory using your profile.",
      btn("capture", "New follow-up", "", "primary", "plus"),
    ) +
    `<input type="search" id="tasksearch" placeholder="Filter by outlet name or code" aria-label="Filter by outlet"><div id="tasks">${taskList("")}</div>`
  );
}
export function taskList(q) {
  const list = tasks(S.data).filter((t) =>
    (t.name + " " + t.k).toLowerCase().includes(q.toLowerCase()),
  );
  const groups = ["Overdue", "Today", "Upcoming", "Completed"];
  return groups
    .map((name, i) => {
      const rows = list.filter(
        (t) =>
          (t.done
            ? 3
            : t.due < S.data.today
              ? 0
              : t.due === S.data.today
                ? 1
                : 2) === i,
      );
      return `<div class="card block"><h2>${name} <b>${rows.length}</b></h2>${rows.map(taskCard).join("") || "<p>No matching commitments.</p>"}</div>`;
    })
    .join("");
}
export function directory() {
  const d = S.data;
  return (
    top(
      "Outlets",
      `${d.bdms[S.bdm][1]} · ${Object.keys(d.area).length} records`,
    ) +
    `<div class="card"><input id="query" type="search" placeholder="Outlet name or code" aria-label="Search outlets" value="${h(S.query)}"><div class="actions">${["All", "Pinned", "Open tasks", "Shared", "Manual only"].map((k) => btn("filter", k, k, S.filter === k ? "selected" : "soft")).join("")}</div></div><div id="results" class="tiles">${results()}</div>`
  );
}
function unitTrend(o) {
  const months = S.data.months;
  const values = months.map((m) => o.bills[m]?.[0]);
  const max = Math.max(1, ...values.map((v) => Math.abs(v ?? 0)));
  const bars = values.map((v, i) => {
    const title = mon(months[i]) + " · " + (v == null ? "No record" : v + " units");
    return `<span title="${h(title)}"><i style="height:${Math.abs(v ?? 0) / max * 100}%"></i>${v ?? "–"}</span>`;
  });
  return `<div class="unitTrend"><small>Units<br>${mon(months[0])}–${mon(months.at(-1))}</small>${bars.join("")}</div>`;
}

export function results() {
  const d = S.preview || S.data;
  return (
    Object.entries(d.area)
      .filter(
        ([k, o]) =>
          (k + " " + o.name)
            .toLowerCase()
            .includes(S.query.trim().toLowerCase()) &&
          {
            All: true,
            Pinned: d.cfg.pins.includes(k),
            "Open tasks": openTasks(o).length,
            Shared: o.candidates.length,
            "Manual only": !o.xy,
          }[S.filter],
      )
      .sort((a, b) => a[1].name.localeCompare(b[1].name))
      .map(
        ([k, o]) =>
          `<section class="card"><small>${k} · ${h(o.status)}${o.completed ? " · Visited today" : ""}</small><h3>${h(o.name)}</h3><p>${o.kind} · ${o.candidates.length ? "Check identity" : o.xy ? points(o) + " pts" : "Manual only"}</p>${unitTrend(o)}<div class="actions">${btn("brief", "Brief", k, "outline", "book-open")}${btn("visit", "Start visit", k, "primary")}${o.xy && !o.completed ? btn("pin", d.cfg.pins.includes(k) ? "Unpin" : "Pin", k, "soft", "pin") + btn(d.cfg.skip.includes(k) ? "undoSkip" : "skip", d.cfg.skip.includes(k) ? "Restore" : "Exclude", k, "plain") : ""}</div></section>`,
      )
      .join("") ||
    empty("No matching outlets", "Try a shorter name or a different filter.")
  );
}
