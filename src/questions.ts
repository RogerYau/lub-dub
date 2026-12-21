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
];
const rhythms = [
  "Sinus rhythm",
  "Atrial fibrillation",
  "Mobitz I",
  "Atrial flutter",
  "Regular narrow-complex SVT",
  "Complete heart block",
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
