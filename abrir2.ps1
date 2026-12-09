$d='C:\Users\Felipe\projects\portfolio-felipe'
while (-not (Test-Path "$d\opus-planetas2.fim")) { Start-Sleep 20 }
$url='http://localhost:3400/'
$rel=Get-Content "$d\RELATORIO-PLANETAS2.md" -Raw -ErrorAction SilentlyContinue
if ($rel -match '(http://localhost:3400[^\s\)`"''>]*)') { $url=$Matches[1] }
for($i=0;$i -lt 15;$i++){ try{ if((Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 5).StatusCode -eq 200){break} }catch{}; Start-Sleep 4 }
$exe='C:\Program Files\Google\Chrome\Application\chrome.exe'
if(-not (Test-Path $exe)){ $exe='C:\Program Files (x86)\Google\Chrome\Application\chrome.exe' }
$a=New-ScheduledTaskAction -Execute $exe -Argument "--new-window $url"
$p=New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive
$s=New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName hermes-open2 -Action $a -Principal $p -Settings $s -Force | Out-Null
Start-ScheduledTask -TaskName hermes-open2
Start-Sleep 8
Unregister-ScheduledTask -TaskName hermes-open2 -Confirm:$false
"$url" | Out-File "$d\aberto.txt"
