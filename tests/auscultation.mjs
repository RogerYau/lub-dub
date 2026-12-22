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
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(pathToFileURL("dist/Lub-Dub.html").href);
  await page.locator(".casePicker").click();
  await page
    .locator(".caseRow")
    .getByText("Mitral regurgitation", { exact: true })
    .click();
  const waveform = page.locator("svg.pcg polygon");
  const timeline = page.getByLabel("Scrub cardiac cycle");
  const baseline = await waveform.getAttribute("points");
  const position = await timeline.inputValue();
  const launch = page.getByRole("button", { name: "Virtual stethoscope" });
  await launch.click();
  const dialog = page.getByRole("dialog", { name: "Virtual stethoscope" });
  await dialog.getByRole("button", { name: "Aortic listening site" }).click();
  const aortic = await waveform.getAttribute("points");
  assert.notEqual(aortic, baseline);
  assert.equal(await timeline.inputValue(), position);
  await dialog
    .getByRole("button", { name: "Mitral / apex listening site" })
    .click();
  const apex = await waveform.getAttribute("points");
  assert.notEqual(apex, aortic);
  await dialog.getByLabel("Simulated manoeuvre").selectOption("handgrip");
  assert.match(
    await dialog.getByRole("status").innerText(),
    /accentuated|afterload/i,
  );
  assert.notEqual(await waveform.getAttribute("points"), apex);
  await dialog.getByRole("button", { name: "Reset listening" }).click();
  assert.equal(await waveform.getAttribute("points"), baseline);
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 568, height: 320 },
  ]) {
    await page.setViewportSize(viewport);
    assert.ok(
      await dialog
        .getByRole("button", { name: "Close stethoscope" })
        .isVisible(),
    );
    assert.equal(
      await dialog.evaluate((el) => el.scrollWidth > el.clientWidth + 1),
      false,
    );
    await dialog.getByRole("button", { name: "Close stethoscope" }).click();
    assert.ok(await launch.isVisible());
    await launch.click();
  }
  await dialog.getByRole("button", { name: "Close stethoscope" }).click();
  assert.deepEqual(errors, []);
  console.log(
    "Virtual stethoscope, sound mixing, manoeuvre, timing, reset and mobile dialogs passed",
  );
} finally {
  await browser.close();
}
