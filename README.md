# Editor PDF

Editor de PDF en un solo archivo HTML. Se abre con doble clic en Edge o Chrome; los documentos se procesan en tu computadora.

## Descargar

En [Releases](https://github.com/andreshv05-create/EDITOR-PDF/releases/latest), descarga `EditorPDF.html`.

El editor avisa cuando hay una versión nueva (requiere que este repositorio sea público). El OCR necesita internet.

## Funciones

Unir y ordenar páginas, editar y agregar texto, OCR, resaltar, dibujar, censurar, firma, imágenes, formularios, numeración y marca de agua.

## Publicar una versión nueva

1. Cambia el código en `src/`.
2. Sube el número en `VERSION`.
3. Ejecuta `npm install` y `python build.py`.
4. Haz commit y push a `main`: el lanzamiento se crea solo.

Incluye pdf.js (Apache-2.0, Mozilla), pdf-lib (MIT) y las fuentes y decodificadores de pdf.js. El OCR usa Tesseract.js (Apache-2.0).
