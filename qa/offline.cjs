const launch = require("./launch.cjs"),
  assert = require("node:assert");
(async () => {
  const b = await launch();
  try {
    const p = await b.newPage({ viewport: { width: 360, height: 800 } });
    p.setDefaultTimeout(4500);
    await p.goto(process.env.URL);
    await p.click(".feature [data-a=visit]");
    await p.locator("[data-a=confirm]").first().click();
    await p.locator("[data-a=quick]").first().click();
    await p.click("#outcome .primary");
    await p.waitForSelector("#review");
    await p.context().setOffline(true);
    await p.click("#review .primary");
    await p.waitForSelector("#sync button");
    assert((await p.innerText("#sync")).includes("1 pending"));
    await p.context().setOffline(false);
    await p.waitForFunction(() =>
      document.querySelector("#toast").textContent.includes("Sync complete"),
    );
    await p.reload();
    await p.waitForSelector(".feature");
    assert.equal(await p.locator("#sync button").count(), 0);
    assert.equal(await p.locator(".metric strong").nth(1).innerText(), "1");
    console.log("PASS queued, reconnected, synced once and refreshed");
  } finally {
    await b.close();
  }
})();
