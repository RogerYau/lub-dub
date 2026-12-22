import { useState, useEffect, useMemo, useRef, type RefObject } from "react";
import {
  Activity,
  AudioLines,
  ArrowRight,
  ArrowLeft,
  Check,
  CircleCheck,
  CircleX,
  GraduationCap,
  Play,
  Pause,
  RotateCcw,
  Scan,
  X,
} from "lucide-react";
import {
  assessmentRate,
  makeStrip,
  ecgLeads,
  withLead,
  normalBeat,
  speeds,
  studyWave,
  traceAt,
  type Rhythm,
  type Lesion,
} from "./cycle";
import { signalPoints } from "./Rhythm";
import { hz, synthesise } from "./sound";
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

function ExampleStrip({
  rhythm,
  bpm,
  variant,
  marked,
}: {
  rhythm: Rhythm;
  bpm: number;
  variant: number;
  marked: boolean;
}) {
  const [lead, selectLead] = useState<string | undefined>();
  const strip = useMemo(() => {
    const base = makeStrip(bpm, rhythm, variant);
    return lead && ecgLeads(rhythm).includes(lead)
      ? withLead(base, lead)
      : base;
  }, [bpm, rhythm, variant, lead]);
  const points = useMemo(() => signalPoints(strip), [strip]);
  return (
    <div className="qECG">
      <div
        className="qPaper"
        style={{ backgroundSize: 20000 / strip.ms + "% 20px" }}
      >
        <svg
          viewBox="0 0 1600 60"
          preserveAspectRatio="none"
          role="img"
          aria-label="Single-lead rhythm strip"
        >
          <polyline
            points={points}
            stroke="currentColor"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {marked && (
          <i style={{ left: 100 * traceAt(studyWave(strip)) + "%" }} />
        )}
      </div>
      {ecgLeads(rhythm).length > 1 && (
        <label className="practiceLead">
          Simulated lead{" "}
          <select
            aria-label="Practice simulated lead"
            value={strip.lead}
            onChange={(e) => selectLead(e.target.value)}
          >
            {ecgLeads(rhythm).map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
      )}
      <small>
        Simulated {strip.lead ? "lead " + strip.lead : "strip"} ·{" "}
        {(strip.ms / 1000).toFixed(1)} s
      </small>
    </div>
  );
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
  const [playing, play] = useState(false);
  const [error, fail] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const source = useRef<AudioBufferSourceNode | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const id = round?.deck[round.index],
    q = id ? questions[id] : undefined;
  const bpm = id && round ? assessmentRate(round.variant, id) : 0;
  const right = round?.choice === q?.options[0];
  function stop() {
    source.current?.stop();
    source.current?.disconnect();
    source.current = null;
    play(false);
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      void ctx.current?.close();
    };
  }, []);
  useEffect(() => {
    if (dialog.current?.open) {
      dialog.current.scrollTop = 0;
      title.current?.focus({ preventScroll: true });
    }
  }, [round?.index, round?.topic, round?.checked, dialog]);
  function listen() {
    if (playing) {
      stop();
      return;
    }
    if (!q || !round) return;
    try {
      fail(false);
      const audio = (ctx.current ??= new AudioContext());
      audio.onstatechange = () => {
        if (audio.state !== "running" && source.current) stop();
      };
      const node = audio.createBufferSource();
      const beat = normalBeat(bpm, q.example as Lesion);
      const samples = synthesise(beat, speed, round.variant);
      const buf = audio.createBuffer(1, samples.length, hz);
      buf.getChannelData(0).set(samples);
      node.buffer = buf;
      node.loop = true;
      const gain = audio.createGain();
      gain.gain.value = volume;
      node.connect(gain);
      gain.connect(audio.destination);
      source.current = node;
      // Start just before S1, even at the slowest speed. The whole buffer loops.
      node.start(0, (beat.close / beat.ms) * buf.duration);
      play(true);
      void audio.resume().catch(() => {
        if (source.current === node) {
          stop();
          fail(true);
        }
      });
    } catch {
      stop();
      fail(true);
    }
  }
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
    stop();
    fail(false);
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
    stop();
    fail(false);
    ask(false);
    setRound(undefined);
    returning(false);
  }
  function check() {
    if (!id || !round?.choice || round.checked) return;
    stop();
    persist(record(saved.history, id, right, round.variant));
    setRound({ ...round, checked: true, score: round.score + Number(right) });
  }
  function next() {
    if (!round) return;
    stop();
    fail(false);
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
        stop();
        ask(false);
      }}
    >
      <div className="qBar">
        {round ? (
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
        {!round ? (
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
            {q.topic === "sounds" ? (
              <div className="qAudio">
                <button onClick={listen}>
                  {playing ? <Pause size={17} /> : <Play size={17} />}
                  {playing ? "Pause sound" : "Play sound"}
                </button>
                <span>Simulated · Loop</span>
                <select
                  aria-label="Practice speed"
                  value={speed}
                  onChange={(e) => {
                    stop();
                    changeSpeed(+e.target.value);
                  }}
                >
                  {speeds.map((v) => (
                    <option key={v} value={v}>
                      {v}×
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <ExampleStrip
                key={id}
                rhythm={q.example as Rhythm}
                bpm={bpm}
                variant={round.variant}
                marked={round.checked}
              />
            )}
            {error && (
              <p role="alert">
                Audio unavailable. Check your browser’s sound settings.
              </p>
            )}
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
                      stop();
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
