package it.capri.thor;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Aggiornamento obbligatorio dell'app: a ogni apertura chiede a GitHub il numero dell'ultima build (capri-thor.json nella release
 * «thor-app»). Se è più nuovo di quello installato, mostra una finestra che non si può chiudere, scarica l'APK e apre l'installazione
 * di Android (che chiede un tocco su «Aggiorna»: Android non permette di installare app senza conferma). Senza internet si apre normalmente.
 */
final class Updater {
    static final String BASE = "https://github.com/NicoCoding06/Capri/releases/download/thor-app/";
    private static boolean busy = false;
    private static AlertDialog shown = null;

    static void check(final Activity a) {
        if (busy) return;
        busy = true;
        new Thread(() -> {
            int latest = -1;
            try { latest = readCode(); } catch (Exception e) { /* niente rete o GitHub irraggiungibile: si va avanti */ }
            final int mine = installedCode(a), want = latest;
            new Handler(Looper.getMainLooper()).post(() -> {
                busy = false;
                if (want > mine && !a.isFinishing() && (shown == null || !shown.isShowing())) ask(a, mine, want);
            });
        }).start();
    }

    private static int installedCode(Activity a) {
        try {
            PackageInfo p = a.getPackageManager().getPackageInfo(a.getPackageName(), 0);
            return Build.VERSION.SDK_INT >= 28 ? (int) p.getLongVersionCode() : p.versionCode;
        } catch (Exception e) { return Integer.MAX_VALUE; }
    }

    private static HttpURLConnection open(String u) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(u).openConnection();
        c.setInstanceFollowRedirects(true); // GitHub manda a objects.githubusercontent.com (sempre https)
        c.setConnectTimeout(8000);
        c.setReadTimeout(20000);
        c.setRequestProperty("User-Agent", "CapriThor");
        return c;
    }

    private static int readCode() throws Exception {
        HttpURLConnection c = open(BASE + "capri-thor.json?t=" + System.currentTimeMillis());
        try (InputStream in = c.getInputStream()) {
            byte[] buf = new byte[512]; int n = in.read(buf);
            String s = new String(buf, 0, Math.max(0, n), "UTF-8");
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("\"code\"\\s*:\\s*(\\d+)").matcher(s);
            return m.find() ? Integer.parseInt(m.group(1)) : -1;
        } finally { c.disconnect(); }
    }

    private static void ask(final Activity a, int mine, int want) {
        shown = new AlertDialog.Builder(a)
            .setTitle("Aggiornamento di Capri")
            .setMessage("C'è una nuova versione dell'app (build " + want + ", tu hai la " + mine + ").\nVa installata per continuare.")
            .setCancelable(false)
            .setPositiveButton("Aggiorna ora", (d, w) -> download(a))
            .show();
    }

    private static void download(final Activity a) {
        // Android 8+: serve il permesso «installa app sconosciute» per questa app (una volta sola)
        if (Build.VERSION.SDK_INT >= 26 && !a.getPackageManager().canRequestPackageInstalls()) {
            new AlertDialog.Builder(a)
                .setTitle("Un permesso, una volta sola")
                .setMessage("Per aggiornarsi da sola, Capri deve poter installare app. Nella prossima schermata attiva «Consenti da questa fonte», poi torna qui.")
                .setCancelable(false)
                .setPositiveButton("Apri impostazioni", (d, w) -> a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.getPackageName()))))
                .show();
            return; // al ritorno (onResume) il controllo riparte
        }
        final AlertDialog wait = new AlertDialog.Builder(a).setTitle("Aggiornamento di Capri").setMessage("Scarico la nuova versione…").setCancelable(false).show();
        new Thread(() -> {
            File f = new File(a.getCacheDir(), "aggiornamenti/capri-thor.apk");
            String err = null;
            try {
                f.getParentFile().mkdirs();
                HttpURLConnection c = open(BASE + "capri-thor.apk?t=" + System.currentTimeMillis());
                try (InputStream in = c.getInputStream(); OutputStream out = new FileOutputStream(f)) {
                    byte[] buf = new byte[65536]; int n; while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                } finally { c.disconnect(); }
                if (f.length() < 100_000) err = "file scaricato incompleto";
            } catch (Exception e) { err = e.getMessage(); }
            final String e2 = err;
            new Handler(Looper.getMainLooper()).post(() -> {
                try { wait.dismiss(); } catch (Exception ignored) { }
                if (a.isFinishing()) return;
                if (e2 != null) {
                    new AlertDialog.Builder(a).setTitle("Aggiornamento non riuscito").setMessage("Non riesco a scaricare l'aggiornamento (" + e2 + ").")
                        .setCancelable(false).setPositiveButton("Riprova", (d, w) -> download(a)).show();
                    return;
                }
                Intent i = new Intent(Intent.ACTION_VIEW);
                i.setDataAndType(androidx_free_uri(a, f), "application/vnd.android.package-archive");
                i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                a.startActivity(i);
            });
        }).start();
    }

    /** content:// per l'APK senza librerie AndroidX: lo serve ApkProvider (vedi AndroidManifest). */
    private static Uri androidx_free_uri(Activity a, File f) {
        return Uri.parse("content://" + a.getPackageName() + ".apk/" + f.getName());
    }
}
