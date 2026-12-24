import { trunkPlane } from "./vesselSection.ts";
import type { MeshStandardMaterial, Vector3 } from "three";

// BodyParts3D 4.0 represents the chambers and vessels as separate closed
// solids. Section only the overlapping walls in the teaching view, keeping
// the distant wall and the actual cusps. Coordinates are in heart units.
const tricuspid = `
  if (p.z > -0.26 && length((p.xy - vec2(-0.45,-0.32)) / vec2(0.284,0.333)) < 1.0) discard;
`;
const root = `
  if (p.z > -0.30 && length((p.xy - vec2(-0.084,0.227)) / vec2(0.25,0.32)) < 1.0) discard;
`;
// Open the two end caps inside the matched ascending / arch rim.
const lumen = `
  if (abs(p.y - 0.9) < 0.047 && length(p.xz - vec2(-0.34,0.093)) < 0.203) discard;
`;
const sleeves: Record<string, string> = {
  // Trim the separate vessel caps at the atrial sleeves.
  "Superior vena cava": "if (p.y < 0.8) discard;",
  "Inferior vena cava": "if (p.y > -0.815) discard;",
  "Right atrium": `
    if (p.y>0.809 || p.y< -0.821) discard;
    float blend = smoothstep(0.39,0.78,abs(p.y));
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.058,0.158,0.392),blend);
  `,
};
const windows: Record<string, string> = {
  "Right atrium": tricuspid,
  // The near walls obscure the annuli where atlas parts overlap.
  "Right ventricle":
    root +
    `
      float septum = smoothstep(-0.36,-0.16,p.x);
      float wall = -0.205 + 0.61 * septum;
      if (p.z > wall && length((p.xy - vec2(-0.44, -0.31)) / vec2(0.262,0.30)) < 1.0) discard;
    `,
  "Left ventricle": root,
  // Curve the window back onto the arch before the three take-offs and
  // remove the separate branch plugs only inside the teaching section.
  "Aortic arch":
    lumen + "if (p.z > 0.045 + 0.265 * smoothstep(0.91,1.20,p.y)) discard;",
  "Brachiocephalic trunk": "if (p.y < 1.492) discard;",
  "Left common carotid artery": "if (p.y < 1.495) discard;",
  "Left subclavian artery": "if (p.y < 1.505) discard;",
  "Ascending aorta":
    lumen +
    `
    if (p.y < 0.40 && p.z > -0.256 && length((p.xy - vec2(-0.084,0.227))/vec2(0.225,0.20)) < 1.0) discard;
    if (p.z > -0.285 + 0.33 * smoothstep(0.19,0.45,p.y)) discard;
    diffuseColor.rgb *= mix(0.30,1.,smoothstep(0.42,0.98,p.y));
  `,
  "Left atrium": root + "if (p.x < -0.43 && p.z > -0.48) discard;",
  // Prevent posterior vessel ends protruding through the opened atrium.
  "Right inferior pulmonary vein": "if(p.x < -0.53 && p.z > -0.48) discard;",
  "Left pulmonary artery": "if (p.z > -0.11 && p.x < 0.34) discard;",
  "Right pulmonary artery": "if (p.z > -0.24) discard;",
  // Section this curved vessel perpendicular to the local outflow. The
  // transverse plane used for the chambers would cut through its fork.
  "Pulmonary trunk": `if (p.y - ${trunkPlane.slope} * p.z < ${trunkPlane.height}) discard;`,
};
export function sectionWindow(
  mat: MeshStandardMaterial,
  name: string,
  offset: Vector3,
  depth: { value: number },
  enabled: { value: boolean },
) {
  const aperture = windows[name] || "";
  const trunk = name === "Pulmonary trunk";
  const anteriorMitral = name === "Anterior leaflet of mitral valve";
  const sleeve = sleeves[name] || "";
  // A flat z=0.07 slice removes the entire anterior tricuspid leaflet
  // (minimum z ~0.17). Keep a deeper wedge on the RV side only, tapering
  // at the septum to prevent the cords appearing in the mitral opening.
  const expose =
    name.includes("tricuspid valve") ||
    name.includes("papillary muscle of right ventricle");
  mat.customProgramCacheKey = () => aperture + sleeve + expose + anteriorMitral;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.cutDepth = depth;
    shader.uniforms.studySection = enabled;
    shader.uniforms.origin = { value: offset };
    shader.vertexShader =
      "uniform vec3 origin; varying vec3 restPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n restPoint = position + origin;",
      );
    shader.fragmentShader =
      "uniform bool studySection; uniform float cutDepth; varying vec3 restPoint;\n" +
      shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
      vec3 p = restPoint;
      ${sleeve}
      if (studySection) {
        // Bevel the LV wall around the papillary base. The old flat slice
        // amputated the belly and cut the moving cords in different places.
        // Keep a narrow backing of tissue behind the septal muscle.
        float septalWall = 0.365 * (1.-smoothstep(0.19,0.35,-p.y))
          * (1.-smoothstep(-0.10,0.02,p.x)) * smoothstep(-0.34,-0.20,p.x)
          * (1.-smoothstep(-0.06,0.015,p.y));
        float lateral = 1.6 * max(0.0,p.x - 0.421);
        float inlet = 0.335 * smoothstep(0.42,0.74,-p.y)*smoothstep(0.12,0.26,-p.x);
        ${
          expose
            ? `
          // Open the lower RV nearer the papillary insertions, keeping
          // the upper septal section clear of the outflow tract.
          float septal = 0.30 * (1.0-smoothstep(0.17,0.32,-p.y))
            * smoothstep(0.0,0.10,-p.y) * (1.0-smoothstep(-0.10,0.005,p.x));
          float cords = cutDepth + 0.245 * smoothstep(0.145,0.41,-p.x) + septal
            + 0.43 * smoothstep(0.39,0.67,-p.y)*smoothstep(0.06,0.22,-p.x);
          if (p.z > cords) discard;`
            : anteriorMitral
              ? `
          // Section the near bundle of cords at its origin, so it cannot
          // bridge the opening. Fade this bevel out in right-sided cases.
          float bevel = 0.18 * (1. - smoothstep(0.07,0.24,cutDepth));
          if (p.z > cutDepth + lateral - bevel) discard;`
              : trunk
                ? ""
                : "if (p.z > cutDepth + lateral + inlet + septalWall) discard;"
        }
        ${aperture}
      }`,
      );
  };
}
