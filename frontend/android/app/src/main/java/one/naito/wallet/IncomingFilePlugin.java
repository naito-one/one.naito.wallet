package one.naito.wallet;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.webkit.MimeTypeMap;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * Receives a file another app opened with this app, through "Open with" or "Share"
 *
 * We copy the file into the cache, keep it until the page takes it, and tell the page through the "received" event
 */
@CapacitorPlugin(name = "IncomingFile")
public class IncomingFilePlugin extends Plugin {
    // written by the thread copying the file
    private volatile JSObject pending;

    @Override
    public void load() {
        // the file that started the app. cleared, so recreating the activity doesn't receive it again
        if (receive(getActivity().getIntent())) {
            getActivity().setIntent(new Intent());
        }
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        receive(intent);
    }

    /**
     * Return the file waiting for the page, and forget it. Resolves with an empty object when there is none
     */
    @PluginMethod
    public void take(PluginCall call) {
        JSObject file = pending == null ? new JSObject() : pending;
        pending = null;
        call.resolve(file);
    }

    /**
     * Returns true if the intent carries a file
     */
    private boolean receive(Intent intent) {
        Uri uri = fileOf(intent);
        if (uri == null) {
            return false;
        }
        // copied on a background thread, since the file can be large
        new Thread(() -> {
            try {
                String type = getContext().getContentResolver().getType(uri);
                File copy = copy(uri, nameOf(uri, type));
                pending = new JSObject();
                pending.put("path", copy.getAbsolutePath());
                pending.put("name", copy.getName());
                pending.put("type", type);
                notifyListeners("received", new JSObject(), true);
            } catch (Exception e) {
                android.util.Log.e("IncomingFile", "Failed to receive a file", e);
            }
        }).start();
        return true;
    }

    private static Uri fileOf(Intent intent) {
        // a greeting or invite link is a VIEW intent too, handled by the page through @capacitor/app
        if (Intent.ACTION_VIEW.equals(intent.getAction()) && intent.getData() != null && "content".equals(intent.getData().getScheme())) {
            return intent.getData();
        }
        if (Intent.ACTION_SEND.equals(intent.getAction())) {
            return intent.getParcelableExtra(Intent.EXTRA_STREAM);
        }
        return null;
    }

    /**
     * Get the file's name as the other app shows it. The importer tells a CSV file from a workbook by its extension
     */
    private String nameOf(Uri uri, String type) {
        try (Cursor cursor = getContext().getContentResolver().query(uri, new String[] { OpenableColumns.DISPLAY_NAME }, null, null, null)) {
            if (cursor != null && cursor.moveToFirst() && cursor.getString(0) != null) {
                return cursor.getString(0);
            }
        } catch (Exception e) {
            // a provider that doesn't answer this query still lets us read the file
        }
        String extension = MimeTypeMap.getSingleton().getExtensionFromMimeType(type);
        return extension == null ? "file" : "file." + extension;
    }

    private File copy(Uri uri, String name) throws Exception {
        File folder = new File(getContext().getCacheDir(), "incoming");
        folder.mkdirs();
        // only the last path segment, so a crafted name can't write outside the folder
        String safe = new File(name).getName();
        File copy = new File(folder, safe.isEmpty() || safe.equals("..") || safe.equals(".") ? "file" : safe);
        try (InputStream in = getContext().getContentResolver().openInputStream(uri); OutputStream out = new FileOutputStream(copy)) {
            byte[] buffer = new byte[64 * 1024];
            int read;
            while ((read = in.read(buffer)) != -1) {
                out.write(buffer, 0, read);
            }
        }
        return copy;
    }
}
