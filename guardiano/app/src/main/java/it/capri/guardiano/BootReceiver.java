package it.capri.guardiano;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Riaccende il Guardiano dopo un riavvio del tablet o un aggiornamento dell'app. */
public class BootReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent intent) {
        try { GuardService.start(c); } catch (Exception e) { Guard.log(c, "Non riesco a ripartire dopo l'avvio: " + e.getClass().getSimpleName()); }
    }
}
