# AutoVideo Studio

Turn a script and a recorded voiceover into a captioned, landscape MP4 in a local browser. Build a first cut in 4, 6 or 8 second scenes, replace individual visuals and preview changes before rendering. English and Russian controls. No cloud rendering service or API key required.

![Studio timeline and animated preview](docs/editor.png)

[16-second silent demo](docs/demo.mp4) · [Russian interface](docs/editor-ru.png) · [Editing guide](docs/guide.md) · [Roadmap](ROADMAP.md)

## Quick start

Use Node.js 24 with npm, a current Chrome or Edge browser, and FFmpeg with libx264 and AAC on PATH. Install from a trusted checkout.

```sh
npm ci
npm run build
npm start
```

Open [127.0.0.1:4317](http://127.0.0.1:4317). Press Ctrl+C in the terminal to stop. Windows users can also run Start-Studio.cmd after building. For the optional installer see [Windows setup](docs/guide.md#windows-setup).

## Create a video

1. Paste text or import TXT or JSON. Choose a scene length and click **Build timeline**.
2. Add an MP3 or WAV. The editor uses duration and recording levels to distribute script words. Check the alignment, especially with music or multiple speakers.
3. Click a scene, edit its text, attach an image or clip and choose a camera move. Preview with the player controls.
4. Choose 720p, 1080p or 4K. Click **Export MP4** and leave the tab open until the download finishes.

## How it works

React, TypeScript and Tailwind power the editor. The Remotion Player drives a frame-based Canvas composition with an animated SVG and Three.js vector rotations for planetary rings. The same drawing code generates JPEG frame batches for a loopback Node.js server. FFmpeg writes 30 fps H.264 video with optional AAC narration. The GPU option probes NVENC, Quick Sync and AMF before falling back to libx264. Drawing and JPEG preparation still use browser resources.

## Scope of 0.1.0

This is a single-session editor for short videos. Reloading clears edits. Captions come from the script. There is no speech-to-text model or word-level forced alignment. Source clip sound is muted. The project includes one procedural theme. Allow enough RAM and disk space for media, decoded audio and the final download.

## Development and terms

Run `npm test` and `npm run build`. See [contributing](CONTRIBUTING.md) for the browser checks. Report vulnerabilities privately using [the security policy](SECURITY.md).

Original project code is [MIT licensed](LICENSE). Remotion has separate eligibility and commercial licensing terms. Review [third-party notices](THIRD_PARTY.md) before using or distributing the application.
