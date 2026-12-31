import { analyze } from "./voice.mjs";
import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Player, type PlayerRef } from "@remotion/player";
import { Html5Audio, useCurrentFrame } from "remotion";
import {
  Aperture,
  Download,
  FileText,
  Mic,
  ImagePlus,
  Clapperboard,
  ArrowLeft,
  ArrowRight,
  Layers,
  Languages,
  SlidersHorizontal,
  MonitorPlay,
  FilePlus,
  FolderOpen,
  Save,
} from "lucide-react";
import { parse, plan, fps } from "./timing.mjs";
import { colors, draw, encode, seek, type Project, type Scene } from "./render";
import { pack, unpack } from "./project.mjs";
import { restore, store, type Saved } from "./store";
import "./style.css";
const sample = "Beyond Earth\nSilent worlds\nDistant stars\nNew horizons";
function Preview({ project }: { project: Project }) {
  const frame = useCurrentFrame(),
    ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const s = project.scenes.findLast((x) => frame >= x.start)!;
    let live = true;
    seek(s, frame)
      .then(() => {
        if (live && ref.current) draw(ref.current, project, frame);
      })
      .catch(console.warn);
    return () => {
      live = false;
    };
  }, [frame, project]);
  return (
    <>
      <canvas width={1280} height={720} ref={ref} />
      {project.voice && <Html5Audio src={project.voice} />}
    </>
  );
}
function loadMedia(file: File) {
  const el = file.type.startsWith("video")
    ? document.createElement("video")
    : new Image();
  if (el instanceof HTMLVideoElement) {
    el.muted = true;
    el.preload = "auto";
  }
  return new Promise<HTMLImageElement | HTMLVideoElement>((ok, fail) => {
    el.onload = el.onloadeddata = () => ok(el);
    el.onerror = () => fail(Error("Media / Формат"));
    el.src = URL.createObjectURL(file);
  });
}
// Stable ids let autosave skip media it has already stored.
const ids = new WeakMap<File, string>();
function idOf(file: File) {
  if (!ids.has(file)) ids.set(file, crypto.randomUUID());
  return ids.get(file)!;
}
function App() {
  const [ru, language] = useState(localStorage.getItem("lang") === "ru"),
    t = (a: string, b: string) => (ru ? b : a);
  const [raw, script] = useState(sample),
    [step, size] = useState(4);
  const [list, set] = useState<Scene[]>(() => plan(sample, 4)),
    [idx, select] = useState(0);
  const [voice, audio] = useState<{
    file: File;
    url: string;
    duration: number;
    weights: number[];
  }>();
  const [subs, captions] = useState(true),
    [fade, transition] = useState(true),
    [gpu, hardware] = useState(true);
  const [height, resolution] = useState(1080),
    [busy, status] = useState(""),
    [error, report] = useState("");
  const [frame, position] = useState(0);
  const [ready, begin] = useState(false),
    [saved, mark] = useState("");
  const player = useRef<PlayerRef>(null);
  const project = React.useMemo(
    () => ({ scenes: list, voice: voice?.url, subs, fade }),
    [list, voice, subs, fade],
  );
  const current = list[idx],
    total = list.at(-1)!.start + list.at(-1)!.length;
  useEffect(() => {
    const p = player.current!;
    const update = (e: { detail: { frame: number } }) =>
      position(e.detail.frame);
    p.addEventListener("frameupdate", update);
    return () => p.removeEventListener("frameupdate", update);
  }, []);
  function snapshot() {
    const files = new Map<string, File>();
    const add = (f: File) => {
      files.set(idOf(f), f);
      return idOf(f);
    };
    const data: Saved = {
      raw,
      step,
      height,
      subs,
      fade,
      gpu,
      scenes: list.map((s) => ({
        text: s.text,
        start: s.start,
        length: s.length,
        motion: s.motion,
        file: s.file && add(s.file),
      })),
      voice: voice && {
        file: add(voice.file),
        duration: voice.duration,
        weights: voice.weights,
      },
    };
    return { data, files };
  }
  async function load({
    project: p,
    files,
  }: {
    project: Saved;
    files: Map<string, File>;
  }) {
    for (const [id, f] of files) ids.set(f, id);
    const failed: string[] = [];
    const scenes = await Promise.all(
      p.scenes.map(async ({ file: id, ...s }): Promise<Scene> => {
        const file = id === undefined ? undefined : files.get(id)!;
        if (!file) return s;
        try {
          return { ...s, file, media: await loadMedia(file) };
        } catch {
          failed.push(file.name);
          return s;
        }
      }),
    );
    const sound = p.voice && files.get(p.voice.file)!;
    player.current?.pause();
    script(p.raw);
    size(p.step);
    resolution(p.height);
    captions(p.subs);
    transition(p.fade);
    hardware(p.gpu);
    set(scenes);
    audio(
      p.voice &&
        sound && {
          file: sound,
          url: URL.createObjectURL(sound),
          duration: p.voice.duration,
          weights: p.voice.weights,
        },
    );
    select(0);
    player.current?.seekTo(0);
    position(0);
    if (failed.length)
      report(t("Could not load: ", "Не загрузилось: ") + failed.join(", "));
  }
  useEffect(() => {
    document.documentElement.lang = ru ? "ru" : "en";
    localStorage.setItem("lang", ru ? "ru" : "en");
  }, [ru]);
  useEffect(() => {
    restore()
      .then((p) => p && load(p))
      .catch((e) => report(String(e)))
      .finally(() => begin(true));
  }, []);
  useEffect(() => {
    if (!ready) return;
    let waiting = true,
      live = true;
    mark("…");
    const save = () => {
      if (!waiting) return;
      waiting = false;
      const { data, files } = snapshot();
      store(data, files).then(
        () => live && mark("ok"),
        (e) => {
          console.warn(e);
          if (live) mark("failed");
        },
      );
    };
    const timer = setTimeout(save, 300);
    addEventListener("pagehide", save);
    return () => {
      live = false;
      clearTimeout(timer);
      removeEventListener("pagehide", save);
    };
  }, [ready, raw, step, list, voice, subs, fade, gpu, height]);
  const replace = () =>
    confirm(
      t(
        "Replace the current project? Save it to a file first if you need it.",
        "Заменить текущий проект? Если он нужен, сначала сохраните его в файл.",
      ),
    );
  function run(fn: () => unknown) {
    report("");
    Promise.resolve()
      .then(fn)
      .catch((e) => report(String(e)));
  }
  function rebuild(
    n = step,
    d = voice?.duration || 0,
    r = raw,
    weights = voice?.weights,
  ) {
    const next = plan(r, n, d, d ? weights : undefined);
    set(next.map((s, i) => ({ ...list[i], ...s })));
    size(n);
    select(0);
    player.current?.pause();
    player.current?.seekTo(0);
    position(0);
  }
  function edit(data: Partial<Scene>) {
    set(list.map((s, i) => (i === idx ? { ...s, ...data } : s)));
  }
  function move(delta: number) {
    const j = idx + delta;
    set(
      list.map((s, i) => ({
        ...list[i === idx ? j : i === j ? idx : i],
        start: s.start,
        length: s.length,
      })),
    );
    select(j);
    player.current?.seekTo(list[j].start);
  }
  function input(
    accept: string,
    icon: React.ReactNode,
    title: string,
    fn: (f: File) => Promise<void>,
  ) {
    return (
      <label className="pick">
        {icon}
        <span className="truncate">{title}</span>
        <input
          hidden
          type="file"
          accept={accept}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) run(() => fn(f));
          }}
        />
      </label>
    );
  }
  return (
    <fieldset disabled={!ready || !!busy}>
      <header>
        <Aperture className="logo" size={32} />
        <strong>
          AutoVideo <em>Studio</em>
        </strong>
        <span className="chip">LOCAL</span>
        <small role="status">
          {saved === "ok"
            ? t("Saved in this browser", "Сохранено в браузере")
            : saved === "failed"
              ? t(
                  "Autosave failed. Save to a file",
                  "Автосохранение не сработало. Сохраните в файл",
                )
              : ""}
        </small>
        <button
          className="ml-auto"
          onClick={() =>
            run(() => {
              if (!replace()) return;
              rebuild(4, 0, sample);
              set(plan(sample, 4));
              script(sample);
              audio(undefined);
            })
          }
        >
          <FilePlus size={16} />
          {t("New", "Новый")}
        </button>
        {input(
          ".avstudio",
          <FolderOpen size={16} />,
          t("Open", "Открыть"),
          async (f) => {
            const p = await unpack(f);
            if (replace()) await load(p);
          },
        )}
        <button
          onClick={() =>
            run(() => {
              const { data, files } = snapshot();
              const a = document.createElement("a");
              a.href = URL.createObjectURL(pack(data, files));
              a.download = "AutoVideo-project.avstudio";
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 60000);
            })
          }
        >
          <Save size={16} />
          {t("Save", "Сохранить")}
        </button>
        <button onClick={() => language(!ru)}>
          <Languages size={16} />
          {ru ? "EN" : "RU"}
        </button>
        <select value={height} onChange={(e) => resolution(+e.target.value)}>
          {[720, 1080, 2160].map((h) => (
            <option key={h} value={h}>
              {h === 2160 ? "4K" : h + "p"}
            </option>
          ))}
        </select>
        <button
          className="primary"
          onClick={() =>
            run(async () => {
              player.current?.pause();
              status("FFmpeg…");
              try {
                await encode(project, total, height, voice?.file, gpu, status);
              } finally {
                status("");
              }
            })
          }
        >
          <Download size={17} />
          {busy || t("Export MP4", "Экспорт MP4")}
        </button>
      </header>
      {error && (
        <div role="alert" className="text-red-300 px-6">
          {error}
        </div>
      )}
      <main>
        <aside>
          <h2>
            <FileText />
            {t("Script", "Сценарий")}
          </h2>
          <textarea value={raw} onChange={(e) => script(e.target.value)} />
          {input(
            ".txt,.json",
            <FileText />,
            t("Import TXT / JSON", "Загрузить TXT / JSON"),
            async (f) => {
              const r = parse(await f.text(), /\.json$/i.test(f.name));
              script(r);
              rebuild(step, voice?.duration, r);
            },
          )}
          <h3>{t("Scene length", "Длина сцены")}</h3>
          <div className="flex gap-2">
            {[4, 6, 8].map((n) => (
              <button
                key={n}
                className={"flex-1 " + (step === n ? "active" : "")}
                onClick={() => run(() => rebuild(n))}
              >
                {n}
                {t("s", "с")}
              </button>
            ))}
          </div>
          <button
            className="primary w-full"
            onClick={() => run(() => rebuild())}
          >
            <Layers />
            {t("Build timeline", "Создать сцены")}
          </button>
          <h3>{t("Voiceover", "Озвучка")}</h3>
          {input(
            ".mp3,.wav",
            <Mic />,
            voice?.file.name || "MP3 / WAV",
            async (file) => {
              const url = URL.createObjectURL(file),
                a = new Audio(url);
              await new Promise((ok, no) => {
                a.onloadedmetadata = ok;
                a.onerror = () => no(Error("Audio / Аудио"));
              });
              if (!Number.isFinite(a.duration))
                throw Error("Duration / Длительность");
              const weights = await analyze(file);
              rebuild(step, a.duration, raw, weights);
              audio({ file, url, duration: a.duration, weights });
            },
          )}
          {voice && (
            <button
              onClick={() =>
                run(() => {
                  rebuild(step, 0);
                  audio(undefined);
                })
              }
            >
              {t("Remove", "Убрать")} · {voice.duration.toFixed(2)}s
            </button>
          )}
        </aside>
        <section>
          <h2>
            <MonitorPlay />
            {t("Preview", "Просмотр")}
            <small className="ml-auto">16:9　·　30 FPS</small>
          </h2>
          <div
            className="screen"
            style={{ pointerEvents: busy ? "none" : "auto" }}
          >
            <Player
              ref={player}
              component={Preview}
              inputProps={{ project }}
              fps={fps}
              compositionWidth={1280}
              compositionHeight={720}
              durationInFrames={total}
              controls
              style={{ width: "100%" }}
            />
          </div>
        </section>
        <aside>
          <h2>
            <SlidersHorizontal />
            {t("Scene", "Сцена")} {idx + 1}
            <div className="ml-auto flex gap-1">
              <button disabled={!idx} onClick={() => move(-1)}>
                <ArrowLeft />
              </button>
              <button
                disabled={idx === list.length - 1}
                onClick={() => move(1)}
              >
                <ArrowRight />
              </button>
            </div>
          </h2>
          <textarea
            value={current.text}
            onChange={(e) => edit({ text: e.target.value })}
          />
          {input(
            "image/png,image/jpeg,image/webp,video/mp4,video/webm",
            <ImagePlus />,
            t("Image or video", "Фото или видео"),
            async (f) => edit({ media: await loadMedia(f), file: f }),
          )}
          {current.media && (
            <button onClick={() => edit({ media: undefined, file: undefined })}>
              {t("Reset visual", "Сбросить фон")}
            </button>
          )}
          <h3>{t("Camera", "Камера")}</h3>
          <select
            value={current.motion || "zoom"}
            onChange={(e) => edit({ motion: e.target.value })}
          >
            <option value="zoom">{t("Slow zoom", "Приближение")}</option>
            <option value="pan">{t("Pan right", "Панорама")}</option>
            <option value="still">{t("Static", "Без движения")}</option>
          </select>
          <h3>{t("Project", "Проект")}</h3>
          <label>
            <input
              type="checkbox"
              checked={subs}
              onChange={() => captions(!subs)}
            />
            {t("Auto captions", "Субтитры")}
          </label>
          <label>
            <input
              type="checkbox"
              checked={fade}
              onChange={() => transition(!fade)}
            />
            {t("Fade through black", "Затемнение")}
          </label>
          <label>
            <input
              type="checkbox"
              checked={gpu}
              onChange={() => hardware(!gpu)}
            />
            {t("GPU if available", "GPU при наличии")}
          </label>
        </aside>
      </main>
      <footer>
        <h2>
          <Clapperboard />
          {t("Timeline", "Монтаж")}
          <small>
            {list.length} {t("scenes", "сцен")}
          </small>
          <code className="ml-auto">
            {(frame / 30).toFixed(2)} / {(total / 30).toFixed(2)} s
          </code>
        </h2>
        <div className="overflow-auto">
          <div style={{ minWidth: list.length * 135 }}>
            <input
              aria-label="Seek"
              className="w-full"
              type="range"
              min="0"
              max={total - 1}
              value={Math.min(frame, total - 1)}
              onChange={(e) => {
                position(+e.target.value);
                player.current?.seekTo(+e.target.value);
              }}
            />
            <div className="flex gap-1">
              {list.map((s, i) => (
                <button
                  key={i}
                  style={{
                    flex: s.length,
                    background: colors[i % 4] + "23",
                    borderColor: idx === i ? colors[i % 4] : "transparent",
                  }}
                  className="clip"
                  onClick={() => {
                    select(i);
                    player.current?.seekTo(s.start);
                    position(s.start);
                  }}
                >
                  <small style={{ color: colors[i % 4] }}>
                    0{i + 1}　{(s.start / 30).toFixed(1)}s
                  </small>
                  <span className="truncate w-full">{s.text || "—"}</span>
                </button>
              ))}
            </div>
            {voice && (
              <div className="track">
                <Mic />
                {voice.file.name}
              </div>
            )}
          </div>
        </div>
      </footer>
    </fieldset>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
