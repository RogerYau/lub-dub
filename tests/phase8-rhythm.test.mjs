import { test } from "node:test";
import assert from "node:assert/strict";
import {
  makeStrip,
  stripEcg,
  stripState,
  traceAt,
  studyWave,
  teachingLandmarks,
} from "../src/cycle.ts";
import { synthesise, hz } from "../src/sound.ts";

for (const variant of [0, 1, 2]) {
  for (const rhythm of ["brady", "tachy", "first", "mobitz2"]) {
    test(rhythm + " variant " + variant, () => {
      const strip = makeStrip(90, rhythm, variant);
      const blocked = rhythm === "mobitz2";
      assert.ok(strip.fixed);
      assert.equal(
        strip.events.filter((e) => e.id === "P").length,
        strip.slots.length,
      );
      const conducted = strip.slots.filter((s) => s.q);
      const pr = conducted[0].pr;
      assert.ok(rhythm === "first" ? pr > 200 : pr >= 120 - 1e-6 && pr <= 200);
      assert.ok(conducted.every((s) => Math.abs(s.pr - pr) < 1e-6));
      const rate = (60000 * conducted.length) / strip.ms;
      assert.equal(strip.ventricularBpm, rate);
      if (rhythm === "brady") assert.ok(rate < 60);
      if (rhythm === "tachy") assert.ok(rate > 100);
      assert.equal(conducted.length, blocked ? 6 : strip.slots.length);
      for (const id of ["QRS", "T", "S1", "S2"])
        assert.equal(
          strip.events.filter((e) => e.id === id).length,
          conducted.length,
        );
      for (const slot of strip.slots) {
        assert.ok(
          Math.abs(
            slot.p.start - strip.slots[0].p.start - slot.index * strip.base.ms,
          ) < 1e-6,
        );
        if (slot.q) {
          assert.ok(
            slot.p.end < slot.q.start && slot.q.end - slot.q.start < 120,
          );
          assert.ok(slot.q.peak < slot.s1.start && slot.t.end < slot.s2.start);
          assert.ok(slot.s2.end <= slot.end);
          assert.ok(stripEcg(strip, slot.q.peak) > 0.8);
        } else {
          const state = stripState(strip, slot.p.peak);
          assert.equal(state.infraStop, true);
          assert.equal(state.avStop, false);
          for (let at = slot.start; at < slot.end; at += 5) {
            const moment = stripState(strip, at);
            assert.equal(moment.v, -1);
            assert.equal(moment.frame.open, 0);
            assert.ok(moment.frame.i >= 3);
            assert.equal(moment.audible, undefined);
            assert.ok(Math.abs(stripEcg(strip, at)) < 0.2);
          }
        }
      }
      const at = traceAt(studyWave(strip)) * strip.ms;
      assert.equal(stripState(strip, at).event.id, "P");
      assert.ok(
        teachingLandmarks(strip.base, strip).every((m) =>
          Number.isFinite(m.pose),
        ),
      );
      if (blocked) {
        const pcm = synthesise(strip, 1);
        for (const s of strip.slots.filter((s) => !s.q))
          assert.ok(
            pcm
              .subarray(
                Math.ceil((s.start / 1000) * hz),
                Math.floor((s.end / 1000) * hz),
              )
              .every((x) => x === 0),
          );
      }
    });
  }
}
