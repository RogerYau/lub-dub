import { BookOpen, ChevronRight } from "lucide-react";
import {
  electricalState,
  mechanics,
  names,
  type Beat,
  type Frame,
  type CycleEvent,
  type Lesion,
} from "./cycle";

export const lessons = {
  normal: {
    title: "Normal cycle",
    short: "Normal",
    summary:
      "S1 marks the start of ventricular contraction. S2 marks the end of ejection. Listen for the quiet gap.",
    timing: "Two distinct sounds, with no murmur between them.",
    site: "Compare S1 at the apex with S2 at the base of the heart.",
    clue: "Use S1 and S2 to mark the start and end of systole before comparing murmurs.",
  },
  as: {
    title: "Aortic stenosis",
    short: "AS",
    summary:
      "After S1, blood crosses a narrowed aortic valve. The murmur grows louder, then fades before S2.",
    timing: "A harsh crescendo–decrescendo murmur during ejection.",
    site: "Listen in the second right intercostal space at the sternal edge. The sound often travels to the carotids.",
    clue: "Listen for a peak in mid-ejection. The murmur fades just before S2 in this example.",
  },
  mr: {
    title: "Mitral regurgitation",
    short: "MR",
    summary:
      "Blood leaks back into the left atrium through a gap in the mitral valve. Listen for a steady murmur from S1 to S2.",
    timing: "A blowing pansystolic murmur extending from S1 to S2.",
    site: "Listen at the apex. The sound often travels towards the left axilla.",
    clue: "Follow the sound across systole. Its intensity stays fairly even in this example.",
  },
};
export const cases = Object.keys(lessons) as Lesion[];

export function soundAt(beat: Beat, at: number, audible?: CycleEvent) {
  const murmur = beat.murmur(at) > 0;
  const noise =
    beat.lesion === "as"
      ? "Turbulent flow through the narrowed aortic valve produces an ejection murmur."
      : "Blood leaking into the left atrium produces a blowing murmur.";
  return (
    [audible?.text, murmur && noise].filter(Boolean).join(" ") ||
    "No sound is playing at this point in the simulated beat."
  );
}

export function Moment({
  beat,
  at,
  frame,
  audible,
  playing,
  soundMode,
  explain,
}: {
  beat: Beat;
  at: number;
  frame: Frame;
  audible?: CycleEvent;
  playing: boolean;
  soundMode: boolean;
  explain: () => void;
}) {
  const wave = electricalState(beat, at);
  const lesson = lessons[beat.lesion];
  const caption = playing
    ? soundMode
      ? "Listening guide"
      : "Follow the signal"
    : soundMode
      ? (audible?.id ?? names[frame.i])
      : wave.title;
  const text = playing
    ? soundMode
      ? lesson.summary
      : "P marks atrial activation, QRS marks ventricular activation and T marks ventricular recovery. Tap a wave to pause."
    : !soundMode
      ? wave.text
      : (audible?.text ??
        (beat.murmur(at) > 0
          ? lesson.summary
          : mechanics(frame.i, beat.lesion)));
  return (
    <button
      className="moment"
      onClick={explain}
      aria-label="Open full explanation"
      aria-describedby="moment-summary"
    >
      <span className="momentHeader">
        <BookOpen size={16} />
        <strong>{caption}</strong>
        <span>
          Explain <ChevronRight size={15} />
        </span>
      </span>
      <span
        id="moment-summary"
        className={"meaning" + (soundMode ? "" : " signal")}
        aria-live={playing ? "off" : "polite"}
      >
        {text
          .split(/\b(S1|S2|QRS|P|T)\b/)
          .map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
      </span>
    </button>
  );
}

export function ListeningNotes({ beat, at }: { beat: Beat; at: number }) {
  const lesson = lessons[beat.lesion];
  const cursor = (200 * (at - beat.close)) / (beat.s2 - beat.close);
  const points = Array.from({ length: 101 }, (_, i) => {
    const amplitude = beat.murmur(
      beat.close + ((beat.s2 - beat.close) * i) / 100,
    );
    return [i * 2, amplitude * 15];
  });
  const outline = [
    ...points.map(([x, y]) => x + "," + (20 - y)),
    ...points.reverse().map(([x, y]) => x + "," + (20 + y)),
  ].join(" ");
  return (
    <section className="listeningNotes">
      <h2>{lesson.title}</h2>
      <div className="shape" aria-hidden="true">
        S1
        <svg viewBox="-3 0 206 40" preserveAspectRatio="none">
          <path
            d="M0 20 H200 M0 1 V39 M200 4 V36"
            stroke="currentColor"
            fill="none"
          />
          <polygon points={outline} fill="currentColor" opacity=".78" />
          {cursor > 0 && cursor < 200 && (
            <line
              stroke="#fff"
              x1={cursor}
              x2={cursor}
              y1="0"
              y2="40"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        S2
      </div>
      <p>
        {lesson.timing} {lesson.site}
      </p>
      <p>
        <b>Exam clue</b> · {lesson.clue}
      </p>
      <a
        href={
          beat.lesion === "normal"
            ? "https://www.ncbi.nlm.nih.gov/books/NBK333/"
            : "https://www.ncbi.nlm.nih.gov/books/NBK345/"
        }
        target="_blank"
        rel="noreferrer"
      >
        Clinical Methods ·{" "}
        {beat.lesion === "normal"
          ? "The first heart sound"
          : "Systolic murmurs"}
      </a>
    </section>
  );
}
