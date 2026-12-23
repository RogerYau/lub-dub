import { chromium, webkit, devices } from "playwright-core";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";

const url = process.env.LUB_DUB_URL || pathToFileURL("dist/Lub-Dub.html").href;
const sizes = [
  ["desktop", 1440, 900],
  ["laptop", 1280, 720],
  ["tablet landscape", 1024, 768],
  ["tablet portrait", 820, 1180],
  ["iPhone browser", 430, 714],
  ["small phone", 375, 667],
  ["phone landscape", 844, 390],
];

async function checkShell(page, mi = false) {
  const geometry = await page.evaluate((isMI) => {
    const header = document
      .querySelector(".app > header")
      .getBoundingClientRect();
    const nav = document.querySelector(".modes").getBoundingClientRect();
    const active = document.querySelector(isMI ? ".miAtlas" : ".workspaceBody");
    const content = active.getBoundingClientRect();
    const footer = document
      .querySelector(".app > footer")
      .getBoundingClientRect();
    return {
      navContained:
        nav.top >= header.top - 1 && nav.bottom <= header.bottom + 1,
      contentStartsAfterHeader: content.top >= header.bottom - 1,
      contentEndsBeforeFooter: isMI
        ? content.bottom <= innerHeight + 1
        : content.bottom <= footer.top + 1,
      contentFillsSpace: isMI
        ? content.bottom >= innerHeight - 1
        : content.bottom >= footer.top - 1,
      contentHasRoom: content.height > 80,
      horizontalOverflow:
        active.scrollWidth > active.clientWidth + 1 ||
        document.documentElement.scrollWidth > innerWidth + 1,
    };
  }, mi);
  assert.deepEqual(geometry, {
    navContained: true,
    contentStartsAfterHeader: true,
    contentEndsBeforeFooter: true,
    contentFillsSpace: true,
    contentHasRoom: true,
    horizontalOverflow: false,
  });
}

async function checkPages(page, label) {
  await page.goto(url);
  await page.waitForSelector("#model canvas,.diagram");
  const button = (name) => page.getByRole("button", { name, exact: true });
  await checkShell(page);
  await page.locator(".moment").scrollIntoViewIfNeeded();
  assert.ok(await page.locator(".moment").isVisible());
  await button("ECG").click();
  await checkShell(page);
  await button("12-lead").click();
  await checkShell(page);
  assert.equal(await page.locator(".simLeadTile").count(), 12);
  await button("Focus V1").click();
  await button("All leads").click();
  await button("MI territories").click();
  await page.waitForSelector(".miAtlas");
  // The hidden comparePanel used to make the nav overlap the MI page.
  await checkShell(page, true);
  const select = page.getByLabel("Select infarct territory");
  if (await select.isVisible()) await select.selectOption("posterior");
  else await button("Posterior").click();
  const last = page.locator(".miDisclaimer");
  await last.scrollIntoViewIfNeeded();
  assert.ok(await last.isVisible());
  const visible = await last.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const area = document.querySelector(".miAtlas").getBoundingClientRect();
    return rect.top >= area.top - 1 && rect.bottom <= area.bottom + 1;
  });
  assert.ok(visible, "MI disclaimer can be fully scrolled into view");
  await button("12-lead").click();
  await page.getByLabel("12-lead rhythm or source").selectOption("record");
  await checkShell(page);
  await button("MI territories").click();
  await checkShell(page, true);
  await button("Heart sounds").click();
  await checkShell(page);
  console.log(
    label,
    "all four learning areas, recorded-to-MI navigation and scroll reachability passed",
  );
}

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const [label, width, height] of sizes) {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    try {
      await checkPages(page, label);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

if (process.argv.includes("--webkit")) {
  const safari = await webkit.launch();
  try {
    const context = await safari.newContext({
      ...devices["iPhone 13"],
      viewport: { width: 430, height: 714 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await checkPages(page, "WebKit iPhone emulation");
    await buttonResize(page);
    await context.close();
  } finally {
    await safari.close();
  }
}

async function buttonResize(page) {
  await page.getByRole("button", { name: "12-lead", exact: true }).click();
  await page
    .getByRole("button", { name: "MI territories", exact: true })
    .click();
  for (const height of [640, 852, 714]) {
    await page.setViewportSize({ width: 430, height });
    await checkShell(page, true);
  }
  console.log(
    "WebKit viewport height changes retain MI header and scroll region",
  );
}
