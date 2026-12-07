package it.capri.thor;

import android.app.ActivityOptions;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.hardware.display.DisplayManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.Display;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/**
 * Schermo di sopra: trova Capri sulla rete di casa, apre la sezione Libri e, se c'è un secondo schermo (AYN Thor),
 * ci apre lo «schermo di sotto» (#sotto) appena hai fatto l'accesso.
 */
public class MainActivity extends CapriWeb {
    private SharedPreferences prefs;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private boolean bottomStarted = false;
    private int readyTries = 0;

    @Override
    String startHash() { return "libri"; }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("capri", Context.MODE_PRIVATE);
        connect(null);
    }

    /** Prova l'indirizzo salvato, poi cerca il tablet sulla rete; altrimenti chiede l'indirizzo. */
    void connect(final String typed) {
        message(typed == null ? "◢ CAPRI\n\nCerco il tablet sulla rete di casa…" : "◢ CAPRI\n\nMi collego a " + typed + "…");
        new Thread(() -> {
            String found = null;
            if (typed != null) {
                String n = Net.normalize(typed);
                if (n != null && Net.isCapri(n)) found = n;
            } else {
                String saved = prefs.getString("base", null);
                if (saved != null && Net.isCapri(saved)) found = saved;
                if (found == null) found = Net.discover();
            }
            final String ok = found;
            ui.post(() -> {
                if (isFinishing()) return;
                if (ok != null) {
                    prefs.edit().putString("base", ok).apply();
                    openCapri(ok);
                } else {
                    setup(typed != null ? "Non trovo Capri a questo indirizzo." : "Non trovo Capri sulla rete di casa.");
                }
            });
        }).start();
    }

    /** Schermata per scrivere l'indirizzo a mano (solo indirizzi di casa: 192.168…, 10…, 172.16-31…). */
    void setup(String why) {
        root.removeAllViews();
        web = null;
        ScrollView sv = new ScrollView(this);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(56, 48, 56, 48);
        box.setGravity(Gravity.CENTER_HORIZONTAL);
        sv.addView(box);

        TextView t = new TextView(this);
        t.setText("◢ CAPRI");
        t.setTextColor(Color.rgb(255, 46, 147));
        t.setTextSize(26);
        t.setGravity(Gravity.CENTER);
        box.addView(t);

        TextView m = new TextView(this);
        m.setText(why + "\n\nIl Thor deve essere sulla stessa rete Wi-Fi del tablet e Capri deve essere acceso.\n"
                + "Puoi anche scrivere l'indirizzo di casa che vedi nel menu ⋯ di Capri (es. 192.168.1.50:8081).");
        m.setTextColor(Color.rgb(220, 220, 228));
        m.setTextSize(15);
        m.setGravity(Gravity.CENTER);
        m.setPadding(0, 24, 0, 24);
        box.addView(m);

        final EditText in = new EditText(this);
        in.setHint("192.168.1.50:8081");
        in.setText(prefs.getString("base", "").replaceFirst("^http://", "").replaceFirst("/$", ""));
        in.setTextColor(Color.WHITE);
        in.setHintTextColor(Color.rgb(110, 110, 120));
        in.setSingleLine(true);
        GradientDrawable fb = new GradientDrawable();
        fb.setColor(Color.rgb(20, 18, 26));
        fb.setCornerRadius(24);
        fb.setStroke(Math.round(2 * getResources().getDisplayMetrics().density), Color.rgb(255, 46, 147));
        in.setBackground(fb);
        in.setPadding(36, 28, 36, 28);
        in.setTextSize(18);
        in.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        in.setImeOptions(EditorInfo.IME_ACTION_GO);
        in.setOnEditorActionListener((v, id, ev) -> { connect(in.getText().toString()); return true; });
        box.addView(in, new LinearLayout.LayoutParams(-1, -2));

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER);
        row.setPadding(0, 24, 0, 0);
        Button go = neonButton("Collega", true);
        go.setOnClickListener(v -> connect(in.getText().toString()));
        Button again = neonButton("Cerca di nuovo", false);
        again.setOnClickListener(v -> connect(null));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.setMargins(16, 0, 16, 0);
        row.addView(go, lp);
        row.addView(again, lp);
        box.addView(row);

        root.addView(sv);
        go.requestFocus();
    }

    @Override
    void onOffline() {
        setup("Capri non risponde. Sei a casa?");
    }

    // ------------------------------------------------------------------ secondo schermo
    @Override
    void onCapriLoaded() {
        if (bottomStarted || web == null) return;
        readyTries = 0;
        waitLoginThenBottom();
    }

    /** Lo schermo di sotto ha bisogno dell'accesso già fatto (stessi cookie): aspetto che il sito sia pronto. */
    void waitLoginThenBottom() {
        if (bottomStarted || web == null) return;
        web.evaluateJavascript("(function(){try{return window.capriReady?!!window.capriReady():false}catch(e){return false}})()", v -> {
            if ("true".equals(v)) startBottom();
            else if (readyTries++ < 600) ui.postDelayed(this::waitLoginThenBottom, 1500);
        });
    }

    @SuppressWarnings("deprecation")
    void startBottom() {
        if (bottomStarted) return;
        DisplayManager dm = (DisplayManager) getSystemService(DISPLAY_SERVICE);
        Display cur = Build.VERSION.SDK_INT >= 30 ? getDisplay() : getWindowManager().getDefaultDisplay();
        int curId = cur != null ? cur.getDisplayId() : Display.DEFAULT_DISPLAY;
        for (Display d : dm.getDisplays()) {
            if (d.getDisplayId() == curId || (d.getFlags() & Display.FLAG_PRIVATE) != 0) continue;
            try {
                ActivityOptions o = ActivityOptions.makeBasic();
                o.setLaunchDisplayId(d.getDisplayId());
                Intent i = new Intent(this, BottomActivity.class)
                        .putExtra("base", base)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_MULTIPLE_TASK);
                startActivity(i, o.toBundle());
                bottomStarted = true;
                return;
            } catch (Exception ignored) {}
        }
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        // tocchi di nuovo l'icona: se lo schermo di sotto era stato chiuso, lo riapro
        if (web != null && !BottomActivity.alive) { bottomStarted = false; startBottom(); }
    }

    @Override
    protected void onResume() {
        super.onResume();
        Updater.check(this); // aggiornamento obbligatorio dell'app, se su GitHub c'è una build nuova
        if (web != null && bottomStarted && !BottomActivity.alive) { bottomStarted = false; ui.postDelayed(this::startBottom, 600); }
    }
}
