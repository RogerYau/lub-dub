import test from "node:test";
import assert from "node:assert/strict";
import {
  normalBeat,
  supportsSystoleLoop,
  loopRange,
  teachingLandmarks,
  traceAt,
} from "../src/cycle.ts";
import { synthesise, hz } from "../src/sound.ts";

for (const bpm of [45, 72, 120]) {
  test(`new sound examples at ${bpm} bpm`, () => {
    const split = normalBeat(bpm, "split");
    const fixed = normalBeat(bpm, "fixedsplit");
    for (const beat of [split, fixed]) {
      const a2 = beat.events.find((e) => e.id === "A2");
      const p2 = beat.events.find((e) => e.id === "P2");
      assert.ok(a2.end < p2.start);
      assert.equal(a2.start, beat.s2);
      assert.equal(p2.start, beat.pulmonaryClose);
      assert.equal(beat.murmur(a2.peak), 0);
      assert.equal(teachingLandmarks(beat).length, 3);
    }
    assert.ok(
      fixed.pulmonaryClose - fixed.s2 > split.pulmonaryClose - split.s2,
    );

    const mvp = normalBeat(bpm, "mvp");
    assert.ok(mvp.events.find((e) => e.id === "CLICK").start === mvp.click);
    assert.equal(mvp.murmur(mvp.click - 1), 0);
    assert.ok(mvp.murmur((mvp.click + mvp.s2) / 2) > 0);
    assert.equal(mvp.murmur(mvp.s2 + 1), 0);

    const pda = normalBeat(bpm, "pda");
    assert.ok(pda.murmur(pda.s2) > pda.murmur(pda.close));
    assert.ok(pda.murmur(pda.s2 + 20) > 0);
    assert.ok(pda.murmur(0) > 0);
    const rub = normalBeat(bpm, "rub");
    assert.ok(rub.murmur(rub.close - 45) > 0);
    assert.ok(rub.murmur((rub.opening + rub.s2) / 2) > 0);
    assert.ok(rub.murmur((rub.filling + 12) % rub.ms) > 0);
    for (const beat of [split, fixed, mvp, pda, rub]) {
      for (const speed of [0.1, 0.5, 1]) {
        const pcm = synthesise(beat, speed);
        assert.equal(pcm.length, Math.round((beat.ms * hz) / (speed * 1000)));
        assert.ok(pcm.every(Number.isFinite));
        const active = beat.events.filter((e) =>
          ["A2", "P2", "CLICK"].includes(e.id),
        );
        for (const e of active) {
          const from = Math.ceil((e.start / beat.ms) * pcm.length);
          const to = Math.ceil((e.end / beat.ms) * pcm.length);
          assert.ok(pcm.subarray(from, to).some((v) => Math.abs(v) > 0.04));
        }
      }
      for (const landmark of teachingLandmarks(beat))
        assert.ok(Number.isFinite(traceAt(landmark.pose)));
      if (beat.lesion !== "mvp") {
        assert.equal(supportsSystoleLoop(beat.lesion), false);
        assert.deepEqual(loopRange(beat, "systole"), [0, 1]);
      }
    }
  });
}
