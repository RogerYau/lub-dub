# Accessibility and performance review

Phase 11 engineering review, 22 December 2026. Headless Playwright tests on an Apple Silicon Mac (Mac15,7, macOS 27.2.1, 18 GiB RAM). All tests below used the generated standalone HTML. Phone sizes and touch input were emulated. Physical mobile devices, assistive technology users, and independent accessibility specialists still need to review the demonstration.

## Interaction and responsive layout

| Check | Result |
| --- | --- |
| Chromium 159.0.8154.113 | Passed keyboard navigation, settings, audio clock interruption, lead focus, dialog return, touch rotation, visibility pause and WebGL-disabled fallback. |
| Firefox 162.0.1 | Passed the same cross-engine checks. |
| Playwright WebKit 27.2 | Passed the same cross-engine checks. This is the Playwright WebKit build and does not establish Safari/iOS device compatibility. |
| Chrome simulator and recorded ECG browser layout test | Passed 1440×900, 1024×768, 820×1180, 390×844, 375×667, 320×568, 568×320, 667×375 and 844×390 for heart sounds, ECG rhythm and recorded ECG modes, including lead-focus layouts, without detected viewport overflow or the tested overlap conditions. |
| Educational prototype disclosure | Guide link opened correctly in desktop test and emulated 320×568, 390×844, 568×320 and 844×390 viewports. |

Chrome, Firefox and WebKit were able to render the 3D model on this host. The touch tests explicitly disabled WebGL to exercise the 2D fallback. They do not measure performance on phone GPUs.

## Automated accessibility checks

Axe-core 4.14.1 checks used the WCAG 2 A/AA, WCAG 2.1 A/AA, WCAG 2.2 AA and best-practice tags. At 1366×850 with reduced motion, there were zero detected violations in these eight states after fixes: default heart sounds, case library, Guide, virtual stethoscope, physiology dialog, Practice entry, ECG strip, and 12-lead recorded ECG entry.

At phone sizes, the following results were observed after the final UI changes:

| Viewport | Default heart sounds | Stethoscope dialog |
| --- | --- | --- |
| 320×568 | One target-size finding, first cardiac-phase button | Zero detected |
| 390×844 | One target-size finding, first cardiac-phase button | Zero detected |
| 568×320 | Zero detected | Zero detected |
| 844×390 | Zero detected | Zero detected |

The review corrected a mismatch between the five numbered chest targets and their accessible names, spaced the chest landmarks and maintained 24-pixel targets, staggered crowded ECG focus labels, clamped the end labels within the focus trace, enlarged compact playback step buttons, and added a keyboard-accessible prototype disclosure linking to the Guide. The first cardiac-phase shortcut remains a target-size finding on the portrait phone layouts. The larger scrubber and previous/next phase buttons remain available. Improve the phase target in a subsequent layout pass and verify that the playback and trace controls still fit.

These are sampled automated results and keyboard/pointer checks. Full WCAG conformance, screen-reader comprehension of anatomy and traces, browser zoom/reflow, contrast of all graphical states, exam accessibility, and physical-device touch fluency require additional assessment. The model and diagrams are educational visualizations. Their text alternatives and explanatory controls should also be reviewed with learners who use assistive technology.

## Standalone playback profile

The profile used headless Chrome, reduced-motion initialization followed by an explicit Play action, and a five-second `requestAnimationFrame` sampling window. Ready time is local navigation to a detectable detail canvas or diagram. Long tasks are main-thread tasks observed during the same window. Heap is Chromium's approximate used JS heap at the end of sampling, excluding GPU allocations. Browsers and other verification processes were active on this workstation, so these measurements are indicative, not a controlled benchmark.

| Viewport | Rendering | Ready | Observed fps | P95 frame interval | Long tasks | Heap |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1366×850 | 3D | 444 ms | 59.8 | 16.8 ms | 0 | 33 MiB |
| 390×844 | 3D | 323 ms | 59.8 | 16.8 ms | 0 | 30 MiB |
| 844×390 | 2D (WebGL disabled) | 200 ms | 59.8 | 16.7 ms | 0 | 36 MiB |

These measurements use the host's Chrome rendering implementation at emulated viewport sizes, during an earlier Phase 11 candidate. They do not establish device battery consumption, audible sound quality, background behaviour on mobile, or final hosted download speed. The final candidate standalone was approximately 5.36 MB; the static build's main minified JS chunk was approximately 1.31 MB, triggering Vite's chunk-size warning.

## Reproduction

Run from the repository root with Node 22+, installed Chrome, and Playwright's optional browser binaries.

```sh
npm ci
npm run offline
npx playwright-core install firefox webkit
npm run test:engines
node tests/browser.mjs
```

To repeat the axe sampling, install its audit-only dependency outside the project. This command does not change the application's dependencies or redistribute axe.

```sh
npm install --prefix /tmp/lub-a11y axe-core@4.14.1
node --input-type=module <<'JS'
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--mute-audio'] });
const url = pathToFileURL(process.cwd() + '/dist/Lub-Dub.html').href;
for (const [width, height] of [[1366,850],[320,568],[390,844],[568,320],[844,390]]) {
  const page = await browser.newPage({ viewport: {width,height}, reducedMotion:'reduce' });
  await page.goto(url);
  await page.waitForSelector('#detail canvas,.diagram');
  await page.addScriptTag({path:'/tmp/lub-a11y/node_modules/axe-core/axe.min.js'});
  const scan = async name => {
    const violations = await page.evaluate(async () => (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}})).violations.map(v => [v.id,v.nodes.map(n => n.target)]));
    console.log(width,height,name,JSON.stringify(violations));
  };
  await scan('Sounds');
  const dialogs = width === 1366 ? ['Cases','Guide','Virtual stethoscope','Explore interactive physiology','Practice'] : ['Virtual stethoscope'];
  for (const name of dialogs) {
    await page.getByRole('button',{name,exact:true}).click();
    await scan(name);
    await page.keyboard.press('Escape');
  }
  if (width === 1366) {
    for (const name of ['ECG','12-lead']) {
      await page.getByRole('button',{name,exact:true}).click();
      await scan(name);
    }
  }
  await page.close();
}
await browser.close();
JS
```

To reproduce the playback sampling, use the same Playwright configuration, disable WebGL for the third test, and observe frame intervals and long tasks after Play.

```sh
node --input-type=module <<'JS'
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
const b = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader','--mute-audio']});
for (const [width,height,disable] of [[1366,850,false],[390,844,false],[844,390,true]]) {
  const p = await b.newPage({viewport:{width,height},reducedMotion:'reduce'});
  if (disable) await p.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(kind,...args) {
      return kind.startsWith('webgl') ? null : original.call(this,kind,...args);
    };
  });
  const start = performance.now();
  await p.goto(pathToFileURL(process.cwd()+'/dist/Lub-Dub.html').href);
  await p.waitForSelector('#detail canvas,.diagram');
  const readyMs = Math.round(performance.now()-start);
  await p.getByRole('button',{name:'Play',exact:true}).click();
  const metrics = await p.evaluate(async () => {
    const times=[], tasks=[];
    const observer = new PerformanceObserver(list => tasks.push(...list.getEntries().map(e => e.duration)));
    observer.observe({type:'longtask',buffered:false});
    let previous=performance.now();
    const begin=previous;
    await new Promise(resolve => {
      function tick(t) {
        times.push(t-previous); previous=t;
        if(t-begin<5000) requestAnimationFrame(tick); else resolve();
      }
      requestAnimationFrame(tick);
    });
    observer.disconnect(); times.shift(); times.sort((a,b)=>a-b);
    return {fps:times.length*1000/(previous-begin),p95ms:times[Math.floor(times.length*.95)],longTasks:tasks.length,heapMiB:performance.memory.usedJSHeapSize/1048576};
  });
  console.log({width,height,readyMs,...metrics});
  await p.close();
}
await b.close();
JS
```
