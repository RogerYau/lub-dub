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
      ? 0
      : i === 1
        ? smooth(u)
        : i === 2
          ? 1
          : i === 3
            ? 1 - 0.78 * smooth(Math.pow(u, 0.65))
            : 0.22 * (1 - smooth(u));
  const atrium = i === 4 ? smooth(u) : 1 - smooth(t / 0.34);
  return { i, u, open, inflow, vent, atrium };
}
export type View = "Exterior" | "Cutaway" | "Valve";
export type Frame = ReturnType<typeof sample>;
export type Lesion = "normal" | "as" | "mr";
export interface Playback {
  t: number;
  playing: boolean;
  bpm: number;
  rate: number;
  flow: boolean;
  conduction: boolean;
  labels: boolean;
  lesion: Lesion;
  mitral: boolean;
  view: View;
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
export type Mark = "P" | "QRS" | "T" | "S1" | "S2";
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
          : "The mitral and tricuspid valves close. Vibrations at the start of ventricular systole produce S1.",
    },
    {
      id: "S2",
      start: s2,
      peak: s2 + 10,
      end: s2 + Math.min(90, ms * 0.134),
      chamber: "valves",
      text: "The aortic and pulmonary valves close as ventricular pressure falls. The resulting vibrations produce S2.",
    },
  ];
  const opening = close + ms * phases(bpm)[1];
  // Classic teaching examples. Leave a short quiet interval before S2 in AS.
  const start = lesion === "as" ? opening : events[3].start;
  const end = lesion === "as" ? s2 - (s2 - opening) * 0.07 : s2;
  function murmur(at: number) {
    if (lesion === "normal" || at <= start || at >= end) return 0;
    const u = (at - start) / (end - start);
    return lesion === "as"
      ? Math.sin(Math.PI * u) ** 1.4
      : smooth(u / 0.055) * smooth((1 - u) / 0.055);
  }
  return { ms, events, close, s2, opening, lesion, murmur };
}
export type Beat = ReturnType<typeof normalBeat>;
export function loopRange(beat: Beat, loop: Repeat): [number, number] {
  return loop === "systole"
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
  const markers = beat.events.filter((e) => at >= e.start && at <= e.end);
  return markers.find((e) => (e.chamber === "valves") === preferSound);
}

export function mechanics(i: number, lesion: Lesion) {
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
