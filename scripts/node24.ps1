# Pakai Node.js 24 (terpasang tanpa admin di %LOCALAPPDATA%\nodejs-24) untuk sesi PowerShell ini.
# PATH sistem (Node 20 di C:\Program Files\nodejs) selalu didahulukan Windows, jadi jalankan:
#   . .\scripts\node24.ps1
$node24 = Join-Path $env:LOCALAPPDATA 'nodejs-24'
if (-not (Test-Path (Join-Path $node24 'node.exe'))) {
  Write-Error "Node 24 tidak ditemukan di $node24"
  return
}
$env:Path = "$node24;$env:Path"
Write-Host "Node aktif: $(node -v)"
