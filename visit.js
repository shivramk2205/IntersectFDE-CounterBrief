import {
  S,
  $,
  h,
  btn,
  icon,
  money,
  pct,
  day,
  mon,
  openTasks,
  reason,
  comparison,
  chip,
  modal,
  label,
  options,
  points,
  post,
  toast,
} from "./ui.js";
import { spark } from "./visuals.js";
import { taskCard } from "./planner.js";
export function visitHistory(v) {
  return `<section class="task"><strong>#${v.id} · ${h(v.outcome)}</strong><p>${h(v.note)}</p>
 <small>${v.bdm} · Self-confirmed · Saved ${v.stamp.replace("T", " ")}${v.started ? " · Started " + v.started.replace("T", " ") : ""} · Reported ${v.elapsed ?? "unknown"} min</small>
 ${Object.entries(JSON.parse(v.answers))
   .map(([q, a]) => `<p>${h(q)}<br><strong>${h(a)}</strong></p>`)
   .join("")}</section>`;
}
function trend(o, k) {
  const max = Math.max(1, ...Object.values(o.bills).map((v) => Math.abs(v[0])));
  return `<div class="bars">${S.data.months
    .map((m) => {
      const v = o.bills[m];
      return `<button type="button" ${v ? `data-a="source" data-k="${k}@${m}"` : "disabled"} title="${v ? money(v[1]) : "No billing recorded."}"><span>${v ? v[0] : "—"}</span><i style="height:${v ? Math.max(2, (56 * Math.abs(v[0])) / max) : 0}px"></i>${mon(m)}</button>`;
    })
    .join("")}</div>`;
}
function breakdown(o, k, d) {
  const i = d.route.indexOf(k),
    r = o.risk;
  return `<p>${reason(o)}</p>${i >= 0 ? `<p>Leg ${i + 1} · ${d.legs[i]} km · about ${((d.legs[i] * 60) / d.cfg.speed).toFixed(1)} min travel + ${d.cfg.service} min visit.</p>` : ""}
 ${Object.entries(o.scores)
   .map(
     ([name, v]) =>
       `<div class="row score"><span>${name}</span><progress max="${d.cfg.weights[name] || 1}" value="${v}"></progress><strong>${v} / ${d.cfg.weights[name]}</strong></div>`,
   )
   .join("")}
 <p>Due today or overdue. Relative unit loss or two months without positive billing. Earlier peak units capped at 40. Visit gap capped at 90 days, half weight for legacy evidence.</p>
 <h3>Billing lapse risk</h3>${
   r
     ? `<p>${pct(r.prob)} · August estimate from July data. ${d.active ? "Weighted by observed months." : "Research only · excluded from routing."}</p>
 ${r.drivers.map(([name, value, c]) => `<div class="row score"><span>${name} · ${Number(value.toFixed(2)).toLocaleString("en-IN")}</span><strong>${c > 0 ? "+" : ""}${c.toFixed(2)}</strong></div>`).join("")}<small>XGBoost contributions in log odds. Positive raises estimated risk. Associations only.</small>`
     : "<p>Insufficient recent positive billing for prediction.</p>"
 }`;
}
export function brief(k, why = false) {
  const d = S.preview || S.data,
    o = d.area[k],
    e = o.brief;
  S.current = k;
  modal(
    "Outlet brief",
    `${label(o.kind)}<h1>${h(o.name)}</h1><p>${k} · ${h(o.town.toUpperCase())} · ${o.status}</p>
 <div class="actions">${chip(k)}${Object.keys(o.bills).length ? btn("billingRows", "Billing rows", k, "chip", "file-text") : ""}<span>${h(o.owner || "Owner unknown")}</span>${o.phone ? `<a href="tel:+91${o.phone}">${icon("phone")} Call</a>` : ""}</div>
 ${o.candidates.length ? '<div class="warn">Possible shared location or related record. Confirm the code before recording.</div>' : ""}
 <div class="callout copilotBox"><div class="row"><strong>${spark} Counter Copilot</strong><small>${h(e.mode)}</small></div><p>${h(e.change)}</p><strong>${h(e.prompts[0])}</strong><div class="actions">${btn("prep", "Prep me in 20 seconds", k, "outline", "book-open")}</div></div>
 <details ${why ? "open" : ""}><summary>Why this stop? · ${points(o)} points</summary>${breakdown(o, k, d)}</details>
 <h2>Open commitments</h2>${
   openTasks(o)
     .map((t) => taskCard({ ...t, k, name: o.name }))
     .join("") || "<p>None open.</p>"
 }
 <h2>Billing · units</h2>${trend(o, k)}${comparison(o)}<small>Tap a month for its source. A dash means no row. Billed value is not cash collected.</small>
 <h2>Visit history</h2>${o.visits.map(visitHistory).join("")}${!o.history.length ? "<p>No legacy visits.</p>" : `<p>Last reported · ${o.history[0].day} · ${h(o.history[0].purpose)}</p>`}
 ${o.history
   .filter((v) => v.note.trim())
   .map(
     (v) =>
       `<section class="task">${chip(v.id)} <small>${v.day} · ${v.bdm} · ${v.duration ? v.duration + " min" : "Duration unknown"}</small><p>${h(v.purpose)} · “${h(v.note)}”</p></section>`,
   )
   .join("")}
 <small>Reported remarks create no automatic commitments.</small>
 <div class="foot">${btn("visit", "Start visit", k, "primary", "arrow-right")}${o.xy && !o.completed ? btn("pin", d.cfg.pins.includes(k) ? "Unpin" : "Pin to beat", k, "outline", "pin") : ""}</div>`,
  );
}
export async function prep(k) {
  const o = S.data.area[k],
    e = await post("prep", { code: k });
  o.brief = e;
  if (S.preview) S.preview.area[k].brief = e;
  modal(
    "Prep me in 20 seconds",
    `<header class="prepHead"><div class="copilotTitle">${spark} Counter Copilot</div><h1>${h(o.name)}</h1><small>${h(k)} · ${h(e.mode)}</small></header>
 ${[
   ["What changed?", e.change],
   [
     "Clarify",
     e.missing.length
       ? "Missing rows for " +
         e.missing.map(mon).join(", ") +
         ". Check reporting gaps."
       : "Ask about demand and stock. Product mix and pricing are unconfirmed.",
   ],
   ["Ask", e.prompts[0]],
   [
     "Next action",
     openTasks(o)
       .map((t) => t.action + " · " + t.owner + " · " + t.due)
       .join(" / ") || "Agree an owner and date before leaving.",
   ],
 ]
   .map(
     ([t, v], i) =>
       `<section class="prepStep"><b>0${i + 1}</b><div><h3>${t}</h3><p>${h(v)}</p></div></section>`,
   )
   .join("")}
 <details open><summary>Evidence sources · ${e.refs.length}</summary><div class="actions">${e.refs.map((id) => chip(id)).join("")}</div></details>
 <div class="foot">${btn("visit", "Start visit", k, "primary")}${btn("brief", "Full brief", k, "outline")}</div>`,
  );
}
export function identity(k) {
  const o = S.data.area[k];
  modal(
    "1 / 4 · Confirm outlet",
    `<h1>Which counter are you at?</h1><p>Choose by code. This is a self-confirmation. Location alone cannot prove presence or a conversation.</p>
 ${[{ code: k, reasons: [] }, ...o.candidates]
   .map(({ code, reasons }) => {
     const x = S.data.area[code],
       b = x.bills["2026-07"];
     return `<section class="card block">${label(code + " · " + (/branch/i.test(x.name) ? "Branch" : "Outlet"))}<h3>${h(x.name)}</h3><p>${h(x.owner)} · July · ${b ? b[0] + " units · " + money(b[1]) : "No billing recorded."}</p><p>${x.history.length ? "Last report " + x.history[0].day + " · " + h(x.history[0].purpose) : "No legacy report"}</p><p>${reasons.join(" · ")}</p>${btn("confirm", "Confirm " + code, code, "primary", "check")}</section>`;
   })
   .join("")}`,
    "visit",
  );
}
export function start(k) {
  S.draft = {
    code: k,
    confirmed: k,
    request: crypto.randomUUID(),
    started: new Date().toISOString(),
    outcome: "Productive conversation",
    answers: {},
    note: "",
    elapsed: S.data.cfg.service,
  };
  questions();
}
export function questions() {
  const v = S.draft,
    o = S.data.area[v.code];
  modal(
    "2 / 4 · Conversation",
    `<h2>${h(o.name)}</h2><p>${v.code} · ${h(o.brief.mode)} · Optional answers</p><div class="actions">${["Shop closed", "Owner unavailable"].map((x) => btn("quick", x, x, "outline")).join("")}</div>
 <form id="questions">${o.brief.prompts.map((q, i) => `<label>${i + 1}. ${h(q)}<input name="q${i}" maxlength="500" placeholder="Optional note" value="${h(v.answers[q])}"></label>`).join("")}
 <div class="foot"><button class="primary">Capture outcome →</button></div></form>`,
    "visit",
  );
}
export function outcome() {
  const v = S.draft;
  modal(
    "3 / 4 · Capture",
    `<h2>Tell CounterBrief what happened.</h2><p>${v.code} · ${h(S.data.area[v.code].name)}</p>
 <form id="outcome"><label>Primary outcome<select name="outcome">${options(Object.fromEntries(S.data.outcomes.slice(0, -1).map((x) => [x, x])), v.outcome)}</select></label>
 <div id="secondary"></div>
 <label>Reported visit minutes<input name="elapsed" type="number" min="0" max="1440" required value="${v.elapsed}"></label>
 <label>Rough note<textarea rows="5" maxlength="2000" name="note" placeholder="Owner wants 5 units. I promised to call on Friday.">${h(v.note)}</textarea></label>
 <p>Local extraction · English date hints use ${S.data.today}. Requested units never create an order.</p>
 <div class="foot"><button class="primary">Review & draft</button>${btn("questions", "Back", "", "outline")}</div></form>`,
    "visit",
  );
  const select = $("#outcome select");
  const extras = () => {
    const primary = select.value;
    const flags = ["Shop closed", "Owner unavailable"].includes(primary)
      ? []
      : ["Follow-up needed", "Issue escalated"].filter((x) => x !== primary);
    $("#secondary").innerHTML = flags
      .map(
        (x) =>
          `<label class="check"><input type="checkbox" name="secondary" value="${x}" ${v.secondary?.includes(x) ? "checked" : ""}>${x}</label>`,
      )
      .join("");
  };
  select.onchange = extras;
  extras();
}
export function review(e) {
  const v = S.draft;
  modal(
    "4 / 4 · Review",
    `<h2>${h(S.data.area[v.code].name)}</h2><p>${v.code} · ${h([v.outcome, ...(v.secondary || [])].join(" · "))} · ${v.elapsed} min</p>
 ${e ? `<div class="callout">${label("Local draft · review before saving")}<p>${h(e.summary)}</p><p>Requested units · ${h(e.units || "Unknown")}<br>Blocker · ${h(e.blocker || "Unclear")}</p><small>${h(e.missing.join(" · "))}</small></div>` : ""}
 <form id="review"><label class="check"><input type="checkbox" id="add" ${e?.action || v.outcome === "Follow-up needed" || v.secondary?.includes("Follow-up needed") ? "checked" : ""}> Save a commitment</label>
 <fieldset id="fields"><label>Action<input name="action" maxlength="500" value="${h(e?.action)}" required></label><label>Responsible person<input name="owner" maxlength="100" value="${h(e?.owner)}" required></label><label>Due date<input name="due" type="date" min="${S.data.today}" value="${h(e?.due)}" required></label></fieldset>
 <p>Self-confirmed selection · timestamps record app activity only.</p><div class="foot"><button class="primary">Save visit</button>${btn("outcome", "Edit note", "", "outline")}</div></form>`,
    "visit",
  );
  const toggle = () =>
    ($("#fields").disabled = $("#fields").hidden = !$("#add").checked);
  $("#add").onchange = toggle;
  toggle();
}
