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

async function checkShell(page, mi = false, label) {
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
  assert.deepEqual(
    geometry,
    {
      navContained: true,
      contentStartsAfterHeader: true,
      contentEndsBeforeFooter: true,
      contentFillsSpace: true,
      contentHasRoom: true,
      horizontalOverflow: false,
    },
    label,
  );
}

// Exercise the exact intermediate window sizes that a device-only matrix misses.
// Check the panel's internal layout as well as the outer viewport boundaries.
async function checkTeachingBreakpoints(page, engine) {
  await page.goto(url);
  await page.waitForSelector("#model canvas,.diagram");
  const viewports = [
    [1156, 1190], // narrow desktop window from the owner's screenshot
    [1199, 900],
    [1200, 900],
    [1280, 719],
    [1280, 720],
    [941, 1180],
    [940, 1180],
    [761, 600],
    [760, 600],
    [844, 541],
    [844, 540],
    [700, 1000],
    [701, 1000],
    [1440, 900],
  ];
  for (const mode of ["Heart sounds", "ECG"]) {
    await page.getByRole("button", { name: mode, exact: true }).click();
    for (const [width, height] of viewports) {
      await page.setViewportSize({ width, height });
      const label = `${engine} ${mode} ${width}×${height}`;
      await checkShell(page, false, label);
      if (width === 940 || width === 760) {
        const toggle = page.getByRole("button", {
          name: "Adjust volume",
          exact: true,
        });
        const volume = page.getByRole("slider", {
          name: "Volume",
          exact: true,
        });
        await toggle.click();
        assert.ok(
          await volume.isVisible(),
          `${label}: compact volume control opens`,
        );
        await checkShell(page, false, label);
        await toggle.click();
        assert.equal(
          await volume.isVisible(),
          false,
          `${label}: volume control closes`,
        );
      }
      const panel = page.locator(".explorerPage aside > .teachingPanel");
      const inline =
        height > 540 && (width > 760 || (width >= 701 && height >= width));
      assert.equal(
        await panel.isVisible(),
        inline,
        `${label}: inline teaching availability`,
      );
      if (!inline) continue;
      const geometry = await panel.evaluate((el) => {
        const sections = [...el.children].map((child) =>
          child.getBoundingClientRect(),
        );
        const bounds = el.getBoundingClientRect();
        return {
          stacked: sections.every(
            (rect, i) => i === 0 || rect.top >= sections[i - 1].bottom - 1,
          ),
          contained: sections.every(
            (rect) =>
              rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1,
          ),
          readableControls: [
            ...el.querySelectorAll(
              ".teachingActions button, .teachingTabs button",
            ),
          ].every((button) => {
            const rect = button.getBoundingClientRect();
            return (
              rect.height >= 20 &&
              rect.height <= 64 &&
              button.scrollWidth <= button.clientWidth + 1
            );
          }),
          bodyHasRoom: sections.at(-1).height >= 25,
          horizontalOverflow: el.scrollWidth > el.clientWidth + 1,
        };
      });
      assert.deepEqual(
        geometry,
        {
          stacked: true,
          contained: true,
          readableControls: true,
          bodyHasRoom: true,
          horizontalOverflow: false,
        },
        label,
      );
      await panel
        .getByRole("button", { name: "Recognition", exact: true })
        .click();
      await panel
        .getByRole("button", { name: "Overview", exact: true })
        .click();
    }
  }
  console.log(
    `${engine} teaching controls and text remain usable across ${viewports.length} resized viewports`,
  );
}

async function checkInfoPages(page, engine) {
  await page.goto(url);
  const about = page.getByRole("button", { name: "About", exact: true });
  const guide = page.getByRole("button", { name: "Guide", exact: true });
  for (const [width, height] of [
    [1440, 900],
    [1156, 1190],
    [761, 600],
    [820, 1180],
    [390, 844],
    [320, 568],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height });
    await about.click();
    assert.ok(page.url().endsWith("#about"));
    const article = page.locator(".aboutContent");
    assert.ok(await article.isVisible());
    assert.match(await article.innerText(), /Roger Yau/);
    const licence = article.getByText("Credits and third-party licences", {
      exact: true,
    });
    await licence.click();
    assert.ok(
      await article.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
    await licence.click();
    await guide.click();
    const modal = page.getByRole("dialog", { name: "Explorer guide" });
    assert.ok(await modal.isVisible());
    assert.ok(
      await modal.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth + 1 &&
          el.getBoundingClientRect().bottom <= innerHeight + 1,
      ),
    );
    await modal.evaluate((el) => (el.scrollTop = el.scrollHeight));
    await modal.getByRole("button", { name: "Close guide" }).click();
    await page.getByRole("link", { name: "Lub Dub — Heart sounds" }).click();
    await page.waitForURL(/#sounds$/);
    await page.locator(".casePicker").waitFor();
    const launch = page.getByRole("button", { name: "Virtual stethoscope" });
    await launch.click();
    const stethoscope = page.getByRole("dialog", {
      name: "Virtual stethoscope",
    });
    assert.ok(
      await stethoscope.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth + 1 &&
          el.getBoundingClientRect().bottom <= innerHeight + 1,
      ),
    );
    await stethoscope
      .getByRole("button", { name: "Aortic listening site" })
      .click();
    await stethoscope
      .getByRole("button", { name: "Mitral / apex listening site" })
      .click();
    await stethoscope
      .getByRole("button", { name: "Close stethoscope" })
      .click();
  }
  await page.goto(url.split("#")[0] + "#about");
  await page.locator(".aboutContent").waitFor();
  await page.getByRole("button", { name: "ECG", exact: true }).click();
  await page.goBack();
  await page.locator(".aboutContent").waitFor();
  console.log(
    `${engine}: About navigation, Guide and stethoscope passed seven window sizes`,
  );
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
  const resizePage = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  try {
    await checkTeachingBreakpoints(resizePage, "Chromium");
    await checkInfoPages(resizePage, "Chromium");
  } finally {
    await resizePage.close();
  }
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
    const resizePage = await safari.newPage({
      viewport: { width: 1440, height: 900 },
      reducedMotion: "reduce",
    });
    try {
      await checkTeachingBreakpoints(resizePage, "WebKit");
      await checkInfoPages(resizePage, "WebKit");
    } finally {
      await resizePage.close();
    }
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
