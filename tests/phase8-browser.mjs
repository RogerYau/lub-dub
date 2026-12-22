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
  await choose("Mitral stenosis");
  assert.ok(await button("Mitral valve").isVisible());
  assert.equal(
    await page
      .getByLabel("Loop range")
      .locator("option[value=systole]")
      .count(),
    0,
  );
  await button("Inspect OS").click();
  assert.match(await page.locator(".moment").innerText(), /opening snap/i);
  await button("Pause during mitral filling").click();
  assert.match(await page.locator(".moment").innerText(), /rumble|filling/i);
  await page
    .locator("aside")
    .getByRole("button", { name: "Recognition", exact: true })
    .click();
  assert.match(
    await page.locator("aside .teachingCopy").innerText(),
    /opening snap|diastol/i,
  );
  await button("Full cycle").click();
  await button("Mute sound").waitFor();
  await button("Pause").click();
  await button("Mute sound").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await button("Open teaching notes").click();
  await page
    .getByRole("dialog", { name: "Teaching notes" })
    .getByRole("button", { name: "Opening snap", exact: true })
    .click();
  assert.match(await page.locator(".moment").innerText(), /opening snap/i);
  await button("ECG").click();
  for (const [name, rate] of [
    ["Sinus bradycardia", 48],
    ["Sinus tachycardia", 120],
    ["First-degree AV block", 72],
    ["Mobitz II", 72],
  ]) {
    await choose(name);
    assert.ok(await page.locator(".rate input").isDisabled());
    assert.match(
      await page.locator(".rate strong").innerText(),
      new RegExp(String(rate)),
    );
    await button("Open teaching notes").click();
    const dialog = page.getByRole("dialog", { name: "Teaching notes" });
    await dialog
      .getByRole("button", { name: "Recognition", exact: true })
      .click();
    assert.match(await dialog.innerText(), /P wave|PR interval|QRS/i);
    await button("Close teaching notes").click();
    if (name === "Mobitz II") {
      assert.match(
        await page.locator(".moment").innerText(),
        /below the AV node|blocked P wave/i,
      );
      await button("Next QRS").click();
      await button("Blocked P").click();
      assert.match(
        await page.locator(".moment").innerText(),
        /below the AV node/,
      );
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "Phase 8A new cases, mitral snap, audio, mobile teaching and Mobitz II passed",
  );
} finally {
  await browser.close();
}
