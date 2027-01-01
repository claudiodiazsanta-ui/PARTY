# Windows: enlaza la tele con la carpeta de canciones, sin escribir nada. Busca la tele en la wifi y le manda el codigo.
# Plantilla: preparar-enlace.sh le pone el codigo y hace «Enlazar la tele.bat», que es PRIVADO y no se sube al repositorio.
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
try { [Console]::OutputEncoding = New-Object Text.UTF8Encoding $false } catch {}
$COD = '__CODIGO__'; $U8 = New-Object Text.UTF8Encoding $false
function Limpia($t) { ([regex]::Replace([string]$t, '[^\u0020-\u017F\u2018-\u2026]', '')).Trim() }
function Estado($b) { try { $r = [Net.WebRequest]::Create("http://$b/estado"); $r.Proxy = $null; $r.Timeout = 3000; $p = $r.GetResponse(); $l = New-Object IO.StreamReader($p.GetResponseStream(), $U8); $x = $l.ReadToEnd(); $p.Close(); return ($x | ConvertFrom-Json) } catch { return $null } }
function Busca {
  $ips = @(); foreach ($n in [Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) { if ("$($n.OperationalStatus)" -eq 'Down' -or "$($n.NetworkInterfaceType)" -eq 'Loopback') { continue }
    foreach ($a in $n.GetIPProperties().UnicastAddresses) { $i = "$($a.Address)"; if ($i -match '^(192\.168|10\.\d+|172\.(1[6-9]|2\d|3[01]))\.\d+\.\d+$|^192\.168\.\d+\.\d+$') { $ips += $i.Substring(0, $i.LastIndexOf('.') + 1) } } }
  $ips = @($ips | Select-Object -Unique); $hay = @()
  foreach ($puertos in @(, 8123), @(8124, 8125, 8126)) { $L = @()
    foreach ($r in $ips) { foreach ($k in 1..254) { foreach ($p in $puertos) { $c = New-Object Net.Sockets.TcpClient; try { $L += , @($c, $c.ConnectAsync("$r$k", $p), "$r${k}:$p") } catch { $c.Close() } } } }
    Start-Sleep -Milliseconds 3000
    foreach ($x in $L) { if ($x[1].Status -eq 'RanToCompletion' -and $x[0].Connected) { $hay += $x[2] }; try { $x[0].Close() } catch {} }
    if ($hay.Count) { break } }
  return , $hay }
function Trozo([string]$s) { $b = $U8.GetBytes($s); return [byte[]](@([byte][math]::Floor($b.Length / 256), [byte]($b.Length % 256)) + $b) }
function Paquete($h, [byte[]]$b) { $o = @([byte]$h); $n = $b.Length; do { $d = $n % 128; $n = [math]::Floor($n / 128); if ($n -gt 0) { $d += 128 }; $o += [byte]$d } while ($n -gt 0); return [byte[]]($o + $b) }
function Enlaza($b, $sala) {
  $no = [Threading.CancellationToken]::None; $ws = New-Object Net.WebSockets.ClientWebSocket; $ws.Options.AddSubProtocol('mqtt'); try { $ws.Options.Proxy = $null } catch {}
  if (-not $ws.ConnectAsync([Uri]"ws://$b/mqtt", $no).Wait(6000)) { throw 'sin conexion' }
  $manda = { param([byte[]]$d) [void]$ws.SendAsync((New-Object ArraySegment[byte] -ArgumentList @(, $d)), 'Binary', $true, $no).Wait(5000) }
  $T = "pfam1/$sala/ritmo/"; & $manda (Paquete 0x10 ([byte[]]((Trozo 'MQTT') + [byte[]](4, 2, 0, 60) + (Trozo ('pc' + (Get-Random -Maximum 999999))))))
  $buf = New-Object byte[] 65536; $seg = New-Object ArraySegment[byte] -ArgumentList @(, $buf); $cola = [byte[]]@(); $ta = $null; $dicho = ''; $puesto = $false; $t0 = Get-Date; $ping = Get-Date
  while (((Get-Date) - $t0).TotalMinutes -lt 20) {
    if (-not $ta) { $ta = $ws.ReceiveAsync($seg, $no) }
    if (((Get-Date) - $ping).TotalSeconds -gt 8) { & $manda ([byte[]](0xC0, 0)); $ping = Get-Date }
    if (-not $puesto -and ((Get-Date) - $t0).TotalSeconds -gt 25) { throw 'la tele no contesta' }
    if (-not $ta.Wait(1000)) { continue }
    if ("$($ta.Result.MessageType)" -eq 'Close') { throw 'la tele ha cortado' }
    $cola = [byte[]]($cola + $buf[0..($ta.Result.Count - 1)]); $ta = $null
    while ($cola.Length -ge 2) { $n = 0; $m = 1; $i = 1; $fin = $false; while ($i -lt $cola.Length) { $x = $cola[$i]; $i++; $n += ($x -band 127) * $m; $m *= 128; if ($x -lt 128) { $fin = $true; break } }
      if (-not $fin -or $cola.Length -lt $i + $n) { break }
      $h = $cola[0] -shr 4; $d = if ($n) { [byte[]]$cola[$i..($i + $n - 1)] } else { [byte[]]@() }; $cola = if ($cola.Length -gt $i + $n) { [byte[]]$cola[($i + $n)..($cola.Length - 1)] } else { [byte[]]@() }
      if ($h -eq 2) { & $manda (Paquete 0x30 ([byte[]]((Trozo ($T + 'h')) + $U8.GetBytes('{"id":"canciones","vps":"' + $COD + '"}')))); & $manda (Paquete 0x82 ([byte[]](@([byte]0, [byte]1) + (Trozo ($T + 'vps')) + @([byte]0)))) }
      elseif ($h -eq 3) { $l = $d[0] * 256 + $d[1]; try { $j = $U8.GetString($d, 2 + $l, $d.Length - 2 - $l) | ConvertFrom-Json } catch { continue }
        if ($j.on -and -not $puesto) { $puesto = $true; Write-Host ''; Write-Host '  ENLAZADA. Ya no hay que repetirlo en esta tele.' -ForegroundColor Green }
        if ($puesto -and $j.t -and $j.t -ne $dicho) { $dicho = $j.t; Write-Host "  Tele: $(Limpia $j.t)" }
        if ($puesto -and "$($j.t)".StartsWith([string][char]0x2705)) { $ws.Dispose(); return } } } }
  $ws.Dispose() }
Write-Host ''; Write-Host '  ENLAZAR LA TELE CON LAS CANCIONES' -ForegroundColor Cyan; Write-Host '  En la tele: abre la app y entra en Ritmo en Familia. Deja esa pantalla abierta.'; Write-Host ''
$aviso = ''; $limite = (Get-Date).AddMinutes(10)
while ((Get-Date) -lt $limite) {
  $v = @(Busca); if ($v.Count -eq 1 -and $v[0] -is [array]) { $v = @($v[0]) }; $buenas = @(); $otras = 0
  foreach ($b in $v) { $e = Estado $b; if ($e -and $e.sala -match '^[A-Za-z0-9_-]{2,40}$') { if ($e.juego -eq 'ritmo') { $buenas += , @($b, $e.sala) } else { $otras++ } } elseif ($e) { $otras++ } }
  if ($buenas.Count) { $bien = 0; foreach ($x in $buenas) { Write-Host "  Tele encontrada: $($x[0])"; try { Enlaza $x[0] $x[1]; $bien++ } catch { Write-Host "  No ha podido ser: $(Limpia $_.Exception.Message). Lo intento otra vez..." } }
    if ($bien) { Write-Host ''; Write-Host '  LISTO. Las canciones estan en la tele, en Ritmo > Canciones.' -ForegroundColor Green; exit 0 } }
  else { $a = if ($otras) { '  Veo la tele, pero no esta en el Ritmo. Entra en Ritmo en Familia; yo sigo mirando...' } else { '  Buscando la tele... Tiene que estar encendida, con la app abierta y en la misma wifi que este ordenador.' }; if ($a -ne $aviso) { Write-Host $a; $aviso = $a } }
  Start-Sleep -Seconds 2 }
Write-Host '  No he encontrado la tele. Comprueba la wifi y vuelve a abrir este programa.' -ForegroundColor Yellow; exit 1
