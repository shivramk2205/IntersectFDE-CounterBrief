import {
  S,
  h,
  btn,
  top,
  metric,
  pct,
  label,
  chip,
  day,
  mon,
  money,
  map,
  openTasks,
  options,
  empty,
} from "./ui.js";
const table = (head, rows) =>
  `<div class="scroll"><table><thead><tr>${head.map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${v}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const stats = (items) =>
  `<div class="stats">${items.map(([k, v]) => metric(k, v)).join("")}</div>`;
const dictTable = (obj) => table(["Measure", "Value"], Object.entries(obj));
export function lab() {
  const l = S.lab,
    e = l.evaluation,
    q = S.labBudget || 90;
  const rows = l.results.filter((r) => r.budget === q);
  const current = rows.filter((r) => r.bdm === S.bdm);
  const totals = ["Nearest", "Greedy", "Beam"].map((method) => {
    const list = rows.filter((r) => r.method === method);
    const sum = (k) => Number(list.reduce((a, r) => a + r[k], 0).toFixed(1));
    return [
      method,
      sum("points"),
      sum("travel"),
      sum("total"),
      list.reduce((a, r) => a + r.route.length, 0),
      sum("due"),
      sum("runtime"),
      sum("violations"),
    ];
  });
  const maxPoints = Math.max(...current.map((r) => r.points), 1);
  const headers = [
    "Method",
    "Points",
    "Travel min",
    "Total min",
    "Stops",
    "Due",
    "ms",
    "Over budget",
  ];
  return (
    top(
      "Intelligence Lab",
      "Reproducible comparisons · source evidence · reliability",
      btn("openTwin", "Day simulator", "", "primary", "flask-conical"),
    ) +
    `<section class="card block">${label("01 / Route strategies", "route")}<div class="row"><h2>${S.data.bdms[S.bdm][1]} · ${q} minutes</h2><form class="actions" id="labform"><input aria-label="Benchmark minutes" type="number" min="1" max="1440" name="budget" value="${q}" required><button class="primary">Rerun</button></form></div>
 <p>Same eligible outlets, default territory origin, 15 min visits and 20 km/h. Uses current weights and excludes today’s completed outlets. No pins, no return.</p>
 <div class="labRace">${current.map((r) => `<div class="racer ${r.points === maxPoints ? "leader" : ""}"><div class="row"><strong>${r.method}</strong>${r.points === maxPoints ? "<small>Top score</small>" : ""}</div><div class="raceValue">${r.points} <small>pts</small></div><progress max="${maxPoints}" value="${r.points}" aria-label="${r.method} priority"></progress><small>${r.route.length} stops · ${r.total} min · ${r.travel} min travel</small></div>`).join("")}</div>
 ${table(
   headers,
   current.map((r) => [
     r.method,
     r.points,
     r.travel,
     r.total,
     r.route.length,
     r.due,
     r.runtime,
     r.violations,
   ]),
 )}
 <details><summary>All 12 territories · combined totals</summary>${table(headers, totals)}<p>Beam retains 12 feasible paths per depth. It can lose to a simpler strategy. Runtime varies by machine.</p>
 ${table(
   ["Territory", "Method", "Origin", "Beat"],
   rows.map((r) => [
     S.data.bdms[r.bdm][1],
     r.method,
     r.start,
     r.route.join(" → ") || "None",
   ]),
 )}</details></section>
 ${
   e
     ? `<section class="card block">${label("02 / Billing lapse risk", "chart-no-axes-combined")}<h2>Would positive billing be absent next month?</h2><p>Eligible if billed INR was positive in the current or previous month. A missing target row counts as no positive record. This cannot establish churn.</p>
 <div class="callout">${e.active ? "XGBoost passed the validation gate." : "Rule-based planning stays active. XGBoost did not clear the June validation gate."} July is a held-out test.</div>
 ${[
   ["July holdout", e.test],
   ["June validation", e.validation],
 ]
   .map(
     ([name, r]) =>
       `<h3>${name} · ${r.n} outlets · ${pct(r.prevalence)} positive</h3>${table(
         [
           "Model",
           "P@10",
           "P@20",
           "R@20",
           "PR-AUC¹",
           "ROC-AUC",
           "Brier",
           "TN / FP / FN / TP",
         ],
         Object.entries(r.metrics).map(([k, x]) => [
           k,
           ...[x.p10, x.p20, x.r20].map(pct),
           ...[x.ap, x.auc, x.brier].map((y) => y?.toFixed(3) ?? "—"),
           x.matrix.flat().join(" / "),
         ]),
       )}`,
   )
   .join("")}
 <small>¹ Average precision. Confusion threshold 0.5. Lower Brier is better. One holdout month, no evidence of visit impact.</small>
 <details><summary>Training configuration & features</summary><p>Gate · ≥0.03 average precision lift over both baselines, no lower P@20 and no higher Brier.</p><p>${e.schema.join(" · ")}</p><code>${h(JSON.stringify(e.config))}<br>${e.fingerprint}</code></details></section>`
     : "<p>Model fingerprint mismatch. Rules only.</p>"
 }
 <div class="columns"><section class="card">${label("03 / Data quality")}<h2>Source snapshot</h2>${dictTable({ ...l.counts, ...l.quality })}</section>
 <div class="stack"><section class="card">${label("04 / Reliability")}<h2>Inspect edge cases</h2><p>Open actual examples in your territory.</p>
 ${[
   ["No coordinates", (o) => !o.xy],
   ["Shared location", (o) => o.candidates.length],
   ["No billing", (o) => !Object.keys(o.bills).length],
   ["No legacy visit", (o) => !o.history.length],
 ]
   .map(([name, fn]) => {
     const k = Object.keys(S.data.area).find((k) => fn(S.data.area[k]));
     return `<div class="row task">${name}${k ? btn("brief", k, k, "link") : "None here"}</div>`;
   })
   .join("")}
 ${btn("impossible", "Simulate a 1-minute beat", "", "outline")}<p>The test suite checks provider timeout, invalid evidence and rollback. A confirmed offline submission queues on this device until sync.</p></section>
 <section class="card">${label("05 / Data lineage")}<h2>Open a CSV row</h2><form id="lineage"><label>Outlet, visit, BDM or outlet@month<input name="id" value="OA0812@2026-07" required></label><button class="primary">Inspect source</button></form></section></div></div>`
  );
}
export function insights() {
  const all = S.insights.area;
  const layers = [
    "All",
    "July positive",
    "No recent positive",
    "Legacy visit",
    "Open tasks",
    "Identity check",
  ];
  const area = Object.fromEntries(
    Object.entries(all).filter(
      ([, o]) =>
        (!S.region || o.town === S.region) &&
        [
          true,
          o.bills["2026-07"]?.[1] > 0,
          !S.data.months.slice(-2).some((m) => o.bills[m]?.[1] > 0),
          o.history.length,
          openTasks(o).length,
          o.candidates.length,
        ][layers.indexOf(S.layer)],
    ),
  );
  const data = Object.values(area),
    visits = data.flatMap((o) => o.visits),
    tasks = data.flatMap((o) => o.tasks);
  const count = (fn) => data.filter(fn).length;
  const group = (key) =>
    table(
      [
        key === "town" ? "Territory" : "Type",
        "Outlets",
        "Legacy coverage",
        "App coverage",
      ],
      [...new Set(data.map((o) => o[key]))].sort().map((g) => {
        const n = count((o) => o[key] === g);
        return [
          h(g),
          n,
          pct(count((o) => o[key] === g && o.history.length) / n),
          pct(count((o) => o[key] === g && o.visits.length) / n),
        ];
      }),
    );
  const months = S.data.months.map((m) => [
    mon(m),
    count((o) => o.bills[m]?.[1] > 0),
    data.reduce((a, o) => a + (o.bills[m]?.[1] || 0), 0),
  ]);
  const peak = Math.max(1, ...months.map((row) => row[1]));
  const chart = months.map(([month, n]) =>
    `<div><strong>${n}</strong><i style="height:${n * 68 / peak}px"></i><small>${month}</small></div>`,
  ).join("");
  return (
    top(
      "Territory insights",
      "Manager demo · coverage counts distinct outlets with a report.",
    ) +
    `<div class="actions card"><label>Territory<select id="region">${options({ "": "All territories", ...Object.fromEntries(Object.values(S.data.bdms).map(([, t]) => [t.toLowerCase(), t])) }, S.region || "")}</select></label><label>Layer<select id="layer">${options(Object.fromEntries(layers.map((x) => [x, x])), S.layer)}</select></label></div>` +
    stats([
      ["Outlet records", data.length],
      [
        "No recent positive",
        count((o) => !S.data.months.slice(-2).some((m) => o.bills[m]?.[1] > 0)),
      ],
      ["Legacy reports", data.reduce((s, o) => s + o.history.length, 0)],
      ["App visits", visits.length],
      ["Open tasks", tasks.filter((t) => !t.done).length],
      [
        "Task completion",
        tasks.length
          ? pct(tasks.filter((t) => t.done).length / tasks.length)
          : "—",
      ],
    ]) +
    `<div class="columns"><section class="card"><h2>Geographic coverage</h2><p>Orange marks open commitments. Tap a point for its source.</p>${map({ area }, true)}<details><summary>Supporting records (${data.length})</summary><div class="actions">${Object.keys(
      area,
    )
      .map((k) => chip(k))
      .join("")}</div></details></section>
 <section class="card"><h2>Billing trend · 2026</h2><p>Outlets with positive billing</p><div class="monthChart" aria-hidden="true">${chart}</div>${table(
   ["Month", "Positive outlets", "Billed INR"],
   months.map(([m, n, v]) => [
     m,
     `<progress value="${n}" max="${data.length || 1}"></progress> ${n}`,
     money(v),
   ]),
 )}<p>Positive counts use INR above zero. Recent means June and July.</p></section>
 <section class="card"><h2>Coverage</h2>${group("town")}${group("kind")}</section><section class="card"><h2>App outcomes</h2><small>One visit can have multiple outcomes.</small>${visits.length ? dictTable(Object.fromEntries([...new Set(visits.flatMap((v) => v.outcome.split(" · ")))].map((x) => [h(x), visits.filter((v) => v.outcome.split(" · ").includes(x)).length]))) : empty("No structured visits", "Legacy reports are counted separately.")}<h2>Snapshot exceptions · statewide</h2>${dictTable(S.insights.quality)}</section></div>`
  );
}
