import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { anatomy } from "../src/anatomy.ts";

const file = readFileSync(new URL("../public/heart.glb", import.meta.url));
const { scene } = await new GLTFLoader().parseAsync(
  file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
  "",
);
const pose = anatomy(scene);
const meshes = scene.children;
const find = (name) => meshes.find((m) => m.userData.anatomicalName === name);
const point = (mesh, i) =>
  new Vector3()
    .fromBufferAttribute(mesh.geometry.attributes.position, i)
    .add(mesh.position);
const delta = (mesh, i) =>
  mesh
    .getVertexPosition(i, new Vector3())
    .add(mesh.position)
    .sub(point(mesh, i));

test("AV chordal insertions track the adjacent papillary tissue independently of opening", () => {
  for (const valve of ["mitral", "tricuspid"]) {
    const muscles = meshes.filter(
      (m) =>
        m.userData.anatomicalGroup === "Papillary muscle" &&
        m.userData.anatomicalName.includes(
          valve === "mitral" ? "left" : "right",
        ),
    );
    const leaves = meshes.filter((m) =>
      m.userData.anatomicalName.includes("leaflet of " + valve),
    );
    const anchors = muscles.flatMap((m) =>
      Array.from({ length: m.geometry.attributes.position.count }, (_, i) => ({
        m,
        i,
        v: point(m, i),
      })),
    );
    const contacts = [];
    for (const leaf of leaves) {
      for (let i = 0; i < leaf.geometry.attributes.position.count; i++) {
        const p = point(leaf, i);
        const anchor = anchors.find(
          (a) => a.v.distanceToSquared(p) < 0.035 ** 2,
        );
        if (anchor) contacts.push({ leaf, i, anchor });
      }
    }
    assert.ok(contacts.length > 50, valve);
    for (const inflow of [0, 1, 0.5, 0]) {
      pose(
        { vent: 0.74, atrium: 0, open: 0, inflow },
        true,
        false,
        0,
        false,
        false,
        0,
        0,
        0,
        undefined,
        inflow,
        0.46,
      );
      for (const { leaf, i, anchor } of contacts) {
        assert.ok(
          delta(leaf, i).distanceTo(delta(anchor.m, anchor.i)) < 0.009,
          valve + " attachment drift",
        );
      }
      assert.ok(
        leaves.some((m) =>
          m.geometry.morphAttributes.position[0].array.some(
            (n) => Math.abs(n) > 0.05,
          ),
        ),
      );
    }
  }
});
test("section applies to overlapping walls only in cutaway and leaves atlas positions intact", () => {
  const a = find("Ascending aorta");
  const baseline = a.geometry.attributes.position.array.slice();
  const shader = {
    uniforms: {},
    vertexShader: "#include <begin_vertex>",
    fragmentShader: "#include <clipping_planes_fragment>",
  };
  a.material.onBeforeCompile(shader);
  assert.match(shader.fragmentShader, /if \(studySection\)/);
  for (const cut of [true, false, true]) {
    pose({ vent: 0, atrium: 0, open: 0, inflow: 0 }, cut, false, 0, false);
    assert.equal(shader.uniforms.studySection.value, cut);
    assert.deepEqual(a.geometry.attributes.position.array, baseline);
  }
});

test("resting tricuspid leaflet survives the normal section and the two arch junctions meet", () => {
  const leaflet = find("Anterior leaflet of tricuspid valve");
  const shader = {
    uniforms: {},
    vertexShader: "#include <begin_vertex>",
    fragmentShader: "#include <clipping_planes_fragment>",
  };
  leaflet.material.onBeforeCompile(shader);
  const [_, depth, start, end] = shader.fragmentShader.match(
    /cutDepth \+ ([\d.]+) \* smoothstep\(([\d.]+),([\d.]+),-p.x\)/,
  );
  const points = Array.from(
    { length: leaflet.geometry.attributes.position.count },
    (_, i) => point(leaflet, i),
  );
  assert.ok(points.every((v) => v.z > 0.07));
  const retained = points.filter((v) => {
    const x = Math.max(
      0,
      Math.min(1, (-v.x - Number(start)) / (Number(end) - Number(start))),
    );
    return v.z <= 0.07 + Number(depth) * x * x * (3 - 2 * x);
  });
  assert.ok(retained.length > points.length * 0.15);
  for (const [name, back] of [
    ["Ascending aorta", false],
    ["Thoracic aorta", true],
  ]) {
    const vessel = find(name),
      arch = find("Aortic arch");
    const endRing = (mesh) =>
      Array.from({ length: mesh.geometry.attributes.position.count }, (_, i) =>
        point(mesh, i),
      ).filter((v) => Math.abs(v.y - 0.9) < 0.035 && v.z < -0.63 === back);
    const rim = endRing(vessel),
      target = endRing(arch);
    assert.ok(rim.length > 5 && target.length > 5);
    for (const axis of ["x", "z"]) {
      for (const bound of [Math.min, Math.max]) {
        assert.ok(
          Math.abs(
            bound(...rim.map((v) => v[axis])) -
              bound(...target.map((v) => v[axis])),
          ) < 0.055,
          name + " " + axis,
        );
      }
    }
  }
});
