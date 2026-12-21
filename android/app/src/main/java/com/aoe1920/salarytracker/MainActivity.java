package com.aoe1920.salarytracker;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(UpdaterPlugin.class);
        registerPlugin(GoogleAuthPlugin.class);
        registerPlugin(ClipboardImagePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
