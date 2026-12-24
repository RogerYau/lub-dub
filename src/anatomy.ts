import { pulmonarySection } from "./vesselSection.ts";
import { alignRim } from "./junction.ts";
import { sectionWindow } from "./section.ts";
import * as T from "three";
import type { Frame } from "./cycle.ts";
import { smooth } from "./cycle.ts";
import { venousAttachment } from "./motion.ts";
import { territoryWeight, isCoronarySupply, type TerritoryId } from "./mi.ts";

const V = T.Vector3;
// Local coordinates of the tricuspid inlet in the bundled atlas. Both
// directions lie in the plane normal to (1,-1,1).
const tricuspidAxis = new V(1, -1, 1).normalize();
const along = new V(1, 1, 0).normalize();
const acrossRight = new V(-1, 1, 2).normalize();
const junction = new V(-0.435, -0.365, 0.185);
function closeTricuspid(v: T.Vector3, out: T.Vector3, weight: number) {
  out.subVectors(v, junction);
  const u = out.dot(along),
    w = out.dot(acrossRight);
  // The three boundaries are rays in the valve plane. Slide towards the
  // nearest shared edge, retaining span along it rather than collapsing
  // every cord and leaflet to the same central point.
  // Signed distances (before normalisation) to the anterior/septal,
  // anterior/posterior and posterior/septal boundaries respectively.
  const a = w - 0.65 * u,
    b = w + 0.48 * u,
    c = u - 0.16 * w;
  const shiftU =
    Math.max(0, Math.min(c, -a / 0.65)) - Math.max(0, Math.min(-c, -b / 0.48));
  const shiftV = Math.max(0, Math.min(a, b));
  const edgeSpan = 0.42 + 0.58 * smooth((Math.hypot(u, w) - 0.04) / 0.115);
  const du = u - (u - shiftU) * edgeSpan;
  const dw = w - (w - shiftV) * edgeSpan;
  out
    .copy(along)
    .multiplyScalar(-du)
    .addScaledVector(acrossRight, -dw)
    .multiplyScalar(0.988 * weight)
    .addScaledVector(tricuspidAxis, -0.038 * weight);
}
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
function ventricularShift(v: T.Vector3, out: T.Vector3) {
  const weight = smooth((0.24 - v.y) / 0.76);
  out
    .set((0.09 - v.x) * 0.095, -v.y * 0.115, (0.05 - v.z) * 0.105)
    .multiplyScalar(weight);
  out.x += 0.032 * weight * v.z;
  out.z -= 0.032 * weight * v.x;
  return out;
}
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
  const vein = name.includes("vena cava") || name.includes("pulmonary vein");
  const vessel = kind === "Oxygenated vessel" || kind === "Deoxygenated vessel";
  const outflow = name === "Ascending aorta" || name === "Pulmonary trunk";
  const atrialCenter = new V().fromArray(
    name.includes("vena cava")
      ? [-0.703, -0.011, 0.075]
      : [-0.041, 0.124, -0.397],
  );
  const tether = av ? new Float32Array(pos.count * 3) : null;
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
      // The inlet is oblique. A global x-y weight previously locked the
      // posterior mitral leaflet to the ventricle before it could open.
      const depth = tricuspid ? v.x - v.y + v.z + 0.48 : v.x - v.y + 0.68 * v.z;
      const tetherWeight = tricuspid
        ? smooth((depth - 0.34) / 0.22)
        : smooth((depth - 0.235) / 0.275);
      if (mitral) {
        // Close the open atlas leaflets onto a shared, gently tilted seam.
        // Move only across the inlet. This preserves depth and avoids
        // folding one leaflet through the other as their free edges meet.
        const weight = smooth((depth + 0.03) / 0.21) * (1 - tetherWeight);
        const seam = 1.19 + 0.25 * (v.x + v.y + 0.2) - 0.55 * (depth - 0.2);
        const across = v.x - v.y - 2.94 * v.z;
        // Preserve a thin layer on each side of the seam. Flattening both
        // faces onto exactly the same surface causes flicker in systole.
        const side = anatomicalName.includes("anterior") ? -1 : 1;
        const closed = seam + side * (0.006 + 0.075 * Math.abs(across - seam));
        out
          .set(1, -1, -2.94)
          .multiplyScalar(((closed - across) * weight) / (2 + 2.94 ** 2));
        new V(0.035, 0.095, -0.08)
          .multiplyScalar(weight)
          .toArray(prolapseTarget, i * 3);
      } else {
        const weight = smooth((depth - 0.105) / 0.25) * (1 - tetherWeight);
        closeTricuspid(v, out, weight);
      }
      ventricularShift(v, d)
        .multiplyScalar(tetherWeight)
        .toArray(tether!, i * 3);
    } else if (atrium) {
      out.copy(v).sub(a).multiplyScalar(-0.078);
    } else if (vein) {
      out
        .copy(v)
        .sub(atrialCenter)
        .multiplyScalar(-0.078 * venousAttachment(name, v.x, v.y));
    } else if (vessel) {
      // Expand only proximal outflow vessels; their distal attachments stay fixed.
      if (outflow) {
        const weight = smooth((0.95 - v.y) / 0.62);
        out.set(v.x - a.x, 0, v.z - a.z).multiplyScalar(0.04 * weight);
      } else out.set(0, 0, 0);
    } else {
      ventricularShift(v, out);
    }
    out.toArray(dst, i * 3);
  }
  g.morphAttributes.position = [new T.BufferAttribute(dst, 3)];
  if (mitral)
    g.morphAttributes.position.push(new T.BufferAttribute(prolapseTarget, 3));
  if (tether) g.morphAttributes.position.push(new T.BufferAttribute(tether, 3));
  if (av) {
    // Recompute lighting for closure once, not on every playback frame.
    const closed = new T.BufferGeometry();
    closed.setIndex(g.index);
    const closedPosition = pos.clone();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).add(d.fromArray(dst, i * 3));
      closedPosition.setXYZ(i, v.x, v.y, v.z);
    }
    closed.setAttribute("position", closedPosition);
    closed.computeVertexNormals();
    const relative = closed.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(relative, i).sub(
        d.fromBufferAttribute(g.attributes.normal, i),
      );
      relative.setXYZ(i, v.x, v.y, v.z);
    }
    g.morphAttributes.normal = g.morphAttributes.position.map((_, i) =>
      i === 0
        ? relative
        : new T.BufferAttribute(new Float32Array(dst.length), 3),
    );
  }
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
    rightInflow: number,
    rightVent: number,
    mitralGap: number,
  ) => {
    if (av) {
      // The atlas AV valves start open. Restriction limits the excursion
      // and a regurgitant gap keeps the surfaces slightly apart in systole.
      const inflow = tricuspid ? rightInflow : f.inflow * (ms ? 0.32 : 1);
      const gap = tricuspid ? tr : mitralGap;
      const weights = mesh.morphTargetInfluences!;
      weights[0] = Math.max(0, 1 - inflow - 0.23 * gap);
      if (mitral) weights[1] = prolapse;
      weights[mitral ? 2 : 1] = tricuspid ? rightVent : f.vent;
      return;
    }
    mesh.morphTargetInfluences![0] = hinge
      ? pulm
        ? pulmonaryOpen * (ps ? 0.37 : 1)
        : f.open * (restricted ? 0.37 : 1) + 0.23 * ar
      : atrium || vein
        ? f.atrium
        : outflow
          ? name === "Pulmonary trunk"
            ? pulmonaryOpen
            : f.open
          : vessel
            ? 0
            : name === "Right ventricle" ||
                name.includes("of right ventricle") ||
                name === "Right coronary artery" ||
                name === "Right marginal artery"
              ? rightVent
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
    rightInflow: number,
    rightVent: number,
    mitralGap: number,
  ) => void)[] = [];
  // Section plane passes through both ventricular cavities, looking from the front.
  const depth = { value: 0.07 };
  const sectionEnabled = { value: false };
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
    if (name === "Posterior leaflet of mitral valve") mat.color.set("#edb17d");
    if (name === "Right atrium") mat.color.set("#a44355");
    if (name === "Left ventricle") mat.color.set("#d0504c");
    if (kind.includes("leaflet")) {
      mat.roughness = 0.37;
      mat.emissive.set("#493224");
    }
    obj.material = mat;
    alignRim(obj, name);
    sectionWindow(mat, name, obj.position, depth, sectionEnabled);

    if (kind === "Coronary artery" || kind === "Cardiac vein")
      external.push(obj);

    update.push(morph(obj, name, kind));
  });
  const trunk = group.children.find(
    (m) => m.userData.anatomicalName === "Pulmonary trunk",
  );
  const rim = trunk instanceof T.Mesh ? pulmonarySection(trunk) : undefined;
  if (rim && trunk) {
    // The cut edge must expand with its parent in every outflow pose.
    group.add(rim);
    update.push(morph(rim, "Pulmonary trunk", trunk.userData.anatomicalGroup));
  }
  let cutaway = false;
  const myocardium: T.Mesh[] = [];
  group.traverse((obj) => {
    if (obj instanceof T.Mesh && obj.userData.anatomicalGroup === "Myocardium")
      myocardium.push(obj);
  });
  let previousTerritory: TerritoryId | undefined;
  const baseColour = new T.Color();
  const injuryColour = new T.Color("#ffb000");
  const coronaryColour = new T.Color("#44eafa");
  const mixed = new T.Color();
  const vertex = new V();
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
    territory?: TerritoryId,
    rightInflow = s.inflow,
    rightVent = s.vent,
    mitralGap = 0,
    sectionDepth = 0.07,
  ) => {
    // Follow the same cut plane for valve and vessel meshes. A right-sided
    // valve case moves the teaching section anteriorly to expose its cusps.
    depth.value = sectionDepth;
    const territoryChanged = territory !== previousTerritory;
    if (territoryChanged) {
      previousTerritory = territory;
      for (const mesh of myocardium) {
        const material = mesh.material as T.MeshStandardMaterial;
        const name = mesh.userData.anatomicalName;
        baseColour.set(
          name === "Left ventricle"
            ? "#d0504c"
            : name === "Right atrium"
              ? "#a44355"
              : palette.Myocardium,
        );
        if (territory) {
          const pos = mesh.geometry.getAttribute("position");
          const colours = new Float32Array(pos.count * 3);
          baseColour.multiplyScalar(0.43);
          for (let i = 0; i < pos.count; i++) {
            vertex.fromBufferAttribute(pos, i).add(mesh.position);
            const weight = territoryWeight(
              territory,
              name,
              vertex.x,
              vertex.y,
              vertex.z,
            );
            mixed
              .copy(baseColour)
              .lerp(injuryColour, smooth((weight - 0.12) / 0.48));
            mixed.toArray(colours, i * 3);
          }
          mesh.geometry.setAttribute(
            "color",
            new T.BufferAttribute(colours, 3),
          );
          material.color.set("#ffffff");
          material.vertexColors = true;
        } else {
          material.color.copy(baseColour);
          material.vertexColors = false;
        }
        material.needsUpdate = true;
      }
      for (const mesh of external) {
        if (mesh.userData.anatomicalGroup !== "Coronary artery") continue;
        const material = mesh.material as T.MeshStandardMaterial;
        const affected =
          territory &&
          isCoronarySupply(territory, mesh.userData.anatomicalName);
        material.color.copy(
          affected
            ? coronaryColour
            : new T.Color(territory ? "#754638" : palette["Coronary artery"]),
        );
        material.emissive.copy(
          affected ? coronaryColour : new T.Color("#000000"),
        );
        material.emissiveIntensity = affected ? 0.8 : 0;
      }
    }
    if (cut !== cutaway || territoryChanged) {
      sectionEnabled.value = cut;
      external.forEach(
        (mesh) =>
          (mesh.visible =
            !cut ||
            (!!territory &&
              isCoronarySupply(territory, mesh.userData.anatomicalName))),
      );
      if (rim) rim.visible = cut;
      cutaway = cut;
    }
    update.forEach((fn) =>
      fn(
        s,
        r,
        ar,
        ms,
        ps,
        tr,
        pulmonaryOpen,
        prolapse,
        rightInflow,
        rightVent,
        mitralGap,
      ),
    );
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
    rightInflow: number,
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
    items.push((s, r, leak, ar, ps, tr, pda, pulmonaryOpen, rightInflow) => {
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
                  : left
                    ? s.inflow
                    : rightInflow;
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
      [0.377, 0.44, -0.549],
      [-0.041, 0.124, -0.397],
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
      [-0.701, 1.22, -0.085],
      [-0.7, 0.34, 0.03],
      [-0.409, -0.319, 0.243],
      [-0.29, -0.27, 0.18],
      [-0.06, -0.57, 0.44],
    ],
    "#65deff",
    false,
    false,
  );
  route(
    [
      [-0.704, -1.09, -0.07],
      [-0.704, -0.78, -0.06],
      [-0.703, -0.42, 0.075],
      [-0.52, -0.25, 0.19],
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
      [-0.7, 0.34, 0.03],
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
    rightInflow = s.inflow,
  ) => {
    group.visible = visible;
    if (visible)
      items.forEach((fn) =>
        fn(s, r, leak, ar, ps, tr, pda, pulmonaryOpen, rightInflow),
      );
  };
}
