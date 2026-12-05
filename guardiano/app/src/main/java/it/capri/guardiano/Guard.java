package it.capri.guardiano;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;

/** Logica comune: controlla Capri, lo riavvia tramite Termux, tiene un piccolo registro. */
final class Guard {
    static final String CAPRI = "http://127.0.0.1:8080";
    static final String TERMUX = "com.termux";
    static final String PERM = "com.termux.permission.RUN_COMMAND";
    static final String HOME = "/data/data/com.termux/files/home";
    static final String SH = "/data/data/com.termux/files/usr/bin/sh";
    static final String BOOT = HOME + "/.termux/boot/capri.sh";

    private Guard() {}

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("guardiano", Context.MODE_PRIVATE); }

    /** true se il server risponde entro 8 secondi. */
    static boolean alive() {
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(CAPRI + "/config.js").openConnection();
            h.setConnectTimeout(8000); h.setReadTimeout(8000); h.setUseCaches(false);
            return h.getResponseCode() == 200;
        } catch (Exception e) {
            return false;
        } finally { if (h != null) h.disconnect(); }
    }

    /** Manda al server un evento (o solo «ci sono» se il testo è vuoto). Non blocca mai a lungo. */
    static boolean report(String evento) {
        HttpURLConnection h = null;
        try {
            h = (HttpURLConnection) new URL(CAPRI + "/api/guardiano").openConnection();
            h.setConnectTimeout(5000); h.setReadTimeout(5000);
            h.setRequestMethod("POST"); h.setDoOutput(true);
            h.setRequestProperty("Content-Type", "application/json");
            h.setRequestProperty("X-Capri", "1");
            String body = "{\"evento\":" + json(evento == null ? "" : evento) + "}";
            try (OutputStream o = h.getOutputStream()) { o.write(body.getBytes(StandardCharsets.UTF_8)); }
            return h.getResponseCode() == 200;
        } catch (Exception e) {
            return false;
        } finally { if (h != null) h.disconnect(); }
    }

    static String json(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (char ch : s.toCharArray()) {
            if (ch == '"' || ch == '\\') b.append('\\').append(ch);
            else if (ch < 0x20) b.append(String.format(Locale.ROOT, "\\u%04x", (int) ch));
            else b.append(ch);
        }
        return b.append('"').toString();
    }

    static boolean termuxInstalled(Context c) {
        try { c.getPackageManager().getPackageInfo(TERMUX, 0); return true; } catch (PackageManager.NameNotFoundException e) { return false; }
    }

    static boolean hasPermission(Context c) { return c.checkSelfPermission(PERM) == PackageManager.PERMISSION_GRANTED; }

    /** Chiede a Termux di eseguire lo script d'avvio di Capri (riavvia Tailscale, server, guardia). */
    static String restart(Context c) {
        if (!termuxInstalled(c)) return "Termux non è installato";
        if (!hasPermission(c)) return "manca il permesso «Esegui comandi in Termux»: apri Capri Guardiano e concedilo";
        try {
            Intent i = new Intent();
            i.setClassName(TERMUX, "com.termux.app.RunCommandService");
            i.setAction("com.termux.RUN_COMMAND");
            i.putExtra("com.termux.RUN_COMMAND_PATH", SH);
            i.putExtra("com.termux.RUN_COMMAND_ARGUMENTS", new String[]{BOOT});
            i.putExtra("com.termux.RUN_COMMAND_WORKDIR", HOME);
            i.putExtra("com.termux.RUN_COMMAND_BACKGROUND", true);
            i.putExtra("com.termux.RUN_COMMAND_SESSION_ACTION", "0");
            if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
            return null;
        } catch (Exception e) {
            return "Termux ha rifiutato il comando (" + e.getClass().getSimpleName() + "): in Termux scrivi  capri aggiorna";
        }
    }

    static String now() { return new SimpleDateFormat("dd/MM HH:mm", Locale.ITALY).format(new Date()); }

    /** Registro locale (ultime 40 righe), mostrato nell'app. */
    static synchronized void log(Context c, String t) {
        SharedPreferences p = prefs(c);
        String old = p.getString("log", "");
        String all = now() + "  " + t + (old.isEmpty() ? "" : "\n" + old);
        String[] lines = all.split("\n");
        StringBuilder b = new StringBuilder();
        for (int k = 0; k < Math.min(40, lines.length); k++) { if (k > 0) b.append('\n'); b.append(lines[k]); }
        p.edit().putString("log", b.toString()).apply();
    }

    /** Eventi da raccontare al server appena torna a rispondere. */
    static synchronized void queue(Context c, String t) {
        SharedPreferences p = prefs(c);
        String q = p.getString("queue", "");
        p.edit().putString("queue", (q.isEmpty() ? "" : q + "\n") + t).apply();
    }

    static synchronized List<String> takeQueue(Context c) {
        SharedPreferences p = prefs(c);
        String q = p.getString("queue", "");
        p.edit().remove("queue").apply();
        List<String> out = new ArrayList<>();
        for (String s : q.split("\n")) if (!s.trim().isEmpty()) out.add(s);
        return out;
    }
}
