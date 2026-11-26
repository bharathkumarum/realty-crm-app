package com.realty.crm;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.provider.CallLog;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.util.Calendar;

/** Reads new calls from the phone's call log and sends them to the CRM Google Sheet. */
public class CallSync {

    static final String PREFS = "crm";

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** URL saved in the app, or the one built into config.xml */
    static String appUrl(Context c) {
        String u = prefs(c).getString("url", "");
        if (u == null || u.trim().isEmpty()) u = c.getString(R.string.app_url);
        return u == null ? "" : u.trim();
    }

    static String key(Context c) {
        String k = prefs(c).getString("key", "");
        return k == null ? "" : k.trim();
    }

    static boolean ready(Context c) {
        return !appUrl(c).isEmpty() && !key(c).isEmpty();
    }

    static boolean hasPermission(Context c) {
        return c.checkSelfPermission("android.permission.READ_CALL_LOG") == PackageManager.PERMISSION_GRANTED;
    }

    /** Only calls made AFTER this moment are sent (old call history is not uploaded). */
    static void startFromNowIfNeeded(Context c) {
        if (prefs(c).getLong("lastCallTime", 0L) == 0L) {
            prefs(c).edit().putLong("lastCallTime", System.currentTimeMillis()).apply();
        }
    }

    /** Sends all new calls. Returns how many were sent. Safe to call often. */
    static synchronized int syncNow(Context c) {
        if (!ready(c) || !hasPermission(c)) return 0;
        SharedPreferences p = prefs(c);
        long last = p.getLong("lastCallTime", 0L);
        if (last == 0L) {
            startFromNowIfNeeded(c);
            return 0;
        }
        boolean workHoursOnly = p.getBoolean("workHoursOnly", false);
        int sent = 0;
        Cursor cur = null;
        try {
            cur = c.getContentResolver().query(
                    CallLog.Calls.CONTENT_URI,
                    new String[]{CallLog.Calls.NUMBER, CallLog.Calls.CACHED_NAME, CallLog.Calls.TYPE,
                            CallLog.Calls.DURATION, CallLog.Calls.DATE},
                    CallLog.Calls.DATE + " > ?",
                    new String[]{String.valueOf(last)},
                    CallLog.Calls.DATE + " ASC");
            if (cur == null) return 0;
            while (cur.moveToNext()) {
                String number = cur.getString(0);
                String name = cur.getString(1);
                int type = cur.getInt(2);
                long duration = cur.getLong(3);
                long date = cur.getLong(4);

                String direction = null;
                if (type == CallLog.Calls.OUTGOING_TYPE) direction = "outgoing";
                else if (type == CallLog.Calls.INCOMING_TYPE) direction = "incoming";
                else if (type == CallLog.Calls.MISSED_TYPE || type == CallLog.Calls.REJECTED_TYPE) direction = "missed";

                boolean shouldSend = direction != null && number != null && number.trim().length() > 0
                        && (!workHoursOnly || inWorkHours(date));
                if (shouldSend) {
                    if (!send(c, number, name, direction, duration, date)) {
                        break; // no internet or server problem: try again later from this call
                    }
                    sent++;
                }
                last = date;
                p.edit().putLong("lastCallTime", last).apply();
            }
        } catch (Exception e) {
            // ignore, will retry on the next call or in 15 minutes
        } finally {
            if (cur != null) cur.close();
        }
        if (sent > 0) {
            p.edit()
             .putLong("lastSyncAt", System.currentTimeMillis())
             .putInt("syncedCount", p.getInt("syncedCount", 0) + sent)
             .apply();
        }
        return sent;
    }

    /** Monday to Saturday, 8 AM to 9 PM */
    static boolean inWorkHours(long time) {
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(time);
        int day = cal.get(Calendar.DAY_OF_WEEK);
        int hour = cal.get(Calendar.HOUR_OF_DAY);
        return day != Calendar.SUNDAY && hour >= 8 && hour < 21;
    }

    static String enc(String s) throws Exception {
        return URLEncoder.encode(s == null ? "" : s, "UTF-8");
    }

    static boolean send(Context c, String number, String name, String direction, long duration, long when) {
        HttpURLConnection con = null;
        try {
            String base = appUrl(c);
            String q = "key=" + enc(key(c))
                    + "&type=" + direction
                    + "&number=" + enc(number)
                    + "&name=" + enc(name)
                    + "&duration=" + duration
                    + "&when=" + when;
            URL url = new URL(base + (base.contains("?") ? "&" : "?") + q);
            con = (HttpURLConnection) url.openConnection();
            con.setConnectTimeout(20000);
            con.setReadTimeout(40000);
            con.setInstanceFollowRedirects(true);
            int code = con.getResponseCode();
            if (code != 200) return false;
            BufferedReader r = new BufferedReader(new InputStreamReader(con.getInputStream(), "UTF-8"));
            String body = r.readLine();
            r.close();
            if (body != null && body.trim().startsWith("Wrong key")) {
                prefs(c).edit().putString("lastError", "Wrong key - check the key in app settings").apply();
                return false;
            }
            boolean ok = body != null && body.trim().startsWith("OK");
            prefs(c).edit().putString("lastError", ok ? "" : "Server did not reply OK").apply();
            return ok;
        } catch (Exception e) {
            prefs(c).edit().putString("lastError", "No internet / server not reachable").apply();
            return false;
        } finally {
            if (con != null) con.disconnect();
        }
    }
}
