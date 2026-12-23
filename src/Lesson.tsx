import { BookOpen, ChevronRight } from "lucide-react";
import {
  electricalState,
  mechanics,
  names,
  type Beat,
  type Frame,
  type CycleEvent,
} from "./cycle";

export const lessons = {
  normal: {
    title: "Normal cycle",
    summary:
      "S1 marks the start of ventricular contraction. S2 marks the end of ejection. Listen for the quiet gap.",
    timing: "Two distinct sounds, with no murmur between them.",
    site: "Compare S1 at the apex with S2 at the base of the heart.",
    clue: "Use S1 and S2 to mark the start and end of systole before comparing murmurs.",
  },
  as: {
    title: "Aortic stenosis",
    summary:
      "After S1, blood crosses a narrowed aortic valve. The murmur grows louder, then fades before S2.",
    timing: "A harsh crescendo–decrescendo murmur during ejection.",
    site: "Listen in the second right intercostal space at the sternal edge. The sound often travels to the carotids.",
    clue: "Listen for a peak in mid-ejection. The murmur fades just before S2 in this example.",
  },
  ar: {
    title: "Aortic regurgitation",
    summary:
      "After S2, blood flows back from the aorta into the left ventricle. Listen for a high, blowing sound that fades as the ventricle fills.",
    timing: "An early diastolic decrescendo murmur.",
    site: "Listen along the left sternal edge with the patient leaning forward in end-expiration.",
    clue: "Find S2 first. The murmur is loudest just after it and fades towards the next S1.",
  },
  ms: {
    title: "Mitral stenosis",
    summary:
      "After S2, mobile narrowed mitral leaflets can produce an opening snap. In this example, forward filling produces a low rumble that intensifies with atrial contraction.",
    timing:
      "An opening snap followed by a low-pitched diastolic rumble with presystolic accentuation in sinus rhythm.",
    site: "Listen with the bell lightly applied at the apex, with the patient lying on their left side.",
    clue: "Listen for the snap after S2 and the rumble growing louder just before the next S1.",
  },
  tr: {
    title: "Tricuspid regurgitation",
    summary:
      "Blood returns from the right ventricle into the right atrium through an incompletely closed tricuspid valve.",
    timing: "A blowing pansystolic murmur from S1 to S2.",
    site: "Listen at the lower left sternal border. The murmur typically intensifies on inspiration.",
    clue: "Compare its site and inspiration response with mitral regurgitation.",
  },
  ps: {
    title: "Pulmonary stenosis",
    summary:
      "Blood accelerates through a narrowed pulmonary valve during right ventricular ejection.",
    timing: "A crescendo–decrescendo systolic ejection murmur.",
    site: "Listen at the upper left sternal border, especially the second intercostal space.",
    clue: "The ejection-shaped murmur is heard best in the pulmonary area.",
  },
  s3: {
    title: "Third heart sound (S3)",
    summary:
      "A separate low-pitched ventricular vibration follows S2 during rapid early filling. Generated example.",
    timing: "Brief extra sound during early diastole.",
    site: "Listen lightly with the bell at the apex for a left-sided S3.",
    clue: "S1–S2–S3. An S3 can be physiological in younger people and during pregnancy, and may accompany ventricular dysfunction or volume overload in adults.",
  },
  s4: {
    title: "Fourth heart sound (S4)",
    summary:
      "Atrial contraction against a stiff ventricle creates an extra low-pitched vibration just before S1. Generated example.",
    timing: "Brief extra sound in late diastole.",
    site: "Listen lightly with the bell at the apex for a left-sided S4.",
    clue: "S4–S1–S2. S4 requires effective atrial contraction and can be associated with impaired ventricular compliance.",
  },
  split: {
    title: "Physiological S2 splitting",
    summary:
      "Aortic closure (A2) precedes pulmonary closure (P2) during inspiration. This generated example repeats a single inspiratory timing snapshot.",
    timing:
      "Two short components near the end of systole, with a relatively narrow gap.",
    site: "Listen at the upper left sternal border.",
    clue: "In a normal respiratory cycle, A2 and P2 separate with inspiration and typically converge on expiration. Breathing is not simulated.",
  },
  fixedsplit: {
    title: "Fixed wide S2 splitting",
    summary:
      "A wider gap between A2 and P2 illustrates the classic auscultatory association with an atrial septal defect. The septal anatomy is illustrative normal anatomy.",
    timing: "A2 then P2 with a wider interval than the inspiratory example.",
    site: "Listen at the upper left sternal border.",
    clue: "Fixed splitting persists with little variation across respiration. This example represents timing only; breathing and an atrial septal shunt are not simulated.",
  },
  mvp: {
    title: "Mitral valve prolapse",
    summary:
      "A systolic click is followed by regurgitation as the mitral leaflets prolapse towards the left atrium.",
    timing: "Mid-systolic click followed by a late systolic murmur.",
    site: "Listen at the apex.",
    clue: "Click and murmur timing may change with ventricular filling and posture; this example uses one fixed timing.",
  },
  pda: {
    title: "Patent ductus arteriosus",
    summary:
      "A persistent connection between the aorta and pulmonary artery permits left-to-right flow in this schematic example.",
    timing:
      "Continuous machinery-like murmur that peaks around S2 and continues beyond it.",
    site: "Listen near the left infraclavicular area.",
    clue: "Follow the sound through S2 into diastole; the direction diagram is illustrative.",
  },
  rub: {
    title: "Pericardial friction rub",
    summary:
      "Moving inflamed pericardial surfaces generate a scratchy sound. The three-component example illustrates a classic pattern.",
    timing:
      "Brief rough components in systole, early diastole and late diastole.",
    site: "Listen along the left sternal border with the patient leaning forward.",
    clue: "A rub may have one, two or three components and vary over time. Its source is the pericardium.",
  },
  mr: {
    title: "Mitral regurgitation",
    summary:
      "Blood leaks back into the left atrium through a gap in the mitral valve. Listen for a steady murmur from S1 to S2.",
    timing: "A blowing pansystolic murmur extending from S1 to S2.",
    site: "Listen at the apex. The sound often travels towards the left axilla.",
    clue: "Follow the sound across systole. Its intensity stays fairly even in this example.",
  },
};

export function soundAt(beat: Beat, at: number, audible?: CycleEvent) {
  const murmur = beat.murmur(at) > 0;
  const noise =
    beat.lesion === "rub"
      ? "Friction between the pericardial surfaces produces a rough sound."
      : beat.lesion === "pda"
        ? "Flow through the duct produces a continuous murmur."
        : beat.lesion === "mvp"
          ? "Late systolic mitral regurgitation produces a murmur."
          : beat.lesion === "ps"
            ? "Turbulence through the narrowed pulmonary valve produces an ejection murmur."
            : beat.lesion === "tr"
              ? "Blood leaking back into the right atrium produces a systolic murmur."
              : beat.lesion === "as"
                ? "Turbulent flow through the narrowed aortic valve produces an ejection murmur."
                : beat.lesion === "ar"
                  ? "Aortic blood returns to the left ventricle through the leaking valve."
                  : beat.lesion === "ms"
                    ? "Forward flow through the narrowed mitral valve produces a low diastolic rumble."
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
  const caption = soundMode
    ? audible?.id === "CLICK"
      ? "Click"
      : (audible?.id ?? names[frame.i])
    : wave.title;
  const text = !soundMode
    ? wave.text
    : (audible?.text ??
      (beat.murmur(at) > 0 ? lesson.summary : mechanics(frame.i, beat.lesion)));
  return (
    <button className="moment" onClick={explain} aria-haspopup="dialog">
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
          .split(/\b(S1|S2|S3|S4|A2|P2|OS|QRS|P|T)\b/)
          .map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
      </span>
    </button>
  );
}

export function ListeningNotes({ beat, at }: { beat: Beat; at: number }) {
  const lesson = lessons[beat.lesion];
  const extra = beat.lesion === "s3" || beat.lesion === "s4";
  const ar = beat.lesion === "ar" || beat.lesion === "ms" || extra;
  const split = beat.lesion === "split" || beat.lesion === "fixedsplit";
  const full = ["pda", "rub", "split", "fixedsplit"].includes(beat.lesion);
  const from = ar ? beat.s2 : beat.close;
  const span = full
    ? beat.ms
    : ar
      ? beat.ms - beat.s2 + beat.close
      : beat.s2 - beat.close;
  const cursor = (200 * ((at - from + beat.ms) % beat.ms)) / span;
  const points = Array.from({ length: 101 }, (_, i) => {
    const amplitude = beat.murmur((from + (span * i) / 100) % beat.ms);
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
        {ar ? "S2" : "S1"}
        <svg viewBox="-3 0 206 40" preserveAspectRatio="none">
          <path
            d="M0 20 H200 M0 1 V39 M200 4 V36"
            stroke="currentColor"
            fill="none"
          />
          <polygon points={outline} fill="currentColor" opacity=".78" />
          {full &&
            beat.events
              .filter((e) => ["S2", "A2", "P2"].includes(e.id))
              .map((e) => (
                <line
                  key={e.id}
                  x1={(200 * (e.start - from)) / span}
                  x2={(200 * (e.start - from)) / span}
                  y1="4"
                  y2="36"
                  strokeWidth={split ? 2 : 1}
                  stroke="currentColor"
                />
              ))}
          {beat.lesion === "mvp" && (
            <line
              x1={(200 * (beat.click - from)) / span}
              x2={(200 * (beat.click - from)) / span}
              y1="3"
              y2="37"
              strokeWidth="2"
              stroke="currentColor"
            />
          )}
          {extra && (
            <line
              x1={
                (200 * ((beat.events[5].peak - from + beat.ms) % beat.ms)) /
                span
              }
              x2={
                (200 * ((beat.events[5].peak - from + beat.ms) % beat.ms)) /
                span
              }
              y1="11"
              y2="29"
              stroke="currentColor"
              strokeWidth="3"
            />
          )}
          {beat.lesion === "ms" && (
            <line
              x1={(200 * (beat.snap - from)) / span}
              x2={(200 * (beat.snap - from)) / span}
              y1="3"
              y2="37"
              stroke="currentColor"
            />
          )}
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
        {ar || full ? "S1" : "S2"}
      </div>
      <p>
        {lesson.timing} {lesson.site}
      </p>
      <p>
        <b>Exam clue</b> · {lesson.clue}
      </p>
      <a
        href={
          split
            ? "https://www.ncbi.nlm.nih.gov/books/NBK341/"
            : ["mvp", "pda", "rub"].includes(beat.lesion)
              ? "https://www.msdmanuals.com/professional/cardiovascular-disorders/approach-to-the-cardiac-patient/cardiac-auscultation"
              : beat.lesion === "normal"
                ? "https://www.ncbi.nlm.nih.gov/books/NBK333/"
                : beat.lesion === "s3"
                  ? "https://www.ncbi.nlm.nih.gov/books/NBK342/"
                  : beat.lesion === "s4"
                    ? "https://www.ncbi.nlm.nih.gov/books/NBK344/"
                    : ar
                      ? "https://www.ncbi.nlm.nih.gov/books/NBK346/"
                      : "https://www.ncbi.nlm.nih.gov/books/NBK345/"
        }
        target="_blank"
        rel="noreferrer"
      >
        {["mvp", "pda", "rub"].includes(beat.lesion)
          ? "MSD Manual · Cardiac auscultation"
          : "Clinical Methods · "}
        {["mvp", "pda", "rub"].includes(beat.lesion)
          ? ""
          : split
            ? "The second heart sound"
            : beat.lesion === "normal"
              ? "The first heart sound"
              : extra
                ? lesson.title
                : ar
                  ? "Diastolic murmurs"
                  : "Systolic murmurs"}
      </a>
    </section>
  );
}
