import type { Beat, Strip } from "./cycle";
import {
  defaultListening,
  murmurGain,
  toneGain,
  type Listening,
} from "./listening.ts";
import { pairs } from "./tones.ts";

export const hz = 24000;

// Two cascaded bandpass sections shape broadband turbulence. The response
// varies between the softer ejection sound and the brighter blowing jets.
function resonator(f: number, quality: number) {
  const w = (2 * Math.PI * f) / hz,
    alpha = Math.sin(w) / (2 * quality);
  const b = alpha / (1 + alpha),
    c = (2 * Math.cos(w)) / (1 + alpha),
    d = (1 - alpha) / (1 + alpha);
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  return (x: number) => {
    const y = b * (x - x2) + c * y1 - d * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

// Slow playback spaces the impulses out. Keep the sampled transients at
// their native pitch rather than stretching a "lub" into a sustained note.
export function synthesise(
  beat: Beat | Strip,
  rate: number,
  voice = 0,
  listening: Listening = defaultListening,
) {
  const pcm = new Float32Array(Math.round((beat.ms * hz) / (rate * 1000)));
  const index = (ms: number) => Math.ceil((ms / beat.ms) * pcm.length);
  const lesion = "lesion" in beat ? beat.lesion : "normal";
  for (const e of beat.events) {
    if (e.chamber !== "valves") continue;
    const gain = toneGain(e.id, lesion, listening.site);
    if (e.id === "S3" || e.id === "S4") {
      const start = index(e.start);
      const count = Math.min(index(e.end) - start, Math.round(hz * 0.045));
      const f = (e.id === "S3" ? 46 : 36) * [1, 0.92, 1.08][voice];
      for (let j = 0; j < count; j++) {
        const t = j / hz;
        const fade = Math.sin((Math.PI * j) / count) ** 2;
        pcm[(start + j + pcm.length) % pcm.length] +=
          gain *
          0.35 *
          fade *
          (Math.sin(2 * Math.PI * f * t) +
            0.19 * Math.sin(4 * Math.PI * f * t));
      }
      continue;
    }
    if (e.id === "OS" || e.id === "CLICK") {
      const start = index(e.start);
      const count = Math.min(
        index(e.end) - start,
        Math.round(hz * (e.id === "CLICK" ? 0.019 : 0.027)),
      );
      for (let j = 0; j < count; j++) {
        const t = j / hz;
        const fade = Math.min(1, j / 24, (count - j) / 48);
        pcm[(start + j + pcm.length) % pcm.length] +=
          gain *
          0.57 *
          fade *
          Math.exp(-t * 145) *
          (Math.sin(2 * Math.PI * 285 * t) +
            0.45 * Math.sin(2 * Math.PI * 460 * t));
      }
      continue;
    }
    if (e.id === "A2" || e.id === "P2") {
      const start = index(e.start);
      const count = Math.min(index(e.end) - start, Math.round(hz * 0.026));
      const freq = e.id === "A2" ? 133 : 165;
      for (let j = 0; j < count; j++) {
        const t = j / hz;
        const fade = Math.min(1, j / 36, (count - j) / 55);
        pcm[(start + j + pcm.length) % pcm.length] +=
          gain *
          (e.id === "A2" ? 0.61 : 0.46) *
          fade *
          Math.exp(-t * 100) *
          (Math.sin(2 * Math.PI * freq * t) +
            0.25 * Math.sin(4 * Math.PI * freq * t));
      }
      continue;
    }
    const first = e.id === "S1";
    const src = pairs[voice][first ? 0 : 1];
    const length = src.length * 3;
    const start = Math.max(
      index(e.start),
      index(e.peak) - Math.round(length * (first ? 0.41 : 0.32)),
    );
    const count = Math.min(length, index(e.end) - start);
    for (let j = 0; j < count; j++) {
      const i = Math.floor(j / 3),
        frac = (j % 3) / 3;
      const v = src[i] * (1 - frac) + (src[i + 1] ?? 0) * frac;
      const tail = Math.min(1, (count - 1 - j) / 110);
      pcm[start + j] = gain * v * tail * (first ? 0.76 : 0.72);
    }
  }
  if (!("murmur" in beat) || beat.lesion === "normal") return pcm;
  let seed = 134279 + voice * 80653;
  const as = beat.lesion === "as" || beat.lesion === "ps",
    ps = beat.lesion === "ps",
    tr = beat.lesion === "tr",
    ar = beat.lesion === "ar",
    ms = beat.lesion === "ms";
  const rub = beat.lesion === "rub";
  const pda = beat.lesion === "pda";
  const pitch = [1, 0.91, 1.09][voice];
  const low = resonator(
    (rub
      ? 260
      : pda
        ? 185
        : ms
          ? 46
          : ps
            ? 175
            : as
              ? 133
              : ar
                ? 320
                : tr
                  ? 190
                  : 230) * pitch,
    as ? 1.3 : 0.8,
  );
  const high = resonator(
    (rub
      ? 730
      : pda
        ? 315
        : ms
          ? 88
          : ps
            ? 280
            : as
              ? 218
              : ar
                ? 430
                : tr
                  ? 290
                  : 345) * pitch,
    0.85,
  );
  const texture = resonator(71, 1.25);
  // Render cyclically from the murmur onset so an AR tail wraps seamlessly
  // through time zero. The waveform display uses these exact PCM samples.
  const start = index(ms ? beat.snap : ar ? beat.s2 : beat.close);
  for (let j = 0; j < pcm.length; j++) {
    const i = (start + j) % pcm.length;
    const amplitude =
      beat.murmur((i / pcm.length) * beat.ms) *
      murmurGain(beat.lesion, listening);
    if (amplitude <= 0) continue;
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    const n = seed / 2147483648;
    const noise =
      high(low(n)) * (ms ? 5 : as ? 3.5 : 1.75) +
      (ms ? 1.7 : as ? 0.9 : 0.15) * texture(n);
    const rough = rub
      ? (0.28 + 0.72 * Math.abs(Math.sin((j / hz) * 2 * Math.PI * 37))) *
        (noise + 0.65 * n)
      : noise;
    const mixed =
      pcm[i] +
      amplitude * (ms ? 0.55 : as ? 0.42 : 0.34) * Math.tanh(rough * 1.8);
    pcm[i] = Math.max(-0.98, Math.min(0.98, mixed));
  }
  return pcm;
}
