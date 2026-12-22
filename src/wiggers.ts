import { phases, smooth, type Beat } from "./cycle.ts";

// The schematic follows the existing valve event positions. Values are relative
// drawing coordinates only, without an implied pressure/volume calibration.
export function physiology(beat: Beat, x: number) {
  const a = beat.close / beat.ms,
    b = beat.opening / beat.ms,
    c = beat.s2 / beat.ms,
    d = beat.filling / beat.ms;
  const t = (x - a + 1) % 1;
  const eject = b - a,
    relax = c - a,
    fill = d - a;
  const interp = (u: number, points: [number, number][]) => {
    for (let i = 1; i < points.length; i++) {
      const [end, high] = points[i];
      const [start, low] = points[i - 1];
      if (u <= end)
        return low + (high - low) * smooth((u - start) / (end - start));
    }
    return points.at(-1)![1];
  };
  const peak = eject + (relax - eject) * 0.43;
  const notch = relax + (fill - relax) * 0.13;
  const atrial = phases(60000 / beat.ms)[4];
  return {
    ventricle: interp(t, [
      [0, 0.13],
      [eject, 0.62],
      [peak, 0.98],
      [relax, 0.7],
      [fill, 0.06],
      [atrial, 0.04],
      [1, 0.13],
    ]),
    aorta: interp(t, [
      [0, 0.65],
      [eject, 0.62],
      [peak, 0.92],
      [relax, 0.7],
      [notch, 0.66],
      [notch + 0.018, 0.72],
      [1, 0.65],
    ]),
    atrium: interp(t, [
      [0, 0.13],
      [eject, 0.1],
      [peak, 0.055],
      [relax, 0.095],
      [fill, 0.06],
      [fill + 0.05, 0.035],
      [atrial, 0.045],
      [1, 0.13],
    ]),
    volume: interp(t, [
      [0, 1],
      [eject, 1],
      [relax, 0.12],
      [fill, 0.12],
      [fill + (atrial - fill) * 0.32, 0.72],
      [atrial, 0.82],
      [1, 1],
    ]),
  };
}
