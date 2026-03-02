import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.mindtrace.ai",
  appName: "MindTrace AI",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
};

export default config;
