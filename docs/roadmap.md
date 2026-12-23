# Lub Dub roadmap

Lub Dub is a free, local-first portfolio project intended for a public source-available release under non-commercial terms. The Phase 11 model is adapted directly from BodyParts3D under CC BY 4.0. The application remains an educational prototype pending clinical review. This roadmap follows the Phase 7 teaching improvements and assumes the existing browser-only architecture.

## Phase 8 · Expand the clinical library

Implement in small batches, each with a learning objective, source, visual and audio scope, and practice question.

| Batch | Heart sounds | ECG |
| --- | --- | --- |
| 8A — implemented in 0.9.0 | Mitral stenosis (opening snap and diastolic rumble) | Sinus bradycardia and tachycardia, first-degree AV block, Mobitz II |
| 8B — implemented in 0.10.0 | Tricuspid regurgitation, pulmonary stenosis, S3, S4 | Monomorphic VT, VF, right and left bundle branch block |
| 8C — implemented in 0.11.0 | Physiological S2 splitting, then abnormal splitting; MVP click and late systolic murmur; PDA continuous murmur; pericardial friction rub | Representative anterior and inferior STEMI, pericarditis, selected potassium abnormalities |

Clinical references for the above curriculum: [cardiac auscultation](https://www.msdmanuals.com/professional/cardiovascular-disorders/approach-to-the-cardiac-patient/cardiac-auscultation), [arrhythmia overview](https://www.msdmanuals.com/professional/cardiovascular-disorders/overview-of-arrhythmias-and-conduction-disorders/overview-of-arrhythmias), [electrocardiography](https://www.msdmanuals.com/professional/cardiovascular-disorders/cardiovascular-tests-and-procedures/electrocardiography).

### First implementation milestone

- Add first-degree block and Mobitz II alongside the existing sinus, Mobitz I and complete block cases. Add explicit normal sinus rate presets for comparison. Check prolonged but consistent PR and 1:1 conduction for first-degree block, then demonstrate constant PR in conducted beats and a dropped ventricular response in Mobitz II. Extend the existing absolute event strip in `src/cycle.ts`, reuse the interval measurements, and check conduction and motion at each dropped beat. Use an illustrative His-Purkinje block rather than the existing Mobitz I AV-nodal animation.
- Add a mitral stenosis case using the existing mitral detail view. Define diastolic opening restriction and a low-frequency rumble with a distinct opening snap. Model the illustrative timing of the presystolic accentuation only where organised atrial contraction is present. Ensure the murmur envelope and event text follow valve opening, including across the loop boundary.
- Add targeted comparisons and practice questions covering AV conduction and systolic versus diastolic valve lesions. Keep case selection readable on mobile and retain the existing practice variants.
- Review these cases before extending the list. Validate both the normal and changed events at the default and supported extreme rates and playback speeds.

### Dependencies for later batches

- The current `Lesion` type and `normalBeat` assume a single lesion, a single murmur envelope and fixed S1/S2 markers. Extend only as needed for named additional sounds and multiple time windows. Keep timing in `cycle.ts`. Generalise the mixer in `sound.ts` to distinguish sound types and mix overlapping events; currently every valve event other than S1 uses the S2 clip.
- TR/PS need reviewed right-sided leaflet and flow representations; S3/S4 require separate representative audio and early/late filling timing. Splitting needs distinguishable S2 components. MVP requires an accurate schematic of the click and leaflet movement. PDA needs a separate shunt pathway, and a friction rub needs its own pericardial explanation.
- For VT/VF, first allow electrical activity without effective ventricular ejection. VF requires a waveform that need not generate regular ventricular beats or valve events. Review whether the 3D view should be paused or replaced with a dedicated schematic for these cases. Bundle branch block and regional ST changes benefit from actual multi-lead examples.
- Use the existing recorded ECG importer (`tools/import_ludb.py`, `src/ludb.ts`) as a starting point for the multi-lead library. Preserve recorded data and calibration, keep source-specific import logic and keep recorded traces independent of simulated valve motion.

## Phase 9 · Interactive physiology — implemented in 0.12.0

- Schematic chest stethoscope for five listening positions, including Erb's point. Relative gains and listening clues illustrate the expected differences, with a live phonocardiogram and radiation notes for relevant cases.
- Qualitative inspiration, sustained handgrip and Valsalva strain comparisons for selected murmurs. The teaching effect is a change in relative sound intensity. Timing and mechanics use the existing clock. Clinical reference: [auscultation and manoeuvres](https://www.msdmanuals.com/professional/cardiovascular-disorders/approach-to-the-cardiac-patient/cardiac-auscultation).
- Normal left-heart Wiggers diagram showing schematic pressure and ventricular volume, ECG, valve events and heart sounds. Landmark jumps and live phase explanations use the shared clock.
- Side-by-side normal/case sound comparisons with aligned cycle landmarks, matched scale and exclusive audio source selection. Both examples use the selected listening settings.
- Full standard schematic 12-lead views for anterior STEMI, inferior STEMI and acute pericarditis. Focus an individual lead without changing the rhythm or playhead. The separate recorded example remains available.
- Independent clinical review remains pending. Quantitative haemodynamics and respiratory timing changes remain outside the current simulation.

## Phase 10 · Exams and deliberate practice — implemented in 0.13.0

- Expanded the question bank to 80, including 20 new OSCE listening, clinical, waveform, interval and multi-lead questions, with clinical references.
- Mixed (unseen prioritised) and focused decks by topic, question type, skill and previously missed questions. Optional exam timer uses a wall-clock deadline, editable answers and manual or automatic submission.
- Exam review shows score, answered/unanswered counts and per-topic/skill performance. Retrying missed and unanswered items alternates the simulation variant. Learners can inspect the associated lesson and return.
- Shared audio/media implementation across ordinary practice and exams. Full schematic 12-lead questions support individual lead focus. Interval questions display a labelled timing grid with the measured interval after submission.
- Existing history remains local and compatible. No feedback or case labels are shown before submission. Independent clinical review, learner feedback and physical-device validation remain pending.

## Phase 11 · Release

- Finish the [verification checklist](verification.md), real-device tests, keyboard navigation and offline/static-host checks.
- Obtain and record clinical and learner feedback. Correct teaching errors, retain an educational prototype disclosure, and document review status for each case.
- Original software is licensed under PolyForm Noncommercial 1.0.0. The replacement BodyParts3D model is distributed under CC BY 4.0. Earlier Z-Anatomy screenshots retain CC BY-SA 4.0. The asset provenance register records version, attribution, modifications and redistribution terms. Keep third-party notices in the standalone and distributed build.
- Finalise README screenshots, local setup, case catalogue and contribution guidance. Test a clean clone and offline build. Confirm existing tests with `npm test`, `npm run offline` and `npm run test:browser`.
- Rehearse locally using [deployment.md](deployment.md). GitHub Pages is configured for a clearly labelled educational-prototype demo. The Phase 11 release has passed local engineering verification.

## MI territories and motion refinement · v0.15.0

- Introduce a dedicated MI localisation atlas that connects approximate myocardial regions, classic examination lead patterns and likely coronary supply. Include posterior and right-sided leads, and connect anterior/inferior examples with the simultaneous ECG explorer.
- Review and refine geometry-specific vessel attachments, valve excursions, cycle alignment, blocked beats, split-S2 timings and shared 2D/3D state. See [the update and clinical references](mi-territories.md).
- Clinical review, real-device feedback and learner evaluation remain future work.

## Responsive navigation and anatomy polish · v0.16.0

- Convert the MI atlas and 12-lead ECG into dedicated learning pages. Expand the simulated 12-lead selector to all study rhythms, preserving the separate calibrated recording and in-page lead focus.
- Increase myocardial territory contrast and highlight candidate coronary vessel meshes, and section valve leaflets and adjacent anatomy consistently.
- Refine phone portrait navigation, scrollable content, safe areas, fixed playback and explicit audio activation/retry. See [the responsive review](responsive-review.md).

## Cross-device learning workspace · v0.17.0

- Reorganise the explorer around case selection, model, traces, teaching and persistent playback. Keep camera and overlay settings together, and group audio controls with the transport.
- Use dedicated responsive layouts for desktop, laptop, tablets and phone portrait and landscape. Fix the MI header and scrolling conflict after visiting either 12-lead view.
- Owner confirmed audio output on a physical iPhone in v0.16.0. See the [UI and UX review](ui-ux-review.md) for the layout changes and verification.

## Sources and audio quality

| Resource | Potential use | Rights and constraints |
| --- | --- | --- |
| [EPHNOGRAM 1.0.0](https://physionet.org/content/ephnogram/1.0.0/) | Existing normal S1/S2 clips | ODC Attribution 1.0. Existing sample windows need clinical confirmation. |
| [CirCor DigiScope 1.0.3](https://physionet.org/content/circor-heart-sound/1.0.3/) | Murmur timing, shape, pitch and auscultation-site examples | ODC Attribution 1.0. Mostly paediatric recordings; the murmur descriptors alone cannot establish a specific structural diagnosis. Check rights to each redistributed recording. |
| [PTB-XL 1.0.3](https://physionet.org/content/ptb-xl/1.0.3/) | Candidate annotated multi-lead ECG recordings | CC BY 4.0. Select small representative examples with verified labels and quality. |
| Existing [LUDB recordings](12-lead.md) | Continue recorded ECG teaching | Preserve the existing source and processing notices. |
| Clinical references and teaching recordings | Clinical comparison and reviewer guidance | Link to references; check explicit reuse terms before copying audio, diagrams or text. |

The current audio generator uses recorded normal S1/S2 impulses and filtered seeded noise. It can illustrate relative timing, envelope and rough spectral differences. Clinicians should compare generated examples with appropriately licensed, diagnosis-confirmed recordings before they become scored listening questions. Preserve the distinction between synthetic and recorded examples in the interface. Add reproducible source identifiers, cut boundaries, sample processing, clinical references and attribution whenever a clip is imported. Check whether each new sound remains audible on headphones and speakers, and avoid using loudness to imply clinical severity.

For every new case, document authoring references, illustrative assumptions, clinical review status and learner feedback. Engineering checks should cover event order, loop wrap, audio/trace synchronization, absent mechanical events where appropriate, calibration of recorded ECGs and regressions in existing practice. Keep the application local and free throughout development.
