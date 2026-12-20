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
  recording: boolean;
  bpm: number;
  rate: number;
  flow: boolean;
  conduction: boolean;
  labels: boolean;
  lesion: Lesion;
  rhythm: Rhythm | null;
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

// The ECG clock spans a whole strip. Event times are absolute simulated ms.
// An atrial impulse is independent of whether a ventricular response follows.
export type Rhythm = "sinus" | "mobitz" | "af";
export const sinusBeats = 6;
export const speeds = Array.from({ length: 39 }, (_, i) => (i + 2) / 20);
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
export function makeStrip(bpm: number, rhythm: Rhythm) {
  const base = normalBeat(bpm);
  const { ms } = base;
  const [p, q, t, s1, s2] = base.events;
  // AF intervals average one nominal cycle, including across the loop.
  const lengths =
    rhythm === "af"
      ? [1.23, 0.8, 1.06, 0.87, 1.21, 0.83]
      : (Array(rhythm === "mobitz" ? 8 : sinusBeats).fill(1) as number[]);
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
    if (rhythm !== "af") {
      slot.p = shift(
        p,
        start + (rhythm === "mobitz" ? ms * 0.04 - p.start : 0),
      );
      events.push(slot.p);
    }
    if (rhythm !== "mobitz" || index % 4 !== 3) {
      let close = start + base.close;
      if (rhythm === "mobitz") {
        // Shorten the illustrative delays at faster atrial rates.
        const pr = [
          Math.min(150, 0.23 * ms),
          Math.min(230, 0.3 * ms),
          Math.min(280, 0.35 * ms),
        ][index % 4];
        close = slot.p!.start + pr + (base.close - q.start);
      }
      if (rhythm === "af") close = start + 0.154 * ms;
      const delta = close - base.close;
      // Keep recovery and the S2 envelope inside even the shortest interval.
      const recovery = Math.min(base.s2 + delta, end - (s2.end - s2.start) - 1);
      slot.close = close;
      slot.q = shift(q, delta);
      slot.t = shift(t, recovery - base.s2);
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
  events.sort((a, b) => a.peak - b.peak);
  return { bpm, rhythm, slots, events, ms: start, base };
}
export type Strip = ReturnType<typeof makeStrip>;

export function slotAt(strip: Strip, at: number) {
  return strip.slots.find((s) => at < s.end) ?? strip.slots.at(-1)!;
}
export function stripPose(strip: Strip, at: number) {
  return poseAt(Math.max(0, Math.min(1 - 1e-8, at / strip.ms)));
}
export function stepStrip(strip: Strip, at: number, d: number) {
  const events = strip.events.filter((e) => e.chamber !== "valves");
  const event =
    d > 0
      ? (events.find((e) => e.peak > at + 0.01) ?? events[0])
      : ([...events].reverse().find((e) => e.peak < at - 0.01) ??
        events.at(-1)!);
  return stripPose(strip, event.peak);
}
export function stripEcg(strip: Strip, at: number) {
  const { p, q, t } = slotAt(strip, at);
  const g = (x: number, s: number) => Math.exp(-0.5 * ((at - x) / s) ** 2);
  let value = 0;
  if (p) value += 0.185 * g(p.peak, (p.end - p.start) / 5);
  else {
    // Periodic fine baseline activity, no organised atrial waveform.
    const angle = (2 * Math.PI * at) / strip.ms;
    const n = Math.round(strip.ms * 0.006);
    value =
      0.03 * Math.sin(n * angle + Math.sin(3 * angle)) +
      0.018 * Math.sin((n + 9) * angle) +
      0.012 * Math.sin((n + 17) * angle);
  }
  if (q && t) {
    const w = (q.end - q.start) / 87;
    value +=
      -0.145 * g(q.peak - 18 * w, 5 * w) +
      1.06 * g(q.peak, 6.4 * w) -
      0.325 * g(q.peak + 22 * w, 7.5 * w) +
      0.36 * g(t.peak, (t.end - t.start) / 5.3);
  }
  return value;
}
export function progress(e: CycleEvent | undefined, at: number) {
  return e && at >= e.start && at <= e.end
    ? (at - e.start) / (e.end - e.start)
    : -1;
}
export function stripState(strip: Strip, at: number) {
  const slot = slotAt(strip, at);
  const { p, q, t, close, s2 } = slot;
  const base = strip.base,
    ms = base.ms;
  const [, , ejectEnd, relaxEnd] = phases(strip.bpm);
  const blocked = !q;
  const a = progress(p, at),
    v = progress(q, at),
    recovery = progress(t, at);
  const event = [p, q, t].find((e) => progress(e, at) >= 0);
  const audible = [slot.s1, s2].find((e) => progress(e, at) >= 0);
  const waiting = !!p && at >= p.end && (!q || at < q.start);
  // During a pause the ventricles remain in filling. Never recycle a
  // template ventricular beat for a non-conducted atrial impulse.
  const prior = strip.slots.at(slot.index - 1)!;
  const previous = at < (close ?? Infinity);
  const last = previous ? prior : slot;
  const local = at + (previous && slot.index === 0 ? strip.ms : 0);
  const elapsed = local - (last.close ?? -Infinity);
  const duration =
    last.s2 && last.close !== undefined ? last.s2.start - last.close : 0;
  const phase =
    elapsed < duration
      ? (elapsed / duration) * ejectEnd
      : ejectEnd + (elapsed - duration) / ms;
  const frame = sample(Math.min(0.86, phase), strip.bpm);
  if (phase >= relaxEnd) {
    const remaining =
      previous && close !== undefined ? (close - at) / ms : Infinity;
    frame.vent *= smooth(remaining / 0.15);
    frame.inflow *= smooth(remaining / 0.03);
    frame.u = Math.min(1, (phase - relaxEnd) / (0.86 - relaxEnd));
  }
  // Separate atrial contraction from the duration of AV conduction.
  const sinceP = p ? (at - p.peak) / ms : -1;
  frame.atrium = smooth(sinceP / 0.13) * smooth((0.46 - sinceP) / 0.33);
  if (sinceP > 0 && sinceP < 0.13 && frame.i === 3) frame.i = 4;
  const avStop = blocked && at >= p!.start;
  return {
    slot,
    af: strip.rhythm === "af",
    frame,
    blocked,
    waiting,
    avStop,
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
      frame = sample(phase, 72);
    }
    frame = { ...frame, atrium };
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
