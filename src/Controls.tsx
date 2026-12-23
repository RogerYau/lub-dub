import {
  memo,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  SlidersHorizontal,
  X,
} from "lucide-react";
import {
  type Lesion,
  type Playback,
  type Rhythm,
  makeStrip,
  normalBeat,
  supportsSystoleLoop,
  speeds,
  stripEcg,
} from "./cycle";
import type { CycleClock } from "./clock";
import { lessons } from "./Lesson";
import { rhythms } from "./Rhythm";
import "./controls.css";

type Example = Lesion | Rhythm;
export type Selection = Example | "record";
type Category = "sounds" | "rhythms" | "record";
const groups: Record<Category, Selection[]> = {
  sounds: [
    "normal",
    "as",
    "mr",
    "ar",
    "ms",
    "tr",
    "ps",
    "s3",
    "s4",
    "split",
    "fixedsplit",
    "mvp",
    "pda",
    "rub",
  ],
  rhythms: [
    "sinus",
    "mobitz",
    "brady",
    "tachy",
    "first",
    "mobitz2",
    "af",
    "flutter",
    "svt",
    "vt",
    "vf",
    "rbbb",
    "lbbb",
    "anterior",
    "inferior",
    "pericarditis",
    "hyperk",
    "hypok",
    "complete",
  ],
  record: ["record"],
};
const clues: Record<Selection, string> = {
  normal: "S1 and S2 with quiet intervals",
  as: "Rises and falls during ejection",
  mr: "Steady from S1 to S2",
  ar: "Fades after S2",
  ms: "Opening snap and low diastolic rumble",
  tr: "Pansystolic murmur at the lower left sternal edge",
  ps: "Ejection murmur at the upper left sternal edge",
  s3: "Low extra sound just after S2",
  s4: "Low extra sound just before S1",
  split: "A2 before P2 during inspiration",
  fixedsplit: "Persistently wide separation of A2 and P2",
  mvp: "Mid-systolic click and late murmur",
  pda: "Continuous murmur around S2",
  rub: "Scratchy sound around the cardiac cycle",
  sinus: "One P wave before each QRS",
  brady: "Slow, regular sinus rhythm",
  tachy: "Fast, regular sinus rhythm",
  first: "A prolonged, constant PR interval",
  mobitz2: "Constant PR intervals with dropped QRS",
  mobitz: "Longer PR intervals, then a dropped beat",
  af: "Irregular intervals with no distinct P waves",
  flutter: "Sawtooth waves · 4:1 conduction",
  svt: "Fast, regular rhythm with narrow QRS",
  vt: "Regular broad ventricular complexes",
  vf: "Chaotic ventricular electrical activity",
  rbbb: "Delayed right ventricular activation",
  lbbb: "Delayed left ventricular activation",
  anterior: "Anterior ST elevation and reciprocal changes",
  inferior: "Inferior ST elevation and reciprocal changes",
  pericarditis: "Widespread ST elevation and PR depression",
  hyperk: "Tall, peaked T waves",
  hypok: "Flattened T waves and prominent U waves",
  complete: "Independent atrial and ventricular rhythms",
  record: "LUDB 56 · 10 seconds at 500 Hz",
};
export const isSound = (id: Selection): id is Lesion =>
  groups.sounds.includes(id);
const category = (id: Selection) =>
  id === "record" ? "record" : isSound(id) ? "sounds" : "rhythms";
const name = (id: Selection) =>
  id === "record"
    ? "12-lead · Sinus rhythm"
    : isSound(id)
      ? lessons[id].title
      : rhythms[id].title;

export function LeadCaseSelect({
  value,
  select,
}: {
  value: Rhythm | "record";
  select: (id: Rhythm | "record") => void;
}) {
  return (
    <label className="leadCaseSelect">
      <span>ECG rhythm / source</span>
      <select
        aria-label="12-lead rhythm or source"
        value={value}
        onChange={(e) => select(e.target.value as Rhythm | "record")}
      >
        {groups.rhythms.map((id) => (
          <option key={id} value={id}>
            {name(id)}
          </option>
        ))}
        <option value="record">Recorded ECG · sinus rhythm (LUDB 56)</option>
      </select>
    </label>
  );
}

// Small visual signatures use the same timing and morphology as the lessons.
const Signature = memo(({ id }: { id: Selection }) => {
  if (id === "record")
    return (
      <span className="signature" aria-hidden>
        12
      </span>
    );
  if (isSound(id)) {
    const beat = normalBeat(72, id);
    const hits = beat.events.filter((e) => e.chamber === "valves");
    return (
      <svg className="signature sound" aria-hidden viewBox="0 0 76 32">
        {Array.from({ length: 38 }, (_, i) => {
          const at = ((i / 38 + 0.29) % 1) * beat.ms;
          const amp = Math.max(
            ...hits.map((e) => Math.exp(-(((at - e.peak) / 21) ** 2)) * 13),
            beat.murmur(at) * (6 + (i % 3)),
            0.45,
          );
          return <path key={i} d={`M${1 + i * 2} ${16 - amp}v${2 * amp}`} />;
        })}
      </svg>
    );
  }
  const strip = makeStrip(72, id);
  const end =
    id === "vf"
      ? strip.ms
      : ["sinus", "brady", "tachy"].includes(id)
        ? Math.min(strip.ms, 4000)
        : strip.slots[
            id === "svt" ? 5 : id === "mobitz" || id === "mobitz2" ? 4 : 3
          ].end;
  const line = Array.from(
    { length: 401 },
    (_, i) => `${(i * 76) / 400},${20 - 15 * stripEcg(strip, (i * end) / 400)}`,
  ).join(" ");
  return (
    <svg className="signature" viewBox="0 0 76 32" aria-hidden>
      <polyline points={line} />
    </svg>
  );
});

interface HeadProps {
  current: Example;
  select: (id: Selection) => void;
  open: () => void;
  settings: () => void;
  guide: () => void;
  teaching: ReactNode;
}
export function CaseHead({
  current,
  select,
  open,
  settings,
  guide,
  teaching,
}: HeadProps) {
  const list = groups[category(current)];
  const i = list.indexOf(current);
  const sound = isSound(current);
  const move = (d: number) => select(list[(i + d + list.length) % list.length]);
  return (
    <div className="intro caseHead">
      <div className="caseMeta">
        <button
          className="prototype"
          onClick={guide}
          aria-haspopup="dialog"
          aria-label="Educational prototype. Read the guide and limitations."
        >
          Educational prototype
        </button>
        <div>
          <button
            onClick={() => move(-1)}
            aria-label="Previous case"
            title="Previous case"
          >
            <ChevronLeft />
          </button>
          <span>
            {i + 1} / {list.length}
          </span>
          <button
            onClick={() => move(1)}
            aria-label="Next case"
            title="Next case"
          >
            <ChevronRight />
          </button>
          {teaching}
          <button
            className="adjust"
            onClick={settings}
            aria-label="Playback settings"
            title="Playback settings"
            aria-haspopup="dialog"
          >
            <SlidersHorizontal />
          </button>
        </div>
      </div>
      <h1>
        <button
          className="casePicker"
          aria-label={
            (sound ? "Choose heart sound" : "Choose ECG rhythm") +
            ", " +
            name(current)
          }
          aria-haspopup="dialog"
          onClick={open}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              move(e.key === "ArrowLeft" ? -1 : 1);
            }
          }}
        >
          <Signature id={current} />
          <span>{name(current)}</span>
          <ChevronDown size={19} />
        </button>
      </h1>
    </div>
  );
}

function Sheet({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.querySelector<HTMLButtonElement>(".caseRow[aria-pressed=true]")?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="controlSheet"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="sheetBody">
        <div className="sheetHead">
          <h2>{title}</h2>
          <button
            className="icon"
            aria-label={"Close " + title.toLowerCase()}
            onClick={close}
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function CaseLibrary({
  current,
  select,
  close,
}: {
  current: Selection;
  select: (id: Selection) => void;
  close: () => void;
}) {
  const [group, change] = useState<Category>(category(current));
  const [query, search] = useState("");
  const filtered = groups[group].filter((id) =>
    (name(id) + " " + clues[id] + " " + id)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  function navigate(e: KeyboardEvent<HTMLDivElement>) {
    const buttons = Array.from(e.currentTarget.querySelectorAll("button"));
    const i = buttons.indexOf(e.target as HTMLButtonElement);
    const positions: Record<string, number> = {
      ArrowDown: (i + 1) % buttons.length,
      ArrowUp: (i + buttons.length - 1) % buttons.length,
      Home: 0,
      End: buttons.length - 1,
    };
    if (Object.hasOwn(positions, e.key)) {
      e.preventDefault();
      buttons[positions[e.key]].focus();
    }
  }
  return (
    <Sheet title="Case library" close={close}>
      <div className="seg groupTabs" role="group" aria-label="Case type">
        {(["sounds", "rhythms", "record"] as const).map((g, i) => (
          <button
            key={g}
            aria-pressed={g === group}
            onClick={() => {
              change(g);
              search("");
            }}
          >
            {["Heart sounds", "ECG rhythms", "12-lead"][i]}
          </button>
        ))}
      </div>
      {group !== "record" && (
        <input
          className="caseSearch"
          type="search"
          aria-label="Search cases"
          placeholder="Search cases"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      )}
      <div className="caseList" onKeyDown={navigate}>
        {filtered.length === 0 && <p>No cases match your search.</p>}
        {filtered.map((id) => (
          <button
            key={id}
            className="caseRow"
            aria-pressed={current === id}
            onClick={() => select(id)}
          >
            <Signature id={id} />
            <span>
              <b>{name(id)}</b>
              <small>{clues[id]}</small>
            </span>
            {current === id ? <Check size={19} /> : <ChevronRight size={17} />}
          </button>
        ))}
      </div>
      <p className="sheetNote">
        {group === "record"
          ? "Recorded ECG · Silent · Illustrative heart motion"
          : "Simulated examples · For learning only"}
      </p>
    </Sheet>
  );
}

export function Settings({
  clock,
  set,
  close,
}: {
  clock: CycleClock;
  set: (next: Partial<Playback>) => void;
  close: () => void;
}) {
  const { p, strip } = clock;
  const fixed = !!strip?.fixed;
  const vf = p.rhythm === "vf";
  const rate = strip?.bpm ?? p.bpm;
  const bpmName =
    p.rhythm === "mobitz" || p.rhythm === "mobitz2"
      ? "Atrial rate"
      : p.rhythm === "af"
        ? "Mean ventricular rate"
        : "Heart rate";
  const speed = (v: number) => set({ rate: v });
  const step = speeds.indexOf(p.rate);
  const volume = Math.round(100 * clock.volume);
  return (
    <Sheet title="Playback settings" close={close}>
      <div className="prefs">
        <div className="prefRow">
          <strong>Playback speed</strong>
          <output>{p.rate}×</output>
        </div>
        <div className="scaleControl">
          <button
            aria-label="Decrease speed"
            disabled={step === 0}
            onClick={() => speed(speeds[step - 1])}
          >
            <Minus />
          </button>
          <input
            type="range"
            min=".1"
            max="1"
            step=".05"
            aria-label="Set playback speed"
            aria-valuetext={p.rate + " times"}
            value={p.rate}
            onChange={(e) => speed(+e.target.value)}
          />
          <button
            aria-label="Increase speed"
            disabled={step === speeds.length - 1}
            onClick={() => speed(speeds[step + 1])}
          >
            <Plus />
          </button>
        </div>
        <div className="seg presets">
          {[0.1, 0.25, 0.5, 0.75, 1].map((s) => (
            <button
              key={s}
              onClick={() => speed(s)}
              aria-pressed={s === p.rate}
            >
              {s}×
            </button>
          ))}
        </div>
        <div className="prefRow">
          <strong>{bpmName}</strong>
          <output>{vf ? "No organised rate" : rate + " bpm"}</output>
        </div>
        {vf ? (
          <p>
            Ventricular fibrillation has no effective ventricular beats. Adjust
            playback speed to inspect the trace.
          </p>
        ) : fixed ? (
          <p>
            Fixed for this rhythm. Change playback speed to study it more
            slowly.
          </p>
        ) : (
          <>
            <div className="scaleControl">
              <button
                aria-label="Decrease rate"
                disabled={rate <= 50}
                onClick={() => set({ bpm: rate - 1 })}
              >
                <Minus />
              </button>
              <input
                type="range"
                min={50}
                max={120}
                aria-label={"Set " + bpmName.toLowerCase()}
                value={rate}
                aria-valuetext={rate + " bpm"}
                onChange={(e) => set({ bpm: +e.target.value })}
              />
              <button
                aria-label="Increase rate"
                disabled={rate >= 120}
                onClick={() => set({ bpm: rate + 1 })}
              >
                <Plus />
              </button>
            </div>
            <p>
              Changing the rate alters the simulated beat. Speed only changes
              how fast it plays.
            </p>
          </>
        )}
        <div className="prefRow">
          <strong>Volume</strong>
          <output>{volume}%</output>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          aria-label="Set volume"
          value={volume}
          onChange={(e) => {
            clock.setVolume(+e.target.value / 100);
            set({});
          }}
        />
        <div className="prefRow">
          <strong>Repeat</strong>
          <select
            aria-label="Set repeat"
            value={clock.loop}
            onChange={(e) => {
              clock.repeat(e.target.value as typeof clock.loop);
              set({});
            }}
          >
            <option value="cycle">{strip ? "Full strip" : "Full cycle"}</option>
            {!strip && supportsSystoleLoop(p.lesion) && (
              <option value="systole">S1 to S2</option>
            )}
            <option value="once">Play once</option>
          </select>
        </div>
      </div>
      <div className="sheetFoot">
        <button
          onClick={() => {
            clock.setVolume(0.52);
            clock.repeat("cycle");
            set({ rate: 0.5, ...(fixed ? {} : { bpm: 72 }) });
          }}
        >
          Restore defaults
        </button>
        <button className="done" onClick={close}>
          Done
        </button>
      </div>
    </Sheet>
  );
}
