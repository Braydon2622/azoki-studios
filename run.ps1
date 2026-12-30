$ErrorActionPreference = 'Continue'
$out = "$PWD\results"; New-Item -ItemType Directory -Force $out | Out-Null
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Shot($n) { try { $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $m = New-Object System.Drawing.Bitmap $b.Width, $b.Height; $g = [System.Drawing.Graphics]::FromImage($m); $g.CopyFromScreen(0, 0, 0, 0, $m.Size); $m.Save("$out\$n.png"); "$n $($b.Width)x$($b.Height)" } catch { "$n shot failed: $_" } }
$log = @(); $log += (Get-CimInstance Win32_OperatingSystem).Caption; $log += (Get-CimInstance Win32_VideoController | ForEach-Object Name)
$log += 'explorer running: ' + [bool](Get-Process explorer -ErrorAction SilentlyContinue)
$log += 'WebView2: ' + (Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}' -ErrorAction SilentlyContinue).pv
(New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 2; $log += Shot 'before'
foreach ($n in 'Code Realm', 'Code Sea') {
  $k = $n -replace ' ', '-'; Expand-Archive "apps\$k-Windows.zip" "x\$k" -Force; $exe = (Get-ChildItem "x\$k" -Recurse -Filter "$n.exe" | Select-Object -First 1).FullName; $log += "-- $n : $exe"
  $d = "$out\$k"; New-Item -ItemType Directory -Force $d | Out-Null
  $p = Start-Process $exe -ArgumentList '--check', "`"$d`"" -PassThru -RedirectStandardError "$out\$k-err.txt" -RedirectStandardOutput "$out\$k-out.txt"
  Start-Sleep 14; $log += Shot "$k-desktop"; $log += 'alive at 14 s: ' + (-not $p.HasExited)
  if (-not $p.WaitForExit(90000)) { $log += 'did not finish by itself'; Shot "$k-stuck"; $p.Kill() } else { $log += 'exit code ' + $p.ExitCode }
  Start-Sleep 3
  # and the way a person starts it: a normal first run with its welcome
  $q = Start-Process $exe -PassThru; Start-Sleep 14; $log += 'normal start alive: ' + (-not $q.HasExited); $log += Shot "$k-first-run"
  $log += 'memory MB: ' + [math]::Round((Get-Process -Id $q.Id -ErrorAction SilentlyContinue).WorkingSet64 / 1MB); Stop-Process -Id $q.Id -Force -ErrorAction SilentlyContinue; Start-Sleep 3
}
$log += Shot 'after'
$log += Get-WinEvent -FilterHashtable @{ LogName = 'Application'; ProviderName = 'Application Error' } -MaxEvents 5 -ErrorAction SilentlyContinue | ForEach-Object { $_.Message }
$log | Out-File "$out\log.txt" -Encoding utf8; $log
