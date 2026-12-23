import test from "node:test";
import assert from "node:assert/strict";
import {
  ecgLeads,
  makeStrip,
  standardLeads,
  stripEcg,
  withLead,
} from "../src/cycle.ts";
import { isCoronarySupply, territories } from "../src/mi.ts";

const rhythms = [
  "sinus",
  "brady",
  "tachy",
  "first",
  "mobitz",
  "mobitz2",
  "af",
  "flutter",
  "svt",
  "complete",
  "vt",
  "vf",
  "rbbb",
  "lbbb",
  "anterior",
  "inferior",
  "pericarditis",
  "hyperk",
  "hypok",
];
test("all ECG cases offer twelve synchronised finite traces with lead-specific morphology", () => {
  for (const rhythm of rhythms) {
    const strip = makeStrip(72, rhythm);
    assert.deepEqual(
      [...ecgLeads(rhythm)].sort(),
      [...standardLeads].sort(),
      rhythm,
    );
    const sampled = standardLeads.map((lead) => {
      const view = withLead(strip, lead);
      assert.equal(view.ms, strip.ms);
      assert.equal(view.slots, strip.slots);
      return Array.from({ length: 250 }, (_, i) =>
        stripEcg(view, (i * strip.ms) / 250),
      );
    });
    assert.ok(sampled.every((trace) => trace.every(Number.isFinite)));
    assert.ok(
      sampled.some((trace) =>
        trace.some(
          (value, index) => Math.abs(value - sampled[0][index]) > 0.01,
        ),
      ),
      rhythm,
    );
  }
});

test("simulated sinus, conduction block and regional injury retain limb lead identities", () => {
  for (const rhythm of ["sinus", "mobitz2", "anterior", "inferior"]) {
    const strip = makeStrip(72, rhythm);
    for (let i = 0; i < 220; i++) {
      const at = (i * strip.ms) / 220;
      const v = (lead) => stripEcg(withLead(strip, lead), at);
      assert.ok(Math.abs(v("II") - v("I") - v("III")) < 1e-8);
      assert.ok(Math.abs(v("aVR") + (v("I") + v("II")) / 2) < 1e-8);
    }
  }
});

test("each infarct region maps to at least one coronary structure in the direct atlas", async () => {
  const { readFileSync } = await import("node:fs");
  const glb = readFileSync(new URL("../public/heart.glb", import.meta.url));
  const model = JSON.parse(
    glb.subarray(20, 20 + glb.readUInt32LE(12)).toString(),
  );
  const coronary = model.nodes
    .filter((node) => node.extras.anatomicalGroup === "Coronary artery")
    .map((node) => node.name);
  for (const territory of territories) {
    assert.ok(
      coronary.some((name) => isCoronarySupply(territory.id, name)),
      territory.id,
    );
    assert.ok(
      coronary.some((name) => !isCoronarySupply(territory.id, name)),
      territory.id,
    );
    assert.equal(isCoronarySupply(territory.id, "Left atrium"), false);
  }
});
