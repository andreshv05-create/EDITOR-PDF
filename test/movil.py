"""Pantalla de teléfono y puente de la app de Android (simulado)."""
import base64, io, os, pathlib, sys
import pypdf
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'test/out'
fake = """window._saved=[];window.Android={ready(){},begin(){this.p=[]},chunk(c){this.p.push(atob(c))},
share(n){window._shared=[n,this.p.join('').length]},end(n,m){window._saved.push([n,m,this.p.join('')]);setTimeout(()=>window.saved(true),50)}};"""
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
    if pg.locator('.page').first.bounding_box()['width'] > 384 or pg.locator('.page').first.bounding_box()['width'] < 330: errors.append('la página no ocupa el ancho')
    for sel_ in ['#mTop', '#mBottom']:
        if not pg.locator(sel_).is_visible(): errors.append('falta ' + sel_)
    if pg.locator('#side').is_visible(): errors.append('la barra lateral tapa')
    pg.tap('#mPages'); pg.screenshot(path=str(OUT/'m2.png')); pg.locator('.th').nth(1).tap()
    if pg.locator('#side').is_visible(): errors.append('la barra no se cierra')
    pg.tap('#mEdit'); pg.screenshot(path=str(OUT/'m3.png')); pg.locator('#mSheet button').nth(1).tap()
    if not pg.locator('#mChip').is_visible(): errors.append('no aparece el aviso de herramienta')
    pg.locator('.page').nth(1).tap(position={'x': 120, 'y': 200}); pg.fill('#t', 'Hola desde el teléfono'); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(500)
    pg.screenshot(path=str(OUT/'m4.png'))
    if not pg.locator('#mDel').is_visible(): errors.append('no se puede borrar la selección')
    pg.tap('#mDone'); pg.tap('#mHigh'); pg.tap('#mDone')
    pg.tap('#mShare'); pg.wait_for_timeout(1500)
    if not pg.evaluate('window._shared && window._shared[1] > 1000'): errors.append('no compartió')
    pg.tap('#mSave'); pg.wait_for_timeout(2500)
    saved = pg.evaluate('window._saved.map(s=>[s[0],s[1],s[2].slice(0,5),s[2].length])')
    print('guardado por la app:', saved)
    if not saved or saved[0][2] != '%PDF-': errors.append('no se entregó el PDF a la app')
    if 'Guardado' not in pg.inner_text('#status'): errors.append(pg.inner_text('#status'))
    # un PDF grande (varios MB): se entrega a la app por partes y debe llegar completo
    Image.frombytes('RGB', (1500, 1900), os.urandom(1500*1900*3)).save(OUT/'grande.pdf', quality=95)
    pg.set_input_files('#fOpen', str(OUT/'grande.pdf')); pg.wait_for_timeout(4000)
    pg.evaluate('window._saved = []'); pg.tap('#mSave'); pg.wait_for_timeout(8000)
    size = pg.evaluate('window._saved[0] ? window._saved[0][2].length : 0')
    print('grande: %d bytes entregados, estado: %s' % (size, pg.inner_text('#status')))
    if size < 1_000_000: errors.append('no se guardó el PDF grande')
    else:
        data = base64.b64decode(pg.evaluate('btoa(window._saved[0][2].slice(0, 9000000))'))
        if len(pypdf.PdfReader(io.BytesIO(data)).pages) != 1: errors.append('PDF grande dañado')
    # inicio con recientes: volver, filtrar y reabrir
    pg.tap('#mBack'); pg.wait_for_timeout(1500); pg.screenshot(path=str(OUT/'m5.png'))
    names = pg.locator('.doc b').all_inner_texts(); print('recientes:', names)
    if not {'a.pdf', 'grande.pdf', 'a_editado.pdf'} <= set(names): errors.append('faltan recientes')
    pg.reload(); pg.wait_for_timeout(1500)
    if pg.locator('.doc').count() < 3: errors.append('los recientes no se conservan')
    pg.fill('#mFilter', 'a_editado')
    pg.wait_for_timeout(300); pg.locator('.doc').first.tap(); pg.wait_for_selector('.page'); pg.wait_for_timeout(800)
    if pg.locator('.page').count() != 3: errors.append('no reabrió el reciente')
    if pg.evaluate('window.goBack()') != 'stay' or pg.evaluate('window.goBack()') != 'exit': errors.append('botón atrás')
    b.close()
print(errors)
sys.exit(1 if errors else 0)
