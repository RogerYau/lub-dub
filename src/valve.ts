import * as THREE from "three";

const TAU = Math.PI * 2;
const HINGE_RADIUS = 0.986;
const U_SEGMENTS = 48;
const V_SEGMENTS = 24;

// Each cusp's attachment descends from its fixed commissures into a sinus.
function hingeHeight(u: number): number {
  return (
    0.138 - 0.316 * Math.pow(Math.max(0, Math.cos((u * Math.PI) / 2)), 0.82)
  );
}

// The irregularities are local thickenings of the cusp in the stenosis view.
const deposits = [
  [
    [-0.38, 0.59, 0.95],
    [0.18, 0.78, 0.68],
    [0.52, 0.37, 0.55],
  ],
  [
    [-0.47, 0.46, 0.7],
    [0.1, 0.56, 0.78],
    [0.39, 0.81, 1],
  ],
  [
    [-0.34, 0.78, 0.85],
    [0.04, 0.43, 0.8],
    [0.57, 0.66, 0.72],
  ],
];

function calcification(cusp: number, u: number, v: number): number {
  let thickness = 0;
  for (const [x, y, weight] of deposits[cusp]) {
    const distance = ((u - x) / 0.17) ** 2 + ((v - y) / 0.16) ** 2;
    thickness += weight * Math.exp(-distance);
  }
  const grain =
    0.88 + 0.12 * Math.sin(39 * u + 29 * v) * Math.cos(27 * u - 18 * v);
  return Math.min(1, thickness * grain) * Math.sin(Math.PI * v) * (1 - u * u);
}

function leafletPoint(
  cusp: number,
  u: number,
  v: number,
  opening: number,
  restricted: boolean,
  out: THREE.Vector3,
) {
  const center = Math.PI / 2 + (cusp * TAU) / 3;
  const theta = center + (u * Math.PI) / 3;
  // Soften the interior fan of the cusp while retaining the radial seam at
  // the free margin itself.
  const softness = 0.32 * (1 - v);
  const roundedU = Math.hypot(u, softness);
  const closedAngle =
    roundedU === 0 ? 0 : (u / roundedU) * Math.hypot(1, softness);
  const closedTheta = center + (closedAngle * Math.PI) / 3;
  const closedRadius =
    (HINGE_RADIUS * (roundedU - softness)) /
    (Math.hypot(1, softness) - softness);
  const openRadius = 0.82 + (HINGE_RADIUS - 0.82) * Math.abs(u) ** 3;
  const rootX = HINGE_RADIUS * Math.cos(theta);
  const rootY = HINGE_RADIUS * Math.sin(theta);
  const closedX = closedRadius * Math.cos(closedTheta);
  const closedY = closedRadius * Math.sin(closedTheta);

  // Closed free margins meet along three shared radial lines. In systole
  // they move towards the sinus wall while the commissures remain fixed.
  const localOpening = restricted
    ? opening * (1 - THREE.MathUtils.smoothstep(Math.abs(u), 0.05, 0.8) * 0.96)
    : opening;
  const freeX = THREE.MathUtils.lerp(
    closedX,
    openRadius * Math.cos(theta),
    localOpening,
  );
  const freeY = THREE.MathUtils.lerp(
    closedY,
    openRadius * Math.sin(theta),
    localOpening,
  );
  const closedZ = 0.058 + 0.08 * Math.abs(u) ** 0.75;
  const freeZ = THREE.MathUtils.lerp(closedZ, 0.138, localOpening);
  const cup = 0.1 * Math.sin(Math.PI * v) * (1 - u * u) * (1 - 0.62 * opening);
  const calcium = restricted ? 0.075 * calcification(cusp, u, v) : 0;
  const fibre =
    0.0026 *
    Math.sin(34 * v + 1.6 * Math.sin(u * 8)) *
    Math.sin(Math.PI * v) *
    (1 - u * u);
  out.set(
    THREE.MathUtils.lerp(rootX, freeX, v),
    THREE.MathUtils.lerp(rootY, freeY, v),
    THREE.MathUtils.lerp(hingeHeight(u), freeZ, v) - cup + calcium + fibre,
  );
  return out;
}

function tissueTexture(): THREE.DataTexture {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      // Fine, undulating circumferential collagen ridges.
      const ridge = Math.sin(
        TAU *
          (v * 32 +
            0.38 * Math.sin(TAU * 2 * u) +
            0.16 * Math.sin(TAU * (5 * u + v))),
      );
      const secondary = Math.sin(TAU * (v * 53 + 0.42 * Math.sin(TAU * 3 * u)));
      const shade = Math.round(128 + 55 * ridge + 19 * secondary);
      const offset = (y * size + x) * 4;
      data.set([shade, shade, shade, 255], offset);
    }
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// The section is a short sleeve of the aortic root with a rounded cut surface
// and hints of the three dilated sinuses on the outside of the vessel.
function makeRoot(bumpMap: THREE.Texture): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.985, -0.165, 0),
      new THREE.Vector3(1.03, -0.193, 0),
      new THREE.Vector3(1.12, -0.186, 0),
      new THREE.Vector3(1.16, -0.123, 0),
      new THREE.Vector3(1.18, 0, 0),
      new THREE.Vector3(1.17, 0.12, 0),
      new THREE.Vector3(1.13, 0.176, 0),
      new THREE.Vector3(1.055, 0.187, 0),
      new THREE.Vector3(0.988, 0.16, 0),
      new THREE.Vector3(0.972, 0.085, 0),
      new THREE.Vector3(0.971, -0.07, 0),
    ],
    true,
  );
  const sections = 48;
  const angles = 144;
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const red = new THREE.Color("#822d2c");
  const coral = new THREE.Color("#ba5d4f");
  const lumen = new THREE.Color("#4e2021");
  const color = new THREE.Color();

  for (let i = 0; i <= angles; i++) {
    const theta = (TAU * i) / angles;
    for (let j = 0; j <= sections; j++) {
      const section = curve.getPoint((j % sections) / sections);
      const external = THREE.MathUtils.smoothstep(section.x, 1.04, 1.19);
      const lobe = 0.014 * Math.cos(3 * (theta - Math.PI / 2));
      const ripple = 0.003 * Math.sin(29 * theta + 17 * section.y);
      const radius = section.x + lobe * external + ripple;
      positions.push(
        radius * Math.cos(theta),
        radius * Math.sin(theta),
        section.y,
      );
      uvs.push(i / angles, j / sections);
      color
        .copy(red)
        .lerp(coral, THREE.MathUtils.smoothstep(section.y, 0.065, 0.18));
      color.lerp(
        lumen,
        (1 - THREE.MathUtils.smoothstep(section.x, 0.975, 1.04)) * 0.62,
      );
      color.multiplyScalar(
        0.91 +
          0.09 * Math.sin(theta * 17 + section.y * 22) * Math.sin(theta * 5),
      );
      colors.push(color.r, color.g, color.b);
      if (i < angles && j < sections) {
        const a = i * (sections + 1) + j;
        const b = a + sections + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(
    geometry,
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      bumpMap,
      bumpScale: 0.014,
      roughness: 0.45,
      clearcoat: 0.23,
      clearcoatRoughness: 0.46,
    }),
  );
}

function makeLeaflet(cusp: number, bumpMap: THREE.Texture) {
  const geometry = new THREE.BufferGeometry();
  const vertexCount = (U_SEGMENTS + 1) * (V_SEGMENTS + 1);
  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const normalColors = new Float32Array(vertexCount * 3);
  const restrictedColors = new Float32Array(vertexCount * 3);
  const indices: number[] = [];
  const hingeColor = new THREE.Color("#a35745");
  const bellyColor = new THREE.Color("#d7a47b");
  const freeColor = new THREE.Color("#f0d4b1");
  const mineralColor = new THREE.Color("#f7e7c4");
  const color = new THREE.Color();

  for (let i = 0; i <= U_SEGMENTS; i++) {
    const u = (i / U_SEGMENTS) * 2 - 1;
    for (let j = 0; j <= V_SEGMENTS; j++) {
      const v = j / V_SEGMENTS;
      const k = i * (V_SEGMENTS + 1) + j;
      uvs.set([i / U_SEGMENTS, v], k * 2);
      color
        .copy(hingeColor)
        .lerp(bellyColor, THREE.MathUtils.smoothstep(v, 0, 0.42));
      color.lerp(freeColor, THREE.MathUtils.smoothstep(v, 0.56, 0.97) * 0.85);
      color.multiplyScalar(
        0.94 + 0.06 * Math.cos(7 * u + 9 * v) * Math.sin(23 * v),
      );
      normalColors.set(color.toArray(), k * 3);
      color.lerp(mineralColor, calcification(cusp, u, v) * 0.95);
      restrictedColors.set(color.toArray(), k * 3);
      if (i < U_SEGMENTS && j < V_SEGMENTS) {
        const a = k;
        const b = k + V_SEGMENTS + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }

  const surfacePositions = new THREE.BufferAttribute(positions, 3).setUsage(
    THREE.DynamicDrawUsage,
  );
  const surfaceColors = new THREE.BufferAttribute(colors, 3).setUsage(
    THREE.DynamicDrawUsage,
  );
  geometry.setAttribute("position", surfacePositions);
  geometry.setAttribute("color", surfaceColors);
  geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);

  const leaflet = new THREE.Mesh(
    geometry,
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.38,
      clearcoat: 0.26,
      clearcoatRoughness: 0.4,
      sheen: 0.55,
      sheenColor: new THREE.Color("#f5d8b6"),
      sheenRoughness: 0.55,
      bumpMap,
      bumpScale: 0.012,
    }),
  );
  leaflet.frustumCulled = false;

  // A thin, rounded free margin gives the cusp a tangible thickness and
  // forms the characteristic Y-shaped seam once the valve has closed.
  const rimGeometry = new THREE.BufferGeometry();
  const rimSides = 8;
  const rimPositions = new Float32Array((U_SEGMENTS + 1) * rimSides * 3);
  const rimIndices: number[] = [];
  for (let i = 0; i < U_SEGMENTS; i++) {
    for (let j = 0; j < rimSides; j++) {
      const a = i * rimSides + j;
      const b = i * rimSides + ((j + 1) % rimSides);
      rimIndices.push(a, a + rimSides, b, b, a + rimSides, b + rimSides);
    }
  }
  const rimAttribute = new THREE.BufferAttribute(rimPositions, 3).setUsage(
    THREE.DynamicDrawUsage,
  );
  rimGeometry.setAttribute("position", rimAttribute);
  rimGeometry.setIndex(rimIndices);
  const rim = new THREE.Mesh(
    rimGeometry,
    new THREE.MeshStandardMaterial({
      color: "#d2a27d",
      roughness: 0.42,
      side: THREE.DoubleSide,
    }),
  );
  rim.frustumCulled = false;
  const group = new THREE.Group();
  group.add(leaflet, rim);
  const point = new THREE.Vector3();
  const previous = new THREE.Vector3();
  const next = new THREE.Vector3();
  const across = new THREE.Vector3();
  const vertical = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const axis = new THREE.Vector3(0, 0, 1);
  let lastOpening = -1;
  let lastRestricted: boolean | undefined;

  function update(opening: number, restricted: boolean) {
    if (opening === lastOpening && restricted === lastRestricted) return;
    if (restricted !== lastRestricted) {
      surfaceColors.array.set(restricted ? restrictedColors : normalColors);
      surfaceColors.needsUpdate = true;
    }
    lastOpening = opening;
    lastRestricted = restricted;

    for (let i = 0; i <= U_SEGMENTS; i++) {
      const u = (i / U_SEGMENTS) * 2 - 1;
      for (let j = 0; j <= V_SEGMENTS; j++) {
        leafletPoint(cusp, u, j / V_SEGMENTS, opening, restricted, point);
        surfacePositions.setXYZ(
          i * (V_SEGMENTS + 1) + j,
          point.x,
          point.y,
          point.z,
        );
      }
      const step = 2 / U_SEGMENTS;
      leafletPoint(
        cusp,
        Math.max(-1, u - step),
        1,
        opening,
        restricted,
        previous,
      );
      leafletPoint(cusp, Math.min(1, u + step), 1, opening, restricted, next);
      tangent.subVectors(next, previous).normalize();
      across.crossVectors(tangent, axis).normalize();
      vertical.crossVectors(across, tangent).normalize();
      // Thickened stenotic edges move less and have a more irregular margin.
      const radius = restricted
        ? 0.018 + 0.006 * (1 - u * u) * (1 + Math.sin(15 * u + cusp))
        : 0.013;
      for (let j = 0; j < rimSides; j++) {
        const theta = (TAU * j) / rimSides;
        const x = radius * Math.cos(theta);
        const z = radius * Math.sin(theta);
        rimAttribute.setXYZ(
          i * rimSides + j,
          point.x + x * across.x + z * vertical.x,
          point.y + x * across.y + z * vertical.y,
          point.z + x * across.z + z * vertical.z,
        );
      }
    }
    surfacePositions.needsUpdate = true;
    geometry.computeVertexNormals();
    rimAttribute.needsUpdate = true;
    rimGeometry.computeVertexNormals();
  }

  return { group, update };
}

export function makeValve(kind: "aortic" | "pulmonary" = "aortic") {
  const group = new THREE.Group();
  group.name =
    kind === "aortic" ? "Aortic valve detail" : "Pulmonary valve detail";
  const bumpMap = tissueTexture();
  group.add(makeRoot(bumpMap));
  const cusps = [0, 1, 2].map((cusp) => makeLeaflet(cusp, bumpMap));
  for (const cusp of cusps) group.add(cusp.group);

  const particleCount = 16;
  const flowMaterial = new THREE.MeshBasicMaterial({
    color: "#ffcf75",
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const particles = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.014, 8, 6),
    flowMaterial,
    particleCount,
  );
  particles.frustumCulled = false;
  group.add(particles);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion();

  function update(
    open: number,
    restricted: boolean,
    flow: boolean,
    time: number,
    leak = 0,
    gap = leak,
  ) {
    open = THREE.MathUtils.clamp(open, 0, 1);
    // In stenosis the cusp excursion is limited by stiffening, leaving a
    // small central aperture. Regurgitation leaves a central gap.
    const opening = open * (restricted ? 0.37 : 1) + 0.23 * gap;
    cusps.forEach((cusp, index) => {
      const excursion = restricted ? [0.94, 1.06, 1][index] : 1;
      cusp.update(opening * excursion, restricted && kind === "aortic");
    });

    particles.visible = flow && open + leak > 0.08;
    if (particles.visible) {
      flowMaterial.color.set(leak > 0 ? "#ff83b7" : "#ffcf75");
      flowMaterial.opacity = leak * 0.85 + open * (restricted ? 0.52 : 0.38);
      for (let i = 0; i < particleCount; i++) {
        const phase = THREE.MathUtils.euclideanModulo(
          time * (restricted ? 2.3 : 1.3) + i / particleCount,
          1,
        );
        const angle = i * 2.39996 + 0.15 * Math.sin(phase * TAU);
        const radius = 0.65 * opening * Math.sqrt((i + 0.5) / particleCount);
        const fade = Math.sin(Math.PI * phase);
        position.set(
          radius * Math.cos(angle),
          radius * Math.sin(angle),
          -0.17 + 0.34 * (leak > 0 ? 1 - phase : phase),
        );
        scale.setScalar(fade * (0.7 + (0.35 * i) / particleCount));
        scale.z *= 1.7;
        matrix.compose(position, rotation, scale);
        particles.setMatrixAt(i, matrix);
      }
      particles.instanceMatrix.needsUpdate = true;
    }
  }

  update(0, false, false, 0);
  return { group, update };
}

// Atrial view. Both leaflet surfaces run from the annulus to a common
// curved seam. A systolic gap can be shown independently of forward opening.
export function makeMitral() {
  const group = new THREE.Group();
  group.name = "Mitral valve detail";
  const bumpMap = tissueTexture();
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.13, 32, 100),
    new THREE.MeshStandardMaterial({
      color: "#bd594c",
      bumpMap,
      bumpScale: 0.016,
    }),
  );
  rim.scale.y = 0.82;
  group.add(rim);
  const leaves = [1, -1].map((side) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 1, 64, 24),
      new THREE.MeshStandardMaterial({
        color: side === 1 ? "#edc79c" : "#e0ae87",
        roughness: 0.48,
        side: THREE.DoubleSide,
        bumpMap,
        bumpScale: 0.008,
      }),
    );
    group.add(mesh);
    const g = mesh.geometry,
      pos = g.attributes.position;
    return (open: number, leak: number, prolapse: number) => {
      for (let i = 0; i < pos.count; i++) {
        const theta = (g.attributes.uv.getX(i) - 0.5) * Math.PI;
        const x = Math.sin(theta),
          r = Math.cos(theta);
        const v = g.attributes.uv.getY(i);
        const ridge = Math.sin(Math.PI * v);
        const seam = -0.14 * r + 0.045 * Math.cos(3 * Math.PI * x) * r;
        const edge =
          (1 - open) * seam + side * (0.55 * open * r + 0.125 * leak * r ** 5);
        const y = side * 0.81 * r * (1 - v) + edge * v;
        const z =
          r *
          (0.18 * ridge -
            v * (0.06 + 0.55 * open) +
            0.03 * Math.cos(5 * Math.PI * x) * ridge +
            (side === 1 ? 0.47 : 0.21) * prolapse * v ** 2 * r);
        pos.setXYZ(i, x, y, z);
      }
      pos.needsUpdate = true;
      g.computeVertexNormals();
    };
  });
  const material = new THREE.MeshBasicMaterial({ color: "#ffcb69" });
  const dots = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.019, 8, 6),
    material,
    18,
  );
  dots.frustumCulled = false;
  group.add(dots);
  const particle = new THREE.Object3D();
  function update(
    open: number,
    leak: number,
    flow: boolean,
    time: number,
    stenotic = false,
    prolapse = 0,
    gap = leak,
  ) {
    if (stenotic) open *= 0.32;
    leaves.forEach((draw) => draw(open, gap, prolapse));
    dots.visible = flow && open + leak > 0.05;
    if (!dots.visible) return;
    material.color.set(leak ? "#ff83b7" : "#ffcb69");
    for (let i = 0; i < dots.count; i++) {
      const u = (time * 2 + i / dots.count) % 1,
        a = i * 2.4;
      const x = Math.cos(a) * (leak ? 0.28 : stenotic ? 0.26 : 0.6),
        y = Math.sin(a) * (leak ? 0.06 : stenotic ? 0.075 : 0.32);
      particle.position.set(
        x,
        y + (leak ? -0.125 : 0),
        (u - 0.5) * (leak ? 1 : -1),
      );
      particle.scale.setScalar(Math.sin(u * Math.PI) * (leak + open));
      particle.updateMatrix();
      dots.setMatrixAt(i, particle.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
  }
  return { group, update };
}

// Atrial view of the three tricuspid leaflets. Their shared radial seams
// meet centrally during systole, with a central gap in regurgitation.
export function makeTricuspid() {
  const group = new THREE.Group();
  group.name = "Tricuspid valve detail";
  const bumpMap = tissueTexture();
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.12, 24, 96),
    new THREE.MeshStandardMaterial({
      color: "#b65f58",
      bumpMap,
      bumpScale: 0.012,
    }),
  );
  rim.scale.y = 0.85;
  group.add(rim);
  const leaves = [0, 1, 2].map((cusp) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 1, 48, 24),
      new THREE.MeshStandardMaterial({
        color: ["#ecc79e", "#dbae8a", "#e7bb92"][cusp],
        side: THREE.DoubleSide,
        roughness: 0.45,
        bumpMap,
        bumpScale: 0.008,
      }),
    );
    group.add(mesh);
    const geometry = mesh.geometry;
    const pos = geometry.attributes.position;
    return (open: number, leak: number) => {
      for (let i = 0; i < pos.count; i++) {
        const u = geometry.attributes.uv.getX(i) * 2 - 1;
        const v = geometry.attributes.uv.getY(i);
        const center = (cusp * TAU) / 3;
        const theta = center + (u * Math.PI) / 3;
        // Each half of the free margin lands on the same line as
        // the adjacent cusp. Keep the hinge fixed and arch the belly.
        const edgeAngle = center + (Math.sign(u) * Math.PI) / 3;
        const span = Math.abs(u);
        const opening = 0.73 * open + 0.19 * leak;
        const edge = span * (1 - opening);
        const radius = 1 - v + v * opening * (1 - 0.17 * u * u);
        const billow = 0.14 * Math.sin(Math.PI * v) * (1 - u * u);
        pos.setXYZ(
          i,
          radius * Math.cos(theta) + v * edge * Math.cos(edgeAngle),
          (radius * Math.sin(theta) + v * edge * Math.sin(edgeAngle)) * 0.85,
          billow - v * (0.08 + 0.56 * open) * (1 - u * u),
        );
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
    };
  });
  const material = new THREE.MeshBasicMaterial({ color: "#65deff" });
  const dots = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.018, 8, 6),
    material,
    18,
  );
  dots.frustumCulled = false;
  group.add(dots);
  const particle = new THREE.Object3D();
  function update(
    open: number,
    leak: number,
    flow: boolean,
    time: number,
    gap = leak,
  ) {
    leaves.forEach((draw) => draw(open, gap));
    dots.visible = flow && open + leak > 0.05;
    if (!dots.visible) return;
    material.color.set(leak ? "#ff83b7" : "#65deff");
    for (let i = 0; i < dots.count; i++) {
      const u = (time * 2 + i / dots.count) % 1;
      const a = i * 2.4;
      const radius = (leak ? 0.13 : 0.56) * Math.sqrt((i + 1) / dots.count);
      particle.position.set(
        Math.cos(a) * radius,
        Math.sin(a) * radius * 0.85,
        (u - 0.5) * (leak ? 1 : -1),
      );
      particle.scale.setScalar(Math.sin(u * Math.PI) * (open + leak));
      particle.updateMatrix();
      dots.setMatrixAt(i, particle.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
  }
  update(0, 0, false, 0);
  return { group, update };
}
