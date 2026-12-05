package it.capri.guardiano;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** Schermata unica: stato, passi da fare una volta sola (permessi) e registro degli interventi. */
public class MainActivity extends Activity {
    static final int GREEN = 0xFF3DFF9A, PINK = 0xFFFF2E93, GREY = 0xFF9A9AA3;
    private TextView status, steps, log;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final Runnable tick = new Runnable() { @Override public void run() { refresh(); ui.postDelayed(this, 3000); } };

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(Color.BLACK);
        ScrollView sv = new ScrollView(this);
        sv.setBackgroundColor(Color.BLACK);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(20);
        col.setPadding(pad, dp(28), pad, pad);
        sv.addView(col);

        TextView title = text("Capri Guardiano", 26, Color.WHITE);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        col.addView(title);
        col.addView(text("Tiene acceso Capri sul tablet: ogni minuto controlla il server e, se non risponde, lo fa ripartire tramite Termux.", 15, GREY));

        status = text("", 17, GREEN);
        status.setPadding(0, dp(18), 0, dp(10));
        col.addView(status);

        steps = text("", 15, Color.WHITE);
        col.addView(steps);

        col.addView(button("1 · Permesso «Esegui comandi in Termux»", v -> {
            if (!Guard.hasPermission(this)) requestPermissions(new String[]{Guard.PERM}, 1);
            refresh();
        }));
        col.addView(button("2 · Batteria senza restrizioni", v -> {
            PowerManager pm = getSystemService(PowerManager.class);
            try {
                if (!pm.isIgnoringBatteryOptimizations(getPackageName()))
                    startActivity(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + getPackageName())));
                else startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
            } catch (Exception e) { startActivity(new Intent(Settings.ACTION_SETTINGS)); }
        }));
        col.addView(button("3 · Batteria di Termux (Senza restrizioni)", v -> {
            try { startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + Guard.TERMUX))); }
            catch (Exception e) { startActivity(new Intent(Settings.ACTION_SETTINGS)); }
        }));
        if (Build.VERSION.SDK_INT >= 33) col.addView(button("4 · Notifiche (per vedere lo stato)", v -> requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 2)));
        col.addView(button("↻ Riavvia Capri adesso", v -> {
            Intent i = new Intent(this, GuardService.class).setAction("ora");
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
        }));

        TextView lt = text("Registro", 18, Color.WHITE);
        lt.setTypeface(Typeface.DEFAULT_BOLD);
        lt.setPadding(0, dp(22), 0, dp(6));
        col.addView(lt);
        log = text("", 13, GREY);
        log.setTypeface(Typeface.MONOSPACE);
        col.addView(log);
        setContentView(sv);
        GuardService.start(this);
    }

    @Override protected void onResume() { super.onResume(); ui.post(tick); }
    @Override protected void onPause() { ui.removeCallbacks(tick); super.onPause(); }
    @Override public void onRequestPermissionsResult(int rc, String[] p, int[] r) { refresh(); }

    private void refresh() {
        boolean termux = Guard.termuxInstalled(this), perm = Guard.hasPermission(this);
        boolean batt = getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(getPackageName());
        boolean notif = Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        status.setText(GuardService.status);
        status.setTextColor(GuardService.status.startsWith("✓") ? GREEN : GuardService.status.startsWith("In avvio") ? GREY : PINK);
        StringBuilder s = new StringBuilder();
        s.append(termux ? "✓ Termux installato\n" : "✗ Termux non installato\n");
        s.append(perm ? "✓ Può riavviare Capri\n" : "✗ Manca il permesso per Termux (pulsante 1)\n");
        s.append(batt ? "✓ Batteria senza restrizioni\n" : "✗ Android può fermarlo per risparmiare batteria (pulsante 2)\n");
        if (!notif) s.append("• Notifiche spente: il Guardiano lavora lo stesso\n");
        s.append("\nSe il riavvio non parte: in Termux scrivi  capri aggiorna  (abilita i comandi da altre app).");
        steps.setText(s.toString());
        log.setText(Guard.prefs(this).getString("log", "Ancora niente."));
    }

    private TextView text(String t, int sp, int color) {
        TextView v = new TextView(this);
        v.setText(t); v.setTextSize(sp); v.setTextColor(color);
        v.setLineSpacing(0, 1.2f);
        return v;
    }

    private Button button(String t, View.OnClickListener l) {
        Button b = new Button(this);
        b.setText(t); b.setAllCaps(false); b.setTextColor(Color.WHITE); b.setTextSize(15);
        b.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(0xFF141418); bg.setCornerRadius(dp(14)); bg.setStroke(dp(1), 0x553DFF9A);
        b.setBackground(bg);
        b.setPadding(dp(16), dp(12), dp(16), dp(12));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(10);
        b.setLayoutParams(lp);
        b.setOnClickListener(l);
        return b;
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
}
