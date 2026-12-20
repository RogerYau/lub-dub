# Working on Lub Dub

- Keep this browser-based and usable without a backend, accounts or paid services. The prototype has no clinical validation.
- Keep all phase and timing decisions in src/cycle.ts. Derive poses from the requested instant so scrubbing can go in either direction.
- Preserve the dark atlas design, clear controls and uncluttered anatomy. Test phone landscape and portrait as well as desktop.
- Retain original credit, licence, geometry provenance and changes for every asset. Do not commit the entire atlas. Verify changes to the GLB against the labels, paths and camera targets in the viewer.
- Before handing off, run npm test, npm run offline and npm run test:browser. The last check requires Chrome. Report real hardware measurements separately from emulation.
- When dividing work, assign separate files to each contributor. Agree the timing API and coordinate system before integration.
