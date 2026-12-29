const launch = require("./launch.cjs");
const assert = require("node:assert/strict");
(async () => {
  const b = await launch();
  try {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(process.env.URL || "http://127.0.0.1:8000");
    await p.waitForSelector(".feature");
    assert((await p.innerText("#page")).includes("67 outlets"));
    assert.match(
      await p.locator(".budgetDial").getAttribute("aria-label"),
      /^\d+ minutes planned of \d+$/,
    );
    await p.click("#dock [data-k=Outlets]");
    await p.fill("#query", "OA0812");
    const trend = p.locator("#results .unitTrend span");
    assert.deepEqual((await trend.allTextContents()).slice(-2), ["35", "48"]);
    await p.click("#results [data-a=brief]");
    await p.click("dialog [data-a=billingRows]");
    await p.waitForSelector("dialog table");
    assert((await p.innerText("dialog")).includes("4512000"));
    await p.click("dialog [data-a=brief]");
    await p.click("dialog [data-a=visit]");
    assert.equal(await p.locator("[data-a=confirm]").count(), 2);
    await p.click("[data-a=confirm][data-k=OA0812]");
    assert.equal(await p.locator("#questions input").count(), 5);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
