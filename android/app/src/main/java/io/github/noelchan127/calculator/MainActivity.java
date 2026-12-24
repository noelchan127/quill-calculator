// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Noel Chan
package io.github.noelchan127.calculator;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.webkit.WebViewAssetLoader;

/** Hosts the calculator page from the app's assets in a full-screen WebView. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + HOST + "/assets/index.html";

    private WebView web;
    private FrameLayout root;

    // The page's background colours (--bg in the page), used for the system bars and behind the page.
    private static final int LIGHT_BG = 0xFFE6EBF1;
    private static final int DARK_BG = 0xFF0E1216;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Draw edge to edge on every Android version; the insets listener below adds the padding.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        // The page's own colour shows behind the navigation bar; without this Android 10+ tints a three-button bar.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) getWindow().setNavigationBarContrastEnforced(false);

        root = new FrameLayout(this);
        web = new WebView(this);
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        // Keep the page clear of the status bar, navigation bar and camera cutout (Android 15 draws edge to edge).
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            Insets bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
            return WindowInsetsCompat.CONSUMED;
        });

        // Serve assets over https so the page gets a normal origin (localStorage keeps settings and graphs).
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse r = loader.shouldInterceptRequest(request.getUrl());
                // Anything that is not one of the app's own files gets an empty answer, so the page can never reach out.
                return r != null ? r : new WebResourceResponse("text/plain", "utf-8", 404, "Not found",
                        java.util.Collections.emptyMap(), new java.io.ByteArrayInputStream(new byte[0]));
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(java.util.Locale.ROOT);
                if ("https".equals(scheme) && HOST.equals(uri.getHost())) return false;
                // Only ordinary web and mail links are handed to other apps; intent:, file:, content: and the rest are dropped.
                if (!scheme.equals("https") && !scheme.equals("http") && !scheme.equals("mailto")) return true;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (ActivityNotFoundException ignored) {
                    // No app can open this link; stay on the calculator.
                }
                return true;
            }
        });

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) dontSaveForms(s);
        s.setTextZoom(100); // the keypad layout is sized for 100% text
        s.setSupportZoom(false);

        // Key-press haptics: the page calls AndroidHaptics.tap() as each keypad key goes down.
        web.setHapticFeedbackEnabled(true);
        web.addJavascriptInterface(new Haptics(), "AndroidHaptics");
        // Light/Dark chosen in the page's settings: the page tells the app so the system bars match.
        web.addJavascriptInterface(new Theme(), "AndroidTheme");

        // Android 13 and later report Back here (Android 16 no longer calls onBackPressed by itself).
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }

        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) {
            web.loadUrl(START_URL);
        }
    }

    /** Only Android 7 has this setting; later versions leave form filling to the system. */
    @SuppressWarnings("deprecation")
    private static void dontSaveForms(WebSettings s) {
        s.setSaveFormData(false);
    }

    /** Exposed to the page; only plays the standard keyboard-tap feedback, which follows the phone's touch-feedback setting. */
    private final class Haptics {
        @JavascriptInterface
        public void tap() {
            final WebView w = web;
            if (w != null) w.post(() -> w.performHapticFeedback(HapticFeedbackConstants.KEYBOARD_TAP));
        }
    }

    /** Exposed to the page; colours the status and navigation bars (and their icons) to match the page's theme. */
    private final class Theme {
        @JavascriptInterface
        public void setDark(final boolean dark) {
            runOnUiThread(() -> applyBars(dark));
        }
    }

    @SuppressWarnings("deprecation")
    private void applyBars(boolean dark) {
        int bg = dark ? DARK_BG : LIGHT_BG;
        getWindow().getDecorView().setBackgroundColor(bg);
        if (root != null) root.setBackgroundColor(bg);
        if (web != null) web.setBackgroundColor(bg);
        // Only has an effect before Android 15; from 15 the bars are transparent and show the background above.
        getWindow().setStatusBarColor(bg);
        getWindow().setNavigationBarColor(bg);
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setAppearanceLightStatusBars(!dark);
        bars.setAppearanceLightNavigationBars(!dark);
    }

    /**
     * Light/dark switches are handled here instead of restarting the app (the manifest lists uiMode), so the
     * current calculation and history survive. The WebView doesn't follow the switch by itself, so the page is told.
     */
    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        boolean dark = (newConfig.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        if (web != null) web.evaluateJavascript("window.setSystemDark&&window.setSystemDark(" + dark + ")", null);
    }

    /** Back closes whatever is open on top in the page (menu, graph Window box, keypad); only when nothing is does it leave the app. */
    private void goBack() {
        if (web == null) {
            leave();
            return;
        }
        web.evaluateJavascript("!!(window.appBack&&window.appBack())", handled -> {
            if (!"true".equals(handled) && !isFinishing() && !isDestroyed()) leave();
        });
    }

    /** What Android itself does on Back: the app goes to the background, or closes on older versions. */
    @SuppressWarnings("deprecation")
    private void leave() {
        super.onBackPressed();
    }

    /** Android 12 and earlier. Later versions use the callback registered in onCreate, so the check that says this is no longer called doesn't apply. */
    @SuppressLint("GestureBackNavigation")
    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        goBack();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onPause() {
        super.onPause();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }
}
