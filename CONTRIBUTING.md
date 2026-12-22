# Contributing to Lub Dub

Lub Dub is a local educational prototype. The original code licence is undecided. Check [third-party notices](THIRD_PARTY_NOTICES.txt) and discuss rights with the maintainer before proposing external material. Keep real patient information out of reports, screenshots and fixtures.

## Make a change

1. Reproduce the problem or describe the learning task. Include the case, playback speed, device, browser and expected behaviour.
2. Follow the [local setup](README.md#run). Keep timing in `src/cycle.ts`. Use the same event state for sound, traces, 3D and 2D so that seeking to a time always produces the same result.
3. For lesson changes, document the learning goal, stable ID, clinical source, permissions, processing, closest alternative and review status. Keep assessment examples separate. Include a regression test for new timing or scoring behaviour.
4. Run `npm test`, `npm run offline` and `npm run test:browser`. Test with a keyboard and a narrow viewport. Run the clock tests if timing or sound changed. See [verification](docs/verification.md) for additional checks.
5. In the proposed change include a summary, test results, limitations and screenshots for interface changes. Identify which checks ran in emulation and which ran on hardware.

Do not include the full source atlas, downloaded datasets, build output or personal practice history. The anatomical model, font, sounds and ECG have separate credit requirements.
