// Conventional ECG teaching territories. Coronary territories overlap and
// depend on anatomy/dominance; these are approximate surface regions.
export const territories = [
  {
    id: "septal",
    name: "Septal / anteroseptal",
    location: "Interventricular septum",
    elevation: ["V1", "V2"],
    reciprocal: [],
    artery: "LAD septal branches",
    explanation:
      "V1–V2 view the anterior septal region. In acute LAD occlusion, changes often extend into V3–V4. Isolated septal localisation from an ECG is imprecise.",
    source: "https://litfl.com/anterior-myocardial-infarction-ecg-library/",
    camera: [0, 1, 8],
    cutaway: true,
    rhythm: "anterior",
  },
  {
    id: "anterior",
    name: "Anterior",
    location: "Anterior left ventricular wall",
    elevation: ["V2", "V3", "V4"],
    reciprocal: [],
    artery: "Left anterior descending (LAD)",
    explanation:
      "Anterior chest leads face the front of the left ventricle. More extensive LAD injury can involve the septum, apex and lateral wall.",
    source: "https://litfl.com/anterior-myocardial-infarction-ecg-library/",
    camera: [3.9, 1, 8],
    cutaway: false,
    rhythm: "anterior",
  },
  {
    id: "lateral",
    name: "Lateral",
    location: "Lateral left ventricular wall",
    elevation: ["I", "aVL", "V5", "V6"],
    reciprocal: ["III", "aVF"],
    artery: "LCx / obtuse marginal or LAD diagonal branches",
    explanation:
      "I and aVL view the high lateral wall; V5–V6 face the lateral chest. Inferior reciprocal depression may accompany high lateral elevation.",
    source: "https://litfl.com/lateral-stemi-ecg-library/",
    camera: [8, 1, 2],
    cutaway: false,
    rhythm: null,
  },
  {
    id: "inferior",
    name: "Inferior",
    location: "Inferior (diaphragmatic) left ventricular wall",
    elevation: ["II", "III", "aVF"],
    reciprocal: ["I", "aVL"],
    artery: "Usually RCA; sometimes left circumflex (LCx)",
    explanation:
      "The inferior limb leads electrically view the heart from below. RCA or LCx occlusion can produce this pattern; III greater than II and reciprocal aVL changes favour RCA involvement, with exceptions.",
    source: "https://litfl.com/inferior-stemi-ecg-library/",
    camera: [2, -7, 3],
    cutaway: false,
    rhythm: "inferior",
  },
  {
    id: "posterior",
    name: "Posterior",
    location: "Posterior / inferobasal left ventricular wall",
    elevation: ["V7", "V8", "V9"],
    reciprocal: ["V1", "V2", "V3"],
    artery: "LCx or RCA posterior descending branches",
    explanation:
      "Posterior injury may appear as a mirror image in anterior leads (ST depression in V1–V3). Additional posterior leads V7–V9 can show direct elevation.",
    source: "https://litfl.com/posterior-myocardial-infarction-ecg-library/",
    camera: [3, 1, -8],
    cutaway: false,
    rhythm: null,
  },
  {
    id: "right",
    name: "Right ventricular",
    location: "Right ventricular free wall",
    elevation: ["V3R", "V4R"],
    reciprocal: [],
    artery: "Usually proximal right coronary artery (RCA)",
    explanation:
      "Right ventricular infarction frequently accompanies inferior infarction. Right-sided chest leads, particularly V4R, provide a more direct view of the right ventricle.",
    source: "https://litfl.com/right-ventricular-infarction-ecg-library/",
    camera: [-4, 1, 8],
    cutaway: false,
    rhythm: "inferior",
  },
] as const;
export type Territory = (typeof territories)[number];
export type TerritoryId = Territory["id"];
const coronarySupply: Record<TerritoryId, readonly string[]> = {
  septal: ["Anterior interventricular artery"],
  anterior: ["Anterior interventricular artery"],
  lateral: ["Circumflex artery of heart", "Anterior interventricular artery"],
  inferior: [
    "Right coronary artery",
    "Posterior interventricular artery",
    "Circumflex artery of heart",
  ],
  posterior: [
    "Posterior interventricular artery",
    "Posterior ventricular artery",
    "Circumflex artery of heart",
  ],
  right: ["Right coronary artery", "Right marginal artery"],
};
export function isCoronarySupply(id: TerritoryId, name: string) {
  return coronarySupply[id].includes(name);
}
export const territoryFor = (id: TerritoryId): Territory =>
  territories.find((territory) => territory.id === id)!;

export function leadRelation(territory: Territory, lead: string) {
  if ((territory.elevation as readonly string[]).includes(lead))
    return "elevation";
  if ((territory.reciprocal as readonly string[]).includes(lead))
    return "reciprocal";
  return "other";
}

// World coordinates of the direct BodyParts3D heart. Smooth fields shade
// approximate wall segments, never the entire chamber or the valve apparatus.
const ramp = (x: number) => {
  const t = Math.max(0, Math.min(1, x));
  return t * t * (3 - 2 * t);
};
export function territoryWeight(
  id: TerritoryId,
  name: string,
  x: number,
  y: number,
  z: number,
) {
  if (id === "right") {
    return name === "Right ventricle"
      ? ramp((z - 0.13) / 0.45) * ramp((0.2 - y) / 0.5)
      : 0;
  }
  if (name !== "Left ventricle") return 0;
  const belowBase = ramp((0.24 - y) / 0.42);
  switch (id) {
    case "septal":
      return ramp((0.24 - x) / 0.46) * ramp((z + 0.23) / 0.4) * belowBase;
    case "anterior":
      return ramp((z - 0.06) / 0.35) * ramp((x + 0.15) / 0.28) * belowBase;
    case "lateral":
      return ramp((x - 0.37) / 0.38) * ramp((0.27 - z) / 0.5) * belowBase;
    case "inferior":
      return ramp((-0.42 - y) / 0.42) * ramp((0.42 - z) / 0.48);
    case "posterior":
      return ramp((-0.07 - z) / 0.42) * belowBase;
  }
}
