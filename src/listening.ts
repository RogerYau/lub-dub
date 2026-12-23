import type { Lesion } from "./cycle";

export const sites = [
  { id: "overview", name: "Overview", location: "Unfiltered teaching mix" },
  {
    id: "aortic",
    name: "Aortic",
    location: "Patient’s right, 2nd intercostal space at the sternal border",
  },
  {
    id: "pulmonary",
    name: "Pulmonary",
    location: "Patient’s left, 2nd intercostal space at the sternal border",
  },
  {
    id: "erb",
    name: "Erb’s point",
    location: "Patient’s left, 3rd intercostal space at the sternal border",
  },
  { id: "tricuspid", name: "Tricuspid", location: "Lower left sternal border" },
  {
    id: "mitral",
    name: "Mitral / apex",
    location: "Patient’s left, 5th intercostal space, midclavicular line",
  },
] as const;
export type Site = (typeof sites)[number]["id"];
export const manoeuvres = [
  { id: "rest", name: "At rest" },
  { id: "inspiration", name: "Inspiration" },
  { id: "handgrip", name: "Isometric handgrip" },
  { id: "valsalva", name: "Valsalva strain" },
] as const;
export type Manoeuvre = (typeof manoeuvres)[number]["id"];
export interface Listening {
  site: Site;
  manoeuvre: Manoeuvre;
}
export const defaultListening: Listening = {
  site: "overview",
  manoeuvre: "rest",
};
const best: Partial<Record<Lesion, Site>> = {
  as: "aortic",
  ps: "pulmonary",
  ar: "erb",
  mr: "mitral",
  ms: "mitral",
  tr: "tricuspid",
  mvp: "mitral",
  s3: "mitral",
  s4: "mitral",
  split: "pulmonary",
  fixedsplit: "pulmonary",
  pda: "pulmonary",
  rub: "tricuspid",
};
export function manoeuvreEffect(lesion: Lesion, manoeuvre: Manoeuvre): number {
  if (manoeuvre === "inspiration") {
    if (lesion === "tr" || lesion === "ps") return 1.35;
    if (
      lesion === "mr" ||
      lesion === "ar" ||
      lesion === "as" ||
      lesion === "ms"
    )
      return 0.8;
  }
  if (manoeuvre === "handgrip") {
    if (lesion === "mr" || lesion === "ar" || lesion === "ms") return 1.35;
    if (lesion === "as") return 0.72;
  }
  if (manoeuvre === "valsalva") {
    if (lesion === "as" || lesion === "mr") return 0.65;
  }
  return 1;
}
export function murmurGain(lesion: Lesion, listening: Listening): number {
  const { site, manoeuvre } = listening;
  const local =
    site === "overview" || !best[lesion] || site === best[lesion]
      ? 1
      : site === "erb" || best[lesion] === "erb"
        ? 0.65
        : 0.38;
  return local * manoeuvreEffect(lesion, manoeuvre);
}
export function toneGain(id: string, lesion: Lesion, site: Site): number {
  if (site === "overview") return 1;
  if (id === "S3" || id === "S4" || id === "OS" || id === "CLICK")
    return best[lesion] === site ? 1 : 0.42;
  if (id === "S1") return site === "mitral" || site === "tricuspid" ? 1 : 0.65;
  if (id === "P2") return site === "pulmonary" ? 1 : 0.55;
  return site === "aortic" || site === "pulmonary" ? 1 : 0.68;
}
export function preferredSite(lesion: Lesion) {
  return sites.find((site) => site.id === best[lesion]);
}
