import { test } from "node:test";
import assert from "node:assert/strict";
import { record, questions } from "../src/questions.ts";
import {
  createSession,
  eligibleIds,
  availableSkills,
  navigateSession,
  advanceSession,
  submitResponse,
  finishSession,
  expireSession,
  remainingMs,
  summarizeSession,
  applySessionHistory,
  retrySession,
} from "../src/exam.ts";
const random = () => 0.3;

test("focused and mixed decks use unique eligible questions and prioritize unseen", () => {
  const focused = createSession(
    { topic: "sounds", kind: "Mechanism" },
    {},
    0,
    random,
  );
  assert.ok(focused.deck.length > 0);
  for (const { id, options } of focused.deck) {
    assert.equal(questions[id].topic, "sounds");
    assert.equal(questions[id].kind, "Mechanism");
    assert.deepEqual([...options].sort(), [...questions[id].options].sort());
  }
  const balanced = createSession({ topic: "mixed", count: 2 }, {}, 0, random);
  assert.equal(
    new Set(balanced.deck.map((item) => questions[item.id].topic)).size,
    2,
  );
  const skill = availableSkills("ecg")[0];
  assert.ok(eligibleIds({ topic: "ecg", skill }).length);
  const ids = eligibleIds({ topic: "mixed" });
  const history = Object.fromEntries(
    ids
      .slice(0, -3)
      .map((id) => [
        id,
        { attempts: 1, correct: 1, missed: false, variant: 1 },
      ]),
  );
  const mixed = createSession({ topic: "mixed", count: 4 }, history, 0, random);
  assert.equal(new Set(mixed.deck.map((i) => i.id)).size, 4);
  assert.ok(mixed.deck.slice(0, 3).every((i) => !history[i.id]));
  assert.equal(mixed.deck[3].variant, 2);
});

test("choices editable, navigation clamped, history applied once after final submission", () => {
  let session = createSession({ topic: "mixed", count: 3 }, {}, 0, random);
  const first = session.deck[0];
  session = submitResponse(session, questions[first.id].options[1], 100);
  assert.deepEqual(applySessionHistory(session, {}).history, {});
  session = advanceSession(session, 150);
  session = navigateSession(session, 0, 200);
  session = submitResponse(session, questions[first.id].options[0], 300);
  session = navigateSession(session, 2, 400);
  assert.equal(advanceSession(session, 450), session);
  session = finishSession(session, 500);
  assert.equal(
    submitResponse(session, questions[first.id].options[1], 600),
    session,
  );
  assert.equal(finishSession(session, 600), session);
  const summary = summarizeSession(session);
  assert.equal(summary.score, 1);
  assert.equal(summary.total, 3);
  assert.equal(summary.unanswered, 2);
  const result = applySessionHistory(session, {});
  assert.equal(result.history[first.id].attempts, 1);
  assert.equal(result.history[first.id].correct, 1);
  assert.equal(Object.keys(result.history).length, 1);
  assert.equal(
    applySessionHistory(result.session, result.history).history,
    result.history,
  );
  const retry = retrySession(result.session, result.history, 700, random);
  assert.ok(
    retry.deck.every(
      (item) =>
        item.variant !== session.deck.find((old) => old.id === item.id).variant,
    ),
  );
  assert.deepEqual(
    retry.deck.map((i) => i.id).sort(),
    session.deck
      .slice(1)
      .map((i) => i.id)
      .sort(),
  );
});

test("absolute deadline rejects late answers and manual finish records actual time", () => {
  const session = createSession(
    { topic: "mixed", count: 2, durationMs: 1000 },
    {},
    100,
    random,
  );
  assert.equal(remainingMs(session, 150), 950);
  const item = session.deck[0];
  const late = submitResponse(session, item.options[0], 2000);
  assert.equal(late.finishedAt, 1100);
  assert.equal(late.timedOut, true);
  assert.deepEqual(late.responses, {});
  assert.equal(expireSession(late, 4000), late);
  const early = finishSession(session, 101);
  assert.equal(early.finishedAt, 101);
  assert.equal(early.timedOut, false);
  assert.equal(remainingMs(early, 9999), 999);
});

test("missed-only selection uses previous misses and alternates their examples", () => {
  const id = eligibleIds({ topic: "sounds" })[0];
  const history = record({}, id, false, 2);
  const session = createSession(
    { topic: "sounds", missedOnly: true },
    history,
    0,
    random,
  );
  assert.deepEqual(
    session.deck.map((i) => i.id),
    [id],
  );
  assert.equal(session.deck[0].variant, 1);
});
