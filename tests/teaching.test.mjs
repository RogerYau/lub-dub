import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalBeat,
  makeStrip,
  stripState,
  traceAt,
  teachingLandmarks,
} from "../src/cycle.ts";
import { teaching } from "../src/teaching.ts";

test("Teaching landmarks track the selected lesson and rate", () => {
  for (const bpm of [50, 72, 120]) {
    for (const lesion of ["normal", "as", "mr", "ar"]) {
      const beat = normalBeat(bpm, lesion);
      const points = teachingLandmarks(beat);
      for (const label of ["S1", "S2"]) {
        const at =
          traceAt(points.find((p) => p.label === label).pose) * beat.ms;
        assert.ok(
          Math.abs(at - beat.events.find((e) => e.id === label).peak) < 1e-6,
        );
      }
      if (lesion !== "normal")
        assert.ok(
          beat.murmur(
            traceAt(points.find((p) => !["S1", "S2"].includes(p.label)).pose) *
              beat.ms,
          ) > 0,
        );
    }
    for (const rhythm of [
      "sinus",
      "mobitz",
      "af",
      "flutter",
      "svt",
      "complete",
      "brady",
      "tachy",
      "first",
      "mobitz2",
      "vt",
      "vf",
      "rbbb",
      "lbbb",
      "anterior",
      "inferior",
      "pericarditis",
      "hyperk",
      "hypok",
    ]) {
      const strip = makeStrip(bpm, rhythm);
      const points = teachingLandmarks(strip.base, strip);
      assert.ok(points.length >= 2);
      assert.ok(points.every((p) => p.pose >= 0 && p.pose < 1));
      if (rhythm === "mobitz") {
        const blocked = points.find((p) => p.label === "Blocked P wave");
        assert.ok(stripState(strip, traceAt(blocked.pose) * strip.ms).blocked);
      }
    }
  }
});

test("Every case has teaching content and a valid comparison", () => {
  assert.equal(Object.keys(teaching).length, 34);
  for (const [id, lesson] of Object.entries(teaching)) {
    assert.ok(lesson.overview && lesson.mechanism && lesson.exam);
    assert.ok(lesson.features.length >= 3);
    assert.ok(
      lesson.sources.every((source) => source.url.startsWith("https://")),
    );
    if (lesson.comparison) {
      assert.notEqual(lesson.comparison.id, id);
      assert.ok(teaching[lesson.comparison.id]);
    }
  }
});
