import { LeadCaseSelect } from "./Controls";
import type { Rhythm } from "./cycle";
import {
  useMemo,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  BookOpen,
  Expand,
  Info,
  Minimize,
  Minus,
  Plus,
  RotateCcw,
  X,
  Zap,
} from "lucide-react";
import {
  annotation,
  standardLeads,
  withLead,
  stripPose,
  teachingLandmarks,
  type Strip,
  type StripState,
  millivolts,
  pageStart,
  recordHz,
  recordLength,
  recordedState,
  type RecordedLead,
} from "./cycle";
import { leads } from "./ludb";
import "./recording.css";
import { signalPoints } from "./Rhythm";

const waves = ["P", "QRS", "T"];
const messages = {
  P: "The atria depolarise. Compare the direction of this P wave across the limb leads.",
  QRS: "The ventricles depolarise. Compare the same complex in V1 and V6 from two different viewpoints.",
  T: "The ventricles repolarise. Compare the shape and direction of the T wave across the chest leads.",
};
const seconds = (i: number) => (i / recordHz).toFixed(3);
const layout = [0, 3, 6, 9, 1, 4, 7, 10, 2, 5, 8, 11];
const scales = [5000, 2500, 1250, 625];
type PlotProps = {
  lead: RecordedLead;
  index: number;
  span: number;
  seek?: (i: number) => void;
  overview?: boolean;
};
function Plot({ lead, index, span, seek, overview }: PlotProps) {
  const start = pageStart(index, span);
  const width = (span * 25) / recordHz;
  const pos = ((index - start) / span) * 100;
  const mark =
    seek && !overview
      ? lead.waves.find(([from, , to]) => index >= from && index <= to)
      : undefined;
  const points = useMemo(() => {
    const xy = [];
    for (let i = 0; i < span; i++)
      xy.push(
        ((i * 25) / recordHz).toFixed(2) +
          "," +
          (-10 * millivolts(lead, start + i)).toFixed(4),
      );
    return xy.join(" ");
  }, [lead, start, span]);
  const chart = useRef<HTMLDivElement>(null);
  function move(x: number) {
    const box = chart.current!.getBoundingClientRect();
    seek?.(
      start +
        Math.max(
          0,
          Math.min(span - 1, Math.round((span * (x - box.left)) / box.width)),
        ),
    );
  }
  return (
    <div className="paperFrame">
      <div
        ref={chart}
        className={"paper" + (seek ? " canSeek" : "")}
        style={
          {
            "--paper-width": width,
            "--paper-height": 20,
          } as CSSProperties
        }
        onPointerDown={(e) => {
          if (seek && e.button === 0) {
            e.currentTarget.setPointerCapture(e.pointerId);
            move(e.clientX);
          }
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e.clientX);
        }}
      >
        {mark && (
          <div
            className="activeWave"
            style={{
              left: (100 * (Math.max(mark[0], start) - start)) / span + "%",
              right:
                (100 * (start + span - Math.min(start + span, mark[2]))) /
                  span +
                "%",
            }}
          />
        )}
        <svg
          aria-hidden
          viewBox={"0 -10 " + width + " 20"}
          preserveAspectRatio="none"
        >
          <polyline
            fill="none"
            points={points}
            stroke="currentColor"
            strokeWidth={overview ? 1.2 : 1.55}
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
        </svg>
        {seek &&
          !overview &&
          span <= 1250 &&
          lead.waves.map(([from, peak, to], i) => {
            if (peak < start + span * 0.04 || peak > start + span * 0.96)
              return null;
            const name = waves[i % 3];
            return (
              <button
                className={"waveFlag " + name}
                aria-label={"Seek " + name + " at sample " + peak}
                key={i}
                aria-pressed={index >= from && index <= to}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => seek(peak)}
                style={{ left: ((peak - start) / span) * 100 + "%" }}
              >
                {name}
              </button>
            );
          })}
        <i style={{ left: pos + "%" }} />
      </div>
    </div>
  );
}

interface Props {
  index: number;
  selected: number;
  selectLead: (i: number) => void;
  seek: (i: number) => void;
  back: () => void;
  selectCase: (id: Rhythm | "record") => void;
  reset?: () => void;
  signal: boolean;
  toggleSignal: () => void;
  pause: () => void;
  teaching: ReactNode;
  teachButton: ReactNode;
}
export function Recording({
  index,
  selected,
  selectLead,
  seek,
  back,
  selectCase,
  reset,
  signal,
  toggleSignal,
  pause,
  teaching,
  teachButton,
}: Props) {
  const lead = leads[selected];
  const [focus, focusOn] = useState(false),
    [large, enlarge] = useState(false);
  const [scale, zoom] = useState(2);
  const span = focus ? scales[scale] : 1250;
  const start = pageStart(index, span);
  const details = useRef<HTMLDialogElement>(null);
  const active = annotation(lead, index) as keyof typeof messages | undefined;
  const { marked } = recordedState(leads[1], index);
  const lastTile = useRef<HTMLButtonElement | null>(null);
  const all = useRef<HTMLButtonElement>(null);
  const wasFocused = useRef(false);
  useLayoutEffect(() => {
    if (focus) all.current?.focus();
    else if (wasFocused.current) lastTile.current?.focus();
    wasFocused.current = focus;
  }, [focus]);
  function showGrid() {
    focusOn(false);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (large) enlarge(false);
      else if (focus) showGrid();
      else back();
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [large, focus, back]);
  return (
    <>
      <section
        className={"recordPanel" + (large ? " widePaper" : "")}
        aria-label="Recorded 12-lead ECG"
      >
        <div className="recTop">
          <button
            className="return"
            title="Back to simulator"
            aria-label="Back to simulator"
            onClick={back}
          >
            <ArrowLeft size={17} />
          </button>
          <div>
            <h1>Sinus rhythm</h1>
            <button
              aria-label="LUDB 56 · Recorded ECG · Recording information"
              className="source"
              onClick={() => {
                pause();
                details.current?.showModal();
              }}
            >
              <Info size={13} />
              LUDB 56 · Recorded ECG
            </button>
          </div>
          <div className="recCal">
            <b>25 mm/s · 10 mm/mV</b>
            <span>500 Hz · 10 s</span>
          </div>
          <button
            className="return"
            aria-label={large ? "Restore heart" : "Expand ECG"}
            title={large ? "Restore heart" : "Expand ECG"}
            onClick={() => enlarge(!large)}
          >
            {large ? <Minimize size={17} /> : <Expand size={17} />}
          </button>
        </div>
        <LeadCaseSelect value="record" select={selectCase} />
        <div className="recBar">
          {focus ? (
            <button ref={all} onClick={showGrid}>
              <ArrowLeft size={15} />
              All leads
            </button>
          ) : (
            <span>12 simultaneous leads</span>
          )}
          <b>
            {(start / recordHz).toFixed(2)} –{" "}
            {((start + span) / recordHz).toFixed(2)} s
          </b>
          {focus ? (
            <div className="recZoom">
              <button
                title="Zoom out ECG"
                disabled={!scale}
                onClick={() => zoom(scale - 1)}
              >
                <Minus size={16} />
              </button>
              {span === 625 ? "1.25" : span / recordHz} s
              <button
                title="Zoom in ECG"
                disabled={scale === scales.length - 1}
                onClick={() => zoom(scale + 1)}
              >
                <Plus size={16} />
              </button>
            </div>
          ) : (
            <span className="tileHint">Select a lead to focus</span>
          )}
        </div>
        {focus ? (
          <div className="leadStudy">
            <div className="leadChoices">
              {leads.map((l, i) => (
                <button
                  key={l.label}
                  onClick={() => selectLead(i)}
                  aria-pressed={selected === i}
                  aria-label={"Show lead " + l.label}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <div className="bigTrace">
              <strong>{lead.label}</strong>
              <Plot lead={lead} index={index} span={span} seek={seek} />
              <small>{millivolts(lead, index).toFixed(3)} mV</small>
            </div>
          </div>
        ) : (
          <div className="leadMatrix">
            {layout.map((i) => (
              <button
                key={i}
                style={
                  {
                    "--order": (i % 6) * 2 + Math.floor(i / 6),
                  } as CSSProperties
                }
                aria-label={"Focus lead " + leads[i].label}
                className={i === selected ? "picked" : ""}
                onClick={() => {
                  selectLead(i);
                  focusOn(true);
                }}
                ref={i === selected ? lastTile : undefined}
              >
                <strong>{leads[i].label}</strong>
                <Plot lead={leads[i]} index={index} span={span} />
              </button>
            ))}
          </div>
        )}
        <div className="recOverview">
          <div className="readout">
            <b>
              {lead.label} · {millivolts(lead, index).toFixed(3)} mV
            </b>
            <span>
              Sample <output>{index}</output> · {seconds(index)} s
            </span>
          </div>
          <Plot
            overview
            lead={lead}
            index={index}
            span={recordLength}
            seek={seek}
          />
        </div>
      </section>
      <section className="recordNotes" aria-label="Recording explanation">
        <div className="heartTools">
          <span>Illustrative · II</span>
          <button
            onClick={toggleSignal}
            aria-label="Recorded ECG signal"
            aria-pressed={signal}
          >
            <Zap size={15} />
          </button>
          {reset && (
            <button onClick={reset} aria-label="Reset recorded heart">
              <RotateCcw size={15} />
            </button>
          )}
        </div>
        <div className="recLesson">
          <div className="markRow">
            {waves.map((w, i) => (
              <button
                key={w}
                aria-pressed={active === w}
                aria-label={"Nearest " + w + " in lead " + lead.label}
                onClick={() => {
                  const peaks = lead.waves
                    .filter((_, j) => j % 3 === i)
                    .map((w) => w[1]);
                  seek(
                    peaks.reduce((best, x) =>
                      Math.abs(index - x) < Math.abs(index - best) ? x : best,
                    ),
                  );
                }}
              >
                {w}
              </button>
            ))}
            {teachButton}
          </div>
          <div className="moment">
            <span className="momentHeader">
              <BookOpen size={16} />
              <strong>
                {lead.label} ·{" "}
                {active
                  ? active === "QRS"
                    ? "QRS complex"
                    : active + " wave"
                  : marked
                    ? "Between waves"
                    : "Unmarked interval"}
              </strong>
            </span>
            <span className="meaning">
              {active
                ? messages[active]
                : marked
                  ? "Choose P, QRS or T to jump to the nearest annotated peak in this lead."
                  : "No lead II wave is marked here. The model rests. Choose a wave to jump to an annotation."}
            </span>
          </div>
        </div>
        {teaching}
      </section>
      <dialog
        className="recordInfo"
        ref={details}
        aria-label="Recording information"
      >
        <button
          className="icon"
          title="Close recording information"
          onClick={() => details.current?.close()}
        >
          <X />
        </button>
        <h1>Reading the recording</h1>
        <p>
          Each panel shows the same time interval. Select a lead to enlarge it
          and drag the trace to pause. The bottom strip shows all 10 seconds.
          Use the timeline arrow keys to move by one sample (2 ms).
        </p>
        <p>
          One small square represents 40 ms horizontally and 0.1 mV vertically.
          The grid scales with the screen. The labels describe paper
          calibration, not physical screen size.
        </p>
        <p>
          Wave buttons use the selected lead’s own annotations. In focus view,
          the shaded band marks the selected wave’s annotated boundaries. The
          heart follows lead II throughout so switching leads keeps its pose.
          Motion and electrical paths are illustrative. No heart sounds were
          recorded or added. Playback stops at the end.
        </p>
        <p>
          Contains data from{" "}
          <a
            href="https://physionet.org/content/ludb/1.0.1/"
            target="_blank"
            rel="noreferrer"
          >
            LUDB 1.0.1
          </a>
          , record 56, Kalyakulina et al., PhysioNet, under the{" "}
          <a
            href="https://physionet.org/content/ludb/1.0.1/LICENSE.txt"
            target="_blank"
            rel="noreferrer"
          >
            ODC Attribution License
          </a>
          . Signals and wave boundaries repackaged for offline use.
        </p>
        <p className="credits">
          Educational prototype. No clinical validation.{" "}
          <a
            href="https://www.msdmanuals.com/professional/multimedia/image/electrocardiography-ecg-waves"
            target="_blank"
            rel="noreferrer"
          >
            ECG waves
          </a>
        </p>
      </dialog>
    </>
  );
}

export function LeadComparison({
  strip,
  current,
  seek,
  back,
  openRecord,
  selectCase,
  settings,
  chooseLead,
}: {
  strip: Strip;
  current: StripState;
  seek: (t: number) => void;
  back: () => void;
  openRecord: () => void;
  selectCase: (id: Rhythm | "record") => void;
  settings: () => void;
  chooseLead: (lead: string) => void;
}) {
  const [focused, focusLead] = useState<string | null>(null);
  const span = Math.min(strip.ms, 2500);
  const start = Math.max(
    0,
    Math.min(strip.ms - span, Math.floor(current.at / span) * span),
  );
  const end = start + span;
  const labels = useMemo(
    () => (focused ? [focused] : standardLeads),
    [focused],
  );
  const position = ((current.at - start) / (end - start)) * 100;
  const traces = useMemo(
    () =>
      labels.map((label) =>
        signalPoints(withLead(strip, label), start, end, 480),
      ),
    [strip, labels, start, end],
  );
  return (
    <section
      className="simLeadComparison"
      aria-label="Simulated simultaneous leads"
    >
      <div className="simLeadTop">
        <button onClick={back}>
          <ArrowLeft size={15} /> Rhythm strip
        </button>
        <button onClick={settings}>Playback settings</button>
        <button onClick={openRecord}>Recorded 12-lead</button>
      </div>
      <LeadCaseSelect
        value={strip.rhythm}
        select={(id) => {
          focusLead(null);
          selectCase(id);
        }}
      />
      <h2>Simulated 12-lead ECG</h2>
      <p>
        Simulated morphology · {(start / 1000).toFixed(2)}–
        {(end / 1000).toFixed(2)} s. Select a lead name to focus it, or scrub
        any trace.
      </p>
      {focused && (
        <button className="simAllLeads" onClick={() => focusLead(null)}>
          <ArrowLeft size={15} /> All leads
        </button>
      )}
      <div className={"simLeadGrid" + (focused ? " focusedLead" : "")}>
        {labels.map((label, index) => (
          <div className="simLeadTile" key={label}>
            <button
              className="simLeadName"
              aria-label={"Focus " + label}
              aria-pressed={strip.lead === label}
              onClick={() => {
                chooseLead(label);
                focusLead(label);
              }}
            >
              {label}
            </button>
            <div className="simLeadTrace">
              <svg viewBox="0 0 1600 80" preserveAspectRatio="none" aria-hidden>
                <polyline
                  points={traces[index]}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              <i className="cursor" style={{ left: position + "%" }} />
              <input
                aria-label={"Seek simulated lead " + label}
                type="range"
                min={start}
                max={end - 0.01}
                step="any"
                value={current.at}
                onChange={(e) => seek(stripPose(strip, Number(e.target.value)))}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="simLeadTop">
        {teachingLandmarks(strip.base, strip).map((mark) => (
          <button key={mark.label} onClick={() => seek(mark.pose)}>
            {mark.label}
          </button>
        ))}
      </div>
    </section>
  );
}
