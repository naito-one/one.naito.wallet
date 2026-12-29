package one.naito.wallet;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;
import java.util.ArrayDeque;

public class MainActivity extends BridgeActivity {
    /**
     * Number of renderer deaths within `DEATHS_WINDOW` at which we let the app close, since recovering again would only loop. With 3, the user can try again once after the first crash
     */
    private static final int DEATHS_BEFORE_CLOSING = 3;

    /**
     * Time in ms over which we count renderer deaths
     */
    private static final long DEATHS_WINDOW = 120_000;

    /**
     * When the WebView's renderer died recently, in ms since boot. Static, so it outlives the activity we recreate
     */
    private static final ArrayDeque<Long> rendererDeaths = new ArrayDeque<>();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(IncomingFilePlugin.class);
        registerPlugin(FirefoxPlugin.class);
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
        // a 32-bit renderer can run out of memory loading the local database. unhandled, its death closes the app. we load the page again instead, and it tells the user the app closed unexpectedly
        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public boolean onRenderProcessGone(WebView webView, RenderProcessGoneDetail detail) {
                long now = SystemClock.elapsedRealtime();
                while (!rendererDeaths.isEmpty() && now - rendererDeaths.peekFirst() > DEATHS_WINDOW) {
                    rendererDeaths.removeFirst();
                }
                rendererDeaths.addLast(now);
                if (rendererDeaths.size() >= DEATHS_BEFORE_CLOSING) {
                    return false;
                }
                // the dead WebView is still attached during this call. a new activity creates a new WebView
                new Handler(Looper.getMainLooper()).post(MainActivity.this::recreate);
                return true;
            }
        });
    }
}
