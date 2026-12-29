const launch = require("./launch.cjs");
const assert = require("node:assert/strict");
(async () => {
  const browser = await launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(new URL("demo.html", process.env.URL).href);
    const video = p.locator("video");
    const chapters = p.locator("nav button");
    assert.equal(await chapters.count(), 12);
    console.log(
      "H264:",
      await video.evaluate((v) =>
        v.canPlayType('video/mp4; codecs="avc1.42E01E"'),
      ),
    );
    await video.evaluate((v) => (v.textTracks[0].mode = "showing"));
    await p.waitForFunction(
      () => document.querySelector("video").textTracks[0].cues?.length === 99,
    );
    await p.waitForFunction(
      () => document.querySelector("video").readyState >= 1,
    );
    const duration = await video.evaluate((v) => v.duration);
    assert(Math.abs(duration - 390) < 0.15);
    for (const [index, width, seconds] of [
      [2, 1440, 60],
      [4, 390, 131],
      [11, 390, 372],
    ]) {
      await p.setViewportSize({ width, height: 900 });
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
      await chapters.nth(index).click();
      await p.waitForFunction((t) => {
        const v = document.querySelector("video");
        return (
          !v.paused && !v.seeking && v.currentTime >= t && v.readyState >= 2
        );
      }, seconds);
      await video.evaluate((v) => v.pause());
      assert.equal(
        await chapters.nth(index).getAttribute("aria-current"),
        "time",
      );
      console.log(
        width,
        await video.evaluate((v) => [
          v.currentTime,
          v.videoWidth,
          v.videoHeight,
        ]),
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
