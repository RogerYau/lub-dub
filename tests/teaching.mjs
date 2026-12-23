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
  const errors = [];
  page.setDefaultTimeout(7000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (/^http/.test(r.url())) errors.push(r.url());
  });
  await page.goto(pathToFileURL(process.argv[2] || "dist/Lub-Dub.html").href);
  await page.waitForSelector("#detail canvas");

  const button = (name) =>
    page.getByRole("button", { name, exact: typeof name === "string" });
  const click = (name) => button(name).click();
  const panel = page.locator("aside > .teachingPanel");
  const moment = page.locator("button.moment");
  const copy = panel.locator(".teachingCopy");
  const action = (scope, name) =>
    scope.locator("[data-teach-action]").filter({ hasText: name });
  const position = () => page.getByLabel("Scrub cardiac cycle").inputValue();
  const phase = () => page.locator(".tracktop span").innerText();
  const choose = async (name) => {
    await page.locator(".casePicker").click();
    await page.locator(".caseRow").getByText(name, { exact: true }).click();
  };

  assert.ok(await panel.isVisible());
  assert.ok(await moment.isVisible());
  const normalCopy = await copy.innerText();
  assert.match(normalCopy, /S1/);
  assert.match(normalCopy, /S2/);
  await choose("Aortic stenosis");
  const stenosisCopy = await copy.innerText();
  assert.notEqual(stenosisCopy, normalCopy);
  assert.match(stenosisCopy, /(?:ejection|crescendo)/i);
  await action(panel, /\bS1\b/)
    .first()
    .click();
  assert.equal(await phase(), "Contraction");
  assert.match(await moment.innerText(), /S1/);
  const s1Position = await position();
  await click("Play");
  await page.waitForFunction(
    (previous) => document.querySelector(".rail input").value !== previous,
    s1Position,
  );
  assert.equal(await copy.innerText(), stenosisCopy);
  await action(panel, /\bS2\b/)
    .first()
    .click();
  assert.ok(await button("Play").isVisible());
  assert.equal(await phase(), "Relaxation");
  assert.match(await moment.innerText(), /S2/);
  assert.equal(await copy.innerText(), stenosisCopy);
  await panel.getByRole("button", { name: "Recognition", exact: true }).click();
  assert.match(await copy.innerText(), /carotid/i);
  await click("Expand teaching notes");
  const expanded = page.getByRole("dialog", { name: "Teaching notes" });
  assert.equal(
    await expanded
      .getByRole("button", { name: "Recognition" })
      .getAttribute("aria-pressed"),
    "true",
  );
  await click("Close teaching notes");
  await panel.getByRole("button", { name: "Exam tips", exact: true }).click();
  await panel.getByText("Clinical references", { exact: true }).click();
  assert.ok(await panel.locator("a[href^='https://']").count());
  await panel
    .getByRole("button", { name: "Compare Mitral regurgitation", exact: true })
    .click();
  assert.match(await copy.innerText(), /mitral/i);

  await click("ECG");
  assert.notEqual(await copy.innerText(), stenosisCopy);
  assert.match(await copy.innerText(), /QRS/);
  await action(panel, /\bQRS\b/)
    .first()
    .click();
  assert.match(await moment.innerText(), /QRS/);
  await choose("Mobitz I");
  assert.match(await copy.innerText(), /(?:block|Wenckebach)/i);
  await action(panel, /blocked P/i)
    .first()
    .click();
  assert.match(await moment.innerText(), /(?:block|No QRS)/i);

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 568, height: 320 },
  ]) {
    await page.setViewportSize(viewport);
    const open = button("Open teaching notes");
    await open.waitFor();
    assert.equal(await panel.isVisible(), false);
    await open.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Teaching notes" });
    await dialog.waitFor();
    assert.match(await dialog.innerText(), /(?:block|Wenckebach)/i);
    const bounds = await dialog.boundingBox();
    assert.ok(bounds.x >= -1 && bounds.y >= -1);
    assert.ok(bounds.x + bounds.width <= viewport.width + 1);
    assert.ok(bounds.y + bounds.height <= viewport.height + 1);
    assert.ok(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    for (let i = 0; i < 7; i++) {
      await page.keyboard.press("Tab");
      assert.ok(
        await dialog.evaluate((el) => el.contains(document.activeElement)),
      );
    }
    await page.keyboard.press("Escape");
    assert.equal(await dialog.isVisible(), false);
    assert.ok(await open.evaluate((el) => el === document.activeElement));
    await open.click();
    await action(dialog, /blocked P/i)
      .first()
      .click();
    assert.equal(await dialog.isVisible(), false);
    assert.ok(await button("Play").isVisible());
    assert.match(await moment.innerText(), /(?:block|No QRS)/i);
    await open.click();
    await click("Close teaching notes");
    assert.equal(await dialog.isVisible(), false);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await click("Heart sounds");
  await choose("Mitral regurgitation");
  await click("Open teaching notes");
  const dialog = page.getByRole("dialog", { name: "Teaching notes" });
  assert.match(await dialog.innerText(), /(?:pansystolic|axilla|mitral)/i);
  await click("Close teaching notes");
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.ok(await panel.isVisible());
  await click("12-lead");
  await page.getByLabel("12-lead rhythm or source").selectOption("record");
  const recorded = page.locator(".recordNotes > .teachingPanel");
  assert.ok(await recorded.isVisible());
  assert.match(await recorded.innerText(), /twelve-lead/i);
  await recorded.locator("[data-teach-action='P']").click();
  assert.match(await page.locator(".recLesson .moment").innerText(), /P wave/);
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Open teaching notes");
  await dialog.locator("[data-teach-action='QRS']").click();
  assert.equal(await dialog.isVisible(), false);
  assert.match(
    await page.locator(".recLesson .moment").innerText(),
    /QRS complex/,
  );
  await page.setViewportSize({ width: 1440, height: 900 });
  await click("Heart sounds");
  await click("Practice");
  await click(/^Heart sounds.*questions/);
  assert.equal(await panel.isVisible(), false);
  assert.equal(await moment.isVisible(), false);
  assert.equal(await button("Open teaching notes").count(), 0);
  const tree = await page.locator("body").ariaSnapshot();
  assert.doesNotMatch(
    tree,
    /Teaching notes|Open full explanation|Inspect in lesson|Correct|Incorrect/,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Teaching panel, playback stability, landmark jumps, mobile dialog, keyboard and quiz passed",
  );
} finally {
  await browser.close();
}
