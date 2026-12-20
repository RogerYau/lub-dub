import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { leads } from "../src/ludb.ts";
import {
  annotation,
  millivolts,
  nextAnnotation,
  recordHz,
  recordIndex,
  recordLength,
  recordPose,
  recordedState,
  pageStart,
} from "../src/cycle.ts";

test("All 60,000 decoded samples match the PhysioNet 56.dat checksum", () => {
  const bytes = Buffer.alloc(recordLength * 12 * 2);
  assert.equal(recordHz, 500);
  assert.equal(recordLength, 5000);
  assert.deepEqual(
    leads.map((l) => l.label),
    "I II III aVR aVL aVF V1 V2 V3 V4 V5 V6".split(" "),
  );
  for (const [j, l] of leads.entries()) {
    assert.equal(l.adc.length, recordLength);
    for (const [i, n] of l.adc.entries())
      bytes.writeInt16LE(n, (i * 12 + j) * 2);
  }
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    "0125ca911d69b58e9d394ee12c5e9b7e2c8a444c08d237fec578724ad493d220",
  );
});
test("Independent gains, baselines and source annotation boundaries", () => {
  const gain = [646, 997, 796, 679, 466, 878, 987, 1482, 1477, 1545, 1240, 985];
  const offset = [1, 0, -1, -1, 0, -1, -4, -2, -1, 0, -2, -3];
  for (const [i, l] of leads.entries()) {
    assert.equal(l.gain, gain[i]);
    assert.equal(l.baseline, offset[i]);
    assert.equal(l.waves.length, 30);
    for (const [j, [start, peak, end]] of l.waves.entries()) {
      assert.ok(start < peak && peak < end && end < 5000);
      assert.equal(annotation(l, peak), ["P", "QRS", "T"][j % 3]);
      assert.equal(nextAnnotation(l, peak, 1), l.waves[j + 1]?.[1] ?? 4999);
      assert.equal(nextAnnotation(l, peak, -1), l.waves[j - 1]?.[1] ?? 0);
    }
    for (let n = 0; n < 5000; n++)
      assert.equal(millivolts(l, n), (l.adc[n] - offset[i]) / gain[i]);
  }
});
test("Every source index round trips, including page edges and unannotated tails", () => {
  const ref = leads[1];
  for (let i = 0; i < 5000; i++) {
    assert.equal(recordIndex(recordPose(i)), i);
    for (const size of [625, 1250, 2500, 5000]) {
      const start = pageStart(i, size);
      assert.ok(i >= start && i < start + size && start + size <= 5000);
    }
    const { frame, a, v, recovery, marked } = recordedState(ref, i);
    assert.ok(Object.values(frame).every(Number.isFinite));
    if (i < 755 || i > 4624) {
      assert.equal(marked, false);
      assert.equal(frame.open, 0);
      assert.deepEqual([a, v, recovery], [-1, -1, -1]);
    }
  }
  assert.equal(recordedState(ref, 1665).v, 24 / 46);
});
