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
  await choose("Tricuspid regurgitation");
  await button("Tricuspid valve").click();
  assert.equal(
    await button("Tricuspid valve").getAttribute("aria-pressed"),
    "true",
  );
  await button("Pause at mid-ejection").click();
  assert.match(
    await page.locator(".moment").innerText(),
    /right atrium|tricuspid/i,
  );
  await choose("Normal cycle");
  assert.ok(await button("Tricuspid valve").isVisible());
  await choose("Pulmonary stenosis");
  assert.ok(await button("Pulmonary valve").isVisible());
  await button("Pause at mid-ejection").click();
  assert.match(await page.locator(".moment").innerText(), /pulmonary/i);
  await button("Cutaway").click();
  for (const [name, marker] of [
    ["Third heart sound (S3)", "S3"],
    ["Fourth heart sound (S4)", "S4"],
  ]) {
    await choose(name);
    await button("Inspect " + marker).click();
    assert.match(await page.locator(".moment").innerText(), new RegExp(marker));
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
  await button("ECG").click();
  await choose("Monomorphic ventricular tachycardia");
  assert.match(await page.locator(".moment").innerText(), /ventricular|wide/i);
  await choose("Ventricular fibrillation");
  assert.match(
    await page.locator(".moment").innerText(),
    /disorganised|no organised/i,
  );
  assert.ok(await button("No organised heart sounds").isDisabled());
  assert.equal(await page.locator(".slotJump").count(), 0);
  assert.match(await page.locator(".rate strong").innerText(), /no rate/);
  const before = await page.getByLabel("Scrub cardiac cycle").inputValue();
  await button("Play").click();
  await page.waitForFunction(
    (v) => document.querySelector(".rail input").value !== v,
    before,
  );
  await button("Pause").click();
  await page.locator("button.moment").click();
  assert.match(
    await page.locator("dialog[open]").innerText(),
    /no effective|no coordinated/i,
  );
  await page.keyboard.press("Escape");
  for (const [name, lead] of [
    ["Right bundle branch block", "V1"],
    ["Left bundle branch block", "V6"],
  ]) {
    await choose(name);
    assert.match(await page.locator(".channel").innerText(), new RegExp(lead));
    await page.locator("button.moment").click();
    assert.match(await page.locator("dialog[open]").innerText(), /QRS.*ms/s);
    await page.keyboard.press("Escape");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator(".casePicker").click();
  await page.getByLabel("Search cases").fill("fibrillation");
  assert.equal(await page.locator(".caseRow").count(), 2);
  await page
    .locator(".caseRow")
    .getByText("Ventricular fibrillation", { exact: true })
    .tap()
    .catch(() =>
      page
        .locator(".caseRow")
        .getByText("Ventricular fibrillation", { exact: true })
        .click(),
    );
  await button("Open teaching notes").click();
  assert.match(
    await page.getByRole("dialog", { name: "Teaching notes" }).innerText(),
    /chaotic|disorganised/i,
  );
  await button("Close teaching notes").click();
  assert.deepEqual(errors, []);
  console.log(
    "Phase 8B sound landmarks, right-sided valves, VF silence, BBB leads and search passed",
  );
} finally {
  await browser.close();
}
