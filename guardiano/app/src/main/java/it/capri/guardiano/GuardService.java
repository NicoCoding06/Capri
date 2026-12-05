package it.capri.guardiano;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.IBinder;
import android.os.PowerManager;

import java.util.List;

/**
 * Servizio sempre acceso (notifica fissa): ogni minuto chiede a Capri «ci sei?».
 * Se non risponde due volte di fila lo fa ripartire tramite Termux; aspetta almeno 3 minuti tra un riavvio e l'altro
 * (poi 6, 12... fino a 30) per non insistere se il problema è altrove.
 */
public class GuardService extends Service {
    static final String CH = "guardiano";
    static final int ID = 1;
    static final long EVERY = 60_000L;
    static volatile String status = "In avvio…";

    private HandlerThread thread;
    private Handler handler;
    private PowerManager.WakeLock lock;
    private int fails = 0;
    private long lastRestart = 0, wait = 3 * 60_000L, downSince = 0;

    static void start(Context c) {
        Intent i = new Intent(c, GuardService.class);
        if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i);
    }

    @Override public void onCreate() {
        super.onCreate();
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CH) == null) {
            NotificationChannel ch = new NotificationChannel(CH, "Capri Guardiano", NotificationManager.IMPORTANCE_LOW);
            ch.setDescription("Notifica fissa: serve ad Android per non chiudere il Guardiano");
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        if (Build.VERSION.SDK_INT >= 34) startForeground(ID, note("In avvio…"), ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(ID, note("In avvio…"));
        PowerManager pm = getSystemService(PowerManager.class);
        lock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "capri:guardiano");
        lock.setReferenceCounted(false);
        lock.acquire();
        thread = new HandlerThread("guardiano");
        thread.start();
        handler = new Handler(thread.getLooper());
        handler.postDelayed(this::check, 5_000L);
        Guard.log(this, "Guardiano acceso");
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && "ora".equals(intent.getAction()) && handler != null) {
            handler.post(() -> { doRestart("riavvio chiesto a mano"); });
        }
        return START_STICKY; // se Android lo chiude, lo rimette in piedi appena può
    }

    private void check() {
        try {
            boolean ok = Guard.alive();
            long t = System.currentTimeMillis();
            if (ok) {
                if (fails > 0 || downSince > 0) {
                    long min = downSince > 0 ? Math.max(1, (t - downSince) / 60_000L) : 0;
                    String msg = "Capri è tornato a rispondere" + (min > 0 ? " (fermo per circa " + min + " min)" : "");
                    Guard.log(this, msg);
                    Guard.queue(this, msg);
                }
                fails = 0; downSince = 0; wait = 3 * 60_000L;
                List<String> q = Guard.takeQueue(this);
                boolean sent = true;
                for (String e : q) if (!Guard.report(e)) { sent = false; Guard.queue(this, e); }
                if (q.isEmpty()) Guard.report("");
                setStatus("✓ Capri risponde · controllo " + Guard.now().substring(6) + (sent ? "" : " · (eventi in attesa)"));
            } else {
                fails++;
                if (downSince == 0) downSince = t;
                setStatus("✗ Capri non risponde (" + fails + ")");
                if (fails >= 2 && t - lastRestart >= wait) {
                    doRestart("Capri non rispondeva: riavvio tramite Termux");
                    wait = Math.min(wait * 2, 30 * 60_000L);
                }
            }
        } catch (Throwable e) {
            Guard.log(this, "Errore: " + e.getClass().getSimpleName());
        } finally {
            if (handler != null) handler.postDelayed(this::check, EVERY);
        }
    }

    private void doRestart(String why) {
        lastRestart = System.currentTimeMillis();
        String err = Guard.restart(this);
        String msg = err == null ? why : "Non riesco a riavviare: " + err;
        Guard.log(this, msg);
        Guard.queue(this, msg);
        setStatus(err == null ? "↻ Riavvio Capri…" : "⚠ " + err);
    }

    private void setStatus(String s) {
        status = s;
        getSystemService(NotificationManager.class).notify(ID, note(s));
    }

    private Notification note(String text) {
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, CH) : new Notification.Builder(this);
        b.setContentTitle("Capri Guardiano").setContentText(text).setSmallIcon(android.R.drawable.ic_lock_idle_lock)
            .setOngoing(true).setOnlyAlertOnce(true).setContentIntent(open).setShowWhen(false);
        return b.build();
    }

    @Override public void onDestroy() {
        Guard.log(this, "Guardiano fermato dal sistema");
        if (handler != null) handler.removeCallbacksAndMessages(null);
        if (thread != null) thread.quitSafely();
        if (lock != null && lock.isHeld()) lock.release();
        handler = null;
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
