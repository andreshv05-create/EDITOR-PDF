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
