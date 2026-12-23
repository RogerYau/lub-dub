import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--mute-audio"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 664 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  await page.addInitScript(() => {
    let type = "auto";
    Object.defineProperty(navigator, "audioSession", {
      value: {
        get type() {
          return type;
        },
        set type(next) {
          type = next;
        },
      },
      configurable: true,
    });
    const original = AudioBufferSourceNode.prototype.start;
    window.probe = { starts: 0 };
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.probe.ctx = this.context;
      window.probe.starts++;
      return original.apply(this, args);
    };
  });
  await page.goto(pathToFileURL("dist/Lub-Dub.html").href);
  await page.waitForSelector("#model canvas");
  const listen = page.getByRole("button", {
    name: "Listen · Enable sound",
    exact: true,
  });
  assert.ok(await listen.isVisible());
  await listen.tap();
  await page.waitForFunction(
    () => window.probe.starts > 0 && window.probe.ctx.state === "running",
  );
  assert.equal(
    await page.evaluate(() => navigator.audioSession.type),
    "playback",
  );
  await page.evaluate(() => window.probe.ctx.suspend());
  await page
    .getByRole("button", { name: "Retry sound", exact: true })
    .waitFor();
  const starts = await page.evaluate(() => window.probe.starts);
  await page.getByRole("button", { name: "Retry sound", exact: true }).tap();
  await page.waitForFunction(
    (count) =>
      window.probe.starts > count && window.probe.ctx.state === "running",
    starts,
  );
  await page.getByRole("button", { name: "Mute sound", exact: true }).tap();
  assert.equal(await page.evaluate(() => navigator.audioSession.type), "auto");
  console.log(
    "Phone Listen action sets media playback, resumes interrupted audio and mutes on request",
  );
} finally {
  await browser.close();
}
