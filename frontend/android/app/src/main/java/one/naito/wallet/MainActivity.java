package one.naito.wallet;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(IncomingFilePlugin.class);
        // after Capacitor's own setup, which picks the theme without an action bar. creating the window before it would add a title bar
        super.onCreate(savedInstanceState);
        // Android 15 and later draw the app under the status bar and the navigation bar by default. this does the same on older versions, so the web app handles the insets the same way everywhere
        EdgeToEdge.enable(this);
        // Capacitor already shrinks the WebView above the keyboard. Android's WebView would also shrink its visible area by the keyboard's height, which leaves an empty area the page can scroll into, so we hide the keyboard from it
        ViewCompat.setOnApplyWindowInsetsListener(getBridge().getWebView(), (view, insets) ->
            ViewCompat.onApplyWindowInsets(
                view,
                new WindowInsetsCompat.Builder(insets)
                    .setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE)
                    .setVisible(WindowInsetsCompat.Type.ime(), false)
                    .build()
            )
        );
    }
}
