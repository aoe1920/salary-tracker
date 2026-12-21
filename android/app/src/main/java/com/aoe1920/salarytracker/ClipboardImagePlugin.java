package com.aoe1920.salarytracker;

import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;

@CapacitorPlugin(name = "ClipboardImage")
public class ClipboardImagePlugin extends Plugin {
    @PluginMethod
    public void copyImage(PluginCall call) {
        String base64 = call.getString("base64", "");
        String fileName = call.getString("fileName", "shift_table.png");
        if (base64 == null || base64.isEmpty()) {
            call.reject("Empty image data");
            return;
        }
        try {
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            Context context = getContext();
            File cacheFile = new File(context.getCacheDir(), fileName.replaceAll("[^a-zA-Z0-9._-]", "_"));
            try (FileOutputStream out = new FileOutputStream(cacheFile)) {
                out.write(bytes);
                out.flush();
            }
            String authority = context.getPackageName() + ".fileprovider";
            Uri uri = FileProvider.getUriForFile(context, authority, cacheFile);
            ClipboardManager clipboard = (ClipboardManager) context.getSystemService(Context.CLIPBOARD_SERVICE);
            if (clipboard == null) {
                call.reject("Clipboard unavailable");
                return;
            }
            ClipData clip = ClipData.newUri(context.getContentResolver(), "image/png", uri);
            clipboard.setPrimaryClip(clip);
            call.resolve();
        } catch (Exception e) {
            call.reject(e.getMessage() != null ? e.getMessage() : "Copy failed");
        }
    }
}
