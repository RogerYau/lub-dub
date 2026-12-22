# Heart sound audio · 0.11.0

The teaching signal combines short recorded heart sounds with an illustrative clock and generated murmurs. It is a simulation. The source recordings are from healthy volunteers. Pathological murmurs, the mitral opening snap, extra S3/S4 sounds, split A2/P2 components, MVP click and friction rub are generated. Headphones help resolve low frequencies.

## Source and rights

Contains information from [EPHNOGRAM 1.0.0](https://physionet.org/content/ephnogram/1.0.0/) available under the [Open Data Commons Attribution License 1.0](https://physionet.org/content/ephnogram/1.0.0/LICENSE.txt). Retain the notice in [THIRD_PARTY_NOTICES.txt](../THIRD_PARTY_NOTICES.txt) with redistributed builds.

Kazemnejad A, Gordany P and Sameni R (2021). *EPHNOGRAM: A Simultaneous Electrocardiogram and Phonocardiogram Database*, version 1.0.0, PhysioNet. [DOI 10.13026/tjtq-5911](https://doi.org/10.13026/tjtq-5911).

| WFDB record | Use | S1 start, seconds | S2 start, seconds |
| --- | --- | ---: | ---: |
| ECGPCG0003 | Explorer | 22.512 | 22.765 |
| ECGPCG0006 | Practice A | 20.061 | 20.362 |
| ECGPCG0007 | Practice B | 10.985 | 11.281 |

All three are seated resting recordings. These are project-selected candidate S1 and S2 windows based on acoustic energy relative to ECG peaks. The dataset authors did not supply these labels. Confirm the selections, sound quality and teaching interpretation with a clinical reviewer.

## Reproduce the samples

Download the six corresponding .dat and .hea files from the [WFDB folder](https://physionet.org/content/ephnogram/1.0.0/WFDB/) and the top-level SHA256SUMS.txt into one local folder. In a Python environment with NumPy and SciPy installed run `python tools/import_sounds.py /path/to/folder`. This verifies the file hashes and channel layout before regenerating [tones.ts](../src/tones.ts). Only the short PCG clips ship with the app.

The 8 kHz PCG channel is band-pass filtered at 43–460 Hz with additional emphasis at 90–260 and 148–340 Hz. S1 spans 107 ms and S2 spans 88 ms. Each excerpt receives a Tukey taper, soft compression and peak normalisation before signed 16-bit encoding.

## Playback and interpretation

[The renderer](../src/sound.ts) interpolates to a 24 kHz mono buffer. Each impulse fits its timed event window. Fast beats can shorten the tail. Slowing playback spaces the samples farther apart while preserving their pitch. Seeded noise through resonant filters models turbulence. AS has a rise and fall, MR a plateau and AR a decaying tail that wraps around the displayed time origin. MS uses a separate opening snap and low-frequency diastolic noise with presystolic accentuation. TR and PS use systolic envelopes with separate filter parameters. S3 and S4 use short low-frequency decaying impulses (approximately 46 Hz and 36 Hz in the study examples). VF has no discrete valve sound events. Each practice variant changes the noise and the underlying recording.

The sound waveform shows rendered samples. The explanation diagram shows the idealised envelope. Audio level and flow markers carry no quantitative information about severity. See [lesson notes](heart-sounds.md) for clinical references and review requirements.
