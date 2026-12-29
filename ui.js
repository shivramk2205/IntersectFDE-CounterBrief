import { contours } from "./visuals.js";
import { icons } from "./icons.js";
export const $ = (s) => document.querySelector(s);
export const S = {
  bdm: localStorage.getItem("rep") || "BDM002",
  page: "Today",
  data: null,
  preview: null,
  filter: "All",
  query: "",
  zoom: 1,
  layer: "All",
  draft: null,
};
export const h = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
export const icon = (n, size = 18) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n] || ""}</svg>`;
export const btn = (a, text, key = "", cls = "", symbol = "") =>
  `<button type="button" class="${cls}" data-a="${a}" data-k="${h(key)}">${symbol ? icon(symbol) : ""}${text}</button>`;
export const options = (obj, key) =>
  Object.entries(obj)
    .map(
      ([k, s]) =>
        `<option value="${h(k)}" ${k === key ? "selected" : ""}>${h(s)}</option>`,
    )
    .join("");
export const money = (n) =>
  (n < 0 ? "−" : "") + "₹" + Math.abs(n).toLocaleString("en-IN");
export const pct = (n) => (n == null ? "—" : (n * 100).toFixed(1) + "%");
export const day = (s, year = false) =>
  new Date(s + "T12:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    ...(year ? { year: "numeric" } : {}),
  });
export const mon = (m) =>
  new Date(m + "-01T12:00").toLocaleDateString("en-GB", { month: "short" });
export const openTasks = (o) => o.tasks.filter((t) => !t.done);
export const due = (o) => openTasks(o).filter((t) => t.due <= S.data.today);
export const points = (o) =>
  Number(
    Object.values(o.scores)
      .reduce((a, b) => a + b, 0)
      .toFixed(1),
  );
export const empty = (title, detail, button = "") =>
  `<div class="empty">${icon("circle-check", 26)}<h3>${title}</h3><p>${detail}</p>${button}</div>`;
export const chip = (id, text = id) =>
  btn("source", h(text), id, "chip", "file-text");
export const label = (text, symbol = "") =>
  `<div class="label">${symbol ? icon(symbol, 15) : ""}${text}</div>`;
export const metric = (name, value) =>
  `<div class="metric"><span>${name}</span><strong>${value}</strong></div>`;
export const top = (title, sub = "", action = "") =>
  `<div class="row head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${action}</div>`;
export const reason = (o) =>
  due(o).length
    ? "A follow-up is due. Confirm the next action."
    : o.scores.Reactivate
      ? "Earlier billing, then no positive billing recorded in June or July. Check stock and demand."
      : o.scores.Decline
        ? `Units fell from ${o.bills["2026-06"][0]} to ${o.bills["2026-07"][0]}. Ask what changed.`
        : o.scores.Potential
          ? "Previous unit volume suggests a replenishment discussion."
          : o.scores["Visit gap"]
            ? "A gap in reported visits makes this a useful check-in."
            : "Manually pinned for this beat.";
export function comparison(o) {
  return `<div class="billing">${S.data.months
    .slice(-2)
    .map((m) => {
      const b = o.bills[m];
      return `<div><small>${mon(m)} 2026</small>${b ? `<strong>${b[0]} units</strong><span>${money(b[1])}</span>` : "<span>No billing recorded.</span>"}</div>`;
    })
    .join("")}</div>`;
}
export function map(d, all = false) {
  const area = d.area,
    keys = all
      ? Object.keys(area).filter((k) => area[k].xy)
      : [d.start, ...d.route];
  if (!keys.length) return empty("No locations", "Try another filter.");
  const coords = keys.map((k) => area[k].xy),
    xs = coords.map((x) => x[1]),
    ys = coords.map((x) => x[0]);
  const mid = (a) => (Math.min(...a) + Math.max(...a)) / 2;
  const lon = mid(xs),
    lat = mid(ys),
    ratio = Math.cos((lat * Math.PI) / 180);
  const scale =
    Math.min(
      405 / Math.max(0.007, (Math.max(...xs) - Math.min(...xs)) * ratio),
      192 / Math.max(0.007, Math.max(...ys) - Math.min(...ys)),
    ) * S.zoom;
  const pos = ([y, x]) => [
    250 + (x - lon) * scale * ratio,
    130 - (y - lat) * scale,
  ];
  const loc = coords.map(pos);
  const path = loc.map((x) => x.join(",")).join(" ");
  const other = all
    ? ""
    : Object.values(area)
        .filter((o) => o.xy)
        .map((o) => {
          let [x, y] = pos(o.xy);
          return `<circle cx="${x}" cy="${y}" r="3" fill="#46818a"/>`;
        })
        .join("");
  const seen = {};
  return `<div class="map">${contours()}<div class="row"><strong>${icon("map-pin", 16)} ${all ? "Outlet locations" : h(d.bdms[d.bdm][1])}</strong><div>${btn("zoom", "−", "-", "zoom")}${btn("zoom", "+", "+", "zoom")}</div></div><svg class="geo" viewBox="0 0 500 260" role="group" aria-label="Geographic coordinates, north up">${other}
 ${all ? "" : `<polyline points="${path}" stroke="#0a2736" stroke-width="10" fill="none"/><polyline class="draw" points="${path}" stroke="#078477" stroke-linejoin="round" stroke-width="5" fill="none"/>`}
 ${keys
   .map((k, i) => {
     const [x, y] = loc[i],
       n = seen[x + "," + y] || 0;
     seen[x + "," + y] = n + 1;
     const highlight =
       !all &&
       S.page === "Today" &&
       i > 0 &&
       k === (d.route.includes(S.focusStop) ? S.focusStop : d.route[0]);
     return `<g role="button" tabindex="0" aria-label="${h(area[k].name)} ${k}" data-a="${all ? "source" : "brief"}" data-k="${k}" transform="translate(${x + n * (all ? 8 : 32)},${y})"><title>${h(area[k].name)} · ${k}</title>${highlight ? '<circle r="24" fill="#a48bff55" stroke="#c7b3ff" stroke-width="1.4"/>' : ""}<circle r="${all ? 5 : 16}" fill="${all ? (openTasks(area[k]).length ? "#ffad6a" : "#0b716b") : highlight ? "#7750ff" : i ? "#0b716b" : "#102a43"}" stroke="white" stroke-width="${all ? 1 : 3}"/>${all ? "" : `<text y="5" text-anchor="middle" fill="white" font-size="14" font-weight="700">${i || "S"}</text>`}</g>`;
   })
   .join("")}</svg>
 <small>↑ N · Straight lines · ${all ? keys.length + " mapped" : "S = start"} · ${Math.round(S.zoom * 100)}%</small></div>`;
}
export function timeline(d, controls = true) {
  return (
    d.route
      .map((k, i) => {
        const o = d.area[k];
        return `<article class="stop"><span class="num">${i + 1}</span><div class="grow"><div class="row">${btn("brief", h(o.name), k, "name")}<b>${points(o)} pts</b></div>
 <small>${k} · ${d.legs[i]} km · ${h(o.kind)}</small><p>${reason(o)}</p><div class="actions">${btn("why", "Why this stop?", k, "link")}${controls ? btn("pin", d.cfg.pins.includes(k) ? "Unpin" : "Pin", k, "soft", "pin") + btn("skip", "Remove", k, "soft", "minus") + btn("closed", "Assume closed", k, "plain") : btn("visit", "Start visit", k, "soft", "arrow-right")}</div></div></article>`;
      })
      .join("") ||
    empty("No stops fit", "Adjust the budget or add a mapped outlet.")
  );
}
let timer;
export function toast(text) {
  clearTimeout(timer);
  const t = $("#toast");
  ($("#drawer").open ? $("#drawer") : document.body).append(t);
  t.hidden = false;
  t.textContent = text;
  timer = setTimeout(() => {
    t.hidden = true;
  }, 3500);
}
export function modal(title, html, mode = "") {
  const d = $("#drawer");
  document.body.append($("#toast"));
  d.className = mode;
  d.innerHTML = `<div class="modalhead row"><strong>${title}</strong>${btn("close", "Close", "", "plain", "x")}</div><div class="inside">${html}</div>`;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
export async function post(path, obj = {}) {
  if (window.counterBriefPost)
    return window.counterBriefPost(path, { bdm: S.bdm, ...obj });
  const r = await fetch("/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bdm: S.bdm, ...obj }),
  });
  const data = await r.json();
  if (!r.ok) throw Error(data.error || "Please retry.");
  return data;
}
