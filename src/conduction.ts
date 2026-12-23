import * as T from "three";
import {
  type StripState,
  type recordedState,
  traceAt,
  type Beat,
} from "./cycle";

// Stylised routes in the extracted heart's model space. These lines are
// diagrammatic overlays. BodyParts3D supplies the chamber geometry.
export function conduction(scene: T.Scene, heart: T.Group) {
  const routes = new T.Group();
  scene.add(routes);
  const atria: T.MeshStandardMaterial[] = [],
    ventricles: { material: T.MeshStandardMaterial; left: boolean }[] = [];
  heart.traverse((o) => {
    if (o instanceof T.Mesh && o.userData.anatomicalGroup === "Myocardium") {
      const name = o.userData.anatomicalName.toLowerCase();
      if (name.includes("atrium")) atria.push(o.material);
      else
        ventricles.push({ material: o.material, left: name.includes("left") });
    }
  });
  function path(points: number[][]) {
    const c = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)));
    const line = new T.Mesh(
      new T.TubeGeometry(c, 44, 0.009, 6, false),
      new T.MeshBasicMaterial({
        color: "#89efeb",
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        depthTest: false,
      }),
    );
    const dot = new T.Mesh(
      new T.SphereGeometry(0.033, 12, 8),
      new T.MeshBasicMaterial({
        color: "#edffb9",
        depthWrite: false,
        depthTest: false,
        transparent: true,
      }),
    );
    dot.renderOrder = 44;
    line.renderOrder = 43;
    routes.add(line, dot);
    return (x: number, visible = true) => {
      line.visible = visible;
      dot.visible = visible && x >= 0 && x <= 1;
      line.material.opacity = dot.visible ? 0.97 : 0.35;
      if (dot.visible) c.getPointAt(x, dot.position);
    };
  }
  const sa = [-0.66, 0.38, 0.02],
    av = [-0.23, -0.025, 0.005],
    branch = [0.04, -0.23, 0.03];
  const ra = path([sa, [-0.59, 0.16, 0.22], av]);
  const la = path([sa, [-0.38, 0.33, -0.29], [0.1, 0.12, -0.42]]);
  const bundle = path([av, [-0.1, -0.13, 0.015], branch]);
  const rv = path([
    branch,
    [0.08, -0.53, 0.24],
    [-0.08, -0.72, 0.34],
    [-0.42, -0.44, 0.29],
  ]);
  const lv = path([
    branch,
    [0.32, -0.49, 0.05],
    [0.62, -0.76, 0.07],
    [0.77, -0.38, 0],
  ]);
  const node = new T.Mesh(
    new T.SphereGeometry(0.041, 16, 10),
    new T.MeshBasicMaterial({
      color: "#ffe29c",
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  node.position.fromArray(av);
  node.renderOrder = 44;
  routes.add(node);
  // The cross marks the illustrated level of interruption.
  const stop = new T.Group();
  for (const angle of [-1, 1]) {
    const bar = new T.Mesh(
      new T.BoxGeometry(0.15, 0.032, 0.032),
      new T.MeshBasicMaterial({
        color: "#ff7386",
        depthTest: false,
        depthWrite: false,
        transparent: true,
      }),
    );
    bar.rotation.z = (angle * Math.PI) / 4;
    bar.renderOrder = 48;
    stop.add(bar);
  }
  stop.position.fromArray(av);
  routes.add(stop);
  return (
    show: boolean,
    t: number,
    beat: Beat,
    current?: StripState | ReturnType<typeof recordedState>,
  ) => {
    const ms = traceAt(t) * beat.ms;
    const [p, q, r] = beat.events;
    const a = current?.a ?? (ms - p.start) / (p.end - p.start),
      v = current?.v ?? (ms - q.start) / (q.end - q.start),
      recovery = current?.recovery ?? (ms - r.start) / (r.end - r.start);
    routes.visible = show;
    const af = current?.af;
    const rhythm = current && "rhythm" in current ? current.rhythm : undefined;
    const flutter = rhythm === "flutter";
    atria.forEach((m, i) => {
      if (show && af) {
        const phase = current.at * 0.032 + i * 2.3;
        m.emissive.setRGB(
          0.19 + 0.11 * Math.sin(phase + Math.sin(phase * 0.63)),
          0.05,
          0,
        );
      } else if (show && flutter && current) {
        m.emissive.setRGB(0.14 + 0.2 * Math.sin(Math.PI * a) ** 2, 0.055, 0);
      } else m.emissive.setHex(show && a >= 0 && a <= 1 ? 0x994712 : 0);
    });
    const vf = rhythm === "vf";
    const vt = rhythm === "vt";
    const bbb = rhythm === "lbbb" || rhythm === "rbbb";
    const lvProgress =
      bbb && current && "lvActivation" in current ? current.lvActivation : v;
    const rvProgress =
      bbb && current && "rvActivation" in current ? current.rvActivation : v;
    ventricles.forEach(({ material: m, left }, index) => {
      const activation = left ? lvProgress : rvProgress;
      if (show && vf && current) {
        const angle = current.at * (left ? 0.025 : 0.019) + index * 2.4;
        m.emissive.setRGB(
          0.22 + 0.18 * Math.sin(angle + Math.sin(angle * 0.9)),
          0.07,
          0,
        );
        return;
      }
      m.emissive.setHex(
        show && activation >= 0 && activation <= 1
          ? 0x994712
          : show && recovery >= 0 && recovery <= 1
            ? 0x312977
            : 0,
      );
    });
    if (!show) return;
    if (vf || vt) {
      stop.visible = false;
      node.visible = false;
      ra(-1, false);
      la(-1, false);
      bundle(-1, false);
      lv(-1, false);
      rv(-1, false);
      return;
    }
    const infraStop = current && "infraStop" in current && current.infraStop;
    stop.position.fromArray(infraStop ? branch : av);
    stop.visible = !!current?.avStop || !!infraStop;
    node.visible = current
      ? current.waiting && !current.blocked
      : ms > p.end && ms < q.start;
    ra(a, !af && !flutter);
    la(a, !af && !flutter);
    bundle(
      infraStop && a >= 0 ? Math.max(0, Math.min(1, (a - 0.6) / 0.4)) : v * 4,
    );
    lv((lvProgress - 0.25) / 0.75, rhythm !== "lbbb");
    rv((rvProgress - 0.25) / 0.75, rhythm !== "rbbb");
  };
}
