"""Pantalla de teléfono y puente de la app de Android (simulado)."""
import base64, io, os, pathlib, sys
import pypdf
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'test/out'
fake = """window._saved=[];window.Android={ready(){},begin(){this.p=[]},chunk(c){this.p.push(atob(c))},
end(n,m){window._saved.push([n,m,this.p.join('')]);setTimeout(()=>window.saved(true),50)}};"""
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={'width': 384, 'height': 780}, has_touch=True, is_mobile=True)
    pg = c.new_page(); pg.add_init_script(fake)
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('dialog', lambda d: (print('alerta:', d.message), d.accept()))
    pg.route('https://api.github.com/**', lambda r: r.abort())
    pg.goto((ROOT/'EditorPDF.html').as_uri()); pg.screenshot(path=str(OUT/'m0.png'))
    pg.set_input_files('#fOpen', str(OUT/'a.pdf')); pg.wait_for_selector('.page'); pg.wait_for_timeout(1500)
    pg.screenshot(path=str(OUT/'m1.png'))
    if pg.locator('.page').first.bounding_box()['width'] > 384: errors.append('la página no cabe')
    if pg.locator('#side').is_visible(): errors.append('la barra lateral tapa')
    pg.tap('#bPages'); pg.screenshot(path=str(OUT/'m2.png')); pg.locator('.th').nth(1).tap()
    if pg.locator('#side').is_visible(): errors.append('la barra no se cierra')
    pg.tap('#bSave'); pg.wait_for_timeout(2000)
    saved = pg.evaluate('window._saved.map(s=>[s[0],s[1],s[2].slice(0,5),s[2].length])')
    print('guardado por la app:', saved)
    if not saved or saved[0][2] != '%PDF-': errors.append('no se entregó el PDF a la app')
    if 'Guardado' not in pg.inner_text('#status'): errors.append(pg.inner_text('#status'))
    # un PDF grande (varios MB): se entrega a la app por partes y debe llegar completo
    Image.frombytes('RGB', (1500, 1900), os.urandom(1500*1900*3)).save(OUT/'grande.pdf', quality=95)
    pg.set_input_files('#fOpen', str(OUT/'grande.pdf')); pg.wait_for_timeout(4000)
    pg.evaluate('window._saved = []'); pg.tap('#bSave'); pg.wait_for_timeout(8000)
    size = pg.evaluate('window._saved[0] ? window._saved[0][2].length : 0')
    print('grande: %d bytes entregados, estado: %s' % (size, pg.inner_text('#status')))
    if size < 1_000_000: errors.append('no se guardó el PDF grande')
    else:
        data = base64.b64decode(pg.evaluate('btoa(window._saved[0][2].slice(0, 9000000))'))
        if len(pypdf.PdfReader(io.BytesIO(data)).pages) != 1: errors.append('PDF grande dañado')
    b.close()
print(errors)
sys.exit(1 if errors else 0)
