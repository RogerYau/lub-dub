import test from "node:test";
import assert from "node:assert/strict";
import {
  normalBeat,
  traceAt,
  studyPose,
  sample,
  describe,
  loopRange,
} from "../src/cycle.ts";
import { synthesise } from "../src/sound.ts";

test("right-sided murmurs are confined to systole and have distinct envelopes", () => {
  for (const bpm of [50, 72, 100, 120]) {
    const tr = normalBeat(bpm, "tr");
    const ps = normalBeat(bpm, "ps");
    const at = (beat, u) => beat.opening + (beat.s2 - beat.opening) * u;
    assert.equal(tr.murmur(tr.s2 + 5), 0);
    assert.equal(ps.murmur(ps.close), 0);
    assert.ok(tr.murmur(tr.close + 30) > 0);
    assert.ok(ps.murmur(at(ps, 0.5)) > ps.murmur(at(ps, 0.12)));
    assert.ok(ps.murmur(at(ps, 0.5)) > ps.murmur(at(ps, 0.8)));
    assert.notDeepEqual(
      synthesise(tr, 1),
      synthesise(normalBeat(bpm, "mr"), 1),
    );
    assert.notDeepEqual(
      synthesise(ps, 1),
      synthesise(normalBeat(bpm, "as"), 1),
    );
  }
});

test("S3 and S4 are extra low-frequency impulses at filling landmarks, without murmurs", () => {
  for (const bpm of [50, 72, 100, 120]) {
    for (const lesion of ["s3", "s4"]) {
      const beat = normalBeat(bpm, lesion);
      const mark = beat.events.find(
        (event) => event.id === lesion.toUpperCase(),
      );
      const pose = studyPose(beat);
      assert.equal(sample(pose, bpm).i, lesion === "s3" ? 3 : 4);
      assert.equal(describe(pose, beat, true).id, mark.id);
      assert.deepEqual(loopRange(beat, "systole"), [0, 1]);
      for (let i = 0; i < 100; i++)
        assert.equal(beat.murmur((i * beat.ms) / 100), 0);
      for (const rate of [0.5, 1]) {
        const baseline = synthesise(normalBeat(bpm), rate);
        const pcm = synthesise(beat, rate);
        const difference = pcm.map((value, i) => value - baseline[i]);
        assert.ok(difference.some((value) => Math.abs(value) > 0.15));
        const start = Math.ceil((mark.start * pcm.length) / beat.ms);
        for (let i = 0; i < pcm.length; i++) {
          const elapsed = (i - start + pcm.length) % pcm.length;
          if (elapsed > 1200) assert.ok(Math.abs(difference[i]) < 0.000001);
        }
      }
      assert.ok(Math.abs(traceAt(pose) * beat.ms - mark.peak) < 0.001);
    }
  }
});
