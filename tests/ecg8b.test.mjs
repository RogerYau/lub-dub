import test from "node:test";
import assert from "node:assert/strict";
import {
  makeStrip,
  stripState,
  stripEcg,
  studyWave,
  stepStrip,
} from "../src/cycle.ts";

test("VF has no discrete waves, contractions, or beat sounds", () => {
  for (let variant = 0; variant < 3; variant++) {
    const strip = makeStrip(72, "vf", variant);
    assert.equal(strip.ventricularBpm, 0);
    assert.equal(strip.events.length, 0);
    for (let i = 0; i < 100; i++) {
      const at = (strip.ms * i) / 100;
      const state = stripState(strip, at);
      assert.equal(state.vf, true);
      assert.equal(state.blocked, false);
      assert.deepEqual(
        [
          state.frame.open,
          state.frame.inflow,
          state.frame.vent,
          state.frame.atrium,
        ],
        [0, 0, 0, 0],
      );
      assert.equal(state.audible, undefined);
      assert.ok(Number.isFinite(stripEcg(strip, at)));
    }
    assert.ok(Number.isFinite(studyWave(strip)));
    assert.ok(Number.isFinite(stepStrip(strip, 0, 1)));
  }
});

test("VT is a regular wide ventricular rhythm without conducted P waves", () => {
  for (let variant = 0; variant < 3; variant++) {
    const strip = makeStrip(72, "vt", variant);
    assert.ok(strip.ventricularBpm > 100);
    assert.equal(strip.events.filter((e) => e.id === "P").length, 0);
    assert.ok(
      strip.slots.every(
        (s) =>
          s.q.end - s.q.start >= 120 && Math.abs(s.rr - strip.base.ms) < 0.001,
      ),
    );
  }
});

test("BBB has illustrative lead and sequential ventricular activation", () => {
  for (const [rhythm, lead, early, delayed] of [
    ["rbbb", "V1", "lvActivation", "rvActivation"],
    ["lbbb", "V6", "rvActivation", "lvActivation"],
  ]) {
    const strip = makeStrip(72, rhythm);
    assert.equal(strip.lead, lead);
    for (const slot of strip.slots) {
      assert.ok(slot.p && slot.q.end - slot.q.start >= 120);
      const duration = slot.q.end - slot.q.start;
      const state = stripState(strip, slot.q.start + duration * 0.25);
      assert.ok(state[early] >= 0 && state[early] <= 1);
      assert.ok(state[delayed] < 0);
      assert.ok(stripState(strip, slot.q.start + duration * 0.75)[delayed] > 0);
    }
  }
});
