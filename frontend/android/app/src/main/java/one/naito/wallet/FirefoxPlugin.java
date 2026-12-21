package one.naito.wallet;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Opens a link in Firefox, which runs the web app on phones whose WebView can't
 */
@CapacitorPlugin(name = "Firefox")
public class FirefoxPlugin extends Plugin {
    private static final String PACKAGE = "org.mozilla.firefox";

    /**
     * Open the `url` in Firefox, or in the default browser when Firefox isn't installed
     */
    @PluginMethod
    public void open(PluginCall call) {
        Uri url = Uri.parse(call.getString("url"));
        try {
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW, url).setPackage(PACKAGE));
        } catch (ActivityNotFoundException e) {
            getActivity().startActivity(new Intent(Intent.ACTION_VIEW, url));
        }
        call.resolve();
    }
}
