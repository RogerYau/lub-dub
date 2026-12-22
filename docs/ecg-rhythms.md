# ECG lessons · 0.12.0

Open **ECG** and choose a rhythm. Each displayed strip is an original simulation with its own repeating sequence. The close-up expands one section of the strip to fit the panel, so use the interval labels in milliseconds for comparisons. Playback speed changes elapsed listening time. It never changes the labelled PR or RR measurements.

## Nineteen exercises

| Case ID | Try this | Check your reading |
| --- | --- | --- |
| sinus | Compare P1 and P3, then select P, QRS and T individually. | The delay from the start of P to the start of QRS stays constant. One QRS follows each P. See [MSD Manual on ECG waves](https://www.msdmanuals.com/professional/multimedia/image/electrocardiography-ecg-waves). |
| mobitz | Set the atrial rate to 72 bpm. Compare P1, P2 and P3. Select P4, then Next QRS. | The simulated PR intervals are 150, 230 and 280 ms. P4 has no conducted response. The next PR returns to 150 ms. See [classic Mobitz I](https://www.msdmanuals.com/professional/multimedia/image/classic-mobitz-type-i-second-degree-atrioventricular-block). |
| af | Compare successive RR measurements and look for distinct P waves. | The RR labels measure from the preceding R peak, including the loop boundary. The example has no organised atrial contraction. See [MSD Manual on atrial fibrillation](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrial-fibrillation). |
| flutter | Open the rhythm name and select atrial flutter. Count four atrial cycles between consecutive R peaks. | A 300 bpm atrial rhythm with 4:1 conduction gives 75 bpm. See [atrial flutter](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrial-flutter). |
| svt | Compare the spacing and width of QRS complexes with sinus rhythm. | A rapid regular narrow-complex tachycardia at 168 bpm with no clear preceding P waves. This illustrative strip cannot establish a specific circuit. See [SVT](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/reentrant-paroxysmal-supraventricular-tachycardias-svt). |
| complete | Select Next P repeatedly. Compare P and QRS positions. | Nine atrial activations and five slower escape beats at 44 bpm run independently in each loop. See [AV block](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrioventricular-block). |
| brady | Compare the time between complexes with sinus rhythm. | Fixed study rate 48 bpm, with one P before each QRS. |
| tachy | Compare the shorter RR intervals and visible P waves. | Fixed study rate 120 bpm, with 1:1 conduction. |
| first | Inspect the PR interval in successive cycles. | Study PR 260 ms, with every P wave conducted. |
| mobitz2 | Select Blocked P and compare the conducted PR intervals. | Study atrial rate 72 bpm, mean ventricular rate 54 bpm, constant 160 ms PR on conducted beats and a dropped ventricular response. The illustrative block is below the AV node. |
| vt | Inspect successive wide complexes. | Illustrative regular monomorphic VT at 154 bpm. The strip alone cannot establish haemodynamic status or exclude other broad-complex tachycardias. |
| vf | Follow the disorganised trace. | No repeatable QRS, coordinated ventricular motion, effective flow or heart sounds. |
| rbbb | Select early and delayed activation. | Illustrative V1 rSR′ morphology and delayed right ventricular activation. |
| lbbb | Select early and delayed activation. | Illustrative V6 morphology and delayed left ventricular activation. |

| anterior | Compare V2–V4 with the inferior leads. | Representative anterior ST elevation with inferior reciprocal depression. |
| inferior | Compare II, III and aVF with aVL. | Representative inferior ST elevation with reciprocal depression in aVL. |
| pericarditis | Inspect PR and ST, then switch to aVR. | Illustrative widespread concave ST elevation and PR depression, with opposite changes in aVR. |
| hyperk | Inspect the T wave. | Representative narrow, tall peaked T waves. |
| hypok | Inspect ST, T and U. | Representative ST depression, flattened T and prominent U waves. |

The five morphology cases use original schematic waveforms and shared sinus timing. Anterior and inferior STEMI and acute pericarditis support all twelve schematic leads, with mathematically consistent limb-lead relationships and illustrative chest-lead R/S progression. Select 12-lead to compare them while preserving the playhead. The potassium examples remain single-lead studies. Clinical pattern recognition requires full ECG and clinical context. The 3D heart illustrates underlying cycle timing and conduction; regional tissue injury, inflammation and electrolyte physiology are not mechanically simulated. See the [clinical ECG reference](https://www.msdmanuals.com/professional/cardiovascular-disorders/cardiovascular-tests-and-procedures/electrocardiography) and the individual case references in Exam tips.

See [MSD ventricular tachycardia](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/ventricular-tachycardia-vt), [ventricular fibrillation](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/ventricular-fibrillation-vf) and [bundle branch block](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/bundle-branch-block-and-fascicular-block). Both BBB examples show one schematic lead and are not diagnostic 12-lead recordings.

See the [AV block clinical reference](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrioventricular-block) and [arrhythmia overview](https://www.msdmanuals.com/professional/cardiovascular-disorders/overview-of-arrhythmias-and-conduction-disorders/overview-of-arrhythmias).

Flutter, SVT, complete block and the Phase 8 ECG examples use fixed study rates. VF has no organised rate. Practice changes the timing and trace amplitude. The flutter overlay only indicates repetitive atrial activation. The SVT overlay omits the atrial circuit. Complete block uses a separate atrial clock that can overlap ventricular activity.

Turn on Signal to see the illustrative conduction paths. In this Mobitz I example a red cross marks block at the AV node. The atria activate, but there is no associated QRS, ventricular contraction, ejection or S1/S2 pair. With AF, changing amber shading represents disorganised atrial activity. The schematic paths are teaching aids.

## Timing and scope

- The simulated timebase lives in [cycle.ts](../src/cycle.ts). Each slot has absolute timestamps in milliseconds for its electrical events and any resulting mechanical and sound events. Sinus uses six regular cycles. Mobitz I uses two groups of four atrial impulses. AF uses six unequal RR intervals with a fixed mean. The AF sequence repeats for reproducible inspection.
- The slider sets atrial rate for Mobitz I and mean ventricular rate for AF. At faster rates the simulation shortens the example delays and recovery times to keep events separate. The timing, waveform shape and motion are illustrative. Electrical activation and motion are not measured from a patient.
- ECG mode uses [sampled valve sounds](audio.md) on ventricular beats. The heart sounds lesson retains its separate valve case and sinus cycle. Each mode remembers its position when switching between an irregular strip and a valve case.
- Check the strip playhead against the Web Audio clock with `npm run test:clock -- --strips` after building the offline page. This samples 16 seconds per strip at 0.15×, 0.65× and 0.85× respectively for Mobitz I, sinus rhythm and AF.
- **Review pending.** No clinical reviewer has signed off. Test the block and resumption with a learner, verify conduction paths and sound timing with a clinician and check audio and touch interactions on real hardware. The [12-lead lesson](12-lead.md) uses a separate recording.
