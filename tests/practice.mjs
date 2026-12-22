import { chromium } from "playwright-core";
import { pathToFileURL } from "node:url";
import { strict as assert } from "node:assert";
import { storageKey, questions, ids, stats } from "../src/questions.ts";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader", "--mute-audio"],
});
try {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  p.setDefaultTimeout(4500);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (/^http/.test(r.url())) errors.push(r.url());
  });
  const btn = (name) =>
    p.getByRole("button", { name, exact: typeof name === "string" });
  const click = (name) => btn(name).click();
  const choose = async (name) => {
    await p.locator(".casePicker").click();
    await p.locator(".caseRow").getByText(name, { exact: true }).click();
  };
  const q = p.locator(".practice");
  const history = () =>
    p.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "{}"), storageKey);
  await p.addInitScript(() => {
    let active = new Set();
    window.count = () => active.size;
    const { start, stop } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...a) {
      active.add(this);
      return start.apply(this, a);
    };
    AudioBufferSourceNode.prototype.stop = function (...a) {
      active.delete(this);
      return stop.apply(this, a);
    };
  });
  await p.goto(pathToFileURL("dist/Lub-Dub.html").href);
  await p.waitForSelector("#detail canvas");
  await p.getByLabel("Playback speed").selectOption("0.35");
  await click("Loop S1–S2");
  assert.equal(await p.getByLabel("Playback speed").inputValue(), "0.35");
  await choose("Aortic regurgitation");
  await click("Pause in early diastole");
  assert.equal(await p.getByLabel("Loop range").inputValue(), "cycle");
  await p.locator("button.moment").click();
  assert.match(await p.locator(".explanation").innerText(), /incomplete seal/);
  await p.keyboard.press("Escape");
  await click("ECG");
  for (const rhythm of [
    "Atrial flutter",
    "Regular narrow SVT",
    "Complete heart block",
  ]) {
    await choose(rhythm);
    assert.ok(await p.locator(".rate input").isDisabled());
    await p.locator("button.moment").click();
    assert.ok((await p.locator(".stripDetails").innerText()).includes(rhythm));
    await p.keyboard.press("Escape");
  }
  await click("12-lead");
  await click("Practice");
  for (const topic of ["sounds", "ecg"]) {
    const sound = topic === "sounds";
    const count = ids(topic).length;
    await click(sound ? /^Heart sounds.*questions/ : /^ECGs.*questions/);
    for (let i = 0; i < count; i++) {
      await p.setViewportSize(
        [
          { width: 390, height: 844 },
          { width: 568, height: 320 },
          { width: 320, height: 568 },
          { width: 1366, height: 768 },
        ][i % 4],
      );
      assert.ok(await btn("Check answer").isDisabled());
      assert.equal(await q.locator("input:checked,.feedback").count(), 0);
      assert.equal(await q.getByRole("radio").count(), 4);
      const mediaCount = await q.locator("svg[role=img]").count();
      if (sound) assert.equal(mediaCount, 0);
      assert.equal(
        await q.evaluate((el) => el.scrollWidth > el.clientWidth + 1),
        false,
      );
      const tree = await p.locator("body").ariaSnapshot();
      assert.doesNotMatch(
        tree,
        /Open full explanation|Inspect in lesson|Correct|Incorrect|\.wav|\.mp3|Case library|3D model/,
      );
      if (sound) {
        assert.equal(
          await q.getByLabel("Practice speed").inputValue(),
          i ? "0.5" : "0.35",
        );
        await click("Play sound");
        assert.equal(await p.evaluate(() => window.count()), 1);
        if (!i) {
          await q.getByLabel("Practice speed").selectOption("0.5");
          assert.equal(await p.evaluate(() => window.count()), 0);
          await click("Play sound");
        }
      }
      const before = await history();
      await q.getByRole("radio").first().check();
      await click("Check answer");
      assert.equal(await p.evaluate(() => window.count()), 0);
      const after = await history();
      const key = Object.keys(after).find((k) => !before[k]);
      assert.equal(questions[key].topic, topic);
      const entry = questions[key];
      assert.equal(
        mediaCount,
        sound || entry.presentation === "clinical"
          ? 0
          : entry.leads?.length || 1,
      );
      assert.equal(
        await q.locator(".feedback h2").innerText(),
        questions[key].options[0],
      );
      const feedback = await q.locator(".feedback").innerText();
      await click("Inspect in lesson");
      assert.ok(await btn("Return to quiz").isVisible());
      await click("Return to quiz");
      assert.equal(await q.locator(".feedback").innerText(), feedback);
      assert.deepEqual(await history(), after);
      await click(i === count - 1 ? "See results" : "Next question");
    }
    assert.equal(stats(await history(), topic).attempts, count);
    assert.equal(await q.locator("h1").innerText(), "Round complete");
    await click("All topics");
  }
  // Force a wrong answer on a fresh question even if earlier guesses were all correct.
  await click("Reset progress");
  await click("Clear progress");
  await click(/^Heart sounds.*questions/);
  // At most one of the identification examples is normal. New prompts have distinct options.
  for (let n = 0; n < 2; n++) {
    const normal = q.locator("label").filter({ hasText: "Normal S1 and S2" });
    if (await normal.count()) await normal.click();
    else {
      const prompt = await q.locator("h1").innerText();
      const question = Object.values(questions).find(
        (item) => item.prompt === prompt,
      );
      assert.ok(question);
      await q.locator("label").filter({ hasText: question.options[1] }).click();
    }
    await click("Check answer");
    if (await q.locator(".feedback.incorrect").count()) break;
    await click("Next question");
  }
  const initial = await history();
  const id = stats(initial, "sounds").missed[0];
  assert.ok(id);
  await p.reload();
  await click("Practice");
  await click("Retry missed (1)");
  await q
    .locator("label")
    .filter({ hasText: questions[id].options[0] })
    .click();
  await click("Check answer");
  const now = await history();
  assert.ok(!now[id].missed && now[id].variant !== initial[id].variant);
  await click("See results");
  await click("All topics");
  await click("Reset progress");
  await click("Cancel");
  assert.deepEqual(await history(), now);
  await click("Reset progress");
  await click("Clear progress");
  assert.deepEqual(await history(), {});
  await p.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw Error("blocked");
      },
    }),
  );
  await p.reload();
  await click("Practice");
  await click(/^ECGs.*questions/);
  await q.getByRole("radio").first().check();
  await click("Check answer");
  assert.match(await q.innerText(), /Session only/);
  assert.deepEqual(errors, []);
  console.log(
    "Both practice rounds, hidden answers, audio, lesson return, retry, reset and storage fallback passed",
  );
} finally {
  await browser.close();
}
