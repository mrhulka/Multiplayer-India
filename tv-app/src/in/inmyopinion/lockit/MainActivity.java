package in.inmyopinion.lockit;

import android.app.Activity;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;

// The whole game lives on the website; this app is a full-screen window onto it that the TV remote can drive.
public class MainActivity extends Activity {
    static final String HOME = "https://inmyopinion.in/";
    WebView web;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); // no screensaver mid-game
        web = new WebView(this);
        web.setBackgroundColor(0xFFFBF8F3);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // remembers the player's name, like the browser does
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setUserAgentString(s.getUserAgentString() + " LockItTV/1");
        web.setWebViewClient(new Client());
        setContentView(web);
        if (saved != null) web.restoreState(saved); else web.loadUrl(HOME);
        web.requestFocus();
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
