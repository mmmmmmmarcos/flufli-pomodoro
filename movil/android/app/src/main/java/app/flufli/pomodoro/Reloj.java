package app.flufli.pomodoro;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * La cuenta atrás que funciona con la pantalla apagada: una alarma exacta, una notificación y el timbre.
 * Repite las fases de Session (src/core.js) para no depender de la página, que Android congela o cierra.
 * Lo que se pulsa en la notificación se apunta con su hora en un diario; la página lo repasa al volver (movil.js, catchUp).
 * Las monedas y las horas las cuenta solo la página.
 */
final class Reloj {
    static final String TAG = "Flufli", CUENTA = "cuenta", TIMBRE = "timbre";
    static final int ID_CUENTA = 1, ID_TIMBRE = 2;
    static final long MIN = 60000;

    private Reloj() {}

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("reloj", Context.MODE_PRIVATE); }

    /** Estado actual, o null si no hay sesión. */
    static synchronized JSONObject state(Context c) {
        try { String t = prefs(c).getString("estado", null); return t == null ? null : new JSONObject(t); } catch (JSONException e) { return null; }
    }
    private static void save(Context c, JSONObject s) { prefs(c).edit().putString("estado", s == null ? null : s.toString()).commit(); }

    static synchronized JSONArray events(Context c, long after) throws JSONException {
        JSONArray all = new JSONArray(prefs(c).getString("diario", "[]")), out = new JSONArray();
        for (int i = 0; i < all.length(); i++) if (all.getJSONObject(i).getLong("id") > after) out.put(all.getJSONObject(i));
        return out;
    }

    static boolean waiting(JSONObject s) { String f = s.optString("phase"); return f.equals("studyDone") || f.equals("restDone") || f.equals("finished"); }
    static boolean running(JSONObject s) { return !waiting(s) && !s.optBoolean("paused"); }
    /** Igual que Session.canExtend (src/core.js): hasta 6 veces por bloque. */
    private static boolean canExtend(JSONObject s) { String f = s.optString("phase"); return (f.equals("study") || f.equals("studyDone")) && s.optInt("extra") < 6; }
    /** Últimos 5 minutos de un bloque de 15 o más. */
    private static boolean ending(JSONObject s) { return s.optString("phase").equals("study") && running(s) && s.optInt("study") >= 15 && s.optLong("endsAt") - System.currentTimeMillis() <= 5 * MIN + 1500; }
    /** Quedan 5 minutos: cambia el texto de la notificación, sin sonido. */
    static synchronized void warn(Context c) { JSONObject s = state(c); if (s != null && ending(s)) show(c, s); }
    private static String moment(JSONObject s) { return s == null ? "" : s.optString("phase") + s.optInt("done"); }

    /** La página dice cómo está la sesión. Devuelve false si hay algo pulsado que la página aún no sabe. */
    static synchronized boolean sync(Context c, JSONObject in) throws JSONException {
        long ack = in.optLong("ack"), seq = Math.max(prefs(c).getLong("ultimo", 0), ack);
        JSONArray left = events(c, ack);
        if (!in.optBoolean("on")) {
            prefs(c).edit().putString("diario", "[]").putLong("ultimo", seq).commit();
            clear(c);
            return true;
        }
        if (left.length() > 0) return false;
        prefs(c).edit().putString("diario", "[]").putLong("ultimo", seq).commit();
        String before = moment(state(c));
        if (running(in)) in.put("endsAt", in.getLong("at") + in.getLong("left"));
        save(c, in);
        if (!waiting(in)) Timbre.stop();
        else if (!moment(in).equals(before)) ring(c, in);
        schedule(c, in);
        show(c, in);
        return true;
    }

    /** Botón de la notificación. */
    static synchronized void press(Context c, String what) {
        JSONObject s = state(c);
        if (s == null || s.optString("phase").equals("finished")) return;
        long now = System.currentTimeMillis();
        try {
            if (what.equals("pause")) {
                if (!running(s)) return;
                s.put("left", Math.max(1000, s.getLong("endsAt") - now)).put("paused", true);
            } else if (what.equals("more")) {
                if (!canExtend(s)) return;
                if (waiting(s)) s.put("phase", "study").put("done", s.getInt("done") - 1).put("endsAt", now + 5 * MIN);
                else if (s.optBoolean("paused")) s.put("left", s.getLong("left") + 5 * MIN);
                else s.put("endsAt", s.getLong("endsAt") + 5 * MIN);
                s.put("extra", s.optInt("extra") + 1);
            } else if (s.optBoolean("paused")) s.put("paused", false).put("endsAt", now + s.getLong("left"));
            else if (waiting(s)) {
                boolean rest = s.getString("phase").equals("studyDone");
                s.put("phase", rest ? "rest" : "study").put("extra", 0).put("endsAt", now + s.getLong(rest ? "rest" : "study") * MIN);
            } else return;
            long id = prefs(c).getLong("ultimo", 0) + 1;
            JSONArray diary = events(c, 0).put(new JSONObject().put("id", id).put("at", now).put("what", what));
            prefs(c).edit().putString("diario", diary.toString()).putLong("ultimo", id).commit();
        } catch (JSONException e) { Log.e(TAG, "Botón", e); return; }
        Log.i(TAG, "Pulsado: " + what + ", ahora " + s.optString("phase"));
        save(c, s);
        Timbre.stop();
        schedule(c, s);
        show(c, s);
        FlufliPlugin.wake();
    }

    /** Suena la alarma: acaba la fase. */
    static synchronized void alarm(Context c) {
        JSONObject s = state(c);
        if (s == null || !running(s)) return;
        try {
            if (s.getLong("endsAt") - System.currentTimeMillis() > 1000) { schedule(c, s); return; } // alarma de antes
            if (s.getString("phase").equals("rest")) s.put("phase", "restDone");
            else {
                int done = s.getInt("done") + 1;
                s.put("done", done).put("phase", done >= s.getInt("blocks") ? "finished" : "studyDone");
            }
        } catch (JSONException e) { Log.e(TAG, "Alarma", e); return; }
        save(c, s);
        ring(c, s);
        show(c, s);
        FlufliPlugin.wake();
    }

    private static void ring(Context c, JSONObject s) {
        String bell = s.optString(s.optString("phase").equals("restDone") ? "bellRest" : "bellStudy", "campanita");
        Log.i(TAG, "Timbre: " + s.optString("phase") + " " + bell);
        Timbre.ring(c, bell, (float) s.optDouble("volume", 0.6), s.optBoolean("loud"));
    }

    private static void schedule(Context c, JSONObject s) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent p = broadcast(c, RelojReceiver.ALARMA);
        PendingIntent w = broadcast(c, RelojReceiver.AVISO);
        am.cancel(p);
        am.cancel(w);
        if (s == null || !running(s)) return;
        long at = s.optLong("endsAt");
        // La de despertador es la única que ni el ahorro de batería ni Doze retrasan.
        if (Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()) am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, open(c)), p);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p);
        long five = at - 5 * MIN;
        // El aviso no tiene prisa: Android puede juntarlo con otras cosas para no gastar.
        if (s.optString("phase").equals("study") && s.optInt("study") >= 15 && five > System.currentTimeMillis()) am.setWindow(AlarmManager.RTC_WAKEUP, five, 20000, w);
    }

    private static void clear(Context c) {
        save(c, null);
        Timbre.stop();
        schedule(c, null);
        c.stopService(new Intent(c, RelojService.class));
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        nm.cancel(ID_CUENTA);
        nm.cancel(ID_TIMBRE);
    }

    /* ---------- Notificaciones ---------- */
    private static PendingIntent broadcast(Context c, String what) {
        return PendingIntent.getBroadcast(c, 0, new Intent(c, RelojReceiver.class).setAction(what), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    private static PendingIntent open(Context c) {
        return PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    static void channels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        NotificationChannel a = new NotificationChannel(CUENTA, "Cuenta atrás", NotificationManager.IMPORTANCE_LOW);
        a.setShowBadge(false);
        nm.createNotificationChannel(a);
        NotificationChannel b = new NotificationChannel(TIMBRE, "Fin de cada bloque", NotificationManager.IMPORTANCE_HIGH);
        b.setSound(null, null); // el timbre lo toca Timbre.java, con el sonido elegido en la app
        b.enableVibration(false);
        nm.createNotificationChannel(b);
    }
    static Notification build(Context c, JSONObject s, String channel) {
        String phase = s == null ? "" : s.optString("phase"), name = s == null ? "Flufli" : s.optString("name", "Flufli");
        NotificationCompat.Builder n = new NotificationCompat.Builder(c, channel).setSmallIcon(R.drawable.ic_flufli).setColor(Color.parseColor("#a892e6"))
            .setContentIntent(open(c)).setOngoing(true).setOnlyAlertOnce(!channel.equals(TIMBRE)).setVisibility(NotificationCompat.VISIBILITY_PUBLIC).setShowWhen(false)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
            .setCategory(channel.equals(TIMBRE) ? NotificationCompat.CATEGORY_ALARM : NotificationCompat.CATEGORY_STOPWATCH)
            .setPriority(channel.equals(TIMBRE) ? NotificationCompat.PRIORITY_HIGH : NotificationCompat.PRIORITY_LOW);
        if (s == null) return n.setContentTitle("Flufli").build();
        // Flufli, como va vestido: contento al acabar, dormido al descansar o en pausa.
        String mood = waiting(s) ? "happy" : phase.equals("rest") || s.optBoolean("paused") ? "sleep" : "ok";
        android.graphics.Bitmap face = android.graphics.BitmapFactory.decodeFile(new java.io.File(c.getFilesDir(), "cara-" + mood + ".png").getPath());
        if (face != null) n.setLargeIcon(face);
        int done = s.optInt("done"), blocks = s.optInt("blocks");
        switch (phase) {
            case "studyDone": n.setContentTitle("¡A descansar!").setContentText("Bloque " + done + " de " + blocks + " terminado").addAction(0, "Empezar el descanso", broadcast(c, RelojReceiver.SEGUIR)).addAction(0, "5 minutos más", broadcast(c, RelojReceiver.MAS)); break;
            case "restDone": n.setContentTitle("¿Seguimos?").setContentText("Toca el bloque " + (done + 1) + " de " + blocks).addAction(0, "Empezar el bloque", broadcast(c, RelojReceiver.SEGUIR)); break;
            case "finished": n.setContentTitle("¡Programa completado!").setContentText("Abre Flufli para ver lo que has ganado"); break;
            default:
                boolean rest = phase.equals("rest");
                String where = rest ? "Descanso" : "Estudio, bloque " + (done + 1) + " de " + blocks;
                if (s.optBoolean("paused")) {
                    long sec = (s.optLong("left") + 999) / 1000;
                    n.setContentTitle("En pausa, quedan " + String.format(Locale.ROOT, "%d:%02d", sec / 60, sec % 60)).setContentText(where).addAction(0, "Reanudar", broadcast(c, RelojReceiver.SEGUIR));
                } else {
                    n.setContentTitle(ending(s) ? "Quedan 5 minutos" : where).setContentText(rest ? "Con " + name : name + " estudia contigo").setShowWhen(true).setWhen(s.optLong("endsAt")).setUsesChronometer(true).setChronometerCountDown(true)
                    .addAction(0, "Pausar", broadcast(c, RelojReceiver.PAUSAR));
                    if (canExtend(s)) n.addAction(0, "+5 min", broadcast(c, RelojReceiver.MAS));
                }
        }
        return n.build();
    }
    private static void show(Context c, JSONObject s) {
        channels(c);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (RelojService.alive) nm.notify(ID_CUENTA, build(c, s, CUENTA));
        else {
            try { androidx.core.content.ContextCompat.startForegroundService(c, new Intent(c, RelojService.class)); }
            catch (RuntimeException e) { Log.w(TAG, "Sin servicio", e); nm.notify(ID_CUENTA, build(c, s, CUENTA)); } // la alarma sigue puesta
        }
        if (waiting(s)) nm.notify(ID_TIMBRE, build(c, s, TIMBRE)); else nm.cancel(ID_TIMBRE);
    }
}
