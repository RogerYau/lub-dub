import { test } from "node:test";
import assert from "node:assert/strict";
import { sample, phases, adjacent } from "../src/cycle.ts";
for (const bpm of [50, 72, 90, 120]) {
  test("cycle invariants at " + bpm + " bpm", () => {
    for (let i = 0; i <= 1000; i++) {
      const frame = sample(i / 1000, bpm);
      for (const value of [frame.open, frame.inflow, frame.vent, frame.atrium])
        assert.ok(value >= 0 && value <= 1);
      assert.equal(frame.inflow * frame.open, 0);
      if (frame.i !== 1) assert.equal(frame.open, 0);
    }
    assert.ok(sample(0.18, bpm).open > 0.96);
    assert.equal(sample(0, bpm).vent, sample(1, bpm).vent);
    const p = phases(bpm);
    assert.equal(sample(p[2], bpm).open, 0);
    assert.equal(sample(adjacent(0.18, bpm, -1), bpm).i, 0);
    assert.equal(sample(adjacent(0.95, bpm, 1), bpm).i, 0);
  });
}
import {
  normalBeat,
  poseAt,
  traceAt,
  describe,
  ecgAt,
  loopRange,
} from "../src/cycle.ts";
import { synthesise, hz } from "../src/sound.ts";
for (const bpm of [50, 72, 90, 120]) {
  test("paired timeline and independent electrical markers at " + bpm, () => {
    const beat = normalBeat(bpm);
    const [p, q, t, s1, s2] = beat.events;
    assert.ok(
      0 < p.start &&
        p.end < q.start &&
        q.peak < s1.start &&
        s1.peak < beat.opening &&
        t.end < s2.start &&
        s2.end < beat.ms,
    );
    for (const e of beat.events) {
      const x = e.peak / beat.ms;
      const phase = poseAt(x);
      assert.ok(Math.abs(traceAt(phase) - x) < 1e-8);
      assert.equal(describe(phase, beat, e.chamber === "valves").id, e.id);
    }
    assert.ok(ecgAt(beat, q.peak) > 0.95);
    const [lo, hi] = loopRange(beat, "systole");
    assert.ok(lo * beat.ms < s1.start && hi * beat.ms > s2.end);
  });
  test("synthesised samples at " + bpm + " across playback speeds", () => {
    const beat = normalBeat(bpm);
    for (const rate of [0.1, 0.25, 0.5, 0.75, 1]) {
      const pcm = synthesise(beat, rate);
      assert.equal(pcm.length, Math.round((beat.ms * hz) / (rate * 1000)));
      const as = normalBeat(bpm, "as"),
        mr = normalBeat(bpm, "mr");
      const extra = synthesise(as, rate),
        leak = synthesise(mr, rate);
      const span = beat.s2 - beat.opening;
      assert.equal(as.murmur(beat.opening), 0);
      assert.ok(as.murmur(beat.opening + span * 0.46) > 0.99);
      assert.equal(as.murmur(beat.s2 - 0.04 * span), 0);
      assert.equal(mr.murmur(beat.opening), 1);
      assert.equal(mr.murmur(beat.opening + 0.9 * span), 1);
      assert.equal(mr.murmur(beat.s2), 0);
      const take = (ms) => Math.ceil((ms / beat.ms) * pcm.length);
      const region = (start, end) => pcm.slice(take(start), take(end));
      for (const e of beat.events.slice(3))
        assert.ok(region(e.start, e.end).some((v) => Math.abs(v) > 0.25));
      const mid = region(beat.events[3].end + 1, beat.s2 - 1);
      assert.ok(mid.every((v) => v === 0));
      assert.ok(
        extra
          .slice(take(beat.events[3].end), take(beat.s2))
          .some((v) => Math.abs(v) > 0.03),
      );
      for (const signal of [extra, leak]) {
        assert.ok(signal.every((v) => Math.abs(v) <= 1));
        assert.deepEqual(signal.slice(take(beat.s2)), pcm.slice(take(beat.s2)));
      }
      const early = take(beat.opening);
      assert.deepEqual(extra.slice(0, early), pcm.slice(0, early));
      assert.notDeepEqual(leak.slice(0, early), pcm.slice(0, early));
    }
  });
}

import { electricalState, mechanics } from "../src/cycle.ts";
test("Explanation tracks electrical and mechanical events independently", () => {
  const beat = normalBeat(72, "mr");
  const [p, q, t, s1, s2] = beat.events;
  assert.equal(electricalState(beat, p.peak).title, "P wave");
  assert.equal(electricalState(beat, p.end + 1).title, "PR segment");
  assert.equal(electricalState(beat, s1.peak).title, "QRS complex");
  assert.equal(electricalState(beat, q.end + 1).title, "ST segment");
  assert.equal(electricalState(beat, t.peak).title, "T wave");
  assert.equal(electricalState(beat, s2.peak).title, "Baseline");
  assert.match(mechanics(0, beat.lesion), /fail to seal/);
  assert.match(s1.text, /gap/);
  assert.equal(describe(poseAt(s2.peak / beat.ms), beat, false), undefined);
});
