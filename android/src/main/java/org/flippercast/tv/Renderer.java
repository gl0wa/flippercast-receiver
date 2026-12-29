package org.flippercast.tv;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.function.Consumer;

/** Single bundled document. The HTTPS origin supports ES modules, WebCrypto and local storage. */
final class Renderer {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String ENTRY = ORIGIN + "/tv/index.html";
    private final Activity host;
    final WebView view;
    private ValueCallback<Uri[]> picker;
    private boolean ready;
    private final Consumer<String> events;

    @SuppressLint("SetJavaScriptEnabled")
    Renderer(Activity host, Consumer<String> events) {
        this.host = host;
        this.events = events;
        view = new WebView(host);
        WebSettings settings = view.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setDomStorageEnabled(true);
        settings.setJavaScriptEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        // No Safe Browsing lookups for the private, APK-only document.
        settings.setSafeBrowsingEnabled(false);
        ServiceWorkerController.getInstance().getServiceWorkerWebSettings().setBlockNetworkLoads(true);
        CookieManager.getInstance().setAcceptCookie(false);
        view.addJavascriptInterface(new Events(), "LocalTV");
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest request) {
                return true;
            }

            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                Uri uri = req.getUrl();
                String path = uri.getEncodedPath();
                if (req.getMethod().equals("GET") && ORIGIN.equals(uri.getScheme() + "://" + uri.getEncodedAuthority())
                        && path != null && path.startsWith("/tv/") && LanServer.safe(path)) {
                    try {
                        return new WebResourceResponse(LanServer.mime(path), "UTF-8", 200, "OK",
                                java.util.Collections.singletonMap("X-DNS-Prefetch-Control","off"),
                                host.getAssets().open(path.substring(1)));
                    } catch (IOException ignored) {}
                }
                return new WebResourceResponse("text/plain", "UTF-8", 403, "Blocked",
                        null, new ByteArrayInputStream(new byte[0]));
            }

            @Override public void onPageFinished(WebView v, String url) {
                if (!ENTRY.equals(url)) return;
                ready = true;
                v.evaluateJavascript("window.addEventListener('flippercast',e=>" +
                        "LocalTV.event(JSON.stringify(e.detail)));" +
                        "window.postMessage({v:1,type:'hello'},'*')", null);
            }
        });
        view.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> callback,
                                                        FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = callback;
                Intent choose = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("*/*").putExtra(Intent.EXTRA_LOCAL_ONLY, true)
                        .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try {
                    host.startActivityForResult(choose, 1);
                } catch (ActivityNotFoundException unavailable) {
                    files(null);
                    Toast.makeText(host, "No local file picker. Use the paired phone.", Toast.LENGTH_LONG).show();
                }
                return true;
            }
        });
        view.loadUrl(ENTRY);
    }

    final class Events {
        @JavascriptInterface public void event(String json) {
            if (json != null && json.length() <= 4096) view.post(() -> events.accept(json));
        }
    }

    void files(Intent result) {
        if (picker == null) return;
        ArrayList<Uri> files = new ArrayList<>();
        if (result != null && result.getClipData() != null) {
            for (int i = 0; i < Math.min(128, result.getClipData().getItemCount()); i++)
                files.add(result.getClipData().getItemAt(i).getUri());
        } else if (result != null) files.add(result.getData());
        files.removeIf(u -> u == null || !"content".equals(u.getScheme()));
        picker.onReceiveValue(files.isEmpty() ? null : files.toArray(new Uri[0]));
        picker = null;
    }

    void moveFocus(String key) {
        // During gameplay the pad sample already moves the correct player.
        // Only synthesize menu navigation when there are focusable controls.
        if (ready) view.evaluateJavascript("if(document.querySelector('button:not(:disabled)'))" +
                "window.postMessage({v:1,type:'input',key:" + Wire.JSON.toJson(key) + "},'*')", null);
    }

    void send(String json) {
        // Always parse data as JSON. Never interpolate wire content as executable source.
        if (ready) view.evaluateJavascript("window.postMessage(JSON.parse(" +
                Wire.JSON.toJson(json) + "),'*')", null);
    }

    void destroy() {
        ready = false;
        files(null);
        view.removeJavascriptInterface("LocalTV");
        view.destroy();
    }
}
