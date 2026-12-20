import type { Beat } from "./cycle";

// Render at the requested duration instead of resampling a recording. Slower
// playback stretches the envelopes and spacing, but preserves oscillator pitch.
export const hz = 24000;
export function synthesise(beat: Beat, rate: number) {
  const pcm = new Float32Array(Math.round((beat.ms * hz) / (rate * 1000)));
  const tau = Math.PI * 2;
  let seed = 13227,
    low = 0,
    high = 0;
  for (let i = 0; i < pcm.length; i++) {
    const ms = (i / pcm.length) * beat.ms;
    for (let k = 3; k <= 4; k++) {
      const e = beat.events[k];
      if (ms < e.start || ms > e.end) continue;
      const u = (ms - e.start) / (e.end - e.start);
      const s = (ms - e.start) / rate / 1000;
      const f = k === 3 ? 58 : 82;
      const env = (1 - Math.exp(-26 * u)) * Math.exp(-4 * u) * (1 - u ** 4);
      const second = Math.max(0, u - 0.22);
      pcm[i] +=
        env *
          (0.77 * Math.sin(tau * s * f) +
            0.36 * Math.sin(tau * s * f * 1.89) +
            0.17 * Math.sin(tau * s * f * 2.55)) +
        (1 - Math.exp(-32 * second)) *
          Math.exp(-5 * second) *
          (1 - u ** 4) *
          0.35 *
          Math.sin(tau * s * f * 1.36);
    }
    const amplitude = beat.murmur(ms);
    if (amplitude > 0) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      const n = seed / 2147483648;
      // A brighter, more even blowing sound for mitral regurgitation.
      const blowing = beat.lesion === "mr";
      low += (blowing ? 0.18 : 0.115) * (n - low);
      high += (blowing ? 0.06 : 0.029) * (n - high);
      pcm[i] += (low - high) * amplitude * (blowing ? 0.68 : 1.05);
    }
  }
  return pcm;
}
