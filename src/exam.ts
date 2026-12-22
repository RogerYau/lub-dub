import {
  questions,
  record,
  type Question,
  type Topic,
  type History,
} from "./questions.ts";

export interface SessionConfig {
  topic: Topic | "mixed";
  kind?: Question["kind"];
  skill?: string;
  count?: number;
  missedOnly?: boolean;
  durationMs?: number;
}
export interface SessionItem {
  id: string;
  options: string[];
  variant: number;
}
export interface SessionResponse {
  id: string;
  choice: string;
  correct: boolean;
  variant: number;
  answeredAt: number;
}
export interface Session {
  config: SessionConfig;
  deck: SessionItem[];
  index: number;
  responses: Record<string, SessionResponse>;
  startedAt: number;
  deadline?: number;
  finishedAt?: number;
  timedOut: boolean;
  historyApplied?: boolean;
}
function shuffled<T>(values: T[], random: () => number): T[] {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
function orderedGroup(
  ids: string[],
  topic: SessionConfig["topic"],
  random: () => number,
) {
  const shuffledIds = shuffled(ids, random);
  if (topic !== "mixed") return shuffledIds;
  const sounds = shuffledIds.filter((id) => questions[id].topic === "sounds");
  const ecg = shuffledIds.filter((id) => questions[id].topic === "ecg");
  const groups =
    shuffledIds[0] && questions[shuffledIds[0]].topic === "ecg"
      ? [ecg, sounds]
      : [sounds, ecg];
  return Array.from(
    { length: Math.max(sounds.length, ecg.length) },
    (_, index) =>
      groups.flatMap((group) => (group[index] ? [group[index]] : [])),
  ).flat();
}
export function questionSkill(question: Question): string {
  if (question.skill) return question.skill;
  if (question.topic === "sounds") {
    if (question.kind === "Mechanism") return "Valve and flow mechanisms";
    if (question.presentation === "audio") return "Audio-only recognition";
    return "Sound timing and recognition";
  }
  if (
    question.leads?.length ||
    ["anterior", "inferior", "pericarditis"].includes(question.example)
  )
    return "Multi-lead patterns";
  if (
    ["first", "mobitz", "mobitz2", "complete", "rbbb", "lbbb"].includes(
      question.example,
    )
  )
    return "Conduction and intervals";
  if (["hyperk", "hypok"].includes(question.example)) return "Waveform changes";
  return "Rhythm and rate";
}
export function availableSkills(topic: SessionConfig["topic"]): string[] {
  return [
    ...new Set(
      Object.values(questions)
        .filter((q) => topic === "mixed" || q.topic === topic)
        .map(questionSkill),
    ),
  ].sort();
}
export function eligibleIds(config: SessionConfig): string[] {
  return Object.keys(questions).filter((id) => {
    const q = questions[id];
    return (
      (config.topic === "mixed" || q.topic === config.topic) &&
      (!config.kind || q.kind === config.kind) &&
      (!config.skill || questionSkill(q) === config.skill)
    );
  });
}
export function createSession(
  config: SessionConfig,
  history: History,
  now = Date.now(),
  random = Math.random,
  ids?: string[],
): Session {
  const eligible = eligibleIds(config).filter(
    (id) =>
      (!ids || ids.includes(id)) && (!config.missedOnly || history[id]?.missed),
  );
  const unseen = eligible.filter((id) => !history[id]?.attempts);
  const seen = eligible.filter((id) => history[id]?.attempts);
  const missed = seen.filter((id) => history[id]?.missed);
  const mastered = seen.filter((id) => !history[id]?.missed);
  const ordered = [
    ...orderedGroup(unseen, config.topic, random),
    ...orderedGroup(missed, config.topic, random),
    ...orderedGroup(mastered, config.topic, random),
  ];
  const count =
    config.count === undefined
      ? ordered.length
      : Math.max(0, Math.floor(config.count));
  const deck = ordered.slice(0, count).map((id) => ({
    id,
    options: shuffled(questions[id].options, random),
    variant:
      history[id]?.variant === 1
        ? 2
        : history[id]?.variant === 2
          ? 1
          : 1 + Math.floor(random() * 2),
  }));
  return {
    config: { ...config },
    deck,
    index: 0,
    responses: {},
    startedAt: now,
    deadline:
      config.durationMs && config.durationMs > 0
        ? now + config.durationMs
        : undefined,
    finishedAt: deck.length ? undefined : now,
    timedOut: false,
  };
}
export function remainingMs(
  session: Session,
  now = Date.now(),
): number | undefined {
  return session.deadline === undefined
    ? undefined
    : Math.max(0, session.deadline - (session.finishedAt ?? now));
}
export function expireSession(session: Session, now = Date.now()): Session {
  if (
    session.finishedAt !== undefined ||
    session.deadline === undefined ||
    now < session.deadline
  )
    return session;
  return { ...session, finishedAt: session.deadline, timedOut: true };
}
export function finishSession(session: Session, now = Date.now()): Session {
  const current = expireSession(session, now);
  return current.finishedAt !== undefined
    ? current
    : { ...current, finishedAt: now };
}
export function submitResponse(
  session: Session,
  choice: string,
  now = Date.now(),
): Session {
  const current = expireSession(session, now);
  const item = current.deck[current.index];
  if (
    current.finishedAt !== undefined ||
    !item ||
    !item.options.includes(choice)
  )
    return current;
  const response: SessionResponse = {
    id: item.id,
    choice,
    correct: choice === questions[item.id].options[0],
    variant: item.variant,
    answeredAt: now,
  };
  return {
    ...current,
    responses: { ...current.responses, [item.id]: response },
  };
}
export function advanceSession(session: Session, now = Date.now()): Session {
  const current = expireSession(session, now);
  if (current.finishedAt !== undefined) return current;
  return navigateSession(current, current.index + 1, now);
}
export function navigateSession(
  session: Session,
  index: number,
  now = Date.now(),
): Session {
  const current = expireSession(session, now);
  if (
    current.finishedAt !== undefined ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= current.deck.length
  )
    return current;
  return { ...current, index };
}
export function retrySession(
  session: Session,
  history: History,
  now = Date.now(),
  random = Math.random,
): Session {
  const ids = session.deck
    .filter((item) => !session.responses[item.id]?.correct)
    .map((item) => item.id);
  const retry = createSession(
    { ...session.config, count: undefined, missedOnly: false },
    history,
    now,
    random,
    ids,
  );
  retry.deck = retry.deck.map((item) => {
    const previous = session.deck.find((old) => old.id === item.id)!;
    return { ...item, variant: previous.variant === 1 ? 2 : 1 };
  });
  return retry;
}
export function applySessionHistory(
  session: Session,
  history: History,
): { session: Session; history: History } {
  if (session.finishedAt === undefined || session.historyApplied)
    return { session, history };
  const updated = Object.values(session.responses).reduce(
    (result, response) =>
      record(result, response.id, response.correct, response.variant),
    history,
  );
  return { session: { ...session, historyApplied: true }, history: updated };
}
export function summarizeSession(session: Session) {
  const review = session.deck.map((item) => ({
    ...item,
    question: questions[item.id],
    response: session.responses[item.id],
    answer: questions[item.id].options[0],
  }));
  const answered = review.filter((item) => item.response).length;
  const score = review.filter((item) => item.response?.correct).length;
  return {
    score,
    total: review.length,
    answered,
    unanswered: review.length - answered,
    correct: score,
    review,
  };
}
