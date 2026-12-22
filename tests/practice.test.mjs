import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalBeat,
  studyPose,
  traceAt,
  makeStrip,
  stripEcg,
  stripState,
  studyWave,
  speeds,
  assessmentRate,
} from "../src/cycle.ts";
import {
  ids,
  questions,
  parseHistory,
  record,
  stats,
} from "../src/questions.ts";
import { synthesise } from "../src/sound.ts";
test("AR decays through the trace boundary, with no systolic leak", () => {
  for (const bpm of [50, 72, 120]) {
    const b = normalBeat(bpm, "ar");
    assert.equal(b.murmur((b.close + b.s2) / 2), 0);
    assert.equal(b.murmur(b.s2), 0);
    assert.ok(b.murmur(traceAt(studyPose(b)) * b.ms) > 0.5);
    assert.ok(Math.abs(b.murmur(0) - b.murmur(b.ms - 0.001)) < 0.0001);
    const sample = (u) => b.murmur((b.s2 + u * (b.ms + b.close - b.s2)) % b.ms);
    assert.ok(sample(0.1) > sample(0.5) && sample(0.5) > sample(0.9));
  }
});
test("Practice has separate sound samples at every supported speed", () => {
  assert.equal(speeds.length, 19);
  for (const rate of speeds) {
    const b = normalBeat(72);
    const study = synthesise(b, rate);
    const a = synthesise(b, rate, 1),
      c = synthesise(b, rate, 2);
    assert.notDeepEqual(a, c);
    assert.notDeepEqual(study, a);
    assert.notDeepEqual(study, c);
    const ar = synthesise(normalBeat(72, "ar"), rate);
    assert.ok(ar.every((x) => Math.abs(x) < 1));
    const from = Math.ceil((b.close / b.ms) * ar.length),
      to = Math.ceil((b.s2 / b.ms) * ar.length);
    assert.deepEqual(ar.slice(from, to), study.slice(from, to));
    assert.notDeepEqual(ar.slice(to), study.slice(to));
  }
});
test("Fixed-rate examples preserve dissociation, sawtooth periodicity and narrow tachycardia", () => {
  for (const variant of [0, 1, 2]) {
    const complete = makeStrip(72, "complete", variant);
    assert.ok(complete.bpm < 50);
    assert.ok(complete.independent.length > complete.slots.length);
    assert.ok(
      complete.slots.every((s) => s.pr === undefined && s.p === undefined),
    );
    assert.equal(new Set(complete.slots.map((s) => Math.round(s.rr))).size, 1);
    assert.ok(
      new Set(
        complete.independent.map((e) => Math.round(e.peak % complete.base.ms)),
      ).size >= 4,
    );
    for (const e of complete.independent) {
      const current = stripState(complete, e.peak);
      assert.ok(current.avStop && !current.waiting);
      assert.ok(current.a > 0);
    }
    const flutter = makeStrip(72, "flutter", variant);
    const at = flutter.base.ms * 0.68;
    assert.ok(
      Math.abs(
        stripEcg(flutter, at) - stripEcg(flutter, at + flutter.base.ms / 4),
      ) < 0.005,
    );
    const svt = makeStrip(72, "svt", variant);
    assert.ok(
      svt.bpm > 150 &&
        svt.slots.every((s) => s.q.end - s.q.start < 120 && !s.p),
    );
    for (const strip of [complete, flutter, svt]) {
      assert.ok(strip.events.every((e) => e.start >= 0 && e.end <= strip.ms));
      assert.ok(stripState(strip, traceAt(studyWave(strip)) * strip.ms).event);
    }
  }
});
test("Each case has four distinct options, a comparison and two assessment arrangements", () => {
  assert.equal(ids("sounds").length, 36);
  assert.equal(ids("ecg").length, 44);
  for (const [id, q] of Object.entries(questions)) {
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.compare && q.why);
    if (q.topic === "ecg") {
      const strips = [0, 1, 2].map((n) =>
        makeStrip(n ? assessmentRate(n, id) : 72, q.example, n),
      );
      assert.equal(new Set(strips.map((s) => s.ms)).size, 3);
    }
  }
});
test("Practice retains topic totals, clears a mistake on retry and drops invalid data", () => {
  const a = record({}, "escape", false, 1);
  const b = record(a, "ejection", true, 2);
  const c = parseHistory(
    JSON.stringify({ ...b, bogus: true, pair: { attempts: -1 } }),
  );
  assert.deepEqual(c, b);
  assert.deepEqual(stats(c, "ecg"), {
    attempts: 1,
    correct: 0,
    missed: ["escape"],
  });
  assert.deepEqual(stats(record(c, "escape", true, 2), "ecg"), {
    attempts: 2,
    correct: 1,
    missed: [],
  });
  assert.equal(stats(c, "sounds").attempts, 1);
});

test("Exam questions carry sources and valid presentation metadata", () => {
  const exam = Object.entries(questions).filter(([, q]) => q.presentation);
  assert.equal(exam.length, 20);
  assert.equal(exam.filter(([, q]) => q.presentation === "audio").length, 10);
  assert.equal(
    exam.filter(([, q]) => q.presentation === "strip" && q.leads).length,
    3,
  );
  assert.equal(new Set(exam.map(([, q]) => q.prompt)).size, exam.length);
  for (const [, q] of exam) {
    assert.match(q.source.url, /^https:\/\//);
    assert.ok(q.source.title);
    if (q.presentation === "audio") assert.equal(q.topic, "sounds");
    if (q.leads) {
      assert.equal(q.topic, "ecg");
      assert.ok(
        q.leads.every((lead) => /^(I|II|III|aV[RL F]|V[1-6])$/.test(lead)),
      );
    }
  }
});

test("Measured exam intervals fit the answer ranges for both variants", () => {
  for (const variant of [1, 2]) {
    const first = makeStrip(
      assessmentRate(variant, "interval_pr"),
      "first",
      variant,
    );
    const pr = first.slots[0].q.start - first.slots[0].p.start;
    assert.ok(pr >= 240 && pr <= 320);
    const rhythm = makeStrip(
      assessmentRate(variant, "interval_rate"),
      "sinus",
      variant,
    );
    const rate = 60000 / (rhythm.slots[1].q.peak - rhythm.slots[0].q.peak);
    assert.ok(rate >= 60 && rate <= 90);
  }
});
