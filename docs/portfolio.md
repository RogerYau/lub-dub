# Lub Dub · project case study

Lub Dub is an interactive cardiovascular anatomy and physiology prototype for learners studying auscultation and electrocardiography. It places anatomical motion, electric signals, flow and heart sounds on one time axis, so a learner can pause and inspect the same event across representations.

![Aortic stenosis lesson, with the BodyParts3D heart, ECG and phonocardiogram aligned](bodyparts3d-heart.png)

## Learning experience

The project began with a normal cardiac cycle and valve comparison. It grew into 34 lessons (14 heart-sound examples, 19 simulated ECG rhythms and morphologies, and one recorded sinus ECG). Learners can compare conditions, explore listening positions and manoeuvres, examine simultaneous 12-lead patterns and review the normal cardiac cycle with an interactive Wiggers diagram.

| Learning task | What the prototype makes possible |
| --- | --- |
| Link sound to anatomy | Pause on S1 or S2, inspect valve motion, loop the sound and trace, and compare the selected condition with normal. |
| Recognise a rhythm | Scrub a multi-beat strip, inspect conducted and blocked impulses, and read the ECG and underlying phase together. |
| Compare simultaneous leads | Focus an individual simulated lead or the recorded ECG, keeping the same time cursor across leads. |
| Test recognition | Use immediate-feedback practice or a timed, filtered examination from the 80-question bank. Review incorrect answers and inspect the relevant lesson. |

![Virtual stethoscope, listening positions and manoeuvres](phase9-stethoscope.png)

![Interactive Wiggers diagram with the common time cursor](phase9-wiggers.png)

![Exam question showing twelve simulated ECG leads](phase10-multilead.png)

The added MI localisation atlas highlights six conventional cardiac regions, explains their likely coronary supply and links representative ST changes to the standard, posterior and right-sided ECG leads.

![MI localisation with the anterior wall, coronary artery and corresponding lead patterns](mi-territories.png)

## Engineering design

React and TypeScript provide the interface, Three.js renders the anatomical model, and Web Audio plays the sound signal. A single time-based simulation in [`cycle.ts`](../src/cycle.ts) supplies cardiac event timings, propagation and mechanical state. [`clock.ts`](../src/clock.ts) uses the scheduled audio clock while listening and monotonic time while muted. The drawing and audio layers evaluate the current time, supporting reverse seeking and speed changes. The model is assembled from individually addressable cardiovascular meshes supplied directly by BodyParts3D, with adaptations for teaching. The simplified 2D chamber diagram provides a fallback when WebGL is unavailable.

The recorded ECG has its original 500 Hz sample clock, calibration and per-lead annotations. The exam layer uses stable question IDs and separate assessment variants. Browser-local progress supports revision without an account. Vite produces both a static site and a single offline HTML file containing model, fonts, code and credits.

```mermaid
flowchart TD
  A[Playback and study controls] --> B[Clock and cursor]
  B --> C[Simulated event timing]
  B --> D[Recorded sample index]
  C --> E[3D heart / 2D fallback]
  C --> F[ECG, Wiggers and flow]
  C --> G[Audio and sound waveform]
  D --> H[Recorded leads and annotations]
  D --> E
  I[Practice and exams] --> C
  I --> J[Local progress]
```

## Technical evidence and remaining work

The Phase 10 verification record documents 69 passing Node tests and a passing production build and standalone Chrome browser suite. Earlier checks also covered three browser engines, sampled keyboard and accessibility behaviour, WebGL failure and scheduled audio clock drift. See the [verification record](verification.md) for precise scope and dates.

This is an educational prototype with simulated physiology, ECG morphology and generated pathological sounds. Its conceptual timing and visual comparisons still require independent clinical review. Physical mobile hardware performance, acoustic playback quality, screen-reader use and unaided learner evaluation remain outstanding. The automated accessibility and clock checks are limited to their tested configurations. The recorded ECG and short S1/S2 source samples come from public research datasets. Clinical interpretation and diagnostic use are outside the intended scope.

The [README](../README.md#run) includes instructions to run the project locally. The [asset provenance register](asset-provenance.md) records the atlas, recordings, fonts, icons, source terms, transformations and screenshot rights. Original software is licensed under PolyForm Noncommercial 1.0.0. The current anatomy model is distributed under CC BY 4.0, and the historical model-derived screenshots in this case study retain CC BY-SA 4.0. The [public prototype](https://rogeryau.github.io/lub-dub/) uses GitHub Pages.
