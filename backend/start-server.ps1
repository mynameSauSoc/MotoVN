$port = 3002

Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
ForEach-Object {
    $serverPid = $_.OwningProcess
    $process = Get-Process -Id $serverPid -ErrorAction SilentlyContinue

    if ($process.ProcessName -eq "node") {
        Stop-Process -Id $serverPid -Force
        Write-Host "Da tat server cu PID: $serverPid"
    }
}

Start-Sleep -Seconds 2

$busy = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue

if ($busy) {
    Write-Host "FAIL - Cong 3002 van bi chiem"
    exit 1
}

Set-Location "D:\v2_auto\backend"
node server.js
