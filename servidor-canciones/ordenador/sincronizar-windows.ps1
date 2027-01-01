# Windows: mantiene la carpeta «Canciones Familia» igual que la del VPS. Se abre con «sincronizar-windows.bat».
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
$C = if ($env:CARPETA) { $env:CARPETA } else { Join-Path ([Environment]::GetFolderPath('MyMusic')) 'Canciones Familia' }
$A = if ($env:AJUSTES) { $env:AJUSTES } else { Join-Path $env:APPDATA 'canciones-familia.txt' }
New-Item -ItemType Directory -Force -Path $C | Out-Null; $C = (Get-Item -LiteralPath $C).FullName
if (-not (Test-Path -LiteralPath $A)) { $x = Read-Host 'Pega el codigo que te dio el VPS (empieza por familia:) y pulsa Intro'; Set-Content -LiteralPath $A -Value $x.Trim() -Encoding ASCII }
$Q = (Get-Content -LiteralPath $A -TotalCount 1).Trim().Split(':')
if ($Q.Count -ne 4 -or $Q[0] -ne 'familia') { Remove-Item -LiteralPath $A; Write-Host 'Ese codigo no es valido. Vuelve a abrir el programa.'; exit 1 }
$U = "http://$($Q[1]):$($Q[2])"; $U8 = New-Object Text.UTF8Encoding $false
$TIPOS = '.mp3', '.m4a', '.aac', '.wav', '.ogg', '.flac', '.mp4', '.mov'
function Pide($m, $ruta, $hash, $archivo) {
  $t = [string](Invoke-WebRequest -UseBasicParsing -TimeoutSec 15 "$U/hora").Content
  $k = New-Object Security.Cryptography.HMACSHA256 (, $U8.GetBytes($Q[3]))
  $f = -join ($k.ComputeHash($U8.GetBytes("$m`n$ruta`n$t`n$hash")) | ForEach-Object { $_.ToString('x2') })
  $p = @{ Uri = "$U$ruta"; Method = $m; Headers = @{ 'X-Hora' = $t; 'X-Firma' = $f; 'X-Hash' = $hash }; UseBasicParsing = $true; TimeoutSec = 900 }
  if ($archivo) { $p.Body = [IO.File]::ReadAllBytes($archivo); $p.ContentType = 'application/octet-stream' }
  (Invoke-WebRequest @p).Content
}
function Canciones { @(Get-ChildItem -LiteralPath $C -Recurse -File | Where-Object { $TIPOS -contains $_.Extension.ToLower() -and -not $_.Name.StartsWith('.') }) }
function Huella { (Canciones | ForEach-Object { "$($_.FullName)|$($_.Length)|$($_.LastWriteTimeUtc.Ticks)" }) -join "`n" }
Write-Host "Carpeta: $C"; Write-Host 'Crea dentro una carpeta por tema y mete ahi las canciones. Deja esta ventana abierta.'
$ant = $null; $mal = 1
while ($true) {
  try {
    $ahora = Huella
    if ($ahora -ne $ant) {
      $mal = 0; $rem = @{}
      $l = Pide 'GET' '/lista' ''; if ($l -is [byte[]]) { $l = $U8.GetString($l) }
      foreach ($r in ([string]$l).Split("`n")) { $z = $r.Split(' '); if ($z.Count -ge 3) { $rem[$z[0]] = $z[1] } }
      $loc = @{}
      foreach ($f in Canciones) {
        $n = $f.FullName.Substring($C.Length).TrimStart('\', '/').Replace('\', '/')
        $b = [Convert]::ToBase64String($U8.GetBytes($n)).TrimEnd('=').Replace('+', '-').Replace('/', '_'); $loc[$b] = 1
        try {
          $h = (Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash.ToLower()
          if ($rem[$b] -ne $h) { Write-Host "Subiendo: $n"; Pide 'PUT' "/a/$b" $h $f.FullName | Out-Null }
        } catch { $mal = 1; Write-Host "   no se ha podido subir, lo reintento luego: $n" }
      }
      # si la carpeta esta vacia no se borra nada: puede ser un disco sin conectar
      if ($loc.Count) { foreach ($b in @($rem.Keys)) { if (-not $loc.ContainsKey($b)) { Write-Host 'Quitada una cancion'; Pide 'DELETE' "/a/$b" '' | Out-Null } } }
      if (-not $mal) { $ant = $ahora; Write-Host "Al dia ($(Get-Date -Format HH:mm))" }
    }
  } catch { $mal = 1; Write-Host 'No conecto con el VPS. Lo intento otra vez en un minuto.' }
  if ($env:UNA_VEZ) { exit $mal }
  Start-Sleep -Seconds 60
}
