import { activity } from "../src/voice.mjs";
import { plan } from "../src/timing.mjs";
import test from "node:test";
import assert from "node:assert/strict";
test("quiet section receives fewer words", () => {
  const samples = new Float32Array(240);
  samples.fill(0.5, 0, 60);
  samples.fill(0.5, 120);
  const scenes = plan("a b c d e f", 4, 8, activity(samples, 30, 30));
  assert.equal(scenes[0].text, "a b");
  assert.equal(scenes[1].text, "c d e f");
});
test("preserve short script lines without audio", () =>
  assert.equal(plan("one\ntwo three four five", 6)[0].text, "one"));
