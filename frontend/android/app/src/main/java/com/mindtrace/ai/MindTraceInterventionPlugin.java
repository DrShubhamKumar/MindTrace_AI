package com.mindtrace.ai;

import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MindTraceIntervention")
public class MindTraceInterventionPlugin extends Plugin {

    private static final String PREFS_NAME = "mindtrace_intervention_prefs";
    private static final String KEY_FOCUS_LOCK = "focus_lock_enabled";
    private static final String KEY_DELAY = "delay_enabled";
    private static final String KEY_DELAY_SECONDS = "delay_seconds";
    private static final String KEY_GRAYSCALE = "grayscale_enabled";

    @PluginMethod
    public void getInterventionConfig(PluginCall call) {
        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);

        JSObject response = new JSObject();
        response.put("focusLockEnabled", prefs.getBoolean(KEY_FOCUS_LOCK, false));
        response.put("delayEnabled", prefs.getBoolean(KEY_DELAY, false));
        response.put("delaySeconds", prefs.getInt(KEY_DELAY_SECONDS, 12));
        response.put("grayscaleEnabled", prefs.getBoolean(KEY_GRAYSCALE, false));

        call.resolve(response);
    }

    @PluginMethod
    public void setInterventionConfig(PluginCall call) {
        boolean focusLock = call.getBoolean("focusLockEnabled", false);
        boolean delay = call.getBoolean("delayEnabled", false);
        int delaySeconds = call.getInt("delaySeconds", 12);
        boolean grayscale = call.getBoolean("grayscaleEnabled", false);

        SharedPreferences prefs = getContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
                .putBoolean(KEY_FOCUS_LOCK, focusLock)
                .putBoolean(KEY_DELAY, delay)
                .putInt(KEY_DELAY_SECONDS, delaySeconds)
                .putBoolean(KEY_GRAYSCALE, grayscale)
                .apply();

        JSObject response = new JSObject();
        response.put("success", true);
        response.put("focusLockEnabled", focusLock);
        response.put("delayEnabled", delay);
        response.put("delaySeconds", delaySeconds);
        response.put("grayscaleEnabled", grayscale);

        call.resolve(response);
    }

    @PluginMethod
    public void openInterventionSettings(PluginCall call) {
        // Optional: open a dedicated intervention settings activity.
        // For now, just confirm the request.
        JSObject response = new JSObject();
        response.put("opened", true);
        call.resolve(response);
    }
}
