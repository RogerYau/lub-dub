import { test } from "node:test";
import assert from "node:assert/strict";
import {
  makeStrip,
  stripState,
  stripEcg,
  stripPose,
  stepStrip,
  traceAt,
  speeds,
} from "../src/cycle.ts";
import { synthesise, hz } from "../src/sound.ts";
for (const bpm of [50, 72, 90, 120]) {
  test("Independent P waves and dropped ventricular response at " + bpm, () => {
    const strip = makeStrip(bpm, "mobitz");
    const [one, two, three, blocked, next] = strip.slots;
    assert.ok(one.pr < two.pr && two.pr < three.pr);
    assert.ok(Math.abs(one.pr - next.pr) < 1e-7);
    assert.equal(strip.events.filter((e) => e.id === "P").length, 8);
    for (const id of ["QRS", "T", "S1", "S2"])
      assert.equal(strip.events.filter((e) => e.id === id).length, 6);
    for (const s of strip.slots) {
      assert.ok(
        Math.abs(s.p.start - one.p.start - (s.index * 60000) / bpm) < 1e-6,
      );
      if (s.q) {
        assert.ok(
          s.p.end < s.q.start &&
            s.q.peak < s.s1.start &&
            s.t.end < s.s2.start &&
            s.s2.end <= s.end,
        );
        assert.ok(stripState(strip, s.t.peak).frame.open > 0);
        assert.ok(stripEcg(strip, s.q.peak) > 0.95);
      } else {
        assert.equal(s.pr, undefined);
        assert.ok(stripState(strip, s.p.peak).avStop);
        for (let at = s.start; at < s.end; at += 3) {
          const { frame, v, recovery, audible } = stripState(strip, at);
          assert.equal(frame.open, 0);
          assert.equal(v, -1);
          assert.equal(recovery, -1);
          assert.ok(frame.i >= 3);
          assert.equal(audible, undefined);
          assert.ok(Math.abs(stripEcg(strip, at)) < 0.2);
        }
      }
    }
    const go = stepStrip(strip, blocked.p.peak, 1);
    assert.equal(stripState(strip, traceAt(go) * strip.ms).event, next.p);
    assert.ok(
      Math.abs(
        traceAt(stepStrip(strip, next.p.peak, -1)) * strip.ms - blocked.p.peak,
      ) < 1e-7,
    );
  });
  test("Sinus and AF strips at " + bpm, () => {
    const sinus = makeStrip(bpm, "sinus");
    assert.equal(new Set(sinus.slots.map((s) => Math.round(s.pr))).size, 1);
    const af = makeStrip(bpm, "af");
    assert.equal(af.events.filter((e) => e.id === "P").length, 0);
    assert.ok(new Set(af.slots.map((s) => Math.round(s.rr))).size > 4);
    assert.ok(
      Math.abs(af.slots.reduce((sum, s) => sum + s.rr, 0) - af.ms) < 1e-6,
    );
    for (let at = 0; at < af.ms; at += 7) {
      const state = stripState(af, at);
      assert.equal(state.frame.atrium, 0);
      assert.notEqual(state.frame.i, 4);
      assert.equal(state.a, -1);
      assert.ok(Object.values(state.frame).every(Number.isFinite));
    }
    for (const strip of [sinus, af])
      for (const e of strip.events) {
        const at = traceAt(stripPose(strip, e.peak)) * strip.ms;
        const state = stripState(strip, at);
        assert.equal(e.chamber === "valves" ? state.audible : state.event, e);
      }
  });
}
test("Speed increments and silence across a blocked P wave", () => {
  const strip = makeStrip(72, "mobitz");
  assert.equal(speeds[0], 0.1);
  assert.equal(speeds.at(-1), 1);
  for (const [i, rate] of speeds.entries()) {
    assert.equal(rate, (i + 2) / 20);
    const pcm = synthesise(strip, rate);
    assert.equal(pcm.length, Math.round((strip.ms * hz) / (1000 * rate)));
    for (const s of strip.slots) {
      const samples = pcm.subarray(
        Math.ceil((s.start / strip.ms) * pcm.length),
        Math.ceil((s.end / strip.ms) * pcm.length),
      );
      assert.equal(
        samples.some((v) => v !== 0),
        !!s.q,
      );
    }
  }
});
