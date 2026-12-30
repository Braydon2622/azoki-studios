$ErrorActionPreference = 'Continue'
$out = "$PWD\results"; New-Item -ItemType Directory -Force $out | Out-Null
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class U { [DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y); [DllImport("user32.dll")] public static extern void mouse_event(uint f,uint x,uint y,uint d,UIntPtr e);
 [DllImport("user32.dll")] public static extern IntPtr FindWindow(string c,string n); [DllImport("user32.dll")] public static extern IntPtr FindWindowEx(IntPtr p,IntPtr a,string c,string n); [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h); [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr h,uint m,IntPtr w,IntPtr l);
 public static IntPtr List(){ IntPtr v=FindWindowEx(FindWindow("Progman",null),IntPtr.Zero,"SHELLDLL_DefView",null),w=IntPtr.Zero; while(v==IntPtr.Zero){ w=FindWindowEx(IntPtr.Zero,w,"WorkerW",null); if(w==IntPtr.Zero)break; v=FindWindowEx(w,IntPtr.Zero,"SHELLDLL_DefView",null);} return FindWindowEx(v,IntPtr.Zero,"SysListView32",null);} }
"@
$log = @()
function Shot($n) { try { $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $m = New-Object System.Drawing.Bitmap $b.Width, $b.Height; $g = [System.Drawing.Graphics]::FromImage($m); $g.CopyFromScreen(0, 0, 0, 0, $m.Size); $m.Save("$out\$n.png"); "$n $($b.Width)x$($b.Height)" } catch { "$n shot failed: $_" } }
function Icons($n) { $h = [U]::List(); "icons $n : list window $h, visible " + [U]::IsWindowVisible($h) + ', count ' + [U]::SendMessage($h, 0x1004, [IntPtr]::Zero, [IntPtr]::Zero) }
$log += (Get-CimInstance Win32_OperatingSystem).Caption; $log += (Get-CimInstance Win32_VideoController | ForEach-Object Name)
# an invented desktop
$d = [Environment]::GetFolderPath('Desktop'); $log += "desktop: $d"
foreach ($f in 'Projects', 'Photos', 'Recipes') { New-Item -ItemType Directory -Force "$d\$f" | Out-Null }; 1..9 | ForEach-Object { Set-Content "$d\Projects\part $_.txt" 'x' }
Set-Content "$d\notes.txt" 'hello'; Set-Content "$d\old list.txt" 'to the whirlpool'; Set-Content "$d\song.mp3" 'x'; Set-Content "$d\trip.mp4" 'x'; Set-Content "$d\backup.zip" 'x'; Set-Content "$d\budget.xlsx" 'x'
$m = New-Object System.Drawing.Bitmap 320, 200; $g = [System.Drawing.Graphics]::FromImage($m); $g.Clear([System.Drawing.Color]::Coral); $m.Save("$d\sunset.png")
(New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 4; $log += Shot '0-before'; $log += Icons 'before'
Expand-Archive 'apps\Desktop-Reef-Windows.zip' 'x' -Force; $exe = (Get-ChildItem x -Recurse -Filter 'Desktop Reef.exe' | Select-Object -First 1).FullName
$c = "$out\check"; New-Item -ItemType Directory -Force $c | Out-Null
$p = Start-Process $exe -ArgumentList '--check', "`"$c`"" -PassThru; Start-Sleep 20; $log += Shot '1-check'; if (-not $p.WaitForExit(90000)) { $log += 'check did not finish'; $p.Kill() } else { $log += 'check exit code ' + $p.ExitCode }
Start-Sleep 4; $log += Icons 'after check'; $log += Shot '2-after-check'
$q = Start-Process $exe -PassThru -RedirectStandardOutput "$out\app.txt" -RedirectStandardError "$out\app-err.txt"; Start-Sleep 25; $log += 'alive: ' + (-not $q.HasExited); $log += Icons 'while running'; $log += Shot '3-running'
$fam = { $all = Get-CimInstance Win32_Process; $ids = @($q.Id); do { $n = $ids.Count; $ids += $all | Where-Object { $ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId } | ForEach-Object ProcessId } while ($ids.Count -gt $n); $ids | ForEach-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue } }
$a = (& $fam | Measure-Object -Property CPU -Sum).Sum; Start-Sleep 15; $z = & $fam; $b = ($z | Measure-Object -Property CPU -Sum).Sum; $log += 'CPU, percent of one core (no graphics card here): ' + [math]::Round(($b - $a) / 15 * 100); $log += 'memory MB: ' + [math]::Round((($z | Measure-Object -Property WorkingSet64 -Sum).Sum) / 1MB)
# close the welcome window if there is one, then a person's drag: pick the first icon up and hold it over the water
Get-Process | Where-Object { $_.MainWindowTitle -match 'Desktop Reef' } | ForEach-Object { $_.CloseMainWindow() | Out-Null }; Start-Sleep 2; $log += Shot '4-closed'; [U]::SetCursorPos(512, 14) | Out-Null; Start-Sleep 4; $log += Shot '4b-timebar'; [U]::SetCursorPos(118, 25) | Out-Null; Start-Sleep 1; [U]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep 1; [U]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep 5; $log += Shot '4c-folder'
[U]::SetCursorPos(38, 130) | Out-Null; Start-Sleep 1; [U]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); for ($i = 0; $i -lt 24; $i++) { [U]::SetCursorPos(38 + $i * 12, 130 + $i * 6) | Out-Null; Start-Sleep -Milliseconds 60 }; Start-Sleep 3; $log += Shot '5-dragging'; [U]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep 5; $log += Shot '6-dropped'
# a new download
$dl = "$env:USERPROFILE\Downloads"; New-Item -ItemType Directory -Force $dl | Out-Null; [IO.File]::WriteAllBytes("$dl\holiday photos.zip", (New-Object byte[] 30000000)); Start-Sleep 45; $log += Shot '7-download'
# a file into the whirlpool: 'old list.txt' sits in the second column
$sh = New-Object -ComObject Shell.Application; $bin = $sh.Namespace(10); $log += 'bin before: ' + $bin.Items().Count
[U]::SetCursorPos(118, 408) | Out-Null; Start-Sleep 1; [U]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero); for ($i = 0; $i -lt 20; $i++) { [U]::SetCursorPos(118 + $i * 9, 408) | Out-Null; Start-Sleep -Milliseconds 80 }; Start-Sleep 4
$w = (Get-Content "$out\app.txt" | Select-String 'whirlpool open at (\d+),(\d+)' | Select-Object -Last 1).Matches[0].Groups; $log += "whirlpool: $($w[1].Value),$($w[2].Value)"
$x0 = 298; $y0 = 408; for ($i = 1; $i -le 20; $i++) { [U]::SetCursorPos($x0 + ([int]$w[1].Value - $x0) * $i / 20, $y0 + ([int]$w[2].Value - $y0) * $i / 20) | Out-Null; Start-Sleep -Milliseconds 80 }; Start-Sleep 2; $log += Shot '7b-over-whirlpool'; [U]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero); Start-Sleep 8; $log += Shot '7c-after-whirlpool'
$log += 'bin after: ' + $bin.Items().Count + ' (' + (($bin.Items() | ForEach-Object Name) -join ', ') + '), still on the desktop: ' + (Test-Path "$d\old list.txt")
# full window: it should rest
$n = Start-Process notepad -PassThru -WindowStyle Maximized; Start-Sleep 6; $a = (& $fam | Measure-Object -Property CPU -Sum).Sum; Start-Sleep 10; $b = (& $fam | Measure-Object -Property CPU -Sum).Sum; $log += 'CPU while covered: ' + [math]::Round(($b - $a) / 10 * 100); Stop-Process -Id $n.Id -Force -ErrorAction SilentlyContinue
# killed the hard way: the real icons must come back
Stop-Process -Id $q.Id -Force; Start-Sleep 6; $log += Icons 'after a crash'; $log += Shot '8-after-crash'
$log += Get-WinEvent -FilterHashtable @{ LogName = 'Application'; ProviderName = 'Application Error' } -MaxEvents 5 -ErrorAction SilentlyContinue | ForEach-Object { $_.Message }
$log | Out-File "$out\log.txt" -Encoding utf8; $log
