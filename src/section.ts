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
const windows: Record<string, string> = {
  // Trim the separate vessel caps at the atrial sleeves.
  "Superior vena cava": "if (p.y < 0.8) discard;",
  "Inferior vena cava": "if (p.y > -0.815) discard;",
  "Right atrium":
    tricuspid +
    `
    if (p.z > -0.253 && abs(p.x+0.705)<0.156 && (p.y>0.46 || p.y< -0.47)) discard;
    if (p.y>0.815 || p.y< -0.825) discard;
    float blend = smoothstep(0.39,0.78,abs(p.y));
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.058,0.158,0.392),blend);
  `,
  // The near walls obscure the annuli where atlas parts overlap.
  "Right ventricle":
    root +
    "if (p.z > -0.205 && length((p.xy - vec2(-0.44, -0.31)) / vec2(0.262,0.30)) < 1.0) discard;",
  "Left ventricle": root,
  "Ascending aorta": `
    if (p.z > -0.285 + 0.4 * smoothstep(0.265,0.75,p.y)) discard;
    diffuseColor.rgb *= mix(0.16,1.,smoothstep(0.27,0.9,p.y));
  `,
  "Left atrium": root + "if (p.x < -0.43 && p.z > -0.48) discard;",
  // Prevent posterior vessel ends protruding through the opened atrium.
  "Right inferior pulmonary vein": "if(p.x < -0.53 && p.z > -0.48) discard;",
  "Right pulmonary artery": "if (p.x < -0.52 && p.z > -0.41) discard;",
  "Pulmonary trunk": "if (p.z < 0.10 && p.y < 0.99) discard;",
};
export function sectionWindow(
  mat: MeshStandardMaterial,
  name: string,
  offset: Vector3,
  depth: { value: number },
  enabled: { value: boolean },
) {
  const aperture = windows[name] || "";
  mat.customProgramCacheKey = () => aperture;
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
      if (studySection) {
        vec3 p = restPoint;
        // Bevel the LV wall around the papillary base. The old flat slice
        // amputated the belly and cut the moving cords in different places.
        float lateral = 1.6 * max(0.0,p.x - 0.421);
        float inlet = 0.013 * smoothstep(0.08,0.3,-p.y)*smoothstep(0.1,0.4,-p.x);
        if (p.z > cutDepth + lateral + inlet) discard;
        ${aperture}
      }`,
      );
  };
}
