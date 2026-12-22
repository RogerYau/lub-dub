import test from "node:test";
import assert from "node:assert/strict";
import { normalBeat } from "../src/cycle.ts";
import { synthesise } from "../src/sound.ts";
import {
  defaultListening,
  murmurGain,
  manoeuvreEffect,
} from "../src/listening.ts";

test("default listening preserves legacy PCM, local position and manoeuvres do not change timing", () => {
  const beat = normalBeat(72, "mr");
  const baseline = synthesise(beat, 1);
  assert.deepEqual(baseline, synthesise(beat, 1, 0, defaultListening));
  const apical = synthesise(beat, 1, 0, { site: "mitral", manoeuvre: "rest" });
  const handgrip = synthesise(beat, 1, 0, {
    site: "mitral",
    manoeuvre: "handgrip",
  });
  assert.equal(apical.length, baseline.length);
  assert.equal(handgrip.length, baseline.length);
  assert.notDeepEqual(apical, handgrip);
  assert.notDeepEqual(
    apical,
    synthesise(beat, 1, 0, { site: "aortic", manoeuvre: "rest" }),
  );
});
test("qualitative gain relationships reflect selected clinical examples", () => {
  assert.ok(
    murmurGain("as", { site: "aortic", manoeuvre: "rest" }) >
      murmurGain("as", { site: "mitral", manoeuvre: "rest" }),
  );
  assert.ok(manoeuvreEffect("tr", "inspiration") > 1);
  assert.ok(manoeuvreEffect("as", "handgrip") < 1);
  assert.ok(manoeuvreEffect("ar", "handgrip") > 1);
  assert.equal(manoeuvreEffect("fixedsplit", "inspiration"), 1);
});
