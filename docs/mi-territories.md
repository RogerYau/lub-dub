# MI territories and cardiac motion review · v0.15.0

The MI atlas links conventional STEMI localisation patterns to approximate myocardial regions on the BodyParts3D heart. Choose **MI** in the header (or the compact MI control in landscape), select a region, then drag or rotate the heart to inspect it. The view automatically faces the territory and uses the cutaway for septal teaching. The MI atlas is a standalone learning page at `#mi`. Bright gold marks the approximate myocardium, cyan highlights candidate coronary arteries or their available parent vessels, and other myocardium is dimmed for contrast. Gold ECG tiles indicate potential ST elevation and blue tiles potential reciprocal depression. Selecting a lead describes its relationship to the highlighted region. The anterior and inferior examples link to the dedicated simultaneous 12-lead page. The septal cutaway uses a common section plane; choose Exterior to follow the full coronary supply on the surface.

![Anterior MI territory and highlighted coronary artery](mi-territories.png)

| Territory | Conventional leads | Common coronary association |
| --- | --- | --- |
| Septal / anteroseptal | V1, V2 | LAD septal branches |
| Anterior | V2–V4 | LAD |
| Lateral | I, aVL, V5–V6 | LCx, obtuse marginal or LAD diagonal branches |
| Inferior | II, III, aVF | RCA or LCx |
| Posterior | V7–V9; reciprocal V1–V3 | RCA or LCx |
| Right ventricular | V3R, V4R | Proximal RCA |

The 12-lead tiles are stylised ST-direction diagrams. They share a generic QRS and are uncalibrated. They do not model patient-specific amplitude, coronary dominance, injury depth, ECG thresholds or infarct size. Coronary supply and electrode views overlap. The schematic septal view is an exam-oriented convention rather than a patient-specific anatomical localisation. The atlas is distinct from the existing simulated anterior and inferior STEMI tracings. Geometry highlights use model-space weights on the ventricular mesh; no external artwork was incorporated.

## Animation review

- S1 corresponds to AV closure and the onset of ventricular tension. Motion starts subtly during isovolumetric contraction, then ventricular shortening increases during ejection. The independent Wiggers volume remains constant during the isovolumetric phases.
- S2 starts at outflow closure. Relaxation precedes AV opening, then ventricular deformation releases during filling. Split-S2 examples use a separate pulmonary closing time, delayed right ventricular relaxation and delayed tricuspid opening, including at fast study rates.
- Atrial contraction occurs in late diastole and relaxes early in ventricular systole. The ECG strip follows the actual P wave timing, and pauses after nonconducted impulses retain an open filling state without triggering another ventricular contraction.
- Both caval veins track the right atrial movement only near their attachments and are stationary distally. Pulmonary veins taper into left atrial motion. Proximal great-artery expansion follows ejection; arch branches stay fixed. Papillary muscle deformation follows its ventricle and AV leaflet tips move toward the respective ventricular cavity during opening. Mitral stenosis reaches the restricted excursion at the opening snap; regurgitant valves retain an illustrative deficient seal independent of the changing reverse-flow envelope.
- Flow routes include both venae cavae and are aligned to the direct model. Right ventricular filling markers follow the independent tricuspid state. In the electrical view, atrial flutter avoids a misleading sinus activation route, and hidden conduction branches suppress their moving impulse markers.
- The recorded example uses lead II annotations as a common reference, including filling before the first annotated QRS. It remains an illustrative mechanical reconstruction.

All motion is qualitative, with simplified chamber deformation and valve excursions. The model does not solve ventricular pressure, leaflet fluid dynamics or tissue strain. It awaits independent clinical review.

## Clinical references

- [OpenStax cardiac cycle](https://openstax.org/books/anatomy-and-physiology/pages/19-3-cardiac-cycle)
- [Anterior MI and LAD distribution](https://litfl.com/anterior-myocardial-infarction-ecg-library/)
- [Lateral STEMI](https://litfl.com/lateral-stemi-ecg-library/)
- [Inferior STEMI](https://litfl.com/inferior-stemi-ecg-library/)
- [Posterior MI](https://litfl.com/posterior-myocardial-infarction-ecg-library/)
- [Right ventricular infarction](https://litfl.com/right-ventricular-infarction-ecg-library/)
- [ECG lead positioning](https://litfl.com/ecg-lead-positioning/)

The rendered model is adapted from BodyParts3D, © The Database Center for Life Science, under CC BY 4.0. See [asset provenance](asset-provenance.md).
