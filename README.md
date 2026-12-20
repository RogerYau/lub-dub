# Lub Dub

Phase 1 is a local, educational 3D heart explorer. It demonstrates the timing of chamber motion, aortic opening and approximate flow paths. It is an early visual prototype without clinical validation. Heart sounds, ECG recording playback and quizzes belong to later milestones.

![Lub Dub showing the heart and valve close-up](docs/heart-explorer.png)

## Run

Use Node.js 22.18+ and a WebGL 2 browser. From this folder run `npm ci`, then `npm run dev`. Open the URL printed by Vite. To make an offline copy run `npm run offline` and open `dist/Lub-Dub.html` in Chrome or another modern desktop browser. The standalone file includes the model, font, code and styling. No login, analytics, network fetches or API keys are required to run it.

Run `npm test` for the timing checks. After `npm run offline`, run `npm run test:browser` with Google Chrome installed. The browser suite checks the offline build, interactions and viewport bounds. Use `npm run build` for the regular web build with a separately cached model.

## Try the comparison

1. Choose Cutaway, then enable Blood flow. Gold follows the oxygenated path and blue follows the deoxygenated path. The arrows follow illustrative centre lines.
2. Select Pause at peak opening. Switch between Normal and Restricted. The viewer preserves the camera and phase at peak.
3. Open Aortic valve to rotate the separate magnified model. Drag the timeline to observe the leaflets opening and closing. Use the arrows to move between phases.
4. Change heart rate (50–120 bpm) independently of playback speed (0.25–2×). Drag to rotate, pinch or scroll to zoom, and use two fingers or a right drag to pan. The guide lists keyboard controls.

## Design and limitations

- `src/cycle.ts` maps a normalised cycle to illustrative motion weights, with independent atrial and ventricular motion. It is not a pressure, volume or electrophysiology solver. The initial rate is 72 bpm and playback defaults to half speed. Reduced motion starts paused.
- `src/viewer.ts` manages two WebGL surfaces, the camera and projected landmarks. `src/anatomy.ts` applies relative morph targets, an anterior section plane and directional markers. A section can expose uncapped edges. Labels are teaching landmarks and can overlap or be occluded at unusual angles.
- The source includes three aortic and three pulmonary leaflets, but only three atrioventricular leaflet meshes in total. The mitral and tricuspid valves are incomplete. Chamber deformation and leaflet travel are approximations.
- `src/valve.ts` generates a separate three-cusp study model with fixed attachment curves. Restriction changes excursion and texture, with no severity scale or measured pressure gradient. It is not a patient-specific zoom of the asset.
- Verify the opening motion, labels and timing with a clinician before teaching. An actual phone rotation test with flow enabled, a recording and an uncoached learner comparison are outstanding. Record device, browser, frame rate and clarity, with a proposed target of at least 30 fps. The browser tests emulate screen sizes only.

## Rebuild the anatomy

The bundled `public/heart.glb` contains 41 structures and approximately 140,000 triangles. Its x-axis points to the patient's left, y superiorly and z anteriorly. To regenerate it use the [pinned atlas archive](https://github.com/Z-Anatomy/Models-of-human-anatomy/blob/bb293be456f6d2245191f37752d14ec76894740d/Z-Anatomy.zip). Verify the ZIP SHA-256 as `e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736`. Extract Z-Anatomy/Startup.blend without installing the template. With Blender's Python module (tested with bpy 5.3.1), run `python tools/extract_heart.py /path/to/Startup.blend public/heart.glb`. The script disables embedded scripts. Review any geometry or name changes against the hard-coded teaching landmarks.

## Credits and release status

The adapted model is distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Credit Z-Anatomy by Gauthier Kervyn and contributors and BodyParts3D by Kousaku Okubo and the Database Center for Life Science. The extraction isolates the heart, trims vessels, adds wall thickness, reduces geometry and changes materials. Lub Dub adds animation and viewing overlays. See the [atlas licensing guidance](https://docs.google.com/document/d/1peWW_7IiVgTTAwcI_auv38YSJ6qGWRuTMxzzhkRpXIk/edit?tab=t.0) and [project repository](https://github.com/Z-Anatomy/Models-of-human-anatomy).

The [original atlas revision](https://github.com/Z-Anatomy/Models-of-human-anatomy/blob/bb293be456f6d2245191f37752d14ec76894740d/Readme.md) requests these credits.

- BodyParts3D – The Database Center for Life Science – [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/)
- Z-Anatomy – The libre 3D atlas of anatomy – [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

The adapted GLB and rendered anatomy screenshots remain under CC BY-SA 4.0. The open source dependencies and fonts retain the licences in [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt). Preserve these notices when sharing builds.

Educational references include [Physiology, Cardiac Cycle](https://www.ncbi.nlm.nih.gov/books/NBK459327/) and [Aortic Stenosis Overview](https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-aortic-valve-stenosis).
