
/* ===================== v1.1 ===================== */
var FONTS, lastFont;
FONTS = {
  helv: { label: 'Arial / Helvetica', css: 'Helvetica, Arial, sans-serif', pdf: ['Helvetica', 'HelveticaBold', 'HelveticaOblique', 'HelveticaBoldOblique'] },
  times: { label: 'Times', css: '"Times New Roman", Times, serif', pdf: ['TimesRoman', 'TimesRomanBold', 'TimesRomanItalic', 'TimesRomanBoldItalic'] },
  cour: { label: 'Courier', css: '"Courier New", Courier, monospace', pdf: ['Courier', 'CourierBold', 'CourierOblique', 'CourierBoldOblique'] },
};
lastFont = { font: 'helv', bold: false, italic: false };
const sizeText = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';

async function askRich(title, v) {
  const b = await dialog(title, `<textarea id="t">${esc(v.text)}</textarea>
    <p style="display:flex;gap:10px;flex-wrap:wrap">
      <select id="rf">${Object.entries(FONTS).map(([k, f]) => `<option value="${k}" ${k === v.font ? 'selected' : ''}>${f.label}</option>`).join('')}</select>
      <label><input type="checkbox" id="rb" ${v.bold ? 'checked' : ''}><b>Negrita</b></label>
      <label><input type="checkbox" id="ri" ${v.italic ? 'checked' : ''}><i>Cursiva</i></label>
      <label>Tamaño <input type="number" id="rs" min="4" max="200" step="0.1" value="${v.size}"></label>
      <label>Color <input type="color" id="rc" value="${v.color}"></label></p>`, el => el.querySelector('#t').focus());
  const q = id => b.querySelector(id);
  return b && { text: q('#t').value, size: +q('#rs').value || v.size, color: q('#rc').value, font: q('#rf').value, bold: q('#rb').checked, italic: q('#ri').checked };
}

// mover la selección con las flechas (Mayús = pasos de 10)
document.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!d || sel === null || $('#dlg').open || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  const p = pages.find(p => p.anns.some(a => a.id === sel));
  if (!p) return;
  e.preventDefault();
  if (!e.repeat) commit();
  const a = p.anns.find(a => a.id === sel), k = e.shiftKey ? 10 : 1;
  // el desplazamiento es el que se ve en pantalla, aunque la página esté girada
  const inv = inverse(mul(viewport(p, 1).transform, a.m));
  const dx = (inv[0] * d[0] + inv[2] * d[1]) * k, dy = (inv[1] * d[0] + inv[3] * d[1]) * k;
  if (a.pts) a.pts = a.pts.map(q => [q[0] + dx, q[1] + dy]); else { a.x += dx; a.y += dy; }
  drawAll();
});

/* ---------- texto visible de una página ---------- */
// líneas de texto del PDF/OCR que no estén tapadas o censuradas
async function visibleItems(p) {
  const vt = viewport(p, 1).transform;
  const hidden = p.anns.filter(a => a.bg || a.type === 'white' || a.type === 'redact')
    .map(a => ({ box: a.bg ?? a, inv: inverse(mul(vt, a.m)), all: a.type === 'redact' }));
  return (await textItems(p)).filter(it => !hidden.some(({ box, inv, all }) => {
    const pts = all ? [0, .1, .25, .4, .5, .6, .75, .9, 1].map(f => it.x + it.w * f) : [it.x + it.w / 2];
    return pts.some(px => { const [x, y] = apply(inv, px, it.y - it.size * .3); return x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h; });
  }));
}
// texto de la página más los textos agregados
async function pageText(p) {
  const vt = viewport(p, 1).transform;
  const items = (await visibleItems(p)).map(i => ({ str: i.str, x: i.x, y: i.y }));
  for (const a of p.anns.filter(a => a.type === 'text' && !a.role)) {
    const m = mul(vt, a.m);
    a.text.split('\n').forEach((str, n) => { const [x, y] = apply(m, a.x, a.y + a.size * (.85 + n * 1.2)); items.push({ str, x, y }); });
  }
  items.sort((a, b) => Math.abs(a.y - b.y) > 4 ? a.y - b.y : a.x - b.x);
  let out = '', last = null;
  for (const i of items) { out += last === null ? '' : Math.abs(i.y - last) > 4 ? '\n' : ' '; out += i.str; last = i.y; }
  return out;
}
async function drawSearchLayer(sheet, p, font, withAdded = true) {
  if (p.anns.some(a => a.type === 'redact')) return;
  const v = viewport(p, 1), count = replaced;
  const added = [];
  const vt = v.transform;
  for (const a of p.anns.filter(a => withAdded && a.type === 'text')) {
    const m = mul(vt, a.m);
    if (Math.abs(m[1]) > .01) continue;
    a.text.split('\n').forEach((str, n) => {
      const [x, y] = apply(m, a.x, a.y + a.size * (.85 + n * 1.2));
      added.push({ str, x, y, w: font.widthOfTextAtSize(clean(str), a.size) });
    });
  }
  for (const i of [...await visibleItems(p), ...added]) {
    const text = clean(i.str);
    if (!text.trim() || i.w <= 0) continue;
    sheet.drawText(text, { x: i.x, y: v.height - i.y, size: Math.max(1, i.w / font.widthOfTextAtSize(text, 1)), font, opacity: 0 });
  }
  replaced = count;
}

/* ---------- buscar ---------- */
var found = [], foundAt = -1;
let foundQuery = '';
const fold = s => [...s].map(c => c.normalize('NFD')[0].toLowerCase()).join('');
function drawFound(p, svg) {
  const f = found?.[foundAt];
  if (f && f.page === p.id && f.rot === totalRot(p)) el('rect', { class: 'found', x: f.x, y: f.y, width: f.w, height: f.h }, svg);
}
async function search(step) {
  const q = fold($('#find').value.trim());
  const key = q + '|' + snap().length + '|' + pages.map(p => p.id + ':' + totalRot(p)).join();
  if (key !== foundQuery) {
    foundQuery = key; found = []; foundAt = -1;
    if (q) for (const p of pages) for (const it of await visibleItems(p)) {
      const text = fold(it.str);
      for (let i = text.indexOf(q); i >= 0; i = text.indexOf(q, i + q.length))
        found.push({ page: p.id, rot: totalRot(p), x: it.x + it.w * i / text.length, y: it.y - it.size * .9, w: it.w * q.length / text.length, h: it.size * 1.15 });
    }
  }
  if (found.length) foundAt = foundAt < 0 ? 0 : (foundAt + step + found.length) % found.length;
  $('#findCount').textContent = !q ? '' : found.length ? `${foundAt + 1}/${found.length}` : '0';
  if (q && !found.length) status('Sin resultados. Si es un escaneo, pasa primero el OCR.');
  drawAll();
  if (found.length) {
    setCurrent(found[foundAt].page, false);
    $(`.page[data-id="${found[foundAt].page}"] .found`)?.scrollIntoView({ block: 'center', inline: 'nearest' });
  }
}
$('#find').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); search(e.shiftKey ? -1 : 1); } });
$('#find').addEventListener('input', () => { if (!$('#find').value) search(0); });
$('#findNext').onclick = () => search(1);
$('#findPrev').onclick = () => search(-1);
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); $('#find').select(); } });

/* ---------- firmas y sellos guardados ---------- */
const STORE = 'editorpdf.sellos';
const loadStamps = () => { try { return JSON.parse(localStorage.getItem(STORE)) ?? []; } catch { return []; } };
function storeStamps(list) {
  try { localStorage.setItem(STORE, JSON.stringify(list)); return true; }
  catch { alert('El navegador no permitió guardar (puede estar lleno o en modo privado).'); return false; }
}
function textStamp(label, withDate, ink) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const date = withDate ? new Date().toLocaleDateString('es-MX') : '';
  x.font = 'bold 72px Arial';
  c.width = Math.ceil(Math.max(x.measureText(label).width, 320) + 70); c.height = date ? 180 : 125;
  x.strokeStyle = x.fillStyle = ink; x.lineWidth = 9; x.strokeRect(8, 8, c.width - 16, c.height - 16);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 72px Arial';
  x.fillText(label, c.width / 2, 66);
  if (date) { x.font = '40px Arial'; x.fillText(date, c.width / 2, 136); }
  return c.toDataURL('image/png');
}
const dataFile = async url => new File([await (await fetch(url)).blob()], 'sello.png', { type: 'image/png' });
async function drawSignature() {
  let used = false;
  const b = await dialog('Dibuja tu firma', '<canvas id="sigPad" width="600" height="220"></canvas><div><button type="button" id="sigClear">Limpiar</button> <label><input type="checkbox" id="sigKeep"> Guardarla en este navegador</label></div>', el => {
    const c = el.querySelector('#sigPad'), x = c.getContext('2d');
    let on = false;
    x.lineWidth = 3; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#10245c';
    const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
    c.onpointerdown = e => { on = true; c.setPointerCapture(e.pointerId); x.beginPath(); x.moveTo(...pt(e)); };
    c.onpointermove = e => { if (on) { x.lineTo(...pt(e)); x.stroke(); used = true; } };
    c.onpointerup = () => on = false;
    el.querySelector('#sigClear').onclick = () => { x.clearRect(0, 0, c.width, c.height); used = false; };
  });
  if (!b || !used) return;
  const url = b.querySelector('#sigPad').toDataURL('image/png');
  if (b.querySelector('#sigKeep').checked) storeStamps([...loadStamps(), { url, w: 180 }]);
  await placeImage(await dataFile(url), 180);
}
async function stampsDialog() {
  let action = null;
  const paint = el => {
    const list = loadStamps();
    el.querySelector('.stamps').innerHTML = list.map((s, i) => `<div><img src="${esc(s.url)}" alt=""><button type="button" data-use="${i}">Usar</button> <button type="button" data-rm="${i}">Quitar</button></div>`).join('')
      || '<span style="color:var(--mut)">Aún no hay firmas ni sellos guardados.</span>';
  };
  await dialog('Firmas y sellos', `<div class="stamps"></div>
    <p><button type="button" data-new="draw">Dibujar firma</button> <button type="button" data-new="file">Cargar imagen (firma o sello)</button> ${window.signaturePhoto ? '<button type="button" data-new="photo">Firma desde foto</button>' : ''}</p>
    <p style="display:flex;gap:8px;flex-wrap:wrap">
      <input id="sText" list="sList" value="PAGADO" maxlength="30"><datalist id="sList"><option>PAGADO</option><option>RECIBIDO</option><option>AUTORIZADO</option><option>CANCELADO</option><option>COPIA</option></datalist>
      <input type="color" id="sColor" value="#c81e1e"><label><input type="checkbox" id="sDate" checked> con fecha de hoy</label>
      <button type="button" data-new="text">Poner sello</button> <button type="button" data-new="keep">Guardar sello</button></p>`, el => {
    paint(el);
    el.onclick = e => {
      const t = e.target.closest('button');
      if (!t) return;
      const d = t.dataset, make = () => textStamp(el.querySelector('#sText').value.trim() || 'SELLO', el.querySelector('#sDate').checked, el.querySelector('#sColor').value);
      if (d.rm !== undefined) { const list = loadStamps(); list.splice(+d.rm, 1); storeStamps(list); return paint(el); }
      if (d.new === 'keep') { storeStamps([...loadStamps(), { url: make(), w: 160 }]); return paint(el); }
      if (d.use !== undefined) action = loadStamps()[+d.use];
      else if (d.new === 'text') action = { url: make(), w: 160 };
      else action = { kind: d.new };
      $('#dlg').close('cancel');
    };
  });
  $('#dBody').onclick = null;
  if (!action) return;
  if (action.kind === 'draw') return drawSignature();
  if (action.kind === 'photo') return window.signaturePhoto();
  if (action.kind === 'file') {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
    input.onchange = async () => {
      if (!input.files[0]) return;
      const id = await addImage(input.files[0]), url = images.get(id).url;
      storeStamps([...loadStamps(), { url, w: 160 }]);
      await placeImage(await dataFile(url), 160);
    };
    return input.click();
  }
  await placeImage(await dataFile(action.url), action.w);
}
$('#bSign').onclick = () => pages.length && stampsDialog().catch(e => alert(e.message));

/* ---------- guardar con opciones ---------- */
async function saveOptions(mode) {
  const only = typeof mode === 'string' ? mode : '';
  const b = await dialog(only === 'compress' ? 'Comprimir' : only === 'password' ? 'Poner contraseña' : 'Guardar con opciones', `<div ${only === 'password' ? 'hidden' : ''}>
    <p><label>Comprimir <select id="oc"><option value="">No</option><option value="150,.75">Ligero (se ve muy bien)</option><option value="110,.6">Medio</option><option value="85,.5">Fuerte (para correo)</option><option value="max">Hasta un peso exacto…</option></select></label></p>
    <p id="omax" hidden><label>Que pese como máximo <input type="number" id="mb" min="0.1" step="0.1" value="2" inputmode="decimal" style="width:6em"> MB</label></p>
    <p style="color:var(--mut);max-width:420px">Al comprimir, cada página se guarda como imagen; se conserva la búsqueda de texto horizontal.</p></div><div ${only === 'compress' ? 'hidden' : ''}>
    <p><label>Contraseña <input type="password" id="pw1" autocomplete="new-password"></label></p>
    <p><label>Repetir <input type="password" id="pw2" autocomplete="new-password"></label></p>
    <p style="color:var(--mut)">Déjala vacía para no proteger. Si la olvidas no se puede recuperar.</p></div>`,
    el_ => {
      el_.querySelector('#oc').onchange = e => el_.querySelector('#omax').hidden = e.target.value !== 'max';
      if (only === 'compress') el_.querySelector('#oc option[value=""]').remove();
      if (only === 'password') el_.querySelector('#oc').value = '';
    });
  if (!b) return;
  const level = b.querySelector('#oc').value, password = b.querySelector('#pw1').value;
  if (only === 'compress' && !level) return alert('Elige cuánto comprimir.');
  if (only === 'password' && !password) return alert('Escribe la contraseña.');
  if (password !== b.querySelector('#pw2').value) return alert('Las contraseñas no coinciden. No se guardó.');
  const [dpi, q] = level.split(',').map(Number);
  const max = level === 'max' ? Math.floor(parseFloat(b.querySelector('#mb').value) * 1e6) : 0;
  if (level === 'max' && !(max > 0)) return alert('Escribe cuántos MB como máximo.');
  await save(pages, fileName + (password ? '_protegido.pdf' : level ? '_comprimido.pdf' : '_editado.pdf'), { small: level && !max ? { dpi, q } : null, max, password });
}
$('#bSaveAs').onclick = saveOptions;

/* ---------- contraseña: AES-256 (PDF 2.0, revisión 6) ---------- */
const join = (...a) => { const out = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { out.set(x, i); i += x.length; } return out; };
const random = n => crypto.getRandomValues(new Uint8Array(n));
const hex = a => Array.from(a, b => b.toString(16).padStart(2, '0')).join('');
const aesKey = (raw) => crypto.subtle.importKey('raw', raw, 'AES-CBC', false, ['encrypt']);
const cbc = async (key, iv, data) => new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, data));
async function cbcRaw(raw, iv, data) { return (await cbc(await aesKey(raw), iv, data)).slice(0, data.length); }   // datos múltiplos de 16
async function hardHash(pw, salt, extra) {
  let k = new Uint8Array(await crypto.subtle.digest('SHA-256', join(pw, salt, extra)));
  for (let round = 1; ; round++) {
    const one = join(pw, k, extra), many = new Uint8Array(one.length * 64);
    for (let i = 0; i < 64; i++) many.set(one, i * one.length);
    const e = await cbcRaw(k.slice(0, 16), k.slice(16, 32), many);
    const mod = e.slice(0, 16).reduce((a, b) => a + b, 0) % 3;
    k = new Uint8Array(await crypto.subtle.digest(['SHA-256', 'SHA-384', 'SHA-512'][mod], e));
    if (round >= 64 && e[e.length - 1] <= round - 32) return k.slice(0, 32);
  }
}
async function protect(bytes, password) {
  const { PDFName, PDFString, PDFHexString, PDFDict, PDFArray, PDFRawStream } = PDFLib;
  const load = b => PDFDocument.load(b, { updateMetadata: false });
  // primero sin flujos de objetos, para que cada objeto se pueda cifrar por separado
  const doc = await load(await (await load(bytes)).save({ useObjectStreams: false }));
  const fileKey = random(32), key = await aesKey(fileKey);
  const seal = async data => { const iv = random(16); return join(iv, await cbc(key, iv, data)); };
  const walk = async obj => {
    if (obj instanceof PDFString || obj instanceof PDFHexString) return PDFHexString.of(hex(await seal(obj.asBytes())));
    if (obj instanceof PDFDict) for (const [k, v] of obj.entries()) obj.set(k, await walk(v));
    else if (obj instanceof PDFArray) for (let i = 0; i < obj.size(); i++) obj.set(i, await walk(obj.get(i)));
    return obj;
  };
  const ctx = doc.context;
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream) {
      const type = obj.dict.get(PDFName.of('Type'))?.toString();
      if (type === '/XRef' || type === '/ObjStm') { ctx.delete(ref); continue; }
      await walk(obj.dict);
      const data = await seal(obj.contents);
      obj.dict.set(PDFName.of('Length'), ctx.obj(data.length));
      ctx.assign(ref, PDFRawStream.of(obj.dict, data));
    } else ctx.assign(ref, await walk(obj));
  }
  const pw = new TextEncoder().encode(password.normalize('NFKC')).slice(0, 127), none = new Uint8Array(0), zero = new Uint8Array(16);
  const entry = async (secret, extra) => {
    const check = random(8), salt = random(8);
    const value = join(await hardHash(secret, check, extra), check, salt);
    return [value, await cbcRaw(await hardHash(secret, salt, extra), zero, fileKey)];
  };
  const [U, UE] = await entry(pw, none), [O, OE] = await entry(pw, U);
  const perms = await cbcRaw(fileKey, zero, join(new Uint8Array([252, 255, 255, 255, 255, 255, 255, 255, 84, 97, 100, 98]), random(4)));
  const h = a => PDFHexString.of(hex(a));
  const enc = ctx.obj({ Filter: 'Standard', V: 5, R: 6, Length: 256, P: -4, StmF: 'StdCF', StrF: 'StdCF',
    CF: { StdCF: { CFM: 'AESV3', Length: 32, AuthEvent: 'DocOpen' } } });
  for (const [k, v] of Object.entries({ O, U, OE, UE, Perms: perms })) enc.set(PDFName.of(k), h(v));
  ctx.trailerInfo.Encrypt = ctx.register(enc);
  const id = h(random(16));
  ctx.trailerInfo.ID = ctx.obj([id, id]);
  return doc.save({ useObjectStreams: false, addDefaultPage: false, updateFieldAppearances: false });
}

/* ---------- dividir ---------- */
async function split() {
  const b = await dialog('Dividir PDF', `
    <p><label><input type="radio" name="how" value="every" checked> Un archivo cada <input type="number" id="every" value="1" min="1"> página(s)</label></p>
    <p><label><input type="radio" name="how" value="ranges"> Por rangos, separados con punto y coma</label></p>
    <p><input id="ranges" placeholder="1-3; 4; 5-8" style="width:280px"></p>`);
  if (!b) return;
  let groups = [];
  if (b.querySelector('[name=how]:checked').value === 'every') {
    const n = Math.max(1, Math.floor(+b.querySelector('#every').value || 1));
    for (let i = 0; i < pages.length; i += n) groups.push(pages.slice(i, i + n));
  } else {
    for (const part of b.querySelector('#ranges').value.split(';').filter(x => x.trim())) {
      const idx = parseRange(part, pages.length);
      if (!idx) return alert('Rango no válido: "' + part + '". Hay ' + pages.length + ' página(s).');
      groups.push(idx.map(i => pages[i]));
    }
  }
  if (!groups.length) return;
  const files = [];
  try {
    for (const [n, g] of groups.entries()) files.push({ name: `${fileName}_parte${n + 1}.pdf`, type: 'application/pdf', make: () => buildPdf(g) });
    await saveMany(files);
  } catch (e) { console.error(e); alert('No se pudo dividir: ' + e.message); }
}
// varios archivos: en una carpeta si el navegador lo permite; si no, descargas
async function saveMany(files) {
  let dir = null;
  if (window.showDirectoryPicker && files.length > 1) {
    try { dir = await showDirectoryPicker({ mode: 'readwrite' }); }
    catch (e) { if (e.name === 'AbortError') return status('Cancelado.'); }
  }
  for (const [n, f] of files.entries()) {
    status(`Guardando archivo ${n + 1} de ${files.length}…`);
    const data = await f.make();
    if (window.Android) {
      const bytes = new Uint8Array(await new Blob([data]).arrayBuffer());
      if (!await nativeSave(bytes, f.name, f.type.split(';')[0])) return status('Cancelado.');
    } else if (dir) {
      let name = f.name;   // no se sobrescriben archivos que ya existan
      for (let i = 2; await dir.getFileHandle(name).then(() => true, () => false); i++) name = f.name.replace(/(\.\w+)$/, `_${i}$1`);
      const w = await (await dir.getFileHandle(name, { create: true })).createWritable();
      await w.write(data); await w.close();
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data], { type: f.type }));
      a.download = f.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 20000);
      await new Promise(r => setTimeout(r, 250));
    }
  }
  status(`${files.length} archivo(s) guardado(s).`);
}
$('#bSplit').onclick = split;

/* ---------- Word: solo texto, una línea por párrafo ---------- */
const crcTable = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function crc32(d) { let c = ~0; for (let i = 0; i < d.length; i++) c = crcTable[(c ^ d[i]) & 255] ^ (c >>> 8); return ~c >>> 0; }
// contenedor de un .docx (formato zip sin compresión)
function container(files) {
  const enc = new TextEncoder(), parts = [], index = [];
  const rec = (...fields) => { const out = new Uint8Array(fields.reduce((n, f) => n + f[1], 0)), v = new DataView(out.buffer); let o = 0;
    for (const [value, size] of fields) { size === 2 ? v.setUint16(o, value, true) : v.setUint32(o, value, true); o += size; } return out; };
  let offset = 0, indexSize = 0;
  for (const [name, text] of files) {
    const n = enc.encode(name), d = enc.encode(text), crc = crc32(d);
    const common = [[20, 2], [0x800, 2], [0, 2], [0, 2], [33, 2], [crc, 4], [d.length, 4], [d.length, 4], [n.length, 2]];
    const local = rec([0x04034b50, 4], ...common, [0, 2]);
    const entry = rec([0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]);
    parts.push(local, n, d); index.push(entry, n);
    offset += local.length + n.length + d.length; indexSize += entry.length + n.length;
  }
  const end = rec([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [indexSize, 4], [offset, 4], [0, 2]);
  return new Blob([...parts, ...index, end]);
}
async function wordFile(list) {
  const xml = s => esc(s.replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, ''));
  let body = '', found = false;
  for (const [n, p] of list.entries()) {
    status(`Preparando Word: página ${n + 1} de ${list.length}…`);
    const vt = viewport(p, 1).transform;
    const items = (await visibleItems(p)).map(i => ({ ...i }));
    for (const a of p.anns.filter(a => a.type === 'text' && !a.role)) {
      const m = mul(vt, a.m);
      a.text.split('\n').forEach((str, k) => { const [x, y] = apply(m, a.x, a.y + a.size * (.85 + k * 1.2)); items.push({ str, x, y, size: a.size, bold: a.bold, italic: a.italic }); });
    }
    items.sort((a, b) => Math.abs(a.y - b.y) > 4 ? a.y - b.y : a.x - b.x);
    const lines = [];
    for (const i of items) lines.length && Math.abs(i.y - lines.at(-1)[0].y) <= 4 ? lines.at(-1).push(i) : lines.push([i]);
    if (n) body += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    for (const line of lines) {
      found ||= line.some(i => i.str.trim());
      body += '<w:p><w:pPr><w:spacing w:after="0"/></w:pPr>' + line.sort((a, b) => a.x - b.x).map((i, k) => {
        const half = Math.round(Math.max(6, Math.min(48, i.size || 11)) * 2);
        return `<w:r><w:rPr>${i.bold ? '<w:b/>' : ''}${i.italic ? '<w:i/>' : ''}<w:sz w:val="${half}"/></w:rPr><w:t xml:space="preserve">${k ? ' ' : ''}${xml(i.str.trim())}</w:t></w:r>`;
      }).join('') + '</w:p>';
    }
  }
  if (!found) return null;
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return container([
    ['[Content_Types].xml', head + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'],
    ['_rels/.rels', head + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],
    ['word/document.xml', head + `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>`],
  ]);
}

/* ---------- exportar ---------- */
async function exportPages() {
  const b = await dialog('Exportar', `
    <p><label>Formato <select id="ef"><option value="jpg">Imágenes JPG</option><option value="png">Imágenes PNG</option><option value="txt">Texto (.txt)</option><option value="docx">Word (.docx), solo texto</option></select></label></p>
    <p><label>Páginas <input id="er" value="1-${pages.length}"></label></p>
    <p><label>Calidad de imagen <select id="ed"><option value="100">Normal</option><option value="200" selected>Alta</option><option value="300">Impresión</option></select></label></p>`);
  if (!b) return;
  const type = b.querySelector('#ef').value, dpi = +b.querySelector('#ed').value;
  const idx = parseRange(b.querySelector('#er').value, pages.length);
  if (!idx) return alert('Rango no válido.');
  try {
    if (type === 'docx') {
      const data = await wordFile(idx.map(i => pages[i]));
      if (!data) return alert('No hay texto que exportar.\nSi es un escaneo, usa primero "Reconocer texto (OCR)".');
      return await saveMany([{ name: fileName + '.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', make: async () => data }]);
    }
    if (type === 'txt') {
      let out = '';
      for (const i of idx) out += `--- Página ${i + 1} ---\r\n${(await pageText(pages[i])).replace(/\n/g, '\r\n')}\r\n\r\n`;
      return await saveMany([{ name: fileName + '.txt', type: 'text/plain;charset=utf-8', make: async () => '\ufeff' + out }]);
    }
    await saveMany(idx.map(i => ({ name: `${fileName}_pag${i + 1}.${type}`, type: type === 'png' ? 'image/png' : 'image/jpeg', make: async () => {
      const c = await renderFull(pages[i], dpi / 72);
      return new Promise(r => c.toBlob(r, type === 'png' ? 'image/png' : 'image/jpeg', .92));
    } })));
  } catch (e) { console.error(e); alert('No se pudo exportar: ' + e.message); }
}
$('#bExport').onclick = exportPages;

/* ---------- mejorar escaneo ---------- */
// ángulo de las líneas de texto: el giro con el que las filas quedan más definidas
function skewAngle(canvas) {
  const k = Math.min(1, 700 / canvas.width), w = Math.round(canvas.width * k), h = Math.round(canvas.height * k);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d');
  x.drawImage(canvas, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, dark = [];
  let mean = 0;
  for (let i = 0; i < d.length; i += 4) mean += d[i] + d[i + 1] + d[i + 2];
  mean /= w * h * 3;
  for (let j = Math.round(h * .03); j < h * .97; j++) for (let i = Math.round(w * .03); i < w * .97; i++) {
    const n = (j * w + i) * 4;
    if ((d[n] + d[n + 1] + d[n + 2]) / 3 < mean * .7) dark.push(i, j);
  }
  if (dark.length < 200) return 0;
  const score = deg => {
    const t = Math.tan(deg * Math.PI / 180), rows = new Float64Array(h * 3);
    for (let n = 0; n < dark.length; n += 2) rows[Math.round(dark[n + 1] - dark[n] * t) + h]++;
    return rows.reduce((a, v) => a + v * v, 0);
  };
  let best = 0, top = score(0) * 1.02;
  for (let a = -8; a <= 8; a += .2) { const s = score(a); if (s > top) { top = s; best = a; } }
  return best;
}
function enhance(src, straighten, contrast, gray) {
  const angle = straighten ? skewAngle(src) : 0;
  const c = Object.assign(document.createElement('canvas'), { width: src.width, height: src.height }), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.translate(c.width / 2, c.height / 2); x.rotate(-angle * Math.PI / 180);
  x.drawImage(src, -src.width / 2, -src.height / 2);
  x.setTransform(1, 0, 0, 1, 0, 0);
  if (contrast || gray) {
    const img = x.getImageData(0, 0, c.width, c.height), d = img.data, histogram = new Array(256).fill(0);
    const light = i => Math.round(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11);
    for (let i = 0; i < d.length; i += 4) histogram[light(i)]++;
    const at = part => { let n = 0; for (let v = 0; v < 256; v++) if ((n += histogram[v]) >= d.length / 4 * part) return v; return 255; };
    let low = at(.01), high = at(.6);       // el papel suele ser la mayor parte de la página
    if (high - low < 60) { low = 0; high = 255; }
    for (let i = 0; i < d.length; i += 4) {
      if (gray) d[i] = d[i + 1] = d[i + 2] = light(i);
      if (contrast) for (let k = 0; k < 3; k++) d[i + k] = (d[i + k] - low) * 255 / (high - low);
    }
    x.putImageData(img, 0, 0);
  }
  return { canvas: c, angle };
}
async function improveScan() {
  const b = await dialog('Mejorar escaneo', `
    <p><label>Páginas <select id="ms"><option value="one">Solo la actual</option><option value="all">Todas</option></select></label></p>
    <p><label><input type="checkbox" id="m1" checked> Enderezar</label></p>
    <p><label><input type="checkbox" id="m2" checked> Aclarar el fondo y subir contraste</label></p>
    <p><label><input type="checkbox" id="m3"> Blanco y negro (escala de grises)</label></p>
    <p style="color:var(--mut);max-width:420px">La página se convierte en imagen, con lo que ya le agregaste incluido. Se puede deshacer. Pasa el OCR después.</p>`);
  if (!b) return;
  const on = id => b.querySelector(id).checked, options = [on('#m1'), on('#m2'), on('#m3')];
  const targets = b.querySelector('#ms').value === 'all' ? [...pages] : pages.filter(p => p.id === cur);
  const before = snap(), done = new Map(), angles = [];
  try {
    for (const [n, p] of targets.entries()) {
      status(`Mejorando página ${n + 1} de ${targets.length}…`);
      const { canvas, angle } = enhance(await renderFull(p, 200 / 72), ...options);
      const v = viewport(p, 1), id = 'i' + nid(), page = blankPage(v.width, v.height);
      images.set(id, { url: canvas.toDataURL('image/jpeg', .9), w: canvas.width, h: canvas.height });
      page.anns.push({ id: nid(), type: 'image', m: [1, 0, 0, -1, 0, v.height], img: id, x: 0, y: 0, w: v.width, h: v.height });
      markCensored(p);
      done.set(p.id, page); angles.push(angle.toFixed(1) + '°');
    }
    commit(before);
    pages = pages.map(p => done.get(p.id) ?? p);
    cur = done.get(cur)?.id ?? cur; sel = null; refresh();
    status('Listo. Inclinación corregida: ' + angles.join(', '));
  } catch (e) { console.error(e); alert('No se pudo mejorar: ' + e.message); }
}
$('#bScan').onclick = improveScan;

/* ---------- OCR incluido en el archivo ---------- */
let offlineCache = null;
function offlineOcr() {
  const get = id => document.getElementById(id)?.textContent;
  if (!get('ocr-core')) return {};
  if (!offlineCache) {
    // Abierto como archivo, el trabajador no puede leer otras direcciones de la página:
    // por eso motor, núcleo e idiomas van dentro de un solo script.
    const prelude = `const L={spa:"${get('ocr-spa')}",eng:"${get('ocr-eng')}"};
const F=self.fetch.bind(self);self.fetch=(u,o)=>{const m=String(u).match(/\\/([a-z]+)\\.traineddata(\\.gz)?$/);
return m&&L[m[1]]?Promise.resolve(new Response(Uint8Array.from(atob(L[m[1]]),c=>c.charCodeAt(0)))):F(u,o)};
const I=self.importScripts.bind(self);self.importScripts=(...a)=>{const r=a.filter(u=>!String(u).startsWith('https://offline.invalid/'));if(r.length)I(...r)};
`;
    const script = new Blob([prelude, b64bytes(get('ocr-core')), '\n;\n', b64bytes(get('ocr-worker'))], { type: 'text/javascript' });
    offlineCache = URL.createObjectURL(script);
  }
  return { workerPath: offlineCache, corePath: 'https://offline.invalid/core.js', workerBlobURL: false,
    langPath: 'https://offline.invalid', cacheMethod: 'none', gzip: true };
}

/* ---------- versión web instalable ---------- */
if (!window.Android && location.protocol === 'https:') {
  document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'manifest', href: 'manifest.webmanifest' }));
  navigator.serviceWorker?.register('sw.js').catch(console.warn);
  let prompt = null;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; $('#bInstall').hidden = false; });
  $('#bInstall').onclick = async () => { await prompt?.prompt(); $('#bInstall').hidden = true; };
  window.launchQueue?.setConsumer(async params => {
    if (params.files?.length) openFiles(await Promise.all(params.files.map(h => h.getFile())), true);
  });
}

/* ---------- app de Android ---------- */
let savedResolve = null;
// el archivo se entrega por partes a la app, que pregunta dónde guardarlo
function nativeSave(bytes, name, mime) {
  return new Promise(resolve => {
    savedResolve?.(false);
    savedResolve = resolve;
    Android.begin();
    for (let i = 0; i < bytes.length; i += 24576) Android.chunk(btoa(String.fromCharCode.apply(null, bytes.subarray(i, i + 24576))));
    Android.end(name, mime);
  });
}
window.saved = ok => { savedResolve?.(ok); savedResolve = null; };
if (window.Android) {
  window.openShared = async list => {
    try {
      const files = [];
      for (const [i, item] of list.entries()) {
        const blob = await (await fetch('/shared?i=' + i, { cache: 'no-store' })).blob();
        files.push(new File([blob], item.name, { type: item.type }));
      }
      await openFiles(files, true);
    } catch (e) { alert('No se pudo abrir: ' + e.message); }
  };
}

/* ---------- pantallas táctiles ---------- */
$('#thumbs').addEventListener('click', e => { if (e.target.closest('.th')) document.body.classList.remove('side-open'); });
// arrastrar un elemento no debe desplazar la página
$('#pages').addEventListener('touchstart', e => {
  if (tool === 'select' && e.touches.length === 1 && e.target.closest('[data-a], [data-h]')) e.preventDefault();
}, { passive: false });
// pellizcar para acercar
let pinch = null;
const spread = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
$('#view').addEventListener('touchstart', e => { if (e.touches.length === 2) { pinch = { d: spread(e.touches), k: 1 }; drag = null; } }, { passive: true });
$('#view').addEventListener('touchmove', e => {
  if (!pinch || e.touches.length !== 2) return;
  e.preventDefault();
  pinch.k = spread(e.touches) / pinch.d;
  $('#pages').style.transform = `scale(${pinch.k})`;
  $('#pages').style.transformOrigin = `50% ${$('#view').scrollTop}px`;
}, { passive: false });
$('#view').addEventListener('touchend', () => {
  if (!pinch) return;
  const k = pinch.k; pinch = null;
  $('#pages').style.transform = '';
  if (Math.abs(k - 1) < .05 || !pages.length) return;
  const view = $('#view'), top = view.scrollTop;
  const before = scale; zoom(scale * k); view.scrollTop = top * scale / before;
});
console.log('EditorPDF listo');

/* ---------- firmas a mano: el OCR no las lee como texto, así que se buscan por su forma ---------- */
const SIGN_WORDS = /firma|firmado|signature|sign here|acepto|recib[ií]|vo\.? ?bo|autoriz/i;
// canvas: la página dibujada a escala s; words: [{x, y, w, size, str, sure}] en puntos de la página
function findSignatures(canvas, s, words) {
  const k = 100 / 72 / s, W = Math.max(1, Math.round(canvas.width * k)), H = Math.max(1, Math.round(canvas.height * k)), D = 100 / 72;
  const small = document.createElement('canvas');
  small.width = W; small.height = H;
  const sx = small.getContext('2d');
  sx.drawImage(canvas, 0, 0, W, H);
  const px = sx.getImageData(0, 0, W, H).data, N = W * H;
  // papel: el gris claro más común; tinta: lo bastante oscuro o de color (azul)
  const lum = new Uint8Array(N), hist = new Uint32Array(256);
  for (let i = 0; i < N; i++) { lum[i] = px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11; hist[lum[i]]++; }
  let acc = 0, paper = 255;
  for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > N * .3) { paper = v; break; } }
  const ink = new Uint8Array(N), blue = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
    blue[i] = b - r > 35 && b - g > 10 && lum[i] < paper * .85 ? 1 : 0;
    ink[i] = lum[i] < paper * .62 || blue[i] ? 1 : 0;
  }
  // se quita el texto impreso que sí se leyó
  for (const t of words) {
    if (!t.sure) continue;
    const x0 = Math.max(0, Math.floor(t.x * D) - 1), x1 = Math.min(W, Math.ceil((t.x + t.w) * D) + 1);
    const y0 = Math.max(0, Math.floor((t.y - t.size * .95) * D) - 1), y1 = Math.min(H, Math.ceil((t.y + t.size * .3) * D) + 1);
    for (let y = y0; y < y1; y++) ink.fill(0, y * W + x0, y * W + x1);
  }
  // rayas largas (líneas para firmar, tablas): se guardan aparte y se quitan
  const rules = [], minRun = Math.round(.8 * 100);
  for (let y = 0; y < H; y++) for (let x = 0; x < W;) {
    if (!ink[y * W + x]) { x++; continue; }
    let e = x;
    while (e < W && (ink[y * W + e] || (e + 1 < W && ink[y * W + e + 1]))) e++;
    if (e - x >= minRun) {
      let thin = 0;
      for (let q = x; q < e; q++) if (!(y > 2 && ink[(y - 3) * W + q]) || !(y < H - 3 && ink[(y + 3) * W + q])) thin++;
      if (thin > (e - x) * .8) { rules.push({ x: x / D, y: y / D, w: (e - x) / D }); for (let q = x; q < e; q++) ink[y * W + q] = 0; }
    }
    x = e + 1;
  }
  for (let x = 0; x < W; x++) for (let y = 0; y < H;) {
    if (!ink[y * W + x]) { y++; continue; }
    let e = y;
    while (e < H && ink[e * W + x]) e++;
    if (e - y >= minRun) for (let q = y; q < e; q++) ink[q * W + x] = 0;
    y = e + 1;
  }
  // trazos sueltos y grupos (trazos cercanos juntos)
  const label = (mask, near) => {
    const id = new Int32Array(N).fill(-1), boxes = [], stack = [];
    for (let i = 0; i < N; i++) {
      if (!mask[i] || id[i] >= 0) continue;
      const b = { x0: W, y0: H, x1: 0, y1: 0, n: 0, blue: 0, n0: i };
      id[i] = boxes.length; stack.push(i);
      while (stack.length) {
        const j = stack.pop(), x = j % W, y = (j / W) | 0;
        b.n++; b.blue += blue[j];
        if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
        for (let dy = -near; dy <= near; dy++) {
          const yy = y + dy;
          if (yy < 0 || yy >= H) continue;
          for (let dx = -near; dx <= near; dx++) {
            const xx = x + dx;
            if (xx < 0 || xx >= W) continue;
            const q = yy * W + xx;
            if (mask[q] && id[q] < 0) { id[q] = boxes.length; stack.push(q); }
          }
        }
      }
      boxes.push(b);
    }
    return { id, boxes };
  };
  const strokes = label(ink, 1), groups = label(ink, 6);
  for (const g of groups.boxes) { g.parts = 0; g.longest = 0; }
  for (const st of strokes.boxes) {
    const g = groups.boxes[groups.id[st.n0]];
    g.parts++; g.longest = Math.max(g.longest, st.x1 - st.x0 + 1);
  }
  const near = (b, list_, gap) => list_.some(t => t.x < b.x + b.w + gap && t.x + t.w > b.x - gap && t.y > b.y - gap && t.y - t.size < b.y + b.h + gap);
  const labels = words.filter(t => SIGN_WORDS.test(t.str));
  const found = [];
  for (const g of groups.boxes) {
    const w = g.x1 - g.x0 + 1, h = g.y1 - g.y0 + 1, density = g.n / (w * h);
    if (w < 45 || h < 12 || h > 230 || w > 650 || w / h < 1 || density < .02 || density > .35 || g.parts > Math.max(30, w / 6)) continue;
    const box = { x: g.x0 / D, y: g.y0 / D, w: w / D, h: h / D, blue: g.blue > g.n * .4 };
    const cursive = g.longest / w, context = near(box, labels, 70);
    if (cursive >= .35 || ((box.blue || context) && cursive >= .2)) found.push(box);
  }
  // espacios para firmar sin firma: una etiqueta "Firma" con una raya cerca y nada escrito encima
  const empty = [], seen = new Set();
  for (const t of labels) {
    const cx = t.x + t.w / 2;
    // la raya de esa etiqueta: encima o debajo de ella, o a su derecha en el mismo renglón ("Firma: ____")
    const near_ = rules.filter(r => (r.x - 25 <= cx && cx <= r.x + r.w + 25 && r.y > t.y - t.size - 60 && r.y < t.y + 30)
      || (Math.abs(r.y - t.y) < 10 && r.x > t.x && r.x < t.x + t.w + 60));
    let rule = near_.sort((a, b) => Math.abs(a.y - t.y + t.size) - Math.abs(b.y - t.y + t.size))[0];
    if (!rule && /_{4,}/.test(t.str)) rule = { x: t.x, y: t.y, w: t.w };
    if (!rule) continue;
    const key = Math.round(rule.x) + ',' + Math.round(rule.y);
    if (seen.has(key)) continue;
    seen.add(key);
    const area = { x: rule.x - 10, y: rule.y - 90, w: rule.w + 20, h: 100 };
    if (found.some(b => b.x < area.x + area.w && b.x + b.w > area.x && b.y < area.y + area.h && b.y + b.h > area.y)) continue;
    empty.push({ x: rule.x, y: rule.y - 40, w: Math.max(rule.w, 80), h: 44, label: (t.line ?? t.str).slice(0, 60) });
  }
  return { found, empty };
}
// revisa una página: con el texto del PDF o del OCR
async function checkSignatures(p) {
  const s = 150 / 72, canvas = await renderFull({ ...p, anns: p.anns.filter(a => a.type === 'redact' || a.type === 'white') }, s);
  const words = [];
  for (const it of await textItems(p)) {
    if (it.sig) continue;
    if (it.words?.length) for (const w of it.words) words.push({ x: w.x, y: it.y, w: w.w, size: it.size, str: w.str, line: it.str, sure: (w.c ?? 100) >= 70 && /[\p{L}\d]{2,}/u.test(w.str) });
    else words.push({ x: it.x, y: it.y, w: it.w, size: it.size, str: it.str, sure: true });
  }
  const r = findSignatures(canvas, s, words);
  p.sigs = { rot: totalRot(p), view: p.view.join(), ...r };
  return r;
}
// recuadros en pantalla (no se guardan en el PDF)
function drawSigs(p, svg) {
  if (!p.sigs || p.sigs.rot !== totalRot(p) || p.sigs.view !== p.view.join()) return;
  for (const [list_, cls, text] of [[p.sigs.found, 'sig', 'Firma'], [p.sigs.empty, 'nosig', '¿Falta firma?']])
    for (const b of list_) {
      el('rect', { class: cls, x: b.x - 3, y: b.y - 3, width: b.w + 6, height: b.h + 6, rx: 4 }, svg);
      el('text', { class: cls, x: b.x - 2, y: b.y - 6, 'font-size': 9 }, svg).textContent = text;
    }
}
async function reviewSignatures() {
  if (!pages.length) return;
  const rows = [];
  let total = 0, missing = 0;
  try {
    for (const [n, p] of pages.entries()) {
      status(`Buscando firmas: página ${n + 1} de ${pages.length}…`);
      const r = await checkSignatures(p);
      total += r.found.length; missing += r.empty.length;
      if (r.found.length) rows.push(`<blockquote data-page="${n + 1}">Página ${n + 1}: ${r.found.length} firma(s)${r.found.some(b => b.blue) ? ' (tinta azul)' : ''}</blockquote>`);
      for (const e of r.empty) rows.push(`<blockquote data-page="${n + 1}" class="del">Página ${n + 1}: posible espacio sin firmar<br><small>${esc(e.label)}</small></blockquote>`);
    }
  } catch (e) { console.error(e); return alert('No se pudieron revisar las firmas: ' + e.message); }
  drawAll();
  status(`Firmas: ${total} encontrada(s)${missing ? `, ${missing} espacio(s) posiblemente sin firmar` : ''}.`);
  await dialog('Revisar firmas', `${rows.length ? `<div class="out cmp">${rows.join('')}</div>` : '<p>No encontré firmas a mano ni espacios para firmar.</p>'}
    <p style="color:var(--mut)">Se marcan en la página con un recuadro (no se guarda en el PDF). La detección es aproximada: revisa tú el documento. No comprueba si la firma es auténtica.</p>`,
    el_ => el_.querySelectorAll('[data-page]').forEach(q => q.onclick = () => { $('#dlg').close('cancel'); const p = pages[q.dataset.page - 1]; if (p) setCurrent(p.id, true); }));
}
