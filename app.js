import { workspace, runTwin } from "./twin.js";
import { pending, queue, remove } from "./queue.js";
import {
  S,
  $,
  h,
  icon,
  btn,
  options,
  post,
  toast,
  modal,
  day,
  top,
  label,
  empty,
  chip,
  money,
} from "./ui.js";
import {
  today,
  beat,
  inbox,
  taskList,
  tasks,
  directory,
  results,
} from "./planner.js";
import {
  brief,
  identity,
  start,
  questions,
  outcome,
  review,
  prep,
  visitHistory,
} from "./visit.js";
import { lab, insights } from "./analytics.js";
const pages = {
  Today: today,
  Beat: beat,
  Outlets: directory,
  Tasks: inbox,
  Insights: insights,
  Lab: lab,
  Settings: settings,
};
const nav = {
  Today: ["sun", "Today"],
  Beat: ["route", "Beat Planner"],
  Outlets: ["store", "Outlets"],
  Tasks: ["list-checks", "Follow-ups"],
  Insights: ["chart-no-axes-combined", "Insights"],
  Lab: ["flask-conical", "Intelligence Lab"],
  Settings: ["settings", "Settings"],
};
const logo = `<div class="brand"><svg width="34" height="34" viewBox="0 0 36 36" aria-hidden="true"><path fill="#16bfa9" d="M4 3h19l9 9v21H4z"/><path fill="#a9f4e8" d="M23 3v10h9z"/><path stroke="#102a43" stroke-width="3" fill="none" d="M11 11v8h12v7H10"/><circle fill="white" cx="11" cy="11" r="3"/><circle fill="white" cx="23" cy="26" r="3"/></svg>CounterBrief</div>`;
function settings() {
  return (
    top(
      "Settings",
      "Demo profiles · no password or production authentication",
    ) +
    `<section class="card"><h2>Territory profile</h2>${profiles()}<p>Plans are saved per BDM and local day. Visit history and commitments remain available across days.</p><h2>Counter Copilot</h2><p>${S.data.configured ? "Provider configured. Only Prep sends prompt choices, codes, source IDs and billing changes for ranking." : "Local deterministic rules. No model endpoint configured."} Notes, contacts and owner names remain local.</p><h2>Field reliability</h2><p>${window.counterBriefPost ? "This public demo runs in your browser. Visits, plans and follow-ups stay in this browser profile. Clearing site data removes them. Use sample notes only. Opening the app requires internet access." : "Confirmed submissions interrupted by network loss stay in this browser until sync. An unsent form is discarded on close. Reopening the app and extracting notes require the server."}</p>${btn("nav", "Planning preferences", "Beat", "outline", "settings")}</section>`
  );
}
function profiles() {
  return `<select class="profile" aria-label="Switch BDM">${options(Object.fromEntries(Object.entries(S.data.bdms).map(([k, [n, t]]) => [k, n + " · " + t + " · " + k])), S.bdm)}</select>`;
}
function shell() {
  const d = S.data,
    entries = Object.keys(nav);
  const item = (k, mobile = false) =>
    btn(
      "nav",
      mobile ? k : nav[k][1],
      k,
      k === S.page ? "active" : "",
      nav[k][0],
    );
  $("#rail").innerHTML =
    logo +
    "<nav><div class=navGroup>Workspace</div>" +
    entries
      .slice(0, 5)
      .map((k) => item(k))
      .join("") +
    "<div class=navGroup>Tools</div>" +
    entries
      .slice(5)
      .map((k) => item(k))
      .join("") +
    '</nav><div class="railfoot">' +
    label(
      window.counterBriefPost ? "Browser demo" : "Field workspace",
      "layers",
    ) +
    "<small>Billing through July 2026</small></div>";
  $("#rail .active")?.setAttribute("aria-current", "page");
  $("#dock").innerHTML =
    entries
      .slice(0, 4)
      .map((k) => item(k, true))
      .join("") +
    btn(
      "more",
      "More",
      "",
      entries.slice(4).includes(S.page) ? "active" : "",
      "menu",
    );
  $("#bar").innerHTML =
    `<div class="mobilebrand">${logo}</div><div class="snapshot">${icon("calendar-days")} ${day(d.today, true)} <span>Billing · Jul 2026</span></div>
 <form id="global">${icon("search")}<input type="search" aria-label="Global outlet search" placeholder="Search outlets or codes" name="search"></form>
 <span id="connection" class="online ${navigator.onLine ? "" : "offline"}">${navigator.onLine ? "Online" : "Offline"}</span>${profiles()}`;
}
async function status() {
  try {
    const rows = (await pending()).filter((x) => x.bdm === S.bdm);
    const el = $("#sync");
    if (el)
      el.innerHTML = rows.length
        ? btn(
            "sync",
            rows.length + " pending · Retry sync",
            "",
            "outline",
            "refresh-cw",
          )
        : "";
  } catch {
    /* Private browsing may deny storage. Keep online submissions usable. */
  }
}
async function sync() {
  const rows = (await pending()).filter((x) => x.bdm === S.bdm);
  if (!rows.length) return;
  for (const row of rows) {
    try {
      S.data = await post("visit", row);
      await remove(row.request);
    } catch (e) {
      await status();
      toast("Sync failed · " + e.message);
      return;
    }
  }
  S.preview = null;
  await navigate("Today");
  toast("Sync complete · " + rows.length + " saved");
}
function render() {
  shell();
  $("#page").innerHTML =
    '<div id="sync"></div>' +
    (S.page === "Beat" && S.twin ? workspace() : pages[S.page]());
  status();
  document.title = nav[S.page][1] + " · CounterBrief";
}
function close() {
  document.body.append($("#toast"));
  $("#drawer").close();
}
async function navigate(name) {
  close();
  S.twin = null;
  S.focusStop = null;
  S.question = 0;
  S.page = name;
  S.zoom = 1;
  window.scrollTo(0, 0);
  if (name === "Insights" || name === "Lab") {
    shell();
    $("#page").innerHTML =
      '<div class="loading" role="status">Computing from source records…</div>';
    if (name === "Lab")
      S.lab = await post("lab", {
        budget: S.labBudget || 90,
        weights: S.data.cfg.weights,
      });
    else S.insights = await post("insights");
  }
  render();
}
async function init() {
  S.data = await post("state");
  S.preview = null;
  S.current = null;
  S.filter = "All";
  S.query = "";
  await navigate("Today");
}
function choose(action) {
  modal(
    "Find an outlet",
    `<h2>${action === "urgent" ? "Pin an urgent visit" : action === "capture" ? "Capture via a visit" : "Record an unplanned visit"}</h2><p>${action === "capture" ? "Confirm the outlet, then use Follow-up needed and review the draft." : "Search this territory by name or code."}</p><input type="search" id="picker" placeholder="Name or code" aria-label="Find outlet"><div id="choices"></div>`,
  );
  const fill = () => {
    $("#choices").innerHTML =
      Object.entries(S.data.area)
        .filter(
          ([k, o]) =>
            (k + " " + o.name)
              .toLowerCase()
              .includes($("#picker").value.toLowerCase()) &&
            (action !== "urgent" || (o.xy && !o.completed)),
        )
        .map(([k, o]) =>
          btn(
            action === "urgent" ? "urgent" : "visit",
            h(o.name) + " · " + k,
            k,
            "choice",
          ),
        )
        .join("") || "<p>No eligible outlets.</p>";
  };
  $("#picker").oninput = fill;
  fill();
  $("#picker").focus();
}
async function simulate(patch = {}, instruction = "") {
  const cfg = { ...(S.preview || S.data).cfg, ...patch };
  const result = await post("plan", { ...cfg, instruction });
  S.preview = result;
  await navigate("Beat");
  $(".simulation")?.scrollIntoView({ block: "start" });
}
async function updateTask(op, id, due) {
  const task = tasks(S.data).find((t) => t.id === +id);
  S.data = await post("task", { op, id: +id, code: task.k, due });
  S.preview = null;
  if ($("#drawer").open && op !== "reschedule") brief(task.k);
  else await navigate("Tasks");
  toast(
    op === "complete"
      ? "Commitment completed"
      : op === "reopen"
        ? "Commitment reopened"
        : "Due date updated",
  );
}
async function source(id) {
  const row = await post("source", { id });
  const o =
    S.data.area[row["Outlet Code"]] || S.insights?.area[row["Outlet Code"]];
  const back = $("#drawer").open && S.current && S.data.area[S.current];
  modal(
    "Source data",
    `<h2>${h(id)}</h2><p>${row.Month ? "billing-monthly" : row["Visit ID"] ? "visit-log" : row["Outlet Code"] ? "outlets" : "bdms"}.csv · original row</p>
 ${Object.entries(row)
   .map(
     ([k, v]) =>
       `<div class="row task"><small>${h(k)}</small><strong>${h(v || "Blank")}</strong></div>`,
   )
   .join("")}
 ${row.Month ? `<div class="callout">Recorded · ${row.Units} units · ${money(+row.Value)}<p>${h(o?.brief?.change || "")}</p>${h(o?.brief?.prompts[0] || "")}</div>` : ""}
 ${S.data.area[row["Outlet Code"]] ? btn("brief", "Open outlet brief", row["Outlet Code"], "primary") : back ? btn("brief", "Back to brief", S.current, "outline") : ""}`,
  );
}
let busy = false;
async function run(fn) {
  if (busy) return;
  busy = true;
  document.body.setAttribute("aria-busy", "true");
  try {
    await fn();
  } catch (e) {
    if (!S.data || $(".loading"))
      $("#page").innerHTML = empty(
        "Could not load this view",
        h(e.message),
        btn("reload", "Retry", "", "primary"),
      );
    toast(
      e instanceof TypeError
        ? "Connection failed. Keep this screen open and retry."
        : e.message,
    );
  } finally {
    busy = false;
    document.body.removeAttribute("aria-busy");
  }
}
async function act(a, k) {
  const d = S.preview || S.data,
    c = d.cfg;
  switch (a) {
    case "question": {
      const selected = S.data.route.includes(S.focusStop)
        ? S.focusStop
        : S.data.route[0];
      const prompts = S.data.area[selected].brief.prompts;
      S.question = +k;
      $(".opener p").textContent = "“" + prompts[S.question] + "”";
      document
        .querySelectorAll(".questionNav [aria-pressed]")
        .forEach((el, i) =>
          el.setAttribute("aria-pressed", String(i === S.question)),
        );
      const next = $(".questionNav .link");
      next.dataset.k = (S.question + 1) % prompts.length;
      next.innerHTML =
        icon("arrow-right") +
        (S.question === prompts.length - 1
          ? "First question"
          : "Next question");
      return;
    }
    case "focusStop":
      S.question = 0;
      S.focusStop = k;
      render();
      if (innerWidth < 960) $(".signal").scrollIntoView({ block: "start" });
      else
        document
          .querySelector(".focusRow[aria-pressed=true]")
          ?.focus({ preventScroll: true });
      return;
    case "openTwin": {
      const values = $("#controls")
        ? Object.fromEntries(new FormData($("#controls")))
        : {};
      const weights = { ...c.weights };
      for (const key of Object.keys(weights))
        if ("w_" + key in values) weights[key] = +values["w_" + key];
      const cfg =
        S.page === "Today" ? { ...S.data.cfg } : { ...c, ...values, weights };
      delete cfg.instruction;
      await runTwin(cfg);
      close();
      S.page = "Beat";
      render();
      window.scrollTo(0, 0);
      return;
    }
    case "backTwin":
      return navigate("Beat");
    case "pickTwin":
      S.twin.index = +k;
      render();
      if (innerWidth < 800) $("#riskCard").scrollIntoView({ block: "start" });
      return;
    case "autoTwin":
      return simulate({ ...S.twin.cfg, method: "Auto" });
    case "useTwin": {
      const choice = S.twin.data.choices[S.twin.index];
      return simulate({
        ...S.twin.cfg,
        method: choice.method,
        limit: choice.limit,
      });
    }
    case "clearTwin":
    case "defaultTwin":
      return stress(a === "clearTwin" ? { delay: 0, extra: 0, absent: 0 } : {});
    case "sync":
      return sync();
    case "reload":
      return init();
    case "close":
      return close();
    case "nav":
      S.query = "";
      S.filter = "All";
      return navigate(k);
    case "more":
      return modal(
        "More",
        Object.keys(nav)
          .slice(4)
          .map((x) => btn("nav", nav[x][1], x, "choice", nav[x][0]))
          .join(""),
      );
    case "brief":
    case "why":
      return brief(k, a === "why");
    case "prep":
      return prep(k);
    case "billingRows": {
      const rows = await Promise.all(
        Object.keys(d.area[k].bills)
          .sort()
          .map((m) => post("source", { id: k + "@" + m })),
      );
      modal(
        "billing-monthly.csv",
        `<h2>${h(d.area[k].name)}</h2><p>Original rows · Outlet Code = ${h(k)}</p>
      <div class="scroll"><table><thead><tr><th>Outlet Code</th><th>Month</th><th>Units</th><th>Value</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${h(r["Outlet Code"])}</td><td>${h(r.Month)}</td><td>${h(r.Units)}</td><td>${h(r.Value)}</td></tr>`).join("")}</tbody></table></div>
      <div class="callout"><strong>${h(d.area[k].brief.change)}</strong><p>${h(d.area[k].brief.prompts[0])}</p></div>${btn("brief", "Open outlet brief", k, "primary")}`,
      );
      return;
    }
    case "source":
      return source(k);
    case "visit":
      return identity(k);
    case "confirm":
      return start(k);
    case "questions":
      return questions();
    case "quick":
      S.draft.outcome = k;
      S.draft.answers = {};
      S.draft.elapsed = 2;
      return outcome();
    case "outcome":
      return outcome();
    case "unplanned":
    case "capture":
    case "urgentSearch":
      return choose(a === "urgentSearch" ? "urgent" : a);
    case "filter":
      S.filter = k;
      return render();
    case "closed":
      await simulate({
        skip: [...c.skip, k],
        pins: c.pins.filter((x) => x !== k),
      });
      return toast("Closed in preview only · no visit recorded");
    case "pin":
    case "urgent":
    case "skip":
    case "undoSkip": {
      const pins = c.pins.filter((x) => x !== k),
        skip = c.skip.filter((x) => x !== k);
      if (a === "urgent" || (a === "pin" && !c.pins.includes(k))) pins.push(k);
      if (a === "skip") skip.push(k);
      return simulate({ pins, skip });
    }
    case "zoom":
      S.zoom = Math.min(5, Math.max(0.5, S.zoom * (k === "+" ? 1.3 : 1 / 1.3)));
      return render();
    case "custom":
      $("#controls [name=budget]").focus();
      return $("#controls [name=budget]").select();
    case "budget":
      $("#controls [name=budget]").value = k;
      return handle($("#controls"));
    case "impossible":
      return simulate({ budget: 1, pins: [d.route[0] || c.start], skip: [] });
    case "restore":
      S.preview = null;
      render();
      window.scrollTo(0, 0);
      return toast("Previous beat restored");
    case "accept":
      S.data = await post("accept", c);
      S.preview = null;
      await navigate("Beat");
      return toast("Beat saved for today");
    case "complete":
    case "reopen":
      return updateTask(a, k);
    case "reschedule":
      return modal(
        "Reschedule commitment",
        `<form id="reschedule"><input type="hidden" name="id" value="${k}"><label>New due date<input type="date" name="due" required min="${d.today}" value="${d.today}"></label><button class="primary">Save date</button></form>`,
      );
    case "origin": {
      const t = tasks(S.data).find((x) => x.visit === +k);
      return modal(
        "Originating visit",
        visitHistory(S.data.area[t.k].visits.find((v) => v.id === +k)) +
          btn("brief", "Open outlet", t.k, "outline"),
      );
    }
  }
}
async function stress(values) {
  await runTwin(S.twin.cfg, values, S.twin.index);
  render();
  $("#riskCard").scrollIntoView({ block: "start" });
}
async function handle(form) {
  const values = Object.fromEntries(new FormData(form)),
    v = S.draft;
  switch (form.getAttribute("id")) {
    case "stress":
      return stress(values);
    case "global":
      S.query = values.search;
      S.filter = "All";
      return navigate("Outlets");
    case "controls": {
      const weights = {};
      for (const [key, value] of Object.entries(values))
        if (key.startsWith("w_")) weights[key.slice(2)] = +value;
      return simulate({ ...values, weights }, values.instruction);
    }
    case "lineage":
      return source(values.id.trim().toUpperCase());
    case "labform":
      S.labBudget = +values.budget;
      return navigate("Lab");
    case "reschedule":
      return updateTask("reschedule", values.id, values.due);
    case "questions":
      v.answers = Object.fromEntries(
        S.data.area[v.code].brief.prompts
          .map((q, i) => [q, values["q" + i]])
          .filter(([, a]) => a.trim()),
      );
      return outcome();
    case "outcome":
      Object.assign(v, values, {
        secondary: new FormData(form).getAll("secondary"),
      });
      if (!v.note.trim()) return review(null);
      try {
        return review(await post("draft", { note: v.note }));
      } catch (e) {
        if (!(e instanceof TypeError)) throw e;
        review(null);
        toast("Offline · enter the commitment manually");
        return;
      }
    case "review": {
      const task = $("#add").checked ? values : null;
      const submission = { ...v, task, bdm: S.bdm };
      let saved;
      try {
        saved = await post("visit", submission);
      } catch (e) {
        if (!(e instanceof TypeError)) throw e;
        try {
          await queue(submission);
        } catch {
          throw Error(
            "Device storage unavailable. Keep the form open to retry.",
          );
        }
        S.draft = null;
        close();
        render();
        toast("Saved on device · pending sync");
        return;
      }
      S.data = saved;
      S.preview = null;
      S.draft = null;
      close();
      await navigate("Beat");
      toast("Visit saved · Self-confirmed");
      try {
        await simulate(saved.cfg);
        $(".simulation").insertAdjacentHTML(
          "afterbegin",
          `<div class="callout"><strong>${saved.cfg.budget} minutes available.</strong> ${S.preview.route.length} stops fit after this visit. Accept the proposal or keep the remaining beat.</div>`,
        );
      } catch {
        toast("Visit saved. Open Beat to replan.");
      }
      return;
    }
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (b) run(() => act(b.dataset.a, b.dataset.k));
});
document.addEventListener("keydown", (e) => {
  if (e.target.matches("g[data-a]") && ["Enter", " "].includes(e.key)) {
    e.preventDefault();
    run(() => act(e.target.dataset.a, e.target.dataset.k));
  }
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  run(() => handle(e.target));
});
document.addEventListener("input", (e) => {
  if (e.target.id === "query") {
    S.query = e.target.value;
    $("#results").innerHTML = results();
  }
  if (e.target.id === "tasksearch")
    $("#tasks").innerHTML = taskList(e.target.value);
});
document.addEventListener("change", (e) => {
  if (e.target.matches(".profile"))
    run(async () => {
      S.bdm = e.target.value;
      localStorage.setItem("rep", S.bdm);
      await init();
    });
  if (["region", "layer"].includes(e.target.id)) {
    S[e.target.id] = e.target.value;
    S.zoom = 1;
    render();
  }
});
for (const x of ["online", "offline"])
  window.addEventListener(x, () => {
    if (S.data) {
      shell();
      if (x === "online" && !$("#drawer").open) run(sync);
    }
  });
run(init);
