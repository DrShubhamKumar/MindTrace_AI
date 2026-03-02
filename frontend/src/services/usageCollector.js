import { Capacitor, registerPlugin } from "@capacitor/core";

const MindTraceUsage = registerPlugin("MindTraceUsage");
const MindTraceIntervention = registerPlugin("MindTraceIntervention");

export async function requestUsagePermission() {
  if (!(Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android")) {
    return { granted: true, mode: "web" };
  }

  return MindTraceUsage.requestUsagePermission();
}

export async function requestUsageSnapshot() {
  if (!(Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android")) {
    return {
      deviceId: "web-simulator",
      days: [
        {
          date: "2026-02-17",
          appUsage: [
            { appName: "YouTube", minutes: 132 },
            { appName: "Instagram", minutes: 74 },
            { appName: "Chrome", minutes: 42 },
          ],
          nightUsageMinutes: 118,
          unlockCount: 80,
        },
        {
          date: "2026-02-18",
          appUsage: [
            { appName: "YouTube", minutes: 95 },
            { appName: "Instagram", minutes: 52 },
            { appName: "WhatsApp", minutes: 49 },
          ],
          nightUsageMinutes: 64,
          unlockCount: 62,
        },
        {
          date: "2026-02-19",
          appUsage: [
            { appName: "YouTube", minutes: 48 },
            { appName: "Chrome", minutes: 55 },
            { appName: "Classroom", minutes: 40 },
          ],
          nightUsageMinutes: 28,
          unlockCount: 36,
        },
      ],
    };
  }

  return MindTraceUsage.getUsageSnapshot();
}

export async function getInterventionConfig() {
  if (!(Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android")) {
    return {
      focusLockEnabled: false,
      delayEnabled: false,
      delaySeconds: 12,
      grayscaleEnabled: false,
    };
  }

  return MindTraceIntervention.getInterventionConfig();
}

export async function setInterventionConfig(config) {
  if (!(Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android")) {
    return config;
  }

  return MindTraceIntervention.setInterventionConfig(config);
}

export async function openInterventionSettings() {
  if (!(Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android")) {
    return { opened: false };
  }

  return MindTraceIntervention.openInterventionSettings();
}
