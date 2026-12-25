import { pulmonaryCut } from "../src/section.ts";
import { sample } from "../src/cycle.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Vector3, Raycaster } from "three";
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

test("both mitral leaflets approach each other and reopen across the cycle, including reverse seeks", () => {
  // Sample the central band of each leaflet on the actual atlas. Measure
  // separation in heart units, independent of the viewer's camera.
  const across = new Vector3(1, -1, -2.94).normalize();
  const bands = ["Anterior", "Posterior"].map((side) => {
    const mesh = find(side + " leaflet of mitral valve");
    const ids = [];
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      const { x, y, z } = point(mesh, i);
      const depth = x - y + 0.68 * z;
      if (depth > 0.18 && depth < 0.235 && Math.abs(x + y + 0.21) < 0.062)
        ids.push(i);
    }
    assert.ok(ids.length >= 10);
    return () =>
      ids.reduce(
        (sum, i) =>
          sum +
          mesh
            .getVertexPosition(i, new Vector3())
            .add(mesh.position)
            .dot(across),
        0,
      ) / ids.length;
  });
  function measure(frame, stenosis = false, gap = 0) {
    pose(
      frame,
      true,
      false,
      0,
      stenosis,
      false,
      0,
      frame.open,
      0,
      undefined,
      frame.inflow,
      frame.vent,
      gap,
    );
    return bands.map((read) => read());
  }
  for (const bpm of [50, 72, 110]) {
    const closed = measure(sample(0, bpm));
    const filled = measure(sample(0.68, bpm));
    assert.ok(closed[0] - filled[0] > 0.06);
    assert.ok(filled[1] - closed[1] > 0.04);
    for (let i = 0; i <= 100; i++) {
      const f = sample(i / 100, bpm);
      const [front, back] = measure(f);
      assert.ok(back > front, "leaflets crossed at " + i);
      const expected =
        closed[1] -
        closed[0] +
        f.inflow * (filled[1] - filled[0] - closed[1] + closed[0]);
      assert.ok(Math.abs(back - front - expected) < 0.00001);
    }
    const narrow = measure(sample(0.68, bpm), true);
    const leak = measure(sample(0.24, bpm), false, 1);
    const width = ([a, b]) => b - a;
    assert.ok(width(closed) < width(leak) && width(leak) < width(narrow));
    assert.ok(width(narrow) < width(filled));
    assert.deepEqual(measure(sample(0.68, bpm)), filled);
  }
});

test("tricuspid cusp edges converge on closure, keeping a larger opening with regurgitation", () => {
  const axis = new Vector3(1, -1, 1).normalize();
  const centre = new Vector3(-0.435, -0.365, 0.185);
  const leaves = ["Anterior", "Posterior", "Septal"].map((side) => {
    const mesh = find(side + " leaflet of tricuspid valve");
    const ids = [];
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      const { x, y, z } = point(mesh, i);
      const depth = x - y + z + 0.48;
      if (depth >= 0.34 && depth <= 0.37) ids.push(i);
    }
    assert.ok(ids.length > 5);
    return () =>
      Math.min(
        ...ids.map((i) =>
          mesh
            .getVertexPosition(i, new Vector3())
            .add(mesh.position)
            .sub(centre)
            .projectOnPlane(axis)
            .length(),
        ),
      );
  });
  function radii(t, gap = 0) {
    pose(sample(t, 72), true, false, 0, false, false, gap);
    return leaves.map((read) => read());
  }
  const open = radii(0.68);
  const closed = radii(0.24);
  const partial = radii(0.24, 1);
  for (let i = 0; i < leaves.length; i++) {
    assert.ok(closed[i] < 0.015, String(closed));
    assert.ok(closed[i] < partial[i] && partial[i] < open[i], String(open));
  }
  assert.deepEqual(radii(0.68), open);
});

test("switching cases and views cuts the pulmonary trunk away only in section", () => {
  const trunk = find("Pulmonary trunk");
  assert.equal(find("Pulmonary trunk section"), undefined);
  const position = trunk.geometry.attributes.position.array.slice();
  for (const [cut, depth] of [
    [true, 0.07],
    [true, 0.42],
    [false, 0.07],
    [true, 0.24],
    [false, 0.07],
  ]) {
    const frame = sample(cut ? 0.68 : 0.24, 72);
    pose(
      frame,
      cut,
      false,
      0,
      false,
      false,
      0,
      frame.open,
      0,
      undefined,
      frame.inflow,
      frame.vent,
      0,
      depth,
    );
    assert.equal(trunk.visible, !cut);
    assert.deepEqual(trunk.geometry.attributes.position.array, position);
  }
});

test("tricuspid closure preserves three extended contact lines", () => {
  const axis = new Vector3(1, -1, 1).normalize();
  const center = new Vector3(-0.435, -0.365, 0.185);
  pose(sample(0.24, 72), true, false, 0, false);
  for (const side of ["Anterior", "Posterior", "Septal"]) {
    const mesh = find(side + " leaflet of tricuspid valve");
    const band = [];
    for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
      const { x, y, z } = point(mesh, i);
      if (Math.abs(x - y + z + 0.48 - 0.355) > 0.015) continue;
      band.push(
        mesh
          .getVertexPosition(i, new Vector3())
          .add(mesh.position)
          .sub(center)
          .projectOnPlane(axis)
          .length(),
      );
    }
    // A pinched valve also passes the central-gap check. The cusp must
    // still span a substantial part of the inlet at the contact band.
    assert.ok(Math.max(...band) > 0.09, side);
  }
});

test("the enlarged tricuspid margins share seams and keep the annulus fixed", async () => {
  const { makeTricuspid } = await import("../src/valve.ts");
  const { group, update } = makeTricuspid();
  const cusps = group.children.filter(
    (obj) => obj.geometry.type === "PlaneGeometry",
  );
  assert.equal(cusps.length, 3);
  // Read the two boundaries on either side of a cusp at equal distances
  // from the centre, including the common junction and the outer rim.
  const read = (mesh, u, v) => {
    const { uv, position } = mesh.geometry.attributes;
    for (let i = 0; i < uv.count; i++) {
      if (uv.getX(i) === u && uv.getY(i) === v)
        return new Vector3().fromBufferAttribute(position, i);
    }
    assert.fail("no sample at " + [u, v]);
  };
  const hinges = cusps.map((m) => read(m, 0.5, 0));
  for (let [open, gap] of [
    [0, 0],
    [0.5, 0],
    [1, 0],
    [0, 1],
    [0, 0],
  ]) {
    update(open, 0, false, 0, gap);
    for (let [i, mesh] of cusps.entries()) {
      assert.deepEqual(read(mesh, 0.5, 0), hinges[i]);
      const opposite = cusps[(i + 1) % 3];
      for (let u of [0.5, 0.625, 0.75, 0.875, 1]) {
        const distance = read(mesh, u, 1).distanceTo(read(opposite, 1 - u, 1));
        if (open === 0 && gap === 0) assert.ok(distance < 1e-6);
        else if (u < 1) assert.ok(distance > 0.01);
      }
    }
  }
});

test("the cutaway retains the pulmonary artery junction behind the arch", () => {
  const left = find("Left pulmonary artery");
  const right = find("Right pulmonary artery");
  const { depth, rightEnd } = pulmonaryCut;
  assert.ok(depth < 0, "keep the mouth recessed");
  // Pass a horizontal line through both atlas solids just behind the
  // opening. Their retained spans must overlap across the fork.
  for (const y of [0.78, 0.88, 0.98]) {
    const ray = new Raycaster(
      new Vector3(-2, y, depth - 0.02),
      new Vector3(1, 0, 0),
    );
    const span = (mesh) => {
      const hits = ray.intersectObject(mesh);
      assert.ok(hits.length >= 2);
      return [hits[0].point.x, hits.at(-1).point.x];
    };
    const [a, b] = span(left);
    const [c, d] = span(right);
    assert.ok(Math.min(b, d, rightEnd) > Math.max(a, c), "gap at height " + y);
  }
});
