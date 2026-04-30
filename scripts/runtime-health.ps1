Write-Host "== Container Status =="
docker compose ps

Write-Host "`n== API Health =="
try { Invoke-RestMethod -Uri "http://localhost:4000/health" | ConvertTo-Json -Depth 5 } catch { Write-Host $_ }

Write-Host "`n== API Readiness =="
try { Invoke-RestMethod -Uri "http://localhost:4000/health/ready" | ConvertTo-Json -Depth 5 } catch { Write-Host $_ }

Write-Host "`n== Postgres Readiness =="
docker compose exec postgres pg_isready -U postgres -d listentent

Write-Host "`n== Recent Logs =="
docker compose logs --tail=100 api web postgres

