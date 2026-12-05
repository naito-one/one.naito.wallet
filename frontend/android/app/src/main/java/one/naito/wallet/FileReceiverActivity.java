package one.naito.wallet;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

/**
 * Receive a file from "Open with" or "Share" and hand it to the running app, which IncomingFilePlugin reads it in
 *
 * Senders often ask for a new task, which would start a second copy of the app inside theirs. This activity takes that task, and closes once it forwarded the file
 */
public class FileReceiverActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Intent forward = new Intent(getIntent())
            .setClass(this, MainActivity.class)
            // replaces the sender's flags. we keep our read access to the file by granting it on
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
        startActivity(forward);
        finish();
    }
}
