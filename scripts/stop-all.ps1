# Stop all Starlight microservices (ports 8761, 8080, 8081, 8082, 8083, 8084, 8085)
$ports = @(8761, 8080, 8081, 8082, 8083, 8084, 8085)
Write-Host "Stopping any running microservice processes on ports: $($ports -join ', ')..." -ForegroundColor Cyan

foreach ($port in $ports) {
    $connections = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($connections) {
        foreach ($conn in $connections) {
            $pidToStop = $conn.OwningProcess
            if ($pidToStop -gt 0) {
                Write-Host "Terminating process PID $pidToStop on port $port..." -ForegroundColor Yellow
                Stop-Process -Id $pidToStop -Force -ErrorAction SilentlyContinue
            }
        }
    }
}
Write-Host "All microservices stopped." -ForegroundColor Green
