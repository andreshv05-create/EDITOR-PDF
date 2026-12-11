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
    pg.tap('#mDone'); pg.tap('#mMark'); pg.locator('#mSheet button', has_text='Resaltar').tap(); pg.tap('#mDone')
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
    with pg.expect_file_chooser() as fc: pg.tap('#mScanNext')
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
    pg.tap('#mMark'); pg.locator('#mSheet button', has_text='Resaltar').tap(); r = pg.locator('.page').first.bounding_box()
    pg.mouse.move(r['x']+30, r['y']+40); pg.mouse.down(); pg.mouse.move(r['x']+200, r['y']+60, steps=4); pg.mouse.up(); pg.wait_for_timeout(2500)
    pg.reload(); pg.wait_for_timeout(1500); pg.tap('#mRestore'); pg.wait_for_timeout(1500)
    if pg.locator('.page').count() != 3 or pg.locator('.page svg rect').count() < 1: errors.append('borrador de PDF')
    home(); pg.wait_for_timeout(800)
    # favoritos y tema
    pg.locator('.doc', has_text='a.pdf').last.locator('.star').tap(); pg.wait_for_timeout(500)
    if not pg.locator('.doc').first.locator('.star.fav').count(): errors.append('favorito no queda arriba')
    pg.tap('#mSettings'); pg.tap('#mSet [data-theme=light]'); pg.wait_for_timeout(300); pg.tap('#mSetBack')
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
    # ---- v1.5 ----
    def fresh():
        pg.goto((ROOT/'EditorPDF.html').as_uri()); pg.wait_for_timeout(1200)
        if pg.locator('#mDiscard').count(): pg.tap('#mDiscard'); pg.wait_for_timeout(300)
    def shoot(locator, path):
        with pg.expect_file_chooser() as fc: locator.tap()
        fc.value.set_files(str(path))
    def action(name): return pg.locator('#mActions button', has_text=name)
    fresh()
    pg.screenshot(path=str(OUT/'v0.png'))
    # credencial: frente y reverso en una sola hoja a tamaño real
    def card(color, name):
        im = Image.new('RGB', (1600, 1200), (45, 40, 38)); d = ImageDraw.Draw(im)
        d.polygon([(260, 300), (1340, 340), (1320, 1010), (240, 970)], fill=color)
        d.rectangle((330, 420, 620, 800), fill=(120, 90, 80))
        for i in range(5): d.line([(700, 480+i*80), (1220, 500+i*80)], fill=(30, 30, 30), width=18)
        im.save(OUT/name); return OUT/name
    front, rear = card((190, 220, 205), 'frente.jpg'), card((225, 200, 215), 'reverso.jpg')
    shoot(action('Credencial'), front); pg.wait_for_selector('#mScanOk'); pg.tap('#mScanOk'); pg.wait_for_selector('#mScanNext')
    pg.screenshot(path=str(OUT/'v1.png'))
    shoot(pg.locator('#mScanNext'), rear); pg.wait_for_selector('#mScanOk'); pg.tap('#mScanOk'); pg.tap('#mScanEnd'); pg.wait_for_timeout(1500)
    pg.screenshot(path=str(OUT/'v2.png'))
    if pg.locator('.page').count() != 1: errors.append('credencial: debe ser 1 hoja')
    pg.evaluate("() => { window._saved = []; }"); pg.tap('#mSave'); pg.wait_for_timeout(3000)
    pdf = pypdf.PdfReader(io.BytesIO(base64.b64decode(pg.evaluate('btoa(window._saved[0][2])'))))
    box = pdf.pages[0].mediabox
    if (round(box.width), round(box.height)) != (612, 792) or len(pdf.pages[0].images) != 2: errors.append('credencial: hoja o imágenes')
    sizes = []
    def visit(op, args, cm, tm):
        if op == b'Do': sizes.append((round(abs(cm[0]), 1), round(abs(cm[3]), 1)))
    pdf.pages[0].extract_text(visitor_operand_before=visit)
    print('credencial en el PDF (puntos):', sizes)
    # filtros y giro
    fresh()
    shoot(action('Escanear'), OUT/'foto.jpg'); pg.wait_for_selector('#mScanOk'); pg.tap('#mScanOk'); pg.wait_for_selector('#mShot')
    src = lambda: pg.get_attribute('#mShot', 'src')
    seen = {src()}
    for f in ['gris', 'bn', 'original']:
        pg.tap(f'#mFilters button[data-f={f}]'); pg.wait_for_timeout(400); seen.add(src())
        if f == 'bn': pg.screenshot(path=str(OUT/'v3.png'))
    if len(seen) != 4: errors.append('los filtros no cambian la imagen')
    dims = "() => { const i = document.querySelector('#mShot'); return [i.naturalWidth, i.naturalHeight]; }"
    w0 = pg.evaluate(dims); pg.tap('#mTurn'); pg.wait_for_timeout(500)
    if pg.evaluate(dims) != w0[::-1]: errors.append('no gira')
    pg.tap('#mScanEnd'); pg.wait_for_timeout(1200)
    if pg.locator('.page').count() != 1: errors.append('escaneo con filtro')
    pg.tap('#mSave'); pg.wait_for_timeout(2500)
    # firma desde foto, sobre papel con sombra
    fresh()
    sign = Image.new('RGB', (1400, 1000)); d = ImageDraw.Draw(sign)
    for x in range(1400): d.line([(x, 0), (x, 1000)], fill=(240-x//14,)*3)
    d.line([(300, 560), (420, 420), (470, 600), (600, 450), (720, 570), (900, 430), (1050, 520)], fill=(25, 35, 100), width=14, joint='curve')
    sign.save(OUT/'firma.jpg')
    action('Mi firma').tap(); shoot(pg.locator('#mSheet button').nth(1), OUT/'firma.jpg'); pg.wait_for_selector('#mScanOk'); pg.tap('#mScanOk')
    pg.wait_for_selector('#mSignOk'); pg.screenshot(path=str(OUT/'v4.png'))
    ink = pg.evaluate("""async () => { const i = document.querySelector('#mShot'); await i.decode();
      const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data; let solid = 0; for (let n = 3; n < d.length; n += 4) if (d[n] > 128) solid++;
      return [c.width, c.height, solid / (c.width * c.height), d[3]]; }""")
    print('firma recortada:', ink)
    if not (0.01 < ink[2] < 0.35 and ink[3] == 0 and ink[0] > ink[1] * 2): errors.append('firma mal recortada')
    pg.tap('#mSignOk'); pg.wait_for_timeout(500)
    if len(pg.evaluate("JSON.parse(localStorage.getItem('editorpdf.sellos') || '[]')")) < 1: errors.append('firma no guardada')
    # carpetas
    pg.locator('#mFolders button', has_text='+ Carpeta').tap(); pg.fill('#t', 'Facturas'); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(400)
    if pg.locator('.doc').count() != 0: errors.append('carpeta nueva no está vacía')
    pg.locator('#mFolders button', has_text='Todos').tap(); pg.wait_for_timeout(300)
    pg.locator('.doc', has_text='a.pdf').last.locator('.move').tap(); pg.locator('#mSheet button', has_text='Facturas').tap(); pg.wait_for_timeout(400)
    pg.screenshot(path=str(OUT/'v5.png'))
    pg.locator('#mFolders button', has_text='Facturas').tap(); pg.wait_for_timeout(400)
    if pg.locator('.doc').count() != 1: errors.append('mover a carpeta')
    # el guardado de un documento de la carpeta se queda en la misma carpeta
    pg.locator('.doc').first.tap(); pg.wait_for_selector('.page'); pg.wait_for_timeout(800)
    pg.tap('#mTitle'); pg.fill('#t', 'factura nueva'); pg.tap('#dlg button[value=ok]'); pg.tap('#mSave'); pg.wait_for_timeout(2500)
    pg.tap('#mBack'); pg.wait_for_timeout(1000)
    if pg.locator('.doc', has_text='factura nueva').count() != 1: errors.append('la copia guardada no quedó en la carpeta')
    pg.screenshot(path=str(OUT/'v6.png'))
    pg.locator('#mFolders button', has_text='Renombrar').tap(); pg.fill('#t', 'Contratos'); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(600)
    if pg.locator('.doc').count() != 2: errors.append('renombrar carpeta')
    pg.locator('#mFolders button', has_text='Quitar carpeta').tap(); pg.wait_for_timeout(800)
    if pg.locator('#mFolders button', has_text='Contratos').count() or not pg.locator('.doc', has_text='factura nueva').count(): errors.append('quitar carpeta')
    # ---- v1.6 ----
    import zipfile, docx
    from reportlab.pdfgen import canvas as rl
    from reportlab.lib.utils import ImageReader
    def pdf_of(data): return pypdf.PdfReader(io.BytesIO(data))
    def last_saved():
        return base64.b64decode(pg.evaluate('btoa(window._saved.at(-1)[2])'))
    def save_now():
        pg.evaluate('() => { window._saved = []; }'); pg.tap('#mSave'); pg.wait_for_timeout(3000); return last_saved()
    def more(name):
        pg.tap('#mMore'); pg.locator('#mSheet button', has_text=name).first.tap(); pg.wait_for_timeout(500)
    def open_file(path):
        fresh(); pg.set_input_files('#fOpen', str(path)); pg.wait_for_selector('.page'); pg.wait_for_timeout(1200)
    c = rl.Canvas(str(OUT/'r.pdf'), pagesize=(612, 792))
    for n in range(3):
        c.setFont('Helvetica', 14); c.drawString(200, 500, f'Contrato hoja {n+1} <&> con acentos: número'); c.drawString(200, 470, 'segunda linea'); c.drawString(20, 770, 'ORILLA'); c.showPage()
    c.save()
    # recortar
    open_file(OUT/'r.pdf'); more('Recortar'); pg.wait_for_selector('#mCropOne')
    pg.tap('#mAuto'); pg.screenshot(path=str(OUT/'w1.png'))
    h = pg.locator('#mScan circle').first.bounding_box()
    box = pg.locator('#mScan svg').bounding_box()
    pg.mouse.move(h['x']+12, h['y']+12); pg.mouse.down(); pg.mouse.move(box['x']+box['width']*.2, box['y']+box['height']*.2, steps=5); pg.mouse.up()
    pg.tap('#mCropAll'); pg.wait_for_timeout(1500); pg.screenshot(path=str(OUT/'w2.png'))
    out = pdf_of(save_now())
    crop, media = out.pages[2].cropbox, out.pages[2].mediabox
    print('recorte:', [round(float(v)) for v in crop], 'hoja', [round(float(v)) for v in media])
    if not (crop.width < 500 and crop.height < 700 and media.width == 612): errors.append('recorte no exportado')
    pg.tap('#mSearch'); pg.fill('#find', 'ORILLA'); pg.press('#find', 'Enter'); pg.wait_for_timeout(800)
    if pg.inner_text('#findCount') not in ('0/0', 'Sin resultados', ''): print('buscar fuera del recorte:', pg.inner_text('#findCount'))
    if pg.locator('.page .found').count(): errors.append('encuentra texto recortado')
    pg.tap('#mSearch')
    more('Recortar'); pg.wait_for_selector('#mUncrop'); pg.tap('#mUncrop'); pg.wait_for_timeout(800)
    if float(pdf_of(save_now()).pages[0].cropbox.width) != 612: errors.append('no deshace el recorte')
    # Word
    more('Exportar'); pg.select_option('#ef', 'docx'); pg.evaluate('() => { window._saved = []; }'); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(3000)
    data = last_saved(); (OUT/'r.docx').write_bytes(data)
    if zipfile.ZipFile(io.BytesIO(data)).testzip() is not None: errors.append('docx dañado')
    words = '\n'.join(p.text for p in docx.Document(io.BytesIO(data)).paragraphs)
    if 'Contrato hoja 3 <&> con acentos: número' not in words or 'segunda linea' not in words: errors.append('texto del Word: ' + words[:200])
    # rúbrica
    pg.tap('#mFirm'); pg.locator('#mSheet button', has_text='Rúbrica').tap(); pg.wait_for_selector('#rp')
    pg.locator('input[name=rs][value=text]').check(); pg.fill('#rt', 'AHV'); pg.check('#rl'); pg.screenshot(path=str(OUT/'w3.png')); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(800)
    got = ['AHV' in p.extract_text() for p in pdf_of(save_now()).pages]
    if got != [True, True, False]: errors.append('rúbrica: %s' % got)
    pg.tap('#mFirm'); pg.locator('#mSheet button', has_text='Rúbrica').tap(); pg.wait_for_selector('#rp')
    pg.locator('input[name=rs]').first.check(); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(1200)
    out = pdf_of(save_now())
    if any('AHV' in p.extract_text() or len(p.images) != 1 for p in out.pages): errors.append('rúbrica con firma guardada')
    # quitar contraseña
    import pikepdf
    with pikepdf.open(OUT/'r.pdf') as d: d.save(OUT/'secreto.pdf', encryption=pikepdf.Encryption(user='abc123', owner='zzz', R=6))
    fresh(); pg.set_input_files('#fOpen', str(OUT/'secreto.pdf')); pg.wait_for_selector('#t'); pg.fill('#t', 'abc123'); pg.tap('#dlg button[value=ok]'); pg.wait_for_selector('.page'); pg.wait_for_timeout(1500)
    pg.evaluate('() => { window._saved = []; }'); more('Quitar contraseña'); pg.wait_for_timeout(6000)
    out = pdf_of(last_saved())
    if out.is_encrypted or len(out.pages) != 3 or 'Contrato hoja 2' not in out.pages[1].extract_text(): errors.append('quitar contraseña')
    # seleccionar varios
    fresh(); pg.tap('#mSelect')
    pg.locator('.doc', has_text='r.pdf').first.tap(); pg.locator('.doc', has_text='a.pdf').last.tap(); pg.screenshot(path=str(OUT/'w4.png'))
    pg.evaluate("() => { window._many = []; window.Android.shareAdd = n => window._many.push([n, window.Android.p.join('').slice(0, 5)]); window.Android.shareAll = () => window._many.push('fin'); }")
    pg.tap('#mShareMany'); pg.wait_for_timeout(1500)
    many = pg.evaluate('window._many')
    if len(many) != 3 or many[-1] != 'fin' or many[0][1] != '%PDF-': errors.append('compartir varios: %s' % many)
    pg.tap('#mSelect'); pg.locator('.doc', has_text='r.pdf').first.tap(); pg.locator('.doc', has_text='a.pdf').last.tap(); pg.tap('#mJoin'); pg.wait_for_timeout(2500)
    if pg.locator('.page').count() != 6 or pg.inner_text('#mTitle') != 'Documentos unidos': errors.append('unir seleccionados: %d' % pg.locator('.page').count())
    pg.tap('#mSave'); pg.wait_for_timeout(2500)
    # respaldo y restauración
    fresh()
    pg.locator('#mFolders button', has_text='+ Carpeta').tap(); pg.fill('#t', 'Respaldadas'); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(300)
    pg.locator('#mFolders button', has_text='Todos').tap(); pg.wait_for_timeout(300)
    names = pg.locator('.doc b').all_inner_texts(); stamps = pg.evaluate("localStorage.getItem('editorpdf.sellos')")
    pg.evaluate('() => { window._saved = []; }')
    pg.tap('#mSettings'); pg.tap('#setBackup'); pg.fill('#bk1', 'clave larga'); pg.fill('#bk2', 'clave larga'); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(6000)
    backup = last_saved(); (OUT/'x.respaldo').write_bytes(backup)
    if backup[:8] != b'EPDFBK1E' or b'a.pdf' in backup: errors.append('respaldo sin cifrar')
    pg.evaluate("() => new Promise(r => { localStorage.clear(); const q = indexedDB.deleteDatabase('editorpdf'); q.onblocked = q.onsuccess = q.onerror = () => r(); setTimeout(r, 1500); })")
    fresh()
    if pg.locator('.doc').count(): errors.append('no se limpió para probar la restauración')
    def restore(password):
        pg.set_input_files('#fRestore', str(OUT/'x.respaldo')); pg.wait_for_selector('#t'); pg.fill('#t', password); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(5000)
    restore('mala')
    if pg.locator('.doc').count(): errors.append('restauró con clave mala')
    restore('clave larga')
    if sorted(pg.locator('.doc b').all_inner_texts()) != sorted(names): errors.append('restauración de documentos')
    if pg.evaluate("localStorage.getItem('editorpdf.sellos')") != stamps or not pg.locator('#mFolders button', has_text='Respaldadas').count(): errors.append('restauración de firmas o carpetas')
    pg.locator('.doc', has_text='r.pdf').first.tap(); pg.wait_for_selector('.page')
    # accesos directos
    fresh()
    with pg.expect_file_chooser(): pg.evaluate('() => { window.shortcut("card"); }')
    # códigos QR (la librería se instala en GitHub)
    if pg.evaluate('!!window.jsQR'):
        qr = ImageReader(str(ROOT/'test/fixtures/qr.png'))
        c = rl.Canvas(str(OUT/'qr.pdf'), pagesize=(612, 792)); c.drawString(72, 700, 'Factura'); c.drawImage(qr, 400, 90, 110, 110); c.save()
        open_file(OUT/'qr.pdf'); more('Leer códigos'); pg.wait_for_selector('.qr', timeout=60000); pg.screenshot(path=str(OUT/'w5.png'))
        if 'https://example.com/factura?folio=123' not in pg.inner_text('#dBody'): errors.append('QR: ' + pg.inner_text('#dBody'))
        else: print('ok   lee el código QR')
    elif os.environ.get('CI'): errors.append('falta el lector QR')
    else: print('(sin lector QR local: se prueba en GitHub)')
    # ---- v1.7 ----
    # ajustes
    fresh(); pg.tap('#mSettings'); pg.screenshot(path=str(OUT/'y1.png'))
    pg.tap('#mSet [data-filter=gris]'); pg.fill('#setInitials', 'XYZ'); pg.locator('#setInitials').blur()
    if pg.evaluate("[localStorage.getItem('editorpdf.filtro'), localStorage.getItem('editorpdf.iniciales')]") != ['gris', 'XYZ']: errors.append('ajustes no guardan')
    pg.tap('#mSet [data-theme=dark]'); pg.screenshot(path=str(OUT/'y2.png')); pg.evaluate('window.goBack()')
    if pg.locator('#mSet').count(): errors.append('atrás no cierra ajustes')
    # asistente
    c = rl.Canvas(str(OUT/'f.pdf'), pagesize=(612, 792))
    lines = ['Contrato de arrendamiento de equipo de impresión.', 'La renta mensual del equipo de impresión es de $2,450.00 pesos.', 'El contrato inicia el 15 de enero de 2027 y termina el 14/01/2028.',
             'RFC del proveedor: ABC010203XY9. Correo: ventas@ejemplo.com', 'Teléfono: 662 123 4567', 'La garantía del equipo cubre refacciones y mano de obra.', 'El equipo de impresión se entrega instalado en la oficina.']
    c.setFont('Helvetica', 12)
    for i, line in enumerate(lines): c.drawString(60, 720 - i*28, line)
    c.save()
    open_file(OUT/'f.pdf')
    def assist(name):
        pg.tap('#mAssist'); pg.locator('#mSheet button', has_text=name).tap(); pg.wait_for_timeout(500)
    assist('Resumir'); pg.select_option('#sn', '3'); pg.tap('#dlg button[value=ok]'); pg.wait_for_selector('#rCopy')
    if pg.locator('#dBody li').count() != 3 or 'impresión' not in pg.inner_text('#dBody'): errors.append('resumen: ' + pg.inner_text('#dBody'))
    pg.tap('#dlg button[value=cancel]'); pg.wait_for_timeout(300)
    assist('Preguntar'); pg.fill('#t', '¿Qué cubre la garantía?'); pg.tap('#dlg button[value=ok]'); pg.wait_for_selector('#dBody blockquote'); pg.screenshot(path=str(OUT/'y3.png'))
    if 'refacciones' not in pg.locator('#dBody blockquote').first.inner_text(): errors.append('respuesta: ' + pg.inner_text('#dBody'))
    pg.locator('#dBody blockquote').first.tap(); pg.wait_for_timeout(300)
    assist('Sacar datos'); pg.wait_for_selector('#dBody table'); pg.screenshot(path=str(OUT/'y4.png'))
    table = pg.inner_text('#dBody table')
    for value in ['$2,450.00', '15 de enero de 2027', '14/01/2028', 'ABC010203XY9', 'ventas@ejemplo.com', '662 123 4567']:
        if value not in table: errors.append('falta dato ' + value)
    pg.evaluate('() => { window._saved = []; }'); pg.tap('#rSave'); pg.wait_for_timeout(1500)
    if pg.evaluate('window._saved[0] && window._saved[0][1]') != 'text/csv': errors.append('no guarda la tabla')
    # traducción: el puente se simula; la real se prueba en el emulador
    pg.evaluate("() => { window.Android.translate = (j, f, t) => { window._asked = [JSON.parse(j).length, f, t]; setTimeout(() => window.translated(true, ['Texto traducido']), 100); }; }")
    assist('Traducir'); pg.tap('#dlg button[value=ok]'); pg.wait_for_selector('#rCopy')
    if 'Texto traducido' not in pg.inner_text('#dBody') or pg.evaluate('window._asked')[1:] != ['en', 'es']: errors.append('traducir')
    pg.tap('#dlg button[value=cancel]'); pg.wait_for_timeout(300)
    # borrador mágico: una mancha sobre la hoja y un objeto sobre fondo con textura
    sheet_ = Image.new('RGB', (1000, 1300), (238, 234, 224)); d = ImageDraw.Draw(sheet_)
    for i in range(6): d.line([(120, 200+i*60), (880, 200+i*60)], fill=(30, 30, 30), width=10)
    d.ellipse((430, 800, 570, 940), fill=(120, 70, 30)); sheet_.save(OUT/'mancha.png')
    tex = Image.new('RGB', (1000, 1300)); d = ImageDraw.Draw(tex)
    for x in range(0, 1000, 40): d.rectangle((x, 0, x+19, 1300), fill=(60, 120, 60)); d.rectangle((x+20, 0, x+39, 1300), fill=(200, 210, 150))
    d.rectangle((440, 600, 560, 720), fill=(220, 20, 20)); tex.save(OUT/'objeto.png')
    def paint_and_erase(path, mode, region, shot):
        fresh(); pg.set_input_files('#fOpen', str(path)); pg.wait_for_selector('.page'); pg.wait_for_timeout(1000)
        pg.tap('#mEdit'); pg.locator('#mSheet button', has_text='Borrador').tap(); pg.wait_for_selector('#mErase')
        pg.tap('#mMode' + mode); pg.locator('#mFilters button', has_text='Grueso').tap()
        r = pg.locator('#mScanBox canvas').first.bounding_box()
        W, H = 612, 792; k = min(W/1000, H/1300); ox, oy = (W-1000*k)/2, (H-1300*k)/2
        to = lambda x, y: (r['x'] + (ox + x*k)/W*r['width'], r['y'] + (oy + y*k)/H*r['height'])
        x0, y0, x1, y1 = region
        y = y0
        while y <= y1:
            pg.mouse.move(*to(x0, y)); pg.mouse.down(); pg.mouse.move(*to(x1, y), steps=6); pg.mouse.up(); y += 30
        pg.screenshot(path=str(OUT/(shot+'a.png')))
        pg.tap('#mErase'); pg.wait_for_function("!document.querySelector('#mScan.busy')", timeout=60000); pg.wait_for_timeout(500)
        pg.screenshot(path=str(OUT/(shot+'b.png')))
        probe = """([x, y]) => { const c = document.querySelector('#mScanBox canvas'); return [...c.getContext('2d').getImageData(x * c.width, y * c.height, 1, 1).data].slice(0, 3); }"""
        colour = pg.evaluate(probe, [(ox + (x0+x1)/2*k)/W, (oy + (y0+y1)/2*k)/H])
        pg.tap('#mEraseDone'); pg.wait_for_timeout(1000)
        if pg.locator('.page svg image').count() < 1: errors.append('borrador: no sustituyó la página')
        return colour
    paper = paint_and_erase(OUT/'mancha.png', 'Paper', (440, 800, 560, 940), 'y5')
    print('mancha borrada, color:', paper)
    if not (paper[0] > 220 and paper[1] > 215 and paper[2] > 205): errors.append('la mancha sigue: %s' % paper)
    photo_ = paint_and_erase(OUT/'objeto.png', 'Photo', (430, 590, 570, 730), 'y6')
    print('objeto borrado, color:', photo_)
    if photo_[0] > 210 and photo_[1] < 80: errors.append('el objeto sigue')
    # sombras
    shade = Image.new('RGB', (1000, 1300)); d = ImageDraw.Draw(shade)
    for x in range(1000): d.line([(x, 0), (x, 1300)], fill=(230 - x//8,)*3)
    shade.save(OUT/'sombra.png')
    fresh(); pg.set_input_files('#fOpen', str(OUT/'sombra.png')); pg.wait_for_selector('.page'); pg.wait_for_timeout(1000)
    pg.tap('#mEdit'); pg.locator('#mSheet button', has_text='Borrador').tap(); pg.wait_for_selector('#mShadows'); pg.tap('#mShadows'); pg.wait_for_timeout(300)
    pg.wait_for_function("!document.querySelector('#mScan.busy')", timeout=60000)
    pair = pg.evaluate("() => { const c = document.querySelector('#mScanBox canvas'), x = c.getContext('2d'); return [x.getImageData(c.width*.2, c.height/2, 1, 1).data[0], x.getImageData(c.width*.8, c.height/2, 1, 1).data[0]]; }")
    if min(pair) < 235 or abs(pair[0]-pair[1]) > 12: errors.append('sombras: %s' % pair)
    pg.evaluate('window.goBack()')
    # ---- v1.8 ----
    # leer en voz alta: el puente se simula
    c = rl.Canvas(str(OUT/'v.pdf'), pagesize=(612, 792))
    c.setFont('Helvetica', 12); c.drawString(60, 700, 'Primera frase de prueba.'); c.drawString(60, 670, 'Segunda frase de prueba.'); c.showPage()
    c.setFont('Helvetica', 12); c.drawString(60, 700, 'Tercera frase en la otra hoja.'); c.save()
    open_file(OUT/'v.pdf')
    pg.evaluate("() => { window._said = []; window.Android.speak = (t, l, r, id) => { window._said.push([t, l, r]); window._id = id; }; window.Android.stopSpeaking = () => {}; window.Android.keepAwake = on => window._awake = on; }")
    pg.tap('#mAssist'); pg.locator('#mSheet button', has_text='Leer').tap(); pg.wait_for_selector('#mRead'); pg.wait_for_timeout(500)
    pg.screenshot(path=str(OUT/'z1.png'))
    for _ in range(2): pg.evaluate('window.spoke(window._id, true)'); pg.wait_for_timeout(600)
    said = [x[0] for x in pg.evaluate('window._said')]
    if said != ['Primera frase de prueba.', 'Segunda frase de prueba.', 'Tercera frase en la otra hoja.']: errors.append('lectura: %s' % said)
    pg.tap('#rPlay'); pg.evaluate('window.spoke(window._id, true)'); pg.wait_for_timeout(300)
    if len(pg.evaluate('window._said')) != 3: errors.append('pausa no detiene')
    pg.tap('#rRate'); pg.tap('#rPlay')
    if pg.evaluate('window._said.at(-1)') [1:] != ['es', 1.25]: errors.append('velocidad: %s' % pg.evaluate('window._said.at(-1)'))
    pg.evaluate('window.goBack()')
    if pg.locator('#mRead').count() or pg.evaluate('window._awake') is not False or not pg.locator('.page').count(): errors.append('atrás no cierra solo la lectura')
    # comprimir hasta un peso
    pages_ = [Image.effect_noise((1240, 1754), 40).convert('RGB') for _ in range(3)]
    pages_[0].save(OUT/'pesado.pdf', save_all=True, append_images=pages_[1:], quality=95, resolution=150)
    def to_size(mb):
        open_file(OUT/'pesado.pdf'); pg.evaluate('() => { window._saved = []; }')
        more('Comprimir'); pg.wait_for_selector('#oc'); pg.select_option('#oc', 'max'); pg.fill('#mb', str(mb)); pg.tap('#dlg button[value=ok]')
        pg.wait_for_function('window._saved.length > 0', timeout=120000)
        return pg.evaluate('window._saved[0][2].length')
    size = to_size(0.8); print('original', (OUT/'pesado.pdf').stat().st_size, '-> con tope 0.8 MB:', size)
    if not 0 < size <= 800000: errors.append('no cumple el peso: %s' % size)
    # ---- v1.9 ----
    # menú Más por secciones y usadas hace poco
    open_file(OUT/'f.pdf'); pg.tap('#mMore'); pg.wait_for_timeout(300)
    heads = pg.locator('#mSheet h5').all_inner_texts()
    print('secciones:', heads)
    if [h.lower() for h in heads][-4:] != ['documento', 'convertir y enviar', 'seguridad', 'herramientas']: errors.append('secciones: %s' % heads)
    pg.screenshot(path=str(OUT/'n1.png')); pg.evaluate('window.goBack()')
    if pg.locator('#mSheet button', has_text='Borrador').count(): errors.append('borrador sigue en otro menú')
    # nombre automático
    pg.tap('#mMore'); pg.locator('#mSheet button', has_text='Nombre automático').first.tap(); pg.wait_for_selector('#t')
    name = pg.input_value('#t'); print('nombre sugerido:', name)
    if name != 'Contrato_ABC010203XY9_2027-01-15': errors.append('nombre: ' + name)
    pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(300)
    if pg.inner_text('#mTitle') != name: errors.append('no cambió el nombre')
    # al guardar con nombre genérico lo propone
    pg.tap('#mTitle'); pg.fill('#t', 'Escaneo 1-1-2027'); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(400)
    pg.evaluate("() => { window._saved = []; }"); pg.tap('#mSave'); pg.wait_for_selector('#t')
    if pg.input_value('#t') != name: errors.append('no propone nombre al guardar')
    pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(3000)
    if pg.evaluate('window._saved[0] && window._saved[0][0]') != name + '_editado.pdf' and pg.evaluate('window._saved[0] && window._saved[0][0]') != name + '.pdf': print('guardado como', pg.evaluate('window._saved[0] && window._saved[0][0]'))
    # mis datos
    pg.tap('#mFirm'); pg.locator('#mSheet button', has_text='mis datos').tap(); pg.wait_for_selector('#mSet'); pg.wait_for_timeout(300)
    pg.fill('[data-my=rfc]', 'XAXX010101000'); pg.locator('[data-my=rfc]').blur(); pg.tap('#mSetBack')
    pg.tap('#mFirm'); pg.locator('#mSheet button', has_text='mis datos').tap(); pg.locator('#mSheet button', has_text='XAXX010101000').tap()
    pg.locator('.page').first.tap(position={'x': 100, 'y': 400}); pg.wait_for_timeout(300); pg.tap('#mDone')
    if pg.locator('.page').first.locator('svg text', has_text='XAXX010101000').count() != 1: errors.append('mis datos no se pusieron')
    # nota adhesiva
    pg.tap('#mMark'); pg.locator('#mSheet button', has_text='Nota').tap(); pg.locator('.page').first.tap(position={'x': 150, 'y': 300}, force=True)
    pg.wait_for_selector('#nt'); pg.fill('#nt', 'Revisar la cláusula de garantía antes de firmar el contrato'); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(500)
    pg.screenshot(path=str(OUT/'n2.png'))
    if pg.locator('.page').first.locator('svg text', has_text='Revisar la').count() != 1: errors.append('nota')
    # marca de trámite
    more('trámite'); pg.fill('#t', 'apertura de cuenta'); pg.tap('#dlg button[value=ok]'); pg.wait_for_timeout(500)
    if pg.locator('.page').first.locator('svg text', has_text='TRÁMITE DE APERTURA').count() != 3: errors.append('marca de trámite')
    pg.screenshot(path=str(OUT/'n3.png'))
    data = save_now(); txt = pdf_of(data).pages[0].extract_text(); print('guardado:', len(data))
    if 'TRÁMITE DE APERTURA' not in txt or 'Revisar la cláusula' not in txt: errors.append('no se guardan marca/nota: ' + txt[:300])
    # páginas como JPG
    pg.evaluate("() => { window._sharedMany = []; window.Android.shareAdd = n => window._sharedMany.push(n); window.Android.shareAll = () => {}; }")
    more('JPG'); pg.wait_for_timeout(3000)
    if pg.evaluate('window._sharedMany') != [name + '_pag1.jpg']: errors.append('jpg: %s' % pg.evaluate('window._sharedMany'))
    # comparar
    c = rl.Canvas(str(OUT/'f2.pdf'), pagesize=(612, 792))
    lines2 = ['Contrato de arrendamiento de equipo de impresión.', 'La renta mensual del equipo de impresión es de $2,900.00 pesos.', 'El contrato inicia el 15 de enero de 2027 y termina el 14/01/2028.',
              'RFC del proveedor: ABC010203XY9. Correo: ventas@ejemplo.com', 'Teléfono: 662 123 4567', 'El equipo de impresión se entrega instalado en la oficina.', 'Se agrega una penalización por retraso.']
    c.setFont('Helvetica', 12)
    for i, line in enumerate(lines2): c.drawString(60, 720 - i*28, line)
    c.save()
    open_file(OUT/'f.pdf'); more('Comparar'); pg.set_input_files('input[accept="application/pdf"][hidden]', str(OUT/'f2.pdf')); pg.wait_for_selector('.cmp', timeout=30000)
    pg.screenshot(path=str(OUT/'n4.png'))
    cmp_ = pg.inner_text('.cmp'); print('comparar:', cmp_.replace('\n', ' | ')[:400])
    for want in ['2,900.00', 'garantía', 'penalización']:
        if want not in cmp_: errors.append('comparar no ve ' + want)
    if 'impresión se entrega' in cmp_: errors.append('comparar marca lo igual')
    pg.tap('#dlg button[value=cancel]')
    # compartir ligero
    open_file(OUT/'pesado.pdf'); pg.evaluate('() => { window._shared = null; }'); pg.tap('#mShare'); pg.wait_for_selector('[name=sz]')
    pg.locator('[name=sz][value="2000000"]').check(); pg.tap('#dlg button[value=ok]')
    pg.wait_for_function('window._shared', timeout=120000)
    print('compartido ligero:', pg.evaluate('window._shared'))
    if not 0 < pg.evaluate('window._shared[1]') <= 2_000_000: errors.append('compartir ligero')
    # papelera
    home(); pg.wait_for_timeout(800)
    before = pg.locator('#mList .doc').count()
    pg.on('dialog', lambda d: None)
    pg.locator('#mList .doc', has_text='v.pdf').locator('button').last.tap(); pg.wait_for_timeout(800)
    if pg.locator('#mList .doc').count() != before - 1: errors.append('no se quitó')
    pg.locator('#mFolders button', has_text='Papelera').tap(); pg.wait_for_timeout(500); pg.screenshot(path=str(OUT/'n5.png'))
    if not pg.locator('#mList .doc', has_text='v.pdf').count(): errors.append('no está en la papelera')
    pg.locator('#mList .doc .restore').first.tap(); pg.wait_for_timeout(600)
    pg.evaluate('window.goBack()'); pg.wait_for_timeout(500)
    if pg.locator('#mList .doc').count() != before: errors.append('no se restauró de la papelera')
    # ---- v1.10: firmas ----
    import math, random
    from PIL import Image, ImageDraw
    from reportlab.lib.utils import ImageReader
    random.seed(3)
    def signature(w=420, h=130, color=(20, 40, 160)):
        im = Image.new('RGBA', (w, h), (255, 255, 255, 0)); d = ImageDraw.Draw(im)
        pts = []
        for i in range(400):
            t = i / 399
            x = 15 + t * (w - 40) + 18 * math.sin(t * 40)
            y = h / 2 + 30 * math.sin(t * 23 + 1) * (1 - t * .5) + 10 * math.cos(t * 61)
            pts.append((x, y))
        d.line(pts, fill=color + (255,), width=4, joint='curve')
        d.line([(30, h - 20), (w - 30, h - 35)], fill=color + (255,), width=3)
        return im
    c = rl.Canvas(str(OUT/'firmas.pdf'), pagesize=(612, 792))
    c.setFont('Helvetica', 12)
    for i, t in enumerate(['CONTRATO DE PRESTACION DE SERVICIOS', 'Las partes acuerdan lo siguiente en la ciudad de Hermosillo.', 'El cliente pagara la cantidad pactada cada mes.']):
        c.drawString(60, 720 - i * 24, t)
    c.line(70, 300, 270, 300); c.drawString(110, 285, 'Firma del cliente')
    c.line(340, 300, 540, 300); c.drawString(390, 285, 'Firma del aval')
    sig = signature(); sig.save(str(OUT/'sig.png'))
    c.drawImage(ImageReader(sig), 80, 302, width=180, height=56, mask='auto')
    c.save()
    # una hoja escaneada (solo imagen) con firma negra
    page = Image.new('RGB', (1275, 1650), (245, 243, 238)); d = ImageDraw.Draw(page)
    for i in range(12): d.rectangle((120, 150 + i * 45, 120 + random.randint(600, 1000), 150 + i * 45 + 14), fill=(40, 40, 40))
    s2 = signature(color=(15, 15, 15)); page.paste(s2, (700, 1150), s2)
    d.line((680, 1280, 1100, 1280), fill=(30, 30, 30), width=3)
    page.save(str(OUT/'escaneo_firma.pdf'), resolution=150)
    fresh()
    if 'by Andres HV' not in pg.inner_text('#mLogo'): errors.append('falta el logo')
    pg.screenshot(path=str(OUT/'q0.png'))
    open_file(ROOT/'test/out/firmas.pdf'); more('Revisar firmas'); pg.wait_for_selector('#dBody .out, #dBody p', timeout=60000); pg.wait_for_timeout(300)
    txt = pg.inner_text('#dBody'); print('firmas:', txt.replace('\n', ' | ')[:300])
    if '1 firma' not in txt or 'sin firmar' not in txt or 'aval' not in txt: errors.append('revisar firmas: ' + txt[:200])
    pg.tap('#dlg button[value=cancel]'); pg.wait_for_timeout(300); pg.screenshot(path=str(OUT/'q1.png'))
    if pg.locator('.page svg rect.sig').count() != 1 or pg.locator('.page svg rect.nosig').count() != 1: errors.append('recuadros de firma')
    open_file(ROOT/'test/out/escaneo_firma.pdf'); more('Revisar firmas'); pg.wait_for_selector('#dBody .out, #dBody p', timeout=60000)
    txt = pg.inner_text('#dBody'); print('escaneo:', txt.replace('\n', ' | ')[:200])
    if '1 firma' not in txt: errors.append('firma en escaneo: ' + txt[:200])
    pg.tap('#dlg button[value=cancel]'); pg.wait_for_timeout(300); pg.screenshot(path=str(OUT/'q2.png'))
    # un documento sin firmas no debe marcar nada
    open_file(OUT/'f.pdf'); more('Revisar firmas'); pg.wait_for_selector('#dBody p', timeout=60000)
    if pg.locator('.page svg rect.sig').count(): errors.append('marca firma donde no hay')
    pg.tap('#dlg button[value=cancel]')
    b.close()
print(errors)
sys.exit(1 if errors else 0)
