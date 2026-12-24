import {
  Color,
  DoubleSide,
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from "three";

// The archive contains overlapping closed solids at the pulmonary fork.
// Trace the trunk's actual oblique section once and turn its rim inwards.
// The recessed lining screens the branch end caps visible through the cut.
export const trunkPlane = { slope: 0.75, height: 0.45 };

export function pulmonarySection(trunk: Mesh) {
  const {
    index,
    attributes: { position },
  } = trunk.geometry;
  const ring: Vector3[] = [];
  const a = new Vector3(),
    b = new Vector3();
  const distance = (p: Vector3) =>
    p.y - trunkPlane.slope * p.z - trunkPlane.height;
  for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    for (let j = 0; j < 3; j++) {
      const k = i + j,
        l = i + ((j + 1) % 3);
      a.fromBufferAttribute(position, index ? index.getX(k) : k).add(
        trunk.position,
      );
      b.fromBufferAttribute(position, index ? index.getX(l) : l).add(
        trunk.position,
      );
      const start = distance(a),
        end = distance(b);
      if (start < 0 && end >= 0)
        ring.push(a.clone().lerp(b, start / (start - end)));
    }
  }
  if (ring.length < 3) return;
  const center = ring
    .reduce((sum, p) => sum.add(p), new Vector3())
    .divideScalar(ring.length);
  const angle = (p: Vector3) => Math.atan2(p.z - center.z, p.x - center.x);
  ring.sort((a, b) => angle(a) - angle(b));
  const coords: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const layers = [
    [1.005, 0, 0x527eb9],
    [0.93, 0.001, 0x729acc],
    [0.84, 0, 0x43699e],
    [0.76, 0.045, 0x234270],
    [0.44, 0.1, 0x162e50],
    [0, 0.12, 0x102039],
  ];
  for (const [i, p] of ring.entries()) {
    for (const [j, [radius, inset, colour]] of layers.entries()) {
      a.copy(p).lerp(center, 1 - radius);
      a.y += inset * 0.8;
      a.z -= inset * 0.6;
      a.sub(trunk.position);
      coords.push(a.x, a.y, a.z);
      colors.push(...new Color(colour).toArray());
      if (j > 0) {
        const k = i * layers.length + j,
          l = ((i + 1) % ring.length) * layers.length + j;
        indices.push(k - 1, l - 1, k, k, l - 1, l);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position", new Float32BufferAttribute(coords, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  const section = new Mesh(
    geometry,
    new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }),
  );
  section.name = "Pulmonary trunk section";
  section.userData.anatomicalName = section.name;
  section.position.copy(trunk.position);
  section.visible = false;
  return section;
}
