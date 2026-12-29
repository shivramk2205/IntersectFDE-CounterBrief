const launch = require("./launch.cjs"),
  assert = require("node:assert/strict"),
  path = require("node:path");
const quick = !!process.env.QUICK;
(async () => {
  const b = await launch(),
    size = { width: 1920, height: 1080 };
  const context = await b.newContext({
    viewport: size,
    recordVideo: quick ? undefined : { dir: process.cwd(), size },
    timezoneId: "Asia/Kolkata",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.setDefaultTimeout(7000);
  const start = Date.now();
  const wait = (ms) => page.waitForTimeout(ms);
  const at = async (s) => {
    if (!quick)
      await wait(
        Math.max(
          0,
          start +
            (s + (s >= 62 ? 30 : 0) + (s >= 102 ? 60 : 0)) * 1000 -
            Date.now(),
        ),
      );
    console.log(s, Math.round((Date.now() - start) / 1000));
  };
  const loc = (s) => page.locator(s).first();
  const move = async (s) => {
    const x = loc(s);
    await x.waitFor();
    await x.evaluate((e) => {
      const r = e.getBoundingClientRect();
      if (r.top < 70 || r.bottom > innerHeight - 65)
        e.scrollIntoView({ block: "center", behavior: "smooth" });
    });
    await wait(quick ? 460 : 650);
    const r = await x.boundingBox();
    await page.mouse.move(r.x + r.width * 0.48, r.y + r.height * 0.55, {
      steps: quick ? 3 : 23,
    });
    await wait(quick ? 35 : 240);
  };
  const click = async (s) => {
    await move(s);
    await loc(s).click();
    await page.waitForFunction(() => !document.body.hasAttribute("aria-busy"));
  };
  const nav = (n) => click('#rail [data-k="' + n + '"]');
  const dialog = (a) => click('dialog [data-a="' + a + '"]');
  const enter = async (s, t) => {
    await click(s);
    await loc(s).pressSequentially(t, { delay: quick ? 0 : 36 });
  };
  const text = async (s) => loc(s).innerText();
  const search = async () => {
    await nav("Outlets");
    await enter("#query", "OA0812");
  };
  try {
    await page.addInitScript(() => {
      const pointer = document.createElement("div");
      pointer.setAttribute("aria-hidden", "true");
      pointer.style.cssText =
        "position:fixed;pointer-events:none;z-index:99999;width:20px;height:26px;filter:drop-shadow(0 1px 2px #0006)";
      pointer.innerHTML =
        '<svg viewBox="0 0 20 26"><path fill="#102a43" stroke="white" stroke-width="1.5" d="M1 1 L1 21 L6 16 L10 25 L14 23 L10 15 L18 15 Z"/></svg>';
      document.addEventListener("mousemove", (event) => {
        const parent = document.querySelector("dialog[open]") || document.body;
        if (pointer.parentNode !== parent) parent.appendChild(pointer);
        pointer.style.left = event.clientX / 1.22 + "px";
        pointer.style.top = event.clientY / 1.22 + "px";
      });
    });
    await page.goto(process.env.URL);
    await page.waitForSelector(".feature");
    await page.addStyleTag({
      content:
        "body{zoom:1.22} dialog{height:81.95vh;max-height:81.95vh} #rail{height:81.95vh}",
    });
    assert((await text("#page")).includes("67 outlets"));
    await at(7);
    await move(".feature [data-a=why]");
    await at(15);
    await move(".map g:nth-last-child(2)");
    await at(21);
    await search();
    await at(26);
    await click("#results [data-a=brief]");
    await at(30);
    await dialog("billingRows");
    for (const t of ["4515000", "4512000", "13 more units"])
      assert((await text("dialog")).includes(t));
    await at(37);
    await move("dialog tbody tr:nth-last-child(2)");
    await at(44);
    await move("dialog tbody tr:last-child");
    await at(50);
    await move("dialog .callout");
    await at(57);
    await dialog("close");
    await nav("Today");
    const cue = async (t) => {
      if (!quick) await wait(Math.max(0, start + t * 1000 - Date.now()));
    };
    await cue(60);
    await move(".signalTop");
    await cue(64);
    await click(".focusRow[data-k=OA0215]");
    assert.equal(
      await loc(".signal [data-a=visit]").getAttribute("data-k"),
      "OA0215",
    );
    await cue(69);
    await click(".questionNav .link");
    await cue(73);
    await click(".opener summary");
    await move(".opener .billing");
    assert.match(await text(".opener .billing"), /34 units[\s\S]*12 units/);
    await cue(79);
    await click(".opener [data-a=prep]");
    await cue(83);
    await move(".prepStep:nth-of-type(3)");
    await cue(88);
    await dialog("close");
    await page.evaluate(() => window.scrollTo(0, 0));
    await at(62);
    await click(".head [data-k=Beat]");
    await at(68);
    await click('[data-a=budget][data-k="90"]');
    await at(73);
    await click("[data-a=accept]");
    await at(79);
    await click("article [data-a=why]");
    await at(86);
    await move("dialog .score");
    await at(92);
    await dialog("close");
    await at(96);
    await move("article:nth-of-type(2) .name");
    await cue(131);
    await click("[data-a=openTwin]");
    await page.waitForSelector(".twin");
    assert((await text(".prob")).includes("57.3%"));
    assert.deepEqual(await page.locator(".trials strong").allTextContents(), [
      "241",
      "332",
      "427",
    ]);
    await cue(136);
    await move(".runner .won");
    await cue(142);
    await move(".trials");
    await cue(150);
    await move(".trials strong");
    await cue(155);
    await click("[data-a=clearTwin]");
    assert((await text(".prob")).includes("100%"));
    await cue(159);
    await click("[data-a=defaultTwin]");
    assert((await text(".prob")).includes("57.3%"));
    await cue(163);
    await move(".pareto");
    await cue(168);
    await click(".routeChoices button:nth-last-child(2)");
    const timing = await text(".twinStats");
    assert(timing.includes("33m") && timing.includes("71m"));
    await cue(173);
    await move(".twinStats");
    await cue(177);
    await move(".twinStop");
    await cue(181);
    await move("#execution");
    await cue(186);
    await move("#execution code");
    await cue(190);
    await click("[data-a=backTwin]");
    await at(102);
    await search();
    await at(108);
    await click("#results [data-a=pin]");
    const diff = await text(".simulation");
    for (const v of ["Ganesh Cellpoint", "85", "96.9", "107.1", "4.2"])
      assert(diff.includes(v), v);
    await at(116);
    await move(".simulation .changed");
    await at(123);
    await move(".simulation table");
    await at(132);
    await click("[data-a=accept]");
    await at(136);
    await click("article [data-a=brief][data-k=OA0812]");
    await at(141);
    await dialog("prep");
    await at(149);
    await dialog("visit");
    assert.equal(await page.locator("[data-a=confirm]").count(), 2);
    await at(154);
    await move("[data-a=confirm][data-k=OA0169]");
    await at(163);
    await move("[data-a=confirm][data-k=OA0812]");
    await at(170);
    await click("[data-a=confirm][data-k=OA0812]");
    assert.equal(await page.locator("#questions input").count(), 5);
    await at(177);
    await enter("[name=q0]", "Check demand and margin");
    await at(182);
    await click("#questions .primary");
    await at(186);
    await enter(
      "textarea",
      "The owner requested five units and asked for a better margin. I promised to check with the distributor and call him on Friday.",
    );
    await at(195);
    await click("#outcome .primary");
    assert((await text("#drawer")).includes("Requested units · 5"));
    assert.equal(await page.inputValue("[name=owner]"), "Prakash M");
    await at(201);
    await move("[name=due]");
    await at(206);
    await click("#review .primary");
    await page.waitForSelector(".simulation");
    await at(211);
    await nav("Tasks");
    await page.waitForSelector("[data-a=complete]");
    await at(215);
    await click("[data-a=origin]");
    await at(221);
    await dialog("close");
    await at(224);
    await nav("Lab");
    await page.waitForSelector("#labform");
    await at(228);
    await move(".labRace .leader");
    await at(232);
    await move("#page table");
    await at(239);
    await page
      .locator("main section.card")
      .nth(1)
      .evaluate((e) =>
        e.scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    await at(246);
    await move("main section.card:nth-of-type(2) table");
    await at(258);
    await nav("Insights");
    await page.waitForSelector("#region");
    await at(266);
    await move("#page table");
    await at(273);
    await page.evaluate(() =>
      window.scrollBy({ top: 510, behavior: "smooth" }),
    );
    await at(282);
    await nav("Today");
    await at(290);
    await move(".feature");
    await at(300);
    assert.deepEqual(errors, []);
  } catch (e) {
    await page.screenshot({ path: "failure.png" });
    throw e;
  } finally {
    await context.close();
    if (!quick) await page.video().saveAs(path.resolve("tour.webm"));
    await b.close();
  }
})();
