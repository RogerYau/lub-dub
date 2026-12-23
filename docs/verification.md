# Phase 6 verification · local prototype 0.7.0

22 December 2026 · Educational prototype. Clinical and learner review are pending. The app is local and GitHub Pages remains off.

## About, responsive Guide and clinical content audit · 0.18.0

- Added a standalone About page with creator background, educational review status and original software/asset credits. Simplified the brand and grouped Guide content by task. The stethoscope now aligns site labels and adapts the chest and location list to available space.
- Added navigation, disclosure, modal geometry and listening-site tests across seven window sizes in Chrome and WebKit. The existing fourteen-size resize matrix remains in place.
- A separate AI-assisted content review covered all 34 lessons, 80 questions, six MI territories and schematic physiology. Seven wording and consistency issues were corrected. See [the clinical audit](clinical-review-v1.md). Independent human clinician and learner evaluation remains pending.

## Intermediate window correction · 0.17.1

- Reproduced stretched teaching buttons at 1156 × 1190 and a waveform-toolbar overflow at 940 × 1180 and 760 × 600. Corrected the teaching component's default flex direction and aligned compact controls with the shared shell breakpoints.
- Expanded the layout regression to 14 resized viewports in both learning modes, checking visible panel structure, contained controls and topic transitions rather than only the outer shell. See [the UI review](ui-ux-review.md).

## Cross-device UI and UX review · 0.17.0

- The shared learning shell now has defined header, workspace and transport areas. The explorer groups case selection, model, traces and explanation consistently, with a collapsible camera toolbar on compact screens. The MI atlas stays below the header and scrolls to its final educational note even after visiting the recorded or schematic 12-lead page.
- 81 Node tests, production and standalone builds, and the complete Chrome browser regression suite passed. The new layout test exercised all learning areas across seven viewport sizes. WebKit iPhone emulation also verified the MI layout at three different viewport heights.
- The project owner confirmed physical iPhone sound output in v0.16.0. Physical-device testing of the revised layout and independent clinical and learner review remain pending. See the [UI and UX review](ui-ux-review.md).

## Page navigation and phone polish · 0.16.0

- Dedicated MI and 12-lead learning pages support direct navigation and browser history. All nineteen simulated cases have simultaneous lead-specific schematic morphology, a shared multi-beat display and in-page lead focus. Recorded ECG calibration and source data remain independently preserved.
- The coronary atlas now uses stronger myocardial highlighting and cyan candidate coronary arteries, and the cutaway uses the same clipping plane for the valves and surrounding meshes. The more anterior cutaway for pulmonary and tricuspid cases exposes their own valve structures.
- 81 Node tests, production and standalone builds, and the complete Chrome browser suite passed. Keyboard, settings and audio interruption checks passed in Chrome, Firefox and WebKit. WebKit iPhone 13 emulation verified the explicit Listen action, MI navigation, history and 12-lead selection. Phone portrait, tablet, desktop and phone landscape layouts were checked with the scrollable workspace, calibrated recorded grid and playback controls.
- The audio activation/retry tests exercise the media session setting, interruption recovery and deliberate muting. Actual iPhone hardware sound output, clinical review and learner review remain pending. See [the responsive review](responsive-review.md).

## MI localisation and animation update · 0.15.0

- Added six conventional MI localisation regions with rotatable, highlighted BodyParts3D myocardial walls, standard and additional ECG lead schematics, likely coronary supply, explanations and direct links to the existing anterior and inferior STEMI ECG simulations. The atlas does not estimate individual infarct extent or diagnosis. See [MI territories and the motion review](mi-territories.md).
- Reviewed chamber deformation, vena caval and pulmonary venous attachments, great-artery motion, individual valves, conduction paths, flow routes, cardiac-cycle landmarks, blocked beats, split S2 and the recorded ECG reconstruction. New tests exercise region coordinates on the actual meshes, stable venous ends, delayed pulmonary closure and tricuspid opening, mitral opening snap, and continued filling during blocked beats.
- 78 Node tests, the production and standalone builds and the complete Chrome browser suite passed. The visual review examined all six MI territories, rotation, lead selection, phone portrait and landscape, and the S1/ejection/S2/filling and mitral pathology views. The previous clinical and physical-device review limitations apply to this milestone as well.

## Phase 11 update · 0.14.0

- Replaced the atlas with an independently extracted BodyParts3D 4.0 model under CC BY 4.0. The new GLB contains 45 meshes, 116,809 triangles and all eleven valve leaflets. Ventricular wall offsets and animations are illustrative. Added structural tests for attribution, named anatomy and geometric coordinates.
- The original software is licensed under PolyForm Noncommercial 1.0.0. See the [asset provenance](asset-provenance.md), [clinical review register](clinical-review.md) and [accessibility review](accessibility-review.md).
- All 71 Node tests, a fresh dependency installation, the production and standalone builds, and the complete Chrome browser suite passed. Desktop and mobile screenshots verified the new model, cutaway, valve labels and flow overlay. Independent clinician and learner evaluation and testing on physical mobile devices remain pending.

## Phase 10 update · 0.13.0

- Added 20 questions to the existing bank, for 80 questions (36 heart sounds and 44 ECG). New assessment media include site-specific teaching audio, actual simulated PR/RR measurements and simultaneous twelve-lead patterns with individual lead focus.
- Exam sessions support mixed and filtered decks, prioritisation of unseen questions, missed-only revision, editable answers, optional absolute deadlines, single submission, review and topic/skill feedback. Existing progress IDs and local storage are preserved. Unanswered questions are scored in the session but do not count as stored attempts.
- All 69 Node tests, the production build and full standalone Chrome browser suite passed. Tests covered both assessment variants, interval answer ranges, mixed deck selection, history single-commit, deadline expiry after closing the practice view, all 80 immediate-feedback questions, mobile layouts, hidden answers, review return and individual exam lead focus.
- Independent clinical and learner review, physical-device testing and release decisions remain pending.

## Phase 9 update · 0.12.0

- Anterior STEMI, inferior STEMI and acute pericarditis retain the selected case and playback position when opening their 12-lead schematic. All standard leads share a cycle and the limb lead identities are numerically tested. The separate recorded example is still available.
- Added virtual auscultation, qualitative manoeuvre effects, Wiggers diagram and normal/case sound comparison. Timing, pressure relationships and volume plateaus were tested at multiple rates. Audio switching uses one source, follows the shared clock, and restores the primary case on close.
- All 63 Node tests, the production build and standalone Chrome suite passed. Browser checks cover individual lead focus, recorded ECG navigation, portrait and landscape layouts, the stethoscope's listening mix and timing, phase landmark selection, and exclusive normal/case playback. Clinical review, physical-device testing and listening validation remain pending.

## Phase 8C update · 0.11.0

- Added five heart sound cases and five ECG morphology cases, bringing the totals to 34 study examples and 60 practice questions. Splitting uses individual A2 and P2 markers, MVP includes a generated click and late murmur, and PDA follows a schematic continuous shunt. The friction rub uses generated audio.
- Representative ECG leads switch without moving the playhead. The new morphology lessons use schematic waveforms and a shared electrical and mechanical clock.
- All 57 Node tests, the production build, standalone export and the full offline Chrome browser suite passed. Browser checks included all practice questions, split sound landmarks, continuous flow, lead switching, the potassium examples, mobile teaching and nine viewport sizes.
- Independent clinical review, physical-device testing and listening validation remain pending.

## Phase 8B update · 0.10.0

- Added four heart sound examples and four ECG examples, including right valve detail models and generated S3/S4 impulses. VF has no organised ventricular events or effective output. BBB cases use illustrative V1 and V6.
- 51 automated tests passed. Browser checks cover old and new cases, right-sided valve comparison, extra-sound landmarks, VF silence, lead labels, search, mobile teaching and quiz progress. Clinical review, auscultation quality checks and physical-device tests remain pending.

## Phase 8A update · 0.9.0

- Added mitral stenosis and four rhythm cases. The new teaching notes and ten questions reference the clinical patterns and use separate simulated variants.
- 46 Node tests passed covering sound envelopes, opening snap, rhythm timing, conducted and blocked beats, teaching shortcuts and practice data.
- Browser checks cover the full offline explorer, new case choices, keyboard and mobile teaching, practice, and nine viewport sizes. Independent clinical review, physical-device testing and listening validation remain pending.

## Phase 7 update · local prototype 0.8.0

- Teaching notes now cover all 11 explorer examples. Desktop uses a wider teaching panel, compact preview and stable tabs. Smaller screens use a modal reader with the same lesson content. The live explanation follows the playhead.
- Added shortcut timing and teaching-content tests and the teaching browser suite. The suite checks stable text during playback, phase jumps, topic selection, comparison, expansion, recorded annotations, keyboard focus, portrait and landscape reading, and practice spoiler avoidance.
- The previous Phase 6 engine and clock measurements below reflect the earlier prototype. Independent clinical review and physical-device tests remain pending. See [the roadmap](roadmap.md) for future content and release work.

## Engineering checks

| Check | Result |
| --- | --- |
| Clean setup | Node 22.18, npm ci, production build and standalone export passed in an isolated copy. The standalone file matched the working build byte for byte. |
| Timing and progress | All 30 Node tests passed. They cover event ordering, rates, dropped beats, sample mapping, audio buffers, scoring and local history. |
| Standalone Chrome | Playback, seeking, valve comparison, all leads, practice, retry, reset and blocked storage passed. Nine viewport sizes per explorer mode included phone portrait, phone landscape, tablet and desktop layouts. |
| Local production site | The relative CSS, JavaScript and model paths loaded at /lub-dub/. Chrome 159, Playwright Firefox 162 and WebKit 27.2 ran keyboard lesson flows, dialog return, audio suspension and resumption, lead focus and settings. |
| Degraded graphics | All three engines ran touch emulation with WebGL disabled at 390 × 844 and 844 × 390. A separate Chrome check forced a live graphics context loss. The 2D view retained timing, labels, blood flow and the explanation. |
| Accessibility | Keyboard checks covered selecting cases, speed, rate, the blocked impulse, switching leads and dismissing dialogs. axe-core 4.14.1 WCAG A and AA checks through 2.1 reported no violations on the eight sampled views after label fixes. These were the default screen, settings, case library, blocked impulse, explanation, 12-lead matrix, practice home and an ECG question. This sample does not establish conformance. |
| Synchronisation | At 72 bpm in headless Chrome the median cursor offset was about 16 ms. Change in median offset was below 1 ms over 60 seconds each at 0.25×, 0.5× and 1×. Short Mobitz I, sinus and AF strip runs also stayed below 1 ms of drift. This measures the scheduled source clock. Physical audio and display latency remain unmeasured. |

Run `npm test`, `npm run offline`, `npm run test:browser`, `npm run test:clock` and `npm run test:clock -- --strips`. To repeat the multi-engine checks, install Playwright's Firefox and WebKit with `npx playwright-core install firefox webkit` and use the [local rehearsal](deployment.md). Set `LUB_DUB_URL=http://127.0.0.1:4188/lub-dub/` when running `npm run test:engines`. These checks use fresh browser contexts. No score history is transmitted.

## Review register

| Cases | Available evidence | Outstanding review |
| --- | --- | --- |
| normal, as, mr, ar | [Timing, listening clues](heart-sounds.md) and [sample origins](audio.md) | Verify S1/S2 picks, murmur timing and tone, valve motion, flow, listening sites and explanations. |
| sinus, mobitz, af, flutter, svt, complete | [Mechanisms and sources](ecg-rhythms.md) | Verify strip shapes, relative timing, fixed rates, escape activity and teaching overlays. |
| ludb-56 | [Source, calibration and sample checks](12-lead.md) | Verify lead navigation with a learner and illustrative motion against lead II with a clinician. |
| All 14 practice questions | [Options and reasoning](../src/questions.ts) and independent assessment variants | Review prompts, alternatives and ambiguity. Observe learners attempting the questions without hints. |

The [README](../README.md) records the atlas revision, transformations and model terms. [Third-party notices](../THIRD_PARTY_NOTICES.txt) cover the model, dependencies, font, EPHNOGRAM and LUDB. The same text is available through Guide in the site and standalone builds. The original code licence remains undecided. No new external teaching assets were added in this phase.

## Outstanding checks before a public release

- Test on physical iPhone Safari, Android Chrome, desktop Safari and a tablet. Rotate during playback and inspect controls with touch, keyboard and screen readers. Record device, software version, frame rate, speaker and headphone quality, interruptions, background recovery and any missed taps. WebKit automation is separate from testing Safari.
- Observe learners finding S1 and S2, comparing two murmurs, identifying the blocked P wave and focusing a lead. Record unaided completion, hesitations and incorrect interpretations. Recheck after changes.
- Obtain independent clinical review for each row above. Record reviewer, date, case version, requested corrections and outcome.
- The production JavaScript bundle is about 1.13 MB before compression. Vite reports a size warning. Profile load and rendering on lower-powered devices before deciding how to split the web build while keeping standalone export functional.
- If publication is approved later, follow [deployment instructions](deployment.md) and test the live URL. No public deployment was performed.

## Demonstration route

Start with the normal pair of heart sounds. Select aortic stenosis, enable flow, pause at ejection and loop S1–S2 at 0.5×. Open the playback settings, switch to ECG and select Mobitz I. Compare the blocked impulse with the next QRS. Expand V1 in the recorded ECG and move to V6. Finish with an ECG practice question, inspect the explanation, return to practice and retry a missed example.
