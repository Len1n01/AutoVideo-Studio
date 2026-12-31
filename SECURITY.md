# Security

Only the latest 0.1.x release is supported. Use GitHub's private vulnerability reporting under Security if enabled. Otherwise open a public issue requesting a private contact channel without exploit details, credentials, recordings or personal data.

Run the server on loopback only. Do not expose it through a tunnel or proxy. Use trusted media, a patched browser and current FFmpeg. The browser posts frames and optional narration to a local process. Temporary files can remain after a crash. On shared machines check the system temporary directory for avs- folders after stopping the process.
