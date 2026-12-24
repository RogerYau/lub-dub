import { leads } from "./ludb";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { anatomy, makeFlow } from "./anatomy";
import { makeValve, makeMitral, makeTricuspid } from "./valve";
import { conduction } from "./conduction";
import { territoryFor, type TerritoryId } from "./mi";
import {
  recordIndex,
  recordedState,
  type Strip,
  stripState,
  type Beat,
  sample,
  pulmonaryOpening,
  tricuspidOpening,
  mitralOpening,
  rightVentricularMotion,
  traceAt,
  type Playback,
  type View,
} from "./cycle";
export interface CameraApi {
  zoom: (factor: number) => void;
  reset: () => void;
  turn: (dir: number) => void;
  dispose: () => void;
}
const V = T.Vector3;
function scene() {
  const s = new T.Scene();
  s.add(new T.HemisphereLight(0xfff2ee, 0xa2b3dd, 1.08));
  function sun(col: string, i: number, x: number, y: number, z: number) {
    const light = new T.DirectionalLight(col, i);
    light.position.set(x, y, z);
    s.add(light);
  }
  sun("#fff2e7", 2.22, -3, 5, 4);
  sun("#ffd3c7", 0.6, 3, -1, 3);
  sun("#99d5ff", 3.25, 2, 3, -3);
  sun("#ffc3ae", 1.2, -4, 1, -2);
  return s;
}
function surface(host: HTMLElement) {
  const r = new T.WebGLRenderer({ alpha: true, antialias: true });
  r.localClippingEnabled = true;
  r.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  host.appendChild(r.domElement);
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.01, 45);
  const size = (span: number) => {
    const w = host.clientWidth || 1,
      h = host.clientHeight || 1;
    const half = span / 2;
    camera.top = half;
    camera.bottom = -half;
    camera.left = (-half * w) / h;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
    r.setSize(w, h);
  };
  return { r, camera, size };
}
type Marker = [string, number, number, number, number, number];
const anchors: Record<View, Marker[]> = {
  Exterior: [
    ["Aorta", -0.23, 1.2, -0.06, -1, 0.21],
    ["Pulmonary trunk", 0.14, 0.58, 0.38, 1, 0.14],
    ["Right atrium", -0.69, -0.02, 0.21, -1, 0.01],
    ["Left ventricle", 0.75, -0.5, 0.25, 1, -0.19],
  ],
  Cutaway: [
    ["Aortic valve", -0.084, 0.227, -0.016, 1, 0.7],
    ["Right atrium", -0.63, 0.07, 0, -1, 0.12],
    ["Left ventricle", 0.41, -0.69, 0, 1, -0.07],
    ["Right ventricle", -0.2, -0.697, 0, -1, -0.2],
    ["Mitral valve", 0.12, -0.135, 0.005, 1, 0.17],
    ["Tricuspid valve", -0.55, -0.275, 0.22, -1, -0.065],
  ],
  Valve: [
    ["Aortic wall", -0.84, 0.71, 0.01, -1, 0.21],
    ["Leaflet", 0.35, -0.76, 0.02, 1, -0.13],
  ],
};
const mitralLabels: Record<View, Marker[]> = {
  Exterior: anchors.Exterior,
  Cutaway: [
    ["Mitral valve", 0.178, -0.291, -0.213, 1, 0.79],
    ...anchors.Cutaway.slice(1),
  ],
  Valve: [
    ["Annulus", -0.82, 0.49, 0, -1, 0.22],
    ["Leaflet", 0.33, -0.66, 0.02, 1, -0.18],
  ],
};
const tricuspidLabels: Record<View, Marker[]> = {
  Exterior: anchors.Exterior,
  Cutaway: [
    ["Tricuspid valve", -0.409, -0.319, 0.243, -1, 0.73],
    ...anchors.Cutaway.slice(1),
  ],
  Valve: mitralLabels.Valve,
};
const pulmonaryLabels: Record<View, Marker[]> = {
  Exterior: anchors.Exterior,
  Cutaway: [
    ["Pulmonary valve", 0.058, 0.403, 0.414, 1, 0.72],
    ...anchors.Cutaway.slice(1),
  ],
  Valve: [["Pulmonary wall", -0.84, 0.71, 0.01, -1, 0.21], anchors.Valve[1]],
};
const ductLabels: Record<View, Marker[]> = {
  Exterior: [
    ["Duct flow (schematic)", 0.22, 0.78, -0.63, 1, 0.5],
    ...anchors.Exterior.slice(1),
  ],
  Cutaway: [
    ["Duct flow (schematic)", 0.22, 0.78, -0.63, 1, 0.5],
    ...anchors.Cutaway.slice(1),
  ],
  Valve: anchors.Valve,
};
const conductionLabels: Marker[] = [
  ["AV node", -0.23, -0.025, 0.005, 1, 0.83],
  ["SA node", -0.66, 0.38, 0.02, -1, 0.4],
  ["Left ventricle", 0.41, -0.69, 0, 1, -0.07],
  ["Right ventricle", -0.2, -0.697, 0, -1, -0.2],
];
function annotations(host: HTMLElement) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "labels");
  svg.setAttribute("aria-hidden", "true");
  host.append(svg);
  const labels = Array.from({ length: anchors.Cutaway.length }, () => {
    const g = document.createElementNS(ns, "g");
    const line = document.createElementNS(ns, "polyline");
    const point = document.createElementNS(ns, "circle");
    const text = document.createElementNS(ns, "text");
    point.setAttribute("r", "3.6");
    g.append(line, point, text);
    svg.append(g);
    return { g, line, point, text };
  });
  const v = new V();
  return (
    camera: T.Camera,
    view: View,
    valveLabels: Record<View, Marker[]>,
    signal: boolean,
    af: boolean,
    ventOnly: boolean,
    show: boolean,
    width: number,
    height: number,
  ) => {
    svg.style.display = show ? "block" : "none";
    if (!show) return;
    const small = width < 700 || height < 510;
    svg.style.fontSize = small ? "11px" : "13px";
    const sides = [0, 0];
    labels.forEach(({ g, line, point, text }, i) => {
      const a = signal
        ? ventOnly && i < 2
          ? undefined
          : af && i === 1
            ? anchors.Cutaway[1]
            : conductionLabels[i]
        : valveLabels[view][i];
      g.style.display = "none";
      if (!a || (i >= 4 && (small || a[0] === valveLabels[view][0]?.[0])))
        return;
      const [name, x, y, z, side, dy] = a;
      v.set(x, y, z).project(camera);
      const px = ((v.x + 1) * width) / 2,
        py = ((1 - v.y) * height) / 2;
      v.set(x, y + dy, z).project(camera);
      const fromLeft = side < 0,
        idx = fromLeft ? 0 : 1;
      const ty = Math.max(22, Math.min(height - 22, ((1 - v.y) * height) / 2));
      const tx =
        width * 0.5 +
        side * Math.min(width * (small ? 0.46 : 0.39), height * 0.5 + 55);
      const inner = tx - side * (name.length * (small ? 5.7 : 6.85) + 12);
      const end = inner + side * 3;
      if (
        (inner - px) * side < 4 ||
        Math.abs(sides[idx] - ty) < 23 ||
        py < 16 ||
        py > height - 16 ||
        (small &&
          width < 480 &&
          ((fromLeft && Math.abs(ty - height / 2) < 91) || i > 1))
      )
        return;
      sides[idx] = ty;
      g.style.display = "";
      line.setAttribute(
        "points",
        px +
          "," +
          py +
          " " +
          (inner - side * 12) +
          "," +
          ty +
          " " +
          end +
          "," +
          ty,
      );
      point.style.display = signal && i === 0 ? "none" : "";
      point.setAttribute("cx", String(px));
      point.setAttribute("cy", String(py));
      text.setAttribute("x", String(tx));
      text.setAttribute("y", String(ty + 4));
      text.setAttribute("text-anchor", fromLeft ? "start" : "end");
      if (text.textContent !== name) text.textContent = name;
    });
  };
}
export async function viewer(
  host: HTMLElement,
  detail: HTMLElement,
  p: Playback,
  getBeat: () => Beat,
  getStrip: () => Strip | undefined,
): Promise<CameraApi> {
  const loader = new GLTFLoader();
  const embedded = (window as Window & { heartModel?: string }).heartModel;
  const asset = await loader.loadAsync(
    embedded || import.meta.env.BASE_URL + "heart.glb",
  );
  const main = surface(host),
    mini = surface(detail);
  const heart = scene(),
    valveScene = scene(),
    valve = makeValve();
  const mitral = makeMitral();
  const tricuspid = makeTricuspid();
  const pulmonary = makeValve("pulmonary");
  valveScene.add(valve.group, mitral.group, tricuspid.group, pulmonary.group);
  const group = asset.scene;
  heart.add(group);
  const contract = anatomy(group),
    flow = makeFlow(heart),
    charge = conduction(heart, group);
  const { camera } = main,
    controls = new OrbitControls(camera, main.r.domElement);
  controls.minZoom = 0.66;
  controls.maxZoom = 4;
  controls.enableDamping = true;
  controls.dampingFactor = 0.15;
  controls.zoomSpeed = 0.8;
  controls.rotateSpeed = 0.65;
  const mark = annotations(host);
  let prev: View | undefined,
    previousTerritory: TerritoryId | undefined,
    dirty = true,
    old = "",
    req = 0,
    w = 0,
    h = 0;
  function resize() {
    w = host.clientWidth;
    h = host.clientHeight;
    const narrow = w < 570;
    // The model now has a dedicated viewport with controls outside it.
    const room = narrow || h < 350 ? 0.86 : 0.79;
    const span = p.view === "Valve" ? 2.72 : 2.92;
    main.size(
      Math.max(
        span / room,
        ((p.view === "Valve" ? 2.64 : 2.47) * h) /
          (w || 1) /
          (narrow ? 0.78 : 0.7),
      ),
    );
    const ratio = (detail.clientHeight || 1) / (detail.clientWidth || 1);
    mini.size((p.view === "Valve" ? 3.02 : 2.57) * Math.max(1, ratio));
    dirty = true;
  }
  const center = new V(0, 0.3, 0);
  function reset() {
    const target = p.view === "Valve" ? new V() : center;
    if (p.territory)
      camera.position
        .fromArray([...territoryFor(p.territory).camera])
        .add(target);
    else {
      // Look slightly up through the inlet so the nearer mitral leaflet
      // does not fill the silhouette of the far one during opening.
      if (p.view === "Cutaway") camera.position.set(1.7, -2.64, 8);
      else if (p.view === "Exterior") camera.position.set(3.9, 1, 8);
      else camera.position.set(0, 0, 8);
      camera.position.add(target);
    }
    camera.zoom = 1;
    controls.target.copy(target);
    controls.update();
    resize();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  observer.observe(detail);
  controls.addEventListener("change", () => {
    dirty = true;
  });
  function frame() {
    req = requestAnimationFrame(frame);
    if (p.view !== prev || p.territory !== previousTerritory) {
      prev = p.view;
      previousTerritory = p.territory;
      reset();
    }
    controls.update();
    const key = [
      p.t,
      p.view,
      p.bpm,
      p.flow,
      p.conduction,
      p.lesion,
      p.rhythm,
      p.recording,
      p.mitral,
      p.rightValve,
      p.labels,
      p.territory,
    ].join("|");
    if (!dirty && key === old) return;
    old = key;
    dirty = false;
    const strip = getStrip();
    const recorded = p.recording
      ? recordedState(leads[1], recordIndex(p.t))
      : undefined;
    const current =
      recorded ?? (strip && stripState(strip, traceAt(p.t) * strip.ms));
    const f = current?.frame ?? sample(p.t, p.bpm);
    const time = current ? current.at / 1000 : (p.t * 60) / p.bpm;
    const focus = p.view === "Valve";
    const beat = getBeat();
    const beatAt = traceAt(p.t) * beat.ms;
    const leak =
      !recorded && (beat.lesion === "mr" || beat.lesion === "mvp")
        ? beat.murmur(beatAt)
        : 0;
    const prolapse = beat.lesion === "mvp" ? leak : 0;
    const pda = !recorded && beat.lesion === "pda" ? beat.murmur(beatAt) : 0;
    const pulmOpen =
      !strip && !recorded ? pulmonaryOpening(beat, beatAt, f.open) : f.open;
    const rightInflow =
      !strip && !recorded ? tricuspidOpening(beat, beatAt, f.inflow) : f.inflow;
    const rightVent =
      !strip && !recorded
        ? rightVentricularMotion(beat, beatAt, f.vent)
        : f.vent;
    const ar =
      !recorded && beat.lesion === "ar"
        ? beat.murmur(traceAt(p.t) * beat.ms)
        : 0;
    const restricted = !recorded && beat.lesion === "as";
    const stenotic = !recorded && beat.lesion === "ms";
    const ps = !recorded && beat.lesion === "ps";
    const tr =
      !recorded && beat.lesion === "tr"
        ? beat.murmur(traceAt(p.t) * beat.ms)
        : 0;
    const mitralOpen =
      !strip && !recorded ? mitralOpening(beat, beatAt, f.inflow) : f.inflow;
    const motion = { ...f, inflow: mitralOpen };
    // A deficient seal persists during closure even when pressure-driven
    // reverse flow (and the audible murmur) is momentarily small.
    const arGap = !recorded && beat.lesion === "ar" ? 1 - f.open : 0;
    const trGap = !recorded && beat.lesion === "tr" ? 1 - rightInflow : 0;
    const mrGap = !recorded && beat.lesion === "mr" ? 1 - mitralOpen : leak;
    const activeRight = !strip && !recorded ? p.rightValve : undefined;
    const showMitral = !activeRight && p.mitral;
    const vf = strip?.rhythm === "vf";
    contract(
      motion,
      p.view === "Cutaway",
      restricted,
      arGap,
      stenotic,
      ps,
      trGap,
      pulmOpen,
      prolapse,
      p.territory,
      rightInflow,
      rightVent,
      mrGap,
      activeRight === "pulmonary"
        ? 0.42
        : activeRight === "tricuspid"
          ? 0.24
          : 0.07,
    );
    flow(
      motion,
      p.flow && !focus && !vf,
      restricted,
      leak,
      ar,
      ps,
      tr,
      pda,
      pulmOpen,
      rightInflow,
    );
    charge(p.conduction && (recorded?.marked ?? true), p.t, beat, current);
    valve.group.visible = !showMitral && !activeRight;
    mitral.group.visible = showMitral;
    tricuspid.group.visible = activeRight === "tricuspid";
    pulmonary.group.visible = activeRight === "pulmonary";
    if (activeRight === "tricuspid")
      tricuspid.update(rightInflow, tr, p.flow, time, trGap);
    else if (activeRight === "pulmonary")
      pulmonary.update(pulmOpen, ps, p.flow, time);
    else if (showMitral)
      mitral.update(mitralOpen, leak, p.flow, time, stenotic, prolapse, mrGap);
    else valve.update(f.open, restricted, p.flow, time, ar, arGap);
    main.r.render(focus ? valveScene : heart, camera);
    if (detail.clientWidth) {
      const mc = mini.camera;
      mc.position.set(focus ? 3.6 : 0, focus ? 1.2 : 0, 8);
      mc.lookAt(focus ? center : new V());
      mini.r.render(focus ? heart : valveScene, mc);
    }
    mark(
      camera,
      p.view,
      pda > 0 && p.flow
        ? ductLabels
        : activeRight === "tricuspid"
          ? tricuspidLabels
          : activeRight === "pulmonary"
            ? pulmonaryLabels
            : !strip && showMitral
              ? mitralLabels
              : anchors,
      p.conduction,
      p.rhythm === "af" || p.rhythm === "flutter",
      p.rhythm === "vf" || p.rhythm === "vt",
      p.labels,
      w,
      h,
    );
  }
  req = requestAnimationFrame(frame);
  return {
    reset,
    zoom(factor) {
      camera.zoom = T.MathUtils.clamp(camera.zoom * factor, 0.66, 4);
      camera.updateProjectionMatrix();
      dirty = true;
    },
    turn(dir) {
      camera.position
        .sub(controls.target)
        .applyAxisAngle(new V(0, 1, 0), (dir * Math.PI) / 8)
        .add(controls.target);
      controls.update();
      dirty = true;
    },
    dispose() {
      cancelAnimationFrame(req);
      observer.disconnect();
      controls.dispose();
      for (const root of [heart, valveScene])
        root.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.geometry.dispose();
            o.material.bumpMap?.dispose();
            o.material.dispose();
          }
        });
      main.r.dispose();
      mini.r.dispose();
      host.replaceChildren();
      detail.replaceChildren();
    },
  };
}
