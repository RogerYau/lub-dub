import { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ExternalLink,
} from "lucide-react";
import { normalBeat, standardLeads, type Playback, type Rhythm } from "./cycle";
import {
  territories,
  territoryFor,
  leadRelation,
  type TerritoryId,
} from "./mi";
import { viewer, type CameraApi } from "./viewer";
import "./mi.css";

interface Props {
  openRhythm: (rhythm: Rhythm, lead: string) => void;
}

function LeadTrace({ relation }: { relation: string }) {
  const level =
    relation === "elevation" ? 14 : relation === "reciprocal" ? 35 : 26;
  const line = `M 1 26 H 12 Q 17 18 22 26 H 31 L 35 30 L 40 5 L 45 42 L 49 26 L 52 ${level} H 66 Q 75 ${level - 8} 83 26 H 98`;
  return (
    <svg viewBox="0 0 100 46" aria-hidden="true">
      <path d="M0 26 H100" stroke="#435567" strokeDasharray="2 3" />
      <path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MIAtlas({ openRhythm }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const api = useRef<CameraApi | null>(null);
  const [id, select] = useState<TerritoryId>("anterior");
  const [cutaway, setCutaway] = useState(false);
  const [lead, setLead] = useState("V3");
  const [status, setStatus] = useState("Loading anatomy…");
  const territory = territoryFor(id);
  const [p] = useState<Playback>(() => ({
    t: 0.82,
    playing: false,
    recording: false,
    bpm: 72,
    rate: 0.5,
    flow: false,
    conduction: false,
    labels: false,
    lesion: "normal",
    rhythm: null,
    mitral: false,
    view: "Exterior",
    territory: "anterior",
  }));
  const [beat] = useState(() => normalBeat(72));
  useEffect(() => {
    let disposed = false;
    viewer(
      host.current!,
      detail.current!,
      p,
      () => beat,
      () => undefined,
    )
      .then((camera) => {
        if (disposed) camera.dispose();
        else {
          api.current = camera;
          setStatus("");
        }
      })
      .catch(() => {
        if (!disposed)
          setStatus(
            "3D anatomy unavailable. Explore the lead groups and regional descriptions below.",
          );
      });
    return () => {
      disposed = true;
      api.current?.dispose();
      api.current = null;
    };
  }, [p, beat]);
  function choose(next: TerritoryId) {
    const region = territoryFor(next);
    select(next);
    setLead(region.elevation[0]);
    setCutaway(region.cutaway);
    p.territory = next;
    p.view = region.cutaway ? "Cutaway" : "Exterior";
  }
  function view(isCutaway: boolean) {
    setCutaway(isCutaway);
    p.view = isCutaway ? "Cutaway" : "Exterior";
  }
  const relation = leadRelation(territory, lead);
  const extra = territory.elevation.filter(
    (item) => !(standardLeads as readonly string[]).includes(item),
  );
  const leadButton = (item: string) => {
    const role = leadRelation(territory, item);
    return (
      <button
        key={item}
        className={`miLead ${role}`}
        aria-pressed={item === lead}
        aria-label={`${item}, ${role === "elevation" ? "typical ST elevation" : role === "reciprocal" ? "possible reciprocal ST depression" : "other lead"}`}
        onClick={() => setLead(item)}
      >
        <span>{item}</span>
        <LeadTrace relation={role} />
      </button>
    );
  };
  return (
    <main className="miAtlas" aria-labelledby="mi-title">
      <div className="miHeader">
        <div>
          <div className="miEyebrow">ECG · Coronary anatomy</div>
          <h1 id="mi-title">MI territories</h1>
        </div>
      </div>
      <div className="miRegions" role="group" aria-label="Infarct territory">
        {territories.map((region) => (
          <button
            key={region.id}
            aria-pressed={id === region.id}
            onClick={() => choose(region.id)}
          >
            {region.name}
          </button>
        ))}
      </div>
      <label className="miRegionSelect">
        <span>Infarct territory</span>
        <select
          aria-label="Select infarct territory"
          value={id}
          onChange={(e) => choose(e.target.value as TerritoryId)}
        >
          {territories.map((region) => (
            <option key={region.id} value={region.id}>
              {region.name}
            </option>
          ))}
        </select>
      </label>
      <div className="miLayout">
        <section className="miAnatomy" aria-label={territory.location}>
          <div className="miView" role="group" aria-label="Anatomy view">
            <button aria-pressed={!cutaway} onClick={() => view(false)}>
              Exterior
            </button>
            <button aria-pressed={cutaway} onClick={() => view(true)}>
              Cutaway
            </button>
          </div>
          <div className="miViewport">
            <div
              ref={host}
              className="miModel"
              role="img"
              aria-label={`Approximate highlighted area: ${territory.location}`}
            />
            <div ref={detail} hidden />
            {status && <div className="miStatus">{status}</div>}
          </div>
          <div className="miModelControls">
            <div className="miCamera">
              <button
                aria-label="Rotate MI model left"
                onClick={() => api.current?.turn(-1)}
              >
                <ChevronLeft size={19} />
              </button>
              <button
                aria-label="Reset MI model viewpoint"
                onClick={() => api.current?.reset()}
              >
                <RotateCcw size={17} />
              </button>
              <button
                aria-label="Rotate MI model right"
                onClick={() => api.current?.turn(1)}
              >
                <ChevronRight size={19} />
              </button>
            </div>
            <div className="miLegend">
              <span className="miRegionSwatch" /> Approximate myocardial
              territory
              <span className="miArterySwatch" /> Candidate coronary arteries
            </div>
          </div>
        </section>
        <section className="miSummary">
          <h2>{territory.location}</h2>
          <p className="miArtery">
            <b>Likely artery</b> {territory.artery}
          </p>
          <p>{territory.explanation}</p>
          {cutaway && (
            <p className="miCoronaryHint">
              Choose Exterior to follow the highlighted coronary vessel along
              the surface.
            </p>
          )}
        </section>
        <section className="miLesson">
          <div className="miLeadHeader">
            <h3>Lead localisation</h3>
            <span>ST segment schematics</span>
          </div>
          <div className="miLeadGrid">{standardLeads.map(leadButton)}</div>
          {!!extra.length && (
            <>
              <h3 className="miExtra">Additional leads</h3>
              <div className="miLeadGrid">{extra.map(leadButton)}</div>
            </>
          )}
          <div className="miLeadKey">
            <span className="elevation">▲ Typical elevation</span>
            <span className="reciprocal">▼ Possible reciprocal depression</span>
          </div>
          <p className="miLeadRead" aria-live="polite">
            <b>{lead}</b> ·{" "}
            {relation === "elevation"
              ? "Faces the illustrated region. ST elevation can reflect acute injury."
              : relation === "reciprocal"
                ? "Views an electrically opposing direction. ST depression may mirror regional elevation."
                : "Less directly associated with this pattern. Individual ECGs can vary."}
          </p>
          {territory.rhythm && (
            <button
              className="miOpen"
              onClick={() => {
                const rhythm = territory.rhythm;
                if (rhythm) {
                  openRhythm(
                    rhythm,
                    id === "right" ? "II" : territory.elevation[0],
                  );
                }
              }}
            >
              Explore{" "}
              {territory.rhythm === "anterior" ? "anterior" : "inferior"} STEMI
              ECG <ChevronRight size={17} />
            </button>
          )}
          <a
            className="miSource"
            href={territory.source}
            target="_blank"
            rel="noreferrer"
          >
            ECG reference <ExternalLink size={13} />
          </a>
        </section>
      </div>
      <p className="miDisclaimer">
        Educational approximation. Lead groups overlap and coronary supply
        varies with anatomy and dominance. The highlighted area illustrates
        localisation, and the traces illustrate ST direction. Infarct size,
        severity and diagnostic thresholds are outside this model.
      </p>
    </main>
  );
}
