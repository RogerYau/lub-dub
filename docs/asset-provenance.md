# Asset provenance and attribution

Asset provenance register updated for Phase 11, 23 December 2026. The files below are distributed within the app, documentation or standalone export. Runtime third-party notices appear in the app's Guide and in [THIRD_PARTY_NOTICES.txt](../THIRD_PARTY_NOTICES.txt). Keep them with shared copies, including the offline build.

| Asset | Origin | Changes and current terms |
| --- | --- | --- |
| [`public/heart.glb`](../public/heart.glb) | BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. [Official archive](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) | Adapted heart geometry distributed under CC BY 4.0. See the anatomy verification section below. |
| Historical anatomy screenshots in `docs/` | Z-Anatomy, Gauthier Kervyn and contributors, based on BodyParts3D from Kousaku Okubo and DBCLS. [Pinned source revision](https://github.com/Z-Anatomy/Models-of-human-anatomy/tree/bb293be456f6d2245191f37752d14ec76894740d) | Adapted heart renders retain CC BY-SA 4.0 with upstream BodyParts3D CC BY-SA 2.1 Japan credit. Individual structures isolated and centred, selected vessels trimmed, vessel walls thickened, selected meshes simplified, materials replaced. |
| [`src/tones.ts`](../src/tones.ts) | [EPHNOGRAM 1.0.0](https://physionet.org/content/ephnogram/1.0.0/), Kazemnejad, Gordany and Sameni, PhysioNet, DOI 10.13026/tjtq-5911 | Six S1/S2 clips, selected from records ECGPCG0003, ECGPCG0006 and ECGPCG0007. Filtered, tapered, compressed and normalised. Source dataset terms ODC-By 1.0. See [audio provenance](audio.md). |
| [`src/ludb.ts`](../src/ludb.ts) | [LUDB 1.0.1](https://physionet.org/content/ludb/1.0.1/), Kalyakulina et al., PhysioNet, DOI 10.13026/eegm-h675 | Record 56 only. Original 12-lead waveform data and annotations, calibration retained, demographic header fields omitted. Source dataset terms ODC-By 1.0. See [recording provenance](12-lead.md). |
| Manrope font (build output) | [Manrope Project Authors](https://github.com/googlefonts/manrope), via `@fontsource-variable/manrope` | SIL Open Font License 1.1 and original copyright. Font embedded in offline build. |
| Lucide icons (components and build output) | [Lucide](https://github.com/lucide-icons/lucide), including Feather-derived icons | ISC licence and Feather MIT notice. |
| Three.js, React, React DOM, Scheduler (build output) | [Three.js](https://github.com/mrdoob/three.js), [React](https://github.com/facebook/react) | MIT notices. Versions recorded in [package-lock.json](../package-lock.json). |
| Case waveforms, pathological sounds, valve detail models, stethoscope illustration, physiology diagrams, teaching text and quiz questions | Project implementation, with clinical references in lessons and supporting docs | Generated teaching content, including synthetic signals and modelling. The project’s independently authored original software is licensed under PolyForm Noncommercial 1.0.0. Third-party source content retains its own terms. |

## Anatomy verification and credit

### Phase 11 model

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. See the [official LSDB licence](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html), last updated 27 February 2025, and the [26 November 2026 notice](https://dbarchive.biosciencedbc.jp/update_histories/180). The notice confirms that BodyParts3D data directly obtained from the LSDB Archive are CC BY 4.0 even if model files retain old CC BY-SA 2.1 Japan header comments. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) permits reuse and modification with attribution and requires identifying changes. The model retains these terms independently of the original software's PolyForm Noncommercial 1.0.0 licence.

The source data are the direct [BodyParts3D v4.0 OBJ archive (99%)](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_BP3D_4.0_obj_99.zip). The [dependency-free extractor](../tools/extract_heart.py) maps original `FJ` element IDs to teaching structures, trims peripheral vessels, groups selected coronary and cardiac vessel branches, converts the original millimetre coordinates and assigns display materials and vertex normals. The normalisation used by the model is `x = (x_mm − 24) × 0.018`, `y = (z_mm − 1232) × 0.018` and `z = −(y_mm + 120) × 0.018`. The source atrial walls are retained, and the left and right ventricular walls are illustrative offsets (8 mm and 4 mm respectively) of the corresponding source ventricular cavities. The common model includes the eleven valve leaflets. Lub Dub generates motion and overlays from its own programming; these adaptations are for education and lack clinical validation.

The GLB contains 45 separate meshes, 116,809 triangles and 106 distinct source element IDs. It embeds the source licence, version and element IDs. See [README rebuild instructions](../README.md#rebuild-the-anatomy) for invocation and input options.

### Historical screenshots and prior source revisions

The pinned [Z-Anatomy README](https://github.com/Z-Anatomy/Models-of-human-anatomy/blob/bb293be456f6d2245191f37752d14ec76894740d/Readme.md) and [licence](https://github.com/Z-Anatomy/Models-of-human-anatomy/blob/bb293be456f6d2245191f37752d14ec76894740d/License.txt) specify the legacy attribution and share-alike terms. Retain the following credit when distributing historical versions of that model or screenshots of it.

- BodyParts3D — The Database Center for Life Science — [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/).
- Z-Anatomy — The libre 3D atlas of anatomy — [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Adaptation by Lub Dub, including extraction, vessel trimming and thickening, mesh simplification, material changes, animation and overlays. Adapted anatomy and its historical rendered images are licensed under CC BY-SA 4.0.

The prior Z-Anatomy source and screenshots retain the licence applicable at the time of adaptation. The previous atlas maintainer documented their interpretation of share-alike terms for software using the model in [upstream issue #13](https://github.com/Z-Anatomy/Models-of-human-anatomy/issues/13). This concern prompted the Phase 11 replacement with separately distributed CC BY 4.0 BodyParts3D data.

## PhysioNet sources

Both dataset pages list Open Data Commons Attribution License v1.0. Preserve the dataset name, version, authors, DOI and a link to the dataset terms. See the source-specific [EPHNOGRAM licence](https://physionet.org/content/ephnogram/view-license/1.0.0/) and [LUDB licence](https://physionet.org/content/ludb/view-license/1.0.1/). The [ODC-By licence text](https://opendatacommons.org/licenses/by/1-0/) governs database rights and may leave individual content rights, privacy and contractual rights to separate terms. The records are advertised as open access by PhysioNet. No additional content-specific clearance was established in this audit.

The [third-party notices](../THIRD_PARTY_NOTICES.txt) cite both datasets, and LUDB's original publication and standard PhysioNet citation. The EPHNOGRAM project also requests these references for research and publications using it:

- Kazemnejad, Gordany and Sameni (2021). [An open-access simultaneous electrocardiogram and phonocardiogram database](https://doi.org/10.1101/2021.05.17.444563).
- Sameni. [Open-Source Electrophysiological Toolbox (OSET)](https://github.com/alphanumericslab/OSET), v3.14.
- Pollard et al. (2026). [PhysioNet as a global platform for biomedical research](https://doi.org/10.1038/s44360-026-00096-z).

The importers verify the published file checksums and retain only the necessary data, without complete dataset archives. The LUDB example has no demographic header fields in the app. Preserve the separation between simulator-generated physiology, source ECG measurements and processed normal heart-sound excerpts in all portfolio descriptions.

## Screenshot inventory

The current screenshots `one-heart.png`, `one-stethoscope.png`, `bodyparts3d-heart.png`, `mi-territories.png`, `twelve-lead-page.png`, `mobile-layout.png` and the `ui-review-*.png` screenshots show the direct BodyParts3D-derived model under CC BY 4.0. The 18 historical PNG files listed below were captured from earlier versions of the prototype. These anatomy screenshots depict the earlier Z-Anatomy-based model and retain the corresponding CC BY-SA 4.0 terms. The current GLB has separate CC BY 4.0 provenance. The screenshots containing the recorded LUDB waveforms also require LUDB attribution. Preserve the corresponding credits with copies or crops external to this documentation.

- Anatomy/model views: `heart-explorer.png`, `teaching-panel.png`, `rhythm-strip.png`, `mitral-stenosis.png`, `mobitz-ii.png`, `tricuspid-regurgitation.png`, `ventricular-fibrillation.png`, `phase8c-split.png`, `phase8c-anterior.png`, `phase9-12lead.png`, `phase9-stethoscope.png`, `phase9-wiggers.png`, `case-library.png`.
- Recorded ECG: `12-lead.png` contains both anatomy and LUDB traces.
- Assessment UI: `practice.png`, `phase10-exam.png`, `phase10-multilead.png`, `phase10-results.png`. These illustrate simulated media and demo progress.

The source atlas archive, full ECG and PCG databases and original font binaries are absent from the tracked tree. The dependency notice text is embedded in the web and offline builds; the local Python conversion tools use optional libraries only during regeneration. The repository has no diagnosis photographs, external clinical illustrations, user uploads or patient names identified in this audit.

## Follow-up

The original software uses the source-available PolyForm Noncommercial 1.0.0 licence. The current model is adapted directly from BodyParts3D under CC BY 4.0. The release has passed local engineering verification. Preserve source, extraction provenance and attribution in every distributed build. If the GLB is shared on its own, provide this licence and credit information alongside it. Confirm the scope of source dataset content rights when distributing beyond the assumptions documented here. Clinical and learner evaluation are separate from the asset-source audit.


### Teaching section · v1.0.1

The original GLB and its attribution are unchanged. The renderer uses a bevel around the left ventricular papillary base and local cutaway windows at the aortic root, tricuspid orifice and caval junctions. These illustrative windows remove overlapping walls from the separate atlas solids. The atrial colour blends into the venae cavae at the junctions. The section follows the original tissue coordinates while the meshes deform. The valve meshes include the chordae, whose insertion regions share the appropriate ventricle's displacement field. The simplified leaflet and cord animation is illustrative and does not calculate pressure or tensile forces.

### Vessel junctions and tricuspid section · v1.0.2

The bundled BodyParts3D GLB is unchanged. In the renderer, neighbouring vessel meshes taper to matching elliptical profiles at the ascending and descending sides of the arch and at the caval attachments. The overlapping thoracic segment is shortened for the teaching display. A local section exposes the tricuspid apparatus while retaining the septum. The section also opens the ascending aorta, its junction with the arch and the overlapping pulmonary vessel ends. These are illustrative adaptations in heart-local coordinates and retain the BodyParts3D attribution and CC BY 4.0 terms above.

### Atrioventricular valve motion and section · v1.0.3

The original atlas file is unchanged. The renderer treats the mitral and tricuspid surfaces as open at rest and uses illustrative closing shapes fitted to each inlet. Both mitral leaflets move towards a shared seam. A warmer posterior leaflet and a slightly lower camera angle help distinguish the two surfaces. The cutaway bevel follows the cord bundles in the original mesh coordinates, so its boundary stays on the same tissue throughout the cycle. The caval junctions use the same trimming in the exterior and cutaway. Sectioned tissue can still show exposed edges, particularly at oblique angles. The ascending segment slightly overlaps the arch at the seam and the two meshes share a radial shading transition. These adaptations illustrate the cycle and do not model pressure, contact forces or patient-specific valve mechanics.

### Tricuspid motion and sectioned vessels · v1.0.4

The renderer moves the three BodyParts3D tricuspid leaflets towards shared edges in a local valve plane. The teaching section retains more of the septal muscle and cord insertions. The arch window curves around the branch origins. A procedural rim follows the intersection of the pulmonary trunk mesh with an oblique plane, with a shaded recess to conceal the overlapping branch ends. This lining is illustrative. These display adaptations use the BodyParts3D credit and licence above. The distributed GLB is unchanged.

### Pulmonary cutaway · v1.0.5

The teaching section hides the pulmonary trunk along with the near wall and trims the overlapping branch ends. The procedural rim introduced in v1.0.4 has been removed. The exterior uses the original BodyParts3D trunk mesh. The GLB, credit and licence are unchanged.

### Pulmonary artery junction · v1.0.6

The cutaway clips the two pulmonary branches at a shared depth and retains more of the right artery behind the arch. This is a display adjustment to the credited BodyParts3D geometry. The distributed GLB is unchanged.
