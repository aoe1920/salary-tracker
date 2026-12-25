package com.aoe1920.salarytracker;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "AppUpdater")
public class UpdaterPlugin extends Plugin {
    private static final int MAX_REDIRECTS = 6;
    private final AtomicBoolean cancelled = new AtomicBoolean(false);
    private volatile HttpURLConnection activeConnection = null;

    @PluginMethod
    public void cancelDownload(PluginCall call) {
        cancelled.set(true);
        HttpURLConnection conn = activeConnection;
        if (conn != null) {
            new Thread(() -> {
                try {
                    conn.disconnect();
                } catch (Exception ignored) {
                }
            }).start();
        }
        JSObject result = new JSObject();
        result.put("cancelled", true);
        call.resolve(result);
    }

    @PluginMethod
    public void getAbi(PluginCall call) {
        JSObject result = new JSObject();
        String abi = Build.SUPPORTED_ABIS != null && Build.SUPPORTED_ABIS.length > 0
                ? Build.SUPPORTED_ABIS[0]
                : "unknown";
        result.put("abi", abi);
        call.resolve(result);
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String apkUrl = call.getString("url");
        if (apkUrl == null || apkUrl.trim().isEmpty()) {
            call.reject("Missing APK url");
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getContext().getPackageManager().canRequestPackageInstalls()) {
            Intent settingsIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
            settingsIntent.setData(Uri.parse("package:" + getContext().getPackageName()));
            settingsIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(settingsIntent);
            JSObject result = new JSObject();
            result.put("needsPermission", true);
            call.resolve(result);
            return;
        }

        cancelled.set(false);

        new Thread(() -> {
            HttpURLConnection conn = null;
            InputStream input = null;
            FileOutputStream output = null;
            File apkFile = null;
            try {
                String currentUrl = apkUrl;
                int redirects = 0;
                while (redirects < MAX_REDIRECTS) {
                    if (cancelled.get()) {
                        JSObject res = new JSObject();
                        res.put("cancelled", true);
                        call.resolve(res);
                        return;
                    }
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    activeConnection = conn;
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "SalaryTracker-Android");
                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_PERM
                            || code == HttpURLConnection.HTTP_MOVED_TEMP
                            || code == HttpURLConnection.HTTP_SEE_OTHER
                            || code == 307
                            || code == 308) {
                        String location = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (location == null || location.isEmpty()) {
                            throw new IllegalStateException("Redirect missing location");
                        }
                        currentUrl = new URL(url, location).toString();
                        redirects++;
                        continue;
                    }
                    if (code < 200 || code >= 300) {
                        throw new IllegalStateException("HTTP " + code);
                    }
                    break;
                }

                if (conn == null) {
                    throw new IllegalStateException("Connection failed");
                }

                File updateDir = new File(getContext().getCacheDir(), "updates");
                if (!updateDir.exists()) {
                    updateDir.mkdirs();
                }
                apkFile = new File(updateDir, "salary-tracker-update.apk");
                if (apkFile.exists()) {
                    apkFile.delete();
                }

                long total = conn.getContentLengthLong();
                long downloaded = 0;
                long lastEmit = 0;

                input = conn.getInputStream();
                output = new FileOutputStream(apkFile);
                byte[] buffer = new byte[16384];
                int count;
                while ((count = input.read(buffer)) != -1) {
                    if (cancelled.get()) {
                        output.close();
                        output = null;
                        input.close();
                        input = null;
                        if (apkFile.exists()) apkFile.delete();
                        JSObject res = new JSObject();
                        res.put("cancelled", true);
                        call.resolve(res);
                        return;
                    }
                    output.write(buffer, 0, count);
                    downloaded += count;
                    long now = System.currentTimeMillis();
                    if (now - lastEmit >= 120 || (total > 0 && downloaded >= total)) {
                        lastEmit = now;
                        int percent = total > 0 ? (int) Math.min(100, Math.round((downloaded * 100.0) / total)) : -1;
                        JSObject progress = new JSObject();
                        progress.put("percent", percent);
                        progress.put("downloaded", downloaded);
                        progress.put("total", total);
                        notifyListeners("progress", progress);
                    }
                }
                output.flush();
                output.close();
                output = null;
                input.close();
                input = null;

                if (cancelled.get()) {
                    if (apkFile.exists()) apkFile.delete();
                    JSObject res = new JSObject();
                    res.put("cancelled", true);
                    call.resolve(res);
                    return;
                }

                Uri apkUri = FileProvider.getUriForFile(
                        getContext(),
                        getContext().getPackageName() + ".fileprovider",
                        apkFile
                );
                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(installIntent);

                JSObject result = new JSObject();
                result.put("started", true);
                call.resolve(result);
            } catch (Exception e) {
                if (cancelled.get()) {
                    if (apkFile != null && apkFile.exists()) apkFile.delete();
                    JSObject res = new JSObject();
                    res.put("cancelled", true);
                    call.resolve(res);
                } else {
                    call.reject(e.getMessage() != null ? e.getMessage() : "Download failed");
                }
            } finally {
                activeConnection = null;
                try {
                    if (output != null) output.close();
                } catch (Exception ignored) {
                }
                try {
                    if (input != null) input.close();
                } catch (Exception ignored) {
                }
                if (conn != null) conn.disconnect();
            }
        }).start();
    }
}
