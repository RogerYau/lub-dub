import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const url = pathToFileURL("dist/Lub-Dub.html").href;
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 850 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (request.url().startsWith("http")) errors.push(request.url());
  });
  await page.goto(url);
  await page.waitForSelector("#model canvas");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("MI territories").click();
  await page.waitForSelector(".miModel canvas");
  assert.ok(page.url().endsWith("#mi"));
  const cases = [
    ["Septal / anteroseptal", "V1"],
    ["Anterior", "V3"],
    ["Lateral", "aVL"],
    ["Inferior", "III"],
    ["Posterior", "V9"],
    ["Right ventricular", "V4R"],
  ];
  for (const [region, lead] of cases) {
    await button(region).click();
    await button(lead + ", typical ST elevation").click();
    assert.match(
      await page.locator(".miLeadRead").innerText(),
      /Faces the illustrated region/,
    );
    assert.equal(await button(region).getAttribute("aria-pressed"), "true");
  }
  await button("Posterior").click();
  await button("V2, possible reciprocal ST depression").click();
  assert.match(
    await page.locator(".miLeadRead").innerText(),
    /opposing direction/,
  );
  await button("Rotate MI model left").click();
  await button("Reset MI model viewpoint").click();
  await page.setViewportSize({ width: 390, height: 844 });
  assert.ok(await page.locator(".miAtlas").isVisible());
  assert.ok(
    await page
      .locator(".miAtlas")
      .evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
  );
  assert.equal(await page.locator("dialog[open]").count(), 0);
  await button("Heart sounds").click();
  assert.equal(await page.locator(".miAtlas").count(), 0);
  await page.setViewportSize({ width: 320, height: 568 });
  assert.ok(await button("MI territories").isVisible());
  assert.ok(
    await page
      .locator(".app > header")
      .evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
  );
  await page.setViewportSize({ width: 844, height: 390 });
  await button("MI territories").click();
  await page.waitForSelector(".miModel canvas");
  await page.getByLabel("Select infarct territory").selectOption("inferior");
  await page
    .getByRole("button", { name: "Explore inferior STEMI ECG" })
    .click();
  await page.waitForSelector(".comparePanel");
  assert.equal(
    await page.getByLabel("12-lead rhythm or source").inputValue(),
    "inferior",
  );
  await page.getByLabel("12-lead rhythm or source").selectOption("af");
  assert.equal(await page.locator(".simLeadTile").count(), 12);
  await button("Focus V1").click();
  assert.equal(await page.locator(".simLeadTile").count(), 1);
  await button("All leads").click();
  assert.equal(await page.locator(".simLeadTile").count(), 12);
  assert.ok(page.url().endsWith("#12-lead"));
  await page.goBack();
  await page.waitForSelector(".miAtlas");
  assert.ok(page.url().endsWith("#mi"));
  assert.equal(errors.length, 0, errors.join("\n"));
  console.log(
    "MI territory selection, lead localisation, 3D controls, responsive layouts and STEMI transition passed",
  );
} finally {
  await browser.close();
}
