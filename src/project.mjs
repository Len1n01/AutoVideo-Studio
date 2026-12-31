// Project data shared by browser autosave and .avstudio files.
// File layout: "AVSTUDIO", header length (uint32 LE), JSON header, media bytes.
export const version = 1;
const magic = "AVSTUDIO";
const motions = ["zoom", "pan", "still"];
const bad = () => Error("Damaged project / Проект повреждён");
const need = (ok) => {
  if (!ok) throw bad();
};
/** Returns a copy with known fields only, or throws. */
export function check(p, ids) {
  need(p && typeof p.raw === "string");
  need([4, 6, 8].includes(p.step) && [720, 1080, 2160].includes(p.height));
  need(Array.isArray(p.scenes) && p.scenes.length);
  const known = (id) => {
    need(ids.includes(id));
    return id;
  };
  let start = 0;
  const scenes = p.scenes.map((s) => {
    need(s && typeof s.text === "string" && s.start === start);
    need(Number.isInteger(s.length) && s.length > 0);
    need(s.motion === undefined || motions.includes(s.motion));
    start += s.length;
    return {
      text: s.text,
      start: s.start,
      length: s.length,
      motion: s.motion,
      file: s.file === undefined ? undefined : known(s.file),
    };
  });
  const v = p.voice;
  if (v) {
    need(Number.isFinite(v.duration) && v.duration > 0);
    need(Array.isArray(v.weights) && v.weights.every(Number.isFinite));
  }
  return {
    raw: p.raw,
    step: p.step,
    height: p.height,
    subs: !!p.subs,
    fade: !!p.fade,
    gpu: !!p.gpu,
    scenes,
    voice: v
      ? { file: known(v.file), duration: v.duration, weights: v.weights }
      : undefined,
  };
}
/** @param {Map<string, File>} files */
export function pack(project, files) {
  const list = [...files];
  const header = new TextEncoder().encode(
    JSON.stringify({
      version,
      project,
      files: list.map(([id, f]) => ({
        id,
        name: f.name,
        type: f.type,
        size: f.size,
      })),
    }),
  );
  const size = new DataView(new ArrayBuffer(4));
  size.setUint32(0, header.length, true);
  return new Blob([magic, size.buffer, header, ...list.map(([, f]) => f)], {
    type: "application/octet-stream",
  });
}
/** @param {Blob} blob */
export async function unpack(blob) {
  const intro = await blob.slice(0, 12).arrayBuffer();
  if (
    intro.byteLength < 12 ||
    new TextDecoder().decode(intro.slice(0, 8)) !== magic
  )
    throw Error("Not an AutoVideo project / Это не проект AutoVideo");
  let at = 12 + new DataView(intro).getUint32(8, true);
  need(at <= blob.size);
  let header;
  try {
    header = JSON.parse(await blob.slice(12, at).text());
  } catch {
    throw bad();
  }
  if (header?.version > version)
    throw Error("Update the app to open this project / Обновите программу");
  need(header?.version === version && Array.isArray(header.files));
  /** @type {Map<string, File>} */
  const files = new Map();
  for (const f of header.files) {
    need(f && typeof f.id === "string" && !files.has(f.id));
    need(typeof f.name === "string" && typeof f.type === "string");
    need(Number.isInteger(f.size) && f.size >= 0 && at + f.size <= blob.size);
    files.set(
      f.id,
      new File([blob.slice(at, at + f.size)], f.name, { type: f.type }),
    );
    at += f.size;
  }
  need(at === blob.size);
  return { project: check(header.project, [...files.keys()]), files };
}
