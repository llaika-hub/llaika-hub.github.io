# ------------------------------------------------------------------
#  Simulateur TikFinity — pour tester le widget SANS être en live
#  Imite le WebSocket local de TikFinity (ws://localhost:21213/) et envoie
#  un faux « follow » toutes les quelques secondes.
#  Ça teste toute la chaîne : LIVE Studio -> widget -> WebSocket local.
#  Ferme TikFinity avant (il utilise le même port), ou le script prendra 21214.
#  Pour arrêter : ferme la fenêtre ou fais Ctrl+C.
# ------------------------------------------------------------------
param([int]$Port = 21213)

$ErrorActionPreference = 'Stop'

function Start-Listener([int]$p) {
    $l = New-Object System.Net.HttpListener
    $l.Prefixes.Add("http://localhost:$p/")
    $l.Start()
    return $l
}

$listener = $null
foreach ($p in @($Port, ($Port + 1))) {
    try { $listener = Start-Listener $p; $Port = $p; break } catch { }
}
if (-not $listener) {
    Write-Host "Impossible d'ouvrir le port $Port ni $($Port + 1). Ferme TikFinity et réessaie." -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "  🦇 Simulateur TikFinity démarré sur ws://localhost:$Port/" -ForegroundColor Magenta
if ($Port -ne 21213) {
    Write-Host "  Le port 21213 est pris (TikFinity est sûrement ouvert)." -ForegroundColor Yellow
    Write-Host "  Ajoute  &tfport=$Port  à la fin du lien du widget pour ce test." -ForegroundColor Yellow
}
Write-Host "  Mets  &debug=1  dans le lien du widget : le badge doit dire « TikFinity: connecté ✓ »."
Write-Host "  Un faux follow ou cadeau arrive toutes les 4 à 8 secondes. Ctrl+C pour arrêter."
Write-Host ""

function Send-All($obj) {
    $json = $obj | ConvertTo-Json -Compress -Depth 4
    $seg = New-Object System.ArraySegment[byte] -ArgumentList (, [System.Text.Encoding]::UTF8.GetBytes($json))
    foreach ($ws in @($clients)) {
        try {
            if ($ws.State -ne 'Open') { throw 'fermé' }
            $ws.SendAsync($seg, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [System.Threading.CancellationToken]::None).Wait(2000) | Out-Null
        } catch {
            [void]$clients.Remove($ws)
            Write-Host ("  [{0:HH:mm:ss}] widget déconnecté" -f (Get-Date)) -ForegroundColor DarkGray
        }
    }
}

$names = @('Corbeau_Nocturne', 'Lilith', 'Morrigane', 'Nyx', 'Belladone', 'Raven', 'Salem', 'Hécate', 'Ophélie', 'Lune_Noire')
$clients = New-Object System.Collections.ArrayList
$rand = New-Object System.Random
$n = 0
$next = (Get-Date).AddSeconds(3)
$pending = $listener.GetContextAsync()

try {
    while ($listener.IsListening) {
        if ($pending.Wait(200)) {
            $ctx = $pending.Result
            $pending = $listener.GetContextAsync()
            if ($ctx.Request.IsWebSocketRequest) {
                try {
                    $wsc = $ctx.AcceptWebSocketAsync([NullString]::Value).GetAwaiter().GetResult()
                    [void]$clients.Add($wsc.WebSocket)
                    Write-Host ("  [{0:HH:mm:ss}] widget connecté ({1} en tout)" -f (Get-Date), $clients.Count) -ForegroundColor Green
                } catch {
                    Write-Host ("  Connexion refusée : {0}" -f $_.Exception.Message) -ForegroundColor Red
                }
            } else {
                $b = [System.Text.Encoding]::UTF8.GetBytes('Simulateur TikFinity : connecte-toi en WebSocket.')
                $ctx.Response.ContentType = 'text/plain; charset=utf-8'
                $ctx.Response.OutputStream.Write($b, 0, $b.Length)
                $ctx.Response.Close()
            }
        }

        if ((Get-Date) -ge $next) {
            $next = (Get-Date).AddSeconds($rand.Next(4, 8))
            if ($clients.Count -gt 0) {
                $n++
                $name = $names[$rand.Next($names.Count)]
                $id = 'sim-' + [DateTime]::Now.Ticks
                $nick = "$name (simulé)"
                $roll = $rand.NextDouble()
                if ($roll -lt 0.5) {
                    Send-All (@{ event = 'follow'; data = @{ userId = $id; uniqueId = $id; nickname = $nick } })
                    $what = 'follow'
                } elseif ($roll -lt 0.8) {
                    # combo de roses : un message par rose, le dernier marque la fin du combo
                    $total = $rand.Next(2, 12)
                    for ($i = 1; $i -le $total; $i++) {
                        Send-All (@{ event = 'gift'; data = @{ userId = $id; uniqueId = $id; nickname = $nick; giftId = 5655; giftName = 'Rose'; diamondCount = 1; giftType = 1; repeatCount = $i; repeatEnd = ($i -eq $total) } })
                        Start-Sleep -Milliseconds 120
                    }
                    $what = "Rose x$total"
                } else {
                    $big = $rand.NextDouble() -lt 0.5
                    $gift = if ($big) { 'Galaxy' } else { 'Perfume' }
                    $coins = if ($big) { 1000 } else { 20 }
                    Send-All (@{ event = 'gift'; data = @{ userId = $id; uniqueId = $id; nickname = $nick; giftId = $coins; giftName = $gift; diamondCount = $coins; giftType = 2; repeatCount = 1; repeatEnd = $true } })
                    $what = "$gift ($coins coins)"
                }
                if ($clients.Count -gt 0) { Write-Host ("  [{0:HH:mm:ss}] faux événement #{1} : {2} — {3}" -f (Get-Date), $n, $what, $name) }
            }
        }
    }
} finally {
    $listener.Stop()
    Write-Host "Simulateur arrêté."
}
