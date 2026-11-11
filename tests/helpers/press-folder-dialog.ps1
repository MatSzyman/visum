param([int]$ServerPid = 0, [string]$Button = '1')  # 1 = OK (IDOK), 2 = Anuluj (IDCANCEL)
# Znajduje okno wyboru folderu otwarte przez proces-dziecko serwera, raportuje czy jest widoczne i na wierzchu,
# a potem wysyła mu WM_COMMAND (jak kliknięcie przycisku). Nie wysyła żadnych klawiszy.
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class W {
  [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
}
'@
$A = [System.Windows.Automation.AutomationElement]
for ($i = 0; $i -lt 60; $i++) {
  $pids = (Get-CimInstance Win32_Process -Filter "ParentProcessId=$ServerPid AND Name='powershell.exe'").ProcessId
  foreach ($procId in $pids) {
    $cond = New-Object System.Windows.Automation.PropertyCondition($A::ProcessIdProperty, [int]$procId)
    foreach ($win in $A::RootElement.FindAll([System.Windows.Automation.TreeScope]::Children, $cond)) {
      $bc = New-Object System.Windows.Automation.PropertyCondition($A::AutomationIdProperty, $Button)
      $btn = $win.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $bc)
      if ($btn) {
        $h = [IntPtr]$win.Current.NativeWindowHandle
        $topmost = ([W]::GetWindowLong($h, -20) -band 0x8) -ne 0
        Write-Output ("okno: {0} | widoczne: {1} | na wierzchu (topmost): {2} | aktywne: {3} | przycisk: {4}" -f $win.Current.Name, [W]::IsWindowVisible($h), $topmost, ([W]::GetForegroundWindow() -eq $h), $btn.Current.Name)
        [void][W]::SendMessage($h, 0x0111, [IntPtr][int]$Button, [IntPtr]$btn.Current.NativeWindowHandle)
        exit 0
      }
    }
  }
  Start-Sleep -Milliseconds 250
}
Write-Output 'nie znaleziono okna wyboru folderu'
exit 1
