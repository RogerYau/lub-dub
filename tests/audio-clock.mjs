// Check the audio source schedule against the rendered playhead in a real browser.
// This measures clock alignment, not speaker, Bluetooth or display latency.
import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const strips = process.argv.includes("--strips");
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--mute-audio"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 560, height: 360 },
    reducedMotion: "reduce",
  });
  await p.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset, ...rest) {
      window.playback = { source: this, when, offset };
      return start.call(this, when, offset, ...rest);
    };
  });
  await p.goto(
    pathToFileURL(
      process.argv.slice(2).find((arg) => arg !== "--strips") ||
        "dist/Lub-Dub.html",
    ).href,
  );
  await p.waitForSelector("#detail canvas");
  if (strips) await p.getByRole("button", { name: "Focus ECG" }).click();
  await p.getByRole("button", { name: "Listen · Enable sound" }).click();
  await p.waitForFunction(
    () => window.playback?.source.context.state === "running",
  );
  const runs = strips
    ? [
        ["Mobitz I", "0.15"],
        ["Sinus rhythm", "0.65"],
        ["Atrial fibrillation", "0.85"],
      ]
    : ["0.25", "0.5", "1"].map((rate) => ["", rate]);
  for (const [rhythm, rate] of runs) {
    if (rhythm) {
      await p.locator(".casePicker").click();
      await p.locator(".caseRow").getByText(rhythm, { exact: true }).click();
    }
    await p.getByLabel("Playback speed").selectOption(rate);
    const r = await p.evaluate(
      async (seconds) => {
        const wait = () => new Promise(requestAnimationFrame);
        await wait();
        await wait();
        const { source, when, offset } = window.playback,
          ctx = source.context;
        const duration = source.buffer.duration,
          initial = ctx.currentTime;
        const playhead = document.querySelector(".chart .cursor");
        const samples = [];
        let previous = "";
        while (ctx.currentTime - initial < seconds) {
          await wait();
          if (playhead.style.left === previous) continue;
          previous = playhead.style.left;
          const screen = (parseFloat(previous) / 100) * duration;
          const audio = (ctx.currentTime - when + offset) % duration;
          const delta = Math.abs(audio - screen);
          samples.push(Math.min(delta, duration - delta) * 1000);
        }
        const target = (a) =>
          a.sort((a, b) => a - b)[Math.floor(a.length * 0.5)];
        const first = target(samples.slice(0, 40)),
          last = target(samples.slice(-40));
        return {
          duration,
          samples: samples.length,
          first,
          last,
          drift: Math.abs(last - first),
          median: target(samples),
          p95: samples[Math.floor(samples.length * 0.95)],
          restarted: source !== window.playback.source,
        };
      },
      strips ? 16 : 60,
    );
    console.log(rhythm, rate, JSON.stringify(r));
    assert.ok(r.samples > 80 && !r.restarted && r.drift < 50);
  }
} finally {
  await browser.close();
}
