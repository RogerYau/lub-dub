import { useState, useEffect, useRef, type RefObject } from "react";
import {
  Activity,
  AudioLines,
  ArrowRight,
  ArrowLeft,
  Check,
  CircleCheck,
  CircleX,
  GraduationCap,
  RotateCcw,
  Scan,
  X,
} from "lucide-react";
import { QuestionMedia } from "./PracticeMedia";
import { ExamSession } from "./ExamSession";
import {
  ids,
  parseHistory,
  questions,
  record,
  shuffle,
  stats,
  storageKey,
  topics,
  type History,
  type Question,
  type Topic,
} from "./questions";
import "./practice.css";

function read() {
  try {
    return {
      history: parseHistory(localStorage.getItem(storageKey)),
      local: true,
    };
  } catch {
    return { history: {} as History, local: false };
  }
}

interface Round {
  topic: Topic;
  deck: string[];
  index: number;
  score: number;
  options: string[];
  choice?: string;
  checked: boolean;
  variant: number;
}
function nextRound(
  topic: Topic,
  deck: string[],
  history: History,
  index = 0,
  score = 0,
): Round {
  const id = deck[index];
  // Alternate examples after every attempt, including retries.
  const variant =
    history[id]?.variant === 1
      ? 2
      : history[id]?.variant === 2
        ? 1
        : 1 + Math.floor(Math.random() * 2);
  return {
    topic,
    deck,
    index,
    score,
    checked: false,
    options: id ? shuffle(questions[id].options) : [],
    variant,
  };
}

export function Practice({
  dialog,
  inspect,
  returning,
  initialRate,
  volume,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  inspect: (q: Question) => void;
  returning: (v: boolean) => void;
  initialRate: number;
  volume: number;
}) {
  const [saved, save] = useState(read);
  const [round, setRound] = useState<Round>();
  const [confirm, ask] = useState(false);
  const [speed, changeSpeed] = useState(initialRate);
  const [exam, setExam] = useState(false);
  const [active, setActive] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const id = round?.deck[round.index],
    q = id ? questions[id] : undefined;
  const right = round?.choice === q?.options[0];
  useEffect(() => {
    const current = dialog.current;
    if (!current) return;
    const update = () => setActive(current.open);
    const observer = new MutationObserver(update);
    observer.observe(current, { attributes: true, attributeFilter: ["open"] });
    update();
    return () => observer.disconnect();
  }, [dialog]);
  useEffect(() => {
    if (dialog.current?.open) {
      dialog.current.scrollTop = 0;
      title.current?.focus({ preventScroll: true });
    }
  }, [round?.index, round?.topic, round?.checked, exam, dialog]);
  function persist(history: History) {
    try {
      if (Object.keys(history).length)
        localStorage.setItem(storageKey, JSON.stringify(history));
      else localStorage.removeItem(storageKey);
      save({ history, local: true });
    } catch {
      save({ history, local: false });
    }
  }
  function start(topic: Topic, missed?: string[]) {
    ask(false);
    const keys = ids(topic);
    const deck = missed
      ? shuffle(missed)
      : [
          ...shuffle(keys.filter((k) => questions[k].kind === "Identify")),
          ...shuffle(keys.filter((k) => questions[k].kind !== "Identify")),
        ];
    setRound(nextRound(topic, deck, saved.history));
    changeSpeed(initialRate);
    returning(true);
  }
  function home() {
    ask(false);
    setRound(undefined);
    returning(false);
  }
  function check() {
    if (!id || !round?.choice || round.checked) return;
    persist(record(saved.history, id, right, round.variant));
    setRound({ ...round, checked: true, score: round.score + Number(right) });
  }
  function next() {
    if (!round) return;
    setRound(
      nextRound(
        round.topic,
        round.deck,
        saved.history,
        round.index + 1,
        round.score,
      ),
    );
  }
  const missed = round ? stats(saved.history, round.topic).missed : [];
  return (
    <dialog
      ref={dialog}
      className="practice"
      aria-label="Practice"
      onClose={() => {
        setActive(false);
        ask(false);
      }}
    >
      <div className="qBar">
        {exam ? (
          <span>
            <GraduationCap size={21} /> Exam & revision
          </span>
        ) : round ? (
          <button onClick={home}>
            <ArrowLeft size={17} />
            All topics
          </button>
        ) : (
          <span>
            <GraduationCap size={21} /> Practice
          </span>
        )}
        {round && <strong>{topics[round.topic]}</strong>}
        <button
          aria-label="Close practice"
          onClick={() => dialog.current?.close()}
        >
          <X size={20} />
        </button>
      </div>
      <div className="qContent">
        {exam ? (
          <ExamSession
            history={saved.history}
            persist={persist}
            inspect={(q) => {
              dialog.current?.close();
              inspect(q);
            }}
            exit={() => {
              setExam(false);
              returning(false);
            }}
            volume={volume}
            initialRate={initialRate}
            active={active}
          />
        ) : !round ? (
          <>
            <h1 ref={title} tabIndex={-1}>
              Choose a topic
            </h1>
            <p>
              Identify a sound or strip, then apply what you heard or saw to
              short cases.
            </p>
            <div className="topics">
              {(["sounds", "ecg"] as Topic[]).map((t) => {
                const s = stats(saved.history, t);
                const Icon = t === "sounds" ? AudioLines : Activity;
                return (
                  <section key={t}>
                    <button onClick={() => start(t)}>
                      <Icon size={28} />
                      <span>
                        {topics[t]}
                        <small>{ids(t).length} questions</small>
                      </span>
                      <ArrowRight size={18} />
                    </button>
                    <div>
                      <span>
                        {s.attempts
                          ? s.correct +
                            " / " +
                            s.attempts +
                            " correct · " +
                            Math.round((s.correct * 100) / s.attempts) +
                            "%"
                          : "No attempts yet"}
                      </span>
                      {s.missed.length > 0 && (
                        <button onClick={() => start(t, s.missed)}>
                          Retry missed ({s.missed.length})
                        </button>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
            <button
              className="examLaunch"
              onClick={() => {
                setExam(true);
                returning(true);
              }}
            >
              <GraduationCap size={26} />
              <span>
                Exam & targeted revision
                <small>
                  Mixed sets, focused practice and optional time limit
                </small>
              </span>
              <ArrowRight size={18} />
            </button>
            <div className="qBottom">
              <small>
                {saved.local
                  ? "Progress stays in this browser."
                  : "Session only. Storage is unavailable."}
              </small>
              {Object.keys(saved.history).length > 0 && (
                <button onClick={() => ask(true)}>
                  <RotateCcw size={14} />
                  Reset progress
                </button>
              )}
            </div>
            {confirm && (
              <div className="qActions">
                <span>Clear both topics?</span>
                <button onClick={() => ask(false)}>Cancel</button>
                <button
                  className="clear"
                  onClick={() => {
                    persist({});
                    ask(false);
                  }}
                >
                  Clear progress
                </button>
              </div>
            )}
            <p className="qNote">
              Simulated teaching examples · Educational prototype awaiting
              clinical review.
            </p>
          </>
        ) : !q ? (
          <div className="qEnd">
            <CircleCheck size={38} />
            <h1 ref={title} tabIndex={-1}>
              Round complete
            </h1>
            <p>
              {round.score} of {round.deck.length} correct this round.
            </p>
            <div className="qActions">
              <button onClick={() => start(round.topic)}>New round</button>
              {missed.length ? (
                <button
                  className="primary"
                  onClick={() => start(round.topic, missed)}
                >
                  Retry missed ({missed.length})
                </button>
              ) : (
                <button className="primary" onClick={home}>
                  Choose a topic
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="qProgress" aria-hidden>
              {round.deck.map((key, i) => (
                <i key={key} className={i <= round.index ? "past" : ""} />
              ))}
            </div>
            <div className="qStep">
              {q.kind} · Question {round.index + 1} of {round.deck.length}
            </div>
            <h1 tabIndex={-1} ref={title}>
              {q.prompt}
            </h1>
            <QuestionMedia
              key={id}
              question={q}
              questionId={id!}
              variant={round.variant}
              speed={speed}
              onSpeedChange={changeSpeed}
              volume={volume}
              marked={round.checked}
              active={active}
            />
            {!round.checked ? (
              <fieldset aria-label="Choose one answer">
                {round.options.map((option, i) => (
                  <label key={option}>
                    <input
                      type="radio"
                      name="answer"
                      checked={round.choice === option}
                      onChange={() => setRound({ ...round, choice: option })}
                    />
                    <span aria-hidden>{String.fromCharCode(65 + i)}</span>
                    {option}
                  </label>
                ))}
              </fieldset>
            ) : (
              <section
                className={"feedback" + (right ? "" : " incorrect")}
                role="status"
              >
                <strong>
                  {right ? <CircleCheck size={18} /> : <CircleX size={18} />}
                  {right ? "Correct" : "Incorrect"}
                </strong>
                <h2>{q.options[0]}</h2>
                {!right && <small>You chose {round.choice}</small>}
                <p>{q.why}</p>
                <p>{q.compare}</p>
                {q.source && (
                  <small>
                    <a href={q.source.url} target="_blank" rel="noreferrer">
                      {q.source.title}
                    </a>
                  </small>
                )}
              </section>
            )}
            <div className="qActions">
              {!round.checked ? (
                <button
                  className="primary"
                  disabled={!round.choice}
                  onClick={check}
                >
                  Check answer
                  <Check size={17} />
                </button>
              ) : (
                <>
                  <button
                    onClick={() => {
                      dialog.current?.close();
                      inspect(q);
                    }}
                  >
                    <Scan size={16} />
                    Inspect in lesson
                  </button>
                  <button className="primary" onClick={next}>
                    {round.index + 1 === round.deck.length
                      ? "See results"
                      : "Next question"}
                    <ArrowRight size={16} />
                  </button>
                </>
              )}
            </div>
            {!saved.local && (
              <small>Session only. Progress cannot be saved here.</small>
            )}
          </>
        )}
      </div>
    </dialog>
  );
}
