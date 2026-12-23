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
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(pathToFileURL("dist/Lub-Dub.html").href);
  await page.waitForSelector("#detail canvas");
  const button = (name) => page.getByRole("button", { name, exact: true });
  const choose = async (name) => {
    await page.locator(".casePicker").click();
    await page.locator(".caseRow").getByText(name, { exact: true }).click();
  };
  for (const name of [
    "Physiological S2 splitting",
    "Fixed wide S2 splitting",
  ]) {
    await choose(name);
    await button("Inspect A2").click();
    assert.match(
      await page.locator(".moment").innerText(),
      /A2|aortic closure/i,
    );
    await button("Inspect P2").click();
    assert.match(
      await page.locator(".moment").innerText(),
      /P2|pulmonary closure/i,
    );
    assert.equal(
      await page
        .getByLabel("Loop range")
        .locator("option[value=systole]")
        .count(),
      0,
    );
    await button("Full cycle").click();
    await button("Mute sound").waitFor();
    await button("Pause").click();
    await button("Mute sound").click();
  }
  await choose("Mitral valve prolapse");
  assert.ok(await button("Mitral valve").isVisible());
  await button("Inspect CLICK").click();
  assert.match(await page.locator(".moment").innerText(), /click|prolapse/i);
  await choose("Patent ductus arteriosus");
  assert.ok(await page.locator(".noValvePreview").isVisible());
  await page.getByRole("switch", { name: "Blood flow" }).click();
  await button("Pause at continuous murmur").click();
  assert.match(
    await page.locator(".moment").innerText(),
    /connection|flow|duct/i,
  );
  await choose("Pericardial friction rub");
  await button("Pause at friction rub").click();
  assert.match(
    await page.locator(".moment").innerText(),
    /friction|pericardial|rub/i,
  );

  await button("ECG").click();
  const timeline = page.getByLabel("Scrub cardiac cycle");
  const select = page.getByLabel("Choose simulated lead");
  const waveform = page.locator("svg.lead polyline");
  for (const [name, positive, negative] of [
    ["Anterior STEMI", "V3", "III"],
    ["Inferior STEMI", "II", "aVL"],
    ["Acute pericarditis", "II", "aVR"],
  ]) {
    await choose(name);
    await select.selectOption(positive);
    const before = await timeline.inputValue();
    const points = await waveform.getAttribute("points");
    await select.selectOption(negative);
    assert.equal(await timeline.inputValue(), before);
    assert.notEqual(await waveform.getAttribute("points"), points);
    assert.match(
      await page.locator(".channel").innerText(),
      new RegExp(negative),
    );
    await button("12-lead").click();
    const comparison = page.getByRole("region", {
      name: "Simulated simultaneous leads",
    });
    assert.ok(await comparison.isVisible());
    assert.equal(await timeline.inputValue(), before);
    const tiles = comparison.locator(".simLeadTile");
    assert.equal(await tiles.count(), 12);
    const positivePoints = await tiles
      .filter({ has: page.getByText(positive, { exact: true }) })
      .locator("polyline")
      .getAttribute("points");
    const negativePoints = await tiles
      .filter({ has: page.getByText(negative, { exact: true }) })
      .locator("polyline")
      .getAttribute("points");
    assert.notEqual(positivePoints, negativePoints);
    assert.ok(
      await comparison
        .getByRole("button", { name: "Recorded 12-lead" })
        .isVisible(),
    );
    if (name === "Anterior STEMI") {
      for (const viewport of [
        { width: 390, height: 844 },
        { width: 568, height: 320 },
      ]) {
        await page.setViewportSize(viewport);
        assert.equal(
          await comparison.evaluate(
            (el) => el.scrollWidth > el.clientWidth + 1,
          ),
          false,
        );
        assert.ok(
          await comparison
            .getByRole("button", { name: "Focus V3", exact: true })
            .isVisible(),
        );
      }
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await button("Rhythm strip").click();
    assert.equal(await timeline.inputValue(), before);
    assert.equal(await select.inputValue(), negative);
    await button("12-lead").click();
    await comparison
      .getByRole("button", { name: "Focus " + positive, exact: true })
      .click();
    assert.equal(await timeline.inputValue(), before);
    assert.equal(await comparison.locator(".simLeadTile").count(), 1);
    assert.equal(
      await comparison
        .getByRole("button", { name: "Focus " + positive, exact: true })
        .getAttribute("aria-pressed"),
      "true",
    );
    await button("All leads").click();
    assert.equal(await comparison.locator(".simLeadTile").count(), 12);
    await button("Rhythm strip").click();
    assert.equal(await select.inputValue(), positive);
    await select.selectOption(negative);
    await page.getByLabel("Playback speed").selectOption("0.35");
    assert.equal(await select.inputValue(), negative);
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await select.isVisible());
    await button("Open teaching notes").click();
    await button("Close teaching notes").click();
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  await choose("Hyperkalaemia");
  await page.locator("aside [data-teach-action='T']").click();
  assert.match(
    await page.locator(".moment").innerText(),
    /potassium|hyperkalaemia|T wave/i,
  );
  await choose("Hypokalaemia");
  await page.locator("aside [data-teach-action='U wave']").click();
  await page.locator("button.moment").click();
  assert.match(await page.locator("dialog[open]").innerText(), /U wave/i);
  await page.keyboard.press("Escape");
  assert.deepEqual(errors, []);
  console.log(
    "Phase 8C split sounds, click, continuous flow, rub, lead switching and potassium cases passed",
  );
} finally {
  await browser.close();
}
