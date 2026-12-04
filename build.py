import base64, pathlib, re, json
import os
ROOT = pathlib.Path(__file__).resolve().parent
N = pathlib.Path(os.environ.get('NODE_MODULES', ROOT/'node_modules'))
VERSION = (ROOT/'VERSION').read_text(encoding='utf-8').strip()
P = N/'pdfjs-dist'
safe = lambda s: s.replace('</script', '<\\/script').replace('<!--', '<\\!--')
assets = {f.name: base64.b64encode(f.read_bytes()).decode()
          for f in [*sorted((P/'standard_fonts').iterdir()), P/'wasm/jbig2.wasm', P/'wasm/openjpeg.wasm', P/'wasm/qcms_bg.wasm']
          if f.suffix in ('.pfb', '.ttf', '.wasm')}
strip = lambda s: re.sub(r'//# sourceMappingURL=\S+', '', s)
libs = ''
for kind, path in [('', N/'pdf-lib/dist/pdf-lib.min.js'), (' type="module"', P/'legacy/build/pdf.worker.min.mjs'), (' type="module"', P/'legacy/build/pdf.min.mjs')]:
    libs += f'<script{kind}>\n{safe(strip(path.read_text(encoding='utf-8')))}\n</script>\n'
# OCR incluido (se agrega si sus paquetes están instalados; en GitHub es obligatorio)
if (N/'tesseract.js').exists():
    b64 = lambda f: base64.b64encode((N/f).read_bytes()).decode()
    libs += f'<script>\n{safe(strip((N/"tesseract.js/dist/tesseract.min.js").read_text(encoding="utf-8")))}\n</script>\n'
    for name, f in [('ocr-worker', 'tesseract.js/dist/worker.min.js'),
                    ('ocr-core', 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js'),
                    ('ocr-spa', '@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz'),
                    ('ocr-eng', '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz')]:
        libs += f'<script type="text/plain" id="{name}">{b64(f)}</script>\n'
elif os.environ.get('REQUIRE_OCR'):
    raise SystemExit('Faltan los paquetes de OCR')
# lector de códigos QR (igual que el OCR: obligatorio en GitHub)
if (N/'jsqr/dist/jsQR.js').exists():
    libs += f'<script>\n{safe(strip((N/"jsqr/dist/jsQR.js").read_text(encoding="utf-8")))}\n</script>\n'
elif os.environ.get('REQUIRE_OCR'):
    raise SystemExit('Falta el paquete del lector QR')
# avisos de licencia de las librerias incluidas
libs = '<!-- Incluye pdf.js (Apache-2.0, Mozilla), pdf-lib (MIT, Andrew Dillon) y las fuentes y decodificadores que acompañan a pdf.js; Tesseract.js y sus datos de idioma (Apache-2.0); jsQR (Apache-2.0). -->\n' + libs
js = '\n'.join((ROOT/'src'/f).read_text(encoding='utf-8') for f in ['app.js', 'extra.js', 'mobile.js']).replace('__VERSION__', VERSION).replace('/*ASSETS*/{}', json.dumps(assets))
html = (ROOT/'src/app.html').read_text(encoding='utf-8').replace('<!--LIBS-->', libs).replace('//APP', safe(js))
(ROOT/'EditorPDF.html').write_text(html, encoding='utf-8')
print(len(html)//1024, 'KB')
