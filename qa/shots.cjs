const launch = require("./launch.cjs");
(async () => {
  const b = await launch();
  try {
    const p = await b.newPage();
    p.setDefaultTimeout(5000);
    p.on("pageerror", (e) => console.log(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text());
    });
    await p.goto(process.env.URL);
    await p.waitForSelector(".feature");
    for (let [width, height] of [
      [390, 844],
      [768, 1024],
      [1440, 900],
      [360, 800],
      [430, 900],
      [1280, 900],
    ]) {
      await p.setViewportSize({ width, height });
      for (const page of [
        "Today",
        "Beat",
        "Outlets",
        "Tasks",
        "Insights",
        "Lab",
        "Settings",
      ]) {
        if (width < 960 && ["Insights", "Lab", "Settings"].includes(page))
          await p.click("[data-a=more]");
        await p
          .locator('[data-a=nav][data-k="' + page + '"]:visible')
          .first()
          .click();
        await p.waitForSelector("#page h1");
        if (page === "Outlets") await p.waitForSelector("#results");
        await p.waitForTimeout(380);
        const w = await p.evaluate(() => document.body.scrollWidth);
        if (w > width) throw Error("Overflow at " + width + " on " + page);
        if ([390, 768, 1440].includes(width))
          await p.screenshot({ path: page + width + ".png" });
      }
      console.log("done", width);
    }
  } finally {
    await b.close();
  }
})();
