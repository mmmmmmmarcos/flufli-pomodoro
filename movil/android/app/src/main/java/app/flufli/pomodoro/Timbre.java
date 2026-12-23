package app.flufli.pomodoro;

import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.Build;
import android.util.Log;
import java.io.File;

/** Toca el timbre hasta 8 veces, o hasta que se pulse algo. En silencio, solo vibra. */
final class Timbre {
    private static final int TIMES = 8;
    private static final Handler main = new Handler(Looper.getMainLooper());
    private static MediaPlayer player;
    private static Vibrator vibrator;

    private Timbre() {}

    static void ring(Context c, String bell, float volume, boolean loud) { main.post(() -> start(c.getApplicationContext(), bell, volume, loud)); }
    static void stop() { main.post(Timbre::end); }

    private static void end() {
        main.removeCallbacksAndMessages(null);
        if (player != null) { player.release(); player = null; }
        if (vibrator != null) { vibrator.cancel(); vibrator = null; }
    }
    private static boolean headphones(AudioManager am) {
        for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) switch (d.getType()) {
            case AudioDeviceInfo.TYPE_WIRED_HEADPHONES: case AudioDeviceInfo.TYPE_WIRED_HEADSET: case AudioDeviceInfo.TYPE_USB_HEADSET: case AudioDeviceInfo.TYPE_BLUETOOTH_A2DP: case AudioDeviceInfo.TYPE_BLE_HEADSET: return true;
            default:
        }
        return false;
    }
    private static void start(Context c, String bell, float volume, boolean loud) {
        end();
        AudioManager am = c.getSystemService(AudioManager.class);
        boolean ears = headphones(am), silent = am.getRingerMode() != AudioManager.RINGER_MODE_NORMAL;
        vibrator = c.getSystemService(Vibrator.class);
        if (vibrator != null && vibrator.hasVibrator()) {
            long[] w = { 0, 350, 200, 350, 900, 350, 200, 350, 900, 350, 200, 350 };
            if (Build.VERSION.SDK_INT >= 26) vibrator.vibrate(VibrationEffect.createWaveform(w, -1)); else vibrator.vibrate(w, -1);
        }
        if (silent && !loud && !ears) { Log.i(Reloj.TAG, "En silencio: solo vibra"); return; }
        try { play(c, bell, volume, ears); }
        catch (Exception e) { Log.w(Reloj.TAG, "Timbre " + bell, e); try { play(c, "campanita", volume, ears); } catch (Exception x) { Log.e(Reloj.TAG, "Sin timbre", x); } }
    }
    private static void play(Context c, String bell, float volume, boolean ears) throws Exception {
        if (player != null) player.release();
        MediaPlayer p = player = new MediaPlayer();
        // Como alarma suena por el altavoz; con auriculares, como música, para que solo se oiga en ellos.
        p.setAudioAttributes(new AudioAttributes.Builder().setUsage(ears ? AudioAttributes.USAGE_MEDIA : AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
        p.setWakeMode(c, PowerManager.PARTIAL_WAKE_LOCK);
        if (bell.equals("propio")) p.setDataSource(new File(c.getFilesDir(), "timbre-propio.bin").getPath());
        else p.setDataSource(c, Uri.parse("android.resource://" + c.getPackageName() + "/" + raw(bell)));
        p.setVolume(volume, volume);
        p.prepare();
        int[] left = { TIMES - 1 };
        p.setOnCompletionListener((q) -> { if (player == q && left[0]-- > 0) main.postDelayed(() -> { if (player == q) q.start(); }, 250); });
        p.start();
        Log.i(Reloj.TAG, "Sonando " + bell);
    }
    private static int raw(String bell) {
        switch (bell) {
            case "marimba": return R.raw.marimba;
            case "cuco": return R.raw.cuco;
            case "digital": return R.raw.digital;
            case "cuenco": return R.raw.cuenco;
            default: return R.raw.campanita;
        }
    }
}
