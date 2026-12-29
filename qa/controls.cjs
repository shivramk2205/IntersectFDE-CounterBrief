const launch = require("./launch.cjs"),
  assert = require("node:assert/strict");
(async () => {
  const b = await launch();
  try {
    const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    const click = (s) => p.locator(s).first().click(),
      action = (a, k) =>
        click(
          '[data-a="' +
            a +
            '"]' +
            (k ? '[data-k="' + k + '"]' : "") +
            ":visible",
        );
    const nav = (k) => click('#rail [data-k="' + k + '"]');
    await p.goto(process.env.URL);
    await p.waitForSelector(".feature");
    for (let i = 1; i <= 12; i++) {
      await p.selectOption("#bar .profile", "BDM" + String(i).padStart(3, "0"));
      await p.waitForFunction(() => !document.body.hasAttribute("aria-busy"));
    }
    await p.selectOption("#bar .profile", "BDM002");
    await p.waitForFunction(() => !document.body.hasAttribute("aria-busy"));
    await action("unplanned");
    await p.fill("#picker", "0812");
    await action("visit", "OA0812");
    await action("confirm", "OA0169");
    assert((await p.innerText("dialog")).includes("OA0169"));
    await action("close");
    await action("capture");
    await action("close");
    await nav("Beat");
    await action("custom");
    await p.fill("[name=budget]", "120");
    await p.selectOption("[name=method]", "Beam");
    await click("#controls details summary");
    await p.fill("[name=service]", "18");
    await p.fill("[name=speed]", "25");
    await p.fill("[name=limit]", "4");
    await p.fill("[name=w_Potential]", "12");
    await click("#controls .primary");
    await p.waitForSelector(".simulation");
    await action("accept");
    await p.waitForSelector(".simulation", { state: "detached" });
    assert.equal(await p.inputValue("[name=method]"), "Beam");
    await action("skip");
    await p.waitForSelector(".simulation");
    await action("undoSkip");
    await p.waitForSelector("[data-a=undoSkip]", { state: "detached" });
    await action("restore");
    await action("closed");
    await p.waitForSelector(".simulation");
    await action("restore");
    await click("#controls details:nth-of-type(2) summary");
    await p.fill("[name=instruction]", "Pin OA0812 for 90 min");
    await click("#controls details:nth-of-type(2) button");
    await p.waitForSelector(".simulation");
    await action("restore");
    await nav("Outlets");
    for (const k of ["Pinned", "Shared", "Manual only", "Open tasks", "All"])
      await action("filter", k);
    await p.fill("#query", "OA0812");
    await action("brief", "OA0812");
    await click(".bars button:last-child");
    await p.waitForSelector("dialog [data-a=brief]");
    await click("dialog [data-a=brief]");
    await click("dialog details summary");
    await p.waitForSelector(".score");
    await click("dialog [data-a=visit]");
    await action("confirm", "OA0812");
    await action("quick", "Shop closed");
    await click("#outcome .primary");
    await action("outcome");
    await click("#outcome .primary");
    await click("#add");
    await p.fill("[name=action]", "Follow up after reopening");
    await p.fill("[name=owner]", "Prakash M");
    await p.fill(
      "[name=due]",
      new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    );
    await click("#review .primary");
    await p.waitForSelector(".simulation");
    await action("restore");
    await nav("Tasks");
    await p.fill("#tasksearch", "OA0812");
    await p.waitForSelector("[data-a=complete]");
    await p.fill("#tasksearch", "nomatch");
    assert.equal(await p.locator("[data-a=complete]").count(), 0);
    await nav("Settings");
    await click(".card [data-a=nav]");
    await p.waitForSelector("#controls");
    await nav("Lab");
    await action("impossible");
    await p.waitForSelector(".simulation .warn");
    await nav("Insights");
    await p.selectOption("#region", "chennai");
    for (const key of [
      "July positive",
      "No recent positive",
      "Legacy visit",
      "Open tasks",
      "Identity check",
      "All",
    ])
      await p.selectOption("#layer", key);
    await action("zoom", "-");
    await click(".geo g");
    await action("close");
    assert.deepEqual(errors, []);
    console.log(
      "PASS profiles, search, manual filters, advanced strategy, simulation, chart, manual commitment, insights layers",
    );
  } finally {
    await b.close();
  }
})();
