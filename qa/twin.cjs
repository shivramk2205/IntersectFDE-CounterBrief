const launch = require("./launch.cjs"),
  assert = require("node:assert/strict");
(async () => {
  const b = await launch();
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.setDefaultTimeout(90000);
    let errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const click = async (sel) => {
      await p.locator(sel).first().click();
      await p.waitForFunction(() => !document.body.hasAttribute("aria-busy"));
    };
    const act = (a) => click('[data-a="' + a + '"]');
    const screen = async (name) => {
      await p.waitForTimeout(300);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await p.screenshot({ path: name + ".png" });
    };
    await p.goto(process.env.URL);
    await p.waitForSelector(".feature");
    await click("#rail [data-k=Beat]");
    await act("openTwin");
    await p.waitForSelector(".twin");
    assert.match(await p.innerText(".twinHero"), /Beam leads/);
    assert.match(await p.innerText("#riskCard"), /57.3%/);
    await screen("Simulator1440");
    await click(".routeChoices button");
    await click(".routeChoices button:last-child");
    await act("clearTwin");
    assert.match(await p.innerText(".prob"), /100%/);
    await p.fill("#stress [name=absent]", "100");
    await click("#stress button.primary");
    assert.match(await p.innerText("#riskCard"), /Every owner\s*0%/);
    await act("defaultTwin");
    await click("[data-a=pickTwin].outline");
    assert.match(await p.innerText("#riskCard"), /57 min/);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.evaluate(() => window.scrollTo(0, 0));
    await screen("Simulator390");
    await p.locator("#execution").scrollIntoViewIfNeeded();
    assert.match(await p.innerText("#execution"), /ix_town/);
    await screen("Execution390");
    await act("useTwin");
    await p.waitForSelector(".simulation");
    await act("accept");
    await p.reload();
    await p.waitForSelector(".feature");
    await click("#dock [data-k=Beat]");
    assert.equal(await p.inputValue("#controls [name=limit]"), "3");
    await click("#controls details summary");
    await p.fill("#controls [name=limit]", "5");
    await act("openTwin");
    await act("autoTwin");
    await p.waitForSelector(".simulation");
    assert.match(await p.innerText("#page"), /Auto selected Beam/);
    await act("accept");
    await p.reload();
    await p.waitForSelector(".feature");
    await click("#dock [data-k=Beat]");
    assert.equal(await p.inputValue("#controls [name=method]"), "Auto");
    assert.match(await p.innerText("#page"), /108.6 pts/);
    assert.deepEqual(errors, []);
    console.log(
      "PASS simulator, stress tests, frontier, SQL plan, adaptive choice and reload",
    );
  } finally {
    await b.close();
  }
})();
