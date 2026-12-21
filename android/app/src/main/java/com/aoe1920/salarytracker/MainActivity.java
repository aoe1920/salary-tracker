package com.aoe1920.salarytracker;

import android.content.SharedPreferences;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        SharedPreferences prefs = getSharedPreferences("CapacitorStorage", MODE_PRIVATE);
        String theme = prefs.getString("st_v3_theme", "light");
        int bgColor = Color.parseColor("dark".equals(theme) ? "#131314" : "#F8F9FA");
        getWindow().setBackgroundDrawable(new ColorDrawable(bgColor));
        registerPlugin(UpdaterPlugin.class);
        registerPlugin(GoogleAuthPlugin.class);
        registerPlugin(ClipboardImagePlugin.class);
        super.onCreate(savedInstanceState);
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setBackgroundColor(bgColor);
        }
    }
}
