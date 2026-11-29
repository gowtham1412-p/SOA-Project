# Start all Starlight Microservices with bounded JVM heap (-Xms64m -Xmx256m)
$ErrorActionPreference = "Continue"

$rootDir = Split-Path -Parent $PSScriptRoot
$logsDir = Join-Path $rootDir "logs"
if (-not (Test-Path $logsDir)) {
    New-Item -ItemType Directory -Path $logsDir | Out-Null
}

$services = @(
    @{ Name = "eureka-server";    Port = 8761; Jar = "eureka-server\target\eureka-server-1.0.0.jar"; WorkDir = "eureka-server"; ExtraArgs = @() },
    @{ Name = "user-service";     Port = 8083; Jar = "user-service\target\user-service-1.0.0.jar"; WorkDir = "user-service"; ExtraArgs = @() },
    @{ Name = "room-service-1";   Port = 8081; Jar = "room-service\target\room-service-1.0.0.jar"; WorkDir = "room-service"; ExtraArgs = @() },
    @{ Name = "room-service-2";   Port = 8084; Jar = "room-service\target\room-service-1.0.0.jar"; WorkDir = "room-service"; ExtraArgs = @("--server.port=8084") },
    @{ Name = "booking-service-1";Port = 8082; Jar = "booking-service\target\booking-service-1.0.0.jar"; WorkDir = "booking-service"; ExtraArgs = @() },
    @{ Name = "booking-service-2";Port = 8085; Jar = "booking-service\target\booking-service-1.0.0.jar"; WorkDir = "booking-service"; ExtraArgs = @("--server.port=8085") },
    @{ Name = "api-gateway";      Port = 8080; Jar = "api-gateway\target\api-gateway-1.0.0.jar"; WorkDir = "api-gateway"; ExtraArgs = @() }
)

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Starting Starlight Stays & Resorts Microservices" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

foreach ($svc in $services) {
    $name = $svc.Name
    $port = $svc.Port
    $jarPath = Join-Path $rootDir $svc.Jar

    # Check if already listening
    $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($conn) {
        Write-Host "[$name] Already running on port $port (PID $($conn[0].OwningProcess)). Skipping startup." -ForegroundColor Green
        continue
    }

    if (-not (Test-Path $jarPath)) {
        Write-Host "[$name] Error: JAR not found at $jarPath. Run 'mvn package -DskipTests' first." -ForegroundColor Red
        continue
    }

    $outLog = Join-Path $logsDir "$name.log"
    $errLog = Join-Path $logsDir "$name-err.log"

    Write-Host "[$name] Starting on port $port (Lean JVM: -Xms32m -Xmx160m -Xss256k -XX:+UseSerialGC)..." -ForegroundColor Yellow
    $jvmArgs = @("-Xms32m", "-Xmx160m", "-Xss256k", "-XX:ReservedCodeCacheSize=32m", "-XX:MaxMetaspaceSize=96m", "-XX:+UseSerialGC", "-jar", "$jarPath")
    if ($svc.ExtraArgs) {
        $jvmArgs += $svc.ExtraArgs
    }
    $p = Start-Process -FilePath "java" `
        -ArgumentList $jvmArgs `
        -WorkingDirectory (Join-Path $rootDir $svc.WorkDir) `
        -RedirectStandardOutput $outLog `
        -RedirectStandardError $errLog `
        -PassThru

    Write-Host "[$name] Process started with PID $($p.Id). Logs: logs\$name.log" -ForegroundColor Gray

    # If Eureka Server, wait for it to be ready before starting other services
    if ($name -eq "eureka-server") {
        Write-Host "Waiting for Eureka Server (:8761) to respond..." -ForegroundColor Yellow
        $ready = $false
        for ($i = 0; $i -lt 30; $i++) {
            Start-Sleep -Seconds 1
            try {
                $resp = Invoke-WebRequest -Uri "http://localhost:8761/eureka/apps" -UseBasicParsing -TimeoutSec 2 -ErrorAction SilentlyContinue
                if ($resp.StatusCode -eq 200) {
                    $ready = $true
                    break
                }
            } catch {}
        }
        if ($ready) {
            Write-Host "Eureka Server is READY!" -ForegroundColor Green
        } else {
            Write-Host "Eureka Server did not respond within 30s. Continuing..." -ForegroundColor DarkYellow
        }
    } else {
        # Wait up to 15 seconds for service port to start listening
        $ready = $false
        for ($i = 0; $i -lt 15; $i++) {
            Start-Sleep -Seconds 1
            $conn = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
            if ($conn) {
                $ready = $true
                break
            }
        }
        if ($ready) {
            Write-Host "[$name] Listening on port $port!" -ForegroundColor Green
        } else {
            Write-Host "[$name] Still initializing on port $port..." -ForegroundColor Gray
        }
    }
}

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "Microservices Startup Complete. Current Port Status:" -ForegroundColor Cyan
Get-NetTCPConnection -LocalPort 8761, 8080, 8081, 8082, 8083, 8084, 8085 -State Listen -ErrorAction SilentlyContinue |
    Select-Object LocalPort, State, OwningProcess | Format-Table -AutoSize
