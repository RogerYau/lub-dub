import { memo, useState, type KeyboardEvent, type RefObject } from "react";
import { ArrowUpRight, BookOpen, ChevronRight, Expand, X } from "lucide-react";
import { teaching } from "./teaching";
import { lessons } from "./Lesson";
import { rhythms } from "./Rhythm";
import { isSound, type Selection } from "./Controls";
import "./teaching.css";

export interface TeachingAction {
  label: string;
  run: () => void;
}

export function TeachingButton({ open }: { open: () => void }) {
  return (
    <button
      className="teachingTrigger"
      aria-label="Open teaching notes"
      title="Teaching notes"
      aria-haspopup="dialog"
      onClick={() => open()}
    >
      <BookOpen size={17} />
    </button>
  );
}

function title(id: Selection) {
  return id === "record"
    ? "Reading a 12-lead ECG"
    : isSound(id)
      ? lessons[id].title
      : rhythms[id].title;
}

export type TeachingTopic = "Overview" | "Recognition" | "Exam tips";
const topics: TeachingTopic[] = ["Overview", "Recognition", "Exam tips"];

const TeachingCopy = memo(function TeachingCopy({
  id,
  topic,
}: {
  id: Selection;
  topic: TeachingTopic;
}) {
  const lesson = teaching[id];
  return (
    <div className="teachingCopy">
      {topic === "Overview" && (
        <>
          <p>{lesson.overview}</p>
          <h3>Mechanism</h3>
          <p>{lesson.mechanism}</p>
        </>
      )}
      {topic === "Recognition" && (
        <>
          <h3>{isSound(id) ? "What to listen for" : "How to read the ECG"}</h3>
          <dl>
            {lesson.features.map((feature) => (
              <div key={feature.label}>
                <dt>{feature.label}</dt>
                <dd>{feature.detail}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {topic === "Exam tips" && (
        <>
          <div className="examPearl">
            <h3>Exam tip</h3>
            <p>{lesson.exam}</p>
          </div>
          {lesson.comparison && (
            <>
              <h3>Compare with {lesson.comparison.label}</h3>
              <p>{lesson.comparison.detail}</p>
            </>
          )}
          <details className="teachingSources">
            <summary>Clinical references</summary>
            <ul>
              {lesson.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noreferrer">
                    {source.title} <ArrowUpRight size={12} />
                  </a>
                </li>
              ))}
            </ul>
            <p>Teaching prototype. Independent clinical review pending.</p>
          </details>
        </>
      )}
    </div>
  );
});

interface NotesProps {
  id: Selection;
  actions: TeachingAction[];
  compare: (id: Selection) => void;
  open?: (topic: TeachingTopic) => void;
  initialTopic?: TeachingTopic;
}
export function TeachingPanel(props: NotesProps) {
  return <LessonNotes key={props.id} {...props} />;
}

function LessonNotes({
  id,
  actions,
  compare,
  open,
  initialTopic = "Overview",
}: NotesProps) {
  const [topic, setTopic] = useState<TeachingTopic>(initialTopic);
  const related = teaching[id].comparison;
  return (
    <section className="teachingPanel" aria-label="Teaching notes">
      <div className="teachingHeader">
        <BookOpen size={16} />
        <h2>Teaching notes</h2>
        {open && (
          <button
            aria-label="Expand teaching notes"
            title="Expand teaching notes"
            className="teachingExpand"
            onClick={() => open(topic)}
          >
            <Expand size={14} />
          </button>
        )}
      </div>
      <div
        className="teachingActions"
        role="group"
        aria-label="Explore the key moments"
      >
        {actions.map((action) => (
          <button
            key={action.label}
            data-teach-action={action.label}
            title={"Pause at " + action.label}
            onClick={action.run}
          >
            {action.label}
          </button>
        ))}
      </div>
      <div className="teachingTabs" role="group" aria-label="Teaching topics">
        {topics.map((name) => (
          <button
            key={name}
            aria-pressed={name === topic}
            onClick={() => setTopic(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div
        className="teachingScroll"
        tabIndex={0}
        aria-label="Lesson explanation"
        role="region"
        key={topic}
      >
        <TeachingCopy id={id} topic={topic} />
        {topic === "Exam tips" && related && (
          <button
            className="teachingCompare"
            data-teach-action="compare"
            onClick={() => compare(related.id)}
          >
            Compare {related.label}
            <ChevronRight size={14} />
          </button>
        )}
      </div>
    </section>
  );
}

// Keep keyboard navigation in the reader, including at the first and last control.
function containFocus(event: KeyboardEvent<HTMLDialogElement>) {
  if (event.key !== "Tab") return;
  const items = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>(
      "button:not([disabled]), a[href], summary, [tabindex='0']",
    ),
  ).filter((item) => item.getClientRects().length > 0);
  const first = items[0],
    last = items.at(-1);
  if (
    (event.shiftKey && document.activeElement === first) ||
    (!event.shiftKey && document.activeElement === last)
  ) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}

export function TeachingDialog({
  dialog,
  id,
  actions,
  compare,
  initialTopic,
  readerVersion,
}: NotesProps & {
  readerVersion: number;
  dialog: RefObject<HTMLDialogElement | null>;
}) {
  return (
    <dialog
      ref={dialog}
      className="teachingDialog"
      aria-label="Teaching notes"
      onKeyDown={containFocus}
    >
      <div className="teachingDialogHeader">
        <h2>{title(id)}</h2>
        <button
          className="icon"
          aria-label="Close teaching notes"
          onClick={() => dialog.current?.close()}
        >
          <X size={20} />
        </button>
      </div>
      <TeachingPanel
        key={readerVersion}
        initialTopic={initialTopic}
        id={id}
        actions={actions.map((action) => ({
          ...action,
          run: () => {
            dialog.current?.close();
            action.run();
          },
        }))}
        compare={(related) => {
          dialog.current?.close();
          compare(related);
        }}
      />
    </dialog>
  );
}
