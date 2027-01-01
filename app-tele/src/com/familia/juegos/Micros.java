package com.familia.juegos;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioRecord;
import android.media.AudioTrack;

import java.util.Locale;

/** Micrófonos enchufados a la tele (Android 6 o más). De momento solo para probarlos: si la caja los reconoce, si separa las dos voces y cuánto se tarda en oírse.
    El sonido se mira al vuelo: no se guarda ni sale de aquí. */
final class Micros implements Runnable {
    private static final int SR = 48000, TROZO = SR / 100;
    private final Context cx;
    private volatile boolean vivo;
    private volatile boolean oir, mide;
    private volatile String estado = "{\"on\":0}";
    private volatile int pedido = -1;
    private Thread hilo;

    Micros(Context c) { cx = c; }

    private static boolean usb(int t) { return t == AudioDeviceInfo.TYPE_USB_DEVICE || t == AudioDeviceInfo.TYPE_USB_ACCESSORY || t == 22 /* auricular USB */; }

    private static String txt(CharSequence s) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; s != null && i < s.length() && b.length() < 40; i++) { char c = s.charAt(i); if (c >= ' ' && c != '"' && c != '\\' && c != '<' && c != '>' && c != '&') b.append(c); }
        return b.toString();
    }

    /** Entradas de sonido que ve la caja. */
    String lista() {
        StringBuilder b = new StringBuilder("[");
        try {
            for (AudioDeviceInfo d : ((AudioManager) cx.getSystemService(Context.AUDIO_SERVICE)).getDevices(AudioManager.GET_DEVICES_INPUTS)) {
                int can = 0;
                for (int c : d.getChannelCounts()) can = Math.max(can, c);
                if (b.length() > 1) b.append(',');
                b.append("{\"id\":").append(d.getId()).append(",\"t\":").append(d.getType()).append(",\"usb\":").append(usb(d.getType()) ? 1 : 0).append(",\"n\":\"").append(txt(d.getProductName())).append("\",\"c\":").append(can).append('}');
            }
        } catch (Exception e) { /* se queda en lo que haya */ }
        return b.append(']').toString();
    }

    /** Enchufes USB a secas: sirve para distinguir «no llega nada» de «llega, pero la caja no lo trata como micrófono». */
    String enchufes() {
        StringBuilder b = new StringBuilder("[");
        try {
            for (android.hardware.usb.UsbDevice d : ((android.hardware.usb.UsbManager) cx.getSystemService(Context.USB_SERVICE)).getDeviceList().values()) {
                int audio = 0;
                for (int i = 0; i < d.getInterfaceCount(); i++) if (d.getInterface(i).getInterfaceClass() == 1) audio = 1;
                if (b.length() > 1) b.append(',');
                b.append("{\"n\":\"").append(txt(d.getProductName())).append("\",\"audio\":").append(audio).append('}');
            }
        } catch (Exception e) { /* sin USB */ }
        return b.append(']').toString();
    }

    synchronized void abre(int id) {
        cierra();
        pedido = id; oir = false; mide = false; vivo = true;
        estado = "{\"on\":0}";
        hilo = new Thread(this, "micros");
        hilo.start();
    }

    synchronized void cierra() {
        vivo = false;
        Thread h = hilo; hilo = null;
        if (h != null && h != Thread.currentThread()) try { h.join(1500); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
        estado = "{\"on\":0}";
    }

    void oir(boolean si) { oir = si; }
    void mide() { mide = true; }
    String estado() { return estado; }

    private static AudioTrack altavoz() {
        int min = AudioTrack.getMinBufferSize(SR, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT);
        /* 0x100: camino de baja latencia (Android 7 o más); los anteriores no hacen caso */
        AudioAttributes a = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).setFlags(0x100).build();
        AudioFormat f = new AudioFormat.Builder().setSampleRate(SR).setEncoding(AudioFormat.ENCODING_PCM_16BIT).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build();
        return new AudioTrack(a, f, Math.max(min, TROZO * 4), AudioTrack.MODE_STREAM, AudioManager.AUDIO_SESSION_ID_GENERATE);
    }

    @Override public void run() {
        AudioRecord r = null; AudioTrack t = null; String fallo = "";
        try {
            android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_URGENT_AUDIO);
            int can = 2, min = AudioRecord.getMinBufferSize(SR, AudioFormat.CHANNEL_IN_STEREO, AudioFormat.ENCODING_PCM_16BIT);
            AudioDeviceInfo quiero = null;
            for (AudioDeviceInfo d : ((AudioManager) cx.getSystemService(Context.AUDIO_SERVICE)).getDevices(AudioManager.GET_DEVICES_INPUTS)) if (d.getId() == pedido) quiero = d;
            for (; can > 0; can--) {
                if (can == 1) min = AudioRecord.getMinBufferSize(SR, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
                if (min <= 0) continue;
                /* 6 = VOICE_RECOGNITION: sin limpiar ruidos ni subir el volumen solo */
                r = new AudioRecord(6, SR, can == 2 ? AudioFormat.CHANNEL_IN_STEREO : AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, TROZO * can * 2 * 4));
                if (r.getState() == AudioRecord.STATE_INITIALIZED) { if (quiero != null) r.setPreferredDevice(quiero); r.startRecording(); if (r.getRecordingState() == AudioRecord.RECORDSTATE_RECORDING) break; }
                r.release(); r = null;
            }
            if (r == null) { estado = "{\"on\":0,\"err\":\"no se abre\"}"; return; }
            t = altavoz();
            t.play();
            short[] b = new short[TROZO * can], o = new short[TROZO];
            float[][] h = new float[can][4096];
            int hp = 0; long n = 0; double igual = 1;
            /* medida: se pita y se cuenta cuánto tarda el pitido en volver por el micrófono. Es justo el retraso con el que os oiríais */
            long pita = -1; int vez = 0; double fondo = 0; int[] ret = new int[3]; int med = -1;
            while (vivo) {
                int k = 0;
                while (k < b.length && vivo) { int q = r.read(b, k, b.length - k); if (q <= 0) throw new IllegalStateException("se ha desconectado"); k += q; }
                if (!vivo) break;
                for (int i = 0; i < TROZO; i++) { int s = 0; for (int c = 0; c < can; c++) { short x = b[i * can + c]; s += x; h[c][(hp + i) & 4095] = x / 32768f; } o[i] = (short) (oir ? Math.max(-32768, Math.min(32767, s)) : 0); }
                hp = (hp + TROZO) & 4095; n += TROZO;
                if (mide && pita < 0) { pita = n + SR / 2; vez = 0; med = -1; fondo = 0; java.util.Arrays.fill(ret, -1); }
                if (pita >= 0) {
                    double e = tono(b, can);
                    java.util.Arrays.fill(o, (short) 0);
                    if (n < pita) fondo = Math.max(fondo, e);
                    else {
                        if (n - pita < SR * 12 / 100) for (int i = 0; i < TROZO; i++) o[i] = (short) (11000 * Math.sin(2 * Math.PI * 1000 * i / SR));
                        if (ret[vez] < 0 && n > pita && e > Math.max(.0015, fondo * 4)) ret[vez] = (int) ((n - pita) * 1000 / SR);
                        if (n - pita > SR * 9 / 10) {
                            if (++vez == 3) { java.util.Arrays.sort(ret); med = ret[0] >= 0 && ret[2] - ret[0] <= 60 ? ret[1] : -2; pita = -1; mide = false; }
                            else { pita = n + SR * 3 / 10; fondo = 0; }
                        }
                    }
                }
                t.write(o, 0, TROZO);
                if ((n / TROZO) % 5 == 0) {
                    double[] v = new double[2], f = new double[2];
                    for (int c = 0; c < can; c++) { v[c] = nivel(h[c], hp); f[c] = v[c] > -50 ? nota(h[c], hp) : 0; }
                    if (can == 2 && Math.max(v[0], v[1]) > -40) igual += .15 * (parecido(h[0], h[1]) - igual);
                    AudioDeviceInfo d = r.getRoutedDevice();
                    estado = String.format(Locale.US, "{\"on\":1,\"c\":%d,\"v\":[%.1f,%.1f],\"n\":[%.1f,%.1f],\"ig\":%.2f,\"n0\":\"%s\",\"usb\":%d,\"m\":%d,\"mi\":%d}", can, v[0], v[1], f[0], f[1], igual, d == null ? "" : txt(d.getProductName()), d != null && usb(d.getType()) ? 1 : 0, med, mide ? 1 : 0);
                }
            }
        } catch (Throwable e) { fallo = e instanceof IllegalStateException ? "se ha desconectado" : e.getClass().getSimpleName(); }
        finally {
            if (r != null) try { r.release(); } catch (Exception e) { /* ya estaba cerrado */ }
            if (t != null) try { t.release(); } catch (Exception e) { /* ya estaba cerrado */ }
            if (fallo.length() > 0) estado = "{\"on\":0,\"err\":\"" + fallo + "\"}";
        }
    }

    /** Fuerza del pitido de 1000 Hz en un trozo de 10 ms (diez vueltas justas). */
    static double tono(short[] b, int can) {
        double x = 0, y = 0; int n = b.length / can;
        for (int i = 0; i < n; i++) { double s = b[i * can]; if (can == 2) s = Math.abs(b[i * 2 + 1]) > Math.abs(s) ? b[i * 2 + 1] : s; double w = 2 * Math.PI * 1000 * i / SR; x += s * Math.cos(w); y += s * Math.sin(w); }
        return 2 * Math.sqrt(x * x + y * y) / n / 32768;
    }

    static double nivel(float[] h, int hp) {
        double s = 0; for (int i = 0; i < 2400; i++) { float x = h[(hp - 1 - i) & 4095]; s += x * x; }
        return Math.max(-90, 10 * Math.log10(s / 2400 + 1e-9));
    }

    /** 1 si los dos canales traen lo mismo (voces mezcladas); cerca de 0 si cada uno trae su micrófono. */
    static double parecido(float[] a, float[] b) {
        double ab = 0, aa = 1e-9, bb = 1e-9; for (int i = 0; i < 4096; i++) { ab += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; }
        return bb < aa * 1e-4 || aa < bb * 1e-4 ? 0 : Math.abs(ab) / Math.sqrt(aa * bb);
    }

    /** Nota cantada (69 = la de 440), 0 si no está clara. */
    static double nota(float[] h, int hp) {
        int W = 512, M = 184, K = 4; float[] x = new float[W + M];
        for (int i = 0; i < x.length; i++) { float s = 0; for (int j = 0; j < K; j++) s += h[(hp - (x.length - i) * K + j) & 4095]; x[i] = s / K; }
        double sr = SR / (double) K, mx = 0; double[] r = new double[M];
        for (int l = 12; l < M; l++) { double a = 0, p = 1e-9, q = 1e-9; for (int i = 0; i < W; i++) { a += x[i] * x[i + l]; p += x[i] * x[i]; q += x[i + l] * x[i + l]; } r[l] = a / Math.sqrt(p * q); mx = Math.max(mx, r[l]); }
        if (mx < .7) return 0;
        for (int l = 13; l < M - 1; l++) if (r[l] > .9 * mx && r[l] >= r[l - 1] && r[l] > r[l + 1]) { double d = .5 * (r[l - 1] - r[l + 1]) / (r[l - 1] - 2 * r[l] + r[l + 1] - 1e-12); return 69 + 12 * Math.log(sr / (l + d) / 440) / Math.log(2); }
        return 0;
    }
}
