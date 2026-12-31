import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync("release", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.on("pageerror", (e) => console.error(e));
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  await p.goto(process.env.STUDIO_URL || "http://127.0.0.1:4317");
  await p.locator("canvas").waitFor();
  await p.waitForTimeout(800);
  await p.screenshot({ path: "docs/editor.png", fullPage: true });
  const inputs = p.locator("main input[type=file]");
  const exportVideo = async (h, name) => {
    await p.locator("header select").selectOption(String(h));
    const download = p.waitForEvent("download", { timeout: 180000 });
    await p.locator("header .primary").click();
    const result = await Promise.race([
      download,
      p
        .getByRole("alert")
        .waitFor({ timeout: 180000 })
        .then(async () => {
          throw Error(await p.getByRole("alert").innerText());
        }),
    ]);
    await result.saveAs(name);
    const streams = JSON.parse(
      execFileSync("ffprobe", [
        "-v",
        "error",
        "-show_streams",
        "-of",
        "json",
        name,
      ]),
    ).streams;
    console.log(
      name,
      streams.map((s) => [s.codec_name, s.height, s.duration]),
    );
    assert.equal(streams[0].height, h);
    assert.equal(streams[0].codec_name, "h264");
    if (name.startsWith("release")) assert.equal(streams[1].codec_name, "aac");
  };
  if (process.argv.includes("--demo")) await exportVideo(720, "docs/demo.mp4");
  await p.getByText("RU", { exact: true }).click();
  await inputs.nth(0).setInputFiles({
    name: "test.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      '["За пределами Земли","Безмолвные миры","Далёкие звёзды","Новые горизонты"]',
    ),
  });
  await p.waitForTimeout(500);
  await p.screenshot({ path: "docs/editor-ru.png", fullPage: true });
  if (process.argv.includes("--smoke")) {
    for (const [ext, h] of [
      ["wav", 1080],
      ["mp3", 2160],
    ]) {
      await inputs.nth(1).setInputFiles("release/test." + ext);
      await p
        .locator(".track")
        .getByText("test." + ext)
        .or(p.locator(".track").filter({ hasText: "test." + ext }))
        .first()
        .waitFor();
      await inputs
        .nth(2)
        .setInputFiles(h === 1080 ? "release/test.mp4" : "docs/editor.png");
      await p.getByText("Сбросить фон").waitFor();
      if (h === 2160) await p.locator("input[type=checkbox]").last().uncheck();
      await exportVideo(h, "release/test-" + h + ".mp4");
    }
  }
} finally {
  await browser.close();
}
