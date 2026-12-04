# Editor PDF

Editor de PDF en un solo archivo HTML. Se abre con doble clic en Edge o Chrome; los documentos se procesan en tu computadora.

## Descargar

En [Releases](https://github.com/andreshv05-create/EDITOR-PDF/releases/latest), descarga `EditorPDF.html`.

El editor descargado avisa cuando hay una versión nueva.

## Android

Descarga `EditorPDF.apk` del último lanzamiento. El APK se publica cuando el repositorio tiene los secretos `ANDROID_KEYSTORE_B64` y `ANDROID_KEYSTORE_PASSWORD` (se crean con `crear-firma.ps1`).

## Instalar como aplicación web

Abre https://andreshv05-create.github.io/EDITOR-PDF/ en Edge o Chrome y pulsa **Instalar app**. Se actualiza sola y funciona sin internet después de la primera carga.

## Funciones

Unir, ordenar y dividir páginas; editar y agregar texto; OCR sin internet; buscar; resaltar, dibujar y censurar; firmas y sellos; formularios; numeración y marca de agua; comprimir, exportar y proteger con contraseña; enderezar escaneos; imprimir. En Android además: escáner, borrador mágico, resumen, preguntas, datos a tabla, lectura en voz alta y traducción (con Google ML Kit; los idiomas se descargan la primera vez).

En el teléfono además: escanear con la cámara, borrador automático, bloqueo con huella, relleno rápido, favoritos, carpetas, credencial por ambos lados en una hoja, filtros de escaneo, firma desde una foto, selección múltiple, respaldo con contraseña, rúbrica en todas las páginas, recorte, lector de QR y tema claro u oscuro. Exporta también a Word (solo texto).

## Publicar una versión nueva

1. Cambia el código en `src/`.
2. Sube el número en `VERSION`.
3. Ejecuta `npm install` y `python build.py`.
4. Haz commit y push a `main`: el lanzamiento se crea solo.

Incluye pdf.js (Apache-2.0, Mozilla), pdf-lib (MIT) y las fuentes y decodificadores de pdf.js. El OCR usa Tesseract.js (Apache-2.0).
