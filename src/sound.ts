import type { Beat, Strip } from "./cycle";

// Render at the requested duration instead of resampling a recording. Slower
// playback stretches the envelopes and spacing, but preserves oscillator pitch.
export const hz = 24000;
export function synthesise(beat: Beat | Strip, rate: number) {
  const pcm = new Float32Array(Math.round((beat.ms * hz) / (rate * 1000)));
  const tau = Math.PI * 2;
  let seed = 13227,
    low = 0,
    high = 0;
  const index = (ms: number) => Math.ceil((ms / beat.ms) * pcm.length);
  for (const e of beat.events) {
    if (e.chamber !== "valves") continue;
    const stop = Math.min(pcm.length, index(e.end));
    for (let i = index(e.start); i < stop; i++) {
      const ms = (i / pcm.length) * beat.ms;
      if (ms < e.start || ms > e.end) continue;
      const u = (ms - e.start) / (e.end - e.start);
      const s = (ms - e.start) / rate / 1000;
      const f = e.id === "S1" ? 58 : 82;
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
  }
  if (!("murmur" in beat) || beat.lesion === "normal") return pcm;
  for (let i = index(beat.close); i < index(beat.s2); i++) {
    const ms = (i / pcm.length) * beat.ms;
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
