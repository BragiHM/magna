package pt.magna.xadrez;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.view.Display;
import android.view.DisplayCutout;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** Janela única: WebView local em ecrã inteiro, a 120 Hz. O jogo nunca toca na rede; só o Updater o faz. */
public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String START = "https://" + HOST + "/index.html";
    /** Onde se publicam as versões novas. O conteúdo é público, mas só entra o que estiver assinado com a chave da app. */
    static final String UPDATES = "https://raw.githubusercontent.com/BragiHM/magna/main/versao.json";
    static final String APK = "https://github.com/BragiHM/magna/raw/main/Magna.apk";
    WebView web;
    Updater up;
    private long lastCheck;
    private FrameLayout root;
    private Vibrator vib;
    private boolean composed;
    private String pendingGo;
    private float insTop = 38, insBottom = 12;
    private boolean loaded;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        w.setBackgroundDrawableResource(R.color.bg);
        WindowManager.LayoutParams lp = w.getAttributes();
        lp.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        w.setAttributes(lp);
        if (Build.VERSION.SDK_INT >= 30) w.setDecorFitsSystemWindows(false);
        initVibrator();
        initUpdater(UPDATES);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(11, 10, 9));
        setContentView(root);
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override public WindowInsets onApplyWindowInsets(View v, WindowInsets in) { readInsets(in); return in; }
        });
        pendingGo = goOf(getIntent());
        createWeb();
        if (Build.VERSION.SDK_INT >= 33) Back.register(this);
        fastest();
        immersive();
    }

    private void createWeb() {
        loaded = false;
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(11, 10, 9));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        if (Build.VERSION.SDK_INT >= 33) s.setAlgorithmicDarkeningAllowed(false);
        if (Build.VERSION.SDK_INT >= 35) web.setRequestedFrameRate(120f);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebViewClient(new Client());
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.loadUrl(START);
    }

    /* ---------- ficheiros locais ---------- */
    static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".wasm")) return "application/wasm";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    class Client extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            return serve(r.getUrl().getHost(), r.getUrl().getPath());
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
        @Override public void onPageFinished(WebView v, String url) { loaded = true; pushInsets(); flushGo(); }
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            root.removeView(v); v.destroy(); createWeb(); return true;
        }
    }

    WebResourceResponse serve(String host, String path) {
        Map<String, String> h = new HashMap<String, String>();
        h.put("Cache-Control", "no-store");
        if (HOST.equals(host) && path != null && path.length() > 1 && !path.contains("..")) {
            try {
                String p = path.substring(1), m = mime(p);
                boolean text = m.startsWith("text/") || m.endsWith("json");
                return new WebResourceResponse(m, text ? "utf-8" : null, 200, "OK", h, up != null ? up.open(p) : getAssets().open("www/" + p));
            } catch (IOException e) { /* 404 em baixo */ }
        }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
    }

    /* ---------- ecrã ---------- */
    private void readInsets(WindowInsets in) {
        float d = getResources().getDisplayMetrics().density;
        int top = 0, bottom = 0;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets c = in.getInsets(WindowInsets.Type.displayCutout()), b = in.getInsets(WindowInsets.Type.systemBars()), k = in.getInsets(WindowInsets.Type.ime());
            top = Math.max(c.top, b.top);
            bottom = Math.max(c.bottom, b.bottom);
            root.setPadding(0, 0, 0, k.bottom);
        } else {
            DisplayCutout c = in.getDisplayCutout();
            top = c == null ? in.getSystemWindowInsetTop() : Math.max(c.getSafeInsetTop(), in.getSystemWindowInsetTop());
            bottom = in.getSystemWindowInsetBottom();
        }
        insTop = Math.max(top / d, 14);
        insBottom = Math.max(bottom / d, 12);
        pushInsets();
    }
    private void pushInsets() {
        if (web != null && loaded) web.evaluateJavascript("globalThis.__ins=[" + insTop + "," + insBottom + "];globalThis.__insets&&__insets(" + insTop + "," + insBottom + ")", null);
    }
    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
            if (c != null) { c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); c.hide(WindowInsets.Type.systemBars()); }
        } else getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    /** Pede o modo com a maior frequência (120 Hz no POCO F8 Ultra) sem mudar a resolução. */
    @SuppressWarnings("deprecation")
    private void fastest() {
        try {
            Display d = getWindowManager().getDefaultDisplay();
            Display.Mode cur = d.getMode(), best = cur;
            for (Display.Mode m : d.getSupportedModes())
                if (m.getPhysicalWidth() == cur.getPhysicalWidth() && m.getPhysicalHeight() == cur.getPhysicalHeight() && m.getRefreshRate() > best.getRefreshRate()) best = m;
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.preferredDisplayModeId = best.getModeId();
            getWindow().setAttributes(lp);
        } catch (RuntimeException e) { /* mantém o predefinido */ }
    }

    /* ---------- atualizações ---------- */
    void initUpdater(String url) {
        try {
            up = new Updater(new File(getFilesDir(), "jogo"), new Updater.Assets() { @Override public InputStream open(String p) throws IOException { return getAssets().open(p); } }, url);
        } catch (Exception e) { up = null; /* usa sempre o que vem no APK */ }
    }
    private void checkUpdates(final boolean asked) {
        if (up == null) return;
        lastCheck = System.currentTimeMillis();
        final ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        new Thread("atualizar") { @Override public void run() {
            up.check(cm == null || cm.isActiveNetworkMetered(), asked, new Updater.Listener() { @Override public void state(final String st, final String name) {
                if (!asked && !"pronta".equals(st) && !"app".equals(st)) return;
                runOnUiThread(new Runnable() { @Override public void run() { if (web != null && loaded) web.evaluateJavascript("globalThis.__upd&&__upd(" + JSONObject.quote(st) + "," + JSONObject.quote(name) + ")", null); } });
            } });
        } }.start();
    }

    /* ---------- vibração ---------- */
    @SuppressWarnings("deprecation")
    private void initVibrator() {
        vib = Build.VERSION.SDK_INT >= 31 ? ((VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE)).getDefaultVibrator() : (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        composed = Build.VERSION.SDK_INT >= 31 && vib != null && vib.areAllPrimitivesSupported(VibrationEffect.Composition.PRIMITIVE_TICK, VibrationEffect.Composition.PRIMITIVE_CLICK, VibrationEffect.Composition.PRIMITIVE_THUD);
    }
    private VibrationEffect effect(String k) {
        final int T = VibrationEffect.Composition.PRIMITIVE_TICK, C = VibrationEffect.Composition.PRIMITIVE_CLICK, H = VibrationEffect.Composition.PRIMITIVE_THUD;
        if (composed) {
            VibrationEffect.Composition c = VibrationEffect.startComposition();
            if ("select".equals(k)) return c.addPrimitive(T, .35f).compose();
            if ("tick".equals(k)) return c.addPrimitive(T, .6f).compose();
            if ("move".equals(k)) return c.addPrimitive(C, .55f).compose();
            if ("capture".equals(k)) return c.addPrimitive(C, 1f).addPrimitive(H, .55f, 25).compose();
            if ("check".equals(k)) return c.addPrimitive(C, .7f).addPrimitive(C, 1f, 90).compose();
            if ("win".equals(k)) return c.addPrimitive(T, .5f).addPrimitive(C, .6f, 90).addPrimitive(C, .8f, 90).addPrimitive(H, 1f, 90).compose();
            return c.addPrimitive(H, .8f).addPrimitive(T, .5f, 60).compose();
        }
        if (Build.VERSION.SDK_INT >= 29) {
            if ("select".equals(k) || "tick".equals(k)) return VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK);
            if ("move".equals(k)) return VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK);
            if ("check".equals(k) || "win".equals(k)) return VibrationEffect.createPredefined(VibrationEffect.EFFECT_DOUBLE_CLICK);
            return VibrationEffect.createPredefined(VibrationEffect.EFFECT_HEAVY_CLICK);
        }
        return VibrationEffect.createOneShot("select".equals(k) || "tick".equals(k) ? 8 : 18, VibrationEffect.DEFAULT_AMPLITUDE);
    }

    /* ---------- ponte JavaScript ---------- */
    class Bridge {
        @JavascriptInterface @SuppressWarnings("deprecation") public void haptic(String k) {
            if (vib == null || !vib.hasVibrator()) return;
            try { vib.vibrate(effect(k), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()); } catch (RuntimeException e) { /* sem vibração */ }
        }
        @JavascriptInterface public void share(final String title, final String text) {
            runOnUiThread(new Runnable() { @Override public void run() {
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT, title).putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(i, title));
            } });
        }
        @JavascriptInterface public void copy(final String text) {
            runOnUiThread(new Runnable() { @Override public void run() { ((ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Magna", text)); } });
        }
        @JavascriptInterface public void keepAwake(final boolean on) {
            runOnUiThread(new Runnable() { @Override public void run() {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } });
        }
        @JavascriptInterface public synchronized void save(String json) {
            File tmp = new File(getFilesDir(), "magna.tmp"), f = new File(getFilesDir(), "magna.json");
            try {
                FileOutputStream o = new FileOutputStream(tmp);
                try { o.write(json.getBytes("UTF-8")); o.getFD().sync(); } finally { o.close(); }
                tmp.renameTo(f);
            } catch (IOException e) { /* o localStorage continua a ter a cópia principal */ }
        }
        @JavascriptInterface public synchronized String load() {
            try {
                InputStream in = new FileInputStream(new File(getFilesDir(), "magna.json"));
                try {
                    ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
                    while ((n = in.read(b)) > 0) o.write(b, 0, n);
                    return o.toString("UTF-8");
                } finally { in.close(); }
            } catch (IOException e) { return ""; }
        }
        @JavascriptInterface public String version() { return up != null ? up.name() : "1.2"; }
        @JavascriptInterface public void booted() { if (up != null) up.booted(); runOnUiThread(new Runnable() { @Override public void run() { checkUpdates(false); } }); }
        @JavascriptInterface public void checkUpdate() { runOnUiThread(new Runnable() { @Override public void run() { checkUpdates(true); } }); }
        @JavascriptInterface public void applyUpdate() { runOnUiThread(new Runnable() { @Override public void run() { if (up != null && up.apply()) { loaded = false; web.loadUrl(START); } } }); }
        @JavascriptInterface public void getApk() { runOnUiThread(new Runnable() { @Override public void run() { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(APK))); } catch (RuntimeException e) { /* sem browser */ } } }); }
        @JavascriptInterface public void exit() { runOnUiThread(new Runnable() { @Override public void run() { moveTaskToBack(true); } }); }
    }

    /* ---------- recuar, atalhos e ciclo de vida ---------- */
    void handleBack() {
        if (web == null || !loaded) { moveTaskToBack(true); return; }
        web.evaluateJavascript("globalThis.__back?String(__back()):'false'", new android.webkit.ValueCallback<String>() {
            @Override public void onReceiveValue(String v) { if (v == null || !v.contains("true")) moveTaskToBack(true); }
        });
    }
    @Override @SuppressWarnings("deprecation") public void onBackPressed() { handleBack(); }

    static class Back {
        static void register(final MainActivity a) {
            a.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, new OnBackInvokedCallback() { @Override public void onBackInvoked() { a.handleBack(); } });
        }
    }
    private static String goOf(Intent i) {
        String g = i == null ? null : i.getStringExtra("go");
        return "puzzle".equals(g) || "continuar".equals(g) || "jogar".equals(g) ? g : null;
    }
    private void flushGo() {
        if (pendingGo == null) return;
        web.evaluateJavascript("globalThis.__shortcut?__shortcut('" + pendingGo + "'):(globalThis.__go='" + pendingGo + "')", null);
        pendingGo = null;
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); String g = goOf(i); if (g != null) { pendingGo = g; if (loaded) flushGo(); } }
    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); if (loaded && System.currentTimeMillis() - lastCheck > 6 * 3600000L) checkUpdates(false); }
    @Override protected void onPause() { web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { root.removeAllViews(); web.destroy(); super.onDestroy(); }
}
