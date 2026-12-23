import test from "node:test";
import assert from "node:assert/strict";
import { territories, territoryWeight, leadRelation } from "../src/mi.ts";
import { venousAttachment } from "../src/motion.ts";
import {
  normalBeat,
  pulmonaryOpening,
  tricuspidOpening,
  mitralOpening,
  rightVentricularMotion,
  sample,
  poseAt,
  phases,
  makeStrip,
  stripState,
} from "../src/cycle.ts";

test("conventional MI lead groups and additional leads", () => {
  const expected = {
    septal: ["V1", "V2"],
    anterior: ["V2", "V3", "V4"],
    lateral: ["I", "aVL", "V5", "V6"],
    inferior: ["II", "III", "aVF"],
    posterior: ["V7", "V8", "V9"],
    right: ["V3R", "V4R"],
  };
  for (const region of territories) {
    assert.deepEqual(region.elevation, expected[region.id]);
    for (const lead of region.elevation)
      assert.equal(leadRelation(region, lead), "elevation");
    for (const lead of region.reciprocal)
      assert.equal(leadRelation(region, lead), "reciprocal");
    assert.equal(leadRelation(region, "aVR"), "other");
    assert.equal(territoryWeight(region.id, "Left atrium", 0.5, -0.5, 0.5), 0);
  }
  assert.ok(
    territoryWeight("anterior", "Left ventricle", 0.5, -0.5, 0.6) > 0.8,
  );
  assert.ok(
    territoryWeight("posterior", "Left ventricle", 0.5, -0.5, -0.6) > 0.8,
  );
  assert.equal(
    territoryWeight("posterior", "Left ventricle", 0.5, -0.5, 0.6),
    0,
  );
  assert.equal(territoryWeight("right", "Left ventricle", 0.5, -0.5, 0.6), 0);
});

test("both caval veins follow their atrial attachments and taper to fixed distal ends", () => {
  assert.equal(venousAttachment("Superior vena cava", -0.7, 1.4), 0);
  assert.equal(venousAttachment("Inferior vena cava", -0.7, -1.15), 0);
  assert.ok(venousAttachment("Superior vena cava", -0.7, 0.77) > 0.95);
  assert.ok(venousAttachment("Inferior vena cava", -0.7, -0.75) > 0.95);
});

test("normal contraction begins after AV closure, and atrial contraction releases early", () => {
  for (const bpm of [48, 72, 120]) {
    const [, open, close, filling] = phases(bpm);
    assert.ok(sample(open / 2, bpm).vent > 0);
    assert.equal(sample(open / 2, bpm).open, 0);
    assert.equal(sample(close, bpm).vent, 1);
    assert.equal(sample((close + filling) / 2, bpm).inflow, 0);
    assert.equal(sample(0.1, bpm).atrium, 0);
    assert.equal(sample(0, bpm).atrium, sample(1, bpm).atrium);
  }
});

test("delayed P2 never opens tricuspid valve before pulmonary outflow closes", () => {
  for (const bpm of [48, 72, 120])
    for (const lesion of ["normal", "split", "fixedsplit"]) {
      const beat = normalBeat(bpm, lesion);
      assert.ok(
        Math.abs(rightVentricularMotion(beat, beat.pulmonaryClose, 1) - 1) <
          1e-7,
      );
      for (let step = 0; step < 1000; step++) {
        const at = (step * beat.ms) / 1000;
        const f = sample(poseAt(at / beat.ms), bpm);
        assert.equal(
          pulmonaryOpening(beat, at, f.open) *
            tricuspidOpening(beat, at, f.inflow),
          0,
        );
      }
    }
});

test("blocked beats fill without re-triggering or retaining ventricular shortening", () => {
  const strip = makeStrip(72, "mobitz2");
  for (const slot of strip.slots.filter((slot) => !slot.q)) {
    const f = stripState(strip, slot.end - 10).frame;
    assert.equal(f.open, 0);
    assert.ok(f.vent < 0.01);
    assert.ok(f.inflow > 0.9);
  }
});

test("each myocardial territory highlights a bounded portion of the direct heart model", async () => {
  const { readFileSync } = await import("node:fs");
  const glb = readFileSync(new URL("../public/heart.glb", import.meta.url));
  const size = glb.readUInt32LE(12);
  const model = JSON.parse(glb.subarray(20, 20 + size).toString());
  const bin = 28 + size;
  for (const region of territories) {
    const name = region.id === "right" ? "Right ventricle" : "Left ventricle";
    const node = model.nodes.find((node) => node.name === name);
    const accessor =
      model.accessors[
        model.meshes[node.mesh].primitives[0].attributes.POSITION
      ];
    const view = model.bufferViews[accessor.bufferView];
    const offset = bin + view.byteOffset + (accessor.byteOffset ?? 0);
    let highlighted = 0;
    for (let i = 0; i < accessor.count; i++) {
      const point = [0, 1, 2].map(
        (axis) =>
          glb.readFloatLE(offset + i * 12 + axis * 4) + node.translation[axis],
      );
      if (territoryWeight(region.id, name, ...point) > 0.5) highlighted++;
    }
    assert.ok(
      highlighted > accessor.count * 0.015,
      region.id + " has a visible region",
    );
    assert.ok(
      highlighted < accessor.count * 0.8,
      region.id + " leaves other wall regions distinct",
    );
  }
});

test("mitral stenosis reaches its restricted excursion at the opening snap", () => {
  for (const bpm of [48, 72, 120]) {
    const beat = normalBeat(bpm, "ms");
    assert.equal(mitralOpening(beat, beat.filling - 1, 0), 0);
    assert.equal(mitralOpening(beat, beat.filling, 0), 0);
    assert.ok(mitralOpening(beat, beat.snap - 6, 0) < 1);
    assert.equal(mitralOpening(beat, beat.snap, 0), 1);
    assert.equal(mitralOpening(beat, beat.close, 0), 0);
  }
});
