$env:Path=[Environment]::GetEnvironmentVariable('Path','Machine')+';'+[Environment]::GetEnvironmentVariable('Path','User')
Set-Location C:\Users\Felipe\projects\portfolio-felipe
"diga ok" | codex exec --skip-git-repo-check --sandbox read-only -m gpt-6.2-sol -c 'model_reasoning_effort="low"' 2>&1 | Out-String | Out-File codex-ping.out.log
