"""Pantalla de teléfono y puente de la app de Android (simulado)."""
import base64, io, os, pathlib, sys
import pypdf
from PIL import Image, ImageDraw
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
    # ---- v1.4 ----
    def home():
        pg.evaluate('window.goBack()'); pg.wait_for_timeout(500)
    pg.goto((ROOT/'EditorPDF.html').as_uri()); pg.wait_for_timeout(1200)
    if pg.locator('#mDiscard').count(): pg.tap('#mDiscard'); pg.wait_for_timeout(300)
    # escáner: hoja inclinada sobre mesa oscura
    photo = Image.new('RGB', (1200, 1600), (60, 45, 35)); d = ImageDraw.Draw(photo)
    quad = [(210, 190), (990, 260), (1080, 1380), (130, 1310)]
    d.polygon(quad, fill=(235, 232, 225))
    for i in range(12): d.line([(300, 400+i*60), (900, 440+i*60)], fill=(40, 40, 40), width=12)
    photo.save(OUT/'foto.jpg')
    with pg.expect_file_chooser() as fc: pg.locator('#mActions button').nth(1).tap()
    fc.value.set_files(str(OUT/'foto.jpg')); pg.wait_for_selector('#mScanOk'); pg.wait_for_timeout(500)
    found = pg.locator('#mScan polygon').get_attribute('points')
    got = [tuple(map(float, x.split(','))) for x in found.split()]
    print('esquinas:', [(round(x), round(y)) for x, y in got])
    if any(abs(x-a) > 25 or abs(y-c) > 25 for (x, y), (a, c) in zip(got, quad)): errors.append('esquinas mal detectadas')
    pg.screenshot(path=str(OUT/'s1.png')); pg.tap('#mScanOk'); pg.wait_for_timeout(800); pg.screenshot(path=str(OUT/'s2.png'))
    with pg.expect_file_chooser() as fc: pg.locator('#mScanBar button').nth(1).tap()
    fc.value.set_files(str(OUT/'foto.jpg')); pg.wait_for_selector('#mScanOk'); pg.tap('#mScanOk'); pg.tap('#mScanEnd'); pg.wait_for_timeout(1500)
    if pg.locator('.page').count() != 2: errors.append('el escaneo no creó 2 páginas')
    if pg.inner_text('#mPage') != '1 / 2': errors.append('contador: ' + pg.inner_text('#mPage'))
    pg.tap('#mPage'); pg.fill('#t', '2'); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(500)
    if pg.inner_text('#mPage') != '2 / 2': errors.append('ir a página: ' + pg.inner_text('#mPage'))
    # relleno rápido
    def firm(n):
        pg.tap('#mFirm'); pg.locator('#mSheet button').nth(n).tap(); pg.wait_for_timeout(200)
    r = pg.locator('.page').nth(1).bounding_box()
    firm(1); pg.touchscreen.tap(r['x']+80, r['y']+120); firm(2); pg.touchscreen.tap(r['x']+160, r['y']+120); pg.tap('#mDone')
    if pg.locator('.page').nth(1).locator('svg text').count() < 1 or pg.locator('.page').nth(1).locator('svg path').count() < 1: errors.append('relleno rápido')
    pg.screenshot(path=str(OUT/'s3.png'))
    # asa grande
    pg.touchscreen.tap(r['x']+95, r['y']+118); pg.wait_for_timeout(300)
    handle = pg.locator('.handle')
    if not handle.count() or handle.first.bounding_box()['width'] < 24: errors.append('asa pequeña')
    pg.tap('#mDone')
    # nombre y borrador: se recarga como si Android cerrara la app
    pg.tap('#mTitle'); pg.fill('#t', 'Mi escaneo'); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(2500)
    pg.reload(); pg.wait_for_timeout(1500)
    if not pg.locator('#mDraft').count(): errors.append('no ofrece el borrador')
    pg.screenshot(path=str(OUT/'s4.png')); pg.tap('#mRestore'); pg.wait_for_timeout(1500)
    if pg.locator('.page').count() != 2 or pg.inner_text('#mTitle') != 'Mi escaneo' or pg.locator('.page svg path').count() < 1: errors.append('borrador incompleto')
    pg.tap('#mSave'); pg.wait_for_timeout(3000); pg.reload(); pg.wait_for_timeout(1500)
    if pg.locator('#mDraft').count(): errors.append('el borrador sigue tras guardar')
    # borrador con PDF original
    pg.locator('.doc', has_text='a.pdf').first.tap(); pg.wait_for_selector('.page'); pg.wait_for_timeout(800)
    pg.tap('#mHigh'); r = pg.locator('.page').first.bounding_box()
    pg.mouse.move(r['x']+30, r['y']+40); pg.mouse.down(); pg.mouse.move(r['x']+200, r['y']+60, steps=4); pg.mouse.up(); pg.wait_for_timeout(2500)
    pg.reload(); pg.wait_for_timeout(1500); pg.tap('#mRestore'); pg.wait_for_timeout(1500)
    if pg.locator('.page').count() != 3 or pg.locator('.page svg rect').count() < 1: errors.append('borrador de PDF')
    home(); pg.wait_for_timeout(800)
    # favoritos y tema
    pg.locator('.doc', has_text='a.pdf').last.locator('.star').tap(); pg.wait_for_timeout(500)
    if not pg.locator('.doc').first.locator('.star.fav').count(): errors.append('favorito no queda arriba')
    pg.tap('#mSettings'); pg.locator('#mSheet button').nth(1).tap(); pg.wait_for_timeout(300)
    if 'light' not in pg.get_attribute('body', 'class'): errors.append('tema claro')
    pg.screenshot(path=str(OUT/'s5.png'))
    # fotos compartidas desde otra app (la app las sirve en /shared?i=N)
    jpg = base64.b64encode((OUT/'foto.jpg').read_bytes()).decode()
    pg.tap('#mBack') if pg.locator('#mBack').is_visible() else None
    pg.evaluate("""async data => {
      const real = window.fetch, bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
      window.fetch = (u, o) => String(u).startsWith('/shared') ? Promise.resolve(new Response(new Blob([bytes]))) : real(u, o);
      await window.openShared([{name: '1.jpg', type: 'image/jpeg'}, {name: '2.jpg', type: 'image/jpeg'}]);
      window.fetch = real;
    }""", jpg)
    pg.wait_for_timeout(1500)
    if pg.locator('.page').count() != 2: errors.append('fotos compartidas: %d páginas' % pg.locator('.page').count())
    # imprimir entrega el PDF a la app
    pg.evaluate("() => { window._printed = null; window.Android.print = n => { window._printed = [n, window.Android.p.join('').slice(0, 5)]; }; }")
    pg.tap('#mMore'); pg.locator('#mSheet button', has_text='Imprimir').tap(); pg.wait_for_timeout(2500)
    if (pg.evaluate('window._printed') or ['', ''])[1] != '%PDF-': errors.append('imprimir')
    b.close()
print(errors)
sys.exit(1 if errors else 0)
