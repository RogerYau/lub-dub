import { standardLeads, type Lesion, type Rhythm } from "./cycle.ts";
import type { Listening } from "./listening.ts";
export type Topic = "sounds" | "ecg";
export type Case = Lesion | Rhythm;
export type Question = {
  topic: Topic;
  example: Case;
  prompt: string;
  options: string[];
  why: string;
  compare: string;
  kind: "Identify" | "Case" | "Mechanism";
  presentation?: "audio" | "strip" | "clinical";
  leads?: string[];
  displayBeats?: 1 | 2;
  listening?: Listening;
  skill?: string;
  source?: { title: string; url: string };
};
const sounds = [
  "Normal S1 and S2",
  "Aortic stenosis",
  "Mitral regurgitation",
  "Aortic regurgitation",
  "Mitral stenosis",
];
const rhythms = [
  "Sinus rhythm",
  "Atrial fibrillation",
  "Mobitz I",
  "Atrial flutter",
  "Regular narrow-complex SVT",
  "Complete heart block",
  "Sinus bradycardia",
  "Sinus tachycardia",
  "First-degree AV block",
  "Mobitz II",
];
// Keep the key independent of the shuffled presentation order.
function identify(
  topic: Topic,
  example: Case,
  choices: number[],
  why: string,
  compare: string,
): Question {
  const audio = topic === "sounds";
  return {
    topic,
    example,
    kind: "Identify",
    prompt: audio
      ? "Which pattern can you hear in this simulated sound?"
      : "Which rhythm best fits this strip?",
    options: choices.map((i) => (audio ? sounds : rhythms)[i]),
    why,
    compare,
  };
}
const auscultationSource = {
  title: "MSD Manual – Cardiac auscultation",
  url: "https://www.msdmanuals.com/professional/cardiovascular-disorders/approach-to-the-cardiac-patient/cardiac-auscultation",
};
const ecgSource = {
  title: "LITFL – ECG Library",
  url: "https://litfl.com/ecg-library/",
};
const blocksSource = {
  title: "LITFL – ECG conduction blocks",
  url: "https://litfl.com/ecg-conduction-block-ecg-library/",
};
export const questions: Record<string, Question> = {
  pair: identify(
    "sounds",
    "normal",
    [0, 1, 2, 3],
    "Two short sounds mark the start and end of systole. Both gaps are quiet.",
    "In aortic stenosis a prolonged ejection murmur rises and falls between S1 and S2.",
  ),
  ejection: identify(
    "sounds",
    "as",
    [1, 0, 2, 3],
    "The murmur starts after S1, peaks during ejection and fades before S2 as flow across the narrow valve falls.",
    "Mitral regurgitation usually spans the whole of systole at a more even intensity.",
  ),
  systolic: identify(
    "sounds",
    "mr",
    [2, 0, 1, 3],
    "A sustained blowing sound bridges S1 and S2 as the left ventricle ejects blood back into the left atrium.",
    "Aortic stenosis produces a mid-systolic peak with a quieter end to ejection.",
  ),
  diastolic: identify(
    "sounds",
    "ar",
    [3, 0, 1, 2],
    "The murmur is strongest just after S2. It fades as the pressure difference between the aorta and left ventricle falls.",
    "Mitral regurgitation is also blowing, but its murmur precedes S2.",
  ),
  mitral_filling: {
    topic: "sounds",
    example: "ms",
    kind: "Identify",
    prompt:
      "Which classic pattern is illustrated by an opening snap after S2 and a low-pitched diastolic rumble?",
    options: [sounds[4], sounds[3], sounds[2], sounds[1]],
    why: "Mitral stenosis obstructs ventricular filling. A snap can occur as mobile stenotic leaflets open, followed by turbulent forward flow.",
    compare:
      "Aortic regurgitation characteristically has an early diastolic blowing murmur.",
  },
  mitral_flow: {
    topic: "sounds",
    example: "ms",
    kind: "Mechanism",
    prompt: "Which flow is restricted by this narrowed valve?",
    options: [
      "Left atrium to left ventricle during diastole",
      "Left ventricle to left atrium during systole",
      "Left ventricle to aorta during systole",
      "Aorta to left ventricle during diastole",
    ],
    why: "Mitral stenosis raises resistance to forward flow through the mitral valve during ventricular filling.",
    compare:
      "Mitral regurgitation involves reverse flow across the mitral valve during systole.",
  },
  slow_sinus: identify(
    "ecg",
    "brady",
    [6, 0, 8, 9],
    "Sinus P waves conduct one-to-one at a regular rate below 60 beats per minute.",
    "First-degree AV block is defined by a prolonged PR interval.",
  ),
  fast_sinus: identify(
    "ecg",
    "tachy",
    [7, 4, 3, 0],
    "A sinus P wave precedes each QRS at a rate above 100 beats per minute.",
    "Re-entrant SVT commonly obscures its P waves.",
  ),
  long_pr: identify(
    "ecg",
    "first",
    [8, 0, 2, 9],
    "The PR interval exceeds 200 ms and every P wave conducts.",
    "Mobitz I has intermittent nonconducted P waves and a changing PR interval.",
  ),
  dropped_fixed: identify(
    "ecg",
    "mobitz2",
    [9, 2, 8, 5],
    "A P wave fails to conduct while the conducted PR intervals remain constant.",
    "Mobitz I typically features progressive PR lengthening followed by a shorter PR after the pause.",
  ),
  slow_mechanism: {
    topic: "ecg",
    example: "brady",
    kind: "Mechanism",
    prompt:
      "What accounts for the slower rate when every sinus P wave conducts normally?",
    options: [
      "Reduced sinus node firing rate",
      "Progressive AV conduction delay",
      "Intermittent failure of AV conduction",
      "An independent ventricular escape rhythm",
    ],
    why: "The SA node fires less frequently with its impulses still conducted to the ventricles.",
    compare:
      "Second-degree AV block can slow ventricular activation by dropping conducted beats.",
  },
  fast_mechanism: {
    topic: "ecg",
    example: "tachy",
    kind: "Case",
    prompt:
      "A febrile adult has this regular rhythm, with a sinus P wave before each QRS. Which mechanism fits?",
    options: [
      "Increased sinus node firing",
      "An independent ventricular escape rhythm",
      "Complete AV conduction failure",
      "Intermittent AV conduction failure",
    ],
    why: "Fever can increase sinus rate while retaining normal one-to-one conduction.",
    compare:
      "Complete heart block separates atrial activity from ventricular activation.",
  },
  first_mechanism: {
    topic: "ecg",
    example: "first",
    kind: "Mechanism",
    prompt:
      "What explains the long PR interval when all P waves are followed by QRS complexes?",
    options: [
      "Delayed atrioventricular conduction",
      "Intermittent AV conduction failure",
      "Atrial fibrillation",
      "Independent ventricular activation",
    ],
    why: "A prolonged conduction time between atrial and ventricular activation produces a long PR without dropped QRS complexes.",
    compare:
      "Second-degree block interrupts conduction for some atrial impulses.",
  },
  mobitz_two_mechanism: {
    topic: "ecg",
    example: "mobitz2",
    kind: "Mechanism",
    prompt:
      "What produces the ventricular pause despite a P wave appearing on time?",
    options: [
      "Intermittent AV conduction failure",
      "Absence of sinus impulse formation",
      "Progressively earlier atrial depolarisation",
      "An extra premature ventricular beat",
    ],
    why: "The atrial impulse occurs but fails to activate the ventricles. The stable PR intervals of conducted beats support Mobitz II in this example.",
    compare:
      "Mobitz I classically shows increasing PR intervals before the pause.",
  },
  carotids: {
    topic: "sounds",
    example: "as",
    kind: "Case",
    prompt:
      "A 76-year-old reports exertional breathlessness. This murmur is loudest at the upper right sternal edge. Where does it typically radiate?",
    options: [
      "Into the carotids",
      "Towards the left axilla",
      "Towards the sacrum",
      "Into the lower abdomen",
    ],
    why: "The ejection murmur of aortic stenosis often travels up the neck along the carotids.",
    compare:
      "Radiation from the apex towards the left axilla suggests mitral regurgitation.",
  },
  leak: {
    topic: "sounds",
    example: "ar",
    kind: "Mechanism",
    prompt: "Which flow produces the murmur just after the second heart sound?",
    options: [
      "Aorta to left ventricle",
      "Left ventricle to left atrium",
      "Left ventricle to aorta",
      "Right ventricle to right atrium",
    ],
    why: "During diastole the aortic valve should seal. A leak lets blood return from the aorta into the relaxing left ventricle.",
    compare:
      "Flow from the left ventricle into the left atrium would produce a systolic mitral murmur.",
  },
  regular: identify(
    "ecg",
    "sinus",
    [0, 1, 2, 3],
    "A similar P wave precedes every QRS complex with steady PR and RR intervals.",
    "Mobitz I would show a changing PR interval and a P wave without a QRS.",
  ),
  irregular: identify(
    "ecg",
    "af",
    [1, 0, 3, 2],
    "The RR intervals vary from beat to beat, with no consistent P waves. This illustration repeats its finite sequence when looped.",
    "Flutter has repeating atrial waves, even when its ventricular response varies.",
  ),
  grouped: identify(
    "ecg",
    "mobitz",
    [2, 0, 5, 1],
    "The PR interval lengthens before a P wave fails to conduct. It shortens again after the pause.",
    "In complete block, the P waves and QRS complexes run independently without this repeating sequence.",
  ),
  saw: identify(
    "ecg",
    "flutter",
    [3, 0, 1, 4],
    "The sawtooth baseline repeats four times per ventricular cycle. This is flutter with 4:1 conduction.",
    "Atrial fibrillation lacks this regular atrial pattern.",
  ),
  rapid: identify(
    "ecg",
    "svt",
    [4, 3, 1, 5],
    "The QRS complexes are narrow, fast and regular. No clear P waves precede them. This strip does not establish a specific re-entry circuit.",
    "Flutter can also be regular, but this example lacks repeating flutter waves.",
  ),
  escape: identify(
    "ecg",
    "complete",
    [5, 0, 2, 1],
    "The P waves march through the slower escape rhythm. Both rates are regular, but there is no consistent link between them.",
    "In Mobitz I some P waves still conduct and the PR interval lengthens before a dropped beat.",
  ),
  pause: {
    topic: "ecg",
    example: "mobitz",
    kind: "Mechanism",
    prompt: "What explains the pause after the third QRS complex?",
    options: [
      "An atrial impulse fails to conduct",
      "The sinus node stops firing",
      "The ventricles fire prematurely",
      "Every atrial impulse is blocked",
    ],
    why: "The next P wave appears on time after progressively longer PR intervals. No QRS follows that P wave.",
    compare:
      "A sinus pause would leave a gap where the next P wave was expected.",
  },
  tr_location: {
    topic: "sounds",
    example: "tr",
    kind: "Case",
    prompt:
      "A sustained systolic murmur is loudest at the lower left sternal edge and increases during inspiration. Which lesion fits this clinical description?",
    options: [
      "Tricuspid regurgitation",
      "Mitral regurgitation",
      "Pulmonary stenosis",
      "Aortic stenosis",
    ],
    why: "The location, systolic timing and inspiratory augmentation support tricuspid regurgitation.",
    compare: "Mitral regurgitation is classically loudest at the apex.",
  },
  tr_flow: {
    topic: "sounds",
    example: "tr",
    kind: "Mechanism",
    prompt:
      "Which backward flow accounts for the illustrated tricuspid regurgitation pattern?",
    options: [
      "Right ventricle to right atrium during systole",
      "Right atrium to right ventricle during diastole",
      "Left ventricle to left atrium during systole",
      "Pulmonary artery to right ventricle during diastole",
    ],
    why: "The tricuspid valve leaks as the right ventricle contracts.",
    compare: "Pulmonary stenosis obstructs forward flow during ejection.",
  },
  ps_location: {
    topic: "sounds",
    example: "ps",
    kind: "Case",
    prompt:
      "A crescendo–decrescendo murmur peaks in systole at the upper left sternal edge. It becomes louder with inspiration. Which lesion fits this clinical description?",
    options: [
      "Pulmonary stenosis",
      "Aortic stenosis",
      "Mitral stenosis",
      "Aortic regurgitation",
    ],
    why: "The timing, location and respiratory response support pulmonary outflow obstruction.",
    compare: "Aortic stenosis classically radiates towards the carotids.",
  },
  ps_flow: {
    topic: "sounds",
    example: "ps",
    kind: "Mechanism",
    prompt: "Which flow is restricted in this pulmonary stenosis example?",
    options: [
      "Right ventricle to pulmonary artery during systole",
      "Right atrium to right ventricle during diastole",
      "Left ventricle to aorta during systole",
      "Pulmonary artery to right ventricle during diastole",
    ],
    why: "The narrowed pulmonary valve obstructs forward right ventricular ejection.",
    compare: "Aortic stenosis affects left ventricular ejection.",
  },
  s3_timing: {
    topic: "sounds",
    example: "s3",
    kind: "Identify",
    prompt:
      "Which low-frequency extra sound does this example illustrate shortly after S2?",
    options: [
      "S3",
      "S4",
      "Opening snap of mitral stenosis",
      "Systolic ejection murmur",
    ],
    why: "S3 is a low-frequency extra sound during early passive filling.",
    compare: "S4 occurs in late diastole before S1.",
  },
  s3_mechanism: {
    topic: "sounds",
    example: "s3",
    kind: "Mechanism",
    prompt:
      "Which phase of ventricular filling produces the third heart sound?",
    options: [
      "Early passive filling",
      "Late filling with atrial contraction",
      "Isovolumetric contraction",
      "Mid-systolic ejection",
    ],
    why: "S3 occurs during rapid early filling and can have physiological or pathological associations.",
    compare: "S4 is associated with atrial contraction.",
  },
  s4_timing: {
    topic: "sounds",
    example: "s4",
    kind: "Identify",
    prompt:
      "Which additional sound does this example illustrate immediately before S1?",
    options: ["S4", "S3", "Opening snap", "Split S2"],
    why: "The extra low-frequency sound corresponds to late diastolic filling.",
    compare: "S3 follows S2.",
  },
  s4_mechanism: {
    topic: "sounds",
    example: "s4",
    kind: "Mechanism",
    prompt: "Which event produces the fourth heart sound?",
    options: [
      "Atrial contraction into a relatively stiff ventricle",
      "Rapid passive ventricular filling",
      "Aortic valve closure",
      "Blood ejection through the pulmonary valve",
    ],
    why: "S4 depends on effective atrial contraction during late filling.",
    compare: "S3 occurs in early passive filling.",
  },
  vt_pattern: {
    topic: "ecg",
    example: "vt",
    kind: "Identify",
    prompt:
      "Which illustrated rhythm is rapid and regular with recurring wide complexes?",
    options: [
      "Monomorphic ventricular tachycardia",
      "Sinus bradycardia",
      "Ventricular fibrillation",
      "Regular narrow-complex SVT",
    ],
    why: "The recurring broad complexes illustrate monomorphic VT. In clinical use, SVT with aberrancy can also have a broad QRS.",
    compare: "VF lacks organised recurring ventricular complexes.",
  },
  vt_mechanism: {
    topic: "ecg",
    example: "vt",
    kind: "Mechanism",
    prompt:
      "In ventricular tachycardia, where does the rapid rhythm originate?",
    options: [
      "Ventricular myocardium or ventricular conduction system",
      "Sinoatrial node",
      "An atrial macro-re-entry circuit",
      "A normal junctional escape pacemaker",
    ],
    why: "A ventricular source activates the ventricles rapidly, commonly with abnormal propagation and a broad QRS.",
    compare: "SVT arises above the ventricles.",
  },
  vf_pattern: {
    topic: "ecg",
    example: "vf",
    kind: "Identify",
    prompt:
      "Which rhythm is illustrated by chaotic electrical activity with no organised QRS complexes?",
    options: [
      "Ventricular fibrillation",
      "Monomorphic ventricular tachycardia",
      "Atrial flutter",
      "Sinus tachycardia",
    ],
    why: "VF has disorganised electrical activity with no recurring ventricular complexes.",
    compare: "Monomorphic VT has organised, repeated ventricular complexes.",
  },
  vf_circulation: {
    topic: "ecg",
    example: "vf",
    kind: "Mechanism",
    prompt:
      "What happens to cardiac pumping during true ventricular fibrillation?",
    options: [
      "Effective ventricular output ceases",
      "Normal ventricular filling and ejection continue",
      "Only atrial contraction stops while ventricular ejection remains normal",
      "Cardiac output increases with the electrical rate",
    ],
    why: "Chaotic ventricular activation prevents coordinated ventricular contraction and causes cardiac arrest.",
    compare:
      "Monomorphic VT can have a pulse, depending on haemodynamic status.",
  },
  rbbb_morphology: {
    topic: "ecg",
    example: "rbbb",
    kind: "Case",
    prompt:
      "On a clinical 12-lead ECG, a QRS of 140 ms has a terminal R′ in V1 and broad terminal S in I and V6. Which conduction pattern fits?",
    options: [
      "Right bundle branch block",
      "Left bundle branch block",
      "First-degree AV block",
      "Normal ventricular conduction",
    ],
    why: "These lead-specific changes are characteristic of complete RBBB.",
    compare:
      "LBBB commonly produces a predominantly negative V1 and broad R waves in lateral leads.",
  },
  rbbb_activation: {
    topic: "ecg",
    example: "rbbb",
    kind: "Mechanism",
    prompt:
      "Which ventricular activation is delayed in right bundle branch block?",
    options: [
      "Right ventricular activation",
      "Left atrial activation",
      "Right atrial activation",
      "Initial sinus node impulse formation",
    ],
    why: "The right ventricle activates later through slower ventricular propagation.",
    compare: "LBBB delays activation of the left ventricle.",
  },
  lbbb_morphology: {
    topic: "ecg",
    example: "lbbb",
    kind: "Case",
    prompt:
      "On a clinical 12-lead ECG, a QRS of 160 ms is predominantly negative in V1 with broad notched R waves in I and V6. Which conduction pattern fits?",
    options: [
      "Left bundle branch block",
      "Right bundle branch block",
      "First-degree AV block",
      "Normal ventricular conduction",
    ],
    why: "This distribution of wide QRS morphology is characteristic of LBBB.",
    compare: "RBBB commonly produces a terminal R′ in V1.",
  },
  lbbb_activation: {
    topic: "ecg",
    example: "lbbb",
    kind: "Mechanism",
    prompt:
      "Which ventricular activation is delayed in left bundle branch block?",
    options: [
      "Left ventricular activation",
      "Left atrial activation",
      "Right atrial activation",
      "Sinus node firing",
    ],
    why: "The left ventricle activates later as the impulse spreads from the right ventricle.",
    compare: "RBBB delays activation of the right ventricle.",
  },
  split_concept_1: {
    topic: "sounds",
    example: "split",
    kind: "Case",
    prompt:
      "Which valve closure is delayed in normal inspiratory S2 splitting?",
    options: [
      "Pulmonary valve",
      "Mitral valve",
      "Tricuspid valve",
      "Aortic valve",
    ],
    why: "Inspiration increases venous return and delays P2.",
    compare:
      "In fixed wide splitting, the separation persists across respiration.",
  },
  split_concept_2: {
    topic: "sounds",
    example: "split",
    kind: "Case",
    prompt:
      "At the upper left sternal edge, S2 divides during inspiration and merges during expiration. Which pattern fits?",
    options: [
      "Physiological S2 splitting",
      "Fixed wide S2 splitting",
      "Opening snap",
      "Fourth heart sound",
    ],
    why: "Respiratory variation supports physiological splitting.",
    compare:
      "A fixed wide split remains separated with little respiratory variation.",
  },
  fixedsplit_concept_1: {
    topic: "sounds",
    example: "fixedsplit",
    kind: "Case",
    prompt:
      "Which structural lesion classically produces a wide S2 split that persists in inspiration and expiration?",
    options: [
      "Secundum atrial septal defect",
      "Mitral stenosis",
      "Aortic regurgitation",
      "Mitral valve prolapse",
    ],
    why: "Increased right-sided flow and relatively constant right ventricular filling across respiration support the classic ASD association.",
    compare:
      "Physiological splitting widens during inspiration. A single loop cannot establish fixed splitting.",
  },
  fixedsplit_concept_2: {
    topic: "sounds",
    example: "fixedsplit",
    kind: "Case",
    prompt:
      "What distinguishes fixed wide splitting from physiological splitting on clinical auscultation?",
    options: [
      "Little change in A2–P2 separation with breathing",
      "An early diastolic rumble",
      "A click just before S1",
      "A murmur radiating to the carotids",
    ],
    why: "The split remains wide in both phases of breathing.",
    compare:
      "Normal inspiratory splitting diminishes or disappears during expiration.",
  },
  mvp_concept_1: {
    topic: "sounds",
    example: "mvp",
    kind: "Case",
    prompt:
      "A mid-systolic click followed by a late systolic apical murmur is classically associated with which lesion?",
    options: [
      "Mitral valve prolapse",
      "Mitral stenosis",
      "Aortic regurgitation",
      "Pulmonary stenosis",
    ],
    why: "Tension in the prolapsing valve structures can create the click, and mitral leakage can cause the subsequent murmur.",
    compare: "Mitral stenosis can cause an opening snap after S2.",
  },
  mvp_concept_2: {
    topic: "sounds",
    example: "mvp",
    kind: "Case",
    prompt:
      "During standing, decreased left ventricular filling classically moves the prolapse click in which direction?",
    options: [
      "Earlier in systole",
      "Later in systole",
      "Into early diastole",
      "At the next atrial contraction",
    ],
    why: "With reduced ventricular volume, prolapse can occur earlier in systole.",
    compare: "The opening snap of mitral stenosis occurs in diastole.",
  },
  pda_concept_1: {
    topic: "sounds",
    example: "pda",
    kind: "Case",
    prompt:
      "A machinery-like murmur heard below the left clavicle extends across S2. Which lesion is a classic association?",
    options: [
      "Patent ductus arteriosus",
      "Aortic stenosis",
      "Mitral stenosis",
      "Mitral valve prolapse",
    ],
    why: "The pressure difference across a patent ductus can sustain flow through both phases of the cycle.",
    compare: "Other continuous murmurs can resemble PDA.",
  },
  pda_concept_2: {
    topic: "sounds",
    example: "pda",
    kind: "Case",
    prompt:
      "Which flow can produce the classic continuous murmur of a patent ductus arteriosus?",
    options: [
      "Aorta to pulmonary artery during systole and diastole",
      "Left ventricle to left atrium during systole",
      "Aorta to left ventricle during diastole",
      "Left atrium to left ventricle during diastole",
    ],
    why: "Persistent communication between the aorta and pulmonary artery can sustain flow across S2.",
    compare: "Aortic regurgitation produces a diastolic murmur.",
  },
  rub_concept_1: {
    topic: "sounds",
    example: "rub",
    kind: "Case",
    prompt:
      "A scratchy superficial sound at the left sternal edge varies between examinations and is prominent when leaning forward. Which finding fits?",
    options: [
      "Pericardial friction rub",
      "Fixed wide S2 splitting",
      "Mitral stenosis opening snap",
      "S4",
    ],
    why: "Inflamed pericardial surfaces can produce a scratchy sound with variable components.",
    compare: "A continuous PDA murmur is typically more sustained.",
  },
  rub_concept_2: {
    topic: "sounds",
    example: "rub",
    kind: "Case",
    prompt: "Which mechanism explains a pericardial friction rub?",
    options: [
      "Movement of inflamed pericardial layers",
      "Delayed pulmonary valve closure",
      "Rapid passive ventricular filling",
      "Turbulent flow through the narrowed mitral valve",
    ],
    why: "Cardiac motion can produce friction between inflamed pericardial surfaces.",
    compare: "S3 can arise during rapid ventricular filling.",
  },
  anterior_concept_1: {
    topic: "ecg",
    example: "anterior",
    kind: "Case",
    prompt:
      "In a patient with acute ischaemic chest discomfort, a clinical 12-lead ECG shows new ST elevation in V2–V4. Which regional STEMI pattern is supported?",
    options: [
      "Anterior",
      "Inferior",
      "Isolated posterior",
      "Isolated right ventricular",
    ],
    why: "These contiguous anterior chest leads support an anterior injury pattern in this setting.",
    compare:
      "Inferior injury is reflected in II, III and aVF. The simulated strip alone cannot localise infarction.",
  },
  anterior_concept_2: {
    topic: "ecg",
    example: "anterior",
    kind: "Case",
    prompt:
      "In a clinical ECG with ST elevation in V2–V4 during acute ischaemic chest discomfort, what further finding can support regional injury?",
    options: [
      "Reciprocal ST depression in inferior leads",
      "Fixed wide S2 splitting",
      "An isolated U wave",
      "Regular P waves with a normal PR",
    ],
    why: "Inferior reciprocal changes can support anterior injury, although they may be absent.",
    compare:
      "Pericarditis often produces widespread ST changes; the full clinical picture is important.",
  },
  inferior_concept_1: {
    topic: "ecg",
    example: "inferior",
    kind: "Case",
    prompt:
      "In a patient with acute ischaemic chest discomfort, a clinical 12-lead ECG shows new ST elevation in II, III and aVF. Which regional STEMI pattern is supported?",
    options: ["Inferior", "Anterior", "Isolated posterior", "Isolated lateral"],
    why: "II, III and aVF view the inferior region.",
    compare:
      "V2–V4 are anterior chest leads. The simulated strip alone cannot localise infarction.",
  },
  inferior_concept_2: {
    topic: "ecg",
    example: "inferior",
    kind: "Case",
    prompt:
      "A patient with acute ischaemic chest discomfort has ST elevation in II, III and aVF. Which additional clinical ECG change may support inferior injury?",
    options: [
      "Reciprocal ST depression in aVL",
      "PR depression across many leads",
      "A prominent U wave in V3",
      "An isolated short PR interval",
    ],
    why: "ST depression in the opposing high lateral lead aVL can support the regional injury pattern.",
    compare:
      "Other causes of ST elevation overlap; localisation requires the full ECG.",
  },
  pericarditis_concept_1: {
    topic: "ecg",
    example: "pericarditis",
    kind: "Case",
    prompt:
      "A patient has positional pleuritic chest pain and widespread ST elevation with PR depression on a 12-lead ECG. Which condition does this combination support?",
    options: [
      "Acute pericarditis",
      "Hypokalaemia",
      "First-degree AV block",
      "Isolated inferior STEMI",
    ],
    why: "Widespread ST and PR changes with positional chest pain are compatible with pericarditis.",
    compare: "Acute infarction can overlap in ECG appearance and symptoms.",
  },
  pericarditis_concept_2: {
    topic: "ecg",
    example: "pericarditis",
    kind: "Case",
    prompt:
      "Which clinical ECG distribution is classically associated with acute pericarditis?",
    options: [
      "Widespread ST elevation with PR depression",
      "ST elevation confined to II, III and aVF with reciprocal depression in aVL",
      "Isolated prominent U waves in V2–V3",
      "A prolonged PR interval alone",
    ],
    why: "An inflammatory pattern can involve several lead groups, with opposite changes in aVR.",
    compare:
      "Regional reciprocal changes can support myocardial injury; morphology alone is insufficient.",
  },
  hyperk_concept_1: {
    topic: "ecg",
    example: "hyperk",
    kind: "Case",
    prompt:
      "A patient with renal impairment has measured serum potassium of 6.8 mmol/L and new tall, narrow-based T waves across multiple chest leads. Which electrolyte disturbance fits?",
    options: [
      "Hyperkalaemia",
      "Hypokalaemia",
      "Hypocalcaemia",
      "Hyponatraemia",
    ],
    why: "Elevated measured potassium supports hyperkalaemia; pointed T waves can accompany it.",
    compare: "Early ischaemia can also cause prominent T waves.",
  },
  hyperk_concept_2: {
    topic: "ecg",
    example: "hyperk",
    kind: "Case",
    prompt:
      "With confirmed elevated serum potassium and tall pointed T waves across precordial leads on a clinical ECG, which conduction change can also occur?",
    options: [
      "QRS widening",
      "Fixed short PR interval",
      "An isolated opening snap",
      "An isolated prominent U wave in V3",
    ],
    why: "Hyperkalaemia can slow conduction and broaden the QRS.",
    compare:
      "ECG changes vary and may be absent even at high potassium concentrations.",
  },
  hypok_concept_1: {
    topic: "ecg",
    example: "hypok",
    kind: "Case",
    prompt:
      "After prolonged vomiting, a patient has measured potassium of 2.5 mmol/L, flattened T waves and prominent U waves in V2–V3. Which disturbance fits?",
    options: [
      "Hypokalaemia",
      "Hyperkalaemia",
      "Hypercalcaemia",
      "Hyponatraemia",
    ],
    why: "Low measured potassium and the ECG findings support hypokalaemia.",
    compare:
      "Hyperkalaemia can cause peaked T waves, but ECG appearances overlap.",
  },
  hypok_concept_2: {
    topic: "ecg",
    example: "hypok",
    kind: "Case",
    prompt:
      "A patient with confirmed low serum potassium has flattened T waves, ST depression and prominent U waves in V2–V3 on a clinical ECG. What can happen when T and U waves merge?",
    options: [
      "An apparently prolonged QT interval",
      "Loss of every QRS complex",
      "Fixed wide S2 splitting",
      "A mid-systolic click",
    ],
    why: "T–U fusion can make the apparent QT interval longer and complicate measurement.",
    compare:
      "Hyperkalaemia may have tall pointed T waves; the full ECG and potassium result matter.",
  },
  pulse: {
    topic: "ecg",
    example: "flutter",
    kind: "Case",
    prompt:
      "A patient has palpitations and a regular pulse. How many atrial cycles occur per ventricular cycle on this strip?",
    options: ["Four", "Two", "One", "Three"],
    why: "Follow the sawtooth waves between R peaks. Four equally spaced cycles fit one RR interval, including activity partly hidden by the QRS.",
    compare:
      "With 2:1 conduction, two flutter cycles would fit each RR interval.",
  },
  osce_systolic_shape: {
    topic: "sounds",
    example: "as",
    kind: "Identify",
    presentation: "audio",
    prompt: "Listen to the simulated sound. Which description best fits the murmur?",
    options: [
      "Crescendo–decrescendo systolic murmur",
      "Pansystolic murmur",
      "Early diastolic decrescendo murmur",
      "Mid-diastolic rumble",
    ],
    why: "The extra sound builds to a peak between S1 and S2, then fades.",
    compare: "A pansystolic murmur fills the interval more uniformly.",
    source: auscultationSource,
  },
  osce_pan: {
    topic: "sounds",
    example: "mr",
    kind: "Identify",
    presentation: "audio",
    prompt:
      "Listen to the extra sound between the two valve sounds. Which timing is most consistent?",
    options: [
      "Pansystolic",
      "Early diastolic",
      "Continuous through systole and diastole",
      "Late diastolic",
    ],
    why: "The blowing sound extends from S1 to S2.",
    compare: "Aortic regurgitation begins after S2.",
    source: auscultationSource,
  },
  osce_diastolic: {
    topic: "sounds",
    example: "ar",
    kind: "Identify",
    presentation: "audio",
    prompt:
      "Listen to several cycles. Which murmur contour fits the simulated sound?",
    options: [
      "Early diastolic decrescendo",
      "Mid-systolic crescendo–decrescendo",
      "Pansystolic plateau",
      "Late systolic click and murmur",
    ],
    why: "The added sound begins just after S2 and gradually loses intensity.",
    compare: "Mitral stenosis produces a lower-frequency filling rumble.",
    source: auscultationSource,
  },
  osce_snap: {
    topic: "sounds",
    example: "ms",
    kind: "Identify",
    presentation: "audio",
    prompt:
      "Listen to the simulated sound. Which combination is most characteristic?",
    options: [
      "Opening snap and diastolic rumble",
      "Mid-systolic click and late murmur",
      "Systolic ejection murmur",
      "Continuous machinery murmur",
    ],
    why: "The sharp extra sound comes after S2 and is followed by a low rumble.",
    compare: "Mitral prolapse produces a click during systole.",
    source: auscultationSource,
  },
  osce_gallop: {
    topic: "sounds",
    example: "s3",
    kind: "Identify",
    presentation: "audio",
    prompt: "Identify the extra low-pitched sound in the simulated example.",
    options: ["S3", "S4", "Opening snap", "Ejection click"],
    why: "S3 occurs soon after S2 in rapid filling.",
    compare: "S4 precedes S1 during atrial contraction.",
    source: auscultationSource,
  },
  osce_presystolic: {
    topic: "sounds",
    example: "s4",
    kind: "Identify",
    presentation: "audio",
    prompt: "Which added sound immediately precedes the first heart sound?",
    options: ["S4", "S3", "Split S2", "Opening snap"],
    why: "A late diastolic gallop is generated by atrial contraction against a stiff ventricle.",
    compare: "S3 occurs during early rapid filling.",
    source: auscultationSource,
  },
  osce_apex: {
    topic: "sounds",
    example: "mr",
    kind: "Case",
    presentation: "audio",
    listening: { site: "mitral", manoeuvre: "rest" },
    prompt:
      "A patient with exertional dyspnoea has this sound at the apex, with radiation towards the left axilla. Which lesion is most likely?",
    options: [
      "Mitral regurgitation",
      "Tricuspid regurgitation",
      "Aortic stenosis",
      "Mitral stenosis",
    ],
    why: "The apex and axillary radiation support mitral regurgitation with a systolic leak.",
    compare:
      "Tricuspid regurgitation tends to be loudest along the lower left sternal border.",
    source: auscultationSource,
  },
  osce_ar_position: {
    topic: "sounds",
    example: "ar",
    kind: "Case",
    presentation: "audio",
    listening: { site: "erb", manoeuvre: "rest" },
    prompt:
      "A clinician hears this murmur at the left sternal edge with the patient seated forward at end-expiration. What lesion is most likely?",
    options: [
      "Aortic regurgitation",
      "Pulmonary stenosis",
      "Mitral regurgitation",
      "Mitral stenosis",
    ],
    why: "The early diastolic blowing murmur fits aortic regurgitation.",
    compare: "Pulmonary stenosis has systolic ejection timing.",
    source: auscultationSource,
  },
  osce_ms_bell: {
    topic: "sounds",
    example: "ms",
    kind: "Case",
    presentation: "audio",
    listening: { site: "mitral", manoeuvre: "rest" },
    prompt:
      "This apical sound is heard best using the bell in the left lateral position. Which lesion explains the low-frequency diastolic component?",
    options: [
      "Mitral stenosis",
      "Aortic stenosis",
      "Tricuspid regurgitation",
      "Aortic regurgitation",
    ],
    why: "Obstructed mitral inflow generates a diastolic rumble.",
    compare:
      "Aortic regurgitation generally has a higher-pitched decrescendo quality.",
    source: auscultationSource,
  },
  osce_continuous: {
    topic: "sounds",
    example: "pda",
    kind: "Identify",
    presentation: "audio",
    prompt: "Which timing best describes the sound?",
    options: [
      "Continuous across S2",
      "Confined to systole",
      "Confined to early diastole",
      "An isolated sound just before S1",
    ],
    why: "The sustained murmur persists through the systolic–diastolic transition.",
    compare: "A systolic ejection murmur ends before S2.",
    source: auscultationSource,
  },
  interval_pr: {
    topic: "ecg",
    example: "first",
    kind: "Mechanism",
    presentation: "strip",
    prompt:
      "Estimate the PR interval on the displayed beat, from the start of P to the start of QRS. Each vertical grid interval represents 40 ms.",
    displayBeats: 1,
    options: ["240–320 ms", "80–120 ms", "120–200 ms", "400–500 ms"],
    why: "The interval spans about seven small grid intervals. Multiply the number of intervals by 40 ms to estimate the duration.",
    compare: "A QRS duration of 120 ms spans three small squares.",
    source: {
      title: "LITFL – PR interval",
      url: "https://litfl.com/pr-interval-ecg-library/",
    },
  },
  interval_qrs: {
    topic: "ecg",
    example: "rbbb",
    kind: "Mechanism",
    presentation: "clinical",
    prompt:
      "A 12-lead ECG at 25 mm/s shows a QRS duration of four small squares in V1 and V6. What is the duration?",
    options: ["160 ms", "80 ms", "40 ms", "400 ms"],
    why: "Four squares at 40 ms per square give 160 ms, a broad QRS.",
    compare: "The PR interval measures atrioventricular conduction time.",
    leads: ["V1", "V6"],
    skill: "Conduction and intervals",
    source: blocksSource,
  },
  interval_rate: {
    topic: "ecg",
    example: "sinus",
    kind: "Mechanism",
    presentation: "strip",
    prompt:
      "Estimate the ventricular rate from the distance between the R peaks. Each vertical grid interval represents 200 ms.",
    displayBeats: 2,
    options: [
      "60–90 beats/min",
      "25–45 beats/min",
      "100–120 beats/min",
      "140–180 beats/min",
    ],
    why: "Divide 300 by the number of 200 ms grid intervals between R peaks to estimate the regular rate.",
    compare:
      "Irregular rhythms require a longer sample for reliable rate estimation.",
    source: {
      title: "LITFL – ECG rate interpretation",
      url: "https://litfl.com/ecg-rate-interpretation/",
    },
  },
  exam_irregular: {
    topic: "ecg",
    example: "af",
    kind: "Case",
    presentation: "strip",
    prompt:
      "A 72-year-old reports intermittent palpitations. The ventricular rhythm has no predictable pattern and there are no consistent P waves. Which rhythm best explains these findings?",
    options: [
      "Atrial fibrillation",
      "Sinus tachycardia",
      "Complete heart block",
      "Mobitz II",
    ],
    why: "Loss of organised atrial activation produces irregular conduction through the AV node.",
    compare:
      "In complete block, atrial and escape rhythms can each be regular.",
    source: ecgSource,
  },
  exam_block: {
    topic: "ecg",
    example: "complete",
    kind: "Case",
    presentation: "strip",
    prompt:
      "A patient reports presyncope. Compare the atrial and ventricular activity on the strip. Which diagnosis fits?",
    options: [
      "Complete AV block",
      "First-degree AV block",
      "Mobitz I",
      "Sinus bradycardia",
    ],
    why: "Independent atrial and ventricular rhythms support complete AV dissociation due to heart block in this example.",
    compare: "Sinus bradycardia preserves a consistent P–QRS relationship.",
    source: blocksSource,
  },
  exam_dropped: {
    topic: "ecg",
    example: "mobitz2",
    kind: "Case",
    presentation: "strip",
    prompt:
      "A patient has regular atrial activity. A QRS complex is intermittently absent, with identical PR intervals before and after the pause. Which pattern fits?",
    options: ["Mobitz II", "Mobitz I", "First-degree AV block", "Sinus pause"],
    why: "Stable conducted PR intervals around an isolated blocked P wave support Mobitz II.",
    compare: "Progressive PR lengthening is typical of Wenckebach.",
    source: blocksSource,
  },
  exam_anterior: {
    topic: "ecg",
    example: "anterior",
    kind: "Case",
    presentation: "strip",
    prompt:
      "A patient has acute ischaemic chest discomfort. Inspect the distribution of ST elevation across the displayed leads. Which region is implicated?",
    options: ["Anterior", "Inferior", "Isolated posterior", "High lateral"],
    why: "The anterior precordial lead distribution supports anterior myocardial injury.",
    compare: "Inferior injury is viewed by II, III and aVF.",
    leads: [...standardLeads],
    source: {
      title: "LITFL – Anterior myocardial infarction",
      url: "https://litfl.com/anterior-myocardial-infarction-ecg-library/",
    },
  },
  exam_inferior: {
    topic: "ecg",
    example: "inferior",
    kind: "Case",
    presentation: "strip",
    prompt:
      "A patient presents with acute ischaemic chest discomfort. Inspect the displayed leads. Which myocardial region is viewed by the leads showing primary ST elevation?",
    options: ["Inferior", "Anterior", "Septal", "Lateral"],
    why: "II, III and aVF view the inferior wall.",
    compare:
      "aVL views the high lateral region and may show reciprocal changes.",
    leads: [...standardLeads],
    source: {
      title: "LITFL – Inferior STEMI",
      url: "https://litfl.com/inferior-stemi-ecg-library/",
    },
  },
  exam_bundles: {
    topic: "ecg",
    example: "lbbb",
    kind: "Case",
    presentation: "clinical",
    prompt:
      "QRS duration is 160 ms. V1 contains a deep predominantly negative complex while I and V6 have broad notched R waves. Which ventricular conduction abnormality is supported?",
    options: [
      "Left bundle branch block",
      "Right bundle branch block",
      "First-degree AV block",
      "Normal intraventricular conduction",
    ],
    why: "Delayed left ventricular activation produces these complementary lead appearances.",
    compare: "RBBB commonly has a terminal R prime in V1.",
    leads: ["V1", "I", "V6"],
    source: blocksSource,
  },
  exam_pericardium: {
    topic: "ecg",
    example: "pericarditis",
    kind: "Case",
    presentation: "strip",
    prompt:
      "A patient has pleuritic chest discomfort relieved by sitting forward. Inspect the distribution of changes on this ECG. Which diagnosis is supported?",
    options: [
      "Acute pericarditis",
      "Inferior myocardial injury",
      "Hyperkalaemia",
      "Left bundle branch block",
    ],
    why: "The symptoms and widespread inflammatory ECG pattern are compatible with acute pericarditis.",
    compare:
      "Regional ST changes with reciprocal depression can support infarction; clinical evaluation is essential.",
    leads: [...standardLeads],
    source: {
      title: "LITFL – ST segment",
      url: "https://litfl.com/st-segment-ecg-library/",
    },
  },
};
export const topics = { sounds: "Heart sounds", ecg: "ECGs" };
export const ids = (topic: Topic) =>
  Object.keys(questions).filter((id) => questions[id].topic === topic);
export function shuffle<T>(values: T[]) {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export type Result = {
  attempts: number;
  correct: number;
  missed: boolean;
  variant: number;
};
export type History = Record<string, Result>;
export const storageKey = "lubdub.practice.v1";
export function parseHistory(raw: string | null): History {
  const stored = JSON.parse(raw ?? "{}");
  const result: History = {};
  for (const id of Object.keys(questions)) {
    const v = stored?.[id];
    if (
      v &&
      Number.isSafeInteger(v.attempts) &&
      Number.isSafeInteger(v.correct) &&
      v.correct >= 0 &&
      v.attempts >= v.correct &&
      typeof v.missed === "boolean" &&
      [1, 2].includes(v.variant)
    )
      result[id] = v;
  }
  return result;
}
export function record(
  history: History,
  id: string,
  correct: boolean,
  variant: number,
): History {
  const prev = history[id];
  return {
    ...history,
    [id]: {
      attempts: (prev?.attempts ?? 0) + 1,
      correct: (prev?.correct ?? 0) + Number(correct),
      missed: !correct,
      variant,
    },
  };
}
export function stats(history: History, topic: Topic) {
  const keys = ids(topic);
  const attempts = keys.reduce(
    (sum, id) => sum + (history[id]?.attempts ?? 0),
    0,
  );
  const correct = keys.reduce(
    (sum, id) => sum + (history[id]?.correct ?? 0),
    0,
  );
  return {
    attempts,
    correct,
    missed: keys.filter((id) => history[id]?.missed),
  };
}
