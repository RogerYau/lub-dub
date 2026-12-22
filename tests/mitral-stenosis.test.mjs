import test from "node:test";
import assert from "node:assert/strict";
import { normalBeat, traceAt, studyPose } from "../src/cycle.ts";
import { synthesise, hz } from "../src/sound.ts";

test("mitral stenosis has a snap and rumble in diastole across supported rates", () => {
  for (const bpm of [45, 72, 100, 120]) {
    const beat = normalBeat(bpm, "ms");
    const os = beat.events.find((event) => event.id === "OS");
    assert.ok(os.peak > beat.s2 && os.peak > beat.filling);
    assert.equal(beat.murmur((beat.close + beat.s2) / 2), 0);
    const duration = beat.ms - os.peak + beat.close;
    const amplitude = (u) => beat.murmur((os.peak + duration * u) % beat.ms);
    assert.ok(amplitude(0.9) > amplitude(0.6));
    assert.ok(beat.murmur(traceAt(studyPose(beat)) * beat.ms) > 0);
  }
});

test("opening snap and rumble are audible in synthesised PCM", () => {
  const beat = normalBeat(72, "ms");
  const pcm = synthesise(beat, 1);
  const energy = (start, end) => {
    const samples = pcm.slice(
      Math.round((start * hz) / 1000),
      Math.round((end * hz) / 1000),
    );
    return samples.reduce((sum, v) => sum + v * v, 0) / samples.length;
  };
  assert.ok(energy(beat.snap - 4, beat.snap + 23) > 0.0001);
  assert.ok(energy(beat.snap + 45, beat.snap + 95) > 0.0001);
  assert.ok(energy(40, 100) > 0.0001);
  assert.ok(energy(beat.opening + 100, beat.s2 - 20) < 0.001);
});
