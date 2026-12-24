package app.flufli.pomodoro;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.PowerManager;

/** Recibe la alarma y los botones de la notificación. */
public class RelojReceiver extends BroadcastReceiver {
    static final String ALARMA = "app.flufli.ALARMA", SEGUIR = "app.flufli.SEGUIR", PAUSAR = "app.flufli.PAUSAR", MAS = "app.flufli.MAS", AVISO = "app.flufli.AVISO";

    @Override
    public void onReceive(Context c, Intent i) {
        // Que no se vuelva a dormir antes de que suene y la página se ponga al día.
        c.getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "flufli:reloj").acquire(15000);
        String what = String.valueOf(i.getAction());
        if (what.equals(ALARMA)) Reloj.alarm(c.getApplicationContext());
        else if (what.equals(AVISO)) Reloj.warn(c.getApplicationContext());
        else if (what.equals(MAS)) Reloj.press(c.getApplicationContext(), "more");
        else if (what.equals(SEGUIR)) Reloj.press(c.getApplicationContext(), "click");
        else if (what.equals(PAUSAR)) Reloj.press(c.getApplicationContext(), "pause");
    }
}
