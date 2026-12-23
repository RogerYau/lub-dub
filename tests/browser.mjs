import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const file = pathToFileURL(process.argv[2] || "dist/Lub-Dub.html").href;
const errors = [];
try {
  const p = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1366, height: 768 },
  });
  p.setDefaultTimeout(7000);
  p.on("pageerror", (err) => errors.push(err.message));
  p.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  p.on("request", (req) => {
    if (req.url().startsWith("http"))
      errors.push("Offline page requested " + req.url());
  });
  await p.addInitScript(() => {
    const live = new Set();
    window.audioProbe = { peak: 0, starts: 0, stops: 0, live };
    const start = AudioBufferSourceNode.prototype.start;
    const stop = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const out = start.apply(this, args);
      live.add(this);
      window.audioProbe.peak = Math.max(live.size, window.audioProbe.peak);
      window.audioProbe.starts++;
      this.addEventListener("ended", () => live.delete(this));
      return out;
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      const out = stop.apply(this, args);
      live.delete(this);
      window.audioProbe.stops++;
      return out;
    };
  });
  await p.goto(file);
  await p.waitForSelector("#detail canvas");
  const find = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => find(name).click();
  const choose = async (name) => {
    await p.locator(".casePicker").click();
    await p.locator(".caseRow").getByText(name, { exact: true }).click();
  };
  const stamp = () => p.getByLabel("Scrub cardiac cycle").inputValue();
  const read = () => p.locator(".tracktop span").innerText();
  assert.equal(await find("Cutaway").getAttribute("aria-pressed"), "true");
  assert.ok(await p.locator("button.moment").isVisible());
  await click("Exterior");
  await click("Cutaway");
  const initial = await stamp();
  await click("Play");
  await p.waitForFunction(
    (value) => document.querySelector(".rail input").value !== value,
    initial,
  );
  await click("Pause");
  const t = await stamp();
  await p.waitForTimeout(260);
  assert.equal(await stamp(), t);
  await click("Pause at mid-ejection");
  assert.equal(await read(), "Ejection");
  const peak = await stamp();
  await choose("Aortic stenosis");
  assert.equal(await stamp(), peak);
  assert.match(await p.locator(".meaning").innerText(), /narrowed/);
  await p.locator("button.moment").click();
  assert.match(await p.locator("dialog[open]").innerText(), /carotids/);
  await click("Close explanation");
  await choose("Mitral regurgitation");
  assert.equal(await stamp(), peak);
  await click("Mitral valve");
  await choose("Normal cycle");
  assert.equal(await find("Mitral valve").getAttribute("aria-pressed"), "true");
  await choose("Mitral regurgitation");
  await click("Inspect S1");
  assert.match(await p.locator(".meaning").innerText(), /gap/);
  await p.locator("button.moment").click();
  assert.match(await p.locator("dialog[open]").innerText(), /axilla/);
  await click("Close explanation");
  await click("Cutaway");
  await click("Pause at mid-ejection");
  await choose("Aortic stenosis");
  await click("Next phase");
  assert.equal(await read(), "Relaxation");
  await click("Previous phase");
  assert.equal(await read(), "Ejection");
  await click("Cutaway");
  await p.getByRole("switch", { name: "Blood flow" }).click();
  await p.getByRole("switch", { name: "Labels" }).click();
  await p.waitForSelector(".labels", { state: "hidden" });
  await p.getByRole("switch", { name: "Labels" }).click();
  await click("Aortic valve");
  await click("Zoom in");
  await click("Rotate right");
  await click("Zoom out");
  await click("Reset view");
  await click("Expand model");
  await click("Restore panels");
  await click("Open cutaway");
  await p.getByLabel("Playback speed").selectOption("0.25");
  assert.equal(await stamp(), peak);
  await p.getByRole("slider", { name: "Heart rate" }).press("End");
  assert.ok(
    (await p.locator(".tracktop small").innerText()).includes("500 ms"),
  );
  await p.getByLabel("Scrub cardiac cycle").press("Home");
  assert.equal(await read(), "Filling");
  await click("Inspect P");
  const pWaveTime = (await p.locator(".tracktop small").innerText()).split(
    " /",
  )[0];
  assert.equal(
    await p
      .getByRole("switch", { name: "Conduction" })
      .getAttribute("aria-checked"),
    "true",
  );
  await click("Heart sounds");
  assert.equal(
    (await p.locator(".tracktop small").innerText()).split(" /")[0],
    pWaveTime,
  );
  await click("Inspect QRS");
  await click("Inspect T");
  await click("Heart sounds");
  await click("Inspect S1");
  assert.equal(await read(), "Contraction");
  await click("Inspect S2");
  assert.equal(await read(), "Relaxation");
  await p.locator("button.explain").click();
  assert.ok((await p.locator("dialog[open]").innerText()).includes("S2"));
  await click("Close explanation");
  await click("Listen · Enable sound");
  await find("Mute sound").waitFor();
  await p.getByLabel("Loop range").selectOption("systole");
  await p.waitForTimeout(270);
  await click("Pause");
  const x = Number(await stamp());
  assert.ok(x >= 329 && x <= 999);
  await p.getByLabel("Loop range").selectOption("once");
  await p.getByLabel("Playback speed").selectOption("1");
  await click("Play");
  await find("Play").waitFor();
  assert.ok(Number(await stamp()) >= 999);
  await click("Mute sound");
  await p.getByLabel("Loop range").selectOption("cycle");
  await choose("Normal cycle");
  await p.locator(".casePicker").click();
  await p.locator(".caseRow").filter({ hasText: "Aortic stenosis" }).click();
  assert.equal(
    await p.locator(".casePicker span").innerText(),
    "Aortic stenosis",
  );
  await choose("Normal cycle");
  await click("Listen · Enable sound");
  await p.waitForFunction(() => window.audioProbe.live.size === 1);
  await p.getByLabel("Playback speed").selectOption("1");
  await choose("Aortic stenosis");
  await p.getByLabel("Heart rate").press("Home");
  await click("Inspect S1");
  const audio = await p.evaluate(() => [
    window.audioProbe.peak,
    window.audioProbe.live.size,
    window.audioProbe.starts,
  ]);
  assert.equal(audio[0], 1);
  assert.equal(audio[1], 0);
  assert.ok(audio[2] >= 4);
  await click("Mute sound");
  await choose("Normal cycle");
  await p.locator(".chart").click({ position: { x: 35, y: 25 } });
  assert.ok(Number(await stamp()) < 150);
  console.log(
    "ECG landmarks, sound, loop, one-shot, explanation, mode continuity and trace seek passed",
  );
  await choose("Mitral regurgitation");
  await click("Loop S1–S2");
  assert.equal(await p.getByLabel("Loop range").inputValue(), "systole");
  assert.equal(await p.getByLabel("Playback speed").inputValue(), "1");
  await click("Pause");
  await click("Mute sound");
  await click("Slow down");
  assert.equal(await p.getByLabel("Playback speed").inputValue(), "0.95");
  await click("Speed up");
  assert.equal(await p.getByLabel("Playback speed").inputValue(), "1");
  await click("ECG");
  await choose("Mobitz I");
  assert.match(await p.locator(".meaning").innerText(), /No QRS/);
  const blocked = await stamp();
  await p.getByLabel("Playback speed").selectOption("0.1");
  assert.equal(await stamp(), blocked);
  assert.ok(await find("Slow down").isDisabled());
  await click("Speed up");
  assert.equal(await p.getByLabel("Playback speed").inputValue(), "0.15");
  await p.locator("button.moment").click();
  assert.match(await p.locator("dialog[open]").innerText(), /Wenckebach/);
  await click("Close explanation");
  await click("Next QRS");
  assert.match(await p.locator(".focusInfo").innerText(), /PR 150/);
  await click("Previous wave");
  assert.match(await p.locator(".meaning").innerText(), /resumes/);
  await click("Previous wave");
  assert.equal(await stamp(), blocked);
  await click("Jump to QRS 3");
  assert.match(await p.locator(".focusInfo").innerText(), /PR 280/);
  await click("Blocked P");
  await click("Heart sounds");
  await click("ECG");
  assert.equal(await stamp(), blocked);
  await choose("Atrial fibrillation");
  assert.equal(await find("Inspect P").count(), 0);
  assert.match(await p.locator(".focusInfo").innerText(), /RR/);
  await click("Inspect R3 · QRS");
  await click("Listen · Enable sound");
  await p.getByLabel("Playback speed").selectOption("0.85");
  await choose("Mobitz I");
  await click("Inspect P4 · P wave");
  assert.equal(await stamp(), blocked);
  assert.deepEqual(
    await p.evaluate(() => [
      window.audioProbe.peak,
      window.audioProbe.live.size,
    ]),
    [1, 0],
  );
  await click("Mute sound");
  await click("Heart sounds");
  await click("Guide");
  await p.keyboard.press("Escape");
  await click("Cutaway");
  console.log(
    "Playback, stepping, comparison, rate, views, zoom, overlays, guide and seek passed",
  );
  for (const mode of ["sounds", "ECG"]) {
    if (mode === "ECG") {
      await click("Focus ECG");
      await choose("Mobitz I");
    }
    for (const [width, height] of [
      [1440, 900],
      [1024, 768],
      [820, 1180],
      [390, 844],
      [375, 667],
      [320, 568],
      [568, 320],
      [667, 375],
      [844, 390],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(180);
      if (mode === "sounds") await click("Pause at mid-ejection");
      else await click("Inspect P4 · P wave");
      assert.ok(await p.locator("button.moment").isVisible());
      const layout = await p.evaluate(() => {
        const inc = (el) => {
          const r = el.getBoundingClientRect();
          return r.height > 0 && r.width > 0;
        };
        const phoneScroll = matchMedia(
          "(max-width: 940px) and (orientation: portrait), (max-width: 760px), (max-height: 540px)",
        ).matches;
        const outside = [
          ...document.querySelectorAll("button,input,select,canvas"),
        ]
          .filter(inc)
          .filter(
            (el) =>
              !el.closest(".teachingPanel") &&
              !(phoneScroll && el.closest(".workspaceBody")),
          ) // Contents scroll within the teaching panel.
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return (
              r.left < -1 ||
              r.top < -1 ||
              r.right > innerWidth + 1 ||
              r.bottom > innerHeight + 1
            );
          })
          .map((el) => el.outerHTML.slice(0, 65));
        const chart = document.querySelector(".chart").getBoundingClientRect();
        const footer = document.querySelector("footer").getBoundingClientRect();
        if (!phoneScroll && chart.bottom > footer.top + 1)
          outside.push("Trace overlaps footer");
        if (
          phoneScroll &&
          document.querySelector(".workspaceBody").scrollWidth > innerWidth + 1
        )
          outside.push("Scrollable workspace overflows horizontally");
        const toolbar = document
          .querySelector(".tools")
          .getBoundingClientRect();
        const covered = [
          ...document.querySelectorAll(".views,.labels text,.viewbar button"),
        ]
          .filter(inc)
          .filter((el) => {
            const box = el.getBoundingClientRect();
            return (
              box.left < toolbar.right &&
              box.right > toolbar.left &&
              box.top < toolbar.bottom &&
              box.bottom > toolbar.top
            );
          })
          .map((el) => el.outerHTML.slice(0, 65));
        const card = document.querySelector(".moment").getBoundingClientRect();
        const panel = document.querySelector("aside").getBoundingClientRect();
        return [
          covered,
          card.bottom <= panel.bottom + 1 && card.top >= panel.top - 1,
          outside,
          document.documentElement.scrollWidth <= innerWidth,
          document.querySelector("#model canvas").offsetHeight > 100,
        ];
      });
      console.log(mode, width, height, layout);
      assert.deepEqual(layout, [[], true, [], true, true]);
    }
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await choose("Sinus rhythm");
  await click("Inspect P");
  assert.match(await p.locator(".meaning").innerText(), /atria depolarise/);
  await click("Explain this moment");
  assert.ok(
    (await p.locator("dialog[open]").innerText()).includes("atria depolarise"),
  );
  await click("Close explanation");
  const previousPosition = await stamp();
  await click("12-lead");
  await p.getByLabel("12-lead rhythm or source").selectOption("record");
  const recordSlider = p.getByLabel("Recording sample", { exact: true });
  const sample = () => recordSlider.inputValue();
  const origin = await sample();
  assert.equal(origin, "1665");
  assert.equal(await p.locator(".leadMatrix button").count(), 12);
  assert.equal(await p.getByRole("slider", { name: "Heart rate" }).count(), 0);
  await click("LUDB 56 · Recorded ECG · Recording information");
  assert.match(await p.locator("dialog[open]").innerText(), /ODC Attribution/);
  await click("Close recording information");
  await find("Focus lead V2").press("Enter");
  await click("Zoom in ECG");
  await click("Expand ECG");
  for (const label of [
    "I",
    "II",
    "III",
    "aVR",
    "aVL",
    "aVF",
    "V1",
    "V2",
    "V3",
    "V4",
    "V5",
    "V6",
  ]) {
    await click("Show lead " + label);
    assert.equal(await sample(), origin);
  }
  await p.getByLabel("Playback speed").selectOption("0.75");
  await click("Zoom out ECG");
  await p.keyboard.press("Escape");
  await click("All leads");
  assert.equal(await sample(), origin);
  assert.equal(
    await p.evaluate(() => document.activeElement.getAttribute("aria-label")),
    "Focus lead V6",
  );
  await recordSlider.press("ArrowRight");
  assert.equal(await sample(), "1666");
  await click("Nearest QRS in lead V6");
  assert.equal(await sample(), "1665");
  await click("Next annotation");
  assert.ok(+(await sample()) > 1665);
  await click("Previous annotation");
  assert.equal(await sample(), origin);
  await click("Play");
  await p.waitForFunction(
    () => Number(document.querySelector(".readout output").innerText) > 1700,
  );
  await click("Pause");
  assert.equal(await p.evaluate(() => window.audioProbe.live.size), 0);
  await recordSlider.press("End");
  assert.equal(await sample(), "4999");
  await recordSlider.press("ArrowLeft");
  await click("Play");
  await find("Play").waitFor();
  assert.equal(await sample(), "4999");
  await recordSlider.press("Home");
  assert.match(await p.locator(".recLesson").innerText(), /Unmarked interval/);
  await click("Next annotation");
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [820, 1180],
    [390, 844],
    [375, 667],
    [320, 568],
    [568, 320],
    [667, 375],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    for (const focus of [false, true]) {
      if (focus) await click("Focus lead V1");
      await p.waitForTimeout(140);
      const outside = await p.evaluate(() => {
        const issues = [];
        for (const el of document.querySelectorAll(
          "button,input,select,canvas,.recLesson,.recordPanel,.paper",
        )) {
          const r = el.getBoundingClientRect();
          const phoneScroll = matchMedia(
            "(max-width: 940px) and (orientation: portrait), (max-width: 760px), (max-height: 540px)",
          ).matches;
          if (!r.width || !r.height || el.closest(".teachingScroll")) continue;
          const inPhoneScroll = phoneScroll && el.closest(".workspaceBody");
          if (
            r.x < -1 ||
            r.right > innerWidth + 1 ||
            (!inPhoneScroll && (r.y < -1 || r.bottom > innerHeight + 1))
          )
            issues.push(el.outerHTML.slice(0, 74));
          if (el.matches(".paper")) {
            const units =
              getComputedStyle(el).getPropertyValue("--paper-width");
            if (Math.abs(r.width / units - r.height / 20) > 0.02)
              issues.push("grid distorted");
          }
        }
        for (const a of document.querySelectorAll(".waveFlag"))
          for (const b of document.querySelectorAll(".waveFlag")) {
            if (a === b) continue;
            const x = a.getBoundingClientRect(),
              y = b.getBoundingClientRect();
            if (
              x.left < y.right &&
              x.right > y.left &&
              x.top < y.bottom &&
              x.bottom > y.top
            )
              issues.push("overlapping waves");
          }
        return issues;
      });
      if (outside.length) console.log(width, height, focus, outside);
      assert.deepEqual(outside, []);
      if (focus) await click("All leads");
    }
  }
  await click("Back to simulator");
  assert.equal(await stamp(), previousPosition);
  console.log(
    "Recorded ECG navigation, calibration, silence, end stop and 9 layouts passed",
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
