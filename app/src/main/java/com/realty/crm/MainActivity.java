package com.realty.crm;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.text.format.DateFormat;
import android.util.TypedValue;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.net.URLEncoder;

public class MainActivity extends Activity {

    static final int REQ_PERMS = 7;
    static final int REQ_FILE = 8;
    static final int BRAND = 0xFF1F4E79;

    WebView web;
    ValueCallback<Uri[]> fileCallback;
    boolean showingSettings = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(BRAND);
        if (CallSync.ready(this)) {
            showWeb();
            askPermissionsIfNeeded();
        } else {
            showSettings();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (CallSync.ready(this) && CallSync.hasPermission(this)) {
            SyncJobService.schedule(this);
            final android.content.Context app = getApplicationContext();
            new Thread(new Runnable() {
                @Override
                public void run() {
                    CallSync.syncNow(app);
                }
            }).start();
        }
    }

    /* ------------------------------------------------------------------ */
    /*  CRM screen (the web app inside the APK)                            */
    /* ------------------------------------------------------------------ */

    void showWeb() {
        showingSettings = false;
        if (web == null) {
            web = new WebView(this);
            WebSettings s = web.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);
            s.setDatabaseEnabled(true);
            s.setSupportMultipleWindows(false); // links with target=_blank open here, then we route them
            s.setUserAgentString(s.getUserAgentString() + " RealtyCRMApp/1.0");

            web.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    return handleLink(request.getUrl(), request.isForMainFrame());
                }
            });

            web.setWebChromeClient(new WebChromeClient() {
                @Override
                public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                 FileChooserParams params) {
                    if (fileCallback != null) fileCallback.onReceiveValue(null);
                    fileCallback = callback;
                    try {
                        startActivityForResult(params.createIntent(), REQ_FILE);
                    } catch (ActivityNotFoundException e) {
                        fileCallback = null;
                        toast("No file picker found");
                        return false;
                    }
                    return true;
                }
            });
        }
        setContentView(web);
        try {
            String url = CallSync.appUrl(this);
            web.loadUrl(url + (url.contains("?") ? "&" : "?") + "k=" + URLEncoder.encode(CallSync.key(this), "UTF-8"));
        } catch (Exception e) {
            toast("Could not open the CRM link");
        }
    }

    /** Google pages stay inside the app. Phone, WhatsApp, Maps, Drive open in their own apps. */
    boolean handleLink(Uri uri, boolean mainFrame) {
        if (uri == null) return false;
        String scheme = uri.getScheme() == null ? "" : uri.getScheme();
        String host = uri.getHost() == null ? "" : uri.getHost();
        boolean isWeb = scheme.equals("https") || scheme.equals("http");

        // Inner frames of the Google page load normally
        if (isWeb && !mainFrame) return false;

        if (scheme.equals("crmapp")) {
            showSettings();
            return true;
        }
        if (isWeb
                && (host.equals("script.google.com") || host.endsWith("googleusercontent.com")
                || host.equals("accounts.google.com") || host.endsWith(".gstatic.com"))) {
            return false;
        }
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, uri);
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            toast("No app found to open this link");
        }
        return true;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE && fileCallback != null) {
            fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            fileCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (showingSettings && CallSync.ready(this)) {
            showWeb();
        } else if (!showingSettings && web != null && web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    /* ------------------------------------------------------------------ */
    /*  Settings screen (first open + "change account")                    */
    /* ------------------------------------------------------------------ */

    void showSettings() {
        showingSettings = true;
        final SharedPreferences p = CallSync.prefs(this);
        final boolean urlBuiltIn = getString(R.string.app_url).trim().length() > 0;

        ScrollView scroll = new ScrollView(this);
        scroll.setBackgroundColor(0xFFF2F4F8);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(dp(24), dp(40), dp(24), dp(40));
        scroll.addView(box);

        TextView title = text(getString(R.string.app_name), 26, BRAND, true);
        box.addView(title);
        box.addView(text("Set up this phone once. Calls are then saved to the CRM automatically.", 15, 0xFF6B7686, false));
        space(box, 24);

        final EditText urlIn = input("Web app URL (ends with /exec)", false);
        urlIn.setText(p.getString("url", ""));
        if (!urlBuiltIn) {
            box.addView(text("CRM link", 13, 0xFF6B7686, true));
            box.addView(urlIn);
            space(box, 16);
        }

        box.addView(text("Your login key", 13, 0xFF6B7686, true));
        final EditText keyIn = input("Key given by your admin", true);
        keyIn.setText(p.getString("key", ""));
        box.addView(keyIn);
        space(box, 16);

        final CheckBox workOnly = new CheckBox(this);
        workOnly.setText("Send only work-hour calls (Mon–Sat, 8 AM – 9 PM)");
        workOnly.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        workOnly.setChecked(p.getBoolean("workHoursOnly", false));
        box.addView(workOnly);
        space(box, 20);

        Button save = button("Save & open CRM", BRAND, Color.WHITE);
        box.addView(save);
        save.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                String url = urlBuiltIn ? "" : String.valueOf(urlIn.getText()).trim();
                String key = String.valueOf(keyIn.getText()).trim();
                if (!urlBuiltIn && !url.startsWith("https://script.google.com/")) {
                    toast("Please paste the full Web app URL (starts with https://script.google.com/)");
                    return;
                }
                if (key.isEmpty()) {
                    toast("Please enter your login key");
                    return;
                }
                p.edit().putString("url", url).putString("key", key)
                        .putBoolean("workHoursOnly", workOnly.isChecked()).apply();
                CallSync.startFromNowIfNeeded(MainActivity.this);
                if (web != null) web.clearHistory();
                showWeb();
                askPermissionsIfNeeded();
            }
        });

        // Status
        space(box, 28);
        box.addView(text("Automatic call logging", 16, 0xFF18212D, true));
        String status;
        if (!CallSync.hasPermission(this)) {
            status = "OFF — tap Save and allow 'Call logs' and 'Phone' permissions.";
        } else {
            long lastSync = p.getLong("lastSyncAt", 0L);
            status = "ON ✔  Calls sent so far: " + p.getInt("syncedCount", 0)
                    + (lastSync > 0 ? "\nLast sent: " + DateFormat.format("dd MMM, hh:mm a", lastSync) : "");
            String err = p.getString("lastError", "");
            if (err != null && err.length() > 0) status += "\nProblem: " + err;
        }
        box.addView(text(status, 14, 0xFF475467, false));
        space(box, 12);

        Button syncBtn = button("Send new calls now", Color.WHITE, BRAND);
        box.addView(syncBtn);
        syncBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                toast("Sending…");
                final android.content.Context app = getApplicationContext();
                new Thread(new Runnable() {
                    @Override
                    public void run() {
                        final int n = CallSync.syncNow(app);
                        runOnUiThread(new Runnable() {
                            @Override
                            public void run() {
                                toast(n > 0 ? n + " call(s) sent" : "No new calls to send");
                                showSettings();
                            }
                        });
                    }
                }).start();
            }
        });

        space(box, 24);
        box.addView(text("Tip: In phone Settings → Apps → " + getString(R.string.app_name)
                + " → Battery, choose 'Unrestricted' so calls are sent even when the app is closed.", 13, 0xFF6B7686, false));

        setContentView(scroll);
    }

    void askPermissionsIfNeeded() {
        if (!CallSync.hasPermission(this)
                || checkSelfPermission("android.permission.READ_PHONE_STATE") != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{
                    "android.permission.READ_CALL_LOG",
                    "android.permission.READ_PHONE_STATE"}, REQ_PERMS);
        } else {
            SyncJobService.schedule(this);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(requestCode, permissions, results);
        if (requestCode != REQ_PERMS) return;
        if (CallSync.hasPermission(this)) {
            CallSync.startFromNowIfNeeded(this);
            SyncJobService.schedule(this);
            toast("Automatic call logging is ON");
        } else {
            toast("Call logging is OFF. You can still use the CRM and log calls by hand.");
        }
    }

    /* ------------------------------------------------------------------ */
    /*  Small UI helpers                                                   */
    /* ------------------------------------------------------------------ */

    int dp(int v) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics());
    }

    TextView text(String s, int sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        t.setTextColor(color);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        t.setPadding(0, dp(4), 0, dp(4));
        return t;
    }

    EditText input(String hint, boolean password) {
        EditText e = new EditText(this);
        e.setHint(hint);
        e.setSingleLine(true);
        e.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        e.setBackgroundColor(Color.WHITE);
        e.setPadding(dp(14), dp(14), dp(14), dp(14));
        e.setInputType(password
                ? (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD)
                : (InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI));
        return e;
    }

    Button button(String label, int bg, int fg) {
        Button b = new Button(this);
        b.setText(label);
        b.setAllCaps(false);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        b.setTypeface(Typeface.DEFAULT_BOLD);
        b.setBackgroundColor(bg);
        b.setTextColor(fg);
        b.setPadding(dp(16), dp(14), dp(16), dp(14));
        return b;
    }

    void space(LinearLayout box, int heightDp) {
        View v = new View(this);
        v.setLayoutParams(new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, dp(heightDp)));
        box.addView(v);
    }

    void toast(String s) {
        Toast.makeText(this, s, Toast.LENGTH_LONG).show();
    }
}
