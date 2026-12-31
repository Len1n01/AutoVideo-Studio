# Installation and editing

## Windows setup

Install Node.js 24 with npm and an FFmpeg distribution that includes libx264. Open a fresh terminal and verify node --version, npm --version and ffmpeg -version. Use an up-to-date Chrome or Edge.

Build the unsigned installer from the repository root in PowerShell with `./windows/build.ps1` (requires the .NET Framework 4.x compiler). Run release/AutoVideo-Studio-0.1.0-Setup.exe and confirm with Y. It extracts project sources to %LOCALAPPDATA%/AutoVideo-Studio/0.1.0, runs npm ci and npm run build and creates a desktop shortcut. The first install downloads npm packages. Existing installation directories are never overwritten. For a clean build check, --test installs to a unique temporary directory and skips the shortcut.

Start-Studio.cmd opens the browser and runs the service. Close the terminal to stop. To uninstall, stop the service, remove the versioned application folder and shortcut after checking for personal files. Keep Node and FFmpeg if used elsewhere.

## Inputs

- Use UTF-8 TXT. Short lines become separate scenes when no narration is attached. Longer scripts use about 2.3 words per second to estimate total time.
- JSON supports an array of strings, an array of objects with a text property or a scenes array as below. Import reads text only.
- Use MP3 or WAV under 512 MiB. The first channel is sampled for activity. Quiet frames get a smaller word allocation. The final scene is trimmed to the nearest frame. Use a clean narration track for best results.
- Add one JPEG, PNG, WebP, browser-decodable MP4 or WebM per scene. Visuals fill the frame with center cropping. Short videos loop. Clip audio is ignored.

```json
{"scenes":[{"text":"Beyond Earth"},{"text":"Silent worlds"}]}
```

## Editing

Build the timeline before editing individual scenes. Changing duration, importing a new script, adding or removing audio, or rebuilding regenerates text from the left panel. Visual settings are retained by slot where possible. The right panel changes the selected scene. Use its arrows to swap contents between slots. Scrub with the timeline slider. The captions option burns up to six words per group into the picture. Short titles on the generated background are already visible and do not need a duplicate caption.

## Export and troubleshooting

Use 720p for a quick pass, 1080p for general use or 3840 × 2160 for 4K. Export renders every frame, so real time playback speed is unrelated to encoding speed. Allow downloads and keep the tab active. If a GPU driver fails mid-export, uncheck GPU and retry. If an upload fails, check file size, format, available disk space and the local terminal. One export runs at a time. Abandoned jobs expire after two minutes of inactivity. Use the numeric loopback URL, not localhost. No project file is saved. Keep original media and scripts separately.
