# Lub Dub · One heartbeat, three ways to learn

**Dr Roger Yau** · NHS-trained doctor and creator · Medical education and software development · v1.0.0

[Explore the live app](https://rogeryau.github.io/lub-dub/) · [Browse the code](https://github.com/RogerYau/lub-dub/tree/v1.0.0) · [Release notes](release-1.0.md)

## The question behind the project

When a learner hears a murmur between S1 and S2, can they see what the valve is doing at that instant? I built Lub Dub because a sound clip, a static ECG and a diagram each explain part of the story. I wanted a learner to pause all three together.

![Aortic stenosis with timing landmarks and the active explanation](one-heart.png)

## A lesson in synchronisation

I started with a normal heartbeat and a valve comparison. In the aortic stenosis lesson, you can loop the interval between S1 and S2, slow playback and inspect the valve during ejection. Open the virtual stethoscope and move between listening sites. The waveform changes with the sound mix while the heart stays at the same point in the cycle.

My role combined defining the learning tasks, designing the interface, directing AI-assisted development and testing the result. I kept the project free to use, with a standalone build for offline revision and local progress storage.

## Learning experience

The first release includes 34 lessons (14 heart-sound examples, 19 simulated ECG rhythms and morphologies, and one recorded sinus ECG). Learners can compare conditions, explore listening positions and manoeuvres, examine simultaneous 12-lead patterns and review the normal cardiac cycle with an interactive Wiggers diagram.

| Learning task | How it works |
| --- | --- |
| Link sound to anatomy | Pause on S1 or S2, inspect valve motion, loop the sound and trace, and compare the selected condition with normal. |
| Recognise a rhythm | Scrub a multi-beat strip, inspect conducted and blocked impulses, and read the ECG and underlying phase together. |
| Compare simultaneous leads | Focus an individual simulated lead or the recorded ECG, keeping the same time cursor across leads. |
| Test recognition | Use immediate-feedback practice or a timed, filtered examination from the 80-question bank. Review incorrect answers and inspect the relevant lesson. |

![Virtual stethoscope, listening positions and manoeuvres](one-stethoscope.png)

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

## What testing changed

A split-screen desktop window exposed a failure that phone and desktop presets had missed. Teaching buttons stretched into tall columns and pushed the explanation out of view. I moved the stacking rule into the teaching component and added checks that resize the same session through 14 window sizes. The tests now measure the buttons and reading area as well as the outside of the page. [Responsive review](ui-ux-review.md)

Testing on my iPhone also exposed a sound activation problem. Moving audio activation into a deliberate tap and handling interruptions restored sound on the reported device. Testing on physical hardware remains valuable because browser emulation cannot confirm speaker output.

## Evidence and limits

Version 1.0 ships 34 lessons and 80 questions. The 81 automated unit tests and browser checks cover timing, navigation, assessment and layout. These are engineering results. A [separate AI-assisted clinical audit](clinical-review-v1.md) identified seven corrections. Independent clinician review of the sounds, waveforms and anatomy, and learner testing of recognition and retention, remain the next priorities.

The [README](../README.md#run) includes instructions to run the project locally. The [asset provenance register](asset-provenance.md) records the atlas, recordings, fonts, icons, source terms, transformations and screenshot rights. Original software is licensed under PolyForm Noncommercial 1.0.0. The current anatomy model is distributed under CC BY 4.0, and the historical model-derived screenshots in this case study retain CC BY-SA 4.0. The [live app](https://rogeryau.github.io/lub-dub/) uses GitHub Pages.
