"""Prueba las funciones en un navegador real. Uso: python test/features.py (después de build.py)."""
import io, pathlib, sys, pikepdf, pypdf
from reportlab.pdfgen import canvas
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'test/out'; OUT.mkdir(exist_ok=True)
c = canvas.Canvas(str(OUT/'a.pdf'), pagesize=(612, 792))
for n in range(3):
    c.setFont('Times-Bold', 20); c.drawString(72, 720, f'Reporte número {n+1}')
    c.setFont('Helvetica', 14)
    for i in range(25): c.drawString(72, 680 - i*22, f'Renglón {i} de la página {n+1} con la palabra Impresora')
    c.showPage()
c.save()
# escaneo inclinado 4 grados
im = Image.new('RGB', (1275, 1650), (215, 210, 195)); d = ImageDraw.Draw(im)
for i in range(30): d.rectangle([150, 200+i*40, 1100, 214+i*40], fill=(60, 60, 60))
im.rotate(4, fillcolor=(215, 210, 195)).save(OUT/'torcido.png')

errors = []
def check(cond, label):
    print(('ok   ' if cond else 'FALLA ') + label)
    if not cond: errors.append(label)

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1700, 'height': 950}, accept_downloads=True)
    pg.add_init_script('delete window.showSaveFilePicker; delete window.showDirectoryPicker')
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.on('console', lambda m: m.type == 'error' and 'api.github' not in m.text and print('consola:', m.text[:300]))
    alerts = []
    pg.on('dialog', lambda x: (alerts.append(x.message), x.accept()))
    pg.route('https://api.github.com/**', lambda r: r.abort())
    pg.goto((ROOT/'EditorPDF.html').as_uri())
    pg.set_input_files('#fOpen', str(OUT/'a.pdf')); pg.wait_for_selector('.page'); pg.wait_for_timeout(1500)
    ok = lambda: (pg.click('#dlg button[value=ok]'), pg.wait_for_timeout(400))
    def download(action, name):
        with pg.expect_download(timeout=90000) as info: action()
        info.value.save_as(str(OUT/name)); return OUT/name

    # texto con letra y miniaturas
    r = pg.locator('.page').first.bounding_box()
    pg.click('[data-t=text]'); pg.mouse.click(r['x']+300, r['y']+40); pg.fill('#t', 'Texto Courier'); pg.select_option('#rf', 'cour'); pg.check('#rb'); ok()
    check(pg.locator('.th svg text').count() == 1, 'la miniatura muestra lo agregado')
    x0 = pg.locator('.page svg text tspan').first.bounding_box()['x']
    pg.keyboard.press('Shift+ArrowRight')
    check(pg.locator('.page svg text tspan').first.bounding_box()['x'] > x0 + 5, 'las flechas mueven el texto')
    pg.click('[data-t=edit]'); pg.wait_for_selector('.hit'); pg.locator('.hit').first.click(); pg.wait_for_selector('#rf')
    check(pg.input_value('#rf') == 'times' and pg.is_checked('#rb'), 'detecta Times negrita al editar')
    pg.fill('#t', 'Reporte corregido'); ok(); pg.click('[data-t=select]')

    # buscar
    pg.fill('#find', 'impresora'); pg.press('#find', 'Enter'); pg.wait_for_timeout(1000)
    check(pg.inner_text('#findCount') == '1/75', 'buscar: ' + pg.inner_text('#findCount'))
    check(pg.locator('.page .found').count() == 1, 'resalta el resultado')
    pg.fill('#find', 'numero'); pg.press('#find', 'Enter'); pg.wait_for_timeout(800)
    check(pg.inner_text('#findCount') == '1/2', 'buscar sin acentos y sin la línea corregida: ' + pg.inner_text('#findCount'))
    pg.fill('#find', '')

    out = download(lambda: pg.click('#bSave'), 'normal.pdf')
    text = pypdf.PdfReader(out).pages[0].extract_text()
    check('Texto Courier' in text and 'Reporte corregido' in text, 'guardar con tipos de letra')

    # comprimir y contraseña
    pg.click('#bSaveAs'); pg.select_option('#oc', '85,.5'); ok()
    pg.wait_for_timeout(100)
    def save_with(level, pw, name):
        pg.click('#bSaveAs'); pg.select_option('#oc', level); pg.fill('#pw1', pw); pg.fill('#pw2', pw)
        return download(lambda: pg.click('#dlg button[value=ok]'), name)
    pg.wait_for_timeout(3000); alerts.clear()
    out = save_with('85,.5', '', 'chico.pdf')
    check(len(pypdf.PdfReader(out).pages) == 3, 'comprimir produce 3 páginas (%d KB)' % (out.stat().st_size//1024))
    for level, name in [('', 'clave.pdf'), ('85,.5', 'clave2.pdf')]:
        out = save_with(level, 'Secreta-ñ 123', name)
        try: pikepdf.open(out); check(False, name + ' abre sin contraseña')
        except pikepdf.PasswordError: check(True, name + ' exige contraseña')
        with pikepdf.open(out, password='Secreta-ñ 123') as pdf:
            check(pdf.encryption.R == 6 and pdf.encryption.bits == 256 and len(pdf.pages) == 3, name + ' AES-256 abre con la contraseña')
        reader = pypdf.PdfReader(out); reader.decrypt('Secreta-ñ 123')
        if not level: check('Texto Courier' in reader.pages[0].extract_text(), 'contenido intacto tras cifrar')

    # sellos
    pg.click('#bSign'); pg.click('[data-new=keep]'); check(pg.locator('.stamps img').count() == 1, 'guarda un sello')
    pg.click('[data-use="0"]'); pg.wait_for_timeout(500)
    pg.locator('#view').evaluate('v => v.scrollTop = 0'); pg.wait_for_timeout(300)
    r = pg.locator('.page').first.bounding_box(); pg.mouse.click(r['x']+400, r['y']+300); pg.wait_for_timeout(300)
    check(pg.locator('.page svg image').count() == 1, 'coloca el sello')
    pg.screenshot(path=str(OUT/'pantalla.png'))

    # dividir y exportar
    got = []
    pg.on('download', lambda d: got.append(d))
    pg.click('#bSplit'); pg.fill('#every', '2'); pg.click('#dlg button[value=ok]'); pg.wait_for_timeout(5000)
    sizes = []
    for d in got: d.save_as(str(OUT/d.suggested_filename)); sizes.append(len(pypdf.PdfReader(OUT/d.suggested_filename).pages))
    check(sizes == [2, 1], f'dividir cada 2: {sizes}')
    got.clear(); pg.click('#bExport'); pg.fill('#er', '1-2'); ok(); pg.wait_for_timeout(6000)
    check([d.suggested_filename for d in got] == ['a_pag1.jpg', 'a_pag2.jpg'], 'exportar JPG')
    got.clear(); pg.click('#bExport'); pg.select_option('#ef', 'txt'); ok(); pg.wait_for_timeout(2000)
    got[0].save_as(str(OUT/'a.txt')); text = (OUT/'a.txt').read_text(encoding='utf-8-sig')
    check('Reporte corregido' in text and 'Reporte número 1' not in text and 'Página 3'.lower() in text.lower(), 'exportar texto sin lo corregido')

    # censura: ni la búsqueda ni el texto exportado la muestran
    pg.set_input_files('#fOpen', str(OUT/'a.pdf')); pg.wait_for_timeout(1500)
    r = pg.locator('.page').first.bounding_box(); s = r['width']/612
    pg.click('[data-t=redact]'); pg.mouse.move(r['x']+60*s, r['y']+(792-742)*s); pg.mouse.down(); pg.mouse.move(r['x']+400*s, r['y']+(792-712)*s); pg.mouse.up()
    pg.click('[data-t=select]')
    got.clear(); pg.click('#bExport'); pg.select_option('#ef', 'txt'); ok(); pg.wait_for_timeout(2000)
    got[0].save_as(str(OUT/'b.txt')); check('número 1' not in (OUT/'b.txt').read_text(encoding='utf-8-sig'), 'censurado no se exporta')
    out = save_with('85,.5', '', 'censurado.pdf')
    check('número 1' not in ''.join(x.extract_text() for x in pypdf.PdfReader(out).pages), 'censurado no queda al comprimir')

    # enderezar
    pg.set_input_files('#fOpen', str(OUT/'torcido.png')); pg.wait_for_timeout(1500)
    pg.click('#bScan'); pg.click('#dlg button[value=ok]'); pg.wait_for_function("document.querySelector('#status').textContent.startsWith('Listo')", timeout=60000)
    msg = pg.inner_text('#status'); angle = float(msg.split(': ')[1].rstrip('°'))
    check(3.4 <= abs(angle) <= 4.6, 'enderezar: ' + msg)
    pg.wait_for_timeout(800); pg.screenshot(path=str(OUT/'enderezado.png'))
    pg.click('#bSaveAs'); pg.select_option('#oc', '85,.5')
    out = download(lambda: pg.click('#dlg button[value=ok]'), 'escaneo_chico.pdf')
    normal = download(lambda: pg.click('#bSave'), 'escaneo.pdf')
    check(out.stat().st_size < normal.stat().st_size * .7, f'comprimir reduce {normal.stat().st_size//1024} KB a {out.stat().st_size//1024} KB')
    b.close()

print('alertas:', alerts)
sys.exit(f'Errores: {errors}' if errors else 0)
