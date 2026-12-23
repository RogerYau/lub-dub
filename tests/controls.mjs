import { chromium, firefox, webkit } from "playwright-core";
import { pathToFileURL } from "node:url";
import { strict as assert } from "node:assert";

const url = process.env.LUB_DUB_URL || pathToFileURL("dist/Lub-Dub.html").href;
const engines = process.argv.includes("--engines")
  ? [chromium, firefox, webkit]
  : [chromium];
for (const engine of engines) {
  const browser = await engine.launch(
    engine === chromium
      ? {
          channel: "chrome",
          args: ["--enable-unsafe-swiftshader", "--mute-audio"],
        }
      : {},
  );
  try {
    const errors = [];
    function watch(page) {
      page.setDefaultTimeout(10000);
      page.setDefaultNavigationTimeout(30000);
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("response", (res) => {
        if (res.status() >= 400) errors.push(res.url());
      });
    }
    const p = await browser.newPage({
      reducedMotion: "reduce",
      viewport: { width: 1366, height: 850 },
    });
    watch(p);
    await p.addInitScript(() => {
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        window.testContext = this.context;
        return start.apply(this, args);
      };
    });
    await p.goto(url);
    await p.waitForSelector("#detail canvas,.diagram");
    const selector = p.locator(".casePicker");
    const find = (name) => p.getByRole("button", { name, exact: true });
    const enter = (name) => find(name).press("Enter");
    const press = (key) => p.keyboard.press(key);
    const speed = p.getByLabel("Playback speed", { exact: true });
    const stamp = p.getByLabel("Scrub cardiac cycle");
    assert.ok(await find("Play").isVisible());
    await selector.focus();
    await press("Enter");
    assert.equal(
      await p.evaluate(() =>
        document.activeElement?.getAttribute("aria-pressed"),
      ),
      "true",
    );
    await press("ArrowDown");
    await press("Enter");
    assert.match(await selector.innerText(), /Aortic stenosis/);
    assert.ok(await selector.evaluate((el) => el === document.activeElement));
    await press("ArrowRight");
    assert.match(await selector.innerText(), /Mitral regurgitation/);
    await enter("Previous case");
    await enter("Pause at mid-ejection");
    const before = await stamp.inputValue();
    await enter("Playback settings");
    await enter("0.25×");
    await enter("Decrease speed");
    await enter("Increase rate");
    assert.equal(await speed.inputValue(), "0.2");
    assert.equal(await p.locator(".rate input").inputValue(), "73");
    await enter("Restore defaults");
    await press("Escape");
    assert.equal(await speed.inputValue(), "0.5");
    assert.equal(await stamp.inputValue(), before);
    await enter("Loop S1–S2");
    await find("Mute sound").waitFor();
    await p.waitForFunction(
      (v) =>
        document.querySelector('[aria-label="Scrub cardiac cycle"]').value !==
        v,
      before,
    );
    await p.waitForFunction(() => window.testContext?.state === "running");
    await p.evaluate(() => window.testContext.suspend());
    await find("Play").waitFor();
    const stopped = await stamp.inputValue();
    await p.waitForTimeout(140);
    assert.equal(await stamp.inputValue(), stopped);
    await enter("Play");
    await p.waitForFunction(() => window.testContext.state === "running");
    await selector.press("Enter");
    await press("Escape");
    await enter("Pause");
    await enter("Mute sound");
    await p.locator("button.moment").press("Enter");
    assert.match(
      await p.locator("dialog[open]").innerText(),
      /Aortic stenosis/,
    );
    await press("Escape");
    await enter("ECG");
    await selector.press("Enter");
    await press("ArrowDown");
    await press("Enter");
    assert.match(await p.locator(".meaning").innerText(), /impulse stops/);
    await enter("Next QRS");
    await enter("Blocked P");
    await p.locator("button.moment").press("Enter");
    assert.match(
      await p.locator("dialog[open]").innerText(),
      /Blocked impulse/,
    );
    await press("Escape");
    await selector.press("Enter");
    assert.equal(await p.locator(".caseRow").count(), 19);
    await press("End");
    await press("Enter");
    assert.match(await selector.innerText(), /Complete heart block/);
    await enter("Playback settings");
    assert.equal(await p.locator(".scaleControl").count(), 1);
    await enter("Done");
    await enter("12-lead");
    await p.getByLabel("12-lead rhythm or source").selectOption("record");
    await enter("Focus lead V1");
    await enter("Show lead V6");
    await enter("Cases");
    await press("Escape");
    assert.ok(await find("All leads").isVisible());
    await enter("All leads");
    await enter("Back to simulator");
    const rendered = (await p.locator(".diagram").count()) ? "2D" : "3D";
    console.log(
      engine.name(),
      browser.version(),
      rendered,
      "keyboard, settings, audio, lead focus and dialog return passed",
    );
    await p.close();

    // Deliberately disable 3D while keeping 2D canvas support for the recording.
    const phone = await browser.newPage({
      hasTouch: true,
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    watch(phone);
    await phone.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind.startsWith("webgl")
          ? null
          : original.call(this, kind, ...args);
      };
    });
    await phone.goto(url);
    await phone.waitForSelector(".diagram");
    const tap = (name) =>
      phone.getByRole("button", { name, exact: true }).tap();
    const time = phone.getByLabel("Scrub cardiac cycle");
    const initial = await time.inputValue();
    await tap("Play");
    await phone.waitForFunction(
      (v) =>
        document.querySelector('[aria-label="Scrub cardiac cycle"]').value !==
        v,
      initial,
    );
    await phone.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        value: true,
        configurable: true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
      delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await phone.getByRole("button", { name: "Play", exact: true }).waitFor();
    await phone.locator(".casePicker").tap();
    await phone.locator(".caseRow").getByText("Aortic regurgitation").tap();
    await tap("Pause in early diastole");
    assert.match(await phone.locator(".diagram").innerText(), /Aortic leak/);
    await tap("ECG");
    await phone.setViewportSize({ width: 844, height: 390 });
    await phone.locator(".casePicker").tap();
    await phone
      .locator(".caseRow")
      .getByText("Mobitz I", { exact: true })
      .tap();
    assert.match(await phone.locator(".diagram").innerText(), /AV block/);
    await tap("12-lead");
    await phone.getByLabel("12-lead rhythm or source").selectOption("record");
    await tap("Focus lead II");
    await tap("All leads");
    await phone.setViewportSize({ width: 390, height: 844 });
    await tap("Back to simulator");
    assert.ok(await phone.locator(".diagram").isVisible());
    assert.deepEqual(errors, []);
    console.log(
      engine.name(),
      "touch, rotation, visibility pause and WebGL-disabled fallback passed",
    );
  } finally {
    await browser.close();
  }
}
