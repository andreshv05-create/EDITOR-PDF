"""OCR real sin internet y versión web. Necesita el HTML armado con el motor incluido."""
import functools, http.server, pathlib, shutil, sys, threading
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'test/out'; OUT.mkdir(exist_ok=True)
im = Image.new('RGB', (1700, 2200), 'white'); d = ImageDraw.Draw(im)
font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 52)
for i, t in enumerate(['Factura número 4521', 'Total a pagar: 1200 pesos', 'Gracias por su preferencia']):
    d.text((180, 250 + i*130), t, font=font, fill='black')
d.text((260, 1640), 'Firma del cliente', font=font, fill='black'); d.line((200, 1620, 760, 1620), fill='black', width=4)
d.text((1000, 1640), 'Firma del aval', font=font, fill='black'); d.line((940, 1620, 1500, 1620), fill='black', width=4)
import math
pts = [(230 + t * 500 + 25 * math.sin(t * 40), 1500 + 50 * math.sin(t * 23 + 1) + 15 * math.cos(t * 61)) for t in [i / 399 for i in range(400)]]
d.line(pts, fill=(20, 40, 160), width=6, joint='curve')
im.save(OUT/'scan.png')

# sitio como el que publica GitHub Pages
site = OUT/'site'; shutil.rmtree(site, ignore_errors=True); shutil.copytree(ROOT/'web', site)
shutil.copy(ROOT/'EditorPDF.html', site/'index.html')
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(site))
server = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()

problems = []
def ocr(page, lang):
    page.set_input_files('#fOpen', str(OUT/'scan.png')); page.wait_for_selector('.page'); page.wait_for_timeout(1000)
    page.click('#bOcr'); page.select_option('#oLang', lang); page.click('#dlg button[value=ok]')
    page.wait_for_function("/OCR (listo|terminado|cancelado)|Haz clic/.test(document.querySelector('#status').textContent)", timeout=180000)
    page.wait_for_selector('.hit', timeout=30000)
    page.click('[data-t=select]'); page.click('#find'); page.fill('#find', 'factura'); page.press('#find', 'Enter'); page.wait_for_timeout(1000)
    count = page.inner_text('#findCount')
    print(lang, 'líneas encontradas, búsqueda:', count)
    if count != '1/1': problems.append(f'OCR {lang}: {count}')
    # la firma a mano queda marcada y se puede buscar; el espacio del aval queda como pendiente
    page.fill('#find', 'firma'); page.press('#find', 'Enter'); page.wait_for_timeout(1000)
    sigs, empty = page.locator('.page svg rect.sig').count(), page.locator('.page svg rect.nosig').count()
    print(lang, 'firmas:', sigs, 'sin firmar:', empty, 'búsqueda "firma":', page.inner_text('#findCount'), '|', page.inner_text('#status'))
    if sigs != 1 or empty != 1: problems.append(f'firmas con OCR {lang}: {sigs} / {empty}')

with sync_playwright() as p:
    browser = p.chromium.launch()
    for url in [(ROOT/'EditorPDF.html').as_uri(), 'http://localhost:8765/']:
        context = browser.new_context(viewport={'width': 1500, 'height': 900})
        page = context.new_page()
        page.on('pageerror', lambda e: problems.append(str(e)))
        page.on('console', lambda m: print('consola:', m.text[:300]))
        page.on('dialog', lambda x: (print('alerta:', x.message), x.accept()))
        outside = []
        def block(route):
            u = route.request.url
            if 'api.github.com' not in u: outside.append(u)
            route.abort()
        context.route(lambda u: u.startswith('http') and not u.startswith('http://localhost:8765'), block)
        print('== probando', url)
        page.goto(url)
        try:
            ocr(page, 'spa'); ocr(page, 'spa+eng')
        except Exception as e:
            problems.append(f'{url}: {e}'); print('estado:', page.inner_text('#status'))
        if outside: problems.append(f'pidió cosas de internet: {outside}')
        context.close()
    browser.close()
server.shutdown()
sys.exit(f'Errores: {problems}' if problems else 0)
