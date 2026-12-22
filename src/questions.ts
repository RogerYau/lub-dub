import type { Lesion, Rhythm } from "./cycle";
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
      ? "Which pattern can you hear?"
      : "Which rhythm best fits this strip?",
    options: choices.map((i) => (audio ? sounds : rhythms)[i]),
    why,
    compare,
  };
}
export const questions: Record<string, Question> = {
  pair: identify(
    "sounds",
    "normal",
    [0, 1, 2, 3],
    "Two short sounds mark the start and end of systole. Both gaps are quiet.",
    "In aortic stenosis a third, longer sound rises and falls between S1 and S2.",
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
    "The RR intervals vary without a repeating pattern. There are no consistent P waves.",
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
      "Which additional sound does this example illustrate shortly after S2?",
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
