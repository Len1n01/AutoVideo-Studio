import express from "express";
import multer from "multer";
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const app = express(),
  port = Number(process.env.PORT || 4317);
const temp = mkdtempSync(join(tmpdir(), "avs-"));
process.on("exit", () => rmSync(temp, { recursive: true, force: true }));
const upload = multer({
  dest: temp,
  limits: { fileSize: 512 * 1024 ** 2, files: 1 },
});
const jobs = new Map();
const url = "http://127.0.0.1:" + port;
app.use((req, res, next) => {
  if (
    req.headers.host !== "127.0.0.1:" + port ||
    (req.method !== "GET" &&
      (req.headers.origin !== url || req.headers["x-studio"] !== "1"))
  )
    return res.sendStatus(403);
  res.set("Cross-Origin-Resource-Policy", "same-origin");
  next();
});
app.use(express.static("dist"));
function probe(height) {
  for (const codec of ["h264_nvenc", "h264_qsv", "h264_amf"]) {
    const r = spawnSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-f",
        "lavfi",
        "-i",
        "color=s=" + (height * 16) / 9 + "x" + height,
        "-frames:v",
        "1",
        "-c:v",
        codec,
        "-f",
        "null",
        "-",
      ],
      { timeout: 5000, windowsHide: true },
    );
    if (r.status === 0) return codec;
  }
  return "libx264";
}
app.post("/begin", upload.single("voice"), (req, res) => {

  const h = Number(req.body.height);
  if (jobs.size || ![720, 1080, 2160].includes(h)) {
    if (req.file) rmSync(req.file.path, { force: true });
    return res.sendStatus(jobs.size ? 409 : 400);
  }
  const codec = req.body.gpu === "true" ? probe(h) : "libx264";
  const id = randomUUID(),
    file = join(temp, id + ".mp4");
  const args = [
    "-v",
    "error",
    "-f",
    "image2pipe",
    "-framerate",
    "30",
    "-c:v",
    "mjpeg",
    "-i",
    "pipe:0",
  ];
  if (req.file)
    args.push(
      "-protocol_whitelist",
      "file",
      "-f",
      req.body.wav === "true" ? "wav" : "mp3",
      "-i",
      req.file.path,
      "-map",
      "0:v",
      "-map",
      "1:a",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
    );
  args.push(
    "-vf",
    "scale=" + (h * 16) / 9 + ":" + h + ",format=yuv420p",
    "-c:v",
    codec,
    ...(codec === "libx264"
      ? ["-preset", "veryfast", "-crf", "18"]
      : ["-b:v", h === 2160 ? "40M" : "10M"]),
    "-movflags",
    "+faststart",
    file,
  );
  const child = spawn("ffmpeg", args, { windowsHide: true });
  const job = {
    child,
    file,
    voice: req.file?.path,
    error: "",
    last: Date.now(),
  };
  child.stderr.on("data", (d) => (job.error = (job.error + d).slice(-500)));
  child.stdin.on("error", () => {});
  job.done = new Promise((resolve) => {
    child.on("error", () => resolve(-1));
    child.on("close", resolve);
  });
  jobs.set(id, job);
  res.json({ id, codec });
});
function clean(id) {
  const j = jobs.get(id);
  if (!j) return;
  jobs.delete(id);
  j.child.kill();
  j.done
    .then(() => {
      for (const path of [j.file, j.voice])
        if (path) rmSync(path, { force: true });
    })
    .catch(console.error);
}
setInterval(() => {
  for (const [id, j] of jobs) if (Date.now() - j.last > 120000) clean(id);
}, 15000);
app.post(
  "/frames/:id",
  express.raw({ type: "application/octet-stream", limit: "64mb" }),
  async (req, res) => {
    const j = jobs.get(req.params.id);
    if (!j || !Buffer.isBuffer(req.body)) return res.sendStatus(400);
    j.last = Date.now();
    await new Promise((resolve, reject) =>
      j.child.stdin.write(req.body, (e) => (e ? reject(e) : resolve())),
    );
    res.sendStatus(200);
  },
);
app.post("/cancel/:id", (req, res) => {
  clean(req.params.id);
  res.sendStatus(200);
});
app.post("/finish/:id", async (req, res) => {
  const id = req.params.id,
    j = jobs.get(id);
  if (!j) return res.sendStatus(404);
  j.child.stdin.end();
  if ((await j.done) !== 0) {
    console.error(j.error);
    clean(id);
    return res.sendStatus(500);
  }
  res.download(j.file, "studio.mp4", () => clean(id));
});
app.use((err, req, res, next) => {
  console.error(err.message);
  res.sendStatus(500);
});
app.listen(port, "127.0.0.1", (err) => {
  if (err) {
    console.error(
      err.code === "EADDRINUSE"
        ? "Port " + port + " is busy. Close the other AutoVideo Studio first."
        : err.message,
    );
    process.exit(1);
  }
  console.log(url);
  if (process.env.STUDIO_OPEN === "1" && process.platform === "win32")
    spawn("explorer.exe", [url]);
});
