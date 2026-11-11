// Systemowe okna: wybór folderu i otwarcie folderu w menedżerze plików.
const { execFile } = require('child_process');

// Okno otwiera proces w tle, więc Windows nie da mu fokusu i mogłoby się schować pod przeglądarką.
// Timer (działa w pętli okna dialogowego) podnosi je na wierzch, gdy tylko się pojawi.
const WINDOWS_PICKER = [
  "$ProgressPreference = 'SilentlyContinue'",
  'Add-Type -AssemblyName System.Windows.Forms',
  '[Console]::OutputEncoding = [Text.Encoding]::UTF8',
  'Add-Type @"',
  'using System; using System.Runtime.InteropServices;',
  'public static class KZ {',
  '  public delegate bool EnumProc(IntPtr h, IntPtr l);',
  '  [DllImport("user32.dll")] static extern bool EnumThreadWindows(uint t, EnumProc f, IntPtr l);',
  '  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint f);',
  '  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);',
  '  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);',
  '  [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();',
  '  public static int Raise() {',
  '    int n = 0;',
  '    EnumThreadWindows(GetCurrentThreadId(), (h, l) => {',
  '      if (IsWindowVisible(h)) { SetWindowPos(h, new IntPtr(-1), 0, 0, 0, 0, 0x0043); SetForegroundWindow(h); n++; }',
  '      return true;',
  '    }, IntPtr.Zero);',
  '    return n;',
  '  }',
  '}',
  '"@',
  '$d = New-Object System.Windows.Forms.FolderBrowserDialog',
  "$d.Description = 'Wybierz folder, do którego mają trafiać ujęcia pobrane z iPhone''a'",
  '$d.ShowNewFolderButton = $true',
  'if ($env:KZ_INITIAL -and (Test-Path -LiteralPath $env:KZ_INITIAL)) { $d.SelectedPath = $env:KZ_INITIAL }',
  '$t = New-Object System.Windows.Forms.Timer',
  '$t.Interval = 150',
  '$t.add_Tick({ if ([KZ]::Raise() -gt 0) { $t.Stop() } })',
  '$t.Start()',
  'if ($d.ShowDialog() -eq [System.Windows.Forms.DialogResult]::OK) { [Console]::Out.Write($d.SelectedPath) }',
  '$t.Dispose()',
].join('\n');

// PowerShell pisze na stderr też zwykły postęp w formacie CLIXML — wyciągamy tylko prawdziwe błędy.
function powershellErrors(stderr) {
  const text = String(stderr || '');
  if (!text.startsWith('#< CLIXML')) return text;
  return [...text.matchAll(/<S S="Error">([^<]*)/g)].map((m) => m[1].replace(/_x000D__x000A_/g, ' ')).join(' ');
}

// Zwraca wybraną ścieżkę albo null (anulowano). Odrzuca, gdy okna nie da się otworzyć.
function pickFolder(initial) {
  return new Promise((resolve, reject) => {
    const done = (err, stdout, stderr) => {
      const out = String(stdout || '').trim();
      if (err && err.code !== 1) return reject(err);
      // pusty wynik + błąd = okno się nie otworzyło (to nie to samo co „Anuluj”)
      const errors = powershellErrors(stderr).trim();
      if (!out && errors) return reject(new Error(errors.slice(0, 300)));
      resolve(out || null);
    };
    if (process.platform === 'win32') {
      execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-STA', '-EncodedCommand', Buffer.from(WINDOWS_PICKER, 'utf16le').toString('base64')],
        { env: { ...process.env, KZ_INITIAL: initial } }, done);
    } else if (process.platform === 'darwin') {
      execFile('osascript', ['-e', `POSIX path of (choose folder with prompt "Wybierz folder na ujęcia z iPhone'a" default location (POSIX file ${JSON.stringify(initial)}))`],
        (err, out) => done(err && /-128/.test(String(err.message)) ? null : err, out));
    } else {
      execFile('zenity', ['--file-selection', '--directory', '--title=Wybierz folder na ujęcia z iPhone\'a', `--filename=${initial}/`], done);
    }
  });
}

function openFolder(dir) {
  const cmd = process.platform === 'win32' ? 'explorer.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open';
  execFile(cmd, [dir], () => {});
}

module.exports = { pickFolder, openFolder };
