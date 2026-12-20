import * as T from "three";
import { traceAt, type Beat } from "./cycle";

// Stylised routes in the extracted heart's model space. These lines are
// diagrammatic overlays. Z-Anatomy supplies the chamber meshes only.
export function conduction(scene: T.Scene, heart: T.Group) {
  const routes = new T.Group();
  scene.add(routes);
  const atria: T.MeshStandardMaterial[] = [],
    ventricles: T.MeshStandardMaterial[] = [];
  heart.traverse((o) => {
    if (o instanceof T.Mesh && o.userData.anatomicalGroup === "Myocardium") {
      (o.userData.anatomicalName.includes("atrium") ? atria : ventricles).push(
        o.material,
      );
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
    return (x: number) => {
      dot.visible = x >= 0 && x <= 1;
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
  return (show: boolean, t: number, beat: Beat) => {
    const ms = traceAt(t) * beat.ms;
    const [p, q, r] = beat.events;
    const a = (ms - p.start) / (p.end - p.start),
      v = (ms - q.start) / (q.end - q.start),
      recovery = (ms - r.start) / (r.end - r.start);
    routes.visible = show;
    for (const m of atria)
      m.emissive.setHex(show && a >= 0 && a <= 1 ? 0x994712 : 0);
    for (const m of ventricles)
      m.emissive.setHex(
        show && v >= 0 && v <= 1
          ? 0x994712
          : show && recovery >= 0 && recovery <= 1
            ? 0x312977
            : 0,
      );
    if (!show) return;
    node.visible = ms > p.end && ms < q.start;
    ra(a);
    la(a);
    bundle(v * 4);
    lv((v - 0.25) / 0.75);
    rv((v - 0.25) / 0.75);
  };
}
