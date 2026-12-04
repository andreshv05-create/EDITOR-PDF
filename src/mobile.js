
/* ===================== diseño para teléfono ===================== */
const isMobile = !!window.Android || matchMedia('(max-width: 800px)').matches;
if (isMobile) {
  const body = document.body;
  body.classList.add('mobile');
  const ICONS = {
    back: 'M15 5l-7 7 7 7', undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 016 6', redo: 'M15 7l5 5-5 5M20 12H10a6 6 0 00-6 6',
    search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l4 4', share: 'M12 15V4M8 8l4-4 4 4M5 12v7h14v-7', save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
    edit: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', highlight: 'M9 15l-3-3 9-9 5 5-9 9zM6 12l-2 6 6-2M4 21h16', draw: 'M3 17c3-8 6-8 8-3s5 5 10-6',
    sign: 'M3 17c4-1 6-12 9-11s-3 11 0 11 3-4 5-4 1 3 4 2M3 21h18', pages: 'M8 3h11v14H8zM5 7v14h11', more: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z',
    open: 'M3 7h6l2 2h10v10H3z', join: 'M8 4v5a4 4 0 004 4 4 4 0 004-4V4M12 13v7M9 17l3 3 3-3', camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.500 3.500 0 100 7 3.500 3.500 0 000-7',
    text: 'M5 6V4h14v2M12 4v16M9 20h6', ocr: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M8 9h8M8 12h8M8 15h5', image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4',
    cover: 'M4 8h16v8H4z', lock: 'M6 11h12v9H6zM9 11V8a3 3 0 016 0v3', line: 'M5 19L19 5', arrow: 'M5 19L19 5M10 5h9v9', rect: 'M4 6h16v12H4z',
    form: 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h4', split: 'M12 3v18M8 8l-4 4 4 4M16 8l4 4-4 4', export: 'M12 4v11M8 11l4 4 4-4M5 20h14',
    scan: 'M6 3h12l-2 18H4zM9 8h6M8 12h6', number: 'M9 4L7 20M17 4l-2 16M4 9h16M3 15h16', water: 'M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  };
  const icon = n => `<svg class="ic" viewBox="0 0 24 24"><path d="${ICONS[n]}"/></svg>`;
  const click = id => () => $(id).click();
  const useTool = t => () => { setTool(t); status(TOOL_HELP[t] ?? ''); };
  const TOOL_NAMES = { edit: 'Editar texto', text: 'Agregar texto', highlight: 'Resaltar', pen: 'Lápiz', line: 'Línea', arrow: 'Flecha', rect: 'Rectángulo', white: 'Tapar', redact: 'Censurar', image: 'Colocar imagen' };
  const TOOL_HELP = { edit: 'Toca una línea de texto para cambiarla.', text: 'Toca donde quieras escribir.', highlight: 'Desliza sobre el texto.', redact: 'Dibuja sobre lo que quieras borrar de verdad.', white: 'Solo cubre; para datos privados usa Censurar.' };

  const button = (parent, ic, label, action, cls) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = icon(ic) + (label ? `<span>${label}</span>` : '');
    if (cls) b.id = cls;
    b.onclick = action;
    parent.appendChild(b);
    return b;
  };
  const closeSheet = () => body.classList.remove('sheet-open');
  const sheet = (title, items) => () => {
    const s = $('#mSheet');
    s.innerHTML = `<h4>${title}</h4>`;
    for (const [ic, label, action] of items) button(s, ic, label, () => { closeSheet(); action(); });
    body.classList.add('sheet-open');
  };
  $('#mShade').onclick = closeSheet;

  /* barra superior */
  const top = $('#mTop');
  button(top, 'back', '', () => leave(), 'mBack');
  top.appendChild(Object.assign(document.createElement('span'), { id: 'mTitle' }));
  button(top, 'undo', '', click('#bUndo'), 'mUndo');
  button(top, 'redo', '', click('#bRedo'), 'mRedo');
  button(top, 'search', '', () => { body.classList.toggle('searching'); if (body.classList.contains('searching')) $('#find').focus(); else { $('#find').value = ''; search(0); } }, 'mSearch');
  button(top, 'share', '', () => share(), 'mShare');
  button(top, 'save', '', click('#bSave'), 'mSave');
  $('#mFind').append($('#find'), $('#findCount'), $('#findPrev'), $('#findNext'));

  /* barra inferior */
  const bar = $('#mBottom');
  button(bar, 'edit', 'Editar', sheet('Editar', [['edit', 'Editar texto', useTool('edit')], ['text', 'Agregar texto', useTool('text')],
    ['ocr', 'Reconocer texto (OCR)', click('#bOcr')], ['image', 'Insertar imagen', click('#bImg')], ['cover', 'Tapar', useTool('white')], ['lock', 'Censurar', useTool('redact')]]), 'mEdit');
  button(bar, 'highlight', 'Resaltar', () => (tool === 'highlight' ? setTool('select') : useTool('highlight')()), 'mHigh');
  button(bar, 'draw', 'Dibujar', sheet('Dibujar', [['draw', 'Lápiz', useTool('pen')], ['line', 'Línea', useTool('line')], ['arrow', 'Flecha', useTool('arrow')], ['rect', 'Rectángulo', useTool('rect')]]), 'mDraw');
  button(bar, 'sign', 'Firmar', sheet('Rellenar y firmar', [['sign', 'Firmas y sellos', click('#bSign')], ['form', 'Llenar formulario', click('#bForm')], ['text', 'Escribir encima', useTool('text')]]), 'mFirm');
  button(bar, 'pages', 'Páginas', () => body.classList.toggle('side-open'), 'mPages');
  button(bar, 'more', 'Más', sheet('Más herramientas', [['join', 'Unir otro PDF o imagen', click('#bAdd')], ['lock', 'Comprimir o poner contraseña', click('#bSaveAs')],
    ['split', 'Dividir', click('#bSplit')], ['export', 'Exportar a imagen o texto', click('#bExport')], ['scan', 'Mejorar escaneo', click('#bScan')],
    ['number', 'Numerar páginas', click('#bNums')], ['water', 'Marca de agua', click('#bMark')]]), 'mMore');

  /* aviso de herramienta activa o de elemento seleccionado */
  const chip = $('#mChip');
  chip.innerHTML = `<b></b><input type="color" aria-label="Color"><span class="steps"><button type="button" data-s="-1">−</button><button type="button" data-s="1">+</button></span>
    <button type="button" id="mDel">${icon('trash')}</button><button type="button" id="mDone" class="primary">Listo</button>`;
  const color = chip.querySelector('input');
  color.oninput = () => { $('#oColor').value = color.value; };
  color.onchange = () => { $('#oColor').value = color.value; $('#oColor').dispatchEvent(new Event('change')); };
  chip.querySelectorAll('[data-s]').forEach(b => b.onclick = () => {
    const a = pages.flatMap(p => p.anns).find(a => a.id === sel);
    const isText = a ? a.type === 'text' : tool === 'text';
    const input = $(isText ? '#oSize' : '#oWidth');
    if (a) input.value = isText ? a.size : a.width ?? input.value;
    input.value = Math.max(isText ? 6 : 1, Math.round(+input.value) + +b.dataset.s * (isText ? 2 : 1));
    input.dispatchEvent(new Event('change'));
    status((isText ? 'Tamaño de letra: ' : 'Grosor: ') + input.value);
  });
  $('#mDel').onclick = () => deleteSel();
  $('#mDone').onclick = () => { pendingImage = null; sel = null; setTool('select'); drawAll(); };

  function sync() {
    const has = pages.length > 0;
    body.classList.toggle('has-doc', has);
    $('#mTitle').textContent = fileName;
    $('#mUndo').disabled = !undo.length; $('#mRedo').disabled = !redo.length;
    $('#mHigh').classList.toggle('on', tool === 'highlight');
    const a = sel === null ? null : pages.flatMap(p => p.anns).find(a => a.id === sel);
    const active = has && (tool !== 'select' || !!a);
    chip.classList.toggle('show', active);
    if (!active) return;
    chip.querySelector('b').textContent = a ? 'Seleccionado' : TOOL_NAMES[tool] ?? '';
    const colored = a ? 'color' in a && a.type !== 'highlight' : ['text', 'pen', 'line', 'arrow', 'rect'].includes(tool);
    color.hidden = !colored; chip.querySelector('.steps').hidden = !colored || a?.type === 'image';
    if (colored) color.value = a?.color ?? $('#oColor').value;
    $('#mDel').hidden = !a;
  }
  // Seleccionar y mover no cambia "undo" hasta soltar: se revisa también al levantar el dedo
  $('#pages').addEventListener('pointerup', () => queueMicrotask(sync));

  /* mensajes como aviso que se oculta solo */
  let timer;
  new MutationObserver(() => {
    const s = $('#status');
    s.classList.toggle('show', !!s.textContent.trim() && s.textContent !== 'Listo.');
    clearTimeout(timer);
    if (!/…|%/.test(s.textContent)) timer = setTimeout(() => s.classList.remove('show'), 3500);
  }).observe($('#status'), { childList: true, characterData: true, subtree: true });

  /* ---------- inicio y recientes ---------- */
  $('#mHome').innerHTML = `<header><h1>Editor PDF</h1><input type="search" id="mFilter" placeholder="Buscar en recientes"></header>
    <div id="mActions"></div><div id="mList"></div><button type="button" id="mFab">+ Abrir PDF</button>`;
  const actions = $('#mActions');
  button(actions, 'open', 'Abrir archivo', () => pick(true));
  button(actions, 'camera', 'Foto o imagen', () => $('#fImgOpen').click());
  button(actions, 'join', 'Unir varios', () => { status('Elige todos los archivos que quieras unir.'); pick(true); });
  $('#mFab').onclick = () => pick(true);
  const imagePicker = Object.assign(document.createElement('input'), { type: 'file', id: 'fImgOpen', accept: 'image/*', multiple: true, hidden: true });
  imagePicker.onchange = async () => { await openFiles(imagePicker.files, true); imagePicker.value = ''; };
  body.appendChild(imagePicker);

  // copias dentro de la app (no salen del teléfono)
  const MAX_FILES = 15, MAX_SIZE = 40 * 1048576;
  const database = new Promise((resolve, reject) => {
    const r = indexedDB.open('editorpdf', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('recent', { keyPath: 'name' });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  const run = async (mode, work) => {
    const db = await database;
    return new Promise((resolve, reject) => {
      const t = db.transaction('recent', mode), req = work(t.objectStore('recent'));
      t.oncomplete = () => resolve(req?.result);
      t.onerror = t.onabort = () => reject(t.error);
    });
  };
  const all = async () => (await run('readonly', s => s.getAll())).sort((a, b) => b.date - a.date);
  async function thumbnail() {
    try {
      const p = pages[0];
      return (await renderFull(p, 110 / viewport(p, 1).width)).toDataURL('image/jpeg', .7);
    } catch { return ''; }   // p. ej. PDF con contraseña
  }
  async function store(blob, name, thumb) {
    if (blob.size > MAX_SIZE) return;
    try {
      await run('readwrite', s => s.put({ name, size: blob.size, date: Date.now(), blob, thumb }));
      for (const old of (await all()).slice(MAX_FILES)) await run('readwrite', s => s.delete(old.name));
      await list();
    } catch (e) { console.warn('recientes', e); }
  }
  const isLocked = () => pages.some(p => p.src && sources.get(p.src)?.encrypted);
  window.onOpened = async file => store(file, file.name, isLocked() ? '' : await thumbnail());
  window.onSaved = async (bytes, name) => {
    // un PDF guardado con contraseña no deja miniatura
    const protectedPdf = new TextDecoder('latin1').decode(bytes.slice(-2048)).includes('/Encrypt');
    await store(new Blob([bytes], { type: 'application/pdf' }), name, protectedPdf ? '' : await thumbnail());
  };

  async function list() {
    let items = [];
    try { items = await all(); } catch (e) { console.warn('recientes', e); }
    const q = fold($('#mFilter').value.trim()), box = $('#mList');
    box.innerHTML = '<h2>Recientes</h2>';
    const shown = items.filter(i => fold(i.name).includes(q));
    if (!shown.length) box.insertAdjacentHTML('beforeend', `<p style="color:var(--mut);padding:0 8px">${q ? 'Sin coincidencias.' : 'Aquí aparecerán los documentos que abras.'}</p>`);
    for (const item of shown) {
      const row = document.createElement('div');
      row.className = 'doc';
      const when = new Date(item.date).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      row.innerHTML = `${item.thumb ? `<img alt="" src="${esc(item.thumb)}">` : '<span class="ph"></span>'}<div><b>${esc(item.name)}</b><small>${when} · ${sizeText(item.size)}</small></div>`;
      row.onclick = () => openFiles([new File([item.blob], item.name, { type: item.blob.type || 'application/pdf' })], true);
      button(row, 'trash', '', async e => {
        e.stopPropagation();
        if (!confirm(`¿Quitar "${item.name}" de recientes? El archivo original no se borra.`)) return;
        await run('readwrite', s => s.delete(item.name));
        list();
      });
      box.appendChild(row);
    }
  }
  $('#mFilter').oninput = list;

  /* ---------- salir, atrás y compartir ---------- */
  function closeDocument() {
    pages = []; undo = []; redo = []; dirty = false; sel = null; cur = null; pendingImage = null; found = []; foundQuery = '';
    for (const s of sources.values()) s.doc.loadingTask?.destroy();
    sources.clear(); images.clear();
    $('#find').value = ''; $('#findCount').textContent = '';
    body.classList.remove('searching', 'side-open', 'sheet-open');
    refresh(); setTool('select'); list();
  }
  function leave() {
    if (dirty && !confirm('Hay cambios sin guardar. ¿Salir de todos modos?')) return;
    closeDocument();
  }
  window.goBack = () => {
    if ($('#dlg').open) $('#dlg').close('cancel');
    else if (body.classList.contains('sheet-open')) closeSheet();
    else if (body.classList.contains('side-open')) body.classList.remove('side-open');
    else if (body.classList.contains('searching')) $('#mSearch').click();
    else if (tool !== 'select' || sel !== null) $('#mDone').click();
    else if (pages.length) leave();
    else return 'exit';
    return 'stay';
  };

  async function share() {
    try {
      const bytes = await buildPdf(pages), name = fileName + '.pdf';
      if (window.Android?.share) {
        Android.begin();
        for (let i = 0; i < bytes.length; i += 24576) Android.chunk(btoa(String.fromCharCode.apply(null, bytes.subarray(i, i + 24576))));
        Android.share(name);
      } else {
        const file = new File([bytes], name, { type: 'application/pdf' });
        if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
        else download(bytes, name);
      }
      status('Compartir listo.');
    } catch (e) { if (e.name !== 'AbortError') alert('No se pudo compartir: ' + e.message); }
  }

  window.onChange = sync;
  refresh();
  list();
}
window.Android?.ready();
