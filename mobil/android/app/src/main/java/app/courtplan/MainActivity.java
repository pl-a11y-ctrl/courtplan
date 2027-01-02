package app.courtplan;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import com.getcapacitor.WebViewListener;

/** Courtplan as an Android app: the page from assets/public, full screen for video and presentation, and the back button. */
public class MainActivity extends BridgeActivity {

    private View full;
    private BridgeWebChromeClient.CustomViewCallback fullCallback;
    private boolean painted = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this).setKeepOnScreenCondition(() -> !painted);
        registerPlugin(Geraet.class);
        registerPlugin(Abo.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        WebView web = bridge.getWebView();
        // the colour behind the page until it has painted, in the mode chosen in Courtplan
        int ground = Geraet.ground(this);
        web.setBackgroundColor(ground);
        getWindow().getDecorView().setBackgroundColor(ground);
        // never wait longer than two seconds for the first picture
        web.postDelayed(() -> painted = true, 2000);
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageCommitVisible(WebView view, String url) {
                painted = true;
            }
        });

        web.setWebChromeClient(new BridgeWebChromeClient(bridge) {
            @Override
            public void onShowCustomView(View view, CustomViewCallback callback) {
                if (full != null) {
                    callback.onCustomViewHidden();
                    return;
                }
                full = view;
                fullCallback = callback;
                view.setBackgroundColor(Color.BLACK);
                ((ViewGroup) getWindow().getDecorView()).addView(view, new ViewGroup.LayoutParams(-1, -1));
                Geraet.fullScreen(MainActivity.this, true);
            }

            @Override
            public void onHideCustomView() {
                leaveFull();
            }
        });

        // back: first out of full screen, then one step back in Courtplan (it keeps a step for every open window), then to the home screen
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (full != null) leaveFull();
                else if (web.canGoBack()) web.goBack();
                else moveTaskToBack(true);
            }
        });
    }

    private void leaveFull() {
        if (full == null) return;
        ((ViewGroup) getWindow().getDecorView()).removeView(full);
        full = null;
        Geraet.fullScreen(this, false);
        fullCallback.onCustomViewHidden();
        fullCallback = null;
    }
}
