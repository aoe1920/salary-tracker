package com.aoe1920.salarytracker;

import android.app.Activity;
import android.os.CancellationSignal;
import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.NoCredentialException;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

@CapacitorPlugin(name = "GoogleAuth")
public class GoogleAuthPlugin extends Plugin {
    @PluginMethod
    public void signIn(PluginCall call) {
        String serverClientId = call.getString("serverClientId", "");
        if (serverClientId == null || serverClientId.trim().isEmpty()) {
            call.reject("Missing Google Web Client ID");
            return;
        }

        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Activity unavailable");
            return;
        }

        String trimmedId = serverClientId.trim();
        CredentialManager credentialManager = CredentialManager.create(activity);

        GetGoogleIdOption googleIdOption = new GetGoogleIdOption.Builder()
            .setFilterByAuthorizedAccounts(false)
            .setServerClientId(trimmedId)
            .setAutoSelectEnabled(false)
            .build();

        GetCredentialRequest primaryRequest = new GetCredentialRequest.Builder()
            .addCredentialOption(googleIdOption)
            .build();

        requestCredential(activity, credentialManager, primaryRequest, call, () -> {
            GetSignInWithGoogleOption signInOption = new GetSignInWithGoogleOption.Builder(trimmedId).build();
            GetCredentialRequest fallbackRequest = new GetCredentialRequest.Builder()
                .addCredentialOption(signInOption)
                .build();
            requestCredential(activity, credentialManager, fallbackRequest, call, null);
        });
    }

    private void requestCredential(
        Activity activity,
        CredentialManager credentialManager,
        GetCredentialRequest request,
        PluginCall call,
        Runnable onNoCredentialFallback
    ) {
        CancellationSignal cancellationSignal = new CancellationSignal();
        credentialManager.getCredentialAsync(
            activity,
            request,
            cancellationSignal,
            ContextCompat.getMainExecutor(activity),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse response) {
                    Credential credential = response.getCredential();
                    if (credential instanceof CustomCredential
                        && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())) {
                        try {
                            GoogleIdTokenCredential googleCredential = GoogleIdTokenCredential.createFrom(credential.getData());
                            JSObject result = new JSObject();
                            result.put("idToken", googleCredential.getIdToken());
                            call.resolve(result);
                        } catch (Exception ex) {
                            call.reject(ex.getMessage() != null ? ex.getMessage() : "Invalid Google credential");
                        }
                        return;
                    }
                    call.reject("Unsupported credential type");
                }

                @Override
                public void onError(@NonNull GetCredentialException ex) {
                    if (ex instanceof GetCredentialCancellationException) {
                        call.reject("cancelled", "CANCELLED");
                        return;
                    }
                    if (ex instanceof NoCredentialException && onNoCredentialFallback != null) {
                        onNoCredentialFallback.run();
                        return;
                    }
                    if (ex instanceof NoCredentialException) {
                        call.reject("No credentials available", "NO_CREDENTIALS");
                        return;
                    }
                    call.reject(ex.getMessage() != null ? ex.getMessage() : "Google Sign-In failed");
                }
            }
        );
    }
}
