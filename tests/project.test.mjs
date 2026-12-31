import { pack, unpack } from "../src/project.mjs";
import test from "node:test";
import assert from "node:assert/strict";
const project = () => ({
  raw: "Привет\nworld",
  step: 4,
  height: 1080,
  subs: true,
  fade: false,
  gpu: true,
  scenes: [
    { text: "Привет", start: 0, length: 120, motion: "pan", file: "a" },
    { text: "world", start: 120, length: 45, motion: undefined, file: "a" },
  ],
  voice: { file: "b", duration: 5.5, weights: [0, 1, 1.025] },
});
const files = () =>
  new Map([
    [
      "a",
      new File([new Uint8Array([1, 2, 3])], "фото.png", { type: "image/png" }),
    ],
    [
      "b",
      new File([new Uint8Array([9, 8])], "voice.mp3", { type: "audio/mpeg" }),
    ],
  ]);
test("project file keeps edits and media", async () => {
  const back = await unpack(pack(project(), files()));
  assert.deepEqual(back.project, project());
  assert.equal(back.files.size, 2);
  const photo = back.files.get("a");
  assert.equal(photo.name, "фото.png");
  assert.equal(photo.type, "image/png");
  assert.deepEqual([...(await photo.bytes())], [1, 2, 3]);
  assert.deepEqual([...(await back.files.get("b").bytes())], [9, 8]);
});
test("project without media", async () => {
  const p = { ...project(), voice: undefined };
  p.scenes = p.scenes.map((s) => ({ ...s, file: undefined }));
  assert.deepEqual((await unpack(pack(p, new Map()))).project, p);
});
test("reject other, cut and extended files", async () => {
  const whole = pack(project(), files());
  await assert.rejects(unpack(new Blob(["hello"])), /Not an AutoVideo/);
  await assert.rejects(unpack(new Blob(["x".repeat(99)])), /Not an AutoVideo/);
  for (const n of [12, 40, whole.size - 1])
    await assert.rejects(unpack(whole.slice(0, n)), /Damaged/);
  await assert.rejects(unpack(new Blob([whole, "x"])), /Damaged/);
});
test("reject a newer project version", async () => {
  const bytes = await pack(project(), files()).bytes();
  const at = Buffer.from(bytes).indexOf('"version":1') + 10;
  bytes[at] = "9".charCodeAt(0);
  await assert.rejects(unpack(new Blob([bytes])), /Update the app/);
});
test("reject invalid project fields", async () => {
  for (const change of [
    { scenes: [] },
    { step: 5 },
    { height: 1 },
    { scenes: [{ text: "a", start: 1, length: 9 }] },
    { scenes: [{ text: "a", start: 0, length: 9, file: "missing" }] },
    { voice: { file: "b", duration: 0, weights: [] } },
  ])
    await assert.rejects(
      unpack(pack({ ...project(), ...change }, files())),
      /Damaged/,
      JSON.stringify(change),
    );
});
