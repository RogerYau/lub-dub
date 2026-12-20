import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  BookOpen,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Droplets,
  Expand,
  Heart,
  Layers,
  Maximize,
  Minimize,
  Minus,
  AudioLines,
  Zap,
  Move,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scan,
  SkipBack,
  SkipForward,
  Tags,
  X,
} from "lucide-react";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import {
  adjacent,
  descriptions,
  names,
  phases,
  describe,
  traceAt,
  poseAt,
  type Mark,
  sample,
  type Playback,
  type View,
} from "./cycle";
import { viewer, type CameraApi } from "./viewer";

import { CycleClock } from "./clock";
import { Traces } from "./Traces";
import "./monitor.css";
const views: View[] = ["Exterior", "Cutaway", "Valve"];
const speeds = [0.25, 0.5, 1, 1.5, 2];
function Logo() {
  return (
    <div className="logo">
      <svg width="43" height="36" viewBox="0 0 44 36" fill="none" aria-hidden>
        <path
          d="M2 19h9l5-14 8 26 6-20 4 8h8"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      Lub Dub
    </div>
  );
}
function IconButton({
  title,
  children,
  action,
  cls = "",
}: {
  title: string;
  children: React.ReactNode;
  action: () => void;
  cls?: string;
}) {
  return (
    <button
      className={"icon " + cls}
      title={title}
      aria-label={title}
      onClick={action}
    >
      {children}
    </button>
  );
}
function App() {
  const [p] = useState<Playback>(() => ({
    t: 0.204,
    playing: !matchMedia("(prefers-reduced-motion: reduce)").matches,
    bpm: 72,
    rate: 0.5,
    flow: false,
    conduction: false,
    labels: true,
    restricted: false,
    view: "Exterior",
  }));
  const [clock] = useState(() => new CycleClock(p));
  const [soundMode, setMode] = useState(true);
  function mode(sound: boolean) {
    setMode(sound);
    set({
      conduction: !sound,
      ...(!sound && p.view === "Valve" ? { view: "Cutaway" as const } : {}),
    });
    select(undefined);
  }
  const [selected, select] = useState<Mark>();
  const library = useRef<HTMLDialogElement>(null);
  const detail = useRef<HTMLDialogElement>(null);
  function seek(t: number, mark?: Mark) {
    set({ playing: false, t });
    select(mark);
  }
  function explain() {
    set({ playing: false });
    detail.current?.showModal();
  }
  const [, render] = useState(0);
  const refresh = () => render((n) => n + 1);
  function set(next: Partial<Playback>) {
    if (next.t !== undefined || next.playing === true || next.bpm !== undefined)
      select(undefined);
    clock.change(next);
    refresh();
  }
  const main = useRef<HTMLDivElement>(null),
    small = useRef<HTMLDivElement>(null),
    api = useRef<CameraApi | null>(null);
  const guide = useRef<HTMLDialogElement>(null);
  const [status, load] = useState("Preparing anatomy…");
  const [full, changeFull] = useState(false);
  const [bigger, large] = useState(false);
  const [preHelp] = useState({ playing: false });
  function help() {
    preHelp.playing = p.playing;
    set({ playing: false });
    guide.current?.showModal();
  }
  function next(d: number) {
    set({ playing: false, t: adjacent(p.t, p.bpm, d) });
  }
  function toggle() {
    if (!p.playing && !clock.muted && clock.ctx?.state === "suspended")
      void clock.ctx.resume();
    set({ playing: !p.playing });
  }
  useEffect(() => {
    let stopped = false;
    const start = viewer(
      main.current!,
      small.current!,
      p,
      refresh,
      () => clock.tick(),
      () => clock.beat,
    )
      .then((a) => {
        if (stopped) {
          a.dispose();
          return;
        }
        api.current = a;
        load("");
      })
      .catch((err) => {
        console.error(err);
        load("Could not start 3D. Check WebGL and reload.");
        set({ playing: false });
      });
    function key(e: KeyboardEvent) {
      if (
        guide.current?.open ||
        library.current?.open ||
        detail.current?.open ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey
      )
        return;
      if (e.key === "Escape") large(false);
      if ((e.target as HTMLElement).closest("input,select,button,dialog,a"))
        return;
      if (e.code === "Space") {
        e.preventDefault();
        toggle();
      }
      if (e.key === "ArrowRight") next(1);
      if (e.key === "ArrowLeft") next(-1);
      if (e.key.toLowerCase() === "r") api.current?.reset();
    }
    const hidden = () => {
      if (document.hidden && p.playing) set({ playing: false });
    };
    document.addEventListener("visibilitychange", hidden);
    const fullscreen = () => changeFull(!!document.fullscreenElement);
    document.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => {
      stopped = true;
      clock.dispose();
      document.removeEventListener("visibilitychange", hidden);
      api.current?.dispose();
      document.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", fullscreen);
      void start;
    };
  }, []);
  const state = sample(p.t, p.bpm),
    marks = phases(p.bpm);
  const event =
    clock.beat.events.find((e) => e.id === selected) ??
    describe(p.t, clock.beat, soundMode);
  const at = traceAt(p.t) * clock.beat.ms;
  const electrical = clock.beat.events
    .slice(0, 3)
    .find((e) => at >= e.start && at <= e.end);
  const audible = clock.beat.events
    .slice(3)
    .find((e) => at >= e.start && at <= e.end);
  const valve = p.view === "Valve";
  function view(v: View) {
    set({ view: v });
  }
  function peak() {
    set({ t: (marks[1] + marks[2]) / 2, playing: false });
  }
  function condition(restricted: boolean) {
    set({ restricted });
  }
  return (
    <div className={"app" + (bigger ? " immersive" : "")}>
      <header>
        <Logo />
        <span className="divider" />
        <button
          className="page library"
          aria-label="Case library"
          onClick={() => {
            set({ playing: false });
            library.current?.showModal();
          }}
        >
          <BookOpen size={17} />
          <span>Cases</span>
          <ChevronDown size={14} />
        </button>
        <div className="seg modes">
          <button onClick={() => mode(true)} aria-pressed={soundMode}>
            <AudioLines size={16} />
            Heart sounds
          </button>
          <button onClick={() => mode(false)} aria-pressed={!soundMode}>
            <Activity size={16} />
            ECG
          </button>
        </div>
        <button className="guide" aria-label="Guide" onClick={help}>
          <CircleHelp size={17} /> <span>Guide</span>
        </button>
        {document.fullscreenEnabled && (
          <IconButton
            title={full ? "Exit fullscreen" : "Fullscreen"}
            action={() => {
              if (full) void document.exitFullscreen();
              else void document.documentElement.requestFullscreen();
            }}
          >
            {full ? <Minimize /> : <Maximize />}
          </IconButton>
        )}
      </header>
      <main>
        <section className="stage" aria-label="Interactive anatomical model">
          <div
            ref={main}
            id="model"
            role="img"
            aria-label={
              p.view + " 3D model. Use the view buttons to change the angle."
            }
          />
          {status && <div className="load">{status}</div>}
          <div className="seg views">
            {views.map((v, i) => {
              const I = [Box, Layers, Scan][i];
              return (
                <button
                  key={v}
                  aria-pressed={v === p.view}
                  onClick={() => view(v)}
                >
                  <I size={16} />
                  {v === "Valve" ? "Aortic valve" : v}
                </button>
              );
            })}
          </div>
          <div className="tools">
            <IconButton title="Zoom in" action={() => api.current?.zoom(1.18)}>
              <Plus />
            </IconButton>
            <IconButton
              title="Zoom out"
              action={() => api.current?.zoom(1 / 1.18)}
            >
              <Minus />
            </IconButton>
            <IconButton title="Reset view" action={() => api.current?.reset()}>
              <RotateCcw />
            </IconButton>
            <IconButton
              title={bigger ? "Restore panels" : "Expand model"}
              action={() => large(!bigger)}
            >
              {bigger ? <Minimize /> : <Expand />}
            </IconButton>
          </div>
          <div className="viewbar">
            <div className="turns">
              <IconButton
                title="Rotate left"
                action={() => api.current?.turn(-1)}
              >
                <ChevronLeft />
              </IconButton>
              <Move size={15} />
              <span>Drag to rotate</span>
              <IconButton
                title="Rotate right"
                action={() => api.current?.turn(1)}
              >
                <ChevronRight />
              </IconButton>
            </div>
            <div className="switches">
              {!soundMode && (
                <button
                  className="switch"
                  aria-label="Conduction"
                  role="switch"
                  aria-checked={p.conduction}
                  onClick={() => set({ conduction: !p.conduction })}
                >
                  <Zap />
                  <span>Signal</span>
                  <i />
                </button>
              )}
              {(["flow", "labels"] as const).map((k) => (
                <button
                  className="switch"
                  key={k}
                  aria-label={k === "flow" ? "Blood flow" : "Labels"}
                  role="switch"
                  aria-checked={p[k]}
                  onClick={() => set({ [k]: !p[k] })}
                >
                  {k === "flow" ? <Droplets /> : <Tags />}
                  <span>{k === "flow" ? "Blood flow" : "Labels"}</span>
                  <i />
                </button>
              ))}
            </div>
          </div>
        </section>
        <aside>
          <div className="intro">
            <div className="eyebrow">
              <span /> {p.restricted ? "Aortic stenosis" : "Normal cycle"} ·
              Simulated
            </div>
            <h1>{soundMode ? "Aortic valve" : "Electrical activity"}</h1>
          </div>
          <button
            className="inset"
            onClick={() => view(valve ? "Cutaway" : "Valve")}
            title={valve ? "Open cutaway" : "Enlarge aortic valve"}
            aria-label={valve ? "Open cutaway" : "Enlarge aortic valve"}
          >
            <div ref={small} id="detail" />
            <span>
              <Expand size={15} />
            </span>
          </button>
          <div className="switchCase">
            {!soundMode ? (
              <>
                <div className="seg cases ecgmarks">
                  {clock.beat.events.slice(0, 3).map((e) => (
                    <button
                      key={e.id}
                      aria-pressed={electrical === e}
                      onClick={() => seek(poseAt(e.peak / clock.beat.ms), e.id)}
                    >
                      {e.id}
                    </button>
                  ))}
                </div>
                <button
                  className="peak"
                  aria-label="Explain selected wave"
                  onClick={explain}
                >
                  <BookOpen size={15} />
                  Explain this moment
                </button>
              </>
            ) : (
              <>
                <div className="seg cases">
                  {[false, true].map((r) => (
                    <button
                      key={String(r)}
                      aria-pressed={p.restricted === r}
                      onClick={() => condition(r)}
                    >
                      {r ? "Restricted" : "Normal"}
                    </button>
                  ))}
                </div>
                <button className="peak" onClick={peak}>
                  <Scan size={16} /> Pause at peak opening
                </button>
              </>
            )}
          </div>
          <div className="notes">
            {!p.playing && !(soundMode && state.i === 1 && !event) ? (
              <>
                <h2>
                  {event?.id === "P" || event?.id === "T"
                    ? event.id + " wave"
                    : event?.id === "QRS"
                      ? "QRS complex"
                      : (event?.id ?? names[state.i])}
                </h2>
                <p>{event?.text ?? descriptions[state.i]}</p>
              </>
            ) : !soundMode ? (
              <>
                <h2>Follow the impulse</h2>
                <p>
                  Choose a wave to pause. Gold highlights activation, violet
                  shows ventricular recovery. The paths are schematic.
                </p>
              </>
            ) : (
              <>
                <h2>{p.restricted ? "Aortic stenosis" : "Normal opening"}</h2>
                <p>
                  {p.restricted
                    ? "The leaflets open less during ejection, narrowing the path from the left ventricle into the aorta."
                    : "Three leaflets open as the left ventricle ejects blood into the aorta. They close to prevent blood flowing back."}
                </p>
              </>
            )}
          </div>
        </aside>
      </main>
      <Traces
        clock={clock}
        seek={seek}
        mode={mode}
        soundMode={soundMode}
        redraw={refresh}
        explain={explain}
      />
      <footer aria-label="Cycle playback">
        <div className="transport">
          <IconButton title="Previous phase" action={() => next(-1)}>
            <SkipBack />
          </IconButton>
          <IconButton
            title={p.playing ? "Pause" : "Play"}
            cls="play"
            action={toggle}
          >
            {p.playing ? <Pause /> : <Play />}
          </IconButton>
          <IconButton title="Next phase" action={() => next(1)}>
            <SkipForward />
          </IconButton>
        </div>
        <div className="timeline">
          <div className="tracktop">
            <span title={descriptions[state.i]}>
              <Activity size={16} />
              {names[state.i]}
            </span>
            <small>
              {Math.round(at)} / {Math.round(60000 / p.bpm)} ms
            </small>
          </div>
          <div className="rail">
            <b style={{ flex: 35 }} />
            <b className="on" style={{ flex: marks[2] * 100 }} />
            <b style={{ flex: 65 - marks[2] * 100 }} />
            <i style={{ left: 100 * traceAt(p.t) + "%" }} />
            <input
              type="range"
              aria-label="Scrub cardiac cycle"
              min={0}
              max={1000}
              value={Math.round(traceAt(p.t) * 1000)}
              aria-valuetext={names[state.i]}
              onPointerDown={() => set({ playing: false })}
              onChange={(e) =>
                set({
                  playing: false,
                  t: poseAt(Math.min(0.999999, +e.target.value / 1000)),
                })
              }
            />
          </div>
          <div className="periods">
            <button onClick={() => seek(0.934)}>Atrial contraction</button>
            <button onClick={peak}>Ejection</button>
            <button onClick={() => seek(0.6)}>Filling</button>
          </div>
        </div>
        <div className="options">
          <label className="speed">
            <span>Playback</span>
            <div>
              <select
                aria-label="Playback speed"
                value={p.rate}
                onChange={(e) => set({ rate: +e.target.value })}
              >
                {speeds.map((s) => (
                  <option key={s} value={s}>
                    {s}×
                  </option>
                ))}
              </select>
              <ChevronDown size={15} />
            </div>
          </label>
          <label className="rate">
            <span>Heart rate</span>
            <div>
              <Heart size={17} />
              <strong>
                {p.bpm} <small>bpm</small>
              </strong>
              <input
                aria-label="Heart rate"
                type="range"
                min={50}
                max={120}
                value={p.bpm}
                onChange={(e) => set({ bpm: +e.target.value })}
              />
            </div>
          </label>
        </div>
      </footer>
      <dialog ref={library} className="libraryDialog">
        <IconButton title="Close cases" action={() => library.current?.close()}>
          <X />
        </IconButton>
        <div className="eyebrow">Simulated examples</div>
        <h1>Case library</h1>
        <p>
          Compare the same moment at a matched heart rate. Both examples use the
          same illustrative sinus ECG.
        </p>
        {[false, true].map((r) => (
          <button
            key={String(r)}
            className="caseRow"
            aria-pressed={p.restricted === r}
            onClick={() => {
              condition(r);
              library.current?.close();
            }}
          >
            <span>
              <b>{r ? "Aortic stenosis" : "Normal cycle"}</b>
              <small>
                {r
                  ? "Restricted opening and an ejection murmur"
                  : "Normal valve motion with S1 and S2"}
              </small>
            </span>
            <ChevronRight size={19} />
          </button>
        ))}
        <p className="credits">
          For education only. Synthetic audio and diagrammatic traces. No
          patient data or clinical validation.
        </p>
      </dialog>
      <dialog ref={detail} className="explanation">
        <IconButton
          title="Close explanation"
          action={() => detail.current?.close()}
        >
          <X />
        </IconButton>
        <div className="eyebrow">
          At {Math.round(at)} ms · {p.bpm} bpm
        </div>
        <h1>{names[state.i]}</h1>
        <p>{descriptions[state.i]}</p>
        <h2>ECG {electrical && "· " + electrical.id}</h2>
        <p>
          {electrical?.text ??
            (at < clock.beat.events[0].start || at > clock.beat.events[2].end
              ? "The ventricles have repolarised. The trace returns to baseline."
              : at < clock.beat.events[1].start
                ? "The atrial impulse is travelling through the AV conduction system."
                : "The ventricles are depolarised. The ST segment precedes the T wave.")}
        </p>
        <h2>Heart sounds {audible && "· " + audible.id}</h2>
        <p>
          {audible?.text ??
            (p.restricted && state.i === 1
              ? "The simulated murmur rises and falls during ejection."
              : "Between the two simulated valve sounds, this part of the cycle is quiet.")}
        </p>
        <h2>Aortic valve</h2>
        <p>
          {state.open > 0.001
            ? p.restricted
              ? "Restricted opening limits the path into the aorta."
              : "Open. Blood flows from the left ventricle into the aorta."
            : "Closed. No forward flow through the aortic valve."}
        </p>
        <p className="credits">
          Illustrative ECG and synthetic sounds. Timing is approximate. For
          teaching only.
        </p>
      </dialog>
      <dialog ref={guide} onClose={() => set({ playing: preHelp.playing })}>
        <IconButton title="Close guide" action={() => guide.current?.close()}>
          <X />
        </IconButton>
        <div className="eyebrow">
          <BookOpen size={16} /> Explorer guide
        </div>
        <h1>Follow one heartbeat</h1>
        <p>
          Select <b>Listen</b> for synthesised audio. The gold trace shows the
          played waveform. The mint ECG illustrates a single lead. Both are
          simulated. Slow playback extends the sounds while preserving their
          pitch.
        </p>
        <p>
          Choose ECG to show an illustrative conduction overlay. Gold chamber
          highlights indicate depolarisation and violet indicates ventricular
          recovery. The lines are schematic.
        </p>
        <p>
          Tap P, QRS, T, S1 or S2, or drag across either trace to pause. Use{" "}
          <b>Explain</b> to inspect that moment. Change the loop to replay S1
          through S2. Backgrounding the app pauses playback.
        </p>
        <p>
          Choose <b>Cutaway</b> and switch on blood flow. Pause at peak opening,
          then switch between Normal and Restricted to compare the same instant.
          Tap the valve image to enlarge it.
        </p>
        <p>
          <b>Move</b> · Drag to rotate, scroll or pinch to zoom, and right-drag
          or use two fingers to pan. Reset with R.
        </p>
        <p>
          <b>Time</b> · Drag the timeline or use the previous and next buttons
          to inspect each phase. With the page focused, Space toggles playback
          and the arrow keys step between phases. Playback speed changes how
          slowly you watch. Heart rate changes the simulated cycle.
        </p>
        <h2>Cycle phases</h2>
        {descriptions.map((d, i) => (
          <p className="compact" key={d}>
            <b>{names[i]}</b> · {d}
          </p>
        ))}
        <p className="credits">
          Educational prototype with illustrative timing, motion and flow. The
          enlarged valve is a separate simplified model. The cutaway has
          incomplete mitral and tricuspid leaflets. Gold markers trace the
          oxygenated path and blue markers the deoxygenated path. No clinical
          validation.{" "}
          <a
            href="https://www.ncbi.nlm.nih.gov/books/NBK459327/"
            target="_blank"
            rel="noreferrer"
          >
            Cardiac cycle
          </a>{" "}
          ·{" "}
          <a
            href="https://www.heart.org/en/health-topics/heart-valve-problems-and-disease/heart-valve-problems-and-causes/problem-aortic-valve-stenosis"
            target="_blank"
            rel="noreferrer"
          >
            Aortic stenosis
          </a>
        </p>
        <p className="credits">
          Adapted from{" "}
          <a
            href="https://github.com/Z-Anatomy/Models-of-human-anatomy"
            target="_blank"
            rel="noreferrer"
          >
            Z-Anatomy
          </a>{" "}
          by Gauthier Kervyn and contributors, based on BodyParts3D by Kousaku
          Okubo and the Database Center for Life Science (CC BY-SA 2.1 Japan in
          the original atlas). Extracted, recoloured and animated for Lub Dub.
          Model under{" "}
          <a
            href="https://creativecommons.org/licenses/by-sa/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY-SA 4.0
          </a>
          .
        </p>
      </dialog>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
