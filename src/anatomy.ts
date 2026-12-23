import * as T from "three";
import type { Frame } from "./cycle";
import { smooth } from "./cycle";

const V = T.Vector3;
const palette: Record<string, string> = {
  Myocardium: "#c04b50",
  "Papillary muscle": "#a0323b",
  "Oxygenated vessel": "#df5258",
  "Deoxygenated vessel": "#446fae",
  "Semilunar leaflet": "#ffe2b6",
  "Atrioventricular leaflet": "#ffdcac",
  "Coronary artery": "#fa8b68",
  "Cardiac vein": "#668ed2",
};
const aortic = new V(-0.084, 0.227, -0.016),
  axis = new V(-0.433, 0.892, 0.13).normalize();
// Use the same displacement field on the surface vessels and myocardium.
// Each morph is calculated once from the source, never from the previous frame.
function morph(mesh: T.Mesh, name: string, kind: string) {
  const g = mesh.geometry,
    pos = g.getAttribute("position");
  const anatomicalName = name.toLowerCase();
  const hinge = kind === "Semilunar leaflet",
    pulm = anatomicalName.includes("pulmonary"),
    av = kind === "Atrioventricular leaflet";
  const tricuspid = anatomicalName.includes("tricuspid");
  const mitral = av && anatomicalName.includes("mitral");
  const base = pulm ? new V(0.058, 0.403, 0.414) : aortic;
  const normal = pulm ? new V(0.259, 0.965, 0.03).normalize() : axis;
  const radial = mesh.position
    .clone()
    .sub(base)
    .projectOnPlane(normal)
    .normalize();
  const a = mesh.position.clone(),
    v = new V(),
    d = new V(),
    out = new V(),
    atrium = anatomicalName.includes("atrium");
  const dst = new Float32Array(pos.count * 3);
  const prolapseTarget = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).add(a);
    if (hinge) {
      d.copy(v).sub(base).projectOnPlane(normal);
      const weight = Math.max(0, 1 - d.length() / 0.214);
      out
        .copy(radial)
        .multiplyScalar(0.166 * weight)
        .addScaledVector(normal, 0.055 * weight);
    } else if (av) {
      // Small illustrative translation towards the ventricular cavity.
      const w = smooth((v.y - a.y + 0.24) * 2);
      out.set(w * 0.055, -w * 0.1, w * 0.06);
      if (mitral) {
        const leafletWeight = smooth((a.y - v.y + 0.1) / 0.23);
        new V(0.035, 0.095, -0.08)
          .multiplyScalar(leafletWeight)
          .toArray(prolapseTarget, i * 3);
      }
    } else if (atrium) {
      out.copy(v).sub(a).multiplyScalar(-0.078);
    } else {
      const weight = smooth((0.24 - v.y) / 0.76);
      out
        .set((0.09 - v.x) * 0.095, -v.y * 0.115, (0.05 - v.z) * 0.105)
        .multiplyScalar(weight);
      out.x += 0.032 * weight * v.z;
      out.z -= 0.032 * weight * v.x;
    }
    out.toArray(dst, i * 3);
  }
  g.morphAttributes.position = [new T.BufferAttribute(dst, 3)];
  if (mitral)
    g.morphAttributes.position.push(new T.BufferAttribute(prolapseTarget, 3));
  g.morphTargetsRelative = true;
  mesh.updateMorphTargets();
  return (
    f: Frame,
    restricted: boolean,
    ar: number,
    ms: boolean,
    ps: boolean,
    tr: number,
    pulmonaryOpen: number,
    prolapse: number,
  ) => {
    if (mitral) mesh.morphTargetInfluences![1] = prolapse;
    mesh.morphTargetInfluences![0] = hinge
      ? pulm
        ? pulmonaryOpen * (ps ? 0.37 : 1)
        : f.open * (restricted ? 0.37 : 1) + 0.23 * ar
      : av
        ? f.inflow * (ms && mitral ? 0.32 : 1) + (tricuspid ? 0.23 * tr : 0)
        : atrium
          ? f.atrium
          : f.vent;
  };
}

export function anatomy(group: T.Group) {
  const update: ((
    frame: Frame,
    r: boolean,
    ar: number,
    ms: boolean,
    ps: boolean,
    tr: number,
    pulmonaryOpen: number,
    prolapse: number,
  ) => void)[] = [];
  // Section plane passes through both ventricular cavities, looking from the front.
  const plane = new T.Plane(new V(0, 0, -1), 0.07);
  const clipped: T.MeshStandardMaterial[] = [];
  const external: T.Mesh[] = [];
  group.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return;
    const { anatomicalName: name, anatomicalGroup: kind } = obj.userData;
    const colour = palette[kind] || "#d35757";
    const mat = new T.MeshStandardMaterial({
      color: colour,
      roughness: 0.5,
      metalness: 0.02,
      side: T.DoubleSide,
    });
    if (name === "Right atrium") mat.color.set("#a44355");
    if (name === "Left ventricle") mat.color.set("#d0504c");
    if (kind.includes("leaflet")) {
      mat.roughness = 0.37;
      mat.emissive.set("#493224");
    }
    obj.material = mat;
    if (kind === "Coronary artery" || kind === "Cardiac vein")
      external.push(obj);
    if (kind !== "Semilunar leaflet") clipped.push(mat);
    update.push(morph(obj, name, kind));
  });
  let cutaway = false;
  return (
    s: Frame,
    cut: boolean,
    r: boolean,
    ar: number,
    ms: boolean,
    ps = false,
    tr = 0,
    pulmonaryOpen = s.open,
    prolapse = 0,
  ) => {
    if (cut !== cutaway) {
      for (const mat of clipped) {
        mat.clippingPlanes = cut ? [plane] : null;
        mat.needsUpdate = true;
      }
      external.forEach((mesh) => (mesh.visible = !cut));
      cutaway = cut;
    }
    update.forEach((fn) => fn(s, r, ar, ms, ps, tr, pulmonaryOpen, prolapse));
  };
}

// Direction markers on centre lines. Paths are illustrative, not streamlines from CFD.
export function makeFlow(scene: T.Scene) {
  const items: ((
    s: Frame,
    r: boolean,
    leak: number,
    ar: number,
    ps: boolean,
    tr: number,
    pda: number,
    pulmonaryOpen: number,
  ) => void)[] = [];
  const group = new T.Group();
  scene.add(group);
  function route(
    points: number[][],
    colour: string,
    eject: boolean,
    left: boolean,
    reverse: boolean | "aortic" | "tricuspid" | "duct" = false,
  ) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new V(...p)));
    const guide = new T.Mesh(
      new T.TubeGeometry(curve, 80, 0.005, 6, false),
      new T.MeshBasicMaterial({
        color: colour,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    guide.renderOrder = 27;
    group.add(guide);
    const geo = new T.ConeGeometry(0.029, 0.086, 12);
    const mat = new T.MeshBasicMaterial({
      color: colour,
      depthTest: false,
      transparent: true,
      opacity: 0.95,
    });
    const arrows = new T.InstancedMesh(geo, mat, 6);
    arrows.frustumCulled = false;
    arrows.renderOrder = 30;
    group.add(arrows);
    const dummy = new T.Object3D(),
      up = new V(0, 1, 0),
      dir = new V();
    items.push((s, r, leak, ar, ps, tr, pda, pulmonaryOpen) => {
      const op =
        reverse === "duct"
          ? pda
          : reverse === "aortic"
            ? ar
            : reverse === "tricuspid"
              ? tr
              : reverse
                ? leak
                : eject
                  ? left
                    ? s.open
                    : pulmonaryOpen
                  : s.inflow;
      arrows.visible = guide.visible = op > 0.03;
      guide.material.opacity = op * 0.7;
      if (!arrows.visible) return;
      mat.opacity = op * 0.95;
      const phase = reverse
        ? s.i + s.u
        : eject
          ? s.u
          : s.i === 3
            ? 0.73 * s.u
            : 0.73 + 0.27 * s.u;
      for (let j = 0; j < 6; j++) {
        const k = (j / 6 + phase * 0.99) % 1;
        curve.getPointAt(k, dummy.position);
        curve.getTangentAt(k, dir);
        dummy.quaternion.setFromUnitVectors(up, dir);
        dummy.scale.setScalar(
          Math.min(1, Math.sin(Math.PI * k) * 4) *
            (eject && (left ? r : ps) ? 0.72 : 1),
        );
        dummy.updateMatrix();
        arrows.setMatrixAt(j, dummy.matrix);
      }
      arrows.instanceMatrix.needsUpdate = true;
    });
  }
  route(
    [
      [0.53, -0.67, 0.08],
      [0.34, -0.42, 0.005],
      [0.07, -0.07, -0.04],
      [-0.084, 0.227, -0.016],
      [-0.255, 0.69, 0.14],
      [-0.24, 1.04, 0.03],
      [-0.12, 1.26, -0.4],
      [0.01, 1.03, -0.87],
    ],
    "#ffcb69",
    true,
    true,
  );
  route(
    [
      [-0.16, -0.57, 0.45],
      [0.07, -0.23, 0.5],
      [0.058, 0.403, 0.414],
      [0.044, 0.731, 0.265],
      [0.194, 0.83, -0.299],
      [0.37, 0.64, -0.73],
    ],
    "#65deff",
    true,
    false,
  );
  route(
    [
      [0.22, 0.27, -0.64],
      [0.05, 0.07, -0.48],
      [0.178, -0.291, -0.213],
      [0.41, -0.54, -0.07],
      [0.55, -0.71, 0.09],
    ],
    "#ffcb69",
    false,
    true,
  );
  route(
    [
      [-0.58, 1.07, -0.1],
      [-0.59, 0.31, -0.11],
      [-0.409, -0.319, 0.243],
      [-0.29, -0.27, 0.18],
      [-0.06, -0.57, 0.44],
    ],
    "#65deff",
    false,
    false,
  );
  // Illustrative return path across the mitral orifice into the left atrium.
  route(
    [
      [0.48, -0.59, -0.07],
      [0.26, -0.31, -0.22],
      [0.178, -0.291, -0.213],
      [0.21, 0.17, -0.56],
      [0.33, 0.34, -0.64],
    ],
    "#ff83b7",
    false,
    true,
    true,
  );
  route(
    [
      [-0.24, 1.04, 0.03],
      [-0.255, 0.69, 0.14],
      [-0.084, 0.227, -0.016],
      [0.07, -0.07, -0.04],
      [0.34, -0.42, 0.005],
      [0.53, -0.67, 0.08],
    ],
    "#ff83b7",
    false,
    true,
    "aortic",
  );
  route(
    [
      [-0.06, -0.57, 0.44],
      [-0.29, -0.27, 0.18],
      [-0.409, -0.319, 0.243],
      [-0.59, 0.31, -0.11],
      [-0.58, 0.65, -0.1],
    ],
    "#ff83b7",
    false,
    false,
    "tricuspid",
  );
  // Schematic duct connecting the distal aortic arch to the left pulmonary artery.
  route(
    [
      [-0.01, 1.13, -0.65],
      [0.09, 0.94, -0.63],
      [0.22, 0.78, -0.63],
      [0.37, 0.64, -0.73],
    ],
    "#ff83b7",
    false,
    false,
    "duct",
  );
  return (
    s: Frame,
    visible: boolean,
    r: boolean,
    leak: number,
    ar: number,
    ps = false,
    tr = 0,
    pda = 0,
    pulmonaryOpen = s.open,
  ) => {
    group.visible = visible;
    if (visible)
      items.forEach((fn) => fn(s, r, leak, ar, ps, tr, pda, pulmonaryOpen));
  };
}
