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
export interface Playback {
  t: number;
  playing: boolean;
  bpm: number;
  rate: number;
  flow: boolean;
  labels: boolean;
  restricted: boolean;
  view: View;
}
export function adjacent(t: number, bpm: number, direction: number) {
  const starts = phases(bpm).slice(0, -1);
  const i = sample(t, bpm).i;
  const j = (i + direction + 5) % 5;
  return (starts[j] + (starts[j + 1] ?? 1)) / 2;
}
