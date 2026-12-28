package it.capri.thor;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.Context;
import android.content.pm.ActivityInfo;
import android.graphics.drawable.GradientDrawable;
import android.webkit.JavascriptInterface;
import android.widget.Button;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Base comune ai due schermi: una WebView a tutto schermo che carica Capri dal tablet, solo da indirizzi della rete di casa.
 * I tasti del Thor (croce, A/B/X/Y, dorsali, Start/Select, levette) arrivano qui e passano al sito con window.capriPad(i),
 * usando gli stessi numeri del «gamepad standard» del browser (0=A, 1=B, 2=X, 3=Y, 4=L1, 5=R1, 6=L2, 7=R2, 8=Select, 9=Start,
 * 12-15 croce su/giù/sinistra/destra; 100/101 = levetta destra su/giù).
 */
abstract class CapriWeb extends Activity {
    static final int FILE_REQ = 4242;

    protected WebView web;
    protected FrameLayout root;
    protected String base;
    private ValueCallback<Uri[]> fileCb;
    private final Handler ui = new Handler(Looper.getMainLooper());

    /** Parte dopo «#» da aprire (es. "libri" o "sotto"). */
    abstract String startHash();

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        applyRotation(getSharedPreferences("capri", Context.MODE_PRIVATE).getString(rotKey(), "auto"), false);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(7, 6, 10));
        setContentView(root);
        root.addOnLayoutChangeListener((v, l, t, r, bt, ol, ot, or, ob) -> { if (r - l != or - ol || bt - t != ob - ot) root.post(this::layoutWeb); });
        immersive();
    }

    // ------------------------------------------------------------------ schermo intero
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) immersive();
    }

    @SuppressWarnings("deprecation")
    void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }
    }

    // ------------------------------------------------------------------ messaggi a schermo (ricerca, errori)
    TextView message(String text) {
        root.removeAllViews();
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextColor(Color.rgb(61, 255, 154));
        t.setTextSize(17);
        t.setGravity(Gravity.CENTER);
        t.setPadding(48, 48, 48, 48);
        root.addView(t, new FrameLayout.LayoutParams(-1, -1));
        web = null;
        return t;
    }

    // ------------------------------------------------------------------ WebView
    void openCapri(String baseUrl) {
        base = baseUrl;
        root.removeAllViews();
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(7, 6, 10));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setUserAgentString(s.getUserAgentString() + " CapriThor/1");
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);

        web.addJavascriptInterface(new Bridge(), "CapriApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (sameServer(u)) return false;
                String sc = u.getScheme() == null ? "" : u.getScheme();
                if (sc.equals("http") || sc.equals("https") || sc.equals("mailto")) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException ignored) {}
                }
                return true;
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) onOffline();
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                CookieManager.getInstance().flush();
                onCapriLoaded();
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                try {
                    startActivityForResult(Intent.createChooser(i, "Scegli i file"), FILE_REQ);
                } catch (ActivityNotFoundException e) {
                    fileCb = null;
                    return false;
                }
                return true;
            }
        });

        web.setDownloadListener((url, ua, cd, mime, len) -> {
            if (!url.startsWith("http")) {
                Toast.makeText(this, "Questo download si fa dal browser", Toast.LENGTH_SHORT).show();
                return;
            }
            try {
                DownloadManager.Request q = new DownloadManager.Request(Uri.parse(url));
                q.addRequestHeader("Cookie", CookieManager.getInstance().getCookie(url));
                q.addRequestHeader("User-Agent", ua);
                q.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                q.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, URLUtil.guessFileName(url, cd, mime));
                ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(q);
                Toast.makeText(this, "Download avviato", Toast.LENGTH_SHORT).show();
            } catch (Exception e) {
                Toast.makeText(this, "Download non riuscito", Toast.LENGTH_SHORT).show();
            }
        });

        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        if (!side.isEmpty()) setSide("");
        web.loadUrl(base + "#" + startHash());
        web.requestFocus();
    }

    // ------------------------------------------------------------------ blocco rotazione (scelto dal sito: menu ⋯ o pulsante col lucchetto)
    String rotKey() { return "rot_" + getClass().getSimpleName(); }

    void applyRotation(String m, boolean save) { // con un libro in verticale la scelta si salva e vale quando lo chiudi
        int o;
        switch (m == null ? "auto" : m) {
            case "lock": o = ActivityInfo.SCREEN_ORIENTATION_LOCKED; break;
            case "land": o = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE; break;
            case "port": o = ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT; break;
            default: o = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED; m = "auto";
        }
        if (side.isEmpty()) setRequestedOrientation(o);
        if (save) getSharedPreferences("capri", Context.MODE_PRIVATE).edit().putString(rotKey(), m).apply();
    }

    // ------------------------------------------------------------------ libri in verticale
    /** "sx" = libro a sinistra e comandi a destra (Thor girato in senso antiorario), "dx" = il contrario, "" = normale. */
    private String side = "";
    /** Di quanto è girato davvero il contenuto: 90, -90 o 0. Lo usano anche croce e levette. */
    private int turned = 0;

    /**
     * Gira la WebView dentro uno schermo che resta orizzontale, invece di chiedere ad Android l'orientamento verticale: così il verso è
     * sempre quello scelto (Android non dice da che parte gira) e funziona allo stesso modo anche sul secondo schermo.
     */
    void setSide(String s) {
        side = "sx".equals(s) || "dx".equals(s) ? s : "";
        if (side.isEmpty()) applyRotation(getSharedPreferences("capri", Context.MODE_PRIVATE).getString(rotKey(), "auto"), false);
        else setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);
        layoutWeb();
    }

    void layoutWeb() {
        if (web == null) return;
        int w = root.getWidth(), h = root.getHeight();
        // schermo già verticale per conto suo: niente da girare
        turned = side.isEmpty() || w <= h ? 0 : side.equals("sx") ? 90 : -90;
        FrameLayout.LayoutParams lp = turned == 0 ? new FrameLayout.LayoutParams(-1, -1) : new FrameLayout.LayoutParams(h, w, Gravity.CENTER);
        web.setLayoutParams(lp);
        web.setRotation(turned);
    }

    /** Direzione della croce vista da chi legge col Thor girato (12 su, 13 giù, 14 sinistra, 15 destra). */
    static int turnPad(int i, int turned) {
        if (turned == 0 || i < 12 || i > 15) return i;
        int[] sx = {14, 15, 13, 12}, dx = {15, 14, 12, 13};
        return (turned > 0 ? sx : dx)[i - 12];
    }

    /** Ponte per il sito: solo le pagine di Capri sul tablet arrivano qui (vedi sameServer). */
    class Bridge {
        @JavascriptInterface public void setRotation(String m) { runOnUiThread(() -> applyRotation(m, true)); }
        @JavascriptInterface public void setVertical(String s) { runOnUiThread(() -> setSide(s)); }
        @JavascriptInterface public String getRotation() { return getSharedPreferences("capri", Context.MODE_PRIVATE).getString(rotKey(), "auto"); }
    }

    /** Pulsante ben visibile sul nero: pieno (rosa, testo nero) o con bordo neon. */
    Button neonButton(String text, boolean filled) {
        Button b = new Button(this);
        b.setText(text);
        b.setAllCaps(false);
        b.setTextSize(16);
        b.setPadding(48, 24, 48, 24);
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(28);
        float d = getResources().getDisplayMetrics().density;
        if (filled) { g.setColor(Color.rgb(255, 46, 147)); b.setTextColor(Color.rgb(7, 5, 10)); }
        else { g.setColor(Color.rgb(24, 22, 32)); g.setStroke(Math.round(2 * d), Color.rgb(61, 255, 154)); b.setTextColor(Color.rgb(61, 255, 154)); }
        b.setBackground(g);
        b.setStateListAnimator(null);
        return b;
    }

    boolean sameServer(Uri u) {
        Uri b = Uri.parse(base);
        return u != null && "http".equals(u.getScheme()) && b.getHost() != null && b.getHost().equals(u.getHost()) && b.getPort() == u.getPort();
    }

    /** Pagina caricata (lo usa lo schermo di sopra per aprire quello di sotto). */
    void onCapriLoaded() {}

    /** Il tablet non risponde. */
    abstract void onOffline();

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req != FILE_REQ) { super.onActivityResult(req, res, data); return; }
        if (fileCb == null) return;
        Uri[] out = null;
        if (res == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                int n = data.getClipData().getItemCount();
                out = new Uri[n];
                for (int i = 0; i < n; i++) out[i] = data.getClipData().getItemAt(i).getUri();
            } else if (data.getData() != null) {
                out = new Uri[]{data.getData()};
            }
        }
        fileCb.onReceiveValue(out);
        fileCb = null;
    }

    @Override
    protected void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }

    @Override
    protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }

    // ------------------------------------------------------------------ tasti e levette
    private long lastRepeat = 0;

    static int padIndex(int code) {
        switch (code) {
            case KeyEvent.KEYCODE_BUTTON_A: return 0;
            case KeyEvent.KEYCODE_BUTTON_B: return 1;
            case KeyEvent.KEYCODE_BUTTON_X: return 2;
            case KeyEvent.KEYCODE_BUTTON_Y: return 3;
            case KeyEvent.KEYCODE_BUTTON_L1: return 4;
            case KeyEvent.KEYCODE_BUTTON_R1: return 5;
            case KeyEvent.KEYCODE_BUTTON_L2: return 6;
            case KeyEvent.KEYCODE_BUTTON_R2: return 7;
            case KeyEvent.KEYCODE_BUTTON_SELECT: return 8;
            case KeyEvent.KEYCODE_BUTTON_START: return 9;
            case KeyEvent.KEYCODE_BUTTON_THUMBL: return 10;
            case KeyEvent.KEYCODE_BUTTON_THUMBR: return 11;
            case KeyEvent.KEYCODE_DPAD_UP: return 12;
            case KeyEvent.KEYCODE_DPAD_DOWN: return 13;
            case KeyEvent.KEYCODE_DPAD_LEFT: return 14;
            case KeyEvent.KEYCODE_DPAD_RIGHT: return 15;
            default: return -1;
        }
    }

    static boolean fromPad(KeyEvent e) {
        int src = e.getSource();
        return (src & InputDevice.SOURCE_GAMEPAD) == InputDevice.SOURCE_GAMEPAD
                || (src & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK
                || (src & InputDevice.SOURCE_DPAD) == InputDevice.SOURCE_DPAD
                || KeyEvent.isGamepadButton(e.getKeyCode());
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        int i = padIndex(e.getKeyCode());
        if (web == null || i < 0 || !fromPad(e)) return super.dispatchKeyEvent(e);
        if (e.getAction() == KeyEvent.ACTION_DOWN) {
            boolean repeatable = i >= 12 || i == 4 || i == 5;
            if (e.getRepeatCount() == 0) { lastRepeat = System.currentTimeMillis(); pad(i); }
            else if (repeatable && System.currentTimeMillis() - lastRepeat > 170) { lastRepeat = System.currentTimeMillis(); pad(i); }
        }
        return true;
    }

    /** Manda il tasto al sito; se il sito non lo usa, fa la cosa più naturale (B = indietro, croce = scorri). */
    void pad(final int key) {
        if (web == null) return;
        final int i = turnPad(key, turned);
        web.evaluateJavascript("(function(){try{return window.capriPad?!!window.capriPad(" + i + "):false}catch(e){return false}})()", v -> {
            if ("true".equals(v) || web == null) return;
            if (i == 1) back();
            else if (i == 12) web.pageUp(false);
            else if (i == 13) web.pageDown(false);
        });
    }

    void back() {
        if (web != null && web.canGoBack()) web.goBack();
    }

    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("(function(){try{return window.capriBack?!!window.capriBack():false}catch(e){return false}})()", v -> {
            if ("true".equals(v)) return;
            if (web != null && web.canGoBack()) web.goBack();
            else backAtStart();
        });
    }

    /** Indietro quando non c'è più niente da chiudere. */
    void backAtStart() { moveTaskToBack(true); }

    // levette: sinistra = croce (con ripetizione), destra su/giù = 100/101 (una volta per spinta)
    private int lx = 0, ly = 0, ry = 0, hx = 0, hy = 0;
    private final Runnable repeat = new Runnable() {
        @Override public void run() {
            if (lx != 0) pad(lx > 0 ? 15 : 14);
            else if (ly != 0) pad(ly > 0 ? 13 : 12);
            else return;
            ui.postDelayed(this, 180);
        }
    };

    static int dir(float v) { return v > 0.6f ? 1 : v < -0.6f ? -1 : 0; }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent ev) {
        if (web == null || (ev.getSource() & InputDevice.SOURCE_JOYSTICK) != InputDevice.SOURCE_JOYSTICK || ev.getAction() != MotionEvent.ACTION_MOVE)
            return super.dispatchGenericMotionEvent(ev);
        int nx = dir(ev.getAxisValue(MotionEvent.AXIS_X)), ny = dir(ev.getAxisValue(MotionEvent.AXIS_Y));
        // levetta destra: su/giù per chi legge, anche col Thor girato
        int nry = turned == 0 ? dir(ev.getAxisValue(MotionEvent.AXIS_RZ)) : dir(ev.getAxisValue(MotionEvent.AXIS_Z) * (turned > 0 ? -1 : 1));
        int nhx = dir(ev.getAxisValue(MotionEvent.AXIS_HAT_X)), nhy = dir(ev.getAxisValue(MotionEvent.AXIS_HAT_Y));
        if (nx != lx || ny != ly) {
            ui.removeCallbacks(repeat);
            boolean fresh = (nx != 0 && nx != lx) || (ny != 0 && ny != ly);
            lx = nx; ly = ny;
            if (fresh) { if (lx != 0) pad(lx > 0 ? 15 : 14); else pad(ly > 0 ? 13 : 12); }
            if (lx != 0 || ly != 0) ui.postDelayed(repeat, 450);
        }
        if (nry != ry) { ry = nry; if (ry != 0) pad(ry < 0 ? 100 : 101); }
        // croce che arriva come «hat» (alcuni controller la mandano così invece che come tasti)
        if (nhx != hx) { hx = nhx; if (hx != 0) pad(hx > 0 ? 15 : 14); }
        if (nhy != hy) { hy = nhy; if (hy != 0) pad(hy > 0 ? 13 : 12); }
        return true;
    }
}
