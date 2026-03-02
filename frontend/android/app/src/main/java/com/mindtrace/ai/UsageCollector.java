package com.mindtrace.ai;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.os.Build;
import android.os.Process;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

public class UsageCollector {

    public static class DayUsageSnapshot {
        public String date;
        public Map<String, Long> appUsageMinutes;
        public long nightUsageMinutes;
        public int unlockCount;

        public DayUsageSnapshot(String date, Map<String, Long> appUsageMinutes, long nightUsageMinutes, int unlockCount) {
            this.date = date;
            this.appUsageMinutes = appUsageMinutes;
            this.nightUsageMinutes = nightUsageMinutes;
            this.unlockCount = unlockCount;
        }
    }

    public static boolean hasUsagePermission(Context context) {
        AppOpsManager appOps = (AppOpsManager) context.getSystemService(Context.APP_OPS_SERVICE);
        int mode;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            mode = appOps.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.getPackageName());
        } else {
            mode = appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.getPackageName());
        }

        return mode == AppOpsManager.MODE_ALLOWED;
    }

    public static List<DayUsageSnapshot> collectLast7Days(Context context) {
        List<DayUsageSnapshot> output = new ArrayList<>();
        UsageStatsManager usageStatsManager = (UsageStatsManager) context.getSystemService(Context.USAGE_STATS_SERVICE);
        SimpleDateFormat dateFormat = new SimpleDateFormat("yyyy-MM-dd", Locale.US);

        for (int i = 6; i >= 0; i--) {
            Calendar start = Calendar.getInstance();
            start.add(Calendar.DAY_OF_YEAR, -i);
            start.set(Calendar.HOUR_OF_DAY, 0);
            start.set(Calendar.MINUTE, 0);
            start.set(Calendar.SECOND, 0);
            start.set(Calendar.MILLISECOND, 0);

            Calendar end = (Calendar) start.clone();
            end.add(Calendar.DAY_OF_YEAR, 1);

            long startMs = start.getTimeInMillis();
            long endMs = end.getTimeInMillis();

            Map<String, Long> appMinutes = appUsageByDay(usageStatsManager, startMs, endMs);
            long nightUsageMinutes = estimateNightUsageMinutes(usageStatsManager, startMs, endMs);
            int unlockCount = unlockCountByDay(usageStatsManager, startMs, endMs);

            output.add(
                    new DayUsageSnapshot(
                            dateFormat.format(new Date(startMs)),
                            appMinutes,
                            nightUsageMinutes,
                            unlockCount
                    )
            );
        }

        return output;
    }

    private static Map<String, Long> appUsageByDay(UsageStatsManager manager, long startMs, long endMs) {
        List<UsageStats> statsList = manager.queryUsageStats(UsageStatsManager.INTERVAL_DAILY, startMs, endMs);
        Map<String, Long> appUsageMinutes = new HashMap<>();

        for (UsageStats stats : statsList) {
            long minutes = stats.getTotalTimeInForeground() / (1000 * 60);
            if (minutes > 0) {
                appUsageMinutes.put(stats.getPackageName(), minutes);
            }
        }

        return appUsageMinutes;
    }

    private static long estimateNightUsageMinutes(UsageStatsManager manager, long startMs, long endMs) {
        // Night usage window: 11 PM to 6 AM (local).
        Calendar nightStart = Calendar.getInstance();
        nightStart.setTimeInMillis(startMs);
        nightStart.set(Calendar.HOUR_OF_DAY, 23);
        nightStart.set(Calendar.MINUTE, 0);

        Calendar nightEnd = Calendar.getInstance();
        nightEnd.setTimeInMillis(startMs);
        nightEnd.add(Calendar.DAY_OF_YEAR, 1);
        nightEnd.set(Calendar.HOUR_OF_DAY, 6);
        nightEnd.set(Calendar.MINUTE, 0);

        List<UsageStats> nightStats = manager.queryUsageStats(
                UsageStatsManager.INTERVAL_DAILY,
                nightStart.getTimeInMillis(),
                nightEnd.getTimeInMillis()
        );

        long totalNightMs = 0;
        for (UsageStats stats : nightStats) {
            totalNightMs += stats.getTotalTimeInForeground();
        }

        return totalNightMs / (1000 * 60);
    }

    private static int unlockCountByDay(UsageStatsManager manager, long startMs, long endMs) {
        UsageEvents events = manager.queryEvents(startMs, endMs);
        UsageEvents.Event event = new UsageEvents.Event();
        int unlockCount = 0;

        while (events.hasNextEvent()) {
            events.getNextEvent(event);
            if (event.getEventType() == UsageEvents.Event.KEYGUARD_HIDDEN) {
                unlockCount++;
            }
        }

        return unlockCount;
    }
}
