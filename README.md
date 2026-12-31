# AutoVideo Studio

**English** · [Русский](README.ru.md)

[![Build and package](https://github.com/Len1n01/AutoVideo-Studio/actions/workflows/ci.yml/badge.svg)](https://github.com/Len1n01/AutoVideo-Studio/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/Len1n01/AutoVideo-Studio)](https://github.com/Len1n01/AutoVideo-Studio/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Turn a script and a recorded voiceover into a captioned MP4, in your browser, on your own computer. No cloud rendering, no account, no API key.

![Demo: four animated scenes made from a four-line script](docs/demo.gif)

[Watch the full demo (16 s, silent)](docs/demo.mp4) · [Download](https://github.com/Len1n01/AutoVideo-Studio/releases/latest) · [Editing guide](docs/guide.md) · [Roadmap](ROADMAP.md)

## Features

- **Script to timeline.** Paste text or import TXT or JSON, and get scenes of 4, 6 or 8 seconds.
- **Voiceover timing.** Add an MP3 or WAV. Script words are spread over the recording by its length and loudness, so quiet parts get fewer words.
- **Your own visuals.** Put an image or video clip in any scene, or keep the built-in animated planet.
- **Camera moves.** Slow zoom, pan or static, chosen per scene.
- **Burned-in captions** and fades through black, each with one checkbox.
- **MP4 export** in 720p, 1080p or 4K at 30 fps. NVIDIA, Intel and AMD encoders are tried first, with a CPU fallback.
- **Saved projects.** Edits and media are autosaved in your browser. Save a project to one `.avstudio` file to back it up or move it to another computer.
- **English and Russian interface.**

![The editor: script on the left, preview in the middle, scene settings on the right, timeline below](docs/editor.png)

## Install

You need:

- [Node.js 24](https://nodejs.org/) with npm
- [FFmpeg](https://ffmpeg.org/download.html) with libx264 and AAC, available on PATH
- A current version of Chrome or Edge

Check the first two in a terminal:

```sh
node --version
ffmpeg -version
```

### Windows installer

Download `AutoVideo-Studio-0.1.0-Setup.exe` from the [latest release](https://github.com/Len1n01/AutoVideo-Studio/releases/latest), run it and confirm with `Y`. It downloads the npm packages, builds the app and creates a desktop shortcut. Node.js and FFmpeg must already be installed.

The installer is not code-signed, so Windows may show a warning. You can compare the file with `SHA256SUMS.txt` in the release, or install from source instead.

### From source

```sh
git clone https://github.com/Len1n01/AutoVideo-Studio.git
cd AutoVideo-Studio
npm ci
npm run build
npm start
```

Open <http://127.0.0.1:4317>. Use this exact address, because `localhost` is rejected. Press `Ctrl+C` in the terminal to stop.

## Make your first video

1. Paste your script, one short line per scene.
2. Choose a scene length and click **Build timeline**.
3. Optional: add your voiceover under **Voiceover**, then check that the text matches the speech.
4. Click a scene to edit its text, add an image or clip, and choose a camera move.
5. Choose a resolution and click **Export MP4**. Keep the tab open until the download finishes.
6. Click **Save** to keep the whole project, with its media, in one file. **Open** loads it again.

You can also import scenes as JSON:

```json
{ "scenes": [{ "text": "Beyond Earth" }, { "text": "Silent worlds" }] }
```

## Current limits

This is an early version for short videos.

- The browser keeps one project at a time, and clearing site data removes it. Save important projects to a file.
- Saved projects are newer than the 0.1.0 release. Until the next release, install from source to get them.
- Voiceover timing is approximate. There is no speech recognition or word-level alignment.
- Sound from inserted video clips is muted.
- Output is landscape 16:9 only, with one built-in theme.

SRT export is on the [roadmap](ROADMAP.md).

## Troubleshooting

| Problem | What to do |
|---|---|
| The page shows `Forbidden` | Open `http://127.0.0.1:4317`, not `localhost` |
| Export fails straight away | Check that `ffmpeg -version` works in a new terminal, then restart the app |
| Export fails partway through | Turn off **GPU if available** and try again |
| A voiceover is not accepted | Use an MP3 or WAV file under 512 MiB |

More help is in the [editing guide](docs/guide.md#export-and-troubleshooting).

## How it works

The editor is built with React, TypeScript and Tailwind. Remotion Player runs the preview, and a canvas draws every frame. Export uses the same drawing code: the browser sends JPEG frames to a small Node.js server on your computer, and FFmpeg encodes them as H.264 video with AAC audio.

## Contributing

Bug reports, ideas and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md) or [open an issue](https://github.com/Len1n01/AutoVideo-Studio/issues). Please report security problems privately, as described in [SECURITY.md](SECURITY.md).

```sh
npm test
npm run build
```

## License

The original code is under the [MIT license](LICENSE). Remotion has its own license, and larger companies may need a paid one. See [THIRD_PARTY.md](THIRD_PARTY.md) before commercial use or redistribution.
