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
  await p.goto(file);
  await p.waitForSelector("#detail canvas");
  const find = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => find(name).click();
  const stamp = () => p.getByLabel("Scrub cardiac cycle").inputValue();
  const read = () => p.locator(".tracktop span").innerText();
  await click("Play");
  await p.waitForFunction(
    () => document.querySelector(".rail input").value !== "204",
  );
  await click("Pause");
  const t = await stamp();
  await p.waitForTimeout(260);
  assert.equal(await stamp(), t);
  await click("Pause at peak opening");
  assert.equal(await read(), "Ejection");
  const peak = await stamp();
  await click("Restricted");
  assert.equal(await stamp(), peak);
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
  assert.equal(await read(), "Contraction");
  await click("Guide");
  await p.keyboard.press("Escape");
  await click("Exterior");
  console.log(
    "Playback, stepping, comparison, rate, views, zoom, overlays, guide and seek passed",
  );
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [820, 1180],
    [390, 844],
    [320, 568],
    [667, 375],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(180);
    const layout = await p.evaluate(() => {
      const inc = (el) => {
        const r = el.getBoundingClientRect();
        return r.height > 0 && r.width > 0;
      };
      const outside = [
        ...document.querySelectorAll("button,input,select,canvas"),
      ]
        .filter(inc)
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
      return [
        outside,
        document.documentElement.scrollWidth <= innerWidth,
        document.querySelector("#model canvas").offsetHeight > 100,
      ];
    });
    console.log(width, height, layout);
    assert.deepEqual(layout, [[], true, true]);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
