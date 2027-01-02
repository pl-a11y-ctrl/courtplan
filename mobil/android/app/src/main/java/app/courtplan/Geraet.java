package app.courtplan;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.net.Uri;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.util.Base64;
import android.view.WindowManager;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/** What the page cannot do in a web view (src/n1.js calls it): save, share and print, keep the screen on, colour the status bar. */
@CapacitorPlugin(name = "Geraet")
public class Geraet extends Plugin {

    private static final class Datei {
        final File file;
        final String type;

        Datei(File file, String type) {
            this.file = file;
            this.type = type;
        }
    }

    private static final int DARK = 0xFF07080A;
    private static final int LIGHT = 0xFFD5DAE0;

    private final Map<String, Datei> files = new ConcurrentHashMap<>();

    private Boolean barDark = null;

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("courtplan", Context.MODE_PRIVATE);
    }

    /** The ground colour of the page: as last shown, before the first start as the device is set. */
    static int ground(Context c) {
        return prefs(c).getBoolean("dunkel", night(c)) ? DARK : LIGHT;
    }

    private static boolean night(Context c) {
        return (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    private File folder() {
        return new File(getContext().getCacheDir(), "export");
    }

    @Override
    public void load() {
        // what an earlier run handed over is no longer needed
        clear(folder());
    }

    private static void clear(File dir) {
        File[] inside = dir.listFiles();
        if (inside == null) return;
        for (File f : inside) {
            if (f.isDirectory()) clear(f);
            f.delete();
        }
    }

    @PluginMethod
    public void wach(PluginCall call) {
        // without „an“ it only answers how it is (mobil/test.js)
        Boolean on = call.getBoolean("an");
        getActivity().runOnUiThread(() -> {
            if (on != null && on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            if (on != null && !on) getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            int flags = getActivity().getWindow().getAttributes().flags;
            call.resolve(new JSObject().put("an", (flags & WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON) != 0));
        });
    }

    @PluginMethod
    public void farbe(PluginCall call) {
        boolean dark = Boolean.TRUE.equals(call.getBoolean("dunkel", false));
        boolean bar = Boolean.TRUE.equals(call.getBoolean("leiste", dark));
        prefs(getContext()).edit().putBoolean("dunkel", dark).apply();
        getActivity().runOnUiThread(() -> {
            bridge.getWebView().setBackgroundColor(ground(getContext()));
            barDark = bar;
            bars();
            call.resolve();
        });
    }

    @PluginMethod
    public void vollbild(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("an", false));
        getActivity().runOnUiThread(() -> {
            fullScreen(getActivity(), on);
            call.resolve();
        });
    }

    /** Hides the bars of Android; a swipe from the edge shows them for a moment. */
    static void fullScreen(Activity a, boolean on) {
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(a.getWindow(), a.getWindow().getDecorView());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        if (on) bars.hide(WindowInsetsCompat.Type.systemBars());
        else bars.show(WindowInsetsCompat.Type.systemBars());
    }

    private void bars() {
        if (barDark == null) return;
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(
            getActivity().getWindow(),
            getActivity().getWindow().getDecorView()
        );
        bars.setAppearanceLightStatusBars(!barDark);
        bars.setAppearanceLightNavigationBars(!barDark);
        // older web views stand between the bars: what lies behind the bars takes their mode
        getActivity().getWindow().getDecorView().setBackgroundColor(barDark ? DARK : LIGHT);
    }

    @Override
    protected void handleOnConfigurationChanged(Configuration config) {
        super.handleOnConfigurationChanged(config);
        // an open web view does not notice when the device turns dark: the page is told
        bridge.triggerWindowJSEvent("geraetDunkel", "{dunkel:" + night(getContext()) + "}");
        // after Capacitor has set the bars back to the device's own mode
        getActivity().getWindow().getDecorView().postDelayed(this::bars, 120);
    }

    @PluginMethod
    public void dateiStart(PluginCall call) {
        // only a plain file name, never a path
        String name = call.getString("name", "Courtplan").replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "-");
        if (name.isEmpty() || name.startsWith(".")) name = "Courtplan" + name;
        String id = UUID.randomUUID().toString();
        File dir = new File(folder(), id);
        try {
            File file = new File(dir, name);
            if (!dir.mkdirs() || !file.createNewFile()) throw new IOException("cache");
            files.put(id, new Datei(file, call.getString("typ", "application/octet-stream")));
            call.resolve(new JSObject().put("id", id));
        } catch (IOException e) {
            call.reject("Datei nicht angelegt", e);
        }
    }

    @PluginMethod
    public void dateiTeil(PluginCall call) {
        Datei d = files.get(call.getString("id", ""));
        if (d == null) {
            call.reject("unbekannt");
            return;
        }
        try (OutputStream out = new FileOutputStream(d.file, true)) {
            out.write(Base64.decode(call.getString("daten", ""), Base64.DEFAULT));
            call.resolve();
        } catch (IOException | IllegalArgumentException e) {
            call.reject("Datei nicht geschrieben", e);
        }
    }

    @PluginMethod
    public void dateiFertig(PluginCall call) {
        Datei d = files.get(call.getString("id", ""));
        if (d == null) {
            call.reject("unbekannt");
            return;
        }
        getActivity().runOnUiThread(() ->
            new AlertDialog.Builder(
                getActivity(),
                ground(getContext()) == DARK
                    ? android.R.style.Theme_DeviceDefault_Dialog_Alert
                    : android.R.style.Theme_DeviceDefault_Light_Dialog_Alert
            )
                .setTitle(d.file.getName())
                .setItems(new String[] { "Auf dem Gerät speichern", "Teilen" }, (dialog, which) -> {
                    if (which == 0) save(call, d);
                    else share(call, d);
                })
                .setOnCancelListener(dialog -> done(call, false))
                .show()
        );
    }

    /** Prints what the page shows; its print styles decide what goes on the paper. */
    @PluginMethod
    public void drucken(PluginCall call) {
        String name = call.getString("name", "Courtplan");
        getActivity().runOnUiThread(() -> {
            PrintManager printer = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
            if (printer == null) {
                call.reject("Kein Druckdienst");
                return;
            }
            try {
                PrintAttributes paper = new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build();
                printer.print(name, bridge.getWebView().createPrintDocumentAdapter(name), paper);
                call.resolve();
            } catch (RuntimeException e) {
                call.reject("Nicht gedruckt", e);
            }
        });
    }

    private void save(PluginCall call, Datei d) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(d.type)
            .putExtra(Intent.EXTRA_TITLE, d.file.getName());
        try {
            startActivityForResult(call, intent, "gespeichert");
        } catch (RuntimeException e) {
            call.reject("Kein Speicherort", e);
        }
    }

    @ActivityCallback
    private void gespeichert(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri to = result.getData() == null ? null : result.getData().getData();
        Datei d = files.get(call.getString("id", ""));
        if (result.getResultCode() != Activity.RESULT_OK || to == null || d == null) {
            done(call, false);
            return;
        }
        // a video can take a moment: not on the thread that draws
        new Thread(() -> {
            try (InputStream in = new FileInputStream(d.file); OutputStream out = getContext().getContentResolver().openOutputStream(to, "wt")) {
                byte[] buffer = new byte[1 << 16];
                for (int n; (n = in.read(buffer)) > 0; ) out.write(buffer, 0, n);
                out.flush();
            } catch (IOException | RuntimeException e) {
                call.reject("Nicht gespeichert", new IOException(e));
                return;
            }
            clear(d.file.getParentFile());
            done(call, true);
        }).start();
    }

    private void share(PluginCall call, Datei d) {
        Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", d.file);
        Intent send = new Intent(Intent.ACTION_SEND)
            .setType(d.type)
            .putExtra(Intent.EXTRA_STREAM, uri)
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        send.setClipData(android.content.ClipData.newRawUri(d.file.getName(), uri));
        getActivity().startActivity(Intent.createChooser(send, null));
        done(call, true);
    }

    private void done(PluginCall call, boolean ok) {
        files.remove(call.getString("id", ""));
        call.resolve(new JSObject().put("ok", ok));
    }
}
