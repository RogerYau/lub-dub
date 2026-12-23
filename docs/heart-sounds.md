# Heart sounds lesson • 0.11.0

The learner should be able to locate a murmur relative to S1 and S2, name the affected valve and describe the difference from a normal beat. The nine simulations share an illustrative sinus ECG, [short recorded S1 and S2 excerpts](audio.md) and generated murmurs. The anatomy credits and licences are in the [README](../README.md).

## Listening exercise

Start with the normal cycle. Enable sound, find S1 and S2 on the gold waveform, then select **Loop S1–S2**. Switch between the cases as the interval repeats. Return to **Full cycle** to include diastole. Select **Ejection**, enable **Blood flow** and toggle back to Normal to compare each valve at the same instant. Select the explanation to connect the murmur to valve motion and see the envelope. The white line marks a selected instant inside systole or, for AR and MS, diastole.

| Case ID | Listening pattern | What to look for | Clinical reading |
| --- | --- | --- | --- |
| normal | Separate S1 and S2 with a quiet interval | Compare the apex and base. Use the valve close-up to compare normal motion with each lesion. | [The First Heart Sound](https://www.ncbi.nlm.nih.gov/books/NBK333/) and [The Second Heart Sound](https://www.ncbi.nlm.nih.gov/books/NBK341/) |
| as | An ejection murmur that builds then fades | A narrower aortic orifice. Listen at the upper right sternal edge and towards the carotids. | [MSD Manual • Aortic stenosis](https://www.msdmanuals.com/professional/cardiovascular-disorders/valvular-disorders/aortic-stenosis) |
| mr | An even blowing murmur spanning systole | A gap in the mitral seal and a pink return path to the left atrium. Listen at the apex and towards the axilla. | [Clinical Methods • Systolic Murmurs](https://www.ncbi.nlm.nih.gov/books/NBK345/) |
| ar | A blowing murmur fading after S2 | Select Diastole and follow the pink arrows from the aorta to the left ventricle. Listen along the left sternal edge. See [Clinical Methods • Diastolic Murmurs](https://www.ncbi.nlm.nih.gov/books/NBK346/). |
| ms | Opening snap and low diastolic rumble with presystolic accentuation in sinus rhythm | Select Filling and compare the restricted mitral valve with the normal valve. Listen at the apex. | [Clinical Methods • Diastolic murmurs](https://www.ncbi.nlm.nih.gov/books/NBK346/) and [StatPearls • Mitral stenosis](https://www.ncbi.nlm.nih.gov/books/NBK430742/) |
| tr | Pansystolic murmur | Compare tricuspid sealing and follow reverse flow to the right atrium. Clinical inspiration-related changes are described in the notes. | [MSD Manual · Tricuspid regurgitation](https://www.msdmanuals.com/professional/cardiovascular-disorders/valvular-disorders/tricuspid-regurgitation) |
| ps | Crescendo–decrescendo murmur during right ventricular ejection | Inspect restricted pulmonary valve opening. | [MSD Manual · Pulmonary stenosis](https://www.msdmanuals.com/professional/cardiovascular-disorders/valvular-disorders/pulmonary-stenosis) |
| s3 | Low extra sound after S2 during early rapid filling | Pause at S3. This sound can be physiological or associated with volume overload and ventricular dysfunction. | [MSD Manual · Cardiac auscultation](https://www.msdmanuals.com/professional/cardiovascular-disorders/approach-to-the-cardiac-patient/cardiac-auscultation) |
| s4 | Low extra sound before S1 during atrial contraction | Pause at S4. This illustrative sound requires organised atrial contraction. | [MSD Manual · Cardiac auscultation](https://www.msdmanuals.com/professional/cardiovascular-disorders/approach-to-the-cardiac-patient/cardiac-auscultation) |

| split | Two closely spaced components of S2 | Select A2 and P2 to inspect sequential aortic and pulmonary closure in an inspiratory snapshot. |
| fixedsplit | Wider, fixed S2 split | Compare A2 and delayed P2 with physiological splitting. Atrial septal defect is a classic association. |
| mvp | Midsystolic click followed by a late systolic murmur | Jump to the click, then inspect the illustrative mitral prolapse and backflow. |
| pda | Continuous murmur spanning S2 | Enable flow to follow the schematic connection from aorta to pulmonary artery. |
| rub | Scratchy friction components | Inspect the timing across the cycle; the 2D diagram identifies the pericardial boundary. |

See the [cardiac auscultation reference](https://www.msdmanuals.com/professional/cardiovascular-disorders/approach-to-the-cardiac-patient/cardiac-auscultation) and each case's Exam tips tab for clinical sources. Split examples represent single teaching snapshots. Respiration, atrial septal defect anatomy, patient-specific duct geometry and mechanical pericardial inflammation are outside the current simulation. The PDA path is schematic.

These are classic teaching patterns. Real presentations can vary. The app does not simulate listening at different chest positions, severity, pressure gradients or associated ECG changes.

## Mitral stenosis

The opening snap is a short generated impulse timed after S2 as the narrowed valve opens. Low-band noise follows during diastole and increases as atrial contraction approaches. The mitral orifice excursion and forward-flow path are illustrative and do not estimate valve area or pressures. The teaching example uses sinus rhythm and mobile leaflets that can snap. In real disease, the sound varies with leaflet mobility, rate and rhythm.

## Right-sided valve and extra sound examples

The tricuspid detail is a simplified three-leaflet model. The pulmonary detail reuses the three-cusp semilunar valve mechanism with pulmonary labels and restricted opening. Pink arrows indicate regurgitant flow. The BodyParts3D cutaway has individual valve leaflet meshes. The detailed valve studies use separate schematics with illustrative motion.

S3 and S4 are independent generated low-frequency impulses with no murmur envelope. Their timing and audio wrap around the shared cycle while playback retains the original event pitch. The model illustrates the relevant filling phase without estimating compliance. The right-sided murmur examples describe respiratory clues in text. Dynamic respiratory modelling is planned for Phase 9.

## Simulation annotations

The table gives rounded milliseconds from the left edge of the trace at 72 bpm. Each cycle spans 833 ms. The sound intervals include the decaying tails. The opening of the aortic valve overlaps the tail of S1 in this synthesis.

| Event | Start | End |
| --- | ---: | ---: |
| S1 | 298 | 407 |
| Aortic ejection | 343 | 613 |
| AS murmur | 343 | 594 |
| MR murmur | 298 | 613 |
| S2 | 613 | 703 |
| AR murmur | 613 | 292 of next trace |

The [24 kHz audio mix](audio.md) uses recorded heart sounds and simulated turbulence. The gold trace shows the actual sample range in each display column. The explanation diagram shows the idealised murmur envelope alone. Timing comes from [cycle.ts](../src/cycle.ts) and synthesis from [sound.ts](../src/sound.ts).

## Review record

- **Engineering** • Automated checks cover phase selection, murmur boundaries, sample levels, matching playback position and explanation changes. A browser test cannot assess timbre on a phone speaker.
- **Clinical reviewer** • Unassigned. Review pending. Check the leaflet excursion, direction of flow, landmarks, timing, tone and wording against reference recordings and the clinical reading above. The mitral detail is a separate two-leaflet schematic. The BodyParts3D cutaway includes individual atrioventricular leaflets with illustrative motion.
- **Learner review** • Pending. Ask a learner to locate each murmur, name the valve and describe the timing without prompts. Record missed distinctions and any controls they could not find.
- **Distractors** • See [practice cases](../src/questions.ts) for alternative diagnoses and mechanism questions.
