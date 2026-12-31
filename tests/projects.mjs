// Browser check for autosave and project files. Needs npm start and release/test.* media.
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const url = process.env.STUDIO_URL || "http://127.0.0.1:4317";
const file = "release/test.avstudio";
mkdirSync("release", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
const start = async () => {
  const p = await (await browser.newContext()).newPage();
  p.setDefaultTimeout(15000);
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => {
    console.error(e);
    process.exitCode = 1;
  });
  await p.goto(url);
  return p;
};
const saved = (p) => p.getByText("Saved in this browser").waitFor();
const input = (p, n) => p.locator("main input[type=file]").nth(n);
// Everything the user set up in edit() is still there, including media pixels.
const verify = async (p) => {
  await p.locator(".track").filter({ hasText: "test.wav" }).waitFor();
  assert.equal(await p.locator("aside textarea").nth(1).inputValue(), "Edited");
  assert.equal(await p.locator("aside select").inputValue(), "pan");
  assert.equal(await p.locator("header select").inputValue(), "720");
  assert.equal(
    await p.locator("input[type=checkbox]").nth(1).isChecked(),
    false,
  );
  await p.getByText("Reset visual").waitFor();
  await p.waitForFunction(() => {
    const c = document.querySelector("canvas");
    const d = c?.getContext("2d").getImageData(640, 60, 1, 1).data;
    return d && d[0] < 40 && d[1] > 200 && d[2] < 40;
  });
};
try {
  const p = await start();
  await saved(p);
  const green = await p.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 90;
    const x = c.getContext("2d");
    x.fillStyle = "#00ff00";
    x.fillRect(0, 0, 160, 90);
    return c.toDataURL("image/png").split(",")[1];
  });
  await input(p, 1).setInputFiles("release/test.wav");
  await p.locator(".track").waitFor();
  await input(p, 2).setInputFiles({
    name: "green.png",
    mimeType: "image/png",
    buffer: Buffer.from(green, "base64"),
  });
  await p.getByText("Reset visual").waitFor();
  await p.locator("aside select").selectOption("pan");
  await p.locator("header select").selectOption("720");
  await p.locator("input[type=checkbox]").nth(1).uncheck();
  await p.locator("aside textarea").nth(1).fill("Edited");
  await p.waitForTimeout(400);
  await saved(p);
  await p.reload();
  await verify(p);
  console.log("autosave survives reload");

  const download = p.waitForEvent("download");
  await p.getByRole("button", { name: "Save", exact: true }).click();
  await (await download).saveAs(file);
  const other = await start();
  await other.locator("header input[type=file]").setInputFiles(file);
  await verify(other);
  await other.waitForTimeout(400);
  await saved(other);
  await other.reload();
  await verify(other);
  console.log("project file opens in a clean browser profile");

  writeFileSync("release/bad.avstudio", "not a project");
  await other
    .locator("header input[type=file]")
    .setInputFiles("release/bad.avstudio");
  await other
    .getByRole("alert")
    .getByText("Not an AutoVideo project")
    .waitFor();
  await verify(other);
  console.log("a wrong file is refused and the project is kept");

  await p.getByRole("button", { name: "New", exact: true }).click();
  await p.locator(".track").waitFor({ state: "detached" });
  await p.waitForTimeout(400);
  await saved(p);
  await p.reload();
  await saved(p);
  assert.equal(await p.locator(".clip").count(), 4);
  const left = await p.evaluate(
    () =>
      new Promise((ok) => {
        indexedDB.open("autovideo-studio").onsuccess = (e) => {
          const r = e.target.result
            .transaction("files")
            .objectStore("files")
            .count();
          r.onsuccess = () => ok(r.result);
        };
      }),
  );
  assert.equal(left, 0);
  console.log("a new project removes stored media");
} finally {
  await browser.close();
}
