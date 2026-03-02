package com.mindtrace.ai;

import android.content.Context;
import android.content.Intent;
import android.provider.Settings;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;

import java.util.List;
import java.util.Map;

@CapacitorPlugin(name = "MindTraceUsage")
public class MindTraceUsagePlugin extends Plugin {

    @PluginMethod
    public void requestUsagePermission(PluginCall call) {
        boolean granted = UsageCollector.hasUsagePermission(getContext());

        // If not granted, open the official Android Usage Access Settings page.
        if (!granted) {
            Intent intent = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        }

        JSObject response = new JSObject();
        response.put("granted", granted);
        call.resolve(response);
    }

    @PluginMethod
    public void getUsageSnapshot(PluginCall call) {
        Context context = getContext();

        if (!UsageCollector.hasUsagePermission(context)) {
            call.reject("Usage Access permission not granted.");
            return;
        }

        JSObject payload = new JSObject();
        payload.put("deviceId", Settings.Secure.getString(context.getContentResolver(), Settings.Secure.ANDROID_ID));

        JSArray dayArray = new JSArray();
        List<UsageCollector.DayUsageSnapshot> snapshots = UsageCollector.collectLast7Days(context);

        for (UsageCollector.DayUsageSnapshot daySnapshot : snapshots) {
            JSObject dayJson = new JSObject();
            dayJson.put("date", daySnapshot.date);
            dayJson.put("nightUsageMinutes", daySnapshot.nightUsageMinutes);
            dayJson.put("unlockCount", daySnapshot.unlockCount);

            JSArray appUsage = new JSArray();
            for (Map.Entry<String, Long> appEntry : daySnapshot.appUsageMinutes.entrySet()) {
                JSObject appJson = new JSObject();
                appJson.put("appName", appEntry.getKey());
                appJson.put("minutes", appEntry.getValue());
                appUsage.put(appJson);
            }

            try {
                dayJson.put("appUsage", appUsage);
            } catch (JSONException exception) {
                call.reject("Failed to build app usage JSON.", exception);
                return;
            }

            dayArray.put(dayJson);
        }

        try {
            payload.put("days", dayArray);
            call.resolve(payload);
        } catch (JSONException exception) {
            call.reject("Failed to build usage snapshot JSON.", exception);
        }
    }
}
