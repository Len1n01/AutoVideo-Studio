using System;
using System.IO;
using System.IO.Compression;
using System.Diagnostics;
using System.Reflection;

class StudioSetup {
 static void Run(string cwd,string command) {
  var info = new ProcessStartInfo("cmd.exe", "/d /c " + command);
  info.WorkingDirectory = cwd;
  info.UseShellExecute = false;
  using (var process = Process.Start(info)) {
   process.WaitForExit();
   if (process.ExitCode != 0) throw new Exception(command + " failed. Check Node.js 24, npm, FFmpeg and network access.");
  }
 }
 static int Main(string[] args) {
  bool test = args.Length==1 && args[0]=="--test";
  try {
   string target = Path.Combine(test?Path.GetTempPath():Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "AutoVideo-Studio",test?Guid.NewGuid().ToString():"0.1.0");
   Console.WriteLine("AutoVideo Studio 0.1.0 - install to " + target);
   if (Directory.Exists(target)) throw new Exception("Folder already exists. Open Start-Studio.cmd there or choose a different version.");
   if(!test){Console.WriteLine("Install from embedded sources using npm and add a desktop shortcut? [Y/N]");
    if(Console.ReadKey().Key!=ConsoleKey.Y)return 0;}
   Run(Path.GetTempPath(),"node -e \"if(parseInt(process.versions.node)<24)process.exit(1)\" && npm --version && ffmpeg -version >nul");
   Directory.CreateDirectory(target);
   using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("source.zip"))
   using(var zip=new ZipArchive(stream,ZipArchiveMode.Read))zip.ExtractToDirectory(target);
   Run(target,"npm ci && npm run build");
   if(!test)Run(target,"powershell.exe -NoProfile -Command \"$s=(New-Object -ComObject WScript.Shell).CreateShortcut([IO.Path]::Combine([Environment]::GetFolderPath('Desktop'),'AutoVideo Studio 0.1.0.lnk')); $s.TargetPath=[IO.Path]::Combine($pwd.Path,'Start-Studio.cmd'); $s.WorkingDirectory=$pwd.Path; $s.Save()\"");
   Console.WriteLine("Ready. Run Start-Studio.cmd.");
   return 0;
  } catch(Exception e) { Console.Error.WriteLine(e.Message); if(!test)Console.ReadLine();return 1; }
 }
}
