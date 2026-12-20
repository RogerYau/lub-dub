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
    for (const rate of [0.25, 0.5, 1, 1.5, 2]) {
      const pcm = synthesise(beat, rate, false);
      assert.equal(pcm.length, Math.round((beat.ms * hz) / (rate * 1000)));
      const extra = synthesise(beat, rate, true);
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
      assert.ok(extra.every((v) => Math.abs(v) <= 1));
    }
  });
}
