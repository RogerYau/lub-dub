import { test } from "node:test";
import assert from "node:assert/strict";
import { physiology } from "../src/wiggers.ts";
import { normalBeat } from "../src/cycle.ts";

for (const bpm of [40, 72, 120]) {
  test(`relative physiology has valve-aligned changes at ${bpm} bpm`, () => {
    const beat = normalBeat(bpm);
    const a = beat.close / beat.ms;
    const b = beat.opening / beat.ms;
    const c = beat.s2 / beat.ms;
    const d = beat.filling / beat.ms;
    const at = (x) => physiology(beat, x);
    const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, `${x} != ${y}`);
    near(at(a).volume, at((a + b) / 2).volume);
    near(at(b).volume, at(a).volume);
    near(at(c).volume, at((c + d) / 2).volume);
    near(at(d).volume, at(c).volume);
    near(at(a).ventricle, at(a).atrium);
    near(at(b).ventricle, at(b).aorta);
    near(at(c).ventricle, at(c).aorta);
    near(at(d).ventricle, at(d).atrium);
    assert.ok(at((b + c) / 2).ventricle > at((b + c) / 2).aorta);
    assert.ok(at((b + c) / 2).volume < at(b).volume);
    assert.ok(at((d + 1) / 2).volume > at(d).volume);
    for (const [key, value] of Object.entries(at(0))) near(value, at(1)[key]);
  });
}
