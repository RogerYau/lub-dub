import type { Mesh } from "three";
import { smooth } from "./cycle.ts";

// Fit adjoining atlas segments to a shared elliptical rim. Each transition
// tapers back to the unmodified mesh away from the seam.
export function alignRim(mesh: Mesh, name: string) {
  const arch = name === "Aortic arch",
    lower = name === "Thoracic aorta";
  const cava = name.includes("vena cava");
  const ascending = name === "Ascending aorta";
  if (!ascending && !arch && !lower && !cava && name !== "Right atrium") return;
  const pos = mesh.geometry.attributes.position,
    o = mesh.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) + o.x,
      y = pos.getY(i) + o.y,
      z = pos.getZ(i) + o.z;
    if (ascending || (arch && z > -0.48)) {
      const w = smooth((y - 0.64) / 0.23) * (1 - smooth((y - 0.925) / 0.19));
      // The two end rings are independently triangulated. Give them
      // a narrow overlap so the background cannot show between samples.
      if (ascending) y += 0.009 * w;
      const theta = Math.atan2(z - 0.093, x + 0.34);
      x += (0.215 * Math.cos(theta) - 0.34 - x) * w;
      z += (0.217 * Math.sin(theta) + 0.093 - z) * w;
    } else if (arch || lower) {
      if (z > -0.63) continue;
      if (lower) y = 0.77 + (y - 0.77) * 0.35;
      const w = smooth((y - 0.65) / 0.24) * (1 - smooth((y - 0.92) / 0.26));
      const theta = Math.atan2(z + 1.046, x + 0.012);
      x += (0.198 * Math.cos(theta) - 0.012 - x) * w;
      z += (0.209 * Math.sin(theta) - 1.046 - z) * w;
    } else {
      if (!cava && (x > -0.44 || Math.abs(y) < 0.54)) continue;
      const w =
        smooth((Math.abs(y) - 0.59) / 0.18) *
        (1 - smooth((Math.abs(y) - 0.86) / 0.19));
      const theta = Math.atan2(z + 0.09, x + 0.705);
      x += (0.199 * Math.cos(theta) - 0.705 - x) * w;
      z += (0.2 * Math.sin(theta) - 0.09 - z) * w;
    }
    pos.setXYZ(i, x - o.x, y - o.y, z - o.z);
  }
  mesh.geometry.computeVertexNormals();
  if (ascending || arch) {
    // The end-cap normals leave a dark line across the otherwise matching
    // surfaces. Blend both sides of the join towards the common rim normal.
    const normals = mesh.geometry.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) + o.y;
      const z = pos.getZ(i) + o.z;
      if (z <= -0.48 || Math.abs(y - 0.9) >= 0.09) continue;
      const x = pos.getX(i) + o.x;
      const w = 1 - smooth((Math.abs(y - 0.9) - 0.035) / 0.055);
      const angle = Math.atan2(z - 0.093, x + 0.34);
      normals.setXYZ(
        i,
        (1 - w) * normals.getX(i) + w * Math.cos(angle),
        (1 - w) * normals.getY(i),
        (1 - w) * normals.getZ(i) + w * Math.sin(angle),
      );
    }
  }
  mesh.geometry.computeBoundingSphere();
}
