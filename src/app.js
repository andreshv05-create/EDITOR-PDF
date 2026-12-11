const lib = globalThis.pdfjsLib;
const { PDFDocument, StandardFonts, rgb, degrees, BlendMode, LineCapStyle,
        pushGraphicsState, popGraphicsState, concatTransformationMatrix } = PDFLib;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const ASSETS = /*ASSETS*/{};

const b64bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
class InlineData {
  async fetch({ filename }) {
    if (!ASSETS[filename]) throw new Error('Recurso no incluido: ' + filename);
    return b64bytes(ASSETS[filename]);
  }
}

/* ---------- estado ---------- */
const sources = new Map();   // id -> {bytes, doc (pdf.js), encrypted, password, name}
const images = new Map();    // id -> {url, w, h}
let pages = [];              // {id, src, index, w, h, base, rot, anns[]}   src=null => en blanco o imagen
let uid = 1, scale = 1.2, tool = 'select', cur = null, sel = null, fileName = 'documento';
let undo = [], redo = [], dirty = false, pendingImage = null;
const nid = () => uid++;
const snap = () => JSON.stringify(pages);
function commit(before = snap()) { undo.push(before); if (undo.length > 100) undo.shift(); redo = []; dirty = true; }
function history(from, to) {
  if (!from.length) return;
  to.push(snap()); pages = JSON.parse(from.pop()); sel = null; dirty = true; refresh();
}
const status = m => { $('#status').textContent = m; };
const page = id => pages.find(p => p.id === id);

/* ---------- diálogos ---------- */
function dialog(title, html, onShow) {
  const d = $('#dlg');
  $('#dTitle').textContent = title; $('#dBody').innerHTML = html;
  d.returnValue = ''; d.showModal(); onShow?.($('#dBody'));
  return new Promise(res => d.addEventListener('close', () => res(d.returnValue === 'ok' ? $('#dBody') : null), { once: true }));
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function askText(title, value = '', type = 'area') {
  const b = await dialog(title, type === 'area' ? `<textarea id="t">${esc(value)}</textarea>` : `<input id="t" type="${type}" value="${esc(value)}">`,
    el => el.querySelector('#t').focus());
  return b ? b.querySelector('#t').value : null;
}

/* ---------- abrir ---------- */
async function loadSource(bytes, name) {
  let password;
  const task = lib.getDocument({ data: bytes.slice(), BinaryDataFactory: InlineData, useWorkerFetch: false,
    standardFontDataUrl: 'inline/', wasmUrl: 'inline/' });
  task.onPassword = async update => {
    const p = await askText('El PDF "' + name + '" tiene contraseña', '', 'password');
    if (p === null) { task.destroy(); return; }
    password = p; update(p);
  };
  const doc = await task.promise;
  let encrypted = password !== undefined;
  try { await PDFDocument.load(bytes); } catch { encrypted = true; }
  const id = 's' + nid();
  sources.set(id, { bytes, doc, encrypted, password, name });
  return id;
}
async function pagesFrom(srcId) {
  const { doc } = sources.get(srcId), out = [];
  for (let i = 0; i < doc.numPages; i++) {
    const p = await doc.getPage(i + 1), v = p.view;
    out.push({ id: nid(), src: srcId, index: i, view: [...v], base: p.rotate, rot: 0, anns: [] });
  }
  return out;
}
function addImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const k = Math.min(1, 2400 / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      const id = 'i' + nid();
      images.set(id, { url: c.toDataURL(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', .9), w: c.width, h: c.height });
      res(id);
    };
    im.onerror = () => rej(new Error('No se pudo leer la imagen ' + file.name));
    im.src = url;
  });
}
const blankPage = (w = 612, h = 792) => ({ id: nid(), src: null, view: [0, 0, w, h], base: 0, rot: 0, anns: [] });

async function openFiles(files, replace) {
  files = [...files];
  if (!files.length) return;
  if (replace && dirty && !confirm('Hay cambios sin guardar. ¿Descartarlos?')) return;
  const added = [];
  for (const f of files) {
    status('Abriendo ' + f.name + '…');
    try {
      if (f.type.startsWith('image/')) {
        const id = await addImage(f), im = images.get(id);
        const [W, H] = im.w > im.h ? [792, 612] : [612, 792];
        const k = Math.min(W / im.w, H / im.h), w = im.w * k, h = im.h * k;
        const p = blankPage(W, H);
        // matriz vista->PDF de una página en blanco sin giro
        p.anns.push({ id: nid(), type: 'image', m: [1, 0, 0, -1, 0, H], img: id, x: (W - w) / 2, y: (H - h) / 2, w, h });
        added.push(p);
      } else {
        added.push(...await pagesFrom(await loadSource(new Uint8Array(await f.arrayBuffer()), f.name)));
      }
    } catch (e) { console.error(e); alert('No se pudo abrir "' + f.name + '": ' + e.message); }
  }
  if (!added.length) { status('No se abrió ningún archivo.'); return; }
  const fresh = replace || !pages.length;
  if (fresh) {
    pages = added; undo = []; redo = []; dirty = false;
    fileName = files[0].name.replace(/\.[^.]+$/, '');
    cur = added[0].id;
  } else { commit(); pages.push(...added); cur = added[0].id; }
  sel = null;
  if (replace) fit(false);
  refresh();
  if (replace) $('#view').scrollTop = $('#thumbs').scrollTop = 0;
  status(`${pages.length} página(s).`);
  if (fresh) window.onOpened?.(files[0]);
}

/* ---------- dibujo en pantalla ---------- */
const totalRot = p => (p.base + p.rot) % 360;
// misma geometría que el viewport de pdf.js (que no se exporta)
function viewport(p, s = scale) {
  const [x0, y0, x1, y1] = p.view, r = totalRot(p), side = r % 180 !== 0;
  const t = { 0: [s, 0, 0, -s, -s * x0, s * y1], 90: [0, s, s, 0, -s * y0, -s * x0],
              180: [-s, 0, 0, s, s * x1, -s * y0], 270: [0, -s, -s, 0, s * y1, s * x1] }[r];
  return { transform: t, width: s * (side ? y1 - y0 : x1 - x0), height: s * (side ? x1 - x0 : y1 - y0) };
}

function inverse([a, b, c, d, e, f]) {
  const k = a * d - b * c;
  return [d / k, -b / k, -c / k, a / k, (c * f - d * e) / k, (b * e - a * f) / k];
}
const mul = (m, n) => [m[0]*n[0]+m[2]*n[1], m[1]*n[0]+m[3]*n[1], m[0]*n[2]+m[2]*n[3], m[1]*n[2]+m[3]*n[3],
  m[0]*n[4]+m[2]*n[5]+m[4], m[1]*n[4]+m[3]*n[5]+m[5]];
const apply = (m, x, y) => [m[0]*x + m[2]*y + m[4], m[1]*x + m[3]*y + m[5]];

const renderTasks = new WeakMap();
async function paint(canvas, p, s) {
  const vp = viewport(p, s);
  renderTasks.get(canvas)?.cancel();
  // se dibuja en un lienzo aparte para no pisar renders simultáneos
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.floor(vp.width)); off.height = Math.max(1, Math.floor(vp.height));
  const ctx = off.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, off.width, off.height);
  if (p.src) {
    const pg = await sources.get(p.src).doc.getPage(p.index + 1);
    // si la página está recortada se desplaza lo dibujado para que coincida con p.view
    const base = { scale: s / pg.userUnit, rotation: totalRot(p) }, full = pg.getViewport(base);
    const task = pg.render({ canvas: off, canvasContext: ctx,
      viewport: pg.getViewport({ ...base, offsetX: vp.transform[4] - full.transform[4], offsetY: vp.transform[5] - full.transform[5] }) });
    renderTasks.set(canvas, task);
    try { await task.promise; } catch (e) { if (e.name === 'RenderingCancelledException') return; throw e; }
  }
  canvas.width = off.width; canvas.height = off.height;
  canvas.getContext('2d').drawImage(off, 0, 0);
}

const observer = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  observer.unobserve(e.target);
  const p = page(+e.target.dataset.id);
  if (p) paint(e.target.querySelector('canvas'), p, e.target.classList.contains('page')
    ? scale * Math.min(2, devicePixelRatio || 1) : 130 / viewport(p, 1).width).catch(console.error);
}), { rootMargin: '300px' });

function el(tag, attrs, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  parent?.appendChild(n); return n;
}
function annNode(a) {
  const g = el('g', { 'data-a': a.id });
  const stroke = { fill: 'none', stroke: a.color, 'stroke-width': a.width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const box = { x: a.x, y: a.y, width: a.w, height: a.h };
  if (a.type === 'text') {
    if (a.bg) el('rect', { x: a.bg.x, y: a.bg.y, width: a.bg.w, height: a.bg.h, fill: a.bg.color ?? '#fff' }, g);
    const t = el('text', { fill: a.color, 'font-size': a.size, 'font-family': (FONTS[a.font] ?? FONTS.helv).css,
      'font-weight': a.bold ? 'bold' : 'normal', 'font-style': a.italic ? 'italic' : 'normal' }, g);
    t.style.whiteSpace = 'pre';
    a.text.split('\n').forEach((line, i) => el('tspan', { x: a.x, y: a.y + a.size * (0.85 + i * 1.2) }, t).textContent = line || ' ');
  } else if (a.type === 'highlight') el('rect', { ...box, fill: '#ffe500', style: 'mix-blend-mode:multiply' }, g);
  else if (a.type === 'white') el('rect', { ...box, fill: '#fff' }, g);
  else if (a.type === 'redact') el('rect', { ...box, fill: '#000' }, g);
  else if (a.type === 'rect') el('rect', { ...box, ...stroke, 'pointer-events': 'all' }, g);
  else if (a.type === 'image') el('image', { ...box, href: images.get(a.img).url, preserveAspectRatio: 'none' }, g);
  else el('path', { d: pathData(a), ...stroke }, g);
  return g;
}
function segments(a) {
  if (a.type === 'pen') return [a.pts];
  const [p, q] = a.pts;
  if (a.type === 'line') return [[p, q]];
  const ang = Math.atan2(q[1] - p[1], q[0] - p[0]), L = 6 + a.width * 3;
  const tip = d => [q[0] - L * Math.cos(ang + d), q[1] - L * Math.sin(ang + d)];
  return [[p, q], [tip(.45), q, tip(-.45)]];
}
const pathData = a => segments(a).map(s => 'M' + s.map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' L')).join(' ');

function drawOverlay(pageEl) {
  const p = page(+pageEl.dataset.id), svg = pageEl.querySelector('svg'), vp = viewport(p, 1);
  svg.setAttribute('viewBox', `0 0 ${vp.width} ${vp.height}`);
  svg.innerHTML = '';
  for (const a of p.anns) {
    const outer = el('g', { transform: `matrix(${mul(vp.transform, a.m).join(' ')})` }, svg);
    const g = annNode(a); outer.appendChild(g);
    if (sel === a.id) {
      const b = g.getBBox();
      el('rect', { class: 'selbox', x: b.x - 2, y: b.y - 2, width: b.width + 4, height: b.height + 4 }, outer);
      if (a.w !== undefined || a.type === 'text') {
        const k = document.body.classList.contains('mobile') ? 30 / scale : 8;
        el('rect', { class: 'handle', 'data-h': a.id, x: b.x + b.width - k * .35, y: b.y + b.height - k * .35, width: k, height: k, rx: k / 2 }, outer);
      }
    }
  }
  $('#bDel').disabled = sel === null;
  drawThumb(p);
  drawSigs(p, svg);
  drawFound(p, svg);
  window.onChange?.();
}
function drawThumb(p, t = $(`.th[data-id="${p.id}"]`)) {
  const svg = t?.querySelector('svg');
  if (!svg) return;
  const vp = viewport(p, 1);
  svg.setAttribute('viewBox', `0 0 ${vp.width} ${vp.height}`);
  svg.innerHTML = '';
  for (const a of p.anns) el('g', { transform: `matrix(${mul(vp.transform, a.m).join(' ')})` }, svg).appendChild(annNode(a));
}
const drawAll = () => $$('.page').forEach(drawOverlay);

function refresh() {
  observer.disconnect();
  const top = $('#view').scrollTop, ttop = $('#thumbs').scrollTop;
  const main = $('#pages'), thumbs = $('#thumbs');
  main.innerHTML = ''; thumbs.innerHTML = '';
  if (!page(cur)) cur = pages[0]?.id ?? null;
  pages.forEach((p, i) => {
    const vp = viewport(p);
    const d = document.createElement('div');
    d.className = 'page'; d.dataset.id = p.id;
    d.style.width = vp.width + 'px'; d.style.height = vp.height + 'px';
    d.appendChild(document.createElement('canvas'));
    d.appendChild(document.createElementNS(NS, 'svg'));
    main.appendChild(d); drawOverlay(d); observer.observe(d);

    const t = document.createElement('div');
    t.className = 'th' + (p.id === cur ? ' sel' : ''); t.dataset.id = p.id; t.draggable = true;
    const tv = viewport(p, 1), c = document.createElement('canvas');
    c.width = 130; c.height = Math.round(130 * tv.height / tv.width);
    const wrap = document.createElement('div');
    wrap.className = 'mini';
    wrap.append(c, document.createElementNS(NS, 'svg'));
    t.append(wrap, Object.assign(document.createElement('div'), { textContent: i + 1 }));
    thumbs.appendChild(t); drawThumb(p, t); observer.observe(t);
  });
  $('#view').scrollTop = top; $('#thumbs').scrollTop = ttop;
  $('#empty').hidden = pages.length > 0;
  $('#zLabel').textContent = Math.round(scale * 100) + '%';
  for (const b of ['#bSave', '#bForm', '#bNums', '#bMark', '#bOcr', '#bSaveAs', '#bSplit', '#bExport', '#bScan']) $(b).disabled = !pages.length;
  $('#bUndo').disabled = !undo.length; $('#bRedo').disabled = !redo.length;
  window.onChange?.();
}
function setCurrent(id, scroll) {
  cur = id;
  $$('.th').forEach(t => t.classList.toggle('sel', +t.dataset.id === id));
  if (scroll) $(`.page[data-id="${id}"]`)?.scrollIntoView({ block: 'start' });
}
function zoom(s) { scale = Math.min(4, Math.max(.25, s)); refresh(); }
function fit(redraw = true) {
  const p = page(cur) || pages[0];
  if (!p) return;
  document.body.classList.add('has-doc');   // la vista debe estar visible para medir su ancho
  const s = Math.min(1.8, Math.max(.25, ($('#view').clientWidth - (document.body.classList.contains('mobile') ? 18 : 60)) / viewport(p, 1).width));
  if (redraw) zoom(s); else scale = s;
}

/* ---------- herramientas sobre la página ---------- */
function setTool(t) {
  queueMicrotask(() => window.onChange?.());
  tool = t; document.body.dataset.tool = t;
  $$('#tools [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  if (t !== 'select') sel = null;
  drawAll(); $$('.hit').forEach(n => n.remove());
  if (t === 'edit') { status('Haz clic sobre una línea de texto para cambiarla.'); showTextHits(); }
  if (t === 'redact') status('Censurar: el área se elimina de verdad. Las páginas de ese PDF se guardarán como imagen.');
  if (t === 'white') status('Tapar solo cubre. Para datos confidenciales usa "Censurar".');
}

async function textItems(p) {
  const frame = viewport(p, 1);
  const inside = i => !p.full || (i.x + i.w / 2 > 0 && i.x + i.w / 2 < frame.width && i.y > 0 && i.y < frame.height + i.size);
  if (p.ocr) {
    if (p.ocr.rot !== totalRot(p)) return [];
    const [, , , , dx, dy] = mul(frame.transform, p.ocr.m);   // solo difiere si se recortó
    if (!p.full) return p.ocr.lines;
    return p.ocr.lines.map(l => ({ ...l, x: l.x + dx, y: l.y + dy, words: l.words?.map(w => ({ ...w, x: w.x + dx })) })).filter(inside);
  }
  if (!p.src) return [];
  const pg = await sources.get(p.src).doc.getPage(p.index + 1);
  const tc = await pg.getTextContent();
  const vp = viewport(p, 1);
  const face = name => {
    let real = '';
    try { if (pg.commonObjs.has(name)) real = pg.commonObjs.get(name)?.name ?? ''; } catch {}
    const family = tc.styles[name]?.fontFamily;
    return { font: /courier|mono/i.test(real) || family === 'monospace' ? 'cour' : /times|georgia|roman/i.test(real) || family === 'serif' ? 'times' : 'helv',
      bold: /bold|black|heavy/i.test(real), italic: /italic|oblique/i.test(real) };
  };
  return tc.items.filter(i => i.str.trim()).map(i => {
    const t = mul(vp.transform, i.transform);
    const size = Math.hypot(t[2], t[3]), ang = Math.atan2(t[1], t[0]);
    return { str: i.str, x: t[4], y: t[5], w: i.width, size, ang, ...face(i.fontName) };
  }).filter(i => Math.abs(i.ang) < .02 && inside(i));   // solo texto horizontal en pantalla
}
// color del papel y de la tinta alrededor de una línea, para que la corrección se note menos
function sampleColors(canvas, box, s) {
  const x = Math.max(0, Math.floor(box.x * s)), y = Math.max(0, Math.floor(box.y * s));
  const w = Math.max(1, Math.min(canvas.width - x, Math.ceil(box.w * s))), h = Math.max(1, Math.min(canvas.height - y, Math.ceil(box.h * s)));
  const d = canvas.getContext('2d').getImageData(x, y, w, h).data;
  const px = (i, j) => { const k = (j * w + i) * 4; return [d[k], d[k + 1], d[k + 2]]; };
  const border = [];
  for (let i = 0; i < w; i++) border.push(px(i, 0), px(i, h - 1));
  for (let j = 0; j < h; j++) border.push(px(0, j), px(w - 1, j));
  const median = [0, 1, 2].map(c => border.map(v => v[c]).sort((m, n) => m - n)[border.length >> 1]);
  const dist = v => Math.abs(v[0] - median[0]) + Math.abs(v[1] - median[1]) + Math.abs(v[2] - median[2]);
  const all = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) all.push(px(i, j));
  all.sort((m, n) => dist(n) - dist(m));
  const ink = all.slice(0, Math.max(1, Math.round(all.length * .05)));
  const hex = v => '#' + v.map(n => Math.round(n).toString(16).padStart(2, '0')).join('');
  return { paper: hex(median), ink: dist(ink[0]) < 60 ? '#000000' : hex([0, 1, 2].map(c => ink.reduce((t, v) => t + v[c], 0) / ink.length)) };
}

async function editLine(p, it) {
  let colors = { paper: '#ffffff', ink: '#000000' };
  const bg = { x: it.x - 1.5, y: it.y - it.size * .92, w: it.w + 3, h: it.size * 1.22 };
  try { colors = sampleColors(await renderFull(p, 2), bg, 2); } catch (e) { console.warn(e); }
  const before = { text: it.str, size: Math.round(it.size * 10) / 10, color: colors.ink, font: it.font ?? 'helv', bold: !!it.bold, italic: !!it.italic };
  const r = await askRich('Editar texto (déjalo vacío para borrarlo)', before);
  if (!r || JSON.stringify(r) === JSON.stringify(before)) return;
  commit();
  bg.color = colors.paper;
  p.anns.push({ id: nid(), type: 'text', m: inverse(viewport(p, 1).transform), ...r, x: it.x, y: it.y - r.size * .85, bg });
  refresh(); setTool('edit');
}

async function showTextHits() {
  let found = 0;
  for (const d of $$('.page')) {
    const p = page(+d.dataset.id), svg = d.querySelector('svg'), vt = viewport(p, 1).transform;
    // líneas que ya se corrigieron: no se vuelven a ofrecer
    const done = p.anns.filter(a => a.bg).map(a => ({ a, inv: inverse(mul(vt, a.m)) }));
    for (const it of await textItems(p)) {
      if (tool !== 'edit' || !svg.isConnected) return;
      if (it.sig) continue;
      if (done.some(({ a, inv }) => { const [x, y] = apply(inv, it.x + it.w / 2, it.y - it.size * .3);
        return x > a.bg.x && x < a.bg.x + a.bg.w && y > a.bg.y && y < a.bg.y + a.bg.h; })) continue;
      found++;
      const r = el('rect', { class: 'hit', x: it.x, y: it.y - it.size * .9, width: it.w, height: it.size * 1.15 }, svg);
      r.addEventListener('click', e => { e.stopPropagation(); editLine(p, it); });
    }
  }
  if (!found && tool === 'edit') status('No hay texto editable. Si es un escaneo o una foto, pulsa "OCR" primero.');
}

/* ---------- OCR (Tesseract.js, se descarga la primera vez) ---------- */
const OCR_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
let ocrWorker = null, ocrLang = '', ocrBusy = false, ocrLabel = '';

function loadScript(url) {
  return new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = url; sc.onload = res;
    sc.onerror = () => { sc.remove(); rej(new Error('No se pudo descargar el motor de OCR. Revisa tu conexión a internet.')); };
    document.head.appendChild(sc);
  });
}
async function getWorker(lang) {
  if (ocrWorker && ocrLang === lang) return ocrWorker;
  if (!window.Tesseract) await loadScript(OCR_URL);
  await ocrWorker?.terminate(); ocrWorker = null;
  ocrWorker = await Tesseract.createWorker(lang, 1, {
    ...offlineOcr(),
    logger: m => { if (m.status === 'recognizing text') status(`${ocrLabel} ${Math.round(m.progress * 100)}%`); }
  });
  ocrLang = lang;
  return ocrWorker;
}
// convierte el resultado (en píxeles) a líneas en coordenadas de la página
function ocrLines(data, s) {
  const lines = data.lines ?? (data.blocks ?? []).flatMap(b => b.paragraphs.flatMap(q => q.lines));
  return lines.filter(l => l.text.trim() && l.confidence > 25).map(l => {
    const str = l.text.trim(), b = l.bbox;
    const below = /[gjpqy,;()]/.test(str);
    const size = (b.y1 - b.y0) / s / (below ? .94 : .73);
    const base = b.y1 / s - (below ? size * .21 : 0);
    return { str, x: b.x0 / s, y: base, w: (b.x1 - b.x0) / s, size,
      words: (l.words ?? []).map(w => ({ str: w.text, x: w.bbox.x0 / s, w: (w.bbox.x1 - w.bbox.x0) / s, c: Math.round(w.confidence ?? 100) })) };
  });
}
async function runOcr() {
  if (!pages.length || ocrBusy) return;
  const b = await dialog('Reconocer texto (OCR)', `
    <p><label>Páginas <select id="oScope"><option value="one">Solo la página actual</option><option value="all">Todas las que no tengan texto</option></select></label></p>
    <p><label>Idioma <select id="oLang"><option value="spa">Español</option><option value="eng">Inglés</option><option value="spa+eng">Español e inglés</option></select></label></p>
    <p style="color:var(--mut);max-width:420px">${document.getElementById('ocr-core') ? 'Funciona sin internet.' : 'Se necesita internet para descargar el motor.'} Tu documento no se envía a ningún lado.</p>`);
  if (!b) return;
  const lang = b.querySelector('#oLang').value, all = b.querySelector('#oScope').value === 'all';
  let targets = pages.filter(p => p.id === cur);
  ocrBusy = true; $('#bOcr').disabled = true;
  try {
    if (all) {
      targets = [];
      for (const p of pages) if (!(await textItems(p)).length) targets.push(p);
      if (!targets.length) return status('Todas las páginas ya tienen texto.');
    }
    status('Preparando OCR…');
    const worker = await getWorker(lang), results = new Map();
    let signed = 0, unsigned = 0;
    const s = 300 / 72;
    for (const [n, p] of targets.entries()) {
      ocrLabel = `Leyendo página ${n + 1} de ${targets.length}…`; status(ocrLabel);
      // se lee lo que se ve, sin marcas de agua ni numeración
      const seen = { ...p, ocr: undefined, anns: p.anns.filter(a => !a.role) };
      const canvas = await renderFull(seen, s);
      const black = canvas.getContext('2d'), vt = viewport(p, s).transform;
      black.fillStyle = '#000';
      for (const a of p.anns.filter(a => a.type === 'redact')) {
        const m = mul(vt, a.m);
        const q = [[a.x, a.y], [a.x + a.w, a.y], [a.x + a.w, a.y + a.h], [a.x, a.y + a.h]].map(v => apply(m, ...v));
        black.beginPath(); q.forEach((v, i) => i ? black.lineTo(...v) : black.moveTo(...v)); black.fill();
      }
      const { data } = await worker.recognize(canvas);
      const lines = ocrLines(data, s);
      // firmas a mano: se marcan y se agrega la palabra FIRMA, así se pueden buscar
      const words = lines.flatMap(l => l.words.length ? l.words.map(w => ({ x: w.x, y: l.y, w: w.w, size: l.size, str: w.str, line: l.str, sure: w.c >= 70 && /[\p{L}\d]{2,}/u.test(w.str) })) : [{ ...l, sure: true }]);
      const sig = findSignatures(canvas, s, words);
      for (const b of sig.found) lines.push({ str: 'FIRMA', x: b.x, y: b.y + b.h * .8, w: b.w, size: b.h * .8, words: [], sig: true });
      signed += sig.found.length; unsigned += sig.empty.length;
      results.set(p.id, { rot: totalRot(p), m: inverse(viewport(p, 1).transform), lines, sigs: sig });
    }
    commit();
    let total = 0;
    for (const [id, r] of results) {
      const p = page(id);
      if (!p) continue;
      p.sigs = { rot: totalRot(p), view: p.view.join(), ...r.sigs };
      delete r.sigs;
      if (r.lines.length) { p.ocr = r; total += r.lines.length - r.lines.filter(l => l.sig).length; }
    }
    refresh();
    const signs = signed || unsigned ? ` Firmas: ${signed} encontrada(s)${unsigned ? `, ${unsigned} espacio(s) posiblemente sin firmar` : ''}.` : '';
    if (total) { setTool('edit'); status(`OCR listo: ${total} líneas.${signs} Haz clic en una línea para corregirla.`); }
    else if (signed) status('OCR terminado: no hay texto.' + signs);
    else status('OCR terminado: no se encontró texto.');
  } catch (e) {
    console.error(e); alert('No se pudo hacer el OCR: ' + (e.message || e)); status('OCR cancelado.');
    ocrWorker = null;
  } finally { ocrBusy = false; $('#bOcr').disabled = !pages.length; }
}

// capa de texto invisible: el PDF guardado permite buscar y copiar
function drawOcrLayer(pg, p, font, fix) {
  const hidden = p.anns.filter(a => a.bg || a.type === 'white').map(a => ({ box: a.bg ?? a, inv: inverse(mul(inverse(p.ocr.m), a.m)) }));
  const count = replaced;
  pg.pushOperators(pushGraphicsState(), concatTransformationMatrix(...mul(mul(fix, p.ocr.m), [1, 0, 0, -1, 0, 0])));
  for (const l of p.ocr.lines) {
    for (const w of (l.words.length ? l.words : [l])) {
      const covered = hidden.some(({ box, inv }) => { const [x, y] = apply(inv, w.x + w.w / 2, l.y - l.size * .3);
        return x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h; });
      const text = clean(w.str);
      if (covered || !text.trim() || w.w <= 0) continue;
      const size = Math.max(1, w.w / font.widthOfTextAtSize(text, 1));
      pg.drawText(text, { x: w.x, y: -l.y, size, font, opacity: 0 });
    }
  }
  pg.pushOperators(popGraphicsState());
  replaced = count;
}

const opts = () => ({ color: $('#oColor').value, size: +$('#oSize').value || 14, width: +$('#oWidth').value || 2 });
let drag = null;

$('#pages').addEventListener('pointerdown', async e => {
  const d = e.target.closest('.page');
  if (!d || e.button !== 0 || tool === 'edit') return;
  const p = page(+d.dataset.id), svg = d.querySelector('svg');
  setCurrent(p.id);
  const vp = viewport(p, 1);
  const view = ev => { const r = svg.getBoundingClientRect(); return [(ev.clientX - r.left) * vp.width / r.width, (ev.clientY - r.top) * vp.height / r.height]; };
  const [vx, vy] = view(e);

  if (window.quickPlace?.(p, vp, vx, vy)) return;

  if (tool === 'select') {
    const handle = e.target.dataset.h, hit = e.target.closest('[data-a]');
    const id = handle ? +handle : hit ? +hit.dataset.a : null;
    sel = id; drawAll();
    if (id === null) return;
    const a = p.anns.find(x => x.id === id);
    const toLocal = ev => apply(inverse(mul(viewport(p, 1).transform, a.m)), ...view(ev));
    drag = { p, d, a, mode: handle ? 'size' : 'move', toLocal, start: toLocal(e), orig: structuredClone(a), before: snap(), moved: false };
  } else if (pendingImage && tool === 'image') {
    const im = images.get(pendingImage.id);
    const w = Math.min(pendingImage.width, vp.width * .8), h = w * im.h / im.w;
    commit();
    const a = { id: nid(), type: 'image', m: inverse(vp.transform), img: pendingImage.id, x: vx - w / 2, y: vy - h / 2, w, h };
    p.anns.push(a); pendingImage = null; setTool('select'); sel = a.id; refresh();
    return;
  } else if (tool === 'text') {
    e.preventDefault();
    const o = opts();
    const r = await askRich('Texto nuevo', { text: '', size: o.size, color: o.color, ...lastFont });
    if (!r?.text) return;
    commit();
    lastFont = { font: r.font, bold: r.bold, italic: r.italic };
    const a = { id: nid(), type: 'text', m: inverse(vp.transform), ...r, x: vx, y: vy };
    p.anns.push(a); setTool('select'); sel = a.id; refresh();
    return;
  } else {
    const o = opts();
    const a = { id: nid(), type: tool, m: inverse(vp.transform), color: o.color, width: o.width };
    if (tool === 'pen') a.pts = [[vx, vy]];
    else if (tool === 'line' || tool === 'arrow') a.pts = [[vx, vy], [vx, vy]];
    else Object.assign(a, { x: vx, y: vy, w: 0, h: 0 });
    drag = { p, d, a, mode: 'create', toLocal: view, start: [vx, vy], before: snap(), moved: false };
    p.anns.push(a);
  }
  e.preventDefault();
  try { $('#pages').setPointerCapture(e.pointerId); } catch {}
});

$('#pages').addEventListener('pointermove', e => {
  if (!drag) return;
  const { a, mode, start, orig } = drag, [x, y] = drag.toLocal(e), dx = x - start[0], dy = y - start[1];
  if (Math.abs(dx) + Math.abs(dy) > 1) drag.moved = true;
  if (mode === 'create') {
    if (a.type === 'pen') a.pts.push([x, y]);
    else if (a.pts) a.pts[1] = [x, y];
    else Object.assign(a, { x: Math.min(x, start[0]), y: Math.min(y, start[1]), w: Math.abs(dx), h: Math.abs(dy) });
  } else if (mode === 'move') {
    if (!drag.moved) return;
    if (a.pts) a.pts = orig.pts.map(q => [q[0] + dx, q[1] + dy]);
    else { a.x = orig.x + dx; a.y = orig.y + dy; }   // el fondo blanco (bg) se queda cubriendo el original
  } else if (a.type === 'text') a.size = Math.max(4, Math.round((orig.size + dy / orig.text.split('\n').length) * 10) / 10);
  else if (a.type === 'image') { a.w = Math.max(10, orig.w + dx); a.h = a.w * orig.h / orig.w; }
  else { a.w = Math.max(4, orig.w + dx); a.h = Math.max(4, orig.h + dy); }
  drawOverlay(drag.d);
});

function endDrag() {
  if (!drag) return;
  const { a, p, mode, moved, before } = drag;
  drag = null;
  if (mode === 'create' && (!moved || (a.w !== undefined && (a.w < 2 || a.h < 2)))) p.anns = p.anns.filter(x => x !== a);
  else if (moved) { commit(before); $('#bUndo').disabled = false; $('#bRedo').disabled = true; }
  drawAll();
}
$('#pages').addEventListener('pointerup', endDrag);
$('#pages').addEventListener('pointercancel', endDrag);

$('#pages').addEventListener('dblclick', async e => {
  const hit = e.target.closest('[data-a]'), d = e.target.closest('.page');
  if (!hit || !d || tool !== 'select') return;
  const a = page(+d.dataset.id).anns.find(x => x.id === +hit.dataset.a);
  if (a?.type !== 'text') return;
  const r = await askRich('Editar texto', { text: a.text, size: a.size, color: a.color, font: a.font ?? 'helv', bold: !!a.bold, italic: !!a.italic });
  if (!r) return;
  commit();
  if (a.bg) a.y += (a.size - r.size) * .85;   // conserva la línea base
  Object.assign(a, r); refresh();
});

function deleteSel() {
  if (sel === null) return;
  commit();
  pages.forEach(p => p.anns = p.anns.filter(a => a.id !== sel));
  sel = null; refresh();
}
for (const [inp, key] of [['#oColor', 'color'], ['#oSize', 'size'], ['#oWidth', 'width']]) {
  $(inp).addEventListener('change', () => {
    const a = pages.flatMap(p => p.anns).find(a => a.id === sel);
    if (!a) return;
    commit(); a[key] = opts()[key]; refresh();
  });
}

/* ---------- firma e imagen ---------- */
async function placeImage(file, width) {
  const id = await addImage(file);
  setTool('image'); pendingImage = { id, width };
  status('Haz clic en la página donde quieres colocarla. Luego puedes moverla o cambiar su tamaño.');
}
/* ---------- páginas ---------- */
function pageAction(act) {
  const i = pages.findIndex(p => p.id === cur);
  if (i < 0) return;
  const p = pages[i];
  if (act === 'extract') return extract();
  if (act === 'up' && i === 0) return;
  if (act === 'down' && i === pages.length - 1) return;
  commit();
  if (act === 'rotl') p.rot = (p.rot + 270) % 360;
  if (act === 'rotr') p.rot = (p.rot + 90) % 360;
  if (act === 'up' || act === 'down') { const j = i + (act === 'up' ? -1 : 1); [pages[i], pages[j]] = [pages[j], pages[i]]; }
  if (act === 'dup') { const c = structuredClone(p); c.id = nid(); c.anns.forEach(a => a.id = nid()); pages.splice(i + 1, 0, c); cur = c.id; }
  if (act === 'blank') { const v = viewport(p, 1), b = blankPage(v.width, v.height); pages.splice(i + 1, 0, b); cur = b.id; }
  if (act === 'del') { pages.splice(i, 1); cur = pages[Math.min(i, pages.length - 1)]?.id ?? null; }
  sel = null; refresh();
  if (tool === 'edit') setTool('edit');
}
function parseRange(s, n) {
  const out = [];
  for (const part of s.split(',')) {
    const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) return null;
    const a = +m[1], b = +(m[2] ?? m[1]);
    if (a < 1 || b > n || a > b) return null;
    for (let i = a; i <= b; i++) out.push(i - 1);
  }
  return out;
}
async function extract() {
  const here = pages.findIndex(p => p.id === cur) + 1;
  const s = await askText('Páginas a extraer (ej.: 1-3, 5)', String(here), 'text');
  if (s === null) return;
  const idx = parseRange(s, pages.length);
  if (!idx) return alert('Rango no válido. Usa números entre 1 y ' + pages.length + '.');
  await save(idx.map(i => pages[i]), fileName + '_extracto.pdf');
}

let dragThumb = null;
$('#thumbs').addEventListener('click', e => { const t = e.target.closest('.th'); if (t) setCurrent(+t.dataset.id, true); });
$('#thumbs').addEventListener('dragstart', e => { dragThumb = +e.target.closest('.th').dataset.id; e.dataTransfer.setData('text/plain', 'pagina'); });
$('#thumbs').addEventListener('dragover', e => {
  if (dragThumb === null) return;
  e.preventDefault(); $$('.th').forEach(t => t.classList.remove('drop'));
  e.target.closest('.th')?.classList.add('drop');
});
$('#thumbs').addEventListener('drop', e => {
  if (dragThumb === null) return;
  e.preventDefault(); e.stopPropagation();
  const t = e.target.closest('.th'), from = pages.findIndex(p => p.id === dragThumb);
  const to = t ? pages.findIndex(p => p.id === +t.dataset.id) : pages.length;
  dragThumb = null;
  if (from === to) return refresh();
  commit();
  const [m] = pages.splice(from, 1);
  pages.splice(from < to ? to - 1 : to, 0, m);
  cur = m.id; refresh();
});
$('#thumbs').addEventListener('dragend', () => { dragThumb = null; $$('.th').forEach(t => t.classList.remove('drop')); });

/* ---------- formulario, numeración, marca de agua ---------- */
async function fillForm() {
  const list = [];
  for (const id of new Set(pages.map(p => p.src).filter(Boolean))) {
    const s = sources.get(id);
    if (s.encrypted) continue;
    try {
      const doc = await PDFDocument.load(s.bytes);
      for (const f of doc.getForm().getFields()) {
        const kind = f instanceof PDFLib.PDFTextField ? 'text' : f instanceof PDFLib.PDFCheckBox ? 'check'
          : (f instanceof PDFLib.PDFDropdown || f instanceof PDFLib.PDFOptionList || f instanceof PDFLib.PDFRadioGroup) ? 'choice' : null;
        if (kind) list.push({ id, doc, f, kind });
      }
    } catch (e) { console.warn(e); }
  }
  if (!list.length) return alert('Este PDF no tiene campos de formulario.\nUsa "Agregar texto" para escribir encima.');
  const html = list.map(({ f, kind }, i) => {
    let ctl;
    if (kind === 'text') ctl = f.isMultiline() ? `<textarea data-i="${i}" style="width:260px;height:60px">${esc(f.getText() ?? '')}</textarea>` : `<input data-i="${i}" value="${esc(f.getText() ?? '')}">`;
    else if (kind === 'check') ctl = `<input type="checkbox" data-i="${i}" ${f.isChecked() ? 'checked' : ''}>`;
    else {
      const selected = [].concat(f.getSelected() ?? []);
      ctl = `<select data-i="${i}"><option value=""></option>${f.getOptions().map(o => `<option ${selected.includes(o) ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    }
    return `<div class="field"><span>${esc(f.getName())}</span>${ctl}</div>`;
  }).join('');
  const b = await dialog('Formulario (al aceptar, los valores quedan fijos en la página)', html);
  if (!b) return;
  try {
    const docs = new Map();
    list.forEach(({ id, doc, f, kind }, i) => {
      const c = b.querySelector(`[data-i="${i}"]`);
      docs.set(id, doc);
      if (f.isReadOnly()) return;
      if (kind === 'text') {
        const v = clean(c.value), max = f.getMaxLength();
        f.setText(max ? v.slice(0, max) : v);
      } else if (kind === 'check') c.checked ? f.check() : f.uncheck();
      else if (c.value) f.select(c.value);
    });
    const before = snap();
    for (const [id, doc] of docs) {
      doc.getForm().flatten();
      const nu = await loadSource(await doc.save(), sources.get(id).name);
      pages.forEach(p => { if (p.src === id) p.src = nu; });
    }
    commit(before); refresh(); status('Formulario aplicado.');
  } catch (e) { console.error(e); alert('No se pudo llenar el formulario: ' + e.message); }
}
function stamp(p, make) {
  const vp = viewport(p, 1);
  p.anns.push({ id: nid(), m: inverse(vp.transform), type: 'text', ...make(vp) });
}
const measure = (text, size) => { const c = document.createElement('canvas').getContext('2d'); c.font = size + 'px Helvetica, Arial'; return c.measureText(text).width; };
function numberPages() {
  commit();
  pages.forEach((p, i) => {
    p.anns = p.anns.filter(a => a.role !== 'num');
    const text = `${i + 1} / ${pages.length}`;
    stamp(p, vp => ({ role: 'num', text, size: 10, color: '#333333', x: (vp.width - measure(text, 10)) / 2, y: vp.height - 28 }));
  });
  refresh(); status('Páginas numeradas. Si cambias el orden, vuelve a numerar.');
}
async function watermark() {
  const text = await askText('Texto de la marca de agua (vacío = quitarla)', 'CONFIDENCIAL', 'text');
  if (text === null) return;
  commit();
  pages.forEach(p => {
    p.anns = p.anns.filter(a => a.role !== 'mark');
    if (!text.trim()) return;
    const vp = viewport(p, 1), size = Math.min(90, vp.width * .75 / (measure(text, 100) / 100));
    const w = measure(text, size);
    // giro de -35° alrededor del centro, expresado en la matriz de la anotación
    const r = -35 * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), cx = vp.width / 2, cy = vp.height / 2;
    const m = mul(inverse(vp.transform), [c, s, -s, c, cx, cy]);
    p.anns.unshift({ id: nid(), role: 'mark', type: 'text', m, text, size, color: '#808080', opacity: .3, x: -w / 2, y: -size / 2 });
  });
  refresh();
}

/* ---------- guardar ---------- */
const WIN = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');
let replaced = 0;
function clean(s) {
  return [...String(s).replace(/\r/g, '').replace(/\t/g, '    ')].map(ch => {
    const c = ch.codePointAt(0);
    if (ch === '\n' || (c >= 32 && c < 127) || (c >= 160 && c <= 255) || WIN.has(ch)) return ch;
    replaced++; return '?';
  }).join('');
}
const color = h => rgb(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));

const hasRedact = p => p.anns.some(a => a.type === 'redact');
// al sustituir una página censurada por una imagen, el resto de su PDF debe seguir saliendo como imagen
const markCensored = p => { if (p.src && hasRedact(p)) sources.get(p.src).censored = true; };
async function renderCanvas(p, s) { const c = document.createElement('canvas'); await paint(c, p, s); return c; }

// Censura: se arma la página completa (con todo lo agregado), se convierte a imagen
// y los recuadros negros se pintan encima de los píxeles. No queda texto debajo.
async function renderFull(p, s) {
  const bytes = await buildPdf([{ ...p, anns: p.anns.filter(a => a.type !== 'redact') }], true);
  const task = lib.getDocument({ data: bytes, BinaryDataFactory: InlineData, useWorkerFetch: false, standardFontDataUrl: 'inline/', wasmUrl: 'inline/' });
  const pg = await (await task.promise).getPage(1);
  const vp = pg.getViewport({ scale: s }), c = document.createElement('canvas');
  c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
  const x = c.getContext('2d');
  await pg.render({ canvas: c, canvasContext: x, viewport: vp }).promise;
  const view = viewport(p, s);
  x.fillStyle = '#000';
  for (const a of p.anns.filter(a => a.type === 'redact')) {
    const m = mul(view.transform, a.m);
    const q = [[a.x, a.y], [a.x + a.w, a.y], [a.x + a.w, a.y + a.h], [a.x, a.y + a.h]].map(v => apply(m, ...v));
    x.beginPath(); q.forEach((v, i) => i ? x.lineTo(...v) : x.moveTo(...v)); x.closePath(); x.fill();
  }
  await task.destroy();
  return c;
}
const flatten = async (p, dpi = 200, q = .92) => (await renderFull(p, dpi / 72)).toDataURL('image/jpeg', q);

async function buildPdf(list, inner = false, small = null) {
  const out = await PDFDocument.create();
  const font = await out.embedFont(StandardFonts.Helvetica);
  const fonts = new Map();
  const fontFor = async a => {
    const f = FONTS[a.font] ?? FONTS.helv, name = f.pdf[(a.bold ? 1 : 0) + (a.italic ? 2 : 0)];
    if (!fonts.has(name)) fonts.set(name, name === 'Helvetica' ? font : await out.embedFont(StandardFonts[name]));
    return fonts.get(name);
  };
  const loaded = new Map(), embedded = new Map();
  // Si un PDF tiene alguna censura, TODAS sus páginas se guardan como imagen:
  // las páginas de un PDF pueden compartir objetos y arrastrar lo censurado.
  const tainted = new Set(inner ? [] : [...pages, ...list].filter(p => p.src && hasRedact(p)).map(p => p.src));
  if (!inner) for (const [id, s] of sources) if (s.censored) tainted.add(id);
  const flat = p => !inner && (hasRedact(p) || tainted.has(p.src));
  const locked = p => p.src && !flat(p) && sources.get(p.src).encrypted;   // no se puede copiar: va como imagen

  // copiar en bloque por origen para no duplicar fuentes ni imágenes
  const copies = new Map();
  for (const [id, s] of sources) {
    const mine = small ? [] : list.filter(p => p.src === id && !flat(p) && !locked(p));
    if (!mine.length) continue;
    if (!loaded.has(id)) loaded.set(id, await PDFDocument.load(s.bytes));
    const got = await out.copyPages(loaded.get(id), mine.map(p => p.index));
    mine.forEach((p, i) => copies.set(p, got[i]));
  }

  for (const [n, p] of list.entries()) {
    if (!inner) status(`Generando página ${n + 1} de ${list.length}…`);
    if (flat(p) || small) {
      const v = viewport(p, 1), sheet = out.addPage([v.width, v.height]);
      sheet.drawImage(await out.embedJpg(await flatten(p, small?.dpi, small?.q)), { x: 0, y: 0, width: v.width, height: v.height });
      // al comprimir se conserva el texto buscable, salvo en documentos con censura
      if (small && !flat(p)) await drawSearchLayer(sheet, p, font);
      continue;
    }
    const [x0, y0, x1, y1] = p.view;
    let pg;
    if (copies.has(p)) {
      pg = out.addPage(copies.get(p));
      pg.setRotation(degrees(totalRot(p)));
    } else if (locked(p)) {
      const v = viewport(p, 1);
      pg = out.addPage([v.width, v.height]);
      pg.drawImage(await out.embedJpg((await renderCanvas(p, 200 / 72)).toDataURL('image/jpeg', .92)), { x: 0, y: 0, width: v.width, height: v.height });
      if (!inner && !p.ocr) await drawSearchLayer(pg, p, font, false);
    } else {
      pg = out.addPage([x1 - x0, y1 - y0]);
      pg.setRotation(degrees(totalRot(p)));
      if (p.full) pg.setMediaBox(x0, y0, x1 - x0, y1 - y0);
    }
    if (p.full && !locked(p)) pg.setCropBox(x0, y0, x1 - x0, y1 - y0);
    // en páginas convertidas a imagen cambia el sistema de coordenadas
    const fix = locked(p) ? mul(inverse(viewport({ view: [0, 0, viewport(p, 1).width, viewport(p, 1).height], base: 0, rot: 0 }, 1).transform), viewport(p, 1).transform) : [1, 0, 0, 1, 0, 0];

    for (const a of p.anns) {
      if (a.type === 'redact') continue;
      // coordenadas locales (y hacia abajo) -> PDF; se dibuja con y negada
      const M = mul(mul(fix, a.m), [1, 0, 0, -1, 0, 0]);
      pg.pushOperators(pushGraphicsState(), concatTransformationMatrix(...M));
      const box = () => ({ x: a.x, y: -(a.y + a.h), width: a.w, height: a.h });
      if (a.type === 'text') {
        if (a.bg) pg.drawRectangle({ x: a.bg.x, y: -(a.bg.y + a.bg.h), width: a.bg.w, height: a.bg.h, color: color(a.bg.color ?? '#ffffff') });
        const face = await fontFor(a);
        clean(a.text).split('\n').forEach((line, i) => pg.drawText(line, { x: a.x, y: -(a.y + a.size * (0.85 + i * 1.2)),
          size: a.size, font: face, color: color(a.color), opacity: a.opacity ?? 1 }));
      } else if (a.type === 'highlight') pg.drawRectangle({ ...box(), color: color('#ffe500'), blendMode: BlendMode.Multiply });
      else if (a.type === 'white') pg.drawRectangle({ ...box(), color: rgb(1, 1, 1) });
      else if (a.type === 'rect') pg.drawRectangle({ ...box(), borderColor: color(a.color), borderWidth: a.width });
      else if (a.type === 'image') {
        if (!embedded.has(a.img)) {
          const u = images.get(a.img).url;
          embedded.set(a.img, u.startsWith('data:image/jpeg') ? await out.embedJpg(u) : await out.embedPng(u));
        }
        pg.drawImage(embedded.get(a.img), box());
      } else {
        for (const seg of segments(a))
          for (let i = 1; i < seg.length; i++)
            pg.drawLine({ start: { x: seg[i - 1][0], y: -seg[i - 1][1] }, end: { x: seg[i][0], y: -seg[i][1] },
              thickness: a.width, color: color(a.color), lineCap: LineCapStyle.Round });
      }
      pg.pushOperators(popGraphicsState());
    }
    if (p.ocr) drawOcrLayer(pg, p, font, fix);
  }
  return out.save();
}

// de mejor a peor calidad
const SIZES = [{ dpi: 150, q: .78 }, { dpi: 130, q: .68 }, { dpi: 115, q: .6 }, { dpi: 100, q: .52 }, { dpi: 85, q: .46 }, { dpi: 72, q: .4 }, { dpi: 60, q: .34 }, { dpi: 48, q: .28 }];
// la mejor calidad que quepa en max; si ninguna cabe, la más pequeña
async function fitSize(list, max) {
  const normal = await buildPdf(list);
  if (normal.length <= max) return { bytes: normal, fits: true, same: true };
  let low = 0, high = SIZES.length - 1, best = null, smallest = normal;
  while (low <= high) {
    const mid = (low + high) >> 1, bytes = await buildPdf(list, false, SIZES[mid]);
    if (bytes.length < smallest.length) smallest = bytes;
    if (bytes.length <= max) { best = { bytes, level: mid }; high = mid - 1; } else low = mid + 1;
  }
  return best ? { bytes: best.bytes, fits: true, level: best.level, before: normal.length } : { bytes: smallest, fits: false };
}

async function save(list = pages, name = fileName + '_editado.pdf', { small = null, max = 0, password = '' } = {}) {
  if (!list.length) return;
  try {
    replaced = 0;
    // la contraseña agrega un poco de peso: se deja margen
    const fitted = max ? await fitSize(list, password ? Math.floor(max * .97) - 2000 : max) : null;
    if (fitted && !fitted.fits && !confirm(`No se puede bajar a ${max / 1e6} MB. Lo más pequeño posible son ${sizeText(fitted.bytes.length)}. ¿Guardar así?`)) return status('Guardado cancelado.');
    let bytes = fitted ? fitted.bytes : await buildPdf(list, false, small);
    if (fitted?.same) alert('El documento ya pesa menos que eso (' + sizeText(bytes.length) + '): se guarda sin perder calidad.');
    else if (fitted?.level >= 5) alert('Para caber hubo que bajar mucho la calidad. Revisa que se pueda leer antes de enviarlo.');
    if (small) {
      const normal = await buildPdf(list);
      if (normal.length <= bytes.length) {
        bytes = normal;
        alert('Comprimir no reducía el tamaño, así que se guarda la versión normal (' + sizeText(normal.length) + ').');
      } else status(`Comprimido: ${sizeText(normal.length)} → ${sizeText(bytes.length)}`);
    }
    if (password) bytes = await protect(bytes, password);
    if (window.Android) {
      if (!await nativeSave(bytes, name, 'application/pdf')) return status('Guardado cancelado.');
    } else if (window.showSaveFilePicker) {
      try {
        const h = await showSaveFilePicker({ suggestedName: name, types: [{ description: 'PDF', accept: { 'application/pdf': ['.pdf'] } }] });
        const w = await h.createWritable(); await w.write(bytes); await w.close();
        name = h.name;
      } catch (e) {
        if (e.name === 'AbortError') return status('Guardado cancelado.');
        download(bytes, name);
      }
    } else download(bytes, name);
    if (list === pages) { dirty = false; window.onSaved?.(bytes, name); }
    status('Guardado: ' + name + ' (' + sizeText(bytes.length) + ')' + (replaced ? ` — ${replaced} carácter(es) no compatibles se cambiaron por "?".` : ''));
  } catch (e) { console.error(e); alert('No se pudo guardar: ' + e.message); status('Error al guardar.'); }
}
function download(bytes, name) {
  if (window.Android) return nativeSave(bytes, name, 'application/pdf');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- eventos generales ---------- */
let replaceOnPick = true;
const pick = replace => { replaceOnPick = replace; $('#fOpen').click(); };
$('#bOpen').onclick = () => pick(true);
$('#bAdd').onclick = () => pick(false);
$('#fOpen').onchange = async e => { await openFiles(e.target.files, replaceOnPick); e.target.value = ''; };
$('#bImg').onclick = () => pages.length && $('#fImg').click();
$('#fImg').onchange = async e => { if (e.target.files[0]) await placeImage(e.target.files[0], 220).catch(err => alert(err.message)); e.target.value = ''; };
$('#bSave').onclick = () => save();
$('#bUndo').onclick = () => history(undo, redo);
$('#bRedo').onclick = () => history(redo, undo);
$('#bDel').onclick = deleteSel;
$('#zIn').onclick = () => zoom(scale * 1.2);
$('#zOut').onclick = () => zoom(scale / 1.2);
$('#zFit').onclick = () => fit();
$('#bForm').onclick = fillForm;
$('#bOcr').onclick = runOcr;
$('#bNums').onclick = numberPages;
$('#bMark').onclick = watermark;
$$('#tools [data-t]').forEach(b => b.onclick = () => { pendingImage = null; setTool(b.dataset.t); });
$$('#sideBtns [data-p]').forEach(b => b.onclick = () => pageAction(b.dataset.p));
$('#view').addEventListener('dragover', e => e.preventDefault());
$('#view').addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) openFiles(e.dataTransfer.files, !pages.length); });
$('#view').addEventListener('scroll', () => {
  const mid = $('#view').getBoundingClientRect().top + $('#view').clientHeight / 3;
  const d = $$('.page').find(d => d.getBoundingClientRect().bottom > mid);
  if (d && +d.dataset.id !== cur) setCurrent(+d.dataset.id);
});
document.addEventListener('keydown', e => {
  if ($('#dlg').open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey) {
    if (k === 'o') pick(true); else if (k === 's') save();
    else if (k === 'z' && !e.shiftKey) history(undo, redo);
    else if (k === 'y' || k === 'z') history(redo, undo);
    else return;
    e.preventDefault();
  } else if (k === 'delete' || k === 'backspace') { deleteSel(); e.preventDefault(); }
  else if (k === 'v' || k === 'escape') { pendingImage = null; sel = null; setTool('select'); }
  else if (k === 't') setTool('text');
});
addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- actualizaciones desde GitHub ---------- */
const VERSION = '__VERSION__', REPO = 'andreshv05-create/EDITOR-PDF';
const newer = (a, b) => a.localeCompare(b, undefined, { numeric: true }) > 0;
async function checkUpdate() {
  $('#version').textContent = 'v' + VERSION;
  if (!window.Android && location.protocol.startsWith('http')) return;   // la versión web se actualiza sola
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`);
    if (!r.ok) return;   // sin lanzamientos o repositorio privado
    const rel = await r.json(), latest = String(rel.tag_name).replace(/^v/, '');
    if (!/^\d+(\.\d+)*$/.test(latest) || !newer(latest, VERSION)) return;
    const a = $('#update');
    // la dirección se arma aquí: nunca se usa una que venga en la respuesta
    a.href = `https://github.com/${REPO}/releases/download/v${latest}/EditorPDF.${window.Android ? 'apk' : 'html'}`;
    a.textContent = `Hay una versión nueva (v${latest}). Descargar`;
    a.hidden = false;
  } catch { /* sin internet: el editor funciona igual */ }
}
checkUpdate();
