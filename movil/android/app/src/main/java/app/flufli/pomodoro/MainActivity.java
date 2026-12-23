package app.flufli.pomodoro;

import android.content.pm.ActivityInfo;
import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle saved) {
        registerPlugin(FlufliPlugin.class);
        super.onCreate(saved);
        // El teléfono, siempre en vertical. La tableta gira.
        if (getResources().getConfiguration().smallestScreenWidthDp < 600) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                getBridge().getWebView().evaluateJavascript("!!(window.flufliAtras && flufliAtras())", (v) -> { if (!"true".equals(v)) moveTaskToBack(true); });
            }
        });
    }
}
