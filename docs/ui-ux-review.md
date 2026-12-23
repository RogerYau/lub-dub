# Cross-device UI and UX review · v0.17.0

23 December 2026 · Lub Dub is an educational prototype. This review follows the owner's feedback and three iPhone Safari screenshots. Audio output on the owner's iPhone worked in v0.16.0.

## Findings and changes

| Area | Finding | Change |
| --- | --- | --- |
| Navigation | MI could overlap the navigation and leave the lower page unreachable after opening a 12-lead view. | The shared header, scrolling workspace and playback each occupy a defined grid area. The MI atlas takes the available viewport, with no playback footer. Removed obsolete selectors that applied the 12-lead layout even when its panel was hidden. |
| Case selection | The current case and previous/next actions were separated from the page's main entry point. | The explorer opens with the case picker and its adjacent navigation, teaching and settings actions. The 12-lead page retains a source/rhythm selector and lead focus. |
| Model | Camera actions, prototype disclosure, anatomy controls and secondary tools competed for space over the heart. | View choices appear above the anatomy. Camera and overlays occupy a dedicated row below, with camera tools available in a disclosure on compact screens. The prototype disclosure is part of the brand, and physiology and auscultation actions sit with the teaching materials. |
| Waveform and playback | On an iPhone the traces could be below the first screen while transport and audio were in unrelated places. | The traces follow the model immediately. The independent playback area includes Listen/Mute, play/pause, stepping, shared time and speed. Heart rate remains visible and is adjustable through playback settings on compact screens. |
| Explanation | Multiple panels and floating tools distracted from the active learning moment. | A persistent active-moment card and teaching notes occupy the right column at wide sizes. The compact layouts place learning content in the scrollable workspace, with direct access through Explain and the teaching reader. |
| MI | The atlas was difficult to scroll, and controls overlaid the model. | Territory selector, region and likely artery, model, legend, camera actions and lead localisation flow in their own layout. The compact standard lead grid preserves the four-column lead order. |

## Responsive layout decisions

| Viewport tested | Layout |
| --- | --- |
| Desktop 1440 × 900 | Full-width case selector above a model/trace column and a dedicated teaching column. Persistent controls below. |
| Laptop 1280 × 720 | Same hierarchy, with independent teaching scroll and the traces visible below the model. |
| Tablet landscape 1024 × 768 | Two-column learning workspace. |
| Tablet portrait 820 × 1180 | Stacked model, traces and explanation, with teaching notes inline. |
| Phone portrait 430 × 714 and 375 × 667 | Two-row navigation, case picker, model, collapsible camera controls, trace, active explanation and teaching reader. Scroll for the full learning material. |
| Phone landscape 844 × 390 | Compact header and transport, with model and traces on the left and the case and explanation on the right. The workspace scrolls to reveal additional information. |

## Intermediate window correction · v0.17.1

The owner's narrow desktop screenshot exposed a missing default flex direction in the teaching component. Its header, landmark actions, topic tabs and explanation now stack vertically whenever the panel is shown. The compact waveform toolbar also switches its volume and loop controls at the same breakpoint as the rest of the explorer, preventing horizontal clipping at widths between the earlier mobile and tablet rules.

A new resize regression covers 14 window sizes, including 1156 × 1190 and both sides of the 1200 px width, 720 px height, 940 px portrait width, 760 px compact width, 700 px tablet portrait width and 540 px landscape height boundaries. It checks panel structure, button dimensions, text space, topic selection, toolbar overflow and compact volume disclosure in both heart sounds and ECG modes.

## Visual review

The images below are captures of the current build at the specified viewport sizes. Anatomy derived from BodyParts3D, © The Database Center for Life Science, CC BY 4.0. See [asset provenance](asset-provenance.md).

![Desktop heart sounds workspace with the case, model, waveform and teaching panel](ui-review-desktop.png)

![Phone heart sounds workspace and persistent playback](ui-review-phone.png)

![Phone MI territory summary and heart](ui-review-mi-phone.png)

## Verification

- Unit tests and the production/standalone builds cover the existing application logic.
- The full Chrome browser regression suite covers existing audio, teaching, practice, ECG, anatomy, recorded cases and assessment interactions.
- The dedicated layout browser test exercises all four learning areas, lead focus, recorded-to-MI transitions, visible navigation boundaries, the absence of horizontal overflow and complete MI scroll reachability at the seven listed sizes. The WebKit iPhone emulation also varies the browser viewport height to check the MI header and scrolling region.
- The updated layout needs confirmation on physical phones and tablets. The owner's iPhone audio confirmation applies to v0.16.0. Independent clinical and learner review are pending.
