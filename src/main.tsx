import notices from "../THIRD_PARTY_NOTICES.txt?raw";
import codeLicence from "../LICENSE?raw";
import { version } from "../package.json";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  GraduationCap,
  Undo2,
  BookOpen,
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Info,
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
  Volume2,
  VolumeX,
} from "lucide-react";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import {
  ecgLeads,
  recordIndex,
  recordPose,
  recordLength,
  recordHz,
  nextAnnotation,
  speeds,
  sinusBeats,
  stripPose,
  studyWave,
  teachingLandmarks,
  stripState,
  stepStrip,
  type Rhythm,
  adjacent,
  loopRange,
  supportsSystoleLoop,
  studyPose,
  descriptions,
  names,
  phases,
  describe,
  electricalState,
  mechanics,
  type Lesion,
  traceAt,
  poseAt,
  sample,
  type Playback,
  type View,
} from "./cycle";
import { Diagram } from "./Diagram";
import { viewer, type CameraApi } from "./viewer";
import { MIAtlas } from "./MIAtlas";

import { CycleClock } from "./clock";
import { Traces } from "./Traces";
import "./monitor.css";
import { Moment, ListeningNotes, soundAt } from "./Lesson";
import "./lesson.css";
import { StripPanel, StripDetails, rhythmReading } from "./Rhythm";
import "./rhythm.css";
import { LeadComparison, Recording } from "./Recording";
import { leads } from "./ludb";
import { Practice } from "./Practice";
import { Auscultation } from "./Auscultation";
import { PhysiologyPanel } from "./Physiology";
import type { Question } from "./questions";
import {
  CaseHead,
  CaseLibrary,
  Settings,
  isSound,
  type Selection,
} from "./Controls";
import {
  TeachingPanel,
  TeachingDialog,
  TeachingButton,
  type TeachingTopic,
} from "./TeachingPanel";
import "./responsive.css";
const views: View[] = ["Exterior", "Cutaway", "Valve"];

function Logo() {
  return (
    <a
      className="logo"
      href="#sounds"
      aria-label="Lub Dub — Heart sounds"
      onClick={() =>
        document.querySelector(".workspaceBody")?.scrollTo({ top: 0 })
      }
    >
      <svg width="43" height="36" viewBox="0 0 44 36" fill="none" aria-hidden>
        <path
          d="M2 19h9l5-14 8 26 6-20 4 8h8"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="brandText">
        <span>Lub Dub</span>
      </div>
    </a>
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
    recording: false,
    playing: !matchMedia("(prefers-reduced-motion: reduce)").matches,
    bpm: 72,
    rate: 0.5,
    flow: false,
    conduction: false,
    labels: true,
    lesion: "normal",
    rhythm: null,
    mitral: false,
    view: "Cutaway",
  }));
  const [clock] = useState(() => new CycleClock(p));
  const soundMode = !p.rhythm;
  const [selected, selectLead] = useState(1);
  const selectedRef = useRef(1);
  const previous = useRef({ state: { ...p }, loop: clock.loop });
  const parked = useRef(recordPose(leads[1].waves[7][1]));
  const [multiLead, setMultiLead] = useState(false);
  const [miOpen, showMI] = useState(false);
  const [aboutOpen, showAbout] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const canCompareLeads = !!p.rhythm && ecgLeads(p.rhythm).length > 1;
  const comparingLeads = multiLead && canCompareLeads && !p.recording;
  function openLeadView() {
    showAbout(false);
    showMI(false);
    if (p.recording) return;
    if (!p.rhythm) mode(false);
    setMultiLead(true);
  }
  function selectLeadCase(id: Rhythm | "record") {
    if (id === "record") {
      openRecord();
      return;
    }
    if (p.recording) leaveRecord();
    if (p.rhythm !== id) choose(id);
    setMultiLead(true);
    refresh();
  }
  function openRecord() {
    setMultiLead(false);
    if (p.recording) return;
    set({ playing: false });
    previous.current = { state: { ...p }, loop: clock.loop };
    clock.repeat("once");
    large(false);
    set({
      recording: true,
      t: parked.current,
      view: "Cutaway",
      flow: false,
      conduction: true,
      labels: false,
    });
  }
  function leaveRecord() {
    parked.current = p.t;
    set({ ...previous.current.state, rate: p.rate, playing: false });
    clock.repeat(previous.current.loop);
    refresh();
  }
  function switchMode(sound: boolean) {
    showAbout(false);
    showMI(false);
    setMultiLead(false);
    if (p.recording) {
      leaveRecord();
      if (sound === !p.rhythm) return;
    }
    mode(sound);
  }
  const saved = useRef({
    rhythm: "sinus" as Rhythm,
    stripT: poseAt(0),
    soundT: p.t,
  });
  function mode(sound: boolean, marker?: number) {
    const memory = saved.current;
    if (sound === !p.rhythm) {
      if (marker !== undefined) seek(marker);
      return;
    }
    if (sound) {
      memory.rhythm = p.rhythm!;
      memory.stripT = p.t;
      const at = traceAt(p.t) * clock.strip!.ms;
      set({
        rhythm: null,
        conduction: false,
        t:
          p.rhythm === "sinus"
            ? poseAt((at / clock.beat.ms) % 1)
            : memory.soundT,
      });
    } else {
      memory.soundT = p.t;
      const rhythm = marker !== undefined ? "sinus" : memory.rhythm;
      set({
        rhythm,
        conduction: true,
        view: p.view === "Valve" ? "Cutaway" : p.view,
        ...(marker === undefined ? {} : { playing: false }),
        t:
          rhythm === "sinus"
            ? poseAt(
                ((marker === undefined && memory.rhythm === "sinus"
                  ? Math.floor(traceAt(memory.stripT) * sinusBeats)
                  : 0) +
                  traceAt(marker ?? p.t)) /
                  sinusBeats,
              )
            : memory.stripT,
      });
    }
  }
  function choose(rhythm: Rhythm) {
    if (!p.rhythm) saved.current.soundT = p.t;
    set({
      rhythm,
      conduction: true,
      view: p.view === "Valve" ? "Cutaway" : p.view,
      t: poseAt(0),
    });
    const strip = clock.strip!;
    if (!p.playing)
      seek(
        strip.fixed || rhythm === "mobitz2" || rhythm === "first"
          ? studyWave(strip)
          : stripPose(
              strip,
              (strip.slots[rhythm === "mobitz" ? 3 : 0].p ?? strip.slots[0].q)!
                .peak,
            ),
      );
  }
  function openAbout() {
    set({ playing: false });
    large(false);
    showMI(false);
    showAbout(true);
  }
  const route = aboutOpen
    ? "about"
    : miOpen
      ? "mi"
      : p.recording || comparingLeads
        ? "12-lead"
        : soundMode
          ? "sounds"
          : "ecg";
  const previousRoute = useRef(route);
  useEffect(() => {
    function navigate() {
      const hash = window.location.hash.slice(1);
      if (hash === "about") openAbout();
      else if (hash === "mi") {
        showAbout(false);
        set({ playing: false });
        large(false);
        showMI(true);
      } else if (hash === "12-lead") openLeadView();
      else if (hash === "ecg") switchMode(false);
      else if (hash === "sounds" || !hash) switchMode(true);
    }
    if (window.location.hash) navigate();
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  useEffect(() => {
    if (route === previousRoute.current) return;
    previousRoute.current = route;
    document.querySelector(".workspaceBody")?.scrollTo({ top: 0 });
    setCameraOpen(false);
    if (route === "sounds" && !window.location.hash) return;
    if (window.location.hash !== "#" + route) {
      try {
        window.history.pushState(null, "", "#" + route);
      } catch {
        window.location.hash = route;
      }
    }
  }, [route]);
  const [panel, showPanel] = useState<"library" | "settings" | null>(null);
  const resume = useRef(false);
  function openLibrary() {
    showAbout(false);
    showMI(false);
    resume.current = p.playing;
    set({ playing: false });
    showPanel("library");
  }
  function dismiss() {
    if (panel === "library" && resume.current && !document.hidden)
      set({ playing: true });
    showPanel(null);
  }
  function selectExample(id: Selection) {
    setMultiLead(multiLead && !isSound(id));
    const wasPlaying = panel === "library" ? resume.current : p.playing;
    const same = id === (p.recording ? "record" : (p.rhythm ?? p.lesion));
    if (!same) {
      if (id === "record") openRecord();
      else {
        const keepPlaying = wasPlaying && !p.recording;
        if (p.recording) leaveRecord();
        if (isSound(id)) condition(id);
        else choose(id);
        if (keepPlaying !== p.playing) set({ playing: keepPlaying });
      }
    } else if (panel === "library" && wasPlaying) set({ playing: true });
    showPanel(null);
  }
  const detail = useRef<HTMLDialogElement>(null);
  const teachingDialog = useRef<HTMLDialogElement>(null);
  const [reader, setReader] = useState<{
    topic: TeachingTopic;
    version: number;
  }>({ topic: "Overview", version: 0 });
  function openTeaching(topic: TeachingTopic = "Overview") {
    setReader((previous) => ({ topic, version: previous.version + 1 }));
    set({ playing: false });
    teachingDialog.current?.showModal();
  }
  function compareTeaching(id: Selection) {
    // Preserve the inspected moment when comparing valve cases.
    set({ playing: false });
    selectExample(id);
  }
  function seek(t: number) {
    set({ playing: false, t });
  }
  function explain() {
    set({ playing: false });
    detail.current?.showModal();
  }
  const [, render] = useState(0);
  const refresh = () => render((n) => n + 1);
  function set(next: Partial<Playback>) {
    clock.change(next);
    refresh();
  }
  const main = useRef<HTMLDivElement>(null),
    small = useRef<HTMLDivElement>(null),
    api = useRef<CameraApi | null>(null);
  const quiz = useRef<HTMLDialogElement>(null);
  const [returning, resumeQuiz] = useState(false);
  function practice() {
    set({ playing: false });
    quiz.current?.showModal();
  }
  function inspect(q: Question) {
    showAbout(false);
    showMI(false);
    setMultiLead(false);
    if (p.recording) leaveRecord();
    large(false);
    set({ playing: false, view: "Cutaway" });
    clock.repeat("cycle");
    if (q.topic === "sounds") {
      condition(q.example as Lesion);
      set({ flow: true, conduction: false, t: studyPose(clock.beat) });
    } else {
      choose(q.example as Rhythm);
      set({ flow: false, t: studyWave(clock.strip!) });
    }
    api.current?.reset();
  }
  const practiceLabel = returning ? "Return to quiz" : "Practice";
  const QuizIcon = returning ? Undo2 : GraduationCap;
  const guide = useRef<HTMLDialogElement>(null);
  const [fallback, setFallback] = useState(false);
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
    if (p.recording) {
      seek(
        recordPose(
          nextAnnotation(leads[selectedRef.current], recordIndex(p.t), d),
        ),
      );
      return;
    }
    const strip = clock.strip;
    seek(
      strip
        ? stepStrip(strip, traceAt(p.t) * strip.ms, d)
        : adjacent(p.t, p.bpm, d),
    );
  }
  function toggle() {
    if (p.recording && !p.playing && recordIndex(p.t) === recordLength - 1) {
      set({ playing: true, t: recordPose(0) });
      return;
    }
    const retryAudio =
      !p.playing &&
      !p.recording &&
      (clock.failed || (!clock.muted && clock.ctx?.state !== "running"));
    set({ playing: !p.playing });
    if (retryAudio) void clock.sound(true).then(refresh);
  }
  useEffect(() => {
    let stopped = false;
    const host = main.current!,
      detailHost = small.current!;
    const fallbackView = () => {
      if (stopped) return;
      api.current?.dispose();
      api.current = null;
      host.replaceChildren();
      detailHost.replaceChildren();
      load("");
      large(false);
      setFallback(true);
      set({ view: "Cutaway" });
    };
    host.addEventListener("webglcontextlost", fallbackView, true);
    detailHost.addEventListener("webglcontextlost", fallbackView, true);
    const start = viewer(
      main.current!,
      small.current!,
      p,

      () => clock.beat,
      () => clock.strip,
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
        console.warn("Using the 2D diagram", err);
        fallbackView();
      });
    function key(e: KeyboardEvent) {
      if (
        document.querySelector("dialog[open],.app.miPage,.app.aboutPage") ||
        guide.current?.open ||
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
      if (document.hidden) {
        resume.current = false;
        preHelp.playing = false;
        if (p.playing) set({ playing: false });
      }
    };
    document.addEventListener("visibilitychange", hidden);
    const fullscreen = () => changeFull(!!document.fullscreenElement);
    document.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => {
      stopped = true;
      host.removeEventListener("webglcontextlost", fallbackView, true);
      detailHost.removeEventListener("webglcontextlost", fallbackView, true);
      clock.dispose();
      document.removeEventListener("visibilitychange", hidden);
      api.current?.dispose();
      document.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", fullscreen);
      void start;
    };
  }, []);
  // Playback continues even if the asset is loading or WebGL is unavailable.
  useEffect(() => {
    if (!p.playing) return;
    let last = 0,
      id = 0;
    function frame(now: number) {
      clock.tick();
      if (now - last > 22 || !p.playing) {
        refresh();
        last = now;
      }
      if (p.playing) id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [p.playing, clock]);
  const index = recordIndex(p.t);
  const strip = clock.strip;
  const duration = strip?.ms ?? clock.beat.ms;
  const at = traceAt(p.t) * duration;
  const current = strip && stripState(strip, at);
  const state = current?.frame ?? sample(p.t, p.bpm),
    marks = phases(p.bpm);
  const audible = current ? current.audible : describe(p.t, clock.beat, true);
  const teachingId: Selection = p.recording ? "record" : (p.rhythm ?? p.lesion);
  const teachingActions = p.recording
    ? ["P", "QRS", "T"].map((label, waveIndex) => ({
        label,
        run: () => {
          const peaks = leads[selected].waves
            .filter((_, i) => i % 3 === waveIndex)
            .map((w) => w[1]);
          seek(
            recordPose(
              peaks.reduce((best, x) =>
                Math.abs(index - x) < Math.abs(index - best) ? x : best,
              ),
            ),
          );
        },
      }))
    : teachingLandmarks(clock.beat, strip).map(({ label, pose }) => ({
        label,
        run: () => seek(pose),
      }));
  const valve = p.view === "Valve";
  function view(v: View) {
    set({ view: v });
  }
  function peak() {
    set({ t: studyPose(clock.beat), playing: false });
  }
  const vf = p.rhythm === "vf";
  const ar = p.lesion === "ar";
  const ms = p.lesion === "ms";
  const extra = p.lesion === "s3" || p.lesion === "s4";
  const mvp = p.lesion === "mvp";
  const split = p.lesion === "split" || p.lesion === "fixedsplit";
  const continuous = p.lesion === "pda";
  const rub = p.lesion === "rub";
  const fullCycle = !supportsSystoleLoop(p.lesion);
  const studyLabel = split
    ? "Pause at split S2"
    : mvp
      ? "Pause during late systole"
      : continuous
        ? "Pause at continuous murmur"
        : rub
          ? "Pause at friction rub"
          : extra
            ? "Pause at extra heart sound"
            : ms
              ? "Pause during mitral filling"
              : ar
                ? "Pause in early diastole"
                : "Pause at mid-ejection";
  const studyText = split
    ? "Split S2"
    : mvp
      ? "Late systole"
      : continuous
        ? "Continuous"
        : rub
          ? "Friction rub"
          : extra
            ? "Extra sound"
            : ms
              ? "Filling"
              : ar
                ? "Diastole"
                : "Ejection";

  const valveName =
    p.rightValve === "tricuspid"
      ? "Tricuspid valve"
      : p.rightValve === "pulmonary"
        ? "Pulmonary valve"
        : p.mitral
          ? "Mitral valve"
          : "Aortic valve";
  const mechanical = vf
    ? "Disorganised ventricular activity produces no effective ejection or cardiac output."
    : current?.blocked
      ? "The ventricles continue filling while this atrial impulse is blocked."
      : mechanics(state.i, clock.beat.lesion);
  const wave =
    strip && current
      ? rhythmReading(strip, current)
      : electricalState(clock.beat, at);
  function condition(lesion: Lesion) {
    if (p.rhythm) mode(true);
    set({
      lesion,
      ...(p.view === "Valve" && (lesion === "pda" || lesion === "rub")
        ? { view: "Cutaway" }
        : {}),
      mitral:
        lesion === "mr" ||
        lesion === "ms" ||
        lesion === "mvp" ||
        (lesion === "normal" && p.mitral),
      rightValve:
        lesion === "tr"
          ? "tricuspid"
          : lesion === "ps" || lesion === "split" || lesion === "fixedsplit"
            ? "pulmonary"
            : lesion === "normal"
              ? p.rightValve
              : undefined,
    });
  }
  function loopSounds() {
    set({
      playing: false,
      t: poseAt(loopRange(clock.beat, fullCycle ? "cycle" : "systole")[0]),
    });
    clock.repeat(fullCycle ? "cycle" : "systole");
    set({ playing: true });
    void clock.sound(true).then(refresh);
  }
  return (
    <div
      className={
        "app learningApp" +
        (fallback ? " fallback" : "") +
        (bigger ? " immersive" : "") +
        (p.recording ? " recording" : "") +
        (miOpen ? " miPage" : "") +
        (aboutOpen ? " aboutPage" : "") +
        (comparingLeads ? " twelveLeadPage" : "")
      }
    >
      <header>
        <Logo />
        <nav className="seg modes" aria-label="Learning areas">
          <button
            onClick={() => switchMode(true)}
            aria-pressed={!aboutOpen && !miOpen && soundMode && !p.recording}
          >
            <AudioLines size={16} />
            Heart sounds
          </button>
          <button
            onClick={() => switchMode(false)}
            aria-pressed={
              !aboutOpen &&
              !miOpen &&
              !soundMode &&
              !p.recording &&
              !comparingLeads
            }
          >
            <Activity size={16} />
            ECG
          </button>
          <button
            aria-pressed={
              !aboutOpen && !miOpen && (p.recording || comparingLeads)
            }
            onClick={openLeadView}
          >
            12-lead
          </button>
          <button
            className="miTab"
            aria-label="MI territories"
            aria-pressed={!aboutOpen && miOpen}
            onClick={() => {
              set({ playing: false });
              large(false);
              showAbout(false);
              showMI(true);
            }}
          >
            MI
          </button>
        </nav>
        <div className="headerActions">
          <button
            className="page library"
            aria-label="Cases"
            onClick={openLibrary}
            aria-haspopup="dialog"
          >
            <BookOpen size={17} />
            <span>Cases</span>
            <ChevronDown size={14} />
          </button>
          <button
            className="practiceBtn"
            title={practiceLabel}
            aria-label={practiceLabel}
            onClick={practice}
          >
            <QuizIcon size={18} />
            <span>{practiceLabel}</span>
          </button>
          <button className="guide" aria-label="Guide" onClick={help}>
            <CircleHelp size={17} /> <span>Guide</span>
          </button>
          <button
            className="aboutLink"
            aria-label="About"
            aria-pressed={aboutOpen}
            onClick={openAbout}
          >
            <Info size={17} /> <span>About</span>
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
        </div>
      </header>
      <div className="workspaceBody" inert={miOpen || aboutOpen}>
        <main className="explorerPage">
          <div className="caseBar">
            {" "}
            {!comparingLeads && !p.recording && (
              <CaseHead
                current={p.rhythm ?? p.lesion}
                open={openLibrary}
                select={selectExample}
                settings={() => showPanel("settings")}
                teaching={<TeachingButton open={openTeaching} />}
              />
            )}
          </div>
          <section className="stage" aria-label="Interactive anatomical model">
            <div className="stageTop">
              <div className="seg views">
                {views
                  .filter(
                    (v) => (soundMode && !continuous && !rub) || v !== "Valve",
                  )
                  .map((v, i) => {
                    const I = [Box, Layers, Scan][i];
                    return (
                      <button
                        key={v}
                        aria-pressed={v === p.view}
                        onClick={() => view(v)}
                      >
                        <I size={16} />
                        {v === "Valve" ? valveName : v}
                      </button>
                    );
                  })}
              </div>
            </div>
            <div className="modelViewport">
              <div
                ref={main}
                id="model"
                role="img"
                aria-label={
                  p.view +
                  " 3D model. Use the view buttons to change the angle."
                }
              />
              {fallback && (
                <>
                  <div className="diagramTag">2D diagram</div>
                  <Diagram
                    p={p}
                    state={state}
                    current={current}
                    beat={clock.beat}
                    at={at}
                  />
                </>
              )}
              {status && <div className="load">{status}</div>}
            </div>
            <div
              className={"stageControls" + (cameraOpen ? " cameraOpen" : "")}
            >
              <button
                className="cameraToggle"
                aria-expanded={cameraOpen}
                onClick={() => setCameraOpen(!cameraOpen)}
              >
                <Move size={15} /> Camera <ChevronDown size={14} />
              </button>
              <div className="tools">
                <IconButton
                  title="Zoom in"
                  action={() => api.current?.zoom(1.18)}
                >
                  <Plus />
                </IconButton>
                <IconButton
                  title="Zoom out"
                  action={() => api.current?.zoom(1 / 1.18)}
                >
                  <Minus />
                </IconButton>
                <IconButton
                  title="Reset view"
                  action={() => api.current?.reset()}
                >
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
            </div>
          </section>
          {p.recording && (
            <Recording
              index={index}
              selected={selected}
              selectLead={(i) => {
                selectedRef.current = i;
                selectLead(i);
              }}
              seek={(i) => seek(recordPose(i))}
              back={leaveRecord}
              selectCase={selectLeadCase}
              reset={fallback ? undefined : () => api.current?.reset()}
              signal={p.conduction}
              toggleSignal={() => set({ conduction: !p.conduction })}
              pause={() => set({ playing: false })}
              teaching={
                <TeachingPanel
                  id="record"
                  actions={teachingActions}
                  compare={compareTeaching}
                  open={openTeaching}
                />
              }
              teachButton={<TeachingButton open={openTeaching} />}
            />
          )}
          <aside
            className={
              strip
                ? "ecgPanel" + (comparingLeads ? " comparePanel" : "")
                : continuous || rub
                  ? "noValvePreview"
                  : ""
            }
          >
            {comparingLeads && strip && current ? (
              <LeadComparison
                key={strip.rhythm}
                strip={strip}
                current={current}
                seek={seek}
                back={() => setMultiLead(false)}
                openRecord={openRecord}
                selectCase={selectLeadCase}
                settings={() => showPanel("settings")}
                chooseLead={(lead) => {
                  clock.selectLead(lead);
                  refresh();
                }}
              />
            ) : strip && current ? (
              <StripPanel
                strip={strip}
                current={current}
                seek={seek}
                explain={explain}
                playing={p.playing}
                chooseLead={(lead) => {
                  clock.selectLead(lead);
                  refresh();
                }}
              />
            ) : (
              <>
                <div className="switchCase">
                  <div className="quick">
                    <button
                      title={studyLabel}
                      aria-label={studyLabel}
                      onClick={peak}
                    >
                      <Scan size={15} />
                      {studyText}
                    </button>
                    <button
                      title={fullCycle ? "Full cycle" : "Loop S1–S2"}
                      aria-label={fullCycle ? "Full cycle" : "Loop S1–S2"}
                      onClick={loopSounds}
                    >
                      <AudioLines size={15} />
                      {fullCycle ? "Full cycle" : "Loop S1–S2"}
                    </button>
                  </div>
                </div>
                <Moment
                  beat={clock.beat}
                  at={at}
                  frame={state}
                  audible={audible}
                  playing={p.playing}
                  soundMode={soundMode}
                  explain={explain}
                />
              </>
            )}
            <button
              className="inset"
              onClick={() => view(valve ? "Cutaway" : "Valve")}
              title={
                valve ? "Open cutaway" : "Enlarge " + valveName.toLowerCase()
              }
              aria-label={
                valve ? "Open cutaway" : "Enlarge " + valveName.toLowerCase()
              }
            >
              <div ref={small} id="detail" />
              <span>
                <Expand size={15} />
              </span>
            </button>
            {soundMode && !p.recording && (
              <div className="studyTools" aria-label="Interactive study tools">
                <Auscultation clock={clock} refresh={refresh} />
                <PhysiologyPanel clock={clock} seek={seek} refresh={refresh} />
              </div>
            )}
            {!p.recording && (
              <TeachingPanel
                id={teachingId}
                actions={teachingActions}
                compare={compareTeaching}
                open={openTeaching}
              />
            )}
          </aside>
          {!p.recording && !comparingLeads && (
            <Traces
              clock={clock}
              seek={seek}
              mode={mode}
              soundMode={soundMode}
              redraw={refresh}
              explain={explain}
            />
          )}
        </main>
      </div>
      <footer aria-label="Cycle playback">
        <div className="transport">
          <IconButton
            title={
              p.recording
                ? "Previous annotation"
                : strip
                  ? "Previous wave"
                  : "Previous phase"
            }
            action={() => next(-1)}
          >
            <SkipBack />
          </IconButton>
          <IconButton
            title={p.playing ? "Pause" : "Play"}
            cls="play"
            action={toggle}
          >
            {p.playing ? <Pause /> : <Play />}
          </IconButton>
          <IconButton
            title={
              p.recording
                ? "Next annotation"
                : strip
                  ? "Next wave"
                  : "Next phase"
            }
            action={() => next(1)}
          >
            <SkipForward />
          </IconButton>
        </div>
        {p.recording ? (
          <div className="recordTimeline">
            <span>{(index / recordHz).toFixed(3)} s</span>
            <input
              type="range"
              aria-label="Recording sample"
              value={index}
              max={recordLength - 1}
              min={0}
              step={1}
              aria-valuetext={
                "Sample " + index + " at " + index * 2 + " milliseconds"
              }
              onPointerDown={() => set({ playing: false })}
              onChange={(e) => seek(recordPose(+e.target.value))}
            />
            <span>10 s</span>
          </div>
        ) : (
          <div className="timeline">
            <div className="tracktop">
              <span title={mechanical}>
                <Activity size={16} />
                {vf
                  ? "No effective beat"
                  : current?.blocked
                    ? "Blocked P"
                    : names[state.i]}
              </span>
              <small>
                {Math.round(at)} / {Math.round(duration)} ms
              </small>
            </div>
            <div className="rail">
              {strip ? (
                strip.slots.map((s) => (
                  <b
                    key={s.index}
                    style={{ flex: s.end - s.start }}
                    className={s === current?.slot ? "on" : ""}
                  />
                ))
              ) : (
                <>
                  <b style={{ flex: 35 }} />
                  <b className="on" style={{ flex: marks[2] * 100 }} />
                  <b style={{ flex: 65 - marks[2] * 100 }} />
                </>
              )}
              <i style={{ left: 100 * traceAt(p.t) + "%" }} />
              <input
                type="range"
                aria-label="Scrub cardiac cycle"
                min={0}
                max={1000}
                value={Math.round(traceAt(p.t) * 1000)}
                aria-valuetext={
                  strip
                    ? wave.title + " at " + Math.round(at) + " milliseconds"
                    : names[state.i]
                }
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
              {vf ? (
                <span>No organised ventricular complexes</span>
              ) : strip ? (
                strip.slots.map((s) => (
                  <button
                    key={s.index}
                    className={"slotJump" + (!s.q ? " danger" : "")}
                    aria-label={
                      "Inspect " +
                      (s.p ? "P" : "R") +
                      (s.index + 1) +
                      (s.p ? " · P wave" : " · QRS")
                    }
                    aria-pressed={current?.slot === s}
                    onClick={() => seek(stripPose(strip, (s.p ?? s.q)!.peak))}
                    style={{ flex: s.end - s.start }}
                  >
                    {s.p ? "P" : "R"}
                    {s.index + 1}
                  </button>
                ))
              ) : (
                <>
                  <button onClick={() => seek(0.934)}>
                    Atrial contraction
                  </button>
                  <button onClick={() => seek((marks[1] + marks[2]) / 2)}>
                    Ejection
                  </button>
                  <button onClick={() => seek(0.6)}>Filling</button>
                </>
              )}
            </div>
          </div>
        )}
        {!p.recording && !miOpen && (
          <button
            className="listenToggle"
            aria-label={
              p.rhythm === "vf"
                ? "No organised heart sounds"
                : clock.failed
                  ? "Retry sound"
                  : clock.muted
                    ? "Listen · Enable sound"
                    : "Mute sound"
            }
            aria-pressed={!clock.muted}
            disabled={p.rhythm === "vf"}
            onClick={() => {
              const on = clock.muted || clock.failed;
              if (on && !p.playing) set({ playing: true });
              void clock.sound(on).then(refresh);
              refresh();
            }}
          >
            {clock.muted ? <VolumeX /> : <Volume2 />}{" "}
            {p.rhythm === "vf"
              ? "Silent"
              : clock.failed
                ? "Retry"
                : clock.muted
                  ? "Listen"
                  : "Mute"}
          </button>
        )}
        <div className="options">
          <div className="speed">
            <span>Playback</span>
            <div className="stepSpeed">
              <button
                aria-label="Slow down"
                title="Slow down by 0.05×"
                disabled={p.rate <= speeds[0]}
                onClick={() =>
                  set({ rate: speeds[speeds.indexOf(p.rate) - 1] })
                }
              >
                <Minus size={14} />
              </button>
              <label>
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
              <button
                aria-label="Speed up"
                title="Speed up by 0.05×"
                disabled={p.rate >= speeds.at(-1)!}
                onClick={() =>
                  set({ rate: speeds[speeds.indexOf(p.rate) + 1] })
                }
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
          <label className="rate">
            <span>
              {vf
                ? "Heart rate"
                : p.rhythm === "mobitz" || p.rhythm === "mobitz2"
                  ? "Atrial rate"
                  : strip?.fixed
                    ? "Fixed rate"
                    : p.rhythm === "af"
                      ? "Mean rate"
                      : "Heart rate"}
            </span>
            <div>
              <Heart size={17} />
              <strong>
                {vf ? "—" : (strip?.bpm ?? p.bpm)}{" "}
                <small>{vf ? "no rate" : "bpm"}</small>
              </strong>
              {!vf && (
                <input
                  aria-label={
                    p.rhythm === "mobitz" || p.rhythm === "mobitz2"
                      ? "Atrial rate"
                      : p.rhythm === "af"
                        ? "Mean heart rate"
                        : "Heart rate"
                  }
                  type="range"
                  disabled={strip?.fixed}
                  min={Math.min(50, strip?.bpm ?? 50)}
                  max={Math.max(120, strip?.bpm ?? 120)}
                  value={strip?.bpm ?? p.bpm}
                  onChange={(e) => set({ bpm: +e.target.value })}
                />
              )}
            </div>
          </label>
        </div>
      </footer>
      <Practice
        dialog={quiz}
        inspect={inspect}
        returning={resumeQuiz}
        initialRate={p.rate}
        volume={clock.volume}
      />
      {panel === "library" && (
        <CaseLibrary
          current={p.recording ? "record" : (p.rhythm ?? p.lesion)}
          select={selectExample}
          close={dismiss}
        />
      )}
      {panel === "settings" && (
        <Settings clock={clock} set={set} close={dismiss} />
      )}
      <TeachingDialog
        dialog={teachingDialog}
        initialTopic={reader.topic}
        readerVersion={reader.version}
        id={teachingId}
        actions={teachingActions}
        compare={compareTeaching}
      />
      <dialog
        ref={detail}
        className="explanation"
        aria-label="Full explanation"
      >
        <IconButton
          title="Close explanation"
          action={() => detail.current?.close()}
        >
          <X />
        </IconButton>
        <div className="eyebrow">
          At {Math.round(at)} ms ·{" "}
          {p.rhythm === "mobitz" || p.rhythm === "mobitz2"
            ? "Atrial rate "
            : p.rhythm === "af"
              ? "Mean rate "
              : ""}
          {vf ? "No organised rate" : (strip?.bpm ?? p.bpm) + " bpm"}
        </div>
        <h1>
          {vf
            ? "Ventricular fibrillation"
            : current?.blocked
              ? "Blocked impulse"
              : names[state.i]}
        </h1>
        <p>{mechanical}</p>
        <h2>ECG · {wave.title}</h2>
        <p>{wave.text}</p>
        <h2>Heart sounds {audible && "· " + audible.id}</h2>
        <p>
          {vf
            ? "No coordinated valve sounds or effective pulse in this simulated rhythm."
            : soundAt(clock.beat, at, audible)}
        </p>
        {strip && current ? (
          <StripDetails strip={strip} current={current} />
        ) : (
          <>
            <h2>
              {continuous
                ? "Duct flow"
                : rub
                  ? "Pericardial surfaces"
                  : valveName}
            </h2>
            <p>
              {continuous
                ? "The pink path illustrates an aorta-to-pulmonary artery shunt. The source anatomical model is unchanged."
                : rub
                  ? "The friction rub arises from inflamed pericardial surfaces. The anatomical model illustrates cardiac timing and has no separate pericardial surface."
                  : split
                    ? "The pulmonary closure follows aortic closure. This is a fixed timing example. Respiratory variation and atrial septal anatomy are outside this model."
                    : p.rightValve === "tricuspid"
                      ? state.inflow > 0
                        ? "The tricuspid valve opens during right ventricular filling."
                        : p.lesion === "tr" && state.i < 2
                          ? "The tricuspid leaflets fail to seal, allowing backward flow into the right atrium."
                          : "The tricuspid valve is closed."
                      : p.rightValve === "pulmonary"
                        ? state.open > 0
                          ? p.lesion === "ps"
                            ? "Restricted pulmonary leaflet opening limits right ventricular outflow."
                            : "Blood flows through the pulmonary valve into the pulmonary trunk."
                          : "The pulmonary valve is closed."
                        : p.mitral
                          ? state.inflow > 0
                            ? ms
                              ? "The restricted mitral valve limits forward flow during filling."
                              : "The mitral valve opens to let blood fill the left ventricle."
                            : (p.lesion === "mr" || mvp) && state.i < 2
                              ? mvp
                                ? "The mitral leaflets prolapse towards the left atrium in late systole. With flow enabled, the pink arrows illustrate late backward flow."
                                : "The leaflets fail to meet. Turn on blood flow to follow the pink arrows back to the left atrium."
                              : "The mitral valve is closed."
                          : state.open > 0
                            ? p.lesion === "as"
                              ? "Restricted opening limits the path into the aorta."
                              : "Open. Blood flows from the left ventricle into the aorta."
                            : ar && state.i >= 2
                              ? "The aortic valve has an incomplete seal. Pink arrows show reverse flow into the left ventricle."
                              : "Closed. No forward flow through the aortic valve."}
            </p>
            <ListeningNotes beat={clock.beat} at={at} />
          </>
        )}
        <p className="credits">
          Illustrative ECG and simulated sounds. Timing is approximate. For
          teaching only. ST and T changes illustrate electrical morphology. The
          model does not simulate infarct size, electrolyte concentrations or
          myocardial injury.
        </p>
      </dialog>
      <dialog
        className="guideDialog"
        ref={guide}
        aria-label="Explorer guide"
        onClose={() => set({ playing: preHelp.playing })}
      >
        <IconButton title="Close guide" action={() => guide.current?.close()}>
          <X />
        </IconButton>
        <div className="eyebrow">
          <BookOpen size={16} /> Explorer guide
        </div>
        <h1>Follow the heartbeat</h1>
        <h2>Explore the learning areas</h2>
        <p>
          Choose 12-lead to open the ECG page with the current rhythm, or select
          a different rhythm or the recorded ECG using its source selector.
          Select any lead to enlarge it and choose All leads to return. The
          recorded ECG retains its original sample rate and calibration. The
          generated traces are illustrative.
        </p>
        <p>
          Select MI to explore six conventional infarct territories, their
          likely coronary supply and typical ST changes. Rotate the highlighted
          heart and select individual leads, including additional posterior and
          right-sided leads. The atlas is schematic and links to the anterior
          and inferior STEMI ECG simulations.
        </p>
        <p>
          In Heart sounds, open Stethoscope to compare auscultation sites and
          the effect of selected manoeuvres. Open Physiology to explore a
          schematic normal cardiac cycle and compare normal and case sound
          waveforms at the same rate. Both use the shared playback clock.
        </p>
        <p>
          Open Practice with the graduation cap. Choose a topic for immediate
          feedback, or start an exam with mixed or focused questions and an
          optional time limit. After checking or submitting an answer, select
          Inspect in lesson and use the return arrow to resume your review.
          Progress is stored in this browser.
        </p>
        <h2>Cases, timing and rhythm</h2>
        <p>
          Use − and + to change speed in 0.05× steps, or choose a value from
          0.10× to 1×. The heart rate stays independent.
        </p>
        <p>
          Select the case name to choose a heart sound or ECG rhythm. Use the
          arrows beside the count to compare adjacent cases. The sliders button
          opens playback settings. On smaller screens the book icon opens
          teaching notes. Sinus bradycardia, sinus tachycardia, flutter, SVT and
          complete heart block use fixed example rates. Ventricular tachycardia
          and bundle branch block also have fixed examples. VF has no organised
          rate or effective output. Choose a numbered impulse below the
          timeline, then P, QRS or T to pause on a wave. The skip controls step
          through waves. The sound trace follows conducted beats. Press Explain
          to compare intervals.
        </p>
        <p>
          Mobitz I and Mobitz II use the atrial rate. A red cross marks the
          blocked impulse. AF uses the mean ventricular rate and amber shading
          shows disorganised atrial activation. The strips repeat and illustrate
          a single lead. Heart sounds mode returns to a separate sinus beat for
          valve comparisons.
        </p>
        <h2>Sound, ECG and flow</h2>
        <p>
          Select <b>Listen</b> for audio. The gold trace shows the played
          waveform. The mint ECG illustrates a single lead. Both are simulated.
          Slower speeds space out the heart sounds and extend the murmur without
          lowering the pitch. Murmurs are generated. Headphones help with softer
          sounds.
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
          Turn on <b>Blood flow</b> in Cutaway and pause at Ejection. Compare
          Normal with aortic stenosis (AS) or mitral regurgitation (MR). Pink
          arrows show backward flow in MR, aortic regurgitation (AR) and
          tricuspid regurgitation (TR). Tap the valve image to enlarge it.
          Returning to Normal keeps the same valve in view. Loop S1–S2 replays
          systole at your selected speed. For AR and MS, loop the full cycle to
          hear diastole.
        </p>
        <h2>Model and keyboard controls</h2>
        <p>
          If the 3D model cannot load, a simplified 2D diagram shows the same
          cycle. Enable blood flow to see arrows across the valves.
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
        <h2>Normal cycle phases</h2>
        {descriptions.map((d, i) => (
          <p className="compact" key={d}>
            <b>{names[i]}</b> · {d}
          </p>
        ))}
      </dialog>
      {aboutOpen && (
        <article className="aboutContent" aria-labelledby="about-title">
          <div className="aboutInner">
            <div className="eyebrow">About the project</div>
            <h1 id="about-title">Lub Dub</h1>
            <p className="aboutIntro">
              An interactive way to understand the heart, from anatomy and heart
              sounds to ECGs and infarct territories.
            </p>
            <h2>Why I built Lub Dub</h2>
            <p>
              I’m Dr Roger Yau, an NHS-trained doctor and the creator of Lub
              Dub. I built it to bring together my interests in medicine,
              medical education and software development. Whether you learn best
              by listening, watching or exploring for yourself, I wanted you to
              be able to pause a heartbeat and connect what you hear and see
              with the physiology behind it.
            </p>
            <p>
              Lub Dub is free to access and brings 3D anatomy, heart sounds,
              ECGs and practice questions together so learners can explore the
              cardiac cycle at their own pace.
            </p>
            <h2>Educational use and review</h2>
            <p>
              Lub Dub is designed for learning and revision. The anatomical
              motion, simulated ECGs and heart sounds are illustrative. A
              separate AI-assisted content audit has been completed. Independent
              clinician validation remains pending. It is intended for education
              only and must not be used for patient care or diagnosis.
            </p>
            <p>
              <a
                href={`https://github.com/RogerYau/lub-dub/blob/v${version}/docs/clinical-review-v1.md`}
                target="_blank"
                rel="noreferrer"
              >
                Read the clinical content review and references
              </a>
              .
            </p>
            <h2>Source and version</h2>
            <p className="compact">
              Lub Dub v{version} ·{" "}
              <a
                href={`https://github.com/RogerYau/lub-dub/tree/v${version}`}
                target="_blank"
                rel="noreferrer"
              >
                Source code and documentation
              </a>{" "}
              ·{" "}
              <a
                href={`https://github.com/RogerYau/lub-dub/archive/refs/tags/v${version}.zip`}
                target="_blank"
                rel="noreferrer"
              >
                Download source
              </a>
            </p>
            <h2>Credits and licences</h2>
            <p className="credits">
              S1 and S2 use filtered clips from{" "}
              <a
                href="https://physionet.org/content/ephnogram/1.0.0/"
                target="_blank"
                rel="noreferrer"
              >
                PhysioNet EPHNOGRAM
              </a>{" "}
              by Kazemnejad, Gordany and Sameni, licensed under{" "}
              <a
                href="https://physionet.org/content/ephnogram/1.0.0/LICENSE.txt"
                target="_blank"
                rel="noreferrer"
              >
                ODC-By 1.0
              </a>
              . Murmurs are generated.
            </p>
            <p className="credits">
              The cardiac simulation uses illustrative timing, motion and flow.
              The enlarged valve is a separate simplified model. The cutaway
              shows illustrative leaflet motion and chamber deformation. Gold
              markers trace the oxygenated path and blue markers the
              deoxygenated path.{" "}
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
                href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html"
                target="_blank"
                rel="noreferrer"
              >
                BodyParts3D
              </a>
              , © The Database Center for Life Science, licensed under{" "}
              <a
                href="https://creativecommons.org/licenses/by/4.0/"
                target="_blank"
                rel="noreferrer"
              >
                CC Attribution 4.0 International
              </a>
              . Direct-source cardiac geometry adapted, recoloured and animated
              for Lub Dub. The model retains its CC BY 4.0 terms.
            </p>
            <p className="credits">
              Original software copyright © 2026 Roger Yau. The original
              software is licensed under the PolyForm Noncommercial License
              1.0.0, permitting non-commercial use, modification and sharing.
              Commercial use outside the permitted purposes requires separate
              permission. The anatomical model, recordings, fonts and other
              third-party material retain their respective terms.
            </p>
            <details className="notices">
              <summary>
                Original software licence (PolyForm Noncommercial)
              </summary>
              <pre>{codeLicence}</pre>
            </details>
            <details className="notices">
              <summary>Credits and third-party licences</summary>
              <pre>{notices}</pre>
            </details>
          </div>
        </article>
      )}
      {miOpen && (
        <MIAtlas
          openRhythm={(rhythm, lead) => {
            showAbout(false);
            showMI(false);
            if (p.recording) leaveRecord();
            set({ playing: false, view: "Cutaway", flow: false });
            choose(rhythm);
            clock.selectLead(lead);
            setMultiLead(true);
            refresh();
          }}
        />
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
