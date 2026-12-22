import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { strict as assert } from "node:assert";
import { storageKey } from "../src/questions.ts";

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--mute-audio"],
});
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const history = () =>
    page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key) ?? "{}"),
      storageKey,
    );
  const practice = page.locator(".practice");
  const button = (name) =>
    practice.getByRole("button", { name, exact: typeof name === "string" });
  await page.goto(pathToFileURL("dist/Lub-Dub.html").href);
  await page.waitForSelector("#detail canvas");
  await page.getByRole("button", { name: "Practice", exact: true }).click();
  await button(/^Exam & targeted revision/).click();
  await practice.getByLabel("Questions", { exact: true }).selectOption("5");
  await button("Start exam (5)").click();
  await practice.getByRole("radio").first().check();
  await button("Next").click();
  await button("Previous").click();
  assert.ok(await practice.getByRole("radio").first().isChecked());
  await practice.getByRole("radio").last().check();
  assert.equal(await practice.locator(".feedback").count(), 0);
  assert.deepEqual(await history(), {});
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
    { width: 1366, height: 768 },
  ]) {
    await page.setViewportSize(viewport);
    assert.ok(
      await practice.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
  }
  await button("Submit exam").click();
  await button("Continue exam").click();
  await button("Submit exam").click();
  await button("Confirm submission").click();
  await practice.getByRole("heading", { name: "Exam results" }).waitFor();
  await page.waitForFunction(
    (key) =>
      Object.keys(JSON.parse(localStorage.getItem(key) ?? "{}")).length === 1,
    storageKey,
  );
  const saved = await history();
  assert.equal(Object.values(saved)[0].attempts, 1);
  assert.match(await practice.innerText(), /Performance by topic and skill/);
  await button("Review question 1").click();
  assert.equal(await practice.locator(".feedback").count(), 1);
  const review = await practice.locator(".feedback").innerText();
  await button("Inspect in lesson").click();
  assert.ok(
    await page
      .getByRole("button", { name: "Return to quiz", exact: true })
      .isVisible(),
  );
  await page
    .getByRole("button", { name: "Return to quiz", exact: true })
    .click();
  assert.equal(await practice.locator(".feedback").innerText(), review);
  await button("Results").click();
  assert.deepEqual(await history(), saved);
  await button(/^Retry missed/).click();
  assert.equal(await practice.locator(".feedback").count(), 0);
  await button("All topics").last().click();
  await button("Discard exam").click();
  await button(/^Exam & targeted revision/).click();
  await practice.getByLabel("Question pool").selectOption("missed");
  const missedCount = Object.values(saved).filter(
    (entry) => entry.missed,
  ).length;
  assert.match(
    await practice.locator(".examMeta").innerText(),
    new RegExp(`^${missedCount} available`),
  );
  assert.equal(
    await button(`Start exam (${missedCount})`).isDisabled(),
    !missedCount,
  );
  await practice.getByLabel("Question pool").selectOption("all");
  await practice.getByLabel("Time limit").selectOption("60000");
  await practice.getByLabel("Questions", { exact: true }).selectOption("5");
  await button("Start exam (5)").click();
  await practice.getByRole("timer").waitFor();
  await page.clock.install();
  await button("Close practice").click();
  await page.clock.fastForward(61000);
  await page
    .getByRole("button", { name: "Return to quiz", exact: true })
    .click();
  await practice.getByRole("heading", { name: "Exam results" }).waitFor();
  assert.match(await practice.innerText(), /Time is up/);
  assert.deepEqual(await history(), saved);
  await button("New session").click();
  await practice.getByLabel("Topic", { exact: true }).selectOption("ecg");
  await practice
    .getByLabel("Focus", { exact: true })
    .selectOption("Multi-lead patterns");
  await practice.getByLabel("Questions", { exact: true }).selectOption("");
  await practice.getByLabel("Time limit").selectOption("");
  await button(/^Start exam/).click();
  const nav = practice
    .getByRole("navigation", { name: "Exam questions" })
    .getByRole("button");
  for (let index = 0; index < (await nav.count()); index++) {
    await nav.nth(index).click();
    if (await practice.locator(".qLeadGrid").count()) break;
  }
  assert.equal(await practice.locator(".qLeadTile").count(), 12);
  await button("Focus simulated lead V3").click();
  assert.ok(
    await practice
      .getByRole("img", { name: "Focused simulated lead V3" })
      .isVisible(),
  );
  assert.equal(await practice.locator(".feedback").count(), 0);
  await button("All leads").click();
  assert.equal(await practice.locator(".qLeadTile").count(), 12);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(
    await practice.evaluate((el) => el.scrollWidth > el.clientWidth + 1),
    false,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Exam navigation, editing, batch history, review, retry, timing and responsive layout passed.",
  );
} finally {
  await browser.close();
}
