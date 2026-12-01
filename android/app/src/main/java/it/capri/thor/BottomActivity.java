package it.capri.thor;

import android.os.Bundle;

/** Schermo di sotto del Thor: Capri in modalità #sotto (pagina avanti/indietro, indice, libreria, Pomodoro). */
public class BottomActivity extends CapriWeb {
    static volatile boolean alive = false;

    @Override
    String startHash() { return "sotto"; }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        alive = true;
        String base = getIntent().getStringExtra("base");
        if (base == null || !Net.isPrivate(Net.hostOf(base))) { finish(); return; }
        openCapri(base);
    }

    @Override
    void onOffline() {
        message("◢ CAPRI\n\nCapri non risponde.\nTocca qui per riprovare.").setOnClickListener(v -> openCapri(base));
    }

    /** Sotto, «indietro» all'inizio non chiude niente: lo schermo di sotto resta lì. */
    @Override
    void backAtStart() {}

    @Override
    protected void onDestroy() {
        alive = false;
        super.onDestroy();
    }
}
