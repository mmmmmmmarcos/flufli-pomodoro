package app.flufli.pomodoro;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlarmManager;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.AtomicFile;
import android.util.Base64;
import android.view.WindowManager;
import androidx.activity.result.ActivityResult;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/** Lo que la página no puede hacer sola: archivos, reloj, permisos y pantalla. */
@CapacitorPlugin(name = "Flufli", permissions = @Permission(alias = "avisos", strings = { Manifest.permission.POST_NOTIFICATIONS }))
public class FlufliPlugin extends Plugin {
    private static volatile FlufliPlugin me;

    @Override
    public void load() { me = this; }
    @Override
    protected void handleOnDestroy() { if (me == this) me = null; }
    /** Avisa a la página, si sigue viva, de que mire el reloj. */
    static void wake() { FlufliPlugin p = me; if (p != null) p.notifyListeners("accion", new JSObject()); }

    /* ---------- Archivos ---------- */
    private File file(PluginCall call) {
        String n = call.getString("name", "");
        if (!n.matches("[a-z][a-z0-9.-]{1,40}")) throw new IllegalArgumentException("nombre no válido");
        return new File(getContext().getFilesDir(), n);
    }
    private static void put(File f, byte[] data) throws Exception {
        AtomicFile a = new AtomicFile(f);
        FileOutputStream o = a.startWrite();
        try { o.write(data); a.finishWrite(o); } catch (Exception e) { a.failWrite(o); throw e; }
    }
    @PluginMethod
    public void readFile(PluginCall call) {
        JSObject r = new JSObject();
        try { r.put("text", new String(new AtomicFile(file(call)).readFully(), StandardCharsets.UTF_8)); } catch (java.io.FileNotFoundException e) { /* aún no existe */ } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); return; }
        call.resolve(r);
    }
    @PluginMethod
    public void writeFile(PluginCall call) {
        try {
            File f = file(call);
            String t = call.getString("text", "");
            if (f.getName().endsWith(".png")) { put(f, Base64.decode(t.substring(t.indexOf(',') + 1), Base64.DEFAULT)); call.resolve(); return; }
            put(f, t.getBytes(StandardCharsets.UTF_8));
            if (f.getName().equals("timbre-propio.txt")) put(new File(f.getParentFile(), "timbre-propio.bin"), Base64.decode(t.substring(t.indexOf(',') + 1), Base64.DEFAULT));
            call.resolve();
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }
    @PluginMethod
    public void saveCopy(PluginCall call) {
        startActivityForResult(call, new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE, call.getString("name")), "copyChosen");
    }
    @ActivityCallback
    private void copyChosen(PluginCall call, ActivityResult res) {
        if (call == null) return;
        Uri to = res.getResultCode() == Activity.RESULT_OK && res.getData() != null ? res.getData().getData() : null;
        if (to != null) try (OutputStream o = getContext().getContentResolver().openOutputStream(to, "wt")) { o.write(call.getString("text", "").getBytes(StandardCharsets.UTF_8)); } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); return; }
        call.resolve(new JSObject().put("saved", to != null));
    }

    /* ---------- Reloj ---------- */
    @PluginMethod
    public void sync(PluginCall call) {
        try { call.resolve(new JSObject().put("stale", !Reloj.sync(getContext().getApplicationContext(), call.getData()))); } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }
    @PluginMethod
    public void drain(PluginCall call) {
        try { call.resolve(new JSObject().put("events", Reloj.events(getContext(), call.getData().optLong("ack")))); } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    /* ---------- Pantalla ---------- */
    @PluginMethod
    public void keepOn(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false)), dim = on && Boolean.TRUE.equals(call.getBoolean("dim", false));
        getActivity().runOnUiThread(() -> {
            WindowManager.LayoutParams p = getActivity().getWindow().getAttributes();
            p.screenBrightness = dim ? 0.02f : WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
            getActivity().getWindow().setAttributes(p);
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
        call.resolve();
    }
    @PluginMethod
    public void theme(PluginCall call) {
        boolean dark = Boolean.TRUE.equals(call.getBoolean("dark", false));
        getActivity().runOnUiThread(() -> {
            WindowInsetsControllerCompat w = WindowCompat.getInsetsController(getActivity().getWindow(), getActivity().getWindow().getDecorView());
            getActivity().getWindow().getDecorView().setBackgroundColor(android.graphics.Color.parseColor(dark ? "#2b2339" : "#dff1ea"));
            w.setAppearanceLightStatusBars(!dark);
            w.setAppearanceLightNavigationBars(!dark);
        });
        call.resolve();
    }

    /* ---------- Actualizaciones ---------- */
    /** state: "tap" (hay que confirmarla) o "error". */
    static void updated(String state) { FlufliPlugin p = me; if (p != null) p.notifyListeners("actualizacion", new JSObject().put("state", state)); }
    static Activity activity() { FlufliPlugin p = me; return p == null ? null : p.getActivity(); }
    @PluginMethod
    public void update(PluginCall call) {
        // En otro hilo: el reloj no puede esperar a una descarga.
        new Thread(() -> { try { Actualizar.download(getContext(), call.getString("url", ""), call.getString("sha256", "")); call.resolve(); } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); } }).start();
    }
    @PluginMethod
    public void install(PluginCall call) {
        boolean ask = Boolean.TRUE.equals(call.getBoolean("ask", false)), manual = Boolean.TRUE.equals(call.getBoolean("manual", false));
        new Thread(() -> { try { if (manual) Actualizar.byHand(getActivity()); else Actualizar.install(getContext(), ask); call.resolve(); } catch (Exception e) { updated("error"); call.reject(String.valueOf(e.getMessage())); } }).start();
    }

    /* ---------- Permisos ---------- */
    private boolean xiaomi() { return "xiaomi".equalsIgnoreCase(Build.MANUFACTURER); } // también Redmi y POCO
    private boolean exact() { return Build.VERSION.SDK_INT < 31 || getContext().getSystemService(AlarmManager.class).canScheduleExactAlarms(); }
    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(new JSObject().put("notifications", NotificationManagerCompat.from(getContext()).areNotificationsEnabled()).put("exact", exact())
            .put("battery", getContext().getSystemService(PowerManager.class).isIgnoringBatteryOptimizations(getContext().getPackageName())).put("xiaomi", xiaomi())
            .put("install", Actualizar.allowed(getContext())).put("debug", Actualizar.debug(getContext())));
    }
    @PluginMethod
    public void askNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("avisos") != com.getcapacitor.PermissionState.GRANTED && getPermissionState("avisos") != com.getcapacitor.PermissionState.DENIED) requestPermissionForAlias("avisos", call, "asked");
        else { if (!NotificationManagerCompat.from(getContext()).areNotificationsEnabled()) go(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName())); call.resolve(); }
    }
    @PermissionCallback
    private void asked(PluginCall call) { call.resolve(); }

    private boolean go(Intent i) { try { getActivity().startActivity(i); return true; } catch (RuntimeException e) { return false; } }
    @SuppressLint("BatteryLife")
    @PluginMethod
    public void open(PluginCall call) {
        String pkg = getContext().getPackageName(), what = call.getString("what", "");
        Uri uri = Uri.parse("package:" + pkg);
        boolean ok = false;
        if (what.equals("exact") && Build.VERSION.SDK_INT >= 31) ok = go(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, uri));
        if (what.equals("battery")) ok = go(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, uri));
        if (what.equals("install") && Build.VERSION.SDK_INT >= 26) ok = go(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, uri));
        if (what.equals("autostart")) ok = go(new Intent().setComponent(new ComponentName("com.miui.securitycenter", "com.miui.permcenter.autostart.AutoStartManagementActivity")));
        if (what.equals("saver")) ok = go(new Intent().setComponent(new ComponentName("com.miui.powerkeeper", "com.miui.powerkeeper.ui.HiddenAppsConfigActivity"))
            .putExtra("package_name", pkg).putExtra("package_label", getContext().getApplicationInfo().loadLabel(getContext().getPackageManager()).toString()));
        if (!ok) go(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, uri));
        call.resolve();
    }
}
