package app.flufli.pomodoro;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.os.Build;
import android.util.Log;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/** Descarga la versión nueva y la instala encima. Android solo la acepta si lleva la misma firma. */
public class Actualizar extends BroadcastReceiver {
    static boolean debug(Context c) { return (c.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0; }
    static boolean allowed(Context c) { return Build.VERSION.SDK_INT < 26 || c.getPackageManager().canRequestPackageInstalls(); }
    private static File apk(Context c) { return new File(c.getCacheDir(), "flufli-nueva.apk"); }

    static synchronized void download(Context c, String url, String sha256) throws Exception {
        if (!debug(c) && !url.startsWith("https://github.com/mmmmmmmarcos/flufli-pomodoro/releases/download/")) throw new IOException("dirección no válida");
        File f = apk(c);
        if (!(f.exists() && hash(f).equals(sha256))) {
            HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
            h.setConnectTimeout(20000);
            h.setReadTimeout(30000);
            try (InputStream in = h.getInputStream(); OutputStream out = new FileOutputStream(f)) { copy(in, out); } finally { h.disconnect(); }
            if (!hash(f).equals(sha256)) { f.delete(); throw new IOException("la descarga no ha llegado bien"); }
        }
        PackageInfo now = c.getPackageManager().getPackageInfo(c.getPackageName(), 0), next = c.getPackageManager().getPackageArchiveInfo(f.getPath(), 0);
        if (next == null || !next.packageName.equals(now.packageName) || PackageInfoCompat.getLongVersionCode(next) <= PackageInfoCompat.getLongVersionCode(now)) { f.delete(); throw new IOException("no es una versión más nueva"); }
    }
    private static void copy(InputStream in, OutputStream out) throws IOException { byte[] b = new byte[65536]; for (int n; (n = in.read(b)) > 0; ) out.write(b, 0, n); }
    private static String hash(File f) throws Exception {
        MessageDigest d = MessageDigest.getInstance("SHA-256");
        try (InputStream in = new FileInputStream(f)) { byte[] b = new byte[65536]; for (int n; (n = in.read(b)) > 0; ) d.update(b, 0, n); }
        StringBuilder s = new StringBuilder();
        for (byte x : d.digest()) s.append(String.format("%02x", x));
        return s.toString();
    }

    /** ask: se ha pulsado el botón, así que se puede enseñar la confirmación si Android la pide. */
    static void install(Context c, boolean ask) throws IOException {
        PackageInstaller pi = c.getPackageManager().getPackageInstaller();
        for (PackageInstaller.SessionInfo old : pi.getMySessions()) try { pi.abandonSession(old.getSessionId()); } catch (RuntimeException e) { /* ya no existe */ }
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(c.getPackageName());
        if (Build.VERSION.SDK_INT >= 31) p.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
        File f = apk(c);
        int id = pi.createSession(p);
        try (PackageInstaller.Session s = pi.openSession(id)) {
            try (InputStream in = new FileInputStream(f); OutputStream out = s.openWrite("flufli", 0, f.length())) { copy(in, out); s.fsync(out); }
            Intent i = new Intent(c, Actualizar.class).putExtra("ask", ask);
            s.commit(PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)).getIntentSender());
        }
    }
    /** Plan B, por si el sistema no admite la instalación directa: el instalador de siempre. */
    static void byHand(Activity a) {
        Uri u = FileProvider.getUriForFile(a, a.getPackageName() + ".fileprovider", apk(a));
        a.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(u, "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onReceive(Context c, Intent i) {
        int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
        Log.i(Reloj.TAG, "Actualizar: " + st + " " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE));
        if (st == PackageInstaller.STATUS_SUCCESS || st == PackageInstaller.STATUS_FAILURE_ABORTED) return;
        if (st != PackageInstaller.STATUS_PENDING_USER_ACTION) { FlufliPlugin.updated("error"); return; }
        Activity a = FlufliPlugin.activity();
        Intent confirm = i.getParcelableExtra(Intent.EXTRA_INTENT);
        FlufliPlugin.updated("tap");
        if (i.getBooleanExtra("ask", false) && a != null && confirm != null) a.startActivity(confirm);
    }
}
