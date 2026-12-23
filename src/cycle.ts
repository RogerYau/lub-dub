import type { TerritoryId } from "./mi.ts";
// Illustrative normal rhythm. The cycle starts with ventricular contraction.
// Times are fractions of one beat. Diastole shortens more as rate increases.
export function phases(bpm: number) {
  const s = 0.385 + (bpm - 72) * 0.0023;
  return [0, 0.062, s, s + 0.087, 0.873, 1];
}
export const names = [
  "Contraction",
  "Ejection",
  "Relaxation",
  "Filling",
  "Atrial contraction",
];
export const descriptions = [
  "The ventricles build pressure with all four valves closed.",
  "The ventricles eject blood through the aortic and pulmonary valves.",
  "The ventricles relax. Both outflow valves have closed.",
  "The mitral and tricuspid valves open as blood fills the ventricles.",
  "The atria contract to finish filling the ventricles.",
];
export function smooth(x: number) {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
}
export function sample(t: number, bpm: number) {
  const b = phases(bpm);
  const i = t < b[1] ? 0 : t < b[2] ? 1 : t < b[3] ? 2 : t < b[4] ? 3 : 4;
  const u = (t - b[i]) / (b[i + 1] - b[i]);
  const open = i === 1 ? smooth(u / 0.2) * smooth((1 - u) / 0.23) : 0;
  const inflow =
    t >= b[3] ? smooth((t - b[3]) / 0.057) * smooth((1 - t) / 0.03) : 0;
  const vent =
    i === 0
      ? 0.08 * smooth(u)
      : i === 1
        ? 0.08 + 0.92 * smooth(u)
        : i === 2
          ? 1
          : i === 3
            ? 1 - 0.78 * smooth(Math.pow(u, 0.65))
            : 0.22 * (1 - smooth(u));
  const atrium = i === 4 ? smooth(u / 0.76) : 1 - smooth(t / 0.085);
  return { i, u, open, inflow, vent, atrium };
}
export type View = "Exterior" | "Cutaway" | "Valve";
export type Frame = ReturnType<typeof sample>;
export type Lesion =
  | "normal"
  | "as"
  | "mr"
  | "ar"
  | "ms"
  | "tr"
  | "ps"
  | "s3"
  | "s4"
  | "split"
  | "fixedsplit"
  | "mvp"
  | "pda"
  | "rub";
export interface Playback {
  t: number;
  playing: boolean;
  recording: boolean;
  bpm: number;
  rate: number;
  flow: boolean;
  conduction: boolean;
  labels: boolean;
  lesion: Lesion;
  rhythm: Rhythm | null;
  mitral: boolean;
  rightValve?: "tricuspid" | "pulmonary";
  view: View;
  territory?: TerritoryId;
}
export function adjacent(t: number, bpm: number, direction: number) {
  const starts = phases(bpm).slice(0, -1);
  const i = sample(t, bpm).i;
  const j = (i + direction + 5) % 5;
  return (starts[j] + (starts[j + 1] ?? 1)) / 2;
}

// Trace origin is late in filling, ahead of the P wave. The existing geometry
// uses ventricular contraction as phase zero, so convert only at this boundary.
export const onset = 0.35;
export function traceAt(t: number) {
  return (t + onset) % 1;
}
export function poseAt(x: number) {
  return (x + 1 - onset) % 1;
}
export type Mark =
  "P" | "QRS" | "T" | "S1" | "S2" | "OS" | "S3" | "S4" | "A2" | "P2" | "CLICK";
export interface CycleEvent {
  id: Mark;
  start: number;
  peak: number;
  end: number;
  text: string;
  chamber: "atria" | "ventricles" | "valves";
}
export type Repeat = "cycle" | "systole" | "once";
export function normalBeat(bpm: number, lesion: Lesion = "normal") {
  const ms = 60000 / bpm;
  const close = ms * onset,
    s2 = close + ms * phases(bpm)[2];
  const qrs = close - Math.min(42, ms * 0.061);
  const p = qrs - Math.min(163, ms * 0.245);
  const events: CycleEvent[] = [
    {
      id: "P",
      start: p,
      peak: p + Math.min(46, ms * 0.055),
      end: p + Math.min(95, ms * 0.11),
      chamber: "atria",
      text: "The atria depolarise. Their contraction follows, completing ventricular filling.",
    },
    {
      id: "QRS",
      start: qrs,
      peak: close + 2,
      end: qrs + Math.min(87, ms * 0.126),
      chamber: "ventricles",
      text: "The ventricles depolarise. Pressure starts to rise as they contract.",
    },
    {
      id: "T",
      start: s2 - Math.min(175, ms * 0.22),
      peak: s2 - Math.min(88, ms * 0.11),
      end: s2 - 5,
      chamber: "ventricles",
      text: "The ventricles repolarise as ejection comes to an end. Relaxation follows.",
    },
    {
      id: "S1",
      start: close + 6,
      peak: close + 20,
      end: close + Math.min(115, ms * 0.16),
      chamber: "valves",
      text:
        lesion === "mr"
          ? "At S1 the tricuspid valve closes, but the mitral leaflets leave a gap. Blood leaks into the left atrium."
          : lesion === "tr"
            ? "At S1 the mitral valve closes, but the tricuspid leaflets leave a gap. Blood leaks into the right atrium."
            : "The mitral and tricuspid valves close. Vibrations at the start of ventricular systole produce S1.",
    },
    {
      id: "S2",
      start: s2,
      peak: s2 + 10,
      end: s2 + Math.min(90, ms * 0.134),
      chamber: "valves",
      text:
        lesion === "ar"
          ? "At S2 the aortic leaflets fail to seal. Blood starts to leak back into the left ventricle."
          : "The aortic and pulmonary valves close as ventricular pressure falls. The resulting vibrations produce S2.",
    },
  ];
  const opening = close + ms * phases(bpm)[1];
  const filling = close + ms * phases(bpm)[3];
  const snap = filling + 12;
  const split = lesion === "split" || lesion === "fixedsplit";
  const pulmonaryClose = s2 + (split ? (lesion === "fixedsplit" ? 65 : 42) : 0);
  const click = opening + (s2 - opening) * 0.56;
  if (split) {
    Object.assign(events[4], {
      id: "A2",
      end: s2 + 28,
      text: "Aortic valve closure produces the first component of S2.",
    });
    events.push({
      id: "P2",
      start: pulmonaryClose,
      peak: pulmonaryClose + 7,
      end: pulmonaryClose + 29,
      chamber: "valves",
      text:
        lesion === "split"
          ? "Delayed pulmonary closure produces the second component in this inspiratory snapshot."
          : "A wider A2–P2 interval illustrates fixed splitting, classically associated with atrial septal defect.",
    });
  }
  if (lesion === "mvp")
    events.push({
      id: "CLICK",
      start: click,
      peak: click + 4,
      end: click + 20,
      chamber: "valves",
      text: "The prolapsing mitral apparatus tenses abruptly, producing a systolic click.",
    });
  if (lesion === "ms")
    events.push({
      id: "OS",
      start: snap - 4,
      peak: snap,
      end: snap + 23,
      chamber: "valves",
      text: "The narrowed mitral leaflets tense abruptly as they open, producing an opening snap.",
    });
  if (lesion === "s3" || lesion === "s4") {
    const third = lesion === "s3";
    const peak = third
      ? (filling + Math.min(60, ms * 0.075)) % ms
      : close - Math.min(58, ms * 0.08);
    events.push({
      id: third ? "S3" : "S4",
      start: peak - 15,
      peak,
      end: peak + 30,
      chamber: "valves",
      text: third
        ? "Rapid early filling produces a brief, low-pitched ventricular vibration after S2."
        : "Atrial contraction into a stiff ventricle produces a brief low-pitched sound before S1.",
    });
  }
  // Classic teaching examples. Leave a short quiet interval before S2 in AS.
  const ejection = lesion === "as" || lesion === "ps";
  const start = ejection ? opening : events[3].start;
  const end = ejection ? s2 - (s2 - opening) * 0.07 : s2;
  function murmur(at: number) {
    if (lesion === "split" || lesion === "fixedsplit") return 0;
    if (lesion === "mvp") {
      return at > click && at < s2
        ? smooth((at - click) / 18) * smooth((s2 - at) / 10)
        : 0;
    }
    if (lesion === "pda") {
      const elapsed = (at - close + ms) % ms;
      const systole = s2 - close;
      return elapsed < systole
        ? 0.12 + 0.88 * smooth(elapsed / systole)
        : 0.12 + 0.88 * (1 - (elapsed - systole) / (ms - systole)) ** 2;
    }
    if (lesion === "rub") {
      const bump = (peak: number, width: number) => {
        const d = Math.abs(((at - peak + 1.5 * ms) % ms) - ms / 2);
        return d >= width ? 0 : (1 - (d / width) ** 2) ** 2;
      };
      return Math.max(
        bump(close - 45, 37),
        bump((opening + s2) / 2, Math.min(75, (s2 - opening) * 0.35)),
        bump(filling + 12, 42),
      );
    }
    if (lesion === "ms") {
      const elapsed = (at - snap + ms) % ms;
      const duration = ms - snap + close;
      if (elapsed >= duration) return 0;
      const u = elapsed / duration;
      return (
        smooth(elapsed / 26) *
        (0.62 - 0.32 * u + 0.63 * smooth((u - 0.72) / 0.25)) *
        smooth((duration - elapsed) / 12)
      );
    }
    if (lesion === "ar") {
      const diastole = ms - s2 + close;
      const u = ((at - s2 + ms) % ms) / diastole;
      return u >= 1 ? 0 : smooth(u / 0.065) * (1 - u) ** 1.65;
    }
    if (["normal", "s3", "s4"].includes(lesion) || at <= start || at >= end)
      return 0;
    const u = (at - start) / (end - start);
    return ejection
      ? Math.sin(Math.PI * u) ** 1.4
      : smooth(u / 0.055) * smooth((1 - u) / 0.055);
  }
  return {
    ms,
    events,
    close,
    s2,
    opening,
    filling,
    snap,
    pulmonaryClose,
    click,
    lesion,
    murmur,
  };
}
export type Beat = ReturnType<typeof normalBeat>;
// Keep pulmonic ejection slightly longer in the split-S2 illustrations.
export function pulmonaryOpening(beat: Beat, at: number, normalOpen: number) {
  if (beat.pulmonaryClose === beat.s2) return normalOpen;
  const start = beat.opening;
  const end = beat.pulmonaryClose;
  if (at <= start || at >= end) return 0;
  const u = (at - start) / (end - start);
  return smooth(u / 0.2) * smooth((1 - u) / 0.23);
}
// Right AV opening follows pulmonary closure, including illustrative split S2.
export function tricuspidOpening(beat: Beat, at: number, normalInflow: number) {
  if (beat.pulmonaryClose === beat.s2) return normalInflow;
  const elapsed = (at - beat.close + beat.ms) % beat.ms;
  const rightFilling =
    beat.pulmonaryClose - beat.s2 + beat.ms * phases(60000 / beat.ms)[3];
  return elapsed < rightFilling
    ? 0
    : normalInflow * smooth((elapsed - rightFilling) / (beat.ms * 0.057));
}
// In stenosis the restricted leaflet excursion reaches its limit at the snap.
export function mitralOpening(beat: Beat, at: number, normalInflow: number) {
  if (beat.lesion !== "ms") return normalInflow;
  const elapsed = (at - beat.filling + beat.ms) % beat.ms;
  const duration = beat.ms - beat.filling + beat.close;
  if (elapsed >= duration) return 0;
  return (
    smooth(elapsed / (beat.snap - beat.filling)) *
    smooth((duration - elapsed) / (beat.ms * 0.03))
  );
}
export function rightVentricularMotion(
  beat: Beat,
  at: number,
  normalVent: number,
) {
  if (beat.pulmonaryClose === beat.s2) return normalVent;
  const elapsed = ((at - beat.close + beat.ms) % beat.ms) / beat.ms;
  const [, open, ejectEnd, relaxEnd, atrial] = phases(60000 / beat.ms);
  const rightEjectEnd = (beat.pulmonaryClose - beat.close) / beat.ms;
  const rightRelaxEnd = rightEjectEnd + relaxEnd - ejectEnd;
  // Preserve the opening, delayed closure and relaxation landmarks, then
  // shorten right-sided filling to meet the next shared systolic onset.
  const phase =
    elapsed < open
      ? elapsed
      : elapsed < rightEjectEnd
        ? open + ((elapsed - open) * (ejectEnd - open)) / (rightEjectEnd - open)
        : elapsed < rightRelaxEnd
          ? ejectEnd + elapsed - rightEjectEnd
          : elapsed < atrial
            ? relaxEnd +
              ((elapsed - rightRelaxEnd) * (atrial - relaxEnd)) /
                (atrial - rightRelaxEnd)
            : elapsed;
  return sample(phase, 60000 / beat.ms).vent;
}
export function studyPose(beat: Beat) {
  if (beat.lesion === "split" || beat.lesion === "fixedsplit")
    return poseAt(((beat.pulmonaryClose + 7) % beat.ms) / beat.ms);
  if (beat.lesion === "mvp")
    return poseAt((beat.click + beat.s2) / (2 * beat.ms));
  if (beat.lesion === "pda") return poseAt(beat.s2 / beat.ms);
  if (beat.lesion === "s3" || beat.lesion === "s4")
    return poseAt(beat.events[5].peak / beat.ms);
  const at =
    beat.lesion === "ms"
      ? (beat.snap + 0.35 * (beat.ms - beat.snap + beat.close)) % beat.ms
      : beat.lesion === "ar"
        ? (beat.s2 + 0.24 * (beat.ms - beat.s2 + beat.close)) % beat.ms
        : (beat.opening + beat.s2) / 2;
  return poseAt(at / beat.ms);
}
export function supportsSystoleLoop(lesion: Lesion) {
  return ![
    "ar",
    "ms",
    "s3",
    "s4",
    "split",
    "fixedsplit",
    "pda",
    "rub",
  ].includes(lesion);
}
export function loopRange(beat: Beat, loop: Repeat): [number, number] {
  return loop === "systole" && supportsSystoleLoop(beat.lesion)
    ? [onset - 0.02, Math.min(0.999, (beat.events[4].end + 8) / beat.ms)]
    : [0, 1];
}
export function ecgAt(beat: Beat, ms: number) {
  const [p, q, t] = beat.events;
  const g = (x: number, s: number) => Math.exp(-0.5 * ((ms - x) / s) ** 2);
  const w = (q.end - q.start) / 87;
  return (
    0.185 * g(p.peak, (p.end - p.start) / 5) -
    0.145 * g(q.peak - 18 * w, 5 * w) +
    1.06 * g(q.peak, 6.4 * w) -
    0.325 * g(q.peak + 22 * w, 7.5 * w) +
    0.36 * g(t.peak, (t.end - t.start) / 5.3)
  );
}
export function describe(t: number, beat: Beat, preferSound: boolean) {
  const at = traceAt(t) * beat.ms;
  const markers = beat.events.filter((e) =>
    [at, at - beat.ms, at + beat.ms].some(
      (time) => time >= e.start && time <= e.end,
    ),
  );
  return markers
    .filter((e) => (e.chamber === "valves") === preferSound)
    .sort((a, b) => {
      const distance = (e: CycleEvent) =>
        Math.min(
          ...[at, at - beat.ms, at + beat.ms].map((time) =>
            Math.abs(e.peak - time),
          ),
        );
      return distance(a) - distance(b);
    })[0];
}

export function mechanics(i: number, lesion: Lesion) {
  if ((lesion === "split" || lesion === "fixedsplit") && i === 2)
    return "Aortic closure precedes pulmonary closure in this timing illustration.";
  if (lesion === "mvp" && i === 1)
    return "During mid-to-late systole the mitral leaflets prolapse towards the left atrium. Regurgitation follows the click.";
  if (lesion === "pda")
    return "A persistent duct can carry blood from the aorta into the pulmonary artery throughout systole and diastole.";
  if (lesion === "rub")
    return "Inflamed pericardial surfaces can rub together as the heart moves.";
  if (lesion === "tr" && i <= 1)
    return "Incomplete tricuspid closure allows blood to return from the right ventricle to the right atrium during systole.";
  if (lesion === "ps" && i === 1)
    return "The right ventricle ejects through a restricted pulmonary valve.";
  if (lesion === "s3" && i === 3)
    return "Ventricular vibration during rapid passive filling can produce the third heart sound.";
  if (lesion === "s4" && i === 4)
    return "Atrial contraction into a noncompliant ventricle can produce the fourth heart sound.";
  if (lesion === "ms" && i >= 3)
    return "Forward flow through the narrowed mitral opening produces a rumble during ventricular filling.";
  if (lesion === "ar" && i >= 2)
    return "As the ventricles relax and fill, some aortic blood returns through the incomplete seal.";
  if (lesion === "mr" && i <= 1)
    return i === 0
      ? "The left ventricle contracts. The mitral leaflets fail to seal."
      : "Some blood flows back into the left atrium as the rest enters the aorta.";
  if (lesion === "as" && i === 1)
    return "The left ventricle pushes blood through a narrowed aortic valve.";
  return descriptions[i];
}
export function electricalState(beat: Beat, at: number) {
  const [p, q, t] = beat.events;
  const wave = [p, q, t].find((e) => at >= e.start && at <= e.end);
  if (wave)
    return {
      title: wave.id === "QRS" ? "QRS complex" : wave.id + " wave",
      text: wave.text,
    };
  if (at < p.start || at > t.end)
    return {
      title: "Baseline",
      text: "The ventricles have repolarised. The trace returns to baseline.",
    };
  if (at < q.start)
    return {
      title: "PR segment",
      text: "The impulse passes through the AV node on its way to the ventricles.",
    };
  return {
    title: "ST segment",
    text: "The ventricles are depolarised. The T wave follows as they recover.",
  };
}

// The ECG clock spans a whole strip. Event times are absolute simulated ms.
// An atrial impulse is independent of whether a ventricular response follows.
export type Rhythm =
  | "sinus"
  | "brady"
  | "tachy"
  | "first"
  | "mobitz"
  | "mobitz2"
  | "af"
  | "flutter"
  | "svt"
  | "complete"
  | "vt"
  | "vf"
  | "rbbb"
  | "lbbb"
  | "anterior"
  | "inferior"
  | "pericarditis"
  | "hyperk"
  | "hypok";

// Standard simultaneous paper arrangement (each panel shows the same time).
export const standardLeads = [
  "I",
  "aVR",
  "V1",
  "V4",
  "II",
  "aVL",
  "V2",
  "V5",
  "III",
  "aVF",
  "V3",
  "V6",
] as const;
const leadViews: Partial<Record<Rhythm, readonly string[]>> = {
  anterior: ["V3", ...standardLeads.filter((lead) => lead !== "V3")],
  inferior: ["II", ...standardLeads.filter((lead) => lead !== "II")],
  pericarditis: ["II", ...standardLeads.filter((lead) => lead !== "II")],
  hyperk: ["II"],
  hypok: ["II"],
  rbbb: ["V1"],
  lbbb: ["V6"],
};
export function ecgLeads(rhythm: Rhythm): readonly string[] {
  const first = leadViews[rhythm]?.[0] ?? "II";
  return [first, ...standardLeads.filter((lead) => lead !== first)];
}
export function withLead(strip: Strip, lead: string): Strip {
  return ecgLeads(strip.rhythm).includes(lead) ? { ...strip, lead } : strip;
}
// These examples have fixed ventricular rates to preserve the teaching pattern.
// Each column is an independent arrangement for study or for practice.
const fixed: Partial<Record<Rhythm, number[]>> = {
  brady: [48, 52, 44],
  tachy: [120, 110, 125],
  first: [72, 66, 78],
  mobitz2: [72, 66, 78],
  flutter: [75, 72, 78],
  svt: [168, 160, 176],
  complete: [44, 48, 42],
  vt: [154, 142, 166],
  vf: [72, 72, 72],
  rbbb: [72, 66, 78],
  lbbb: [68, 64, 76],
};
export const sinusBeats = 6;
export const speeds = Array.from({ length: 19 }, (_, i) => (i + 2) / 20);
export interface Slot {
  index: number;
  start: number;
  end: number;
  p?: CycleEvent;
  q?: CycleEvent;
  t?: CycleEvent;
  s1?: CycleEvent;
  s2?: CycleEvent;
  close?: number;
  pr?: number;
  rr?: number;
}
export function makeStrip(
  requested: number,
  rhythm: Rhythm,
  variant = 0,
  lead?: string,
) {
  const bpm = fixed[rhythm]?.[variant] ?? requested;
  const base = normalBeat(bpm);
  const { ms } = base;
  const [p, q, t, s1, s2] = base.events;
  const sinusPattern = [
    "sinus",
    "brady",
    "tachy",
    "first",
    "mobitz",
    "mobitz2",
    "rbbb",
    "lbbb",
    "anterior",
    "inferior",
    "pericarditis",
    "hyperk",
    "hypok",
  ].includes(rhythm);
  const dropped = rhythm === "mobitz" || rhythm === "mobitz2";
  // AF intervals average one nominal cycle, including across the loop.
  const lengths =
    rhythm === "vf"
      ? [[6, 5.76, 6.24][variant]]
      : rhythm === "af"
        ? [
            [1.23, 0.8, 1.06, 0.87, 1.21, 0.83],
            [0.83, 1.14, 1.26, 0.85, 1.02, 0.9],
            [1.2, 0.89, 1.12, 0.8, 0.95, 1.04],
          ][variant]
        : (Array(
            dropped
              ? 8
              : rhythm === "complete"
                ? 5
                : rhythm === "svt" || rhythm === "vt"
                  ? 8
                  : sinusBeats,
          ).fill(1) as number[]);
  const slots: Slot[] = [];
  const events: CycleEvent[] = [];
  const shift = (e: CycleEvent, d: number): CycleEvent => ({
    ...e,
    start: e.start + d,
    peak: e.peak + d,
    end: e.end + d,
  });
  let start = 0;
  for (const [index, scale] of lengths.entries()) {
    const end = start + scale * ms;
    const slot: Slot = { index, start, end };
    slots.push(slot);
    if (sinusPattern) {
      slot.p = shift(
        p,
        start + (dropped || rhythm === "first" ? ms * 0.04 - p.start : 0),
      );
      if (rhythm === "tachy") {
        slot.p.start = start + q.start - 125;
        slot.p.peak = slot.p.start + 40;
        slot.p.end = slot.p.start + 80;
      }
      events.push(slot.p);
    }
    if (rhythm !== "vf" && (!dropped || index % 4 !== 3)) {
      let close = start + base.close;
      if (rhythm === "mobitz") {
        // Shorten the illustrative delays at faster atrial rates.
        const pr = [
          Math.min(150 - variant * 8, 0.23 * ms),
          Math.min(230, 0.3 * ms),
          Math.min(280, 0.35 * ms),
        ][index % 4];
        close = slot.p!.start + pr + (base.close - q.start);
      }
      if (rhythm === "first" || rhythm === "mobitz2") {
        const pr = rhythm === "first" ? 260 + variant * 20 : 160 + variant * 10;
        close = slot.p!.start + pr + (base.close - q.start);
      }
      if (rhythm === "af" || rhythm === "svt" || rhythm === "flutter")
        close = start + 0.154 * ms;
      if (rhythm === "vt") close = start + 0.18 * ms;
      const delta = close - base.close;
      // Keep recovery and the S2 envelope inside even the shortest interval.
      const recovery = Math.min(base.s2 + delta, end - (s2.end - s2.start) - 1);
      slot.close = close;
      slot.q = shift(q, delta);
      if (rhythm === "tachy") slot.q.end = slot.q.start + 82;
      slot.t = shift(t, recovery - base.s2);
      if (rhythm === "rbbb" || rhythm === "lbbb" || rhythm === "vt") {
        const duration = (rhythm === "vt" ? 150 : 136) + variant * 8;
        slot.q.end = slot.q.start + duration;
        slot.q.peak = slot.q.start + duration * 0.65;
        slot.q.text =
          rhythm === "vt"
            ? "Ventricular activation originates within the ventricles and spreads more slowly."
            : rhythm === "rbbb"
              ? "The left ventricle activates first and the right ventricle activates late."
              : "The right ventricle activates first and the left ventricle activates late.";
        slot.t.start = Math.max(slot.t.start, slot.q.end + 6);
        slot.t.peak = Math.max(slot.t.peak, slot.t.start + 14);
        slot.t.end = Math.max(slot.t.end, slot.t.peak + 14);
      }
      slot.s1 = shift(s1, delta);
      slot.s2 = shift(s2, recovery - base.s2);
      if (slot.p) slot.pr = slot.q.start - slot.p.start;
      events.push(slot.q, slot.t, slot.s1, slot.s2);
    }
    start = end;
  }
  const conducted = slots.filter((s) => s.q);
  for (const [i, s] of conducted.entries()) {
    const prev = conducted.at(i - 1)!;
    s.rr = s.q!.peak - prev.q!.peak + (i === 0 ? start : 0);
  }
  // No conducted P–QRS pairs in complete block. Generate both clocks
  // independently. P waves may fall on a ventricular complex.
  if (rhythm === "complete") {
    const count = [9, 8, 11][variant];
    for (let i = 0; i < count; i++)
      events.push(shift(p, 100 + variant * 65 + (i * start) / count - p.start));
  }
  events.sort((a, b) => a.peak - b.peak);
  const independent = events.filter(
    (e) => e.id === "P" && rhythm === "complete",
  );
  return {
    bpm,
    atrialBpm:
      rhythm === "complete"
        ? (60000 * independent.length) / start
        : rhythm === "flutter"
          ? bpm * 4
          : ["af", "svt", "vt", "vf"].includes(rhythm)
            ? undefined
            : bpm,
    ventricularBpm: (60000 * conducted.length) / start,
    rhythm,
    lead: lead && ecgLeads(rhythm).includes(lead) ? lead : ecgLeads(rhythm)[0],
    slots,
    events,
    ms: start,
    base,
    independent,
    fixed: !!fixed[rhythm],
    variant,
  };
}
export type Strip = ReturnType<typeof makeStrip>;

export function slotAt(strip: Strip, at: number) {
  return strip.slots.find((s) => at < s.end) ?? strip.slots.at(-1)!;
}
export function stripPose(strip: Strip, at: number) {
  return poseAt(Math.max(0, Math.min(1 - 1e-8, at / strip.ms)));
}
export function stepStrip(strip: Strip, at: number, d: number) {
  if (strip.rhythm === "vf")
    return stripPose(strip, (at + d * 250 + strip.ms) % strip.ms);
  const events = strip.events.filter((e) => e.chamber !== "valves");
  const event =
    d > 0
      ? (events.find((e) => e.peak > at + 0.01) ?? events[0])
      : ([...events].reverse().find((e) => e.peak < at - 0.01) ??
        events.at(-1)!);
  return stripPose(strip, event.peak);
}
// P, initial Q, R, S, T and injury current coefficients for an illustrative
// sinus waveform. Precordial R/S progression is schematic; amplitudes are
// teaching choices, not recorded or diagnostic voltage predictions.
// Limb leads are linear combinations of I and II (Einthoven / Goldberger).
// Regional ST patterns: MSD Manual, Acute Myocardial Infarction;
// ESC, Diagnosis of acute pericarditis (stage I).
type Morphology = "normal" | "anterior" | "inferior" | "pericarditis";
function calculateMorphologyCoefficients(rhythm: Morphology, lead: string) {
  const injury = {
    normal: [0, 0, 0, 0, 0, 0, 0, 0],
    anterior: [0.04, -0.29, 0.25, 0.44, 0.6, 0.48, 0.18, 0.04],
    inferior: [-0.15, 0.35, 0, -0.08, -0.04, 0, 0, 0],
    pericarditis: [0.27, 0.41, -0.23, 0.3, 0.34, 0.34, 0.32, 0.3],
  }[rhythm];
  const i = [0.12, 0.08, 0.8, 0.12, 0.27, injury[0]];
  const ii = [0.185, 0.145, 1.06, 0.325, 0.36, injury[1]];
  const combine = (a: number, b: number) =>
    i.map((v, index) => a * v + b * ii[index]);
  switch (lead) {
    case "I":
      return i;
    case "II":
      return ii;
    case "III":
      return combine(-1, 1);
    case "aVR":
      return combine(-0.5, -0.5);
    case "aVL":
      return combine(1, -0.5);
    case "aVF":
      return combine(-0.5, 1);
    case "V1":
      return [0.04, 0.02, 0.22, 1.0, -0.12, injury[2]];
    case "V2":
      return [0.1, 0.02, 0.45, 1.0, 0.18, injury[3]];
    case "V3":
      return [0.12, 0.035, 0.82, 0.65, 0.3, injury[4]];
    case "V4":
      return [0.12, 0.06, 1.18, 0.22, 0.35, injury[5]];
    case "V5":
      return [0.11, 0.1, 1.25, 0.13, 0.37, injury[6]];
    case "V6":
      return [0.1, 0.08, 1.0, 0.08, 0.31, injury[7]];
    default:
      return ii;
  }
}
const morphologyTable = Object.fromEntries(
  (["normal", "anterior", "inferior", "pericarditis"] as const).map(
    (rhythm) => [
      rhythm,
      Object.fromEntries(
        standardLeads.map((lead) => [
          lead,
          calculateMorphologyCoefficients(rhythm, lead),
        ]),
      ),
    ],
  ),
) as Record<Morphology, Record<string, number[]>>;
function morphologyCoefficients(rhythm: Morphology, lead: string) {
  return morphologyTable[rhythm][lead] ?? morphologyTable[rhythm].II;
}
// Typical counterclockwise flutter: inferior negative waves and a different
// right-precordial projection. Values are qualitative teaching amplitudes.
const flutterProjection: Record<string, number> = {
  I: -0.15,
  II: -1,
  III: -0.85,
  aVR: 0.575,
  aVL: 0.35,
  aVF: -0.925,
  V1: 0.8,
  V2: 0.45,
  V3: 0.12,
  V4: -0.15,
  V5: -0.35,
  V6: -0.45,
};
export function stripEcg(strip: Strip, at: number) {
  const { p, q, t } = slotAt(strip, at);
  const g = (x: number, s: number) => Math.exp(-0.5 * ((at - x) / s) ** 2);
  const lead = strip.lead ?? "II";
  const [pAmplitude, qAmplitude, rAmplitude, sAmplitude, tAmplitude] =
    morphologyCoefficients("normal", lead);
  const ventricularScale =
    lead === "II"
      ? 1
      : (rAmplitude - sAmplitude * 0.55) / (1.06 - 0.325 * 0.55);
  const atrialScale = pAmplitude / 0.185;
  if (strip.rhythm === "vf") {
    const x = (2 * Math.PI * at) / strip.ms;
    const k = strip.variant;
    return (
      ((0.48 + 0.24 * Math.sin(3 * x + k)) *
        Math.sin((27 + k * 2) * x + 2.4 * Math.sin(5 * x)) +
        0.18 * Math.sin((43 + k) * x + 1.5 * Math.sin(8 * x)) +
        0.1 * Math.sin((66 + k) * x)) *
      (lead === "II" ? 1 : ventricularScale)
    );
  }
  let value = 0;
  if (p) value += pAmplitude * g(p.peak, (p.end - p.start) / 5);
  else if (strip.rhythm === "complete") {
    for (const e of strip.independent)
      value += pAmplitude * g(e.peak, (e.end - e.start) / 5);
  } else if (strip.rhythm === "flutter") {
    const u = flutterPhase(strip, at);
    value =
      (flutterProjection[lead] ?? -1) *
      (0.27 * (u < 0.78 ? u / 0.78 : (1 - u) / 0.22) - 0.14);
  } else if (strip.rhythm === "af") {
    // Periodic fine baseline activity, no organised atrial waveform.
    const angle = (2 * Math.PI * at) / strip.ms;
    const n = Math.round(strip.ms * 0.006);
    value =
      atrialScale *
      (0.03 * Math.sin(n * angle + Math.sin(3 * angle)) +
        0.018 * Math.sin((n + 9) * angle) +
        0.012 * Math.sin((n + 17) * angle));
  }
  if (q && t) {
    const w = (q.end - q.start) / 87;
    if (
      strip.rhythm === "vt" ||
      strip.rhythm === "rbbb" ||
      strip.rhythm === "lbbb"
    ) {
      const d = q.end - q.start;
      const pulse = (fraction: number, width: number) =>
        g(q.start + fraction * d, width * d);
      // Illustrative wide-complex morphology with lead-specific polarity.
      // V1/V2 and lateral leads contrast in bundle branch block.
      const rightChest = ["V1", "V2", "V3"].includes(lead);
      if (strip.rhythm === "rbbb") {
        value += rightChest
          ? 0.4 * pulse(0.2, 0.07) -
            0.45 * pulse(0.42, 0.09) +
            1.0 * pulse(0.65, 0.13)
          : ventricularScale *
            (0.95 * pulse(0.3, 0.12) - 0.55 * pulse(0.72, 0.17));
        value +=
          (rightChest ? -0.27 : tAmplitude) *
          g(t.peak, (t.end - t.start) / 5.3);
      } else if (strip.rhythm === "lbbb") {
        const broad = 0.87 * pulse(0.33, 0.15) + 0.91 * pulse(0.65, 0.15);
        const polarity = rightChest
          ? -0.82
          : lead === "V6"
            ? 1
            : ventricularScale;
        value +=
          broad * polarity -
          0.27 * polarity * g(t.peak, (t.end - t.start) / 5.3);
      } else {
        value +=
          ventricularScale *
          (-0.27 * pulse(0.13, 0.1) +
            1.15 * pulse(0.65, 0.19) -
            0.38 * pulse(0.9, 0.12) -
            0.27 * g(t.peak, (t.end - t.start) / 5.3));
      }
      return value * (1 - strip.variant * 0.05);
    }
    const qWave = -g(q.peak - 18 * w, 5 * w);
    const rWave = g(q.peak, 6.4 * w);
    const sWave = -g(q.peak + 22 * w, 7.5 * w);
    const tWave = g(t.peak, (t.end - t.start) / 5.3);
    const st =
      smooth((at - q.end + 4) / 12) * smooth((t.end - at) / (t.end - t.peak));
    const severity = 1 + strip.variant * 0.2;
    if (
      strip.rhythm === "anterior" ||
      strip.rhythm === "inferior" ||
      strip.rhythm === "pericarditis"
    ) {
      const [
        pAmplitude,
        qAmplitude,
        rAmplitude,
        sAmplitude,
        tAmplitude,
        stAmplitude,
      ] = morphologyCoefficients(strip.rhythm, strip.lead ?? "II");
      const pr = p
        ? smooth((at - p.peak) / (p.end - p.peak)) * smooth((q.start - at) / 10)
        : 0;
      value =
        pAmplitude * (p ? g(p.peak, (p.end - p.start) / 5) : 0) +
        qAmplitude * qWave +
        rAmplitude * rWave +
        sAmplitude * sWave +
        tAmplitude * tWave;
      if (strip.rhythm === "pericarditis") {
        value +=
          severity *
          stAmplitude *
          (st *
            (0.8 +
              0.2 *
                Math.max(0, Math.min(1, (at - q.end) / (t.start - q.end)))) -
            0.45 * pr);
      } else {
        value += severity * stAmplitude * st;
      }
    } else {
      value +=
        qAmplitude * qWave +
        rAmplitude * rWave +
        sAmplitude * sWave +
        tAmplitude * tWave;
    }
    if (strip.rhythm === "hyperk" || strip.rhythm === "hypok") {
      value -= tAmplitude * g(t.peak, (t.end - t.start) / 5.3);
      if (strip.rhythm === "hyperk")
        value +=
          0.87 *
          (tAmplitude / 0.36) *
          severity *
          Math.max(0, 1 - Math.abs(at - t.peak) / ((t.end - t.start) * 0.36));
      else
        value +=
          (tAmplitude / 0.36) *
          (0.07 * g(t.peak, (t.end - t.start) / 5.3) -
            0.16 * severity * st +
            0.34 *
              severity *
              g(t.end + (t.end - t.start) * 0.18, (t.end - t.start) / 6));
    }
  }
  return value * (1 - strip.variant * 0.05);
}
function flutterPhase(strip: Strip, at: number) {
  return ((at * 4) / strip.base.ms + 0.1 * strip.variant) % 1;
}
export function studyWave(strip: Strip) {
  if (strip.rhythm === "vf") return stripPose(strip, strip.ms / 3);
  if (["anterior", "inferior", "pericarditis"].includes(strip.rhythm)) {
    const { q, t } = strip.slots[1];
    return stripPose(strip, (q!.end + t!.start) / 2);
  }
  if (["hyperk", "hypok"].includes(strip.rhythm))
    return stripPose(strip, strip.slots[1].t!.peak);
  const e =
    strip.rhythm === "mobitz" || strip.rhythm === "mobitz2"
      ? strip.slots[3].p!
      : strip.rhythm === "complete"
        ? strip.independent[1]
        : ["sinus", "brady", "tachy", "first"].includes(strip.rhythm)
          ? strip.slots[1].p!
          : strip.slots[2].q!;
  return stripPose(strip, e.peak);
}
export function progress(e: CycleEvent | undefined, at: number) {
  return e && at >= e.start && at <= e.end
    ? (at - e.start) / (e.end - e.start)
    : -1;
}
export function stripState(strip: Strip, at: number) {
  const slot = slotAt(strip, at);
  if (strip.rhythm === "vf")
    return {
      slot,
      rhythm: strip.rhythm,
      vf: true,
      af: false,
      frame: { i: 3, u: 0, open: 0, inflow: 0, vent: 0, atrium: 0 },
      blocked: false,
      waiting: false,
      avStop: false,
      infraStop: false,
      a: -1,
      v: -1,
      recovery: -1,
      lvActivation: -1,
      rvActivation: -1,
      event: undefined,
      audible: undefined,
      at,
    };
  const { q, t, close, s2 } = slot;
  const complete = strip.rhythm === "complete";
  const p = complete
    ? [...strip.independent].reverse().find((e) => e.start <= at)
    : slot.p;
  const base = strip.base,
    ms = base.ms;
  const [, , ejectEnd, relaxEnd] = phases(strip.bpm);
  const blocked = !q;
  const a =
      strip.rhythm === "flutter" ? flutterPhase(strip, at) : progress(p, at),
    v = progress(q, at),
    recovery = progress(t, at);
  const event = [p, q, t].find((e) => progress(e, at) >= 0);
  const audible = [slot.s1, s2].find((e) => progress(e, at) >= 0);
  const waiting = !complete && !!p && at >= p.end && (!q || at < q.start);
  // During a pause the ventricles remain in filling. Never recycle a
  // template ventricular beat for a non-conducted atrial impulse.
  const previous = at < (close ?? Infinity);
  // Find the last conducted ventricular beat, including across the strip seam.
  // A blocked atrial interval must never recycle a ventricular contraction.
  let last = slot;
  let elapsed = at - (close ?? Infinity);
  for (
    let offset = previous ? 1 : 0;
    previous && offset <= strip.slots.length;
    offset++
  ) {
    const index = slot.index - offset;
    const candidate =
      strip.slots[(index + strip.slots.length) % strip.slots.length];
    if (candidate.close === undefined) continue;
    last = candidate;
    elapsed = at + (index < 0 ? strip.ms : 0) - candidate.close;
    break;
  }
  const duration =
    last.s2 && last.close !== undefined ? last.s2.start - last.close : 0;
  const phase =
    elapsed < duration
      ? (elapsed / duration) * ejectEnd
      : ejectEnd + (elapsed - duration) / ms;
  const frame = sample(Math.min(1, Math.max(0, phase)), strip.bpm);
  if (phase >= relaxEnd) {
    const remaining =
      previous && close !== undefined ? (close - at) / ms : Infinity;
    frame.vent *= smooth(remaining / 0.15);
    frame.inflow =
      smooth((phase - relaxEnd) / 0.057) * smooth(remaining / 0.03);
    frame.i = 3;
    frame.u = Math.min(1, (phase - relaxEnd) / (1 - relaxEnd));
  }
  // Separate atrial contraction from the duration of AV conduction.
  const sinceP = p ? (at - p.peak) / (complete ? 800 : ms) : -1;
  frame.atrium =
    smooth((sinceP - 0.035) / 0.09) * smooth((0.25 - sinceP) / 0.125);
  if (frame.atrium > 0.05 && frame.i === 3) frame.i = 4;
  const avStop = complete
    ? !!p && at >= p.peak && at < p.end + 75
    : blocked && at >= p!.start;
  const infraStop = strip.rhythm === "mobitz2" && avStop;
  return {
    slot,
    rhythm: strip.rhythm,
    vf: false,
    lvActivation:
      v < 0 ? -1 : strip.rhythm === "lbbb" ? (v - 0.45) / 0.55 : v / 0.55,
    rvActivation:
      v < 0 ? -1 : strip.rhythm === "rbbb" ? (v - 0.45) / 0.55 : v / 0.55,
    af: strip.rhythm === "af",
    frame,
    blocked,
    waiting,
    avStop: avStop && !infraStop,
    infraStop,
    a,
    v,
    recovery,
    event,
    audible,
    at,
  };
}
export type StripState = ReturnType<typeof stripState>;

// LUDB record 56. Keep the original clock and the source sample integer.
// Wave triples are onset, peak and offset, separately annotated in each lead.
export const recordHz = 500,
  recordLength = 5000;
export const recordSeconds = recordLength / recordHz;
export interface RecordedLead {
  label: string;
  gain: number;
  baseline: number;
  adc: number[];
  waves: number[][];
}
export function millivolts(lead: RecordedLead, index: number) {
  return (lead.adc[index] - lead.baseline) / lead.gain;
}
export function recordIndex(t: number) {
  return Math.min(
    recordLength - 1,
    Math.floor(traceAt(t) * recordLength + 1e-8),
  );
}
export function recordPose(index: number) {
  return poseAt(
    Math.max(0, Math.min(recordLength - 1, Math.round(index))) / recordLength,
  );
}
export function pageStart(index: number, span: number) {
  return Math.min(Math.floor(index / span) * span, recordLength - span);
}
export function annotation(lead: RecordedLead, index: number) {
  const i = lead.waves.findIndex(
    ([start, , end]) => index >= start && index <= end,
  );
  return i < 0 ? undefined : ["P", "QRS", "T"][i % 3];
}
export function nextAnnotation(lead: RecordedLead, index: number, d: number) {
  const peaks = lead.waves.map((w) => w[1]);
  return d > 0
    ? (peaks.find((x) => x > index) ?? recordLength - 1)
    : (peaks.reverse().find((x) => x < index) ?? 0);
}
// Only ECG is recorded. Drive a schematic pose from the same lead II
// landmarks for every view. Never extend the beat train into unmarked edges.
export function recordedState(lead: RecordedLead, index: number) {
  const w = lead.waves;
  const marked = index >= w[0][0] && index <= w.at(-1)![2];
  const phaseOf = ([start, , end]: number[]) =>
    index < start || index > end ? -1 : (index - start) / (end - start);
  const rest = { i: 3, u: 1, open: 0, inflow: 0, vent: 0, atrium: 0 };
  let frame = rest,
    a = -1,
    v = -1,
    recovery = -1,
    waiting = false;
  if (marked) {
    let beat = 0;
    while (beat + 3 < w.length && index >= w[beat + 3][0]) beat += 3;
    const [p, q, t] = w.slice(beat, beat + 3);
    a = phaseOf(p);
    v = phaseOf(q);
    recovery = phaseOf(t);
    waiting = index > p[2] && index < q[0];
    const activation = index - p[1];
    const atrium = smooth(activation / 42) * smooth((145 - activation) / 103);
    const j = index < q[1] ? beat - 3 : beat;
    if (j >= 0) {
      const start = w[j + 1][1],
        end = w[j + 2][2];
      const next = w[j + 4]?.[1] ?? end + 200;
      const [, , ejected] = phases(72);
      const phase =
        index <= end
          ? (ejected * (index - start)) / (end - start)
          : ejected + ((1 - ejected) * (index - end)) / (next - end);
      frame = sample(Math.max(0, Math.min(1, phase)), 72);
    }
    if (j < 0) frame = { ...rest, inflow: smooth((q[1] - index) / 14) };
    frame = {
      ...frame,
      atrium,
      i: atrium > 0.05 && frame.i === 3 ? 4 : frame.i,
    };
  }
  return {
    frame,
    a,
    v,
    recovery,
    marked,
    waiting,
    blocked: false,
    avStop: false,
    af: false,
    at: (1000 * index) / recordHz,
  };
}

// Assessment clips use distinct rates, atrial patterns and sound samples.
export function assessmentRate(variant: number, id: string) {
  return (variant === 1 ? 65 : 77) + (id.length % 6);
}

// Teaching shortcuts use the existing event times so they stay aligned at every rate.
export function teachingLandmarks(beat: Beat, strip?: Strip) {
  const beatMark = (id: Mark) =>
    poseAt((beat.events.find((e) => e.id === id)!.peak % beat.ms) / beat.ms);
  if (!strip && (beat.lesion === "split" || beat.lesion === "fixedsplit"))
    return [
      { label: "S1", pose: beatMark("S1") },
      { label: "A2", pose: beatMark("A2") },
      { label: "P2", pose: beatMark("P2") },
    ];
  if (!strip && beat.lesion === "mvp")
    return [
      { label: "S1", pose: beatMark("S1") },
      { label: "Click", pose: beatMark("CLICK") },
      { label: "Late systolic murmur", pose: studyPose(beat) },
      { label: "S2", pose: beatMark("S2") },
    ];
  if (!strip && (beat.lesion === "pda" || beat.lesion === "rub"))
    return [
      {
        label: "Systole",
        pose: poseAt((beat.opening + beat.s2) / (2 * beat.ms)),
      },
      { label: "S2", pose: beatMark("S2") },
      { label: "Early diastole", pose: poseAt((beat.filling + 12) / beat.ms) },
      { label: "Late diastole", pose: poseAt((beat.close - 45) / beat.ms) },
    ];
  if (!strip && (beat.lesion === "s3" || beat.lesion === "s4"))
    return [
      { label: "S1", pose: beatMark("S1") },
      { label: "S2", pose: beatMark("S2") },
      { label: beat.lesion.toUpperCase(), pose: studyPose(beat) },
    ];
  if (!strip && beat.lesion === "ms")
    return [
      { label: "S1", pose: beatMark("S1") },
      { label: "S2", pose: beatMark("S2") },
      { label: "Opening snap", pose: beatMark("OS") },
      { label: "Diastolic rumble", pose: studyPose(beat) },
    ];
  if (!strip && beat.lesion === "ar")
    return [
      { label: "S1", pose: beatMark("S1") },
      { label: "S2", pose: beatMark("S2") },
      { label: "Leak after S2", pose: studyPose(beat) },
    ];
  if (!strip)
    return [
      { label: "S1", pose: beatMark("S1") },
      {
        label: beat.lesion === "normal" ? "Ejection" : "Murmur",
        pose: studyPose(beat),
      },
      { label: "S2", pose: beatMark("S2") },
    ];
  const mark = (label: string, event: CycleEvent) => ({
    label,
    pose: stripPose(strip, event.peak),
  });
  const first = strip.slots[0];
  switch (strip.rhythm) {
    case "anterior":
    case "inferior":
    case "pericarditis":
      return [
        {
          label: "PR segment",
          pose: stripPose(strip, (first.p!.end + first.q!.start) / 2),
        },
        {
          label: "ST segment",
          pose: stripPose(strip, (first.q!.end + first.t!.start) / 2),
        },
        mark("T", first.t!),
      ];
    case "hyperk":
    case "hypok":
      return [
        mark("QRS", first.q!),
        mark("T", first.t!),
        ...(strip.rhythm === "hypok"
          ? [
              {
                label: "U wave",
                pose: stripPose(
                  strip,
                  first.t!.end + (first.t!.end - first.t!.start) * 0.18,
                ),
              },
            ]
          : []),
      ];
    case "brady":
    case "tachy":
      return [
        mark("P", first.p!),
        mark("QRS", first.q!),
        mark("Next QRS", strip.slots[1].q!),
      ];
    case "first":
      return [
        mark("P", first.p!),
        {
          label: "Long PR",
          pose: stripPose(strip, (first.p!.end + first.q!.start) / 2),
        },
        mark("QRS", first.q!),
      ];
    case "mobitz2":
      return [
        mark("Conducted P", strip.slots[2].p!),
        mark("Blocked P wave", strip.slots[3].p!),
        mark("Next QRS", strip.slots[4].q!),
      ];
    case "sinus":
      return [mark("P", first.p!), mark("QRS", first.q!), mark("T", first.t!)];
    case "mobitz":
      return [
        mark("Short PR", first.p!),
        mark("Long PR", strip.slots[2].p!),
        mark("Blocked P wave", strip.slots[3].p!),
      ];
    case "af":
      return [
        mark("R–R 1", strip.slots[1].q!),
        mark("R–R 2", strip.slots[2].q!),
        mark("R–R 3", strip.slots[3].q!),
      ];
    case "flutter":
      return [
        {
          label: "Flutter waves",
          pose: stripPose(strip, first.start + strip.base.ms * 0.85),
        },
        mark("QRS", strip.slots[1].q!),
      ];
    case "svt":
      return [mark("Rapid QRS", first.q!), mark("Next QRS", strip.slots[1].q!)];
    case "vt":
      return [mark("Wide QRS", first.q!), mark("Next QRS", strip.slots[1].q!)];
    case "vf":
      return [
        {
          label: "Disorganised activity",
          pose: stripPose(strip, strip.ms / 3),
        },
        {
          label: "Changing waveform",
          pose: stripPose(strip, (strip.ms * 2) / 3),
        },
      ];
    case "rbbb":
    case "lbbb":
      return [
        {
          label: "Early activation",
          pose: stripPose(
            strip,
            first.q!.start + (first.q!.end - first.q!.start) * 0.25,
          ),
        },
        {
          label: "Delayed activation",
          pose: stripPose(
            strip,
            first.q!.start + (first.q!.end - first.q!.start) * 0.75,
          ),
        },
      ];
    case "complete":
      return [
        mark("Independent P", strip.independent[1]),
        mark("Escape QRS", first.q!),
      ];
  }
}
