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
# avisos de licencia de las librerias incluidas
libs = '<!-- Incluye pdf.js (Apache-2.0, Mozilla), pdf-lib (MIT, Andrew Dillon) y las fuentes y decodificadores que acompañan a pdf.js. -->\n' + libs
js = (ROOT/'src/app.js').read_text(encoding='utf-8').replace('__VERSION__', VERSION).replace('/*ASSETS*/{}', json.dumps(assets))
html = (ROOT/'src/app.html').read_text(encoding='utf-8').replace('<!--LIBS-->', libs).replace('//APP', safe(js))
(ROOT/'EditorPDF.html').write_text(html, encoding='utf-8')
print(len(html)//1024, 'KB')
