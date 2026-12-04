package one.naito.wallet;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Android 15 and later draw the app under the status bar and the navigation bar by default. this does the same on older versions, so the web app handles the insets the same way everywhere
        EdgeToEdge.enable(this);
        super.onCreate(savedInstanceState);
    }
}
