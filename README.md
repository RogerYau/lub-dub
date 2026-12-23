# Lub Dub

Explore heart sounds and ECG rhythms in 3D. Pause an ECG wave or heart sound to see which chambers activate, how the valves move and where blood flows. Compare normal heart sounds, aortic stenosis, mitral regurgitation, aortic regurgitation and mitral stenosis at the same heart rate.

**Educational prototype · v0.18.0.** The recorded 12-lead lesson uses a real ECG. The rhythm strips, additional 12-lead views, heart sounds and anatomical motion are simulated. This tool has no clinical validation. The source is public. Lub Dub’s original software is licensed under PolyForm Noncommercial 1.0.0. The current model is adapted directly from BodyParts3D under CC BY 4.0. Historical screenshots document earlier versions of the prototype. The individual asset licences are listed below.

![Aortic stenosis at mid-ejection with the BodyParts3D heart](docs/bodyparts3d-heart.png)

**34 lessons** (33 simulated, one recorded) · **80 practice and exam questions** · browser-based and offline. Read the [portfolio case study](docs/portfolio.md), [asset provenance](docs/asset-provenance.md) or [run locally](#run).

The new **About** page introduces the creator, explains the project and its educational review status, and contains source links and licences. Read the [independent AI-assisted content audit](docs/clinical-review-v1.md).

## MI territories

Open the dedicated **MI** page to compare six conventional infarct regions on the rotatable heart. Gold highlights the approximate region; cyan identifies candidate coronary arteries. The posterior and right ventricular lessons include additional chest leads. The atlas links to the existing anterior and inferior STEMI twelve-lead simulations. Read the [MI atlas and motion review](docs/mi-territories.md).

![MI atlas with anterior territory and highlighted coronary artery](docs/mi-territories.png)

## Choose a case

Open the case name above the model, or select **Cases** from the 12-lead page. The library groups fourteen heart sounds, nineteen ECG rhythms and morphology examples and one recorded 12-lead example. Each entry has a short clue. Search within the selected category to find a case by name or clue. The small simulated traces show the characteristic shape. The check marks the current selection.

![Choosing an ECG rhythm](docs/case-library.png)

Use the previous and next case arrows to compare examples. With the case name focused, Left and Right do the same. In the library, use Up and Down to move through a group, Enter to select or Escape to cancel. Playback pauses while the library is open. Returning to a simulation resumes a previously playing simulation.

Use the sliders icon beside the case count for **Playback settings**. Try 0.25× to read explanations, or adjust the speed in 0.05× steps. The same panel controls rate in single beats per minute, volume and the loop. The timeline controls still work independently.

## Learn with the teaching panel

On a larger screen, the right panel keeps the live explanation and valve or ECG close-up beside the persistent lesson notes. Overview explains the physiology, Recognition describes the characteristic sounds or ECG features, and Exam tips includes comparison cases and clinical references. Use the landmark buttons to pause the heart or ECG at the relevant point. Expand the notes for more reading space.

![Aortic stenosis recognition notes with waveform and model](docs/teaching-panel.png)

On phones and smaller tablets, the navigation and playback controls remain visible while the case, heart, traces and explanations scroll vertically. Tap **Listen** alongside the transport controls to activate audio. Open **Camera** to access zoom, rotation and reset. Select the book icon beside the case settings to open the teaching reader. Selecting a landmark closes the reader and pauses the model at that instant. The recorded 12-lead example uses the same teaching structure with shortcuts to the selected lead's closest annotations.

See the [cross-device UI and UX review](docs/ui-ux-review.md) for current layouts and verification.

The notes cover all 34 current examples. Their content remains stable throughout playback and is excluded from practice questions until the learner returns to the explorer. Independent clinical review remains pending.

## New in Phase 8A

- Mitral stenosis illustrates reduced mitral valve opening and diastolic filling, with a generated opening snap, low-pitched rumble and presystolic accentuation. Use Full cycle to hear the complete pattern.
- Sinus bradycardia and tachycardia illustrate regular conduction at 48 and 120 bpm in the study examples. First-degree AV block has a consistently prolonged PR interval. Mobitz II uses a constant PR for conducted beats and periodic non-conducted P waves, with illustrative infranodal block.
- Every new example includes teaching notes, landmark shortcuts, comparison links and two assessment questions. The new ECG examples use fixed study rates and distinct practice variants.

![Mitral stenosis during filling](docs/mitral-stenosis.png)

![Mobitz II with a non-conducted P wave](docs/mobitz-ii.png)

## New in Phase 8B

- Tricuspid regurgitation and pulmonary stenosis add right-sided valve views, forward and reverse flow cues and generated murmur patterns. Compare each with Normal while retaining the valve view.
- S3 and S4 add separate low-frequency sound events linked to early filling and atrial contraction. Use Full cycle and the relevant landmark to inspect their timing.
- Monomorphic ventricular tachycardia, ventricular fibrillation, right bundle branch block and left bundle branch block add wide-complex and disorganised rhythms. VF shows no effective cardiac output or coordinated valve sounds. The bundle branch examples are illustrative leads V1 and V6 with delayed right and left ventricular activation respectively.
- Teaching notes and practice cover all eight new examples, including clinical context where a sound or single-lead strip alone is insufficient to identify a specific condition.

![Tricuspid regurgitation during ejection](docs/tricuspid-regurgitation.png)

![Ventricular fibrillation with no effective beat](docs/ventricular-fibrillation.png)

## New in Phase 8C

- Physiological and wide fixed S2 splitting illustrate separate aortic and pulmonary closure events. The examples use fixed timing snapshots.
- Mitral valve prolapse adds a midsystolic click and late systolic murmur. Patent ductus arteriosus shows a schematic continuous shunt, and pericardial friction rub adds generated scratchy sound components.
- Anterior and inferior STEMI, acute pericarditis, hyperkalaemia and hypokalaemia add representative ECG morphology. Switch the available simulated leads without losing the selected instant. Use PR, ST, T and U landmarks to compare the patterns.
- Each new case includes teaching notes, clinical references and two practice questions. The morphology examples use illustrative waveforms and a shared mechanical clock.

![Physiological S2 splitting at P2](docs/phase8c-split.png)

![Anterior STEMI study example in V3](docs/phase8c-anterior.png)

## New in Phase 9

- Open **Stethoscope** in Heart sounds. Select the listening position on the anterior chest and compare the illustrative intensity and waveform. Try inspiration, sustained isometric handgrip or the strain phase of Valsalva. The affected cases include clinical explanations of the expected change. Reset listening restores the original teaching mix.
- Open **Physiology** to explore the normal cardiac cycle with an interactive Wiggers diagram. The relative pressure, ventricular volume, ECG and heart sounds share the same cursor. Select valve landmarks to inspect each phase.
- In the Physiology panel, **Compare sounds** displays normal and the selected sound case at matched heart rate, speed and scale. The listener chooses one audio source at a time with the shared playback controls.
- Open **12-lead** to view twelve simultaneous schematic leads for the current rhythm. The rhythm/source selector includes all nineteen simulated rhythms and morphology cases plus the recorded sinus ECG. Select a lead name to focus it within the page, use **All leads** to return to the matrix, and scrub any trace. Choose **Rhythm strip** to return to the ECG lesson.

![Anterior STEMI in the dedicated 12-lead teaching view](docs/twelve-lead-page.png)

![Virtual stethoscope and manoeuvres](docs/phase9-stethoscope.png)

![Normal Wiggers diagram at aortic opening](docs/phase9-wiggers.png)

These teaching features use qualitative relative sound gains and schematic physiology. The manoeuvres do not change cardiac motion or split intervals. The simulated ECGs have representative regional morphology and mathematically related limb leads. They are neither calibrated clinical recordings nor diagnostic tools. See [interactive physiology](docs/physiology.md).

## New in Phase 10

- The bank includes 80 questions, with 36 heart sound and 44 ECG questions. The 20 additions cover audio-only OSCE recognition, clinical vignettes, interval and rate measurement, and full simulated 12-lead pattern recognition.
- Open **Exam & targeted revision** within Practice. Choose mixed or focused topics, question type, clinical skill, unseen-first or previously missed questions, session length and an optional time limit.
- Navigate between questions and change answers before submitting. The underlying explorer and feedback remain hidden until submission. Time-limited sessions automatically submit at the deadline, including when the app is backgrounded or the Practice dialog is closed.
- The results page shows score, answered and unanswered questions, performance by topic and skill, individual feedback and a retry of the incorrect or unanswered questions. Inspect a lesson and return to the same review.
- Interval questions use actual simulated event timings and a labelled time grid. Answer review displays the measurement. The new morphology questions show all twelve illustrative leads, with an individual lead focus view.

![Exam session configuration](docs/phase10-exam.png)

![A simulated 12-lead question](docs/phase10-multilead.png)

![Exam results and performance by skill](docs/phase10-results.png)

See [exam and revision guide](docs/assessment.md).

## Practice

Open **Practice** using the graduation cap. Each round starts with identification and continues with clinical cases and mechanism questions. Choose from 36 heart sound questions or 44 ECG questions. The quiz hides the explorer and its labels until you check an answer. Select **Inspect in lesson** to compare a separate example at the key moment, then **Return to quiz** to resume the same question.

![Answer feedback after choosing atrial fibrillation on a flutter strip](docs/practice.png)

Simulated audio and ECG questions have two assessment variants. A retry alternates the example and shuffles the choices. Text-only clinical questions use shuffled options. Questions, explanations and alternative diagnoses are in [questions.ts](src/questions.ts). These examples need independent clinical review before teaching use.

The browser stores per-question attempts, correct counts, last outcome and last variant under `lubdub.practice.v1`. Scores and missed questions persist locally when storage is available. Immediate practice records each checked answer. Exam responses are recorded only once a session is submitted or the timer expires. Unanswered questions count against the session score but are not stored as attempts. A reload ends the current round. Reset clears only the practice key. No accounts, uploads or server-side history are involved.

S1 and S2 use filtered recordings from [EPHNOGRAM 1.0.0](https://physionet.org/content/ephnogram/1.0.0/), Kazemnejad, Gordany and Sameni, PhysioNet, under [ODC-By 1.0](https://physionet.org/content/ephnogram/1.0.0/LICENSE.txt). The murmurs are generated. See [audio provenance and processing](docs/audio.md).

![Lub Dub showing twelve simultaneous ECG leads at the same sample](docs/12-lead.png)

## Explore a recorded ECG

Select the recorded sinus example from Cases, or choose **Recorded 12-lead** within the simulated multi-lead view, to compare the same instant in 12 recorded simultaneous leads. In other explorer cases **12-lead** opens this recorded example directly. Focus V1, switch to V6 and return to All leads. Scrub the 10-second overview or jump between annotated P, QRS and T peaks. The heart follows lead II and remains illustrative. The recording is silent.

Contains data from [LUDB 1.0.1](https://physionet.org/content/ludb/1.0.1/), record 56, Kalyakulina et al., PhysioNet, available under the [Open Data Commons Attribution License 1.0](https://physionet.org/content/ludb/1.0.1/LICENSE.txt). See [recording provenance, calibration and controls](docs/12-lead.md).

## Run

Use Node.js 22.18+ and a current browser. WebGL 2 enables the 3D model. A synchronised 2D chamber diagram takes over if 3D fails. From this folder run `npm ci`, then `npm run dev`. Open the URL printed by Vite. To make an offline copy run `npm run offline` and open `dist/Lub-Dub.html` in Chrome or another modern desktop browser. The standalone file includes the model, font, code and styling. No login, analytics, network fetches or API keys are required to run it.

Run `npm test` for the timing checks. After `npm run offline`, run `npm run test:browser` with Google Chrome installed. The browser suite checks the offline build, interactions and viewport bounds. Use `npm run build` for the regular web build with a separately cached model.

## Follow the simulated signals

![Lub Dub showing a blocked impulse in Mobitz I](docs/rhythm-strip.png)

- Select **Listen** to enable simulated heart sounds. The gold waveform comes from the same samples used by the audio engine. Change the loop from **Full cycle** to **S1 to S2** to repeat that interval, or **Play once** to stop at the end of the trace.
- Select **P**, **QRS**, **T**, **S1** or **S2** to pause on the event. Scrub anywhere on the traces, then choose **Explain** to inspect the mechanical, electrical and acoustic state. Sinus mode shares the position within the beat. Irregular strips and valve cases retain their own positions.
- In **ECG**, choose sinus rhythm, Mobitz I or atrial fibrillation. Open the rhythm name for the full list, including atrial flutter, regular narrow-complex SVT and complete heart block. These last three have fixed ventricular rates. Select a numbered P wave or R peak below the strip and use the waveform buttons to inspect the beat. Turn on **Signal** for illustrative conduction. Select **P4** in Mobitz I to see the blocked impulse, then **Next QRS** to see conduction resume. Read the [ECG lesson notes](docs/ecg-rhythms.md) for clinical references and limitations.
- Use **−** and **+** beside the speed selector for 0.05× adjustments, or select a speed directly. The 19 choices span 0.10× to 1×. The rate slider changes the simulated rate independently. The recorded lesson keeps the source rate fixed.

## Try the comparison

1. The app opens in Cutaway. The explanation panel follows the event during playback. Pause or scrub to examine the event at the cursor, then select the panel for the full explanation, murmur shape, listening site and exam clue.
2. Select **Loop S1–S2** to hear systole on repeat at the selected speed. Switch between Normal, AS (aortic stenosis) and MR (mitral regurgitation). Select **Full cycle** from the loop menu to restore the entire beat. AR (aortic regurgitation) automatically selects the full cycle when leaving the systolic loop. Select **Diastole** to see reverse flow through the aortic valve.
3. Pause at **Ejection** and enable **Blood flow**. Gold shows oxygenated flow, blue shows deoxygenated flow and pink shows backflow. Tap the valve image to enlarge it. Returning to Normal retains the same valve, camera and phase.
4. Change heart rate (50–120 bpm) independently of playback speed (0.10–1×). Drag to rotate, pinch or scroll to zoom, and use two fingers or a right drag to pan. The guide lists keyboard controls.

See the [lesson notes](docs/heart-sounds.md) for the simulated timings, sources and open review questions.

## Verify and contribute

See the [verification record](docs/verification.md), [contribution guide](CONTRIBUTING.md) and [local rehearsal and deployment instructions](docs/deployment.md). Run the app locally or visit the [public educational prototype](https://rogeryau.github.io/lub-dub/). GitHub Pages is published via a manually triggered workflow. See the [roadmap for Phases 8–11](docs/roadmap.md).

## Synchronisation tests

Run `npm run test:clock` after generating the offline build. The Chrome test compares the cursor with the scheduled Web Audio source at 72 bpm for 60 seconds each at 0.25×, 0.5× and 1×. It reports the median offset and the difference between median offsets at the beginning and end of each run. A fixed latency can exist even when drift is close to zero. This test does not measure latency from physical speakers, headphones or displays.

## Design and limitations

- `src/clock.ts` anchors playback to the Web Audio clock after sound is enabled. The muted initial view uses monotonic time. Seeking or pausing stops the scheduled source. Switching speed regenerates the synthetic buffer at the new duration while preserving sample pitch. Backgrounding the app or suspending an active audio context pauses playback.
- `src/cycle.ts` stores events in milliseconds with separate atrial and ventricular timings. The traces start in late filling so P, QRS and T fit in one view. The anatomy uses the start of ventricular contraction as its origin. Conversion helpers connect the two. The chart scales to fit a beat or a strip and is unsuitable for clinical measurements.
- `src/sound.ts` mixes recorded S1 and S2 excerpts with six generated murmur envelopes, an opening snap and S3/S4 impulses. The ECG is deliberately shared across the nine sound examples so the valve comparison isolates the mechanical and acoustic changes.

- `src/cycle.ts` maps a normalised cycle to illustrative motion weights, with independent atrial and ventricular motion. It is not a pressure, volume or electrophysiology solver. The initial rate is 72 bpm and playback defaults to half speed. Reduced motion starts paused.
- `src/main.tsx` drives time independently of rendering. `src/Controls.tsx` shares a case picker and settings across the simulations. `src/Diagram.tsx` reads the same state if anatomy loading or WebGL fails.
- `src/viewer.ts` manages two WebGL surfaces, the camera and projected landmarks. `src/anatomy.ts` applies relative morph targets, an anterior section plane and directional markers. A section can expose uncapped edges. Labels are teaching landmarks and can overlap or be occluded at unusual angles.
- The BodyParts3D model provides three aortic, three pulmonary, two mitral and three tricuspid leaflets. The source ventricular cavities are adapted into illustrative ventricular walls. Chamber deformation, wall thickness and leaflet travel are approximations.
- `src/valve.ts` generates separate three-cusp aortic and two-leaflet mitral study models with fixed attachment curves. Restriction changes excursion and texture, with no severity scale or measured pressure gradient. It is not a patient-specific zoom of the asset.
- Verify the opening motion, labels and timing with a clinician before teaching. An actual phone rotation test with flow enabled, a recording and an uncoached learner comparison are outstanding. Record device, browser, frame rate and clarity, with a proposed target of at least 30 fps. The browser tests emulate screen sizes only.

## Rebuild the anatomy

The bundled `public/heart.glb` uses BodyParts3D v4.0 cardiovascular elements. Its x-axis points to the patient's left, y superiorly and z anteriorly. To regenerate it, download the [original BodyParts3D v4.0 99% OBJ archive](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_BP3D_4.0_obj_99.zip) and run the dependency-free Python 3 extractor from the project directory.

```sh
python3 tools/extract_heart.py /path/to/partof_BP3D_4.0_obj_99.zip public/heart.glb
```

The extractor also accepts a directory of original `FJ*.obj` element files. The selected element IDs, coordinate transform, vessel truncation and illustrative ventricular-wall construction are defined in [the script](tools/extract_heart.py). Keep the source archive outside the repository. Review geometry or name changes against the teaching landmarks and rerun the model and browser checks.

## Credits and release status

The current model is adapted directly from [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html). BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. The [official licence](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html) and [26 November 2026 notice](https://dbarchive.biosciencedbc.jp/update_histories/180) confirm that the downloads are now covered by [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), including OBJ files with older CC BY-SA 2.1 Japan headers. Lub Dub adapts the geometry and materials and adds illustrative motion and viewing overlays.

Historical screenshots in this README and its supporting documentation show the earlier model adapted from [Z-Anatomy by Gauthier Kervyn and contributors](https://github.com/Z-Anatomy/Models-of-human-anatomy/tree/bb293be456f6d2245191f37752d14ec76894740d), based on BodyParts3D by Kousaku Okubo and the Database Center for Life Science. Those rendered anatomy images are available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) and retain the original atlas's [BodyParts3D CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/) credit. The [asset provenance register](docs/asset-provenance.md) lists asset-specific attribution, source licence details and open rights questions. The open source dependencies and fonts retain the licences in [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt). Preserve the relevant notices when sharing builds or images.

See [ECG waves](https://www.msdmanuals.com/professional/multimedia/image/electrocardiography-ecg-waves) and [heart sound timing](https://pmc.ncbi.nlm.nih.gov/articles/PMC7199391/). Further educational references include [Physiology, Cardiac Cycle](https://www.ncbi.nlm.nih.gov/books/NBK459327/) and [Aortic Stenosis Overview](https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-aortic-valve-stenosis).

## Original software licence

Copyright © 2026 Roger Yau. Lub Dub’s original software is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE), which permits noncommercial purposes and the other purposes specified in its terms, including qualifying personal and organisational uses. Uses outside the permitted purposes require separate permission. Redistribution requires preserving the original-software terms (or their URL) and Required Notice. The current adapted model remains CC BY 4.0. Historical Z-Anatomy-derived anatomy screenshots remain CC BY-SA 4.0. PhysioNet source material and dependencies retain their individual licences. See the [third-party notices](THIRD_PARTY_NOTICES.txt) and [asset provenance](docs/asset-provenance.md). The About page in the app includes the licence, credits, and a link to the corresponding tagged source.
