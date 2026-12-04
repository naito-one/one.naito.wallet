package one.naito.wallet;

import android.app.backup.BackupAgent;
import android.app.backup.BackupDataInput;
import android.app.backup.BackupDataOutput;
import android.app.backup.FullBackupDataOutput;
import android.os.ParcelFileDescriptor;
import java.io.IOException;

/**
 * Backs up the app's data, to Google Drive and to a new phone, only once the user opted in from the preferences
 */
public class OptInBackupAgent extends BackupAgent {

    /**
     * Where `@capacitor/preferences` keeps the values the web app sets
     */
    private static final String PREFERENCES = "CapacitorStorage";

    /**
     * "true" once the user opted in. Set by `components/settings/Preferences.vue`
     */
    private static final String OPT_IN = "nt1:wallet:backup";

    @Override
    public void onFullBackup(FullBackupDataOutput data) throws IOException {
        // an empty backup replaces the last one, so opting out also removes what was backed up
        if ("true".equals(getSharedPreferences(PREFERENCES, MODE_PRIVATE).getString(OPT_IN, null))) {
            super.onFullBackup(data);
        }
    }

    // only used by key-value backups, which `fullBackupOnly` turns off
    @Override
    public void onBackup(ParcelFileDescriptor oldState, BackupDataOutput data, ParcelFileDescriptor newState) {}

    @Override
    public void onRestore(BackupDataInput data, int appVersionCode, ParcelFileDescriptor newState) {}
}
