import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--mute-audio"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    const stop = AudioBufferSourceNode.prototype.stop;
    window.audioProbe = { active: 0, peak: 0, energy: 0 };
    AudioBufferSourceNode.prototype.start = function (...args) {
      const probe = window.audioProbe;
      probe.active++;
      probe.peak = Math.max(probe.peak, probe.active);
      probe.energy = this.buffer
        .getChannelData(0)
        .reduce((sum, value) => sum + value * value, 0);
      return start.apply(this, args);
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      window.audioProbe.active--;
      return stop.apply(this, args);
    };
  });
  await page.goto(pathToFileURL("dist/Lub-Dub.html").href);
  await page.locator(".casePicker").click();
  await page
    .locator(".caseRow")
    .getByText("Aortic stenosis", { exact: true })
    .click();
  await page
    .getByRole("button", { name: "Explore interactive physiology" })
    .click();
  const dialog = page.getByRole("dialog", { name: "Interactive physiology" });
  assert.ok(await dialog.isVisible());
  await dialog.getByRole("button", { name: "Aortic opens" }).click();
  assert.match(await dialog.locator(".physLive").innerText(), /Ejection/);
  const cycle = dialog.getByRole("slider", { name: "Cycle position" });
  const position = await cycle.inputValue();
  assert.ok(Number(position) > 350 && Number(position) < 500);
  await dialog.getByRole("button", { name: "Compare sounds" }).click();
  assert.equal(await cycle.inputValue(), position);
  const traces = dialog.locator(".physCompare path");
  assert.equal(await traces.count(), 2);
  assert.notEqual(
    await traces.nth(0).getAttribute("d"),
    await traces.nth(1).getAttribute("d"),
  );
  await dialog.getByRole("button", { name: "Normal", exact: true }).click();
  assert.equal(
    await dialog
      .getByRole("button", { name: "Normal", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await dialog.getByRole("button", { name: "Case", exact: true }).click();
  assert.equal(
    await dialog
      .getByRole("button", { name: "Case", exact: true })
      .getAttribute("aria-pressed"),
    "true",
  );
  await dialog.getByRole("button", { name: "Play physiology" }).click();
  if (
    await dialog.getByRole("button", { name: "Unmute physiology" }).isVisible()
  ) {
    await dialog.getByRole("button", { name: "Unmute physiology" }).click();
  }
  await page.waitForFunction(() => window.audioProbe.active === 1);
  const caseEnergy = await page.evaluate(() => window.audioProbe.energy);
  await dialog.getByRole("button", { name: "Normal", exact: true }).click();
  const normalEnergy = await page.evaluate(() => window.audioProbe.energy);
  assert.notEqual(normalEnergy, caseEnergy);
  assert.equal(await page.evaluate(() => window.audioProbe.peak), 1);
  await page.waitForTimeout(150);
  await dialog.getByRole("button", { name: "Pause physiology" }).click();
  assert.notEqual(await cycle.inputValue(), position);
  await page.keyboard.press("Escape");
  assert.ok(!(await dialog.isVisible()));
  assert.equal(await page.evaluate(() => window.audioProbe.active), 0);
  await page.locator(".casePicker").click();
  await page
    .locator(".caseRow")
    .getByText("Physiological S2 splitting", { exact: true })
    .click();
  await page
    .getByRole("button", { name: "Explore interactive physiology" })
    .click();
  assert.ok(await dialog.isVisible());
  assert.ok(
    (await dialog.locator("svg text").allTextContents()).includes("S2"),
  );
  assert.ok(
    !(await dialog.locator("svg text").allTextContents()).includes("P2"),
  );
  assert.ok(
    await dialog
      .getByRole("button", { name: "Aortic closes · S2" })
      .isVisible(),
  );
  await page.keyboard.press("Escape");
  assert.deepEqual(errors, []);
  console.log(
    "Wiggers landmarks, phase explanation, comparison audio, shared cursor and playback passed",
  );
} finally {
  await browser.close();
}
