const launch = require("./launch.cjs");
const assert = require("node:assert/strict");
(async () => {
  const b = await launch();
  try {
    const p = await b.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    p.setDefaultTimeout(45000);
    await p.goto(process.env.URL);
    await p.waitForSelector(".feature");
    assert.equal(
      await p
        .locator(".ribbon")
        .evaluate((e) => getComputedStyle(e).animationName),
      "none",
    );
    const click = async (s) => {
      await p.locator(s).first().click();
      await p.waitForFunction(() => !document.body.hasAttribute("aria-busy"));
    };
    assert.equal(
      await p.locator(".budgetDial").getAttribute("aria-label"),
      "80 minutes planned of 90",
    );
    const buttons = await p.locator(".focusRow").count();
    assert.equal(buttons, 4);
    for (let i = 0; i < buttons; i++) {
      await p.locator(".focusRow").nth(i).click();
      const k = await p
        .locator(".focusRow[aria-pressed=true]")
        .getAttribute("data-k");
      assert.equal(
        await p.locator(".signal [data-a=visit]").getAttribute("data-k"),
        k,
      );
      assert.equal(
        await p.locator(".opener [data-a=prep]").getAttribute("data-k"),
        k,
      );
      const questions = new Set();
      for (let j = 0; j < 5; j++) {
        assert.equal(
          await p
            .locator(".questionNav [aria-pressed=true]")
            .getAttribute("data-k"),
          String(j),
        );
        questions.add(await p.innerText(".opener p"));
        await click(".questionNav .link");
      }
      assert.equal(questions.size, 5);
      await click(".opener summary");
      await p.waitForSelector(".opener .billing");
      if (k === "OA0215") {
        assert.match(
          await p.innerText(".opener .billing"),
          /34 units[\s\S]*12 units/,
        );
      }
      await click(".signal [data-a=prep]");
      assert((await p.innerText(".prepHead")).includes(k));
      assert.equal(await p.locator(".prepStep").count(), 4);
      await click("dialog [data-a=close]");
    }
    for (const width of [360, 390, 430, 768, 1280, 1440]) {
      await p.setViewportSize({ width, height: 844 });
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    }
    await click(".simEntry button");
    await p.waitForSelector(".trials");
    const counts = await p.locator(".trials strong").allTextContents();
    assert.deepEqual(counts, ["241", "332", "427"]);
    assert.deepEqual(errors, []);
    console.log(
      "PASS stop switching, 20 prompts, source links, reduced motion, billing and 1000 trial marks",
    );
  } finally {
    await b.close();
  }
})();
