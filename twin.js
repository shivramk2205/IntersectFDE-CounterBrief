import { S, h, btn, top, label, post } from "./ui.js";

const fmt = (n) => Number(n.toFixed(1));
const stats = (title, value, caption) =>
  `<div><small>${title}</small><strong>${value}</strong><small>${caption}</small></div>`;

function plot(routes, selected, budget) {
  const max = Math.max(1, ...routes.map((r) => r.points));
  const coords = routes.map((r) => [
    42 + (328 * r.total) / budget,
    154 - (130 * r.points) / max,
  ]);
  return `<svg viewBox="0 0 400 191" class="pareto" role="img" aria-label="Sampled Pareto frontier. Select a route below.">
 ${[0, 0.5, 1].map((q) => `<path d="M42 ${154 - 130 * q}h328" stroke="#dfe7ec" stroke-dasharray="4 4"/><text x="34" y="${158 - 130 * q}" text-anchor="end">${fmt(max * q)}</text><text x="${42 + 328 * q}" y="176" text-anchor="middle">${fmt(budget * q)}m</text>`).join("")}
 <polyline points="${coords.map((c) => c.join(",")).join(" ")}" stroke="#078579" stroke-width="2.5" fill="none"/>
 ${coords.map(([x, y], i) => `<g data-a="pickTwin" data-k="${i}" style="cursor:pointer"><circle cx="${x}" cy="${y}" r="12" fill="${i === selected ? "#a3efde" : "transparent"}"/><circle cx="${x}" cy="${y}" r="6" stroke="white" stroke-width="2" fill="${i === selected ? "#102a43" : "#078579"}"/><title>${routes[i].total} min · ${routes[i].points} points</title></g>`).join("")}</svg>`;
}

export function workspace() {
  const { data: t, cfg, index: i } = S.twin,
    routes = t.choices,
    r = routes[i],
    best = routes.at(-1),
    q = t.query;
  const safe = routes.filter((x) => x.p90 <= cfg.budget).at(-1);
  const pick = routes.indexOf(safe);
  const d = S.preview || S.data;
  const buffer = cfg.budget - r.total;
  return (
    top(
      "Day simulator",
      `Digital twin · ${h(d.bdms[S.bdm][1])} · ${cfg.budget} minutes from ${cfg.start}`,
      btn("backTwin", "Back to beat", "", "outline", "route"),
    ) +
    `<div class="twin">
 <section class="twinHero">
 <div class="row"><div>${label("Auto optimize", "layers")}<h2>${t.winner} leads on priority</h2></div>${btn("autoTwin", "Preview Auto", "", "soft")}</div>
 <div class="runner">${t.comparisons.map((x) => `<div class="${x.method === t.winner ? "won" : ""}"><b>${x.method}</b> · ${x.points} pts <small>${x.route.length} stops · ${x.total} min</small></div>`).join("")}</div>
 <p>Same pins, exclusions and budget. Highest score wins, then shorter time and travel. Auto tries all three each run.</p></section>
 <div class="twinGrid"><section class="card">
 ${label("Pareto frontier", "chart-no-axes-combined")}<h2>Time vs priority</h2>
 <p>Each dot buys more points for more time. Select a dot or a route below.</p>
 ${plot(routes, i, cfg.budget)}
 <div class="routeChoices">${routes.map((x, j) => `<button data-a="pickTwin" data-k="${j}" aria-pressed="${j === i}">${x.total} min<small>${x.points} pts</small></button>`).join("")}</div>
 <p>${routes.length} efficient choices from ${t.samples} sampled routes, including intermediate stops. Other routes may exist.</p>
 </section>
 <section class="card" id="riskCard">${label("Monte Carlo · 1,000 trials", "flask-conical")}<h2>${r.method} · ${r.route.length} ${r.route.length === 1 ? "stop" : "stops"} · ${r.total} min</h2>
 <div class="prob"><strong>${r.ontime}%</strong> finish on time</div>
 <progress max="100" value="${r.ontime}" aria-label="On-time percentage"></progress>
 <div class="twinStats">${stats("Planned buffer", buffer + "m", "before delays")}${stats("90th percentile", r.p90 + "m", r.buffer ? "needs " + r.buffer + "m more" : "within budget")}${stats("Every owner", r.success + "%", "met within time")}${stats("Expected visits", r.contacts, "owners met in time")}</div>
 <p>${safe ? (safe === r ? "Highest sampled frontier score within budget at the 90th percentile." : `The highest frontier score within the 90th-percentile budget is ${safe.points} pts in ${safe.total} minutes.`) : "No frontier choice fits the budget at the 90th percentile."}</p>
 <div class="actions">${btn("useTwin", "Preview this route", "", "primary", "route")}${safe && safe !== r ? btn("pickTwin", r.buffer ? "Show safer route" : "Show higher score", pick, "outline") : ""}</div>
 <small>Preview sets the stop cap to ${r.limit}. ${r === best ? "Highest frontier score." : fmt(best.points - r.points) + " fewer points than the top score."}</small>
 </section></div>
 <section class="card" id="assumptions"><h2>Stress-test this day</h2>
 <form id="stress"><div class="fields">${[
   ["delay", "Max travel delay (%)", 200],
   ["extra", "Extra minutes per visit", 60],
   ["absent", "Owner unavailable (%)", 100],
 ]
   .map(
     ([k, name, max]) =>
       `<label>${name}<input required type="number" min="0" max="${max}" name="${k}" value="${t.controls[k]}"></label>`,
   )
   .join("")}</div>
 <div class="actions"><button class="primary">Run 1,000 trials</button>${btn("clearTwin", "No disruption", "", "outline")}${btn("defaultTwin", "Reset assumptions", "", "plain")}</div></form>
 <p>Scenario assumptions, not field predictions. Each trial draws a uniform travel uplift shared by all legs and independent uniform overruns per visit. Unavailable owners cost up to three minutes. A short day can still miss a conversation. Fixed seed 2205.</p>
 <h2>Maximum delay · all owners present</h2>
 <p>Elapsed minutes from departure if every leg and conversation reaches the entered maximum.</p>
 ${r.timeline.map((s, j) => `<div class="twinStop"><b>${j + 1}</b><div>${h(d.area[s.code].name)}<small>${s.code} · arrive +${s.arrive} min</small></div><strong class="${s.late ? "red" : ""}">+${s.depart} min${s.late ? " · late" : ""}</strong></div>`).join("")}
 </section>
 <section class="card" id="execution">${label("Execution intelligence", "layers")}<h2>Under the hood</h2>
 <div class="twinStats">${stats("Full scan", q.rows + " rows", q.scan + " ms · Python filter")}${stats("Indexed SQL", q.matched + " rows", q.indexed + " ms · same result")}${stats("Distance cache", t.hits + " hits", t.misses + " misses")}${stats("Solver comparison", t.elapsed + " ms", "three strategies")}</div>
 <code>${h(q.plan.join(" · "))}</code>
 <p>SQLite filters the territory before transferring records. The full scan runs here for comparison. Single-run timings vary by device and warm caches. Cache counts span the process during this run.</p>
 <div class="runner">${t.comparisons.map((x) => `<div><b>${x.method}</b> · ${x.runtime} ms</div>`).join("")}</div>
 </section></div>`
  );
}

export async function runTwin(cfg, assumptions = {}, index = null) {
  const data = await post("twin", { ...cfg, ...assumptions });
  S.twin = {
    data,
    cfg,
    index:
      index === null
        ? data.choices.length - 1
        : Math.min(index, data.choices.length - 1),
  };
}
