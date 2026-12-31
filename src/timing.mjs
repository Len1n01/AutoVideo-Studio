export const fps = 30;
export function parse(raw, json = false) {
  if (json) {
    const value = JSON.parse(raw);
    const items = value?.scenes ?? value;
    if (!Array.isArray(items)) throw Error('JSON: ["text"]');
    raw = items
      .map((x) => {
        const t = typeof x === "string" ? x : x?.text;
        if (typeof t !== "string") throw Error('JSON: [{"text":"…"}]');
        return t;
      })
      .join("\n");
  }
  if (!raw.trim()) throw Error("Empty script / Пустой сценарий");
  return raw.trim();
}
/** @param {number[]} [weights] */
export function plan(raw, seconds, duration = 0, weights = undefined) {
  const lines = raw.trim().split(/\n+/);
  const words = parse(raw).split(/\s+/);
  const step = seconds * fps;
  const frames = duration
    ? Math.max(1, Math.round(duration * fps))
    : Math.max(
        1,
        Math.ceil(words.length / (seconds * 2.3)),
        raw.trim().split(/\n+/).length,
      ) * step;
  const count = Math.ceil(frames / step);
  return Array.from({ length: count }, (_, i) => {
    const start = i * step,
      end = Math.min(frames, start + step);

    const ratio = (f) =>
      weights?.length > frames ? weights[f] / weights[frames] : f / frames;
    const slice = words.slice(
      Math.round(ratio(start) * words.length),
      Math.round(ratio(end) * words.length),
    );
    return {
      start,
      length: end - start,
      text:
        !duration && count === lines.length ? lines[i].trim() : slice.join(" "),
    };
  });
}
export function caption(text, fraction) {
  const words = text.split(/\s+/);
  const from =
    Math.floor((Math.min(0.999999, fraction) * words.length) / 6) * 6;
  return words.slice(from, from + 6).join(" ");
}
