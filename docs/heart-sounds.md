# Heart sounds lesson • 0.3.0

The learner should be able to locate a murmur relative to S1 and S2, name the affected valve and describe the difference from a normal beat. All three cases are original simulations using a shared illustrative sinus ECG. No patient recordings, third-party samples or patient identifiers are used. The anatomy credits and licences are in the [README](../README.md).

## Listening exercise

Start with the normal cycle. Enable sound, find S1 and S2 on the gold waveform, then select **S1–S2 · 1×**. Switch between the cases as the interval repeats. Return to **Full cycle** to include diastole. Select **Ejection**, enable **Blood flow** and toggle back to Normal to compare each valve at the same instant. Select the explanation to connect the murmur to valve motion and see the envelope. The white line marks a selected instant inside systole.

| Case ID | Listening pattern | What to look for | Clinical reading |
| --- | --- | --- | --- |
| normal | Separate S1 and S2 with a quiet interval | Compare the apex and base. Use the valve close-up to compare normal motion with either lesion. | [The First Heart Sound](https://www.ncbi.nlm.nih.gov/books/NBK333/) and [The Second Heart Sound](https://www.ncbi.nlm.nih.gov/books/NBK341/) |
| as | An ejection murmur that builds then fades | A narrower aortic orifice. Listen at the upper right sternal edge and towards the carotids. | [MSD Manual • Aortic stenosis](https://www.msdmanuals.com/professional/cardiovascular-disorders/valvular-disorders/aortic-stenosis) |
| mr | An even blowing murmur spanning systole | A gap in the mitral seal and a pink return path to the left atrium. Listen at the apex and towards the axilla. | [Clinical Methods • Systolic Murmurs](https://www.ncbi.nlm.nih.gov/books/NBK345/) |

These are classic teaching patterns. Real presentations can vary. The app does not simulate listening at different chest positions, severity, pressure gradients or associated ECG changes.

## Simulation annotations

The table gives rounded milliseconds from the left edge of the trace at 72 bpm. Each cycle spans 833 ms. The sound intervals include the decaying tails. The opening of the aortic valve overlaps the tail of S1 in this synthesis.

| Event | Start | End |
| --- | ---: | ---: |
| S1 | 298 | 407 |
| Aortic ejection | 343 | 613 |
| AS murmur | 343 | 594 |
| MR murmur | 298 | 613 |
| S2 | 613 | 703 |

The synthetic mono buffer uses 24,000 samples per second. S1 and S2 use decaying oscillators with 58 and 82 Hz fundamentals. A deterministic noise source runs through two low-pass filters whose difference provides band-limited noise. AS uses a rising and falling envelope and MR uses a brighter band with a plateau and short fades. Playback speed changes the buffer duration while retaining the oscillator frequencies. The gold trace shows the actual sample range in each display column. The explanation diagram shows the idealised murmur envelope alone. Timing comes from [cycle.ts](../src/cycle.ts) and synthesis from [sound.ts](../src/sound.ts).

## Review record

- **Engineering** • Automated checks cover phase selection, murmur boundaries, sample levels, matching playback position and explanation changes. A browser test cannot assess timbre on a phone speaker.
- **Clinical reviewer** • Unassigned. Review pending. Check the leaflet excursion, direction of flow, landmarks, timing, tone and wording against reference recordings and the clinical reading above. The mitral detail is a separate two-leaflet schematic. The atlas has incomplete atrioventricular leaflets.
- **Learner review** • Pending. Ask a learner to locate each murmur, name the valve and describe the timing without prompts. Record missed distinctions and any controls they could not find.
- **Distractors** • None in this lesson. Quiz mode is planned separately.
