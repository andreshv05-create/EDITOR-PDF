#!/bin/bash
# Instala la app, la abre y comprueba que la página cargue dentro sin errores.
set -e
# la publicada solo trae librerías de teléfono
! unzip -l EditorPDF.apk | grep "lib/x86"
unzip -l EditorPDF.apk | grep -q "lib/arm64-v8a/"
unzip -l EditorPDF.apk | grep -q "lib/armeabi-v7a/"
ls -l EditorPDF.apk
# se prueba la firmada si el emulador puede con ARM; si no, la de pruebas
adb install -r EditorPDF.apk || { echo "el emulador no ejecuta ARM: se usa la de pruebas"; adb install -r android/app/build/outputs/apk/debug/app-debug.apk; }
adb logcat -c
adb shell am start -W -n com.andreshv.editorpdf/.MainActivity
for i in $(seq 1 45); do
  adb logcat -d -s EditorPDF:* | grep -q "EditorPDF listo" && break
  sleep 4
done
echo "--- registro de la app ---"
adb logcat -d -s EditorPDF:* AndroidRuntime:E | cut -c1-300 | tail -30
adb logcat -d -s EditorPDF:* | grep -q "EditorPDF listo"
! adb logcat -d -s EditorPDF:* | grep -E " ERROR |Uncaught"
! adb logcat -d -s AndroidRuntime:E | grep -q com.andreshv.editorpdf
echo "ok   la app abre"

# traducción: con la compilación de pruebas (descarga el idioma de verdad)
adb uninstall com.andreshv.editorpdf > /dev/null
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -W -n com.andreshv.editorpdf/.MainActivity --ez autoprueba true
for i in $(seq 1 60); do
  adb logcat -d -s EditorPDF:* | grep -q "autoprueba traducción" && break
  sleep 5
done
adb logcat -d -s EditorPDF:* AndroidRuntime:E | cut -c1-300 | tail -20
! adb logcat -d -s AndroidRuntime:E | grep -q com.andreshv.editorpdf
adb logcat -d -s EditorPDF:* | grep "autoprueba traducción:" | grep -qi "contrato"
echo "ok   traduce en el teléfono"
