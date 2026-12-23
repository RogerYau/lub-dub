import { useMemo } from "react";
import { BookOpen, ChevronRight } from "lucide-react";
import {
  stripPose,
  stripEcg,
  ecgLeads,
  teachingLandmarks,
  names,
  type Strip,
  type StripState,
  type Slot,
  type CycleEvent,
} from "./cycle";

const infarctSource =
  "https://www.msdmanuals.com/professional/cardiovascular-disorders/coronary-artery-disease/acute-myocardial-infarction-mi";
const potassiumSource =
  "https://www.msdmanuals.com/professional/cardiovascular-disorders/cardiovascular-tests-and-procedures/electrocardiography";
export const rhythms = {
  anterior: {
    title: "Anterior STEMI",
    guide:
      "ST elevation in anterior leads V2–V4 suggests anterior myocardial injury, often in the left anterior descending artery territory.",
    clue: "Compare elevation in V2–V4 with illustrative reciprocal depression in II, III and aVF. Reciprocal changes need not always occur.",
    source: infarctSource,
  },
  inferior: {
    title: "Inferior STEMI",
    guide:
      "ST elevation in II, III and aVF suggests inferior myocardial injury, often in the right coronary or circumflex artery territory.",
    clue: "Compare the inferior elevation with reciprocal depression in aVL.",
    source: infarctSource,
  },
  pericarditis: {
    title: "Acute pericarditis",
    guide:
      "Widespread ST elevation and PR depression may occur with acute pericardial inflammation.",
    clue: "Compare the widespread concave ST elevation and depressed PR segment with the opposite changes in aVR.",
    source:
      "https://www.escardio.org/communities/councils/cardiology-practice/scientific-documents-and-publications/ejournal/volume-15/Diagnosis-of-acute-pericarditis/",
  },
  hyperk: {
    title: "Hyperkalaemia",
    guide:
      "Raised potassium can produce tall, narrow, symmetrical T waves. More severe changes can affect conduction.",
    clue: "Identify the tent-shaped T waves. Potassium concentration requires a blood test.",
    source: potassiumSource,
  },
  hypok: {
    title: "Hypokalaemia",
    guide:
      "Low potassium may flatten T waves, depress ST segments and produce prominent U waves.",
    clue: "Look for a small T wave followed by a distinct U wave. Potassium concentration requires a blood test.",
    source: potassiumSource,
  },
  vt: {
    title: "Monomorphic ventricular tachycardia",
    guide:
      "The rapid, regular wide complexes have the same appearance. Activation originates in the ventricles, bypassing normal conduction from the atria.",
    clue: "Compare the wide QRS complexes and regular RR intervals. Separate atrial waves are omitted here. A pulse may or may not be present in clinical VT.",
    source:
      "https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/ventricular-tachycardia-vt",
  },
  vf: {
    title: "Ventricular fibrillation",
    guide:
      "Chaotic ventricular electrical activity produces no organised QRS complexes and no effective contraction or cardiac output.",
    clue: "Identify the continuous irregular deflections, changing amplitude and absence of identifiable P, QRS and T waves. This rhythm causes cardiac arrest.",
    source:
      "https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/ventricular-fibrillation-vf",
  },
  rbbb: {
    title: "Right bundle branch block",
    guide:
      "The left ventricle activates first; activation then spreads to the right ventricle. Complete bundle branch block has a QRS duration of at least 120 ms in adults.",
    clue: "Illustrative lead V1 shows an rSR′ shape, including a late positive R′ deflection. Full diagnosis requires the other leads as well.",
    source:
      "https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/bundle-branch-block-and-fascicular-block",
  },
  lbbb: {
    title: "Left bundle branch block",
    guide:
      "The right ventricle activates first; activation then spreads to the left ventricle. Complete bundle branch block has a QRS duration of at least 120 ms in adults.",
    clue: "Illustrative lead V6 shows a broad, notched R wave. Full diagnosis requires the other leads as well.",
    source:
      "https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/bundle-branch-block-and-fascicular-block",
  },
  sinus: {
    title: "Sinus rhythm",
    guide:
      "Each P wave leads to a QRS complex. Compare the PR intervals across the strip to see the steady delay.",
    clue: "Look for one P wave before every QRS and a consistent PR interval.",
    source:
      "https://www.msdmanuals.com/professional/multimedia/image/electrocardiography-ecg-waves",
  },
  brady: {
    title: "Sinus bradycardia",
    guide:
      "The sinus node fires slowly. Each P wave is followed by a QRS complex at a regular rate below 60 bpm.",
    clue: "Look for regular, widely spaced QRS complexes, with a consistent PR interval.",
    source:
      "https://www.msdmanuals.com/professional/cardiovascular-disorders/overview-of-arrhythmias-and-conduction-disorders/overview-of-arrhythmias",
  },
  tachy: {
    title: "Sinus tachycardia",
    guide:
      "The sinus node fires more frequently than 100 times per minute. Each P wave conducts to the ventricles.",
    clue: "The QRS complexes are regular and close together. Distinct sinus P waves precede every QRS.",
    source:
      "https://www.msdmanuals.com/professional/cardiovascular-disorders/overview-of-arrhythmias-and-conduction-disorders/overview-of-arrhythmias",
  },
  first: {
    title: "First-degree AV block",
    guide:
      "Every P wave conducts to a QRS, with a constant PR interval longer than 200 ms.",
    clue: "Measure across the long PR interval. Every atrial impulse reaches the ventricles.",
    source:
      "https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrioventricular-block",
  },
  mobitz2: {
    title: "Mobitz II",
    guide:
      "A P wave periodically fails to conduct, with a constant PR interval before and after the pause.",
    clue: "Compare the PR intervals on either side of the blocked P wave. The schematic shows a block in the His–Purkinje system.",
    source:
      "https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrioventricular-block",
  },
  mobitz: {
    title: "Mobitz I",
    guide:
      "The PR interval grows longer until a P wave has no QRS. Select a red P to see where conduction stops.",
    clue: "Wenckebach groups repeat here. The first PR interval after the pause is the shortest.",
    source:
      "https://www.msdmanuals.com/professional/multimedia/image/classic-mobitz-type-i-second-degree-atrioventricular-block",
  },
  flutter: {
    title: "Atrial flutter",
    guide:
      "Look for regular sawtooth waves. Here, four atrial cycles occur for each ventricular beat.",
    clue: "Follow the repeating sawtooth baseline. The atria activate at 300 bpm with 4:1 conduction, giving a ventricular rate of 75 bpm.",
    source:
      "https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrial-flutter",
  },
  svt: {
    title: "Regular narrow SVT",
    guide:
      "The narrow QRS complexes are rapid and regular. Separate P waves are hard to see in this example.",
    clue: "This regular narrow-complex supraventricular tachycardia has no clear preceding P waves. The strip alone cannot establish the exact circuit.",
    source:
      "https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/reentrant-paroxysmal-supraventricular-tachycardias-svt",
  },
  complete: {
    title: "Complete heart block",
    guide:
      "The P waves and slow QRS complexes follow separate rhythms. Watch how their relative positions change.",
    clue: "Atria and ventricles beat independently. The atrial rhythm is faster than the regular ventricular escape rhythm. There is no consistent PR interval.",
    source:
      "https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrioventricular-block",
  },
  af: {
    title: "Atrial fibrillation",
    guide:
      "Look for uneven spacing between QRS complexes and no distinct P waves. Compare successive RR intervals.",
    clue: "A disorganised atrial signal reaches the ventricles irregularly. Look for irregular RR intervals without repeating P waves.",
    source:
      "https://www.msdmanuals.com/professional/cardiovascular-disorders/specific-cardiac-arrhythmias/atrial-fibrillation",
  },
};
export function interval(s: Slot) {
  return s.pr !== undefined
    ? "PR " + Math.round(s.pr) + " ms"
    : s.rr !== undefined
      ? "RR " + Math.round(s.rr) + " ms"
      : "No QRS";
}
export function rhythmReading(strip: Strip, current: StripState) {
  const { slot, event, blocked, waiting, frame, at } = current;
  const af = strip.rhythm === "af";
  if (
    ["anterior", "inferior", "pericarditis", "hyperk", "hypok"].includes(
      strip.rhythm,
    )
  )
    return {
      title: rhythms[strip.rhythm].title + " · " + strip.lead,
      text: rhythms[strip.rhythm].guide,
    };
  if (strip.rhythm === "vf")
    return {
      title: "Disorganised ventricular activity",
      text: rhythms.vf.guide,
    };
  if (strip.rhythm === "vt")
    return {
      title:
        event?.id === "QRS"
          ? "Wide ventricular complex"
          : "Ventricular tachycardia",
      text: rhythms.vt.guide,
    };
  if (strip.rhythm === "rbbb" || strip.rhythm === "lbbb") {
    if (event?.id === "QRS")
      return {
        title:
          current.v < 0.45
            ? "Early ventricular activation"
            : "Delayed ventricular activation",
        text: event.text,
      };
  }
  if (["complete", "flutter", "svt"].includes(strip.rhythm)) {
    if (event?.id === "T") return { title: "T wave", text: event.text };
    if (strip.rhythm === "complete")
      return event?.id === "P"
        ? {
            title: "Independent P wave",
            text: "This atrial impulse cannot reach the ventricles. The slower escape rhythm continues independently.",
          }
        : {
            title: event?.id === "QRS" ? "Escape beat" : "AV dissociation",
            text: rhythms.complete.guide,
          };
    if (strip.rhythm === "flutter")
      return {
        title: event?.id === "QRS" ? "Conducted beat" : "Flutter waves",
        text: rhythms.flutter.guide,
      };
    return {
      title: event?.id === "QRS" ? "Narrow QRS" : "Rapid rhythm",
      text: rhythms.svt.guide,
    };
  }
  if (blocked)
    return {
      title: "Blocked P wave",
      text:
        strip.rhythm === "mobitz2"
          ? "The atria depolarise. In this example the impulse is interrupted below the AV node. No QRS, ventricular contraction or ejection follows."
          : "The atria depolarise, but the impulse stops at the AV node. No QRS, ventricular contraction or ejection follows.",
    };
  if (event?.id === "P")
    return {
      title: "P wave",
      text:
        strip.rhythm !== "mobitz"
          ? event.text
          : slot.index > 0 && slot.index % 4 === 0
            ? "Conduction resumes after the pause. The PR interval returns to its shortest value."
            : "The atria depolarise. Measure from the start of this P wave to the start of the next QRS.",
    };
  if (waiting)
    return {
      title: "AV delay",
      text:
        strip.rhythm === "first"
          ? "Conduction is prolonged. In this example the PR interval exceeds 200 ms, and ventricular depolarisation still follows."
          : "The impulse travels through the AV conduction system. The ventricles have not yet depolarised.",
    };
  if (event?.id === "QRS")
    return {
      title: "QRS complex",
      text: af
        ? "An impulse has reached the ventricles. The interval since the previous R peak differs from its neighbours."
        : event.text,
    };
  if (event?.id === "T") return { title: "T wave", text: event.text };
  if (af && frame.i === 3)
    return {
      title: "Passive filling",
      text: "The ventricles fill without an organised atrial contraction. There is no distinct P wave.",
    };
  if (at > slot.q!.end && at < slot.t!.start)
    return {
      title: "ST segment",
      text: "The ventricles are depolarised. The T wave follows as they recover.",
    };
  return {
    title: names[frame.i],
    text: af
      ? "The atria remain electrically disorganised throughout the ventricular cycle."
      : "Follow the trace to the next P wave to see the next atrial activation.",
  };
}

export function signalPoints(
  strip: Strip,
  start = 0,
  end = strip.ms,
  count = 2400,
) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const x = i / count;
    return (
      (1600 * x).toFixed(2) +
      "," +
      (40 - 24 * stripEcg(strip, start + x * (end - start))).toFixed(2)
    );
  }).join(" ");
}
type FocusProps = {
  strip: Strip;
  current: StripState;
  seek: (t: number) => void;
};
function Focus({ strip, current, seek }: FocusProps) {
  const s = current.slot;
  const independent = strip.independent.filter(
    (e) => e.peak >= s.start && e.peak < s.end,
  );
  const shape = useMemo(
    () => signalPoints(strip, s.start, s.end, 480),
    [strip, s],
  );
  const pct = (ms: number) => ((ms - s.start) / (s.end - s.start)) * 100 + "%";
  return (
    <div className={"beatFocus" + (current.blocked ? " blocked" : "")}>
      <div className="focusInfo">
        <span>
          {strip.rhythm === "vf" ? (
            "Continuous waveform"
          ) : (
            <>
              {s.p ? "P wave" : "Beat"} {s.index + 1} / {strip.slots.length}
            </>
          )}
        </span>
        <strong>
          {strip.rhythm === "vf"
            ? "No organised rate"
            : (strip.lead ? strip.lead + " · " : "") + interval(s)}
        </strong>
      </div>
      <div className="focusTrace">
        {s.p && (
          <div
            className="prBand"
            style={{
              left: pct(s.p.start),
              width:
                (((s.q?.start ?? s.p.end) - s.p.start) / (s.end - s.start)) *
                  100 +
                "%",
            }}
          />
        )}
        <svg viewBox="0 0 1600 60" preserveAspectRatio="none" aria-hidden>
          <polyline
            points={shape}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <i className="cursor" style={{ left: pct(current.at) }} />
        {[s.p, s.q, s.t, ...independent].map(
          (e) =>
            e && (
              <button
                key={e.peak}
                style={{ left: `clamp(15px, ${pct(e.peak)}, calc(100% - 15px))` }}
                className="landmark"
                onClick={() => seek(stripPose(strip, e.peak))}
                aria-label={
                  "Focus " +
                  e.id +
                  (independent.includes(e)
                    ? " " + (strip.independent.indexOf(e) + 1)
                    : "")
                }
              >
                {e.id}
              </button>
            ),
        )}
        {current.blocked && <strong>Blocked</strong>}
      </div>
    </div>
  );
}

export function StripPanel({
  strip,
  current,
  seek,
  playing,
  explain,
  chooseLead,
}: FocusProps & {
  playing: boolean;
  explain: () => void;
  chooseLead?: (lead: string) => void;
}) {
  const { rhythm, slots } = strip;
  const { slot, blocked } = current;
  const reading = rhythmReading(strip, current);
  const jump = (e: CycleEvent) => seek(stripPose(strip, e.peak));
  const waves = [slot.p, slot.q, slot.t].filter((e): e is CycleEvent => !!e);
  return (
    <>
      <div className="switchCase">
        <div className="quick waveJumps">
          {rhythm === "complete" && (
            <button
              onClick={() =>
                jump(
                  strip.independent.find((e) => e.peak > current.at + 1) ??
                    strip.independent[0],
                )
              }
            >
              Next P
            </button>
          )}
          {chooseLead && ecgLeads(rhythm).length > 1 && (
            <select
              aria-label="Choose simulated lead"
              value={strip.lead}
              onChange={(e) => chooseLead(e.target.value)}
            >
              {ecgLeads(rhythm).map((lead) => (
                <option key={lead}>{lead}</option>
              ))}
            </select>
          )}
          {["anterior", "inferior", "pericarditis", "hyperk", "hypok"].includes(
            rhythm,
          )
            ? teachingLandmarks(strip.base, strip).map((mark) => (
                <button
                  key={mark.label}
                  aria-label={mark.label}
                  title={mark.label}
                  onClick={() => seek(mark.pose)}
                >
                  {mark.label.replace(/ (segment|wave)$/, "")}
                </button>
              ))
            : waves.map((e) => (
                <button
                  key={e.id}
                  aria-pressed={e === current.event}
                  aria-label={"Inspect " + e.id}
                  onClick={() => jump(e)}
                >
                  {e.id}
                </button>
              ))}
          {(rhythm === "mobitz" || rhythm === "mobitz2") &&
            (blocked ? (
              <button
                onClick={() => jump(slots[(slot.index + 1) % slots.length].q!)}
              >
                Next QRS
              </button>
            ) : (
              <button
                className="danger"
                onClick={() => jump(slots[slot.index < 4 ? 3 : 7].p!)}
              >
                Blocked P
              </button>
            ))}
        </div>
      </div>
      <button
        className={"moment" + (blocked && !playing ? " blocked" : "")}
        aria-haspopup="dialog"
        onClick={explain}
      >
        <span className="momentHeader">
          <BookOpen size={16} />
          <strong>{reading.title}</strong>
          <span>
            Explain
            <ChevronRight size={15} />
          </span>
        </span>
        <span
          id="strip-summary"
          className="meaning"
          aria-live={playing ? "off" : "polite"}
        >
          {reading.text}
        </span>
      </button>
      <Focus strip={strip} current={current} seek={seek} />
    </>
  );
}
export function StripDetails({
  strip,
  current,
}: Pick<FocusProps, "strip" | "current">) {
  const lesson = rhythms[strip.rhythm];
  const { slot, blocked } = current;
  const unit = slot.p ? "PR" : "RR";
  if (strip.rhythm === "vf")
    return (
      <section className="stripDetails">
        <h2>{lesson.title}</h2>
        <p>{lesson.clue}</p>
        <p>
          Variable amber shading represents disorganised ventricular activity.
          There is no coordinated mechanical cycle.
        </p>
        <p>
          <a target="_blank" rel="noreferrer" href={lesson.source}>
            MSD Manual · {lesson.title}
          </a>
        </p>
      </section>
    );
  if (
    ["anterior", "inferior", "pericarditis", "hyperk", "hypok"].includes(
      strip.rhythm,
    )
  )
    return (
      <section className="stripDetails">
        <h2>
          {lesson.title} · Simulated lead {strip.lead}
        </h2>
        <p>{lesson.clue}</p>
        <p>
          These schematic electrical changes retain the illustrative sinus
          mechanical cycle. The leads are representative, uncalibrated examples.
          Clinical interpretation requires a full ECG and clinical context.
        </p>
        <p>
          <a target="_blank" rel="noreferrer" href={lesson.source}>
            Clinical reference · {lesson.title}
          </a>
        </p>
      </section>
    );
  return (
    <section className="stripDetails">
      <h2>
        {lesson.title} · {interval(slot)}
        {slot.q && ["vt", "rbbb", "lbbb"].includes(strip.rhythm)
          ? " · QRS " + Math.round(slot.q.end - slot.q.start) + " ms"
          : ""}
      </h2>
      <p>{lesson.clue}</p>
      <div className="intervalList">
        {strip.slots.map((s) => (
          <span className={s === slot ? "chosen" : ""} key={s.index}>
            {s.index + 1}
            <b>{s.q ? Math.round((s.pr ?? s.rr)!) : "×"}</b>
          </span>
        ))}
      </div>
      <p>
        {unit} in milliseconds.{" "}
        {slot.p
          ? "Measure from the start of P to the start of QRS."
          : "Measure between successive R peaks, including the previous loop at the strip boundary."}{" "}
        {(strip.rhythm === "mobitz" || strip.rhythm === "mobitz2") &&
          "A cross marks an impulse without a QRS."}
      </p>
      <p>
        {strip.rhythm === "vt"
          ? "The gold overlay shows activation spreading from within the ventricles. Mechanical output is illustrative."
          : ["rbbb", "lbbb"].includes(strip.rhythm)
            ? "The overlay highlights the early ventricle before the delayed ventricle activates."
            : ["complete", "flutter", "svt"].includes(strip.rhythm)
              ? strip.rhythm === "complete"
                ? "A red cross marks the block. Gold ventricular activation comes from the escape rhythm."
                : strip.rhythm === "flutter"
                  ? "Repeating gold activation represents atrial flutter schematically. The circuit is simplified."
                  : "The overlay shows ventricular activation and recovery. Atrial timing is omitted in this example."
              : blocked
                ? "The red cross on the signal overlay marks the site of block in this example. No S1 or S2 is generated by this P wave."
                : strip.rhythm === "af"
                  ? "Amber atrial shading represents disorganised electrical activity. The ventricles fill passively."
                  : "Follow the gold activation through the atria, AV node and ventricles. Violet marks ventricular recovery."}
      </p>
      <p>
        <a target="_blank" rel="noreferrer" href={lesson.source}>
          MSD Manual · {lesson.title}
        </a>
      </p>
    </section>
  );
}
