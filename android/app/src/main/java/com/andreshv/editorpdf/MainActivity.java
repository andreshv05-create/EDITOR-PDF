package com.andreshv.editorpdf;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.util.Log;
import android.view.WindowInsets;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** El editor es la misma página, empaquetada dentro de la app. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int PICK = 1, SAVE = 2;

    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private OutputStream pending;
    private String sharedName;
    private boolean pageReady;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        FrameLayout root = new FrameLayout(this);
        root.addView(web);
        root.setBackgroundColor(0xFF17181C);
        web.setBackgroundColor(0xFF17181C);
        // Android 15 dibuja bajo las barras del sistema: se deja el margen
        if (Build.VERSION.SDK_INT >= 30) {
            root.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.ime() | WindowInsets.Type.displayCutout());
                view.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);

        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        web.addJavascriptInterface(new Bridge(), "Android");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (!HOST.equals(url.getHost())) return null;
                try {
                    if ("/shared".equals(url.getPath()))
                        return new WebResourceResponse("application/pdf", null, new FileInputStream(new File(getCacheDir(), "shared.pdf")));
                    if ("/index.html".equals(url.getPath()))
                        return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html"));
                } catch (IOException e) {
                    Log.e("EditorPDF", "recurso", e);
                }
                return new WebResourceResponse("text/plain", "utf-8", 404, "No existe", null, new ByteArrayInputStream(new byte[0]));
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (HOST.equals(url.getHost())) return false;
                // cualquier enlace externo se abre en el navegador, nunca dentro de la app
                if ("https".equals(url.getScheme())) startActivity(new Intent(Intent.ACTION_VIEW, url));
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                String accept = String.join(",", params.getAcceptTypes());
                intent.putExtra(Intent.EXTRA_MIME_TYPES, accept.contains("pdf")
                        ? new String[]{"application/pdf", "image/png", "image/jpeg"} : new String[]{"image/*"});
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, params.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE);
                startActivityForResult(intent, PICK);
                return true;
            }

            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                Log.i("EditorPDF", m.messageLevel() + " " + m.message());
                return true;
            }
        });

        receive(getIntent());
        web.loadUrl("https://" + HOST + "/index.html");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        receive(intent);
        deliverShared();
    }

    /** PDF abierto o compartido desde otra app. */
    private void receive(Intent intent) {
        Uri uri = null;
        if (Intent.ACTION_VIEW.equals(intent.getAction())) uri = intent.getData();
        else if (Intent.ACTION_SEND.equals(intent.getAction())) uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        if (uri == null || !"content".equals(uri.getScheme())) return;
        try (InputStream in = getContentResolver().openInputStream(uri);
             OutputStream out = new FileOutputStream(new File(getCacheDir(), "shared.pdf"))) {
            copy(in, out);
            sharedName = "documento.pdf";
            try (Cursor c = getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
                if (c != null && c.moveToFirst() && c.getString(0) != null) sharedName = c.getString(0);
            }
        } catch (Exception e) {
            Toast.makeText(this, "No se pudo abrir el archivo", Toast.LENGTH_LONG).show();
        }
    }

    private void deliverShared() {
        if (!pageReady || sharedName == null) return;
        web.evaluateJavascript("window.openShared(" + JSONObject.quote(sharedName) + ")", null);
        sharedName = null;
    }

    private static void copy(InputStream in, OutputStream out) throws IOException {
        byte[] buffer = new byte[65536];
        for (int n; (n = in.read(buffer)) > 0; ) out.write(buffer, 0, n);
    }

    private class Bridge {
        @JavascriptInterface
        public void ready() {
            runOnUiThread(() -> { pageReady = true; deliverShared(); });
        }

        /** Comparte el archivo recibido por partes. */
        @JavascriptInterface
        public void share(String name) throws IOException {
            pending.close();
            pending = null;
            File dir = new File(getCacheDir(), "share");
            File[] old = dir.listFiles();
            if (old != null) for (File f : old) f.delete();
            dir.mkdirs();
            String safe = name.replaceAll("[\\\\/:*?\"<>|]", "_");
            if (safe.startsWith(".")) safe = "documento" + safe;
            if (!new File(getCacheDir(), "saving").renameTo(new File(dir, safe))) throw new IOException("no se pudo preparar");
            Uri uri = new Uri.Builder().scheme("content").authority(getPackageName() + ".share").appendPath(safe).build();
            Intent send = new Intent(Intent.ACTION_SEND).setType("application/pdf").putExtra(Intent.EXTRA_STREAM, uri)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            send.setClipData(ClipData.newRawUri(safe, uri));
            runOnUiThread(() -> startActivity(Intent.createChooser(send, "Compartir PDF")));
        }

        @JavascriptInterface
        public void begin() throws IOException {
            if (pending != null) pending.close();
            pending = new FileOutputStream(new File(getCacheDir(), "saving"));
        }

        @JavascriptInterface
        public void chunk(String base64) throws IOException {
            pending.write(Base64.decode(base64, Base64.DEFAULT));
        }

        /** Pregunta dónde guardar y avisa a la página del resultado. */
        @JavascriptInterface
        public void end(String name, String mime) throws IOException {
            pending.close();
            pending = null;
            Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(mime).putExtra(Intent.EXTRA_TITLE, name);
            runOnUiThread(() -> startActivityForResult(intent, SAVE));
        }
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        if (request == PICK && chooser != null) {
            Uri[] uris = null;
            if (result == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    uris = new Uri[data.getClipData().getItemCount()];
                    for (int i = 0; i < uris.length; i++) uris[i] = data.getClipData().getItemAt(i).getUri();
                } else if (data.getData() != null) uris = new Uri[]{data.getData()};
            }
            chooser.onReceiveValue(uris);
            chooser = null;
        } else if (request == SAVE) {
            boolean ok = false;
            if (result == RESULT_OK && data != null && data.getData() != null) {
                try (InputStream in = new FileInputStream(new File(getCacheDir(), "saving"));
                     OutputStream out = getContentResolver().openOutputStream(data.getData(), "wt")) {
                    copy(in, out);
                    ok = true;
                } catch (Exception e) {
                    Toast.makeText(this, "No se pudo guardar", Toast.LENGTH_LONG).show();
                }
            }
            new File(getCacheDir(), "saving").delete();
            web.evaluateJavascript("window.saved(" + ok + ")", null);
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.goBack ? window.goBack() : 'exit'", value -> {
            if ("\"exit\"".equals(value)) finish();
        });
    }

    @Override
    protected void onDestroy() {
        new File(getCacheDir(), "shared.pdf").delete();
        web.destroy();
        super.onDestroy();
    }
}
