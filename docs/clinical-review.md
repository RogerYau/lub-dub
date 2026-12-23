# Clinical content review · Phase 11

**Status: AI-assisted reference check complete for this register; independent clinician and learner review pending.**

Scope is all 34 teaching entries (33 simulated cases and one recorded ECG) and the 80 assessment items in `src/questions.ts`. The review considered the learner-facing teaching cards, lesson/rhythm guides, answer key and distractors, timing events and the intended interpretation of the generated media. The reference links below were consulted during this audit. Findings refer to educational consistency with the references, not clinical validation of the synthetic sounds, electrical waveforms, anatomy, or motion. No independent clinician participated, no learner study was conducted and no diagnostic performance was measured.

## Reference set

- **A** — [MSD Manual Professional, Cardiac auscultation](https://www.msdmanuals.com/professional/cardiovascular-disorders/approach-to-the-cardiac-patient/cardiac-auscultation)
- **B** — [MSD Manual Professional, AV block](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrioventricular-block) and [LITFL, ECG conduction blocks](https://litfl.com/ecg-conduction-block-ecg-library/)
- **C** — [LITFL, ECG Library](https://litfl.com/ecg-library/)
- **D** — [MSD Manual Professional, atrial fibrillation](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrial-fibrillation)
- **E** — [MSD Manual Professional, atrial flutter](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrial-flutter)
- **F** — [MSD Manual Professional, ventricular tachycardia](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/ventricular-tachycardia-vt)
- **G** — [MSD Manual Professional, ventricular fibrillation](https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/ventricular-fibrillation-vf)
- **H** — [LITFL, anterior myocardial infarction](https://litfl.com/anterior-myocardial-infarction-ecg-library/)
- **I** — [LITFL, inferior STEMI](https://litfl.com/inferior-stemi-ecg-library/)
- **J** — [LITFL, pericarditis](https://litfl.com/pericarditis-ecg-library/)
- **K** — [LITFL, hyperkalaemia](https://litfl.com/hyperkalaemia-ecg-library/)
- **L** — [LITFL, hypokalaemia](https://litfl.com/hypokalaemia-ecg-library/)
- **M** — [PhysioNet, LUDB 1.0.1](https://physionet.org/content/ludb/1.0.1/)

## Case register

Each row remains pending independent review. The item IDs identify the assessment coverage and preserve a route to the exact wording, options and explanations in source. The key is the first option in source, independently shuffled for presentation.

| Case ID | Bank items | Reference | AI reference-check finding and review focus |
| --- | --- | --- | --- |
| normal | pair | A | Classic S1/S2 timing and quiet intervals. Verify realism and audibility of both sounds. |
| as | ejection, carotids, osce_systolic_shape | A | Ejection timing, shape and carotid radiation consistent with classic presentation. Verify audio contour and avoid inferring severity. |
| mr | systolic, osce_pan, osce_apex | A | Classic sustained systolic apical murmur and axillary radiation. Clinical variation is acknowledged. Verify audibility and independence from site mix. |
| ar | diastolic, leak, osce_diastolic, osce_ar_position | A | Reverse flow in diastole, fading contour, left sternal site and forward position. Verify synthetic contour and audio. |
| ms | mitral_filling, mitral_flow, osce_snap, osce_ms_bell | A | Opening snap and low diastolic rumble associated with mobile stenotic valve; lesson clarified conditional snap. Verify snap/rumble balance. |
| tr | tr_location, tr_flow | A | Systolic backward right-sided flow and inspiratory augmentation consistent. Site response is a simplified teaching mix; verify listener interpretation. |
| ps | ps_location, ps_flow | A | Systolic right-sided outflow obstruction and upper left sternal location consistent. Verify sound and simulated flow. |
| s3 | s3_timing, s3_mechanism, osce_gallop | A | Early rapid filling and low-frequency sound consistent; added pitch to timing prompt to distinguish opening snap. Verify auditory discrimination. |
| s4 | s4_timing, s4_mechanism, osce_presystolic | A | Late atrial filling against reduced compliance. Verify presystolic timing and sound distinction. |
| split | split_concept_1, split_concept_2 | A | A2 precedes P2 in physiological inspiratory splitting. Static example cannot demonstrate respiration. Concept questions supply clinical findings. |
| fixedsplit | fixedsplit_concept_1, fixedsplit_concept_2 | A | Classic ASD association and persistence across breathing. Only a wider snapshot is generated; no shunt anatomy or respiratory variation. |
| mvp | mvp_concept_1, mvp_concept_2 | A | Systolic click and later murmur, with earlier click on standing. Removed overlapping distractor about timing after S1. Postural response is conceptual. |
| pda | pda_concept_1, pda_concept_2, osce_continuous | A | Continuous flow across S2, machinery character and typical location consistent. Diagram and sound schematic; verify continuous timing. |
| rub | rub_concept_1, rub_concept_2 | A | Superficial variable components and forward position consistent. Three-component loop is illustrative; verify recognisability. |
| sinus | regular, interval_rate | C | Sinus P–QRS relation and rate measurement from RR. Verify grid/scale and interpretation across variants. |
| brady | slow_sinus, slow_mechanism | C | Slow sinus impulse formation with conduction preserved. Check rate variants and exercise wording. |
| tachy | fast_sinus, fast_mechanism | C | Sinus activation at increased rate with fever as possible driver. Check P-wave identification at faster variants. |
| first | long_pr, first_mechanism, interval_pr | B | PR >200 ms with one-to-one conduction. Generated PR is 260–300 ms across variants, within keyed range. |
| mobitz | grouped, pause | B | Classic Wenckebach sequence repeated over four atrial slots. Atypical real-world sequences beyond scope. |
| mobitz2 | dropped_fixed, mobitz_two_mechanism, exam_dropped | B | Regular atrial timing with stable conducted PRs around an isolated drop. 2:1 AV block caveat retained. Verify P visibility during pause. |
| af | irregular, exam_irregular | D | No distinct sinus P with irregular ventricular intervals. Generated interval sequence repeats; assess whether visible segment adequately illustrates recognition. |
| flutter | saw, pulse | E | 4:1 conduction consistent with approximate 300/75 atrial/ventricular rates. Verify flutter waves obscured by QRS and actual count. |
| svt | rapid | C | Regular narrow tachycardia, indistinct P; exact mechanism remains unspecified. Verify morphology and clinical caveats. |
| complete | escape, exam_block | B | Independent regular atrial and escape clocks; no consistent conducted PR. Review enough strip duration to appreciate dissociation. |
| vt | vt_pattern, vt_mechanism | F | Regular repetitive wide ventricular complexes and possible pulse status retained. Clinical differential includes SVT with aberrancy; motion cannot determine haemodynamics. |
| vf | vf_pattern, vf_circulation | G | Chaotic trace, absence of effective pumping. Clarified interval measurement wording. Clinical artefact and emergency context acknowledged. |
| rbbb | rbbb_morphology, rbbb_activation, interval_qrs | B | Delayed right ventricular activation; clinical clues via V1 and lateral leads. Guide aligned threshold to adult QRS ≥120 ms. Verify generated lead appearances and measurement. |
| lbbb | lbbb_morphology, lbbb_activation, exam_bundles | B | Delayed left ventricular activation; clinical V1 and lateral features consistent. Guide aligned threshold to adult QRS ≥120 ms. Verify generated lead appearances. |
| anterior | anterior_concept_1, anterior_concept_2, exam_anterior | H | V2–V4 elevation and potential inferior reciprocal changes. Leads schematic, amplitudes uncalibrated; review clinical context and localization items. |
| inferior | inferior_concept_1, inferior_concept_2, exam_inferior | I | II/III/aVF elevation and potential reciprocal aVL depression. Clinical evaluation and full tracing needed. |
| pericarditis | pericarditis_concept_1, pericarditis_concept_2, exam_pericardium | J | Widespread ST/PR changes and positional pleuritic symptoms consistent; overlap with acute MI acknowledged. Verify morphology and medical caveats. |
| hyperk | hyperk_concept_1, hyperk_concept_2 | K | Peaked T waves with possible conduction effects. Questions give measured potassium; waveform cannot determine concentration or severity. |
| hypok | hypok_concept_1, hypok_concept_2 | L | Flattened T, U waves and apparent QT prolongation with T–U fusion consistent. Questions give measured potassium; verify U-wave visibility. |
| record | No scored bank item | M | Real simultaneous LUDB 1.0.1 record 56 at 500 Hz, annotation and calibration provenance documented. The wave annotations are not diagnoses or measurements of mechanical motion. |

## Changes and remaining gates

- Audio-only item wording now identifies the simulated sound as such. Explicitly reference low pitch in the S3 question, qualify mobile-leaflet opening snap in the mitral stenosis lesson, and refine the MVP distractor.
- Standardise the teaching manual URL host to the verified MSD host and link late-added sound topics directly to the auscultation reference. Clarify why VF intervals cannot be measured and align the bundle branch guide to the adult 120 ms threshold.
- Generated cardiac cycles use a shared deterministic timing model; the geometry depicts illustrative chamber shape, valve movement, flow and electrical activation rather than patient-specific mechanics. The printed ECG examples and morphology-specific lead examples are different from validated diagnostic recordings. Neither sound strength nor motion permits inference of haemodynamic severity. A recorded ECG likewise does not measure pressure, flow, contraction or valve movement.
- Independent clinician review should complete the register by reviewing every teaching card, actual audio/trace/movie and keyed item across variants, flagging disagreements and documenting disposition. Independent learner review should assess recognisability, ambiguity and difficulty without exposed labels, including OSCE sound-only items and lead/interval interpretation. Both gates remain open. No sign-off or approval is implied by these reference checks.
