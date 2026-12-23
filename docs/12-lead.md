# Dedicated 12-lead teaching page

The simulated screen uses a shared 2.5-second window and the existing case timing, with distinct schematic limb and chest lead projections. Clicking a lead enlarges it within the page; **All leads** restores the matrix. The recorded ECG uses the original calibrated source waveform. Simulated amplitude and morphology remain qualitative and are not diagnostic.

References: [MSD Manual ECG lead vectors](https://www.msdmanuals.com/professional/cardiovascular-disorders/cardiovascular-tests-and-procedures/electrocardiography), [RBBB](https://litfl.com/right-bundle-branch-block-rbbb-ecg-library/), [LBBB](https://litfl.com/left-bundle-branch-block-lbbb-ecg-library/), [atrial flutter](https://litfl.com/atrial-flutter-ecg-library/).

## Recorded 12-lead ECG · source example

**Case ludb-56** · Sinus rhythm, as labelled in the source. Learn to follow a single electrical event across simultaneous leads and identify the annotated P, QRS and T wave boundaries. This is an educational example with no independent clinical validation.

## Compare two leads

Open **12-lead** to enter the dedicated page with the current or last selected simulated ECG. The rhythm/source selector offers all nineteen simulated cases and the recorded sinus ECG. The recorded example is also available from Cases or the **Recorded 12-lead** button. The example opens at lead II’s third annotated QRS peak, sample 1665 (3.330 seconds). Select V1 and then V6. Observe the voltage at the same source sample. Zoom changes the time window. Choose **All leads** to return to the matrix. On a keyboard, Tab to a lead, press Enter to enlarge it and press Escape to return. Expand ECG hides the model for more space. The app’s fullscreen control is available where supported.

All panels use the same 2.5-second window in the matrix. The panel order resembles a clinical printout, but successive columns do not represent successive times. The gold lines mark the same instant in all 12 channels. The overview always shows the selected lead for all 10 seconds. Scrub it or drag the enlarged trace. With the timeline focused, left and right move one sample. Previous and next jump between annotated peaks.

The wave buttons jump to the nearest annotated peak of that type in the selected lead. Individual leads can have different annotations. Focus view shades the annotated extent of the wave at the cursor. The anatomical overlay always uses lead II to keep one stable reference. The model rests outside its annotated range. Neither anatomical motion nor conduction paths are observations from the source. The example contains no heart sounds. It plays once and stops.

## Simulated 12-lead views

Anterior STEMI, inferior STEMI and acute pericarditis now have synchronized schematic 12-lead views in their own lessons. Select **12-lead** from one of these rhythm lessons to compare the same beat at the same position in the twelve standard leads. The traces have a common schematic scale and the limb leads obey the standard linear relationships. Their waveforms illustrate regional ST elevation and reciprocal depression, or the widespread changes and PR depression in the pericarditis example. Select a lead name to focus its rhythm strip, or scrub any trace to move the shared cursor. The simulation does not estimate diagnostic voltage thresholds or patient-specific injury.

The recorded example remains a separate lesson with original measured signals and calibration. See [ECG lessons](ecg-rhythms.md) for the simulated morphology and sources.

## Source and calibration

- Contains information from [Lobachevsky University Electrocardiography Database 1.0.1](https://physionet.org/content/ludb/1.0.1/), Kalyakulina et al., PhysioNet, [DOI 10.13026/eegm-h675](https://doi.org/10.13026/eegm-h675), available under the [Open Data Commons Attribution License 1.0](https://physionet.org/content/ludb/1.0.1/LICENSE.txt). The source signals and annotations retain their own licence. See also [the original paper](https://doi.org/10.1109/ACCESS.2020.3029211) and [PhysioNet platform citation](https://doi.org/10.1038/s44360-026-00096-z).
- The database documents the Schiller Cardiovit AT-101 acquisition system. Its [specification](https://www.fs-medizintechnik.at/wp-content/uploads/pdf/prod/AT-101.pdf) describes simultaneous recording. The [source header](https://physionet.org/files/ludb/1.0.1/data/56.hea) defines one interleaved 12-channel file with a common rate of 500 Hz, 5,000 frames, no per-channel skew and separate ADC gains and baselines. Each of the 12 leads has 30 source wave annotations.
- Source data is packaged as the unaltered 16-bit little-endian waveform in Base64, lead names, scale factors and annotation triples. Demographic header fields are omitted. No filtering, resampling, reconstruction of missing leads or interpolation of beat annotations is performed. At each sample, mV equals (digital value − baseline) / gain. Index zero is time zero. The final sample is at 9.998 s.
- The display follows [standard grid proportions](https://www.ncbi.nlm.nih.gov/books/NBK549803/). At 25 mm/s and 10 mm/mV, one grid unit represents 20 samples (40 ms) horizontally and 0.1 mV vertically. The graph fits the screen, so a physical ruler will not measure actual millimetres. The [wave explanations](https://www.msdmanuals.com/professional/multimedia/image/electrocardiography-ecg-waves) are teaching summaries. Playback rate changes wall-clock duration only.
- The [importer](../tools/import_ludb.py) checks all 14 source files against [PhysioNet’s manifest](https://physionet.org/files/ludb/1.0.1/SHA256SUMS.txt). For a local rebuild, place the manifest and all fourteen files named 56.* from the data directory together in one folder. Install wfdb 6.3.0 in an isolated Python environment and run `python tools/import_ludb.py /path/to/folder`. The application itself needs no Python or network connection.
- **Technical checks.** The tests reconstruct 56.dat from the 60,000 values and compare its SHA-256 with the published digest. They check all 5,000 sample positions, every channel’s voltage conversion, annotated navigation, page boundaries, screen grid proportions and playback stopping at the end.
- **Review pending.** Ask a clinician to check wave explanations, reference timing and schematic motion. Ask a learner to compare V1 with V6 and return to the matrix at the same sample. Confirm real-device touch and keyboard behaviour before release. There are no assessment questions in this lesson.
