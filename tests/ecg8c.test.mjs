import test from "node:test";
import assert from "node:assert/strict";
import {
  makeStrip,
  withLead,
  ecgLeads,
  stripEcg,
  stripState,
  teachingLandmarks,
} from "../src/cycle.ts";

const cases = ["anterior", "inferior", "pericarditis", "hyperk", "hypok"];
const st = (strip) => {
  const { q, t } = strip.slots[0];
  return stripEcg(strip, (q.end + t.start) / 2);
};
test("localisation and reciprocal lead views share one simulated clock", () => {
  for (const [rhythm, positive, negative] of [
    ["anterior", ["V2", "V3", "V4"], ["II", "III", "aVF"]],
    ["inferior", ["II", "III", "aVF"], ["aVL"]],
    ["pericarditis", ["I", "II", "V3", "V5"], ["aVR"]],
  ]) {
    const strip = makeStrip(72, rhythm);
    for (const lead of [...positive, ...negative]) {
      assert.ok(ecgLeads(rhythm).includes(lead));
      const view = withLead(strip, lead);
      assert.equal(view.slots, strip.slots);
      assert.equal(view.ms, strip.ms);
      assert.ok(positive.includes(lead) ? st(view) > 0.1 : st(view) < -0.1);
    }
  }
});
test("potassium examples depict peaked T or flattened T and U wave", () => {
  const hyper = makeStrip(72, "hyperk");
  const hypo = makeStrip(72, "hypok");
  const { t } = hypo.slots[0];
  assert.ok(stripEcg(hyper, t.peak) > 0.7);
  assert.ok(Math.abs(stripEcg(hypo, t.peak)) < 0.2);
  assert.ok(stripEcg(hypo, t.end + (t.end - t.start) * 0.18) > 0.2);
});
test("ECG morphology examples retain sinus conduction, finite traces and distinct practice variants", () => {
  for (const rhythm of cases) {
    const base = makeStrip(72, rhythm);
    for (const variant of [0, 1, 2]) {
      const strip = makeStrip(72, rhythm, variant);
      const { p, q, t } = strip.slots[0];
      assert.ok(p.end < q.start && q.end < t.start);
      assert.ok(!stripState(strip, q.peak).blocked);
      assert.ok(
        teachingLandmarks(strip.base, strip).every((m) =>
          Number.isFinite(m.pose),
        ),
      );
      for (let at = 0; at < strip.ms; at += 5)
        assert.ok(Number.isFinite(stripEcg(strip, at)));
      if (variant)
        assert.notEqual(stripEcg(strip, t.peak), stripEcg(base, t.peak));
    }
  }
});
