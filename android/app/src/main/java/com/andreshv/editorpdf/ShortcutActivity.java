package com.andreshv.editorpdf;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

/**
 * Los accesos directos del icono pasan por aquí: así Android no cierra la pantalla
 * principal (y no se pierde lo que estuviera sin guardar).
 */
public class ShortcutActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        startActivity(new Intent(this, MainActivity.class).setAction(getIntent().getAction()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        finish();
    }
}
