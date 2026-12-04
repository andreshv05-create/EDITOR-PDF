#!/bin/bash
# Instala la app, la abre y comprueba que la página cargue dentro sin errores.
set -e
adb install -r EditorPDF.apk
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
