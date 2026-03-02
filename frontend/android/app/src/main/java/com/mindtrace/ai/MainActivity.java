package com.mindtrace.ai;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Register custom plugin so JavaScript can call Android UsageStats APIs.
        registerPlugin(MindTraceUsagePlugin.class);
        registerPlugin(MindTraceInterventionPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
