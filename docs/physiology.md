# Interactive physiology · 0.12.0

## Virtual stethoscope

In Heart sounds, select **Stethoscope** and choose one of five anterior chest positions. The schematic locates the aortic and pulmonary areas, Erb's point, tricuspid area and apex from the patient's perspective. Overview uses the original mix. The teaching signal uses relative gains for each sound and murmur; the displayed waveform is drawn from the actual generated audio. It does not simulate chest-wall acoustics, radiation distance or listener-specific volume.

Try mitral regurgitation at the apex and then select sustained handgrip. Try tricuspid regurgitation at the lower left sternal border during inspiration. Valsalva represents the maintained strain phase. Selected examples illustrate a qualitative increase or decrease in intensity with short mechanism explanations. Other examples do not change. Timing, split intervals, blood flow and cardiac motion remain illustrative and fixed for the manoeuvre. These are simulated comparisons, not instructions to perform manoeuvres on a patient.

Clinical reading: [cardiac auscultation](https://www.msdmanuals.com/professional/cardiovascular-disorders/approach-to-the-cardiac-patient/cardiac-auscultation), [manoeuvre effects](https://www.msdmanuals.com/professional/multimedia/table/maneuvers-that-aid-in-diagnosis-of-murmurs).

## Wiggers diagram

From **Physiology**, follow the normal left-heart reference at the current simulation rate. The pressure curves are relative drawing coordinates for the aorta, left ventricle and left atrium. The ventricular volume curve uses a relative scale. The schematic includes aortic valve opening and closure, mitral valve opening and closure, the ECG and S1/S2. Four valve landmarks align with the normal cycle clock. Selecting a landmark pauses the cursor; the play and sound controls use the explorer's audio source. Relative pressure crosses at each valve event and ventricular volume is constant through both isovolumetric intervals.

The diagram teaches normal sinus physiology even when a pathological heart sound is selected. It does not calculate pressures, volumes, ejection fraction or patient haemodynamics. Clinical reference: [Physiology, Cardiac Cycle](https://www.ncbi.nlm.nih.gov/books/NBK459327/).

## Compare sounds

Select a pathological heart sound and open **Compare sounds**. Both normal and case PCM traces use the same rate, speed, relative waveform scale and landmarks. Choose which audio mix to hear. The shared clock ensures that switching the audio source preserves position and never overlaps two sources. Closing the panel restores the case audio. The comparison uses the current listening site and manoeuvre selection and displays the actual generated PCM.

These tools cover single-cycle heart sound lessons. Independent clinical review and listening validation remain pending.
