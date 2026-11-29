# ------------------------------------------------------------------
#  Serveur local du widget "Objectif d'abonnés"
#  - Sert les fichiers du widget sur http://localhost:21300/
#  - Relaie les commandes du panneau manuel (+1, -1, etc.) vers le widget
#  Aucun mot de passe, aucune clé : tout reste sur ton PC (localhost seulement).
#  Pour arrêter : ferme la fenêtre ou fais Ctrl+C.
# ------------------------------------------------------------------
param([int]$Port = 21300, [switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootFull = [System.IO.Path]::GetFullPath($root)

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try {
    $listener.Start()
} catch {
    Write-Host ""
    Write-Host "Impossible de démarrer sur le port $Port." -ForegroundColor Red
    Write-Host "Le serveur roule peut-être déjà dans une autre fenêtre." -ForegroundColor Yellow
    Write-Host $_.Exception.Message
    exit 1
}

$boot = [guid]::NewGuid().ToString('N').Substring(0, 8)
$commands = New-Object System.Collections.ArrayList
$lastId = 0
$widget = $null
$widgetSeen = $null
$allowed = @('add', 'set', 'goal', 'celebrate', 'reset')
$mime = @{
    '.html' = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'application/javascript; charset=utf-8'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.svg'  = 'image/svg+xml'
    '.ico'  = 'image/x-icon'
    '.json' = 'application/json; charset=utf-8'
}

function Send-Bytes($res, [int]$code, [string]$type, [byte[]]$bytes) {
    $res.StatusCode = $code
    if ($type) { $res.ContentType = $type }
    $res.ContentLength64 = $bytes.Length
    if ($bytes.Length -gt 0) { $res.OutputStream.Write($bytes, 0, $bytes.Length) }
}
function Send-Json($res, $obj) {
    $json = ConvertTo-Json $obj -Depth 6 -Compress
    Send-Bytes $res 200 'application/json; charset=utf-8' ([System.Text.Encoding]::UTF8.GetBytes($json))
}
function Read-Body($req) {
    $sr = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
    try { return $sr.ReadToEnd() } finally { $sr.Close() }
}

Write-Host ""
Write-Host "  ✦ Serveur du widget « Objectif d'abonnés » démarré ✦" -ForegroundColor Magenta
Write-Host "  Panneau de contrôle : http://localhost:$Port/control.html"
Write-Host "  Widget local        : http://localhost:$Port/index.html"
Write-Host "  Laisse cette fenêtre ouverte pendant ton live. Ctrl+C pour arrêter."
Write-Host ""

if (-not $NoBrowser) { Start-Process "http://localhost:$Port/control.html" }

try {
    while ($listener.IsListening) {
        $task = $listener.GetContextAsync()
        while (-not $task.AsyncWaitHandle.WaitOne(300)) { }   # permet Ctrl+C
        $ctx = $task.GetAwaiter().GetResult()
        $req = $ctx.Request
        $res = $ctx.Response
        try {
            $res.Headers.Add('Access-Control-Allow-Origin', '*')
            $res.Headers.Add('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
            $res.Headers.Add('Access-Control-Allow-Headers', 'Content-Type')
            $res.Headers.Add('Access-Control-Allow-Private-Network', 'true')
            $res.Headers.Add('Cache-Control', 'no-store')
            $path = $req.Url.AbsolutePath

            if ($req.HttpMethod -eq 'OPTIONS') {
                Send-Bytes $res 204 $null ([byte[]]@())
            }
            elseif ($path -eq '/state') {
                $since = 0
                [void][int]::TryParse([string]$req.QueryString['since'], [ref]$since)
                $list = @($commands | Where-Object { $_.id -gt $since })
                $age = $null
                if ($widgetSeen) { $age = [int]((Get-Date) - $widgetSeen).TotalSeconds }
                Send-Json $res @{ boot = $boot; last = $lastId; commands = $list; widget = $widget; widgetAge = $age }
            }
            elseif ($path -eq '/cmd' -and $req.HttpMethod -eq 'POST') {
                $c = Read-Body $req | ConvertFrom-Json
                if ($allowed -notcontains [string]$c.type) {
                    Send-Bytes $res 400 'text/plain' ([System.Text.Encoding]::UTF8.GetBytes('commande inconnue'))
                } else {
                    $lastId++
                    [void]$commands.Add([pscustomobject]@{ id = $lastId; type = [string]$c.type; n = $c.n; value = $c.value })
                    while ($commands.Count -gt 200) { $commands.RemoveAt(0) }
                    Write-Host ("  [{0:HH:mm:ss}] commande : {1} {2}{3}" -f (Get-Date), $c.type, $c.n, $c.value)
                    Send-Json $res @{ ok = $true; id = $lastId }
                }
            }
            elseif ($path -eq '/report' -and $req.HttpMethod -eq 'POST') {
                $widget = Read-Body $req | ConvertFrom-Json
                $widgetSeen = Get-Date
                Send-Json $res @{ ok = $true }
            }
            else {
                # fichiers statiques du dossier (rien en dehors)
                if ($path -eq '/') { $path = '/control.html' }
                $rel = [System.Uri]::UnescapeDataString($path.TrimStart('/')).Replace('/', '\')
                $full = [System.IO.Path]::GetFullPath((Join-Path $rootFull $rel))
                $ext = [System.IO.Path]::GetExtension($full).ToLower()
                if ($full.StartsWith($rootFull, [StringComparison]::OrdinalIgnoreCase) -and
                    $mime.ContainsKey($ext) -and (Test-Path -LiteralPath $full -PathType Leaf)) {
                    Send-Bytes $res 200 $mime[$ext] ([System.IO.File]::ReadAllBytes($full))
                } else {
                    Send-Bytes $res 404 'text/plain' ([System.Text.Encoding]::UTF8.GetBytes('introuvable'))
                }
            }
        } catch {
            try { Send-Bytes $res 500 'text/plain' ([System.Text.Encoding]::UTF8.GetBytes('erreur')) } catch { }
        } finally {
            try { $res.Close() } catch { }
        }
    }
} finally {
    $listener.Stop()
    Write-Host "Serveur arrêté."
}
