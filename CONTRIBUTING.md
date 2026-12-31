# Contributing

Use Node 24. Run npm ci, npm test and npm run build. Keep timing changes covered by deterministic tests. Format edited sources with Prettier. Include English and Russian labels for UI changes.

For end-to-end checks start npm start, then run the following in another terminal with Chrome, FFmpeg and FFprobe installed. Use a clean checkout. These checks regenerate example assets.

```sh
node -e "require('fs').mkdirSync('release',{recursive:true})"
ffmpeg -y -v error -f lavfi -i sine=frequency=440:duration=1.3 release/test.wav
ffmpeg -y -v error -i release/test.wav release/test.mp3
ffmpeg -y -v error -f lavfi -i testsrc2=size=640x360:duration=1 release/test.mp4
node tests/browser.mjs --demo --smoke
node tests/projects.mjs
```

Open a focused PR with steps to reproduce, checks performed and screenshots for UI changes. Use only redistributable examples and omit personal paths, credentials and private recordings. Contributions are under the repository MIT license.
