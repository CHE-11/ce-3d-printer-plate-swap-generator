# Kill all processes listening on localhost ports 3000 through 3010

$ports = 3000..3010

foreach ($port in $ports) {
    $connections = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue

    foreach ($connection in $connections) {
        $processId = $connection.OwningProcess

        try {
            $process = Get-Process -Id $processId -ErrorAction Stop
            Write-Host "Killing $($process.ProcessName) [PID $processId] on port $port"
            Stop-Process -Id $processId -Force
        }
        catch {
            Write-Host "Could not kill PID $processId on port $port"
        }
    }
}

Write-Host "Done."