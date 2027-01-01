package com.familia.juegos;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.EOFException;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.security.MessageDigest;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

/**
 * Servidor dentro de la tele: los móviles de la misma wifi abren el juego desde aquí y hablan con la tele sin pasar por internet.
 * Sirve la página y hace de punto de encuentro (MQTT 3.1.1 mínimo sobre WebSocket). Solo atiende a aparatos de la red de casa.
 */
public class Hub {
    /** Abre un archivo de los juegos por su ruta (por ejemplo "juegos/ritmo/mando.html"). */
    public interface Source { InputStream open(String path) throws IOException; }

    static final int MAX = 1000000, MAX_CONN = 140;
    static final long MAX_SONG = 130000000L;
    static final Pattern FILE = Pattern.compile("[A-Za-z0-9_-][A-Za-z0-9_.-]{0,60}"), SONG = Pattern.compile("[a-z0-9]{6,16}\\.(wav|aud|json|meta|jpg|kar|ins|voz)");
    static final Pattern TOPIC = Pattern.compile("pfam1/[A-Z0-9]{6}/[A-Za-z0-9/]{1,60}");
    final Source src;
    final Set<Client> clients = new HashSet<Client>();
    final Map<String, byte[]> retained = new HashMap<String, byte[]>();
    volatile String info = "{}", estado = "{\"juego\":\"menu\"}";
    final File songs;
    volatile boolean closed;
    ServerSocket ss;
    int port, open;

    public Hub(Source s, File songs) { src = s; this.songs = songs; if (songs != null) { songs.mkdirs(); String[] l = songs.list(); if (l != null) for (String x : l) if (x.endsWith(".part")) new File(songs, x).delete(); } }

    public boolean start(int from) {
        for (int p = from; p < from + 8; p++) {
            try {
                ServerSocket x = new ServerSocket();
                x.setReuseAddress(true);
                x.bind(new InetSocketAddress(p), 30);
                ss = x; port = p;
                break;
            } catch (IOException e) { /* puerto ocupado: el siguiente */ }
        }
        if (ss == null) return false;
        run(new Runnable() { @Override public void run() { accept(); } });
        return true;
    }

    public int port() { return ss == null ? 0 : port; }
    public void info(String j) { if (j != null && j.length() < 2000 && j.startsWith("{")) info = j.replace("<", "\\u003c"); }
    /** Qué hay ahora en la tele: los móviles conectados lo miran para entrar solos en el juego elegido. */
    public void estado(String j) { if (j != null && j.length() < 500 && j.startsWith("{")) estado = j; }
    public void stop() {
        closed = true;
        try { if (ss != null) ss.close(); } catch (IOException e) { /* ya cerrado */ }
        synchronized (this) { for (Client c : new HashSet<Client>(clients)) c.kill(); }
    }

    /** Dirección de la tele en la red de casa, o "" si no está conectada. */
    public static String lan() {
        String best = "";
        int score = 0;
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback() || n.isPointToPoint()) continue;
                String m = n.getName().toLowerCase(Locale.ROOT);
                int k = m.startsWith("wlan") ? 4 : m.startsWith("eth") ? 5 : m.startsWith("en") ? 3 : m.contains("p2p") || m.startsWith("ap") || m.contains("rmnet") || m.contains("docker") ? 1 : 2;
                for (InetAddress a : Collections.list(n.getInetAddresses()))
                    if (a instanceof Inet4Address && a.isSiteLocalAddress() && k > score) { best = a.getHostAddress(); score = k; }
            }
        } catch (Exception e) { /* sin red */ }
        return best;
    }

    static void run(Runnable r) { Thread t = new Thread(r, "hub"); t.setDaemon(true); t.start(); }

    void accept() {
        while (!closed) {
            try {
                final Socket s = ss.accept();
                InetAddress a = s.getInetAddress();
                boolean home = a.isSiteLocalAddress() || a.isLoopbackAddress() || a.isLinkLocalAddress();
                synchronized (this) { if (!home || open >= MAX_CONN) { s.close(); continue; } open++; }
                run(new Runnable() { @Override public void run() {
                    try { s.setSoTimeout(90000); s.setTcpNoDelay(true); serve(s); } catch (Exception e) { /* se fue */ }
                    finally { try { s.close(); } catch (IOException e) { /* nada */ } synchronized (Hub.this) { open--; } }
                } });
            } catch (IOException e) {
                if (closed) return;
                try { Thread.sleep(200); } catch (InterruptedException x) { return; }
            }
        }
    }

    static String line(InputStream in) throws IOException {
        StringBuilder b = new StringBuilder();
        for (;;) {
            int c = in.read();
            if (c < 0) throw new EOFException();
            if (c == '\n') return b.toString();
            if (c != '\r') b.append((char) c);
            if (b.length() > 8000) throw new IOException("cabecera");
        }
    }

    void serve(Socket s) throws Exception {
        InputStream in = new BufferedInputStream(s.getInputStream(), 16384);
        OutputStream out = s.getOutputStream();
        for (;;) {
            String[] q = line(in).split(" ");
            if (q.length < 2) return;
            Map<String, String> h = new HashMap<String, String>();
            for (String l = line(in); l.length() > 0; l = line(in)) {
                int i = l.indexOf(':');
                if (i > 0) h.put(l.substring(0, i).trim().toLowerCase(Locale.ROOT), l.substring(i + 1).trim());
                if (h.size() > 60) return;
            }
            String path = q[1].split("\\?")[0];
            if (path.equals("/mqtt") && "websocket".equalsIgnoreCase(h.get("upgrade")) && h.get("sec-websocket-key") != null) {
                byte[] d = MessageDigest.getInstance("SHA-1").digest((h.get("sec-websocket-key") + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").getBytes("UTF-8"));
                String p = h.get("sec-websocket-protocol");
                out.write(("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + b64(d) + "\r\n" + (p != null && p.contains("mqtt") ? "Sec-WebSocket-Protocol: mqtt\r\n" : "") + "\r\n").getBytes("UTF-8"));
                out.flush();
                new Client(s, in, out).loop();
                return;
            }
            if (!http(q[0], path, h, in, out, s)) return;
            s.setSoTimeout(15000);                           /* conexión libre: no ocupa sitio mucho rato */
        }
    }

    static void head(OutputStream out, int code, String ct, long len) throws IOException {
        out.write(("HTTP/1.1 " + code + (code < 300 ? " OK" : " No") + "\r\nContent-Type: " + ct + "\r\nContent-Length: " + len + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: keep-alive\r\n\r\n").getBytes("UTF-8"));
    }
    static void reply(OutputStream out, String method, int code, String ct, byte[] body) throws IOException {
        head(out, code, ct, body.length);
        if (!method.equals("HEAD")) out.write(body);
        out.flush();
    }
    static String type(String f) {
        return f.endsWith(".html") ? "text/html; charset=utf-8" : f.endsWith(".js") ? "text/javascript; charset=utf-8" : f.endsWith(".css") ? "text/css; charset=utf-8"
                : f.endsWith(".json") || f.endsWith(".kar") || f.endsWith(".meta") ? "application/json; charset=utf-8" : f.endsWith(".mp3") ? "audio/mpeg" : f.endsWith(".wav") ? "audio/wav"
                : f.endsWith(".png") ? "image/png" : f.endsWith(".jpg") ? "image/jpeg" : f.endsWith(".svg") ? "image/svg+xml" : f.endsWith(".mp4") ? "video/mp4" : "application/octet-stream";
    }
    /** Ruta limpia, o null si no se puede servir. Cada tramo tiene que empezar por letra o número: así no existen "..", "." ni archivos ocultos. */
    static String clean(String path) {
        if (!path.startsWith("/") || path.length() > 200) return null;
        String p = path.substring(1);
        if (p.length() == 0 || p.endsWith("/")) p += "index.html";
        for (String x : p.split("/", -1)) if (!FILE.matcher(x).matches()) return null;
        return p;
    }
    static byte[] all(InputStream in) throws IOException {
        try {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
            return o.toByteArray();
        } finally { in.close(); }
    }

    /** Devuelve false si hay que cerrar la conexión. */
    boolean http(String m, String path, Map<String, String> h, InputStream in, OutputStream out, Socket s) throws IOException {
        boolean get = m.equals("GET") || m.equals("HEAD");
        String tx = "text/plain; charset=utf-8", js = "application/json; charset=utf-8";
        byte[] no = "No".getBytes("UTF-8");
        if (!get) {
            long len = -1;
            try { len = Long.parseLong(h.get("content-length") == null ? "0" : h.get("content-length")); } catch (NumberFormatException e) { /* mal */ }
            /* la cabecera propia impide que otra web abierta en el móvil mande cosas a la tele */
            boolean mine = "1".equals(h.get("x-familia"));
            if (mine && m.equals("POST") && path.equals("/estado") && s.getInetAddress().isLoopbackAddress() && len >= 0 && len < 500) {
                byte[] b = new byte[(int) len];
                for (int i = 0; i < b.length; ) { int k = in.read(b, i, b.length - i); if (k < 0) return false; i += k; }
                estado(new String(b, "UTF-8"));
                reply(out, m, 200, js, "{}".getBytes("UTF-8"));
                return true;
            }
            if (mine && songs != null && path.startsWith("/canciones/")) {
                String f = path.substring(11);
                if (m.equals("DELETE") && f.matches("[a-z0-9]{6,16}")) {
                    for (String x : new String[]{".meta", ".json", ".wav", ".aud", ".jpg", ".kar", ".ins", ".voz"}) new File(songs, f + x).delete();
                    reply(out, m, 200, js, "{}".getBytes("UTF-8"));
                    return true;
                }
                if (m.equals("PUT") && SONG.matcher(f).matches()) {
                    if (len <= 0 || len > (f.endsWith(".meta") ? 2000 : f.endsWith(".json") || f.endsWith(".kar") ? 3000000 : f.endsWith(".jpg") ? 1000000 : MAX_SONG)) { reply(out, m, 413, tx, no); return false; }
                    if (songs.getUsableSpace() < len + 200000000L) { reply(out, m, 507, tx, no); return false; }
                    File t = new File(songs, f + "." + Long.toHexString(System.nanoTime()) + ".part");
                    boolean ok = false;
                    try {
                        FileOutputStream o = new FileOutputStream(t);
                        try {
                            byte[] b = new byte[32768];
                            long left = len;
                            while (left > 0) { int k = in.read(b, 0, (int) Math.min(b.length, left)); if (k < 0) return false; o.write(b, 0, k); left -= k; }
                        } finally { o.close(); }
                        File d = new File(songs, f);
                        d.delete();
                        ok = t.renameTo(d);
                    } finally { if (!ok) t.delete(); }
                    reply(out, m, ok ? 200 : 500, js, "{}".getBytes("UTF-8"));
                    return true;
                }
            }
            reply(out, m, 405, tx, no);
            return false;
        }
        if (path.equals("/info")) { reply(out, m, 200, js, info.getBytes("UTF-8")); return true; }
        if (path.equals("/estado")) { reply(out, m, 200, js, estado.getBytes("UTF-8")); return true; }
        if (path.equals("/canciones/")) {                    /* canciones de casa: solo las que terminaron de subir */
            StringBuilder b = new StringBuilder("[");
            String[] l = songs == null ? null : songs.list();
            if (l != null) for (String x : l) if (x.endsWith(".meta") && SONG.matcher(x).matches()) b.append(b.length() > 1 ? "," : "").append('"').append(x.substring(0, x.length() - 5)).append('"');
            reply(out, m, 200, js, b.append("]").toString().getBytes("UTF-8"));
            return true;
        }
        if (path.startsWith("/canciones/")) {
            String f = path.substring(11);
            File d = songs == null || !SONG.matcher(f).matches() ? null : new File(songs, f);
            if (d == null || !d.isFile()) { reply(out, m, 404, tx, no); return true; }
            FileInputStream i = new FileInputStream(d);
            try {
                long left = d.length();
                head(out, 200, type(f), left);
                byte[] b = new byte[32768];
                if (m.equals("GET")) while (left > 0) { int k = i.read(b, 0, (int) Math.min(b.length, left)); if (k < 0) return false; out.write(b, 0, k); left -= k; }
                out.flush();
            } finally { i.close(); }
            return true;
        }
        if (path.matches("/juegos/[a-z0-9]+")) {             /* sin la barra final no funcionarían las rutas relativas */
            out.write(("HTTP/1.1 302 OK\r\nLocation: " + path + "/\r\nContent-Length: 0\r\nConnection: keep-alive\r\n\r\n").getBytes("UTF-8"));
            out.flush();
            return true;
        }
        String f = clean(path);
        byte[] body = null;
        /* el código de la carpeta de canciones, si la app lo trae puesto, solo lo lee la propia tele: nunca otro aparato de la wifi */
        if (f != null && f.endsWith("enlace.txt") && !s.getInetAddress().isLoopbackAddress()) f = null;
        if (f != null) try { body = all(src.open(f)); } catch (IOException e) { /* no existe */ }
        if (body == null) { reply(out, m, 404, tx, no); return true; }
        if (f.endsWith(".html")) {
            String host = h.get("host");
            if (host == null || !host.matches("[0-9A-Za-z.:-]{1,60}")) host = lan() + ":" + port;
            String page = new String(body, "UTF-8");
            int i = page.indexOf("<head>");
            String inj = "<script>window.FAMILIA={hub:1,ws:\"ws://" + host + "/mqtt\",i:" + info + "}</script>" + (f.startsWith("juegos/") ? "<script defer src=\"/comun/seguir.js\"></script>" : "");
            body = (i < 0 ? inj + page : page.substring(0, i + 6) + inj + page.substring(i + 6)).getBytes("UTF-8");
        }
        reply(out, m, 200, type(f), body);
        return true;
    }

    static String b64(byte[] d) {
        String a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < d.length; i += 3) {
            int n = (d[i] & 255) << 16 | (i + 1 < d.length ? (d[i + 1] & 255) << 8 : 0) | (i + 2 < d.length ? d[i + 2] & 255 : 0);
            b.append(a.charAt(n >> 18)).append(a.charAt(n >> 12 & 63)).append(i + 1 < d.length ? a.charAt(n >> 6 & 63) : '=').append(i + 2 < d.length ? a.charAt(n & 63) : '=');
        }
        return b.toString();
    }

    static byte[] pkt(int h, byte[]... parts) {
        int n = 0;
        for (byte[] p : parts) n += p.length;
        ByteArrayOutputStream o = new ByteArrayOutputStream(n + 5);
        o.write(h);
        int r = n;
        do { int d = r % 128; r /= 128; o.write(r > 0 ? d | 128 : d); } while (r > 0);
        for (byte[] p : parts) o.write(p, 0, p.length);
        return o.toByteArray();
    }
    static byte[] publish(int h, String topic, byte[] pay) throws IOException {
        byte[] t = topic.getBytes("UTF-8");
        return pkt(h, new byte[]{(byte) (t.length >> 8), (byte) t.length}, t, pay);
    }

    class Client {
        final Socket s; final InputStream in; final OutputStream out;
        final Set<String> subs = new HashSet<String>();
        final LinkedBlockingQueue<byte[]> q = new LinkedBlockingQueue<byte[]>(600);
        volatile boolean dead;
        byte[] buf = new byte[0];
        Client(Socket s, InputStream in, OutputStream out) { this.s = s; this.in = in; this.out = out; }

        void kill() { dead = true; try { s.close(); } catch (IOException e) { /* nada */ } }
        void send(byte[] d, int op) {
            int n = d.length;
            byte[] h = n < 126 ? new byte[]{(byte) (128 | op), (byte) n} : n < 65536 ? new byte[]{(byte) (128 | op), 126, (byte) (n >> 8), (byte) n}
                    : new byte[]{(byte) (128 | op), 127, 0, 0, 0, 0, (byte) (n >> 24), (byte) (n >> 16), (byte) (n >> 8), (byte) n};
            byte[] f = new byte[h.length + n];
            System.arraycopy(h, 0, f, 0, h.length);
            System.arraycopy(d, 0, f, h.length, n);
            if (!q.offer(f)) kill();                         /* móvil colgado: se corta y ya volverá */
        }
        int u8() throws IOException { int c = in.read(); if (c < 0) throw new EOFException(); return c; }
        byte[] take(int n) throws IOException {
            byte[] b = new byte[n];
            for (int i = 0; i < n; ) { int k = in.read(b, i, n - i); if (k < 0) throw new EOFException(); i += k; }
            return b;
        }
        void loop() throws Exception {
            synchronized (Hub.this) { clients.add(this); }
            run(new Runnable() { @Override public void run() {
                try {
                    while (!dead) { byte[] f = q.poll(5, TimeUnit.SECONDS); if (f != null) { out.write(f); if (q.isEmpty()) out.flush(); } }
                } catch (Exception e) { kill(); }
            } });
            try {
                ByteArrayOutputStream msg = new ByteArrayOutputStream();
                while (!dead) {
                    int a = u8(), b = u8(), op = a & 15;
                    long n = b & 127;
                    if (n == 126) n = u8() << 8 | u8();
                    else if (n == 127) { n = 0; for (int i = 0; i < 8; i++) n = n << 8 | u8(); }
                    if ((b & 128) == 0 || n < 0 || n + msg.size() > MAX) return;
                    byte[] k = take(4), d = take((int) n);
                    for (int i = 0; i < d.length; i++) d[i] ^= k[i & 3];
                    if (op == 8) return;
                    if (op == 9) { send(d, 10); continue; }
                    if (op == 10) continue;
                    msg.write(d, 0, d.length);
                    if ((a & 128) == 0) continue;
                    byte[] m = msg.toByteArray(), j = new byte[buf.length + m.length];
                    msg.reset();
                    System.arraycopy(buf, 0, j, 0, buf.length);
                    System.arraycopy(m, 0, j, buf.length, m.length);
                    buf = j;
                    if (buf.length > 2 * MAX || !parse()) return;
                }
            } finally {
                dead = true;
                synchronized (Hub.this) { clients.remove(this); }
            }
        }
        boolean parse() throws IOException {
            for (;;) {
                int n = 0, m = 1, i = 1;
                for (;;) {
                    if (i >= buf.length) return true;
                    int x = buf[i++] & 255;
                    n += (x & 127) * m; m *= 128;
                    if ((x & 128) == 0) break;
                    if (i > 4) return false;
                }
                if (buf.length < i + n) return true;
                int h = buf[0] & 255;
                byte[] b = new byte[n], r = new byte[buf.length - i - n];
                System.arraycopy(buf, i, b, 0, n);
                System.arraycopy(buf, i + n, r, 0, r.length);
                buf = r;
                if (!handle(h, b)) return false;
            }
        }
        boolean handle(int h, byte[] b) throws IOException {
            int t = h >> 4;
            if (t == 1) send(pkt(0x20, new byte[]{0, 0}), 2);
            else if (t == 12) send(pkt(0xD0), 2);
            else if (t == 14) return false;
            else if (t == 3) {
                if (b.length < 2) return false;
                int n = (b[0] & 255) << 8 | b[1] & 255, off = 2 + n + ((h >> 1 & 3) > 0 ? 2 : 0);
                if (off > b.length) return false;
                String topic = new String(b, 2, n, "UTF-8");
                if (!TOPIC.matcher(topic).matches()) return true;
                byte[] pay = new byte[b.length - off];
                System.arraycopy(b, off, pay, 0, pay.length);
                byte[] o = publish(0x30, topic, pay);
                synchronized (Hub.this) {
                    if ((h & 1) == 1) {
                        if (pay.length == 0) retained.remove(topic);
                        else { if (retained.size() > 100 && !retained.containsKey(topic)) { Iterator<String> it = retained.keySet().iterator(); it.next(); it.remove(); } retained.put(topic, pay); }
                    }
                    for (Client c : clients) if (c.subs.contains(topic)) c.send(o, 2);
                }
            } else if (t == 8) {
                if (b.length < 2) return false;
                ByteArrayOutputStream ack = new ByteArrayOutputStream();
                ack.write(b, 0, 2);
                synchronized (Hub.this) {
                    Set<String> nw = new HashSet<String>();
                    for (int i = 2; i + 2 <= b.length && subs.size() < 40; ) {
                        int n = (b[i] & 255) << 8 | b[i + 1] & 255;
                        if (i + 2 + n > b.length) return false;
                        String topic = new String(b, i + 2, n, "UTF-8");
                        i += 3 + n;
                        ack.write(0); subs.add(topic); nw.add(topic);
                    }
                    send(pkt(0x90, ack.toByteArray()), 2);
                    for (String topic : nw) if (retained.containsKey(topic)) send(publish(0x31, topic, retained.get(topic)), 2);
                }
            }
            return true;
        }
    }
}
