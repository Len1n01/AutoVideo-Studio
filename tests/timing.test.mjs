import test from "node:test";
import assert from "node:assert/strict";
import { parse, plan, caption } from "../src/timing.mjs";
test("script formats", () => {
  assert.equal(
    parse('{"scenes":[{"text":"Привет"},"Hello"]}', true),
    "Привет\nHello",
  );
  assert.throws(() => parse("[]", true));
  assert.throws(() => parse("  "));
});
for (const n of [4, 6, 8])
  test("audio sync " + n, () => {
    const raw = "a b c d e f g h i j k";
    const list = plan(raw, n, 13.25);
    assert.equal(list.length, Math.ceil(13.25 / n));
    assert.equal(list.at(-1).start + list.at(-1).length, 398);
    assert.equal(
      list
        .map((s) => s.text)
        .join(" ")
        .trim(),
      raw,
    );
  });
test("captions", () => assert.equal(caption("1 2 3 4 5 6 7 8", 0.8), "7 8"));
