# Navigation, geometry and phone review · v0.16.0

- Heart sounds, ECG, 12-lead and MI are first-class in-app learning areas with fragment links. The 12-lead screen retains the current ECG on entry and offers every simulated rhythm plus the separate source recording. Lead focus stays within the page.
- All outflow leaflet surfaces and their surrounding anatomy now share the cutaway section plane, including the more anterior teaching sections for right-sided valve cases. This removes unsectioned pulmonary cusp pieces projecting into the standard cutaway. The underlying anatomy and valve deformation remain illustrative.
- The MI page dims surrounding myocardial tissue and highlights the approximate region in gold, with candidate coronary meshes in cyan. Source models may group branches under a parent vessel and coronary dominance varies, so the highlight is an association for teaching.
- Phone portrait uses a two-row navigation header, scrollable learning content and a separate fixed playback row. Controls remain reachable with compact browser viewports and safe areas. A prominent Listen button requests sound directly, including on the simulated ECG page.
- The Web Audio activation path requests the browser's media playback session when supported, handles suspended/interrupted contexts, exposes an explicit Retry action, and uses the learner's tap to create or resume audio. The quiz audio uses the same activation path. This addresses the WebKit ambient audio and interruption behaviours documented by [WebKit](https://bugs.webkit.org/show_bug.cgi?id=237322) and [MDN](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/state). The project owner subsequently confirmed audio output on a physical iPhone. The v0.17.0 [UI and UX review](ui-ux-review.md) documents the layout changes following that feedback.

Clinical, learner and physical-device validation remain open. The public application is an educational prototype.

![Phone portrait layout with visible audio control](mobile-layout.png)
