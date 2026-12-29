const launch = require("./launch.cjs"),
  assert = require("node:assert");
(async () => {
  const b = await launch();
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    p.setDefaultTimeout(4500);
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
    const nav = (k) => click('#dock [data-k="' + k + '"]'),
      shot = async (n) => {
        await p.waitForTimeout(450);
        await p.screenshot({ path: n + ".png" });
      };
    const text = async (s) => p.innerText(s);
    await p.goto(process.env.URL);
    await p.waitForSelector(".feature");
    await action("why");
    await p.waitForSelector("dialog[open]");
    await action("close");
    await nav("Outlets");
    await p.fill("#query", "OA0812");
    await action("brief", "OA0812");
    await shot("Branch");
    const t = await text("dialog");
    assert(
      t.includes("₹45,12,000") &&
        t.includes("₹45,15,000") &&
        t.includes("V00674"),
    );
    await click("dialog [data-a=prep]");
    await p.waitForSelector("dialog [data-a=brief]");
    assert((await text("dialog")).includes("13 more units"));
    await shot("Prep");
    await click("dialog [data-a=brief]");
    await click("dialog [data-a=pin]");
    await p.waitForSelector(".simulation");
    await shot("WhatIf");
    await action("restore");
    await action("urgentSearch");
    await p.fill("#picker", "0812");
    await action("urgent", "OA0812");
    await p.waitForSelector(".simulation");
    await p.fill("[name=budget]", "10");
    await click("#controls button.primary");
    await p.waitForSelector(".simulation .warn");
    await action("budget", "90");
    await p.waitForSelector("[data-a=accept]");
    await action("accept");
    await p.waitForSelector(".simulation", { state: "detached" });
    await p.reload();
    await p.waitForSelector(".feature");
    await nav("Beat");
    await p.waitForSelector("article [data-k=OA0812]");
    await click("article [data-a=brief][data-k=OA0812]");
    await click("dialog [data-a=visit]");
    await shot("Identity");
    assert((await p.locator("[data-a=confirm]").count()) >= 2);
    await action("confirm", "OA0812");
    assert.equal(await p.locator("#questions input").count(), 5);
    await p.fill("[name=q0]", "Owner reports a change in mix");
    await click("#questions .primary");
    await p.fill(
      "textarea",
      "Owner wants 5 units, asked for better margin. I promised to check with the distributor and call on Friday.",
    );
    await p.check("#secondary label:first-child input");
    await click("#outcome .primary");
    await p.waitForSelector("#review");
    await shot("Review");
    assert(await p.isChecked("#add"));
    assert.equal(await p.inputValue("[name=owner]"), "Prakash M");
    await click("#review .primary");
    await p.waitForSelector(".simulation");
    await p.waitForTimeout(3600);
    await shot("Replan");
    await action("restore");
    await nav("Tasks");
    await p.waitForSelector("[data-a=complete]");
    await action("origin");
    await action("close");
    await action("reschedule");
    await click("#reschedule .primary");
    await p.waitForSelector("dialog", { state: "hidden" });
    await action("complete");
    await p.waitForSelector("[data-a=reopen]");
    await action("reopen");
    await p.waitForSelector("[data-a=complete]");
    await p.reload();
    await p.waitForSelector(".feature");
    await nav("Tasks");
    await p.waitForSelector("[data-a=complete]");
    await nav("Today");
    await action("visit");
    await click("[data-a=confirm]");
    await action("quick", "Owner unavailable");
    await click("#outcome .primary");
    await click("#review .primary");
    await p.waitForSelector(".simulation");
    await action("accept");
    await p.waitForSelector(".simulation", { state: "detached" });
    await nav("Today");
    await action("zoom", "+");
    await click(".geo g");
    await action("close");
    await action("more");
    await click("dialog [data-k=Lab]");
    await p.fill("#labform input", "120");
    await click("#labform button");
    await p.getByText("Madurai · 120 minutes").waitFor();
    await click("#lineage button");
    await p.waitForSelector("dialog[open]");
    await shot("Source");
    await action("close");
    await action("more");
    await click("dialog [data-k=Insights]");
    await p.selectOption("#region", "madurai");
    await p.selectOption("#layer", "Identity check");
    await click(".geo g");
    await action("close");
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.selectOption("#bar .profile", "BDM001");
    await p.waitForSelector(".feature");
    await p.selectOption("#bar .profile", "BDM002");
    await p
      .getByText("Good afternoon, Prakash.")
      .or(p.locator('h1:has-text("Prakash")'))
      .first()
      .waitFor();
    await p.fill("#global input", "OA0812");
    await p.press("#global input", "Enter");
    await p.waitForSelector("#results [data-k=OA0812]");
    await action("brief", "OA0812");
    await p.waitForSelector("dialog [data-a=complete]");
    await shot("Saved");
    assert.deepEqual(errors, []);
    console.log("PASS: end-to-end + reload, quick outcome, management and lab");
  } catch (e) {
    console.log(e);
    process.exitCode = 1;
  } finally {
    await b.close();
  }
})();
