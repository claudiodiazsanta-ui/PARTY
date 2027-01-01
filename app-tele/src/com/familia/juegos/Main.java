package com.familia.juegos;

import android.app.Activity;
import android.app.UiModeManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.text.InputType;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.Locale;

/** Abre los juegos del servidor de casa a pantalla completa y pasa el mando al juego. */
public class Main extends Activity {
    /* el Party se abre desde la misma dirección de siempre: así sus partidas guardadas no cambian de sitio */
    static final String MENU = "file:///android_asset/index.html?tv=", PARTY = "file:///android_asset/party/index.html?tv=";
    volatile boolean enMenu;
    boolean tv;
    SharedPreferences data;
    WebView web;
    ScrollView setup;
    EditText addr;
    TextView info;
    SharedPreferences pref;
    boolean failed;
    Button play;
    volatile TextToSpeech tts;
    volatile boolean ttsOk;
    Hub hub;
    volatile Micros micros;
    /* los micrófonos solo responden al karaoke que lleva la app, nunca a una página de fuera */
    volatile boolean enKaraoke;

    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        pref = getSharedPreferences("juegos", MODE_PRIVATE);
        data = getSharedPreferences("partidas", MODE_PRIVATE);
        tv = isTv();
        if (android.os.Build.VERSION.SDK_INT >= 23) micros = new Micros(getApplicationContext());
        hub = new Hub(new Hub.Source() { @Override public java.io.InputStream open(String p) throws java.io.IOException {
            return getAssets().open(p.startsWith("juegos/party/") ? p.substring(7) : p);
        } }, new java.io.File(getFilesDir(), "canciones"));
        hub.start(8123);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(27, 18, 54));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(27, 18, 54));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUseWideViewPort(true);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + (tv ? " FamiliaTV/1" : " FamiliaApp/1"));
        web.addJavascriptInterface(new Voice(), "AppTV");
        startVoice();
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return !(url.startsWith("http://") || url.startsWith("https://") || url.startsWith("file:///android_asset/"));
            }
            @Override public void onReceivedError(WebView v, int code, String desc, String url) {
                if (android.os.Build.VERSION.SDK_INT < 23) fail(desc);
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) fail(String.valueOf(e.getDescription()));
            }
            @Override public void onPageStarted(WebView v, String url, android.graphics.Bitmap i) {
                enKaraoke = hub.port() != 0 && url != null && url.startsWith("http://127.0.0.1:" + hub.port() + "/juegos/karaoke/");
                if (micros != null) micros.cierra();
            }
            @Override public void onPageFinished(WebView v, String url) {
                if (!failed && !"about:blank".equals(url)) web.requestFocus();
            }
        });
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        root.addView(buildSetup(), new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);
        String u = pref.getString("url", "");
        /* sin servidor configurado se entra directamente al juego que lleva la app */
        if (u.length() > 0) open(u); else menu();
    }

    /** Tele o caja de Android TV; en un móvil o tablet la app se usa con el dedo (y sirve de pizarra). */
    boolean isTv() {
        UiModeManager m = (UiModeManager) getSystemService(Context.UI_MODE_SERVICE);
        PackageManager p = getPackageManager();
        return (m != null && m.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION)
                || p.hasSystemFeature("android.software.leanback") || !p.hasSystemFeature("android.hardware.touchscreen");
    }

    /** Voz del sistema para los avisos del reloj. Si el aparato no tiene voz, no pasa nada. */
    void startVoice() {
        try {
            tts = new TextToSpeech(getApplicationContext(), new TextToSpeech.OnInitListener() {
                @Override public void onInit(int st) {
                    if (st != TextToSpeech.SUCCESS || tts == null) return;
                    try {
                        int r = tts.setLanguage(new Locale("es", "ES"));
                        ttsOk = r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED;
                        tts.setSpeechRate(1.05f);
                    } catch (Exception e) { ttsOk = false; }
                }
            });
        } catch (Exception e) { tts = null; }
    }

    class Voice {
        @JavascriptInterface public void say(String t) {
            try { if (ttsOk && tts != null && t != null && t.length() < 200) tts.speak(t, TextToSpeech.QUEUE_FLUSH, null, "p"); } catch (Exception e) { /* sin voz */ }
        }
        @JavascriptInterface public boolean ready() { return ttsOk; }
        /** Puerto del servidor de la tele y dirección para los móviles de la misma wifi ("" si no hay red). */
        @JavascriptInterface public int port() { return hub == null ? 0 : hub.port(); }
        @JavascriptInterface public String hub() { String a = Hub.lan(); return hub == null || hub.port() == 0 || a.length() == 0 ? "" : "http://" + a + ":" + hub.port() + "/"; }
        @JavascriptInterface public void info(String j) { if (hub != null) hub.info(j); }
        /** Copia de las partidas dentro de la app, por si el navegador interno no llega a guardarlas. */
        @JavascriptInterface public void put(String k, String v) {
            if (k == null || !(k.startsWith("pf3_") || k.startsWith("rt_") || k.startsWith("kr_") || k.startsWith("bg_"))) return;
            if (v == null || v.length() == 0) data.edit().remove(k).apply(); else if (v.length() < 400000) data.edit().putString(k, v).apply();
        }
        @JavascriptInterface public String get(String k) { return data.getString(k, ""); }
        @JavascriptInterface public void exit() {
            runOnUiThread(new Runnable() { @Override public void run() {
                data.edit().commit();
                web.postDelayed(new Runnable() { @Override public void run() { if (enMenu) finish(); else menu(); } }, 350);
            } });
        }
        /** El menú pide abrir un juego: "party", "ritmo"… */
        @JavascriptInterface public void abrir(final String id) {
            if (id == null || !id.matches("[a-z0-9]{1,20}")) return;
            runOnUiThread(new Runnable() { @Override public void run() { juego(id); } });
        }
        /** Micrófonos enchufados a la tele. "" si este Android no puede. */
        @JavascriptInterface public String micLista() { return micros == null || !enKaraoke ? "" : "{\"ent\":" + micros.lista() + ",\"usb\":" + micros.enchufes() + "}"; }
        /** 1 si ya hay permiso; si no, Android lo pregunta. */
        @JavascriptInterface public int micPermiso(boolean pide) {
            if (micros == null || !enKaraoke) return 0;
            if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) return 1;
            if (pide) runOnUiThread(new Runnable() { @Override public void run() { requestPermissions(new String[]{android.Manifest.permission.RECORD_AUDIO}, 7); } });
            return 0;
        }
        @JavascriptInterface public void micAbre(int id) { if (micros != null && enKaraoke) micros.abre(id); }
        @JavascriptInterface public void micCierra() { if (micros != null) micros.cierra(); }
        @JavascriptInterface public void micOir(boolean si) { if (micros != null && enKaraoke) micros.oir(si); }
        @JavascriptInterface public void micMide() { if (micros != null && enKaraoke) micros.mide(); }
        @JavascriptInterface public String micEstado() { return micros == null || !enKaraoke ? "{}" : micros.estado(); }
        @JavascriptInterface public void estado(String j) { if (hub != null) hub.estado(j); }
        @JavascriptInterface public String juegos() { try { return new String(Hub.all(getAssets().open("juegos.json")), "UTF-8"); } catch (Exception e) { return "[]"; } }
        @JavascriptInterface public String version() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; } }
        @JavascriptInterface public void setup() {
            runOnUiThread(new Runnable() { @Override public void run() { web.loadUrl("about:blank"); showSetup("Escribe la dirección de tu servidor. Si no tienes, juega sin servidor."); } });
        }
    }

    int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    View buildSetup() {
        LinearLayout l = new LinearLayout(this);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setGravity(Gravity.CENTER_HORIZONTAL);
        l.setPadding(dp(80), dp(36), dp(80), dp(36));
        TextView t = new TextView(this);
        t.setText("Juegos en Familia");
        t.setTextSize(36);
        t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setTextColor(Color.WHITE);
        t.setGravity(Gravity.CENTER);
        l.addView(t);
        info = new TextView(this);
        info.setTextSize(18);
        info.setTextColor(Color.rgb(255, 210, 63));
        info.setGravity(Gravity.CENTER);
        info.setPadding(0, dp(10), 0, dp(14));
        l.addView(info);
        addr = new EditText(this);
        addr.setHint("Ejemplo: 85.31.200.10:8090");
        addr.setSingleLine(true);
        addr.setTextSize(22);
        addr.setTextColor(Color.WHITE);
        addr.setHintTextColor(Color.LTGRAY);
        addr.setGravity(Gravity.CENTER);
        addr.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        addr.setImeOptions(EditorInfo.IME_ACTION_GO);
        addr.setText(pref.getString("url", ""));
        addr.setOnEditorActionListener(new TextView.OnEditorActionListener() {
            @Override public boolean onEditorAction(TextView v, int a, KeyEvent e) {
                if (a == EditorInfo.IME_ACTION_GO || a == EditorInfo.IME_ACTION_DONE) { connect(); return true; }
                return false;
            }
        });
        l.addView(addr, new LinearLayout.LayoutParams(-1, -2));
        l.addView(button("Conectar", new View.OnClickListener() {
            @Override public void onClick(View v) { connect(); }
        }));
        play = button("Jugar sin servidor", new View.OnClickListener() {
            @Override public void onClick(View v) { menu(); }
        });
        l.addView(play);
        l.addView(button("Salir", new View.OnClickListener() {
            @Override public void onClick(View v) { finish(); }
        }));
        setup = new ScrollView(this);
        setup.setFillViewport(true);
        setup.setBackgroundColor(Color.rgb(27, 18, 54));
        setup.addView(l);
        setup.setVisibility(View.GONE);
        return setup;
    }

    Button button(String text, View.OnClickListener c) {
        Button b = new Button(this);
        b.setText(text);
        b.setTextSize(20);
        b.setAllCaps(false);
        b.setOnClickListener(c);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(dp(420), -2);
        p.topMargin = dp(10);
        b.setLayoutParams(p);
        return b;
    }

    void showSetup(String msg) {
        info.setText(msg);
        web.setVisibility(View.GONE);
        setup.setVisibility(View.VISIBLE);
        /* la primera vez, el foco va al botón de jugar para que no salte el teclado */
        if (pref.getString("url", "").length() == 0) play.requestFocus(); else addr.requestFocus();
    }

    /** Admite "1.2.3.4", "1.2.3.4:8090", "juegos.midominio.com" o la dirección completa. */
    static String fix(String u) {
        u = u.trim().replace(" ", "");
        if (u.length() == 0) return u;
        if (!u.matches("(?i)https?://.*")) {
            String host = u.split("/")[0];
            boolean ip = host.matches("[0-9.]+(:[0-9]+)?");
            if (ip && host.indexOf(':') < 0) u = host + ":8090" + u.substring(host.length());
            u = (ip || host.indexOf(':') > 0 ? "http://" : "https://") + u;
        }
        if (u.indexOf('/', 8) < 0) u += "/";
        return u;
    }

    void connect() {
        String u = fix(addr.getText().toString());
        if (u.length() == 0) { info.setText("Falta la dirección."); return; }
        addr.setText(u);
        InputMethodManager m = (InputMethodManager) getSystemService(INPUT_METHOD_SERVICE);
        m.hideSoftInputFromWindow(addr.getWindowToken(), 0);
        pref.edit().putString("url", u).apply();
        open(u);
    }

    void menu() { open(MENU + (tv ? 1 : 0)); hub.estado("{\"juego\":\"menu\"}"); enMenu = true; }

    void juego(String id) {
        if (!id.equals("party") && hub.port() == 0) return;
        open(id.equals("party") ? PARTY + (tv ? 1 : 0) : "http://127.0.0.1:" + hub.port() + "/juegos/" + id + "/?tv=" + (tv ? 1 : 0));
        hub.estado("{\"juego\":\"" + id + "\"}");
    }

    void open(String u) {
        enMenu = false;
        failed = false;
        setup.setVisibility(View.GONE);
        web.setVisibility(View.VISIBLE);
        web.loadUrl(u);
        web.requestFocus();
    }

    void fail(String why) {
        failed = true;
        web.loadUrl("about:blank");
        showSetup("No se puede abrir el servidor (" + why + "). Revisa la dirección y el wifi.");
    }

    static String key(int k) {
        switch (k) {
            case KeyEvent.KEYCODE_DPAD_UP: return "up";
            case KeyEvent.KEYCODE_DPAD_DOWN: return "down";
            case KeyEvent.KEYCODE_DPAD_LEFT: return "left";
            case KeyEvent.KEYCODE_DPAD_RIGHT: return "right";
            case KeyEvent.KEYCODE_DPAD_CENTER:
            case KeyEvent.KEYCODE_ENTER:
            case KeyEvent.KEYCODE_NUMPAD_ENTER:
            case KeyEvent.KEYCODE_BUTTON_A: return "ok";
            case KeyEvent.KEYCODE_BACK:
            case KeyEvent.KEYCODE_ESCAPE:
            case KeyEvent.KEYCODE_BUTTON_B: return "back";
            default: return null;
        }
    }

    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        final String k = key(e.getKeyCode());
        if (k == null || (!tv && !k.equals("back")) || web.getVisibility() != View.VISIBLE) return super.dispatchKeyEvent(e);
        if (e.getAction() != KeyEvent.ACTION_DOWN) return true;
        final boolean back = k.equals("back");
        if (e.getRepeatCount() > 0 && (back || k.equals("ok"))) return true;
        web.evaluateJavascript("window.tvKey?String(!!tvKey('" + k + "')):'false'", new ValueCallback<String>() {
            @Override public void onReceiveValue(String r) {
                if (back && (r == null || !r.contains("true"))) goBack();
            }
        });
        return true;
    }

    void goBack() {
        String u = web.getUrl(), home = pref.getString("url", "");
        if (u != null && home.length() > 0 && !u.startsWith("file:") && !u.startsWith("http://127.0.0.1") && !u.split("[?#]")[0].equals(home)) web.loadUrl(home);
        else if (enMenu || home.length() > 0 && u != null && u.split("[?#]")[0].equals(home)) finish();
        else menu();
    }

    @Override public void onBackPressed() {
        if (setup.getVisibility() == View.VISIBLE) finish();
    }

    @Override protected void onPause() { data.edit().commit(); if (micros != null) micros.cierra(); super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { if (hub != null) hub.stop(); try { if (tts != null) tts.shutdown(); } catch (Exception e) { /* nada */ } web.destroy(); super.onDestroy(); }
}
