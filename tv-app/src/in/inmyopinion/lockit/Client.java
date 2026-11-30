package in.inmyopinion.lockit;

import android.content.Intent;
import android.net.Uri;
import android.webkit.WebView;
import android.webkit.WebViewClient;

// Keeps the game inside the app; other links (WhatsApp, etc.) go to whatever app the TV has for them.
class Client extends WebViewClient {
    static final String HOME = MainActivity.HOME;
    @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
        if (url.startsWith(HOME) || url.startsWith("https://www.inmyopinion.in/")) return false; // the game stays in the app
        try { v.getContext().startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { /* no app for that link on this TV */ }
        return true;
    }
    @Override public void onReceivedError(WebView v, int code, String desc, String url) {
        v.loadDataWithBaseURL(null, "<body style='font:24px sans-serif;background:#FBF8F3;color:#1C1A24;display:grid;place-items:center;height:90vh;text-align:center'>"
            + "<div><h1>No internet</h1><p>Check the TV's connection, then press OK.</p><button autofocus style='font:inherit;padding:16px 32px;border-radius:16px;border:0;background:#1C1A24;color:#fff' "
            + "onclick=\"location.href='" + HOME + "'\">Try again</button></div></body>", "text/html", "utf-8", null);
    }
}
