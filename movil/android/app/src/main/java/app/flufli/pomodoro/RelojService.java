package app.flufli.pomodoro;

import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;
import android.util.Log;
import androidx.core.app.ServiceCompat;
import org.json.JSONObject;

/** Mantiene viva la app mientras hay una sesión, con su notificación fija. */
public class RelojService extends Service {
    static volatile boolean alive = false;

    @Override
    public int onStartCommand(Intent i, int flags, int id) {
        JSONObject s = Reloj.state(this);
        Reloj.channels(this);
        try {
            ServiceCompat.startForeground(this, Reloj.ID_CUENTA, Reloj.build(this, s, Reloj.CUENTA), Build.VERSION.SDK_INT >= 34 ? ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE : 0);
            alive = true;
        } catch (RuntimeException e) { Log.w(Reloj.TAG, "Servicio", e); stopSelf(); return START_NOT_STICKY; }
        if (s == null) { stopSelf(); return START_NOT_STICKY; }
        return START_STICKY;
    }
    @Override
    public void onDestroy() { alive = false; super.onDestroy(); }
    @Override
    public IBinder onBind(Intent i) { return null; }
}
