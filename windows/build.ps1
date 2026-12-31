$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
[void][IO.Directory]::CreateDirectory("$PWD/release")
$files = 'src','server.mjs','Start-Studio.cmd','index.html','package.json','package-lock.json','tsconfig.json','vite.config.ts','LICENSE','THIRD_PARTY.md'
Compress-Archive -Path $files -DestinationPath release\source.zip -Force
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:exe /reference:System.IO.Compression.dll /reference:System.IO.Compression.FileSystem.dll /resource:release\source.zip,source.zip /out:release\AutoVideo-Studio-0.1.0-Setup.exe windows\Setup.cs
if ($LASTEXITCODE) { throw 'Installer compilation failed' }
