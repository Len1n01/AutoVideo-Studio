import { Vector3, Euler } from "three";
import { caption, fps } from "./timing.mjs";
export type Scene = {
  text: string;
  start: number;
  length: number;
  media?: HTMLImageElement | HTMLVideoElement;
  file?: File;
  motion?: string;
};
export type Project = {
  scenes: Scene[];
  subs: boolean;
  fade: boolean;
  voice?: string;
};
export const colors = ["#af88ff", "#44e2ce", "#ff9462", "#7ba7ff"];
const orbit = new Image();
orbit.src =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><circle cx="300" cy="300" r="292" fill="none" stroke="white" opacity=".45" stroke-dasharray="1 11" stroke-width="7"/><circle cx="300" cy="8" r="6" fill="white"/></svg>',
  );
function space(c: CanvasRenderingContext2D, t: number, i: number) {
  const color = colors[i % 4];
  c.fillStyle = "#08091a";
  c.fillRect(0, 0, 1280, 720);
  c.save();
  c.translate(893, 338);
  const halo = c.createRadialGradient(0, 0, 160, 0, 0, 710);
  halo.addColorStop(0, color + "aa");
  halo.addColorStop(0.36, color + "37");
  halo.addColorStop(1, "transparent");
  c.fillStyle = halo;
  c.fillRect(-1000, -500, 1580, 1050);
  for (let k = 1; k < 470; k++) {
    c.fillStyle = "rgba(255,255,255," + (0.5 + 0.44 * Math.sin(k + t)) + ")";
    c.fillRect(
      ((k * 513.13) % 1450) - 950,
      ((k * k * 77.6) % 950) - 470,
      k % 3,
      k % 3,
    );
  }
  c.save();
  c.rotate(t * 0.18);
  if (orbit.naturalWidth) c.drawImage(orbit, -287, -287, 574, 574);
  c.restore();
  const rot = new Euler(1.22 + 0.13 * Math.sin(t), t * 0.06, -0.39, "ZYX");
  const v = new Vector3();
  for (let pass = 0; pass < 2; pass++) {
    if (pass === 1) {
      const g = c.createRadialGradient(-90, -146, 0, 0, 0, 201);
      ["#fff4ec", color, "#38286a", "#100d24", "#090922", color].forEach(
        (a, n) => g.addColorStop([0, 0.24, 0.53, 0.77, 0.98, 1][n], a),
      );
      c.fillStyle = g;
      c.beginPath();
      c.arc(0, 0, 201, 0, 7);
      c.fill();
    }
    for (let k = 0; k < 22; k++) {
      const r = 249 + k * 5;
      c.beginPath();
      for (let a = 0; a <= 180; a++) {
        const theta = (a / 180 + pass) * Math.PI;
        v.set(Math.cos(theta) * r, Math.sin(theta) * r, 0).applyEuler(rot);
        c.lineTo(v.x, v.y);
      }
      c.strokeStyle = k % 5 === 0 ? "#fff9" : color + "88";
      c.lineWidth = k % 4 === 0 ? 3 : 1;
      c.stroke();
    }
  }
  c.restore();
}
export function draw(canvas: HTMLCanvasElement, p: Project, frame: number) {
  const c = canvas.getContext("2d")!;
  const i = Math.max(
      0,
      p.scenes.findLastIndex((s) => frame >= s.start),
    ),
    s = p.scenes[i];
  const local = frame - s.start,
    u = local / s.length,
    t = local / fps;
  c.setTransform(canvas.width / 1280, 0, 0, canvas.height / 720, 0, 0);
  c.fillStyle = "#050510";
  c.fillRect(0, 0, 1280, 720);
  c.save();
  if (p.fade)
    c.globalAlpha = Math.max(
      0,
      Math.min(
        1,
        i ? local / 9 : 1,
        i < p.scenes.length - 1 ? (s.length - local) / 9 : 1,
      ),
    );
  c.save();
  const scale =
    s.motion === "still" ? 1 : s.motion === "pan" ? 1.14 : 1 + 0.11 * u;
  c.translate(640 + (s.motion === "pan" ? 140 * (u - 0.5) : 0), 360);
  c.scale(scale, scale);
  c.translate(-640, -360);
  const m = s.media;
  if (m) {
    const video = m instanceof HTMLVideoElement;
    const w = video ? m.videoWidth : m.naturalWidth,
      h = video ? m.videoHeight : m.naturalHeight;
    const z = Math.max(1280 / w, 720 / h);
    if (w && h)
      c.drawImage(m, (1280 - w * z) / 2, (720 - h * z) / 2, w * z, h * z);
  } else space(c, t, i);
  c.restore();
  if (!m) {
    c.fillStyle = colors[i % 4];
    c.font = "bold 18px Arial";
    c.fillText("●    O R B I T     /     0" + (i + 1), 82, 205);
    c.fillStyle = "white";
    c.font = "bold 80px Arial";
    const words = s.text.split(/\s+/);
    for (let n = 0; n < 3 && words.length; n++) {
      let line = words.shift()!;
      while (words.length && c.measureText(line + " " + words[0]).width < 495)
        line += " " + words.shift();
      c.fillText(line, 80, 303 + n * 86, 500);
    }
  }
  if (
    p.subs &&
    s.text &&
    (m || s.text.split(/\s+/).length > 3 || s.text.length > 24)
  ) {
    const text = caption(s.text, u);
    c.font = "600 35px Arial";
    c.textAlign = "center";
    const w = Math.min(1140, c.measureText(text).width + 50);
    c.fillStyle = "#050712dc";
    c.beginPath();
    c.roundRect(640 - w / 2, 593, w, 70, 14);
    c.fill();
    c.fillStyle = "white";
    c.fillText(text, 640, 640, w - 34);
    c.textAlign = "left";
  }
  c.restore();
}
export async function seek(s: Scene, f: number) {
  const v = s.media;
  if (!(v instanceof HTMLVideoElement)) return;
  const at = ((f - s.start) / fps) % v.duration;
  if (Math.abs(v.currentTime - at) < 0.001 && !v.seeking) return;
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("Video timeout")), 10000);
    v.addEventListener(
      "seeked",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
    v.currentTime = at;
  });
}
async function post(path: string, body?: BodyInit) {
  const res = await fetch("/" + path, {
    method: "POST",
    headers: { "X-Studio": "1" },
    body,
  });
  if (!res.ok) throw Error("FFmpeg / " + res.status);
  return res;
}
export async function encode(
  p: Project,
  total: number,
  h: number,
  voice: File | undefined,
  gpu: boolean,
  progress: (s: string) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = (h * 16) / 9;
  canvas.height = h;
  const data = new FormData();
  data.set("height", String(h));
  data.set("gpu", String(gpu));
  if (voice) {
    data.set("voice", voice);
    data.set("wav", String(/\.wav$/i.test(voice.name)));
  }
  const { id, codec } = await (await post("begin", data)).json();
  try {
    let batch: Blob[] = [];
    for (let f = 0; f < total; f++) {
      const s = p.scenes.findLast((x) => x.start <= f)!;
      await seek(s, f);
      draw(canvas, p, f);
      batch.push(
        await new Promise<Blob>((yes, no) =>
          canvas.toBlob(
            (b) => (b ? yes(b) : no(Error("JPEG"))),
            "image/jpeg",
            0.94,
          ),
        ),
      );
      if (batch.length === 8 || f === total - 1) {
        await post(
          "frames/" + id,
          new Blob(batch, { type: "application/octet-stream" }),
        );
        progress(codec + " · " + Math.round(((f + 1) / total) * 100) + "%");
        batch = [];
      }
    }
    const file = await (await post("finish/" + id)).blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = "AutoVideo-" + h + "p.mp4";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  } catch (e) {
    await post("cancel/" + id);
    throw e;
  }
}
