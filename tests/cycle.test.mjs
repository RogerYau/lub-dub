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
