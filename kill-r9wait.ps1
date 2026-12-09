$me=$PID
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*run-codex9.ps1*' -and $_.ProcessId -ne $me -and $_.CommandLine -notlike '*kill-r9wait*' } | ForEach-Object { "kill " + $_.ProcessId; Stop-Process -Id $_.ProcessId -Force }
