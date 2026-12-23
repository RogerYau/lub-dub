import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const model = readFileSync(new URL("../public/heart.glb", import.meta.url));
const jsonLength = model.readUInt32LE(12);
const gltf = JSON.parse(model.subarray(20, 20 + jsonLength).toString());
const meshes = gltf.nodes.filter((node) => node.mesh !== undefined);
const group = (name) =>
  meshes.filter((node) => node.extras?.anatomicalGroup === name);

test("direct BodyParts3D heart retains separate, attributed anatomical parts", () => {
  assert.equal(model.toString("ascii", 0, 4), "glTF");
  assert.equal(model.readUInt32LE(4), 2);
  assert.equal(model.readUInt32LE(8), model.length);
  assert.match(JSON.stringify(gltf.asset), /BodyParts3D/);
  assert.match(JSON.stringify(gltf.asset), /CC BY 4\.0|Attribution 4\.0/i);
  assert.deepEqual(
    group("Myocardium")
      .map((node) => node.extras.anatomicalName)
      .sort(),
    ["Left atrium", "Left ventricle", "Right atrium", "Right ventricle"],
  );
  for (const [kind, pattern, count] of [
    ["Semilunar leaflet", /aortic|coronary/i, 3],
    ["Semilunar leaflet", /pulmonary/i, 3],
    ["Atrioventricular leaflet", /mitral/i, 2],
    ["Atrioventricular leaflet", /tricuspid/i, 3],
  ]) {
    assert.equal(
      group(kind).filter((node) => pattern.test(node.extras.anatomicalName))
        .length,
      count,
    );
  }
  assert.ok(group("Papillary muscle").length >= 4);
  assert.ok(group("Oxygenated vessel").length >= 6);
  assert.deepEqual(
    group("Deoxygenated vessel").map((node) => node.extras.anatomicalName).sort(),
    ["Inferior vena cava", "Left pulmonary artery", "Pulmonary trunk", "Right pulmonary artery", "Superior vena cava"],
  );
  assert.ok(group("Coronary artery").length >= 3);
  assert.equal(
    new Set(meshes.map((node) => node.extras.anatomicalName)).size,
    meshes.length,
  );
});

test("heart geometry has finite local coordinates and independent mesh centres", () => {
  for (const node of meshes) {
    assert.ok(node.extras.anatomicalName);
    assert.ok(node.extras.anatomicalGroup);
    assert.ok(node.translation?.every(Number.isFinite));
    assert.ok(
      !node.matrix,
      "morph targets use local coordinates and node position",
    );
    assert.ok(!node.scale || node.scale.every((x) => x === 1));
    assert.ok(
      !node.rotation || node.rotation.every((x, i) => x === (i === 3 ? 1 : 0)),
    );
    for (const primitive of gltf.meshes[node.mesh].primitives) {
      const positions = gltf.accessors[primitive.attributes.POSITION];
      assert.ok(positions.count > 2);
      assert.ok(positions.min.every(Number.isFinite));
      assert.ok(positions.max.every(Number.isFinite));
      assert.ok(primitive.attributes.NORMAL !== undefined);
      assert.ok(primitive.indices !== undefined);
    }
  }
  const left = group("Myocardium").find(
    (node) => node.extras.anatomicalName === "Left ventricle",
  );
  const right = group("Myocardium").find(
    (node) => node.extras.anatomicalName === "Right ventricle",
  );
  assert.ok(
    left.translation[0] > right.translation[0],
    "positive x points to patient left",
  );
  assert.ok(
    left.translation[1] < 0 && right.translation[1] < 0,
    "ventricles below valve plane",
  );
});
