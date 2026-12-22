import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Clock3, Scan, CircleCheck } from "lucide-react";
import { QuestionMedia } from "./PracticeMedia";
import { questions, topics, type History, type Question } from "./questions";
import {
  createSession,
  availableSkills,
  eligibleIds,
  submitResponse,
  navigateSession,
  finishSession,
  expireSession,
  remainingMs,
  summarizeSession,
  applySessionHistory,
  retrySession,
  questionSkill,
  type Session,
  type SessionConfig,
} from "./exam";
import "./exam.css";

type Props = {
  history: History;
  persist: (history: History) => void;
  inspect: (question: Question) => void;
  exit: () => void;
  volume: number;
  initialRate: number;
  active: boolean;
};

function timerText(ms: number) {
  const seconds = Math.ceil(ms / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export function ExamSession({
  history,
  persist,
  inspect,
  exit,
  volume,
  initialRate,
  active,
}: Props) {
  const [config, configure] = useState<SessionConfig>({
    topic: "mixed",
    count: 10,
  });
  const [session, setSession] = useState<Session>();
  const [now, setNow] = useState(Date.now);
  const [confirm, setConfirm] = useState<"submit" | "exit">();
  const [reviewIndex, setReviewIndex] = useState<number>();
  const [speed, changeSpeed] = useState(initialRate);
  const committed = useRef<Session | undefined>(undefined);
  const heading = useRef<HTMLHeadingElement>(null);

  const eligible = eligibleIds(config).filter(
    (id) => !config.missedOnly || history[id]?.missed,
  );
  const unseen = eligible.filter((id) => !history[id]?.attempts).length;
  const length = Math.min(config.count ?? eligible.length, eligible.length);
  const item = session?.deck[session.index];
  const result =
    session?.finishedAt !== undefined ? summarizeSession(session) : undefined;
  const review =
    result && reviewIndex !== undefined
      ? result.review[reviewIndex]
      : undefined;
  const remaining = session && remainingMs(session, now);

  useEffect(() => {
    if (
      !session ||
      session.finishedAt !== undefined ||
      session.deadline === undefined
    )
      return;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      setSession((s) => s && expireSession(s, current));
    };
    tick();
    const timer = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [session?.startedAt, session?.finishedAt, session?.deadline]);

  useEffect(() => {
    if (
      !session ||
      session.finishedAt === undefined ||
      session.historyApplied ||
      committed.current === session
    )
      return;
    committed.current = session;
    const applied = applySessionHistory(session, history);
    setSession(applied.session);
    persist(applied.history);
    setConfirm(undefined);
  }, [session, history, persist]);

  useEffect(() => {
    if (active && heading.current) {
      const dialog = heading.current.closest("dialog");
      if (dialog) dialog.scrollTop = 0;
      heading.current.focus({ preventScroll: true });
    }
  }, [active, session?.index, session?.finishedAt, reviewIndex]);

  function start(next: Session) {
    committed.current = undefined;
    setSession(next);
    setNow(Date.now());
    changeSpeed(initialRate);
    setReviewIndex(undefined);
    setConfirm(undefined);
  }
  function home() {
    setSession(undefined);
    setReviewIndex(undefined);
    setConfirm(undefined);
  }
  function retry() {
    if (!result || !session) return;
    start(retrySession(session, history));
  }
  function go(index: number) {
    setConfirm(undefined);
    setSession((s) => s && navigateSession(s, index));
  }
  function finish() {
    setSession((s) => s && finishSession(s));
    setConfirm(undefined);
  }
  const exitButton = (
    <button onClick={() => (session && !result ? setConfirm("exit") : exit())}>
      <ArrowLeft size={16} /> All topics
    </button>
  );

  if (!session)
    return (
      <section className="exam">
        <div className="examHead">
          <h1 ref={heading} tabIndex={-1}>
            Exam session
          </h1>
          {exitButton}
        </div>
        <p>
          Answer a set of questions at your own pace or against the clock.
          Feedback appears after submission. A time limit continues if you close
          the practice view.
        </p>
        <div className="examSetup">
          <div className="examSetting">
            <label htmlFor="exam-topic">Topic</label>
            <select
              id="exam-topic"
              value={config.topic}
              onChange={(e) =>
                configure({
                  ...config,
                  topic: e.target.value as SessionConfig["topic"],
                  skill: undefined,
                })
              }
            >
              <option value="mixed">Mixed topics</option>
              {Object.entries(topics).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div className="examSetting">
            <label htmlFor="exam-kind">Question type</label>
            <select
              id="exam-kind"
              value={config.kind ?? ""}
              onChange={(e) =>
                configure({
                  ...config,
                  kind: (e.target.value || undefined) as SessionConfig["kind"],
                })
              }
            >
              <option value="">All types</option>
              {["Identify", "Case", "Mechanism"].map((kind) => (
                <option key={kind}>{kind}</option>
              ))}
            </select>
          </div>
          <div className="examSetting">
            <label htmlFor="exam-skill">Focus</label>
            <select
              id="exam-skill"
              value={config.skill ?? ""}
              onChange={(e) =>
                configure({ ...config, skill: e.target.value || undefined })
              }
            >
              <option value="">All skills</option>
              {availableSkills(config.topic).map((skill) => (
                <option key={skill}>{skill}</option>
              ))}
            </select>
          </div>
          <div className="examSetting">
            <label htmlFor="exam-pool">Question pool</label>
            <select
              id="exam-pool"
              value={config.missedOnly ? "missed" : "all"}
              onChange={(e) =>
                configure({
                  ...config,
                  missedOnly: e.target.value === "missed",
                })
              }
            >
              <option value="all">All (unseen first)</option>
              <option value="missed">Previously missed</option>
            </select>
          </div>
          <div className="examSetting">
            <label htmlFor="exam-length">Questions</label>
            <select
              id="exam-length"
              value={config.count ?? ""}
              onChange={(e) =>
                configure({
                  ...config,
                  count: e.target.value ? Number(e.target.value) : undefined,
                })
              }
            >
              {[5, 10, 20, 30].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
              <option value="">All available</option>
            </select>
          </div>
          <div className="examSetting">
            <label htmlFor="exam-time">Time limit</label>
            <select
              id="exam-time"
              value={config.durationMs ?? ""}
              onChange={(e) =>
                configure({
                  ...config,
                  durationMs: e.target.value
                    ? Number(e.target.value)
                    : undefined,
                })
              }
            >
              <option value="">Untimed</option>
              {[1, 5, 10, 20, 30].map((n) => (
                <option key={n} value={60_000 * n}>
                  {n} {n === 1 ? "minute" : "minutes"}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="examMeta">
          <span>
            {eligible.length} available · {unseen} unseen
          </span>
          <span>
            {config.missedOnly
              ? "Previously missed questions"
              : "Unseen questions prioritised"}
          </span>
        </div>
        <div className="qActions">
          <button
            className="primary"
            disabled={!length}
            onClick={() => start(createSession(config, history))}
          >
            Start exam ({length}) <ArrowRight size={16} />
          </button>
        </div>
        <p className="qNote">
          Simulated teaching examples · Educational prototype awaiting clinical
          review.
        </p>
      </section>
    );

  if (result)
    return (
      <section className="exam">
        <div className="examHead">
          <h1 ref={heading} tabIndex={-1}>
            {review ? "Review question " + (reviewIndex! + 1) : "Exam results"}
          </h1>
          {review ? (
            <button onClick={() => setReviewIndex(undefined)}>
              <ArrowLeft size={16} /> Results
            </button>
          ) : (
            exitButton
          )}
        </div>
        {review ? (
          <>
            <h2>{review.question.prompt}</h2>
            <QuestionMedia
              key={review.id}
              question={review.question}
              questionId={review.id}
              variant={review.variant}
              speed={speed}
              onSpeedChange={changeSpeed}
              volume={volume}
              marked
              active={active}
            />
            <section
              className={
                "feedback" + (review.response?.correct ? "" : " incorrect")
              }
            >
              <strong>
                {review.response?.correct
                  ? "Correct"
                  : review.response
                    ? "Incorrect"
                    : "Unanswered"}
              </strong>
              <h2>{review.answer}</h2>
              {review.response && !review.response.correct && (
                <small>You chose {review.response.choice}</small>
              )}
              <p>{review.question.why}</p>
              <p>{review.question.compare}</p>
              {review.question.source && (
                <small>
                  <a
                    href={review.question.source.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {review.question.source.title}
                  </a>
                </small>
              )}
            </section>
            <div className="qActions">
              <button onClick={() => inspect(review.question)}>
                <Scan size={16} /> Inspect in lesson
              </button>
              <button
                disabled={reviewIndex === 0}
                onClick={() => setReviewIndex(reviewIndex! - 1)}
              >
                <ArrowLeft size={16} /> Previous
              </button>
              <button
                disabled={reviewIndex === result.total - 1}
                onClick={() => setReviewIndex(reviewIndex! + 1)}
              >
                Next <ArrowRight size={16} />
              </button>
            </div>
          </>
        ) : (
          <>
            <p>
              {session.timedOut
                ? "Time is up. Your responses have been submitted."
                : "Your exam has been submitted."}
            </p>
            <div className="examSummary">
              <div>
                <small>Correct answers</small>
                <strong>
                  {result.score} / {result.total}
                </strong>
              </div>
              <div>
                <small>Score</small>
                <strong>
                  {result.total
                    ? Math.round((result.score / result.total) * 100)
                    : 0}
                  %
                </strong>
              </div>
              <div>
                <small>Answered</small>
                <strong>{result.answered}</strong>
              </div>
              <div>
                <small>Unanswered</small>
                <strong>{result.unanswered}</strong>
              </div>
            </div>
            <h2>Performance by topic and skill</h2>
            <div className="examBreakdown">
              {Object.values(topics).map((topic) => {
                const entries = result.review.filter(
                  (entry) => topics[entry.question.topic] === topic,
                );
                if (!entries.length) return null;
                return (
                  <section key={topic}>
                    <strong>
                      {topic} ·{" "}
                      {
                        entries.filter((entry) => entry.response?.correct)
                          .length
                      }
                      /{entries.length}
                    </strong>
                    {Array.from(
                      new Set(
                        entries.map((entry) => questionSkill(entry.question)),
                      ),
                    ).map((skill) => {
                      const set = entries.filter(
                        (entry) => questionSkill(entry.question) === skill,
                      );
                      return (
                        <div key={skill}>
                          <span>{skill}</span>
                          <span>
                            {
                              set.filter((entry) => entry.response?.correct)
                                .length
                            }
                            /{set.length}
                          </span>
                        </div>
                      );
                    })}
                  </section>
                );
              })}
            </div>
            <div className="qActions">
              <button onClick={home}>New session</button>
              {result.score < result.total && (
                <button className="primary" onClick={retry}>
                  Retry missed ({result.total - result.score})
                </button>
              )}
            </div>
            <h2>Review questions</h2>
            <div className="examReviewList">
              {result.review.map((entry, index) => (
                <div
                  key={entry.id}
                  className={
                    "examResult" + (entry.response?.correct ? "" : " missed")
                  }
                >
                  <span>
                    <strong>
                      {entry.response?.correct
                        ? "Correct"
                        : entry.response
                          ? "Incorrect"
                          : "Unanswered"}
                    </strong>{" "}
                    · {topics[entry.question.topic]} · {entry.question.kind}
                  </span>
                  <button onClick={() => setReviewIndex(index)}>
                    Review question {index + 1}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    );

  if (!item) return null;
  const q = questions[item.id];
  const answered = Object.keys(session.responses).length;
  return (
    <section className="exam">
      <div className="examHead">
        <div className="examMeta">
          <span>
            {answered} of {session.deck.length} answered
          </span>
          {remaining !== undefined && (
            <span
              className={"examTimer" + (remaining < 60_000 ? " urgent" : "")}
              role="timer"
              aria-label="Time remaining"
            >
              <Clock3 size={16} />
              {timerText(remaining)}
            </span>
          )}
        </div>
        {exitButton}
      </div>
      <nav className="examNav" aria-label="Exam questions">
        {session.deck.map((entry, index) => (
          <button
            key={entry.id}
            onClick={() => go(index)}
            className={session.responses[entry.id] ? "answered" : ""}
            aria-current={index === session.index ? "step" : undefined}
            aria-label={`Question ${index + 1}, ${session.responses[entry.id] ? "answered" : "unanswered"}`}
          >
            {index + 1}
          </button>
        ))}
      </nav>
      <div className="qStep">
        {q.kind} · Question {session.index + 1} of {session.deck.length}
      </div>
      <h1 ref={heading} tabIndex={-1}>
        {q.prompt}
      </h1>
      <QuestionMedia
        key={item.id}
        question={q}
        questionId={item.id}
        variant={item.variant}
        speed={speed}
        onSpeedChange={changeSpeed}
        volume={volume}
        marked={false}
        active={active && !confirm}
      />
      <fieldset aria-label="Choose one answer">
        {item.options.map((option, i) => (
          <label key={option}>
            <input
              type="radio"
              name="exam-answer"
              checked={session.responses[item.id]?.choice === option}
              onChange={() => setSession((s) => s && submitResponse(s, option))}
            />
            <span aria-hidden>{String.fromCharCode(65 + i)}</span>
            {option}
          </label>
        ))}
      </fieldset>
      <div className="qActions">
        <button
          disabled={session.index === 0}
          onClick={() => go(session.index - 1)}
        >
          <ArrowLeft size={16} /> Previous
        </button>
        <button
          disabled={session.index === session.deck.length - 1}
          onClick={() => go(session.index + 1)}
        >
          Next <ArrowRight size={16} />
        </button>
        <button className="primary" onClick={() => setConfirm("submit")}>
          Submit exam <CircleCheck size={16} />
        </button>
      </div>
      {confirm && (
        <div className="examConfirm" role="status">
          <p>
            {confirm === "exit"
              ? "Leave this exam? This session will be discarded."
              : `Submit your exam? ${session.deck.length - answered} questions are unanswered.`}
          </p>
          <div className="qActions">
            <button onClick={() => setConfirm(undefined)}>Continue exam</button>
            <button
              className="primary"
              onClick={confirm === "exit" ? exit : finish}
            >
              {confirm === "exit" ? "Discard exam" : "Confirm submission"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
