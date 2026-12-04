package com.andreshv.editorpdf;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.os.SystemClock;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;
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

import android.content.pm.ApplicationInfo;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;

import com.google.mlkit.common.model.RemoteModelManager;
import com.google.mlkit.nl.translate.TranslateLanguage;
import com.google.mlkit.nl.translate.TranslateRemoteModel;
import com.google.mlkit.nl.translate.Translation;
import com.google.mlkit.nl.translate.Translator;
import com.google.mlkit.nl.translate.TranslatorOptions;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.json.JSONArray;

/** El editor es la misma página, empaquetada dentro de la app. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final int PICK = 1, SAVE = 2, CAMERA = 3, UNLOCK = 4;
    private static final long GRACE = 30_000;
    private FrameLayout root;
    private View cover;
    private boolean authenticating, locked, askUnlock;
    private long leftAt;
    private Runnable afterAuth;

    private WebView web;
    private TextToSpeech speech;
    private boolean speechReady;
    private Runnable pendingSpeech;
    private ValueCallback<Uri[]> chooser;
    private OutputStream pending;
    private JSONArray shared;
    private String shortcut;
    private final ArrayList<Uri> outgoing = new ArrayList<>();
    private boolean pageReady;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        root = new FrameLayout(this);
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
                    if ("/shared".equals(url.getPath())) {
                        int i = Integer.parseInt(url.getQueryParameter("i"));
                        return new WebResourceResponse("application/octet-stream", null, new FileInputStream(new File(getCacheDir(), "shared" + i)));
                    }
                    if ("/capture".equals(url.getPath()))
                        return new WebResourceResponse("image/jpeg", null, new FileInputStream(captureFile()));
                    if ("/index.html".equals(url.getPath()))
                        return new WebResourceResponse("text/html", "utf-8", getAssets().open("index.html"));
                } catch (IOException | NumberFormatException e) {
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
                // los respaldos no tienen un tipo conocido: se permite elegir cualquier archivo
                if (accept.contains("pdf")) intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/pdf", "image/png", "image/jpeg"});
                else if (accept.contains("image")) intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/*"});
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

        if (lockOn()) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            lock();
        }
        if (state == null) takeShortcut(getIntent());
        receive(getIntent());
        web.loadUrl("https://" + HOST + "/index.html");
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        takeShortcut(intent);   // se entrega al reanudar, después de revisar el bloqueo
        receive(intent);
        deliverShared();
    }

    /** PDF o fotos abiertos o compartidos desde otra app. */
    private void receive(Intent intent) {
        List<Uri> uris = new ArrayList<>();
        String action = intent.getAction();
        if (Intent.ACTION_VIEW.equals(action) && intent.getData() != null) uris.add(intent.getData());
        else if (Intent.ACTION_SEND.equals(action)) {
            Uri one = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (one != null) uris.add(one);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(action)) {
            ArrayList<Uri> many = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (many != null) uris.addAll(many);
        }
        JSONArray list = new JSONArray();
        for (Uri uri : uris) {
            if (uri == null || !"content".equals(uri.getScheme()) || list.length() >= 30) continue;
            try (InputStream in = getContentResolver().openInputStream(uri);
                 OutputStream out = new FileOutputStream(new File(getCacheDir(), "shared" + list.length()))) {
                copy(in, out);
                String type = getContentResolver().getType(uri);
                if (type == null) type = "application/pdf";
                String name = type.startsWith("image/") ? "foto.jpg" : "documento.pdf";
                try (Cursor c = getContentResolver().query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
                    if (c != null && c.moveToFirst() && c.getString(0) != null) name = c.getString(0);
                }
                list.put(new JSONObject().put("name", name).put("type", type));
            } catch (Exception e) {
                Toast.makeText(this, "No se pudo abrir el archivo", Toast.LENGTH_LONG).show();
            }
        }
        if (list.length() > 0) shared = list;
    }

    private void deliverShared() {
        if (!pageReady || shared == null) return;
        web.evaluateJavascript("window.openShared(" + shared + ")", null);
        shared = null;
    }

    /* ---------- traducción ---------- */
    private void translateNext(Translator translator, JSONArray input, JSONArray output, int i) {
        if (isDestroyed()) {
            translator.close();
            return;
        }
        if (i >= input.length()) {
            translator.close();
            web.evaluateJavascript("window.translated(true, " + output + ")", null);
            return;
        }
        String text = input.optString(i);
        if (i % 5 == 0) web.evaluateJavascript("window.translationStep(" + (i + 1) + ", " + input.length() + ")", null);
        if (text.isEmpty()) {
            output.put("");
            translateNext(translator, input, output, i + 1);
            return;
        }
        translator.translate(text)
                .addOnSuccessListener(result -> {
                    output.put(result);
                    translateNext(translator, input, output, i + 1);
                })
                .addOnFailureListener(e -> translationFailed(translator, e));
    }

    private void translationFailed(Translator translator, Exception e) {
        if (translator != null) translator.close();
        Log.w("EditorPDF", "traducción", e);
        web.evaluateJavascript("window.translated(false, " + JSONObject.quote(String.valueOf(e.getMessage())) + ")", null);
    }

    /* ---------- lectura en voz alta ---------- */
    private void say(String text, String lang, float rate, int id) {
        if (speech == null) {
            pendingSpeech = () -> say(text, lang, rate, id);
            speech = new TextToSpeech(getApplicationContext(), status -> runOnUiThread(() -> {
                Runnable next = pendingSpeech;
                pendingSpeech = null;
                if (status != TextToSpeech.SUCCESS) {
                    speech = null;
                    spoke(id, false);
                    return;
                }
                speechReady = true;
                speech.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override
                    public void onStart(String utterance) { }

                    @Override
                    public void onDone(String utterance) {
                        runOnUiThread(() -> spoke(Integer.parseInt(utterance), true));
                    }

                    @Override
                    public void onError(String utterance) {
                        runOnUiThread(() -> spoke(Integer.parseInt(utterance), false));
                    }
                });
                if (next != null) next.run();
            }));
            return;
        }
        if (!speechReady) {
            pendingSpeech = () -> say(text, lang, rate, id);
            return;
        }
        Locale locale = "en".equals(lang) ? Locale.US : new Locale("es", "MX");
        if (speech.setLanguage(locale) < TextToSpeech.LANG_AVAILABLE) {
            spoke(id, false);
            return;
        }
        preferOfflineVoice(locale);
        speech.setSpeechRate(rate);
        if (speech.speak(text, TextToSpeech.QUEUE_FLUSH, null, String.valueOf(id)) != TextToSpeech.SUCCESS) spoke(id, false);
    }

    // si la voz elegida necesita internet, se cambia por una instalada en el teléfono
    private void preferOfflineVoice(Locale locale) {
        try {
            Voice current = speech.getVoice();
            if (current == null || !current.isNetworkConnectionRequired()) return;
            for (Voice voice : speech.getVoices())
                if (voice.getLocale().getLanguage().equals(locale.getLanguage()) && !voice.isNetworkConnectionRequired()
                        && !voice.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) {
                    speech.setVoice(voice);
                    return;
                }
        } catch (Exception e) {
            Log.w("EditorPDF", "voz", e);
        }
    }

    private void spoke(int id, boolean ok) {
        if (!isDestroyed()) web.evaluateJavascript("window.spoke(" + id + ", " + ok + ")", null);
    }

    /* ---------- accesos directos del icono ---------- */
    private void takeShortcut(Intent intent) {
        String action = intent.getAction();
        if ("com.andreshv.editorpdf.SCAN".equals(action)) shortcut = "scan";
        else if ("com.andreshv.editorpdf.CARD".equals(action)) shortcut = "card";
    }

    private void deliverShortcut() {
        if (!pageReady || locked || shortcut == null) return;
        web.evaluateJavascript("window.shortcut && window.shortcut('" + shortcut + "')", null);
        shortcut = null;
    }

    /* ---------- bloqueo con huella o PIN del teléfono ---------- */
    private SharedPreferences prefs() { return getSharedPreferences("editor", MODE_PRIVATE); }
    private boolean lockOn() { return prefs().getBoolean("lock", false); }

    private void lock() {
        locked = true;
        askUnlock = true;
        if (cover == null) {
            LinearLayout box = new LinearLayout(this);
            box.setOrientation(LinearLayout.VERTICAL);
            box.setGravity(Gravity.CENTER);
            box.setBackgroundColor(0xFF17181C);
            box.setClickable(true);
            TextView title = new TextView(this);
            title.setText("Editor PDF bloqueado");
            title.setTextColor(0xFFFFFFFF);
            title.setTextSize(20);
            title.setPadding(0, 0, 0, 40);
            Button open = new Button(this);
            open.setText("Desbloquear");
            open.setOnClickListener(v -> unlock());
            box.addView(title);
            box.addView(open, new LinearLayout.LayoutParams(-2, -2));
            cover = box;
            root.addView(cover, new FrameLayout.LayoutParams(-1, -1));
        }
        web.setVisibility(View.INVISIBLE);
        cover.setVisibility(View.VISIBLE);
    }

    private void unlock() {
        authenticate(() -> {
            locked = false;
            cover.setVisibility(View.GONE);
            web.setVisibility(View.VISIBLE);
            deliverShortcut();
        });
    }

    /** Pide huella, rostro o el PIN del teléfono y ejecuta la acción solo si se confirma. */
    private void authenticate(Runnable success) {
        KeyguardManager keyguard = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
        if (!keyguard.isDeviceSecure()) {
            // sin bloqueo en el teléfono no hay con qué comprobar: no se deja encerrado al usuario
            Toast.makeText(this, "Primero pon huella o PIN en los ajustes del teléfono", Toast.LENGTH_LONG).show();
            if (locked) success.run();
            return;
        }
        if (authenticating) return;
        authenticating = true;
        afterAuth = success;
        if (Build.VERSION.SDK_INT >= 30) {
            new BiometricPrompt.Builder(this)
                    .setTitle("Editor PDF")
                    .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                    .build()
                    .authenticate(new CancellationSignal(), getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                        @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) { authenticated(true); }
                        @Override public void onAuthenticationError(int code, CharSequence message) { authenticated(false); }
                    });
        } else {
            startActivityForResult(keyguard.createConfirmDeviceCredentialIntent("Editor PDF", null), UNLOCK);
        }
    }

    private void authenticated(boolean ok) {
        authenticating = false;
        Runnable next = afterAuth;
        afterAuth = null;
        if (ok && next != null) next.run();
    }

    @Override
    protected void onStop() {
        super.onStop();
        // la lectura se pausa al salir de la app
        pendingSpeech = null;
        if (speech != null) {
            speech.stop();
            web.evaluateJavascript("window.speechStopped && window.speechStopped()", null);
        }
        if (!authenticating) leftAt = SystemClock.elapsedRealtime();
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (lockOn() && !authenticating && leftAt != 0 && SystemClock.elapsedRealtime() - leftAt > GRACE) lock();
        leftAt = 0;
    }

    @Override
    protected void onPostResume() {
        super.onPostResume();
        if (askUnlock && !authenticating) {
            askUnlock = false;
            unlock();
        }
        deliverShortcut();
    }

    private File captureFile() {
        File dir = new File(getCacheDir(), "share");
        dir.mkdirs();
        return new File(dir, "captura.jpg");
    }

    private static void copy(InputStream in, OutputStream out) throws IOException {
        byte[] buffer = new byte[65536];
        for (int n; (n = in.read(buffer)) > 0; ) out.write(buffer, 0, n);
    }

    private class Bridge {
        @JavascriptInterface
        public void ready() {
            runOnUiThread(() -> {
                pageReady = true;
                deliverShared();
                deliverShortcut();
                // solo en la compilación de pruebas (la publicada no es "debuggable")
                if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0 && getIntent().getBooleanExtra("autoprueba", false))
                    web.evaluateJavascript("window.selfTest()", null);
            });
        }

        /** Abre la cámara del teléfono; la foto queda en un archivo temporal de la app. */
        @JavascriptInterface
        public void capture() {
            runOnUiThread(() -> {
                File photo = captureFile();
                photo.delete();
                Uri uri = new Uri.Builder().scheme("content").authority(getPackageName() + ".share").appendPath(photo.getName()).build();
                Intent camera = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, uri)
                        .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                camera.setClipData(ClipData.newRawUri("foto", uri));
                try {
                    startActivityForResult(camera, CAMERA);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "No se pudo abrir la cámara", Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface
        public void print(String name) throws IOException {
            pending.close();
            pending = null;
            File file = new File(getCacheDir(), "print.pdf");
            if (!new File(getCacheDir(), "saving").renameTo(file)) throw new IOException("no se pudo preparar");
            runOnUiThread(() -> ((PrintManager) getSystemService(Context.PRINT_SERVICE)).print(name, new PrintDocumentAdapter() {
                @Override
                public void onLayout(PrintAttributes old, PrintAttributes now, CancellationSignal cancel, LayoutResultCallback callback, Bundle extras) {
                    if (cancel.isCanceled()) callback.onLayoutCancelled();
                    else callback.onLayoutFinished(new PrintDocumentInfo.Builder(name + ".pdf")
                            .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).build(), true);
                }

                @Override
                public void onWrite(PageRange[] ranges, ParcelFileDescriptor target, CancellationSignal cancel, WriteResultCallback callback) {
                    try (InputStream in = new FileInputStream(file); OutputStream out = new FileOutputStream(target.getFileDescriptor())) {
                        copy(in, out);
                        callback.onWriteFinished(new PageRange[]{PageRange.ALL_PAGES});
                    } catch (IOException e) {
                        callback.onWriteFailed(e.getMessage());
                    }
                }
            }, null));
        }

        @JavascriptInterface
        public void theme(boolean light) {
            runOnUiThread(() -> {
                int color = light ? 0xFFFFFFFF : 0xFF17181C;
                root.setBackgroundColor(color);
                web.setBackgroundColor(color);
                getWindow().setStatusBarColor(color);
                getWindow().setNavigationBarColor(color);
                if (Build.VERSION.SDK_INT >= 30) {
                    int bars = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                    getWindow().getInsetsController().setSystemBarsAppearance(light ? bars : 0, bars);
                }
            });
        }

        @JavascriptInterface
        public boolean lockEnabled() { return lockOn(); }

        /** Activar o quitar el bloqueo exige confirmar la identidad. */
        @JavascriptInterface
        public void setLock(boolean on) {
            runOnUiThread(() -> authenticate(() -> {
                prefs().edit().putBoolean("lock", on).apply();
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                web.evaluateJavascript("window.lockChanged(" + on + ")", null);
            }));
        }

        /** Varios archivos: se agrega cada uno (recibido por partes) y al final se comparten juntos. */
        @JavascriptInterface
        public void shareAdd(String name) throws IOException {
            pending.close();
            pending = null;
            File dir = new File(getCacheDir(), "share");
            if (outgoing.isEmpty()) {
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) f.delete();
            }
            dir.mkdirs();
            String safe = name.replaceAll("[\\\\/:*?\"<>|]", "_");
            if (safe.startsWith(".")) safe = "documento" + safe;
            File target = new File(dir, safe);
            for (int i = 2; target.exists(); i++) target = new File(dir, i + "_" + safe);
            if (!new File(getCacheDir(), "saving").renameTo(target)) throw new IOException("no se pudo preparar");
            outgoing.add(new Uri.Builder().scheme("content").authority(getPackageName() + ".share").appendPath(target.getName()).build());
        }

        @JavascriptInterface
        public void shareAll() {
            if (outgoing.isEmpty()) return;
            ArrayList<Uri> uris = new ArrayList<>(outgoing);
            outgoing.clear();
            Intent send = new Intent(Intent.ACTION_SEND_MULTIPLE).setType("*/*").putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            ClipData clip = ClipData.newRawUri("archivos", uris.get(0));
            for (int i = 1; i < uris.size(); i++) clip.addItem(new ClipData.Item(uris.get(i)));
            send.setClipData(clip);
            runOnUiThread(() -> startActivity(Intent.createChooser(send, "Compartir")));
        }

        /** Traduce una lista de frases en el teléfono; descarga el idioma si falta. */
        @JavascriptInterface
        public void translate(String json, String from, String to) {
            runOnUiThread(() -> {
                try {
                    JSONArray input = new JSONArray(json);
                    String source = TranslateLanguage.fromLanguageTag(from), target = TranslateLanguage.fromLanguageTag(to);
                    if (source == null || target == null) throw new IllegalArgumentException("idioma no disponible");
                    Translator translator = Translation.getClient(new TranslatorOptions.Builder()
                            .setSourceLanguage(source).setTargetLanguage(target).build());
                    web.evaluateJavascript("window.translationStep(0, 0)", null);
                    translator.downloadModelIfNeeded()
                            .addOnSuccessListener(done -> translateNext(translator, input, new JSONArray(), 0))
                            .addOnFailureListener(e -> translationFailed(translator, e));
                } catch (Exception e) {
                    translationFailed(null, e);
                }
            });
        }

        @JavascriptInterface
        public void deleteLanguages() {
            RemoteModelManager models = RemoteModelManager.getInstance();
            models.getDownloadedModels(TranslateRemoteModel.class).addOnSuccessListener(found -> {
                for (TranslateRemoteModel model : found)
                    if (!TranslateLanguage.ENGLISH.equals(model.getLanguage())) models.deleteDownloadedModel(model);
                Toast.makeText(MainActivity.this, "Idiomas descargados borrados", Toast.LENGTH_SHORT).show();
            });
        }

        /** Lee un trozo de texto; al terminar avisa con window.spoke(id, ok). */
        @JavascriptInterface
        public void speak(String text, String lang, double rate, int id) {
            runOnUiThread(() -> say(text, lang, (float) rate, id));
        }

        @JavascriptInterface
        public void stopSpeaking() {
            runOnUiThread(() -> {
                pendingSpeech = null;
                if (speech != null) speech.stop();
            });
        }

        @JavascriptInterface
        public void keepAwake(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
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
        if (request == UNLOCK) {
            authenticated(result == RESULT_OK);
        } else if (request == CAMERA) {
            boolean ok = result == RESULT_OK && captureFile().length() > 0;
            web.evaluateJavascript("window.captured(" + ok + ")", null);
        } else if (request == PICK && chooser != null) {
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
        if (locked) {
            moveTaskToBack(true);
            return;
        }
        web.evaluateJavascript("window.goBack ? window.goBack() : 'exit'", value -> {
            if ("\"exit\"".equals(value)) finish();
        });
    }

    @Override
    protected void onDestroy() {
        for (int i = 0; i < 30; i++) new File(getCacheDir(), "shared" + i).delete();
        new File(getCacheDir(), "print.pdf").delete();
        captureFile().delete();
        if (speech != null) speech.shutdown();
        web.destroy();
        super.onDestroy();
    }
}
