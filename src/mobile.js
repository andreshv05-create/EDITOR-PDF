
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
    scan: 'M6 3h12l-2 18H4zM9 8h6M8 12h6', star: 'M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2-5.600-3.100-5.600 3.100 1.300-6.200L3 9.500l6.300-.7z',
    gear: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', print: 'M7 8V3h10v5M5 8h14v9h-3M8 14h8v7H8zM8 17H5V8',
    note: 'M5 4h14v11l-5 5H5zM14 20v-5h5',
    speaker: 'M4 9h4l5-4v14l-5-4H4zM16 9c1.5 1.5 1.5 4.500 0 6M18.5 6.500c3 3 3 8 0 11',
    wand: 'M4 20L15 9M14 4v3M19 9h-3M18 4l-2 2M9 5h2M20 14v2', summary: 'M5 6h14M5 10h14M5 14h9M5 18h6', table: 'M4 5h16v14H4zM4 10h16M4 15h16M10 5v14',
    globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    crop: 'M7 3v14h14M3 7h14v14', qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h3v3h-3zM20 17v3h-3', unlock: 'M6 11h12v9H6zM9 11V8a3 3 0 016-1',
    card: 'M3 6h18v12H3zM6 10h5v5H6zM14 10h4M14 14h4', folder: 'M3 6h7l2 2h9v11H3z',
    date: 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4', check: 'M4 13l5 5L20 6', cross: 'M6 6l12 12M18 6L6 18', number: 'M9 4L7 20M17 4l-2 16M4 9h16M3 15h16', water: 'M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  };
  const icon = n => `<svg class="ic" viewBox="0 0 24 24"><path d="${ICONS[n]}"/></svg>`;
  const click = id => () => $(id).click();
  const useTool = t => () => { setTool(t); status(TOOL_HELP[t] ?? ''); };
  const TOOL_NAMES = { edit: 'Editar texto', text: 'Agregar texto', highlight: 'Resaltar', pen: 'Lápiz', line: 'Línea', arrow: 'Flecha', rect: 'Rectángulo', white: 'Tapar', redact: 'Censurar', image: 'Colocar imagen', quick: 'Toca donde va' };
  const QUICK_NAMES = { note: 'Toca donde va la nota', data: 'Toca donde va el dato' };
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
    for (const item of items) {
      if (typeof item === 'string') { s.appendChild(Object.assign(document.createElement('h5'), { textContent: item })); continue; }
      const [ic, label, action] = item;
      button(s, ic, label, () => { closeSheet(); action(); });
    }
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
    ['ocr', 'Reconocer texto (OCR)', click('#bOcr')], ['wand', 'Borrador mágico', () => magicEraser()], ['image', 'Insertar imagen', click('#bImg')], ['cover', 'Tapar', useTool('white')], ['lock', 'Censurar', useTool('redact')]]), 'mEdit');
  button(bar, 'draw', 'Marcar', sheet('Marcar', [['highlight', 'Resaltar', useTool('highlight')], ['note', 'Nota adhesiva', () => quick('note')], ['draw', 'Lápiz', useTool('pen')],
    ['line', 'Línea', useTool('line')], ['arrow', 'Flecha', useTool('arrow')], ['rect', 'Rectángulo', useTool('rect')]]), 'mMark');
  button(bar, 'sign', 'Firmar', sheet('Rellenar y firmar', [['sign', 'Firmas y sellos', click('#bSign')], ['date', 'Poner fecha', () => quick('date')], ['check', 'Marcar con ✓', () => quick('check')],
    ['cross', 'Marcar con ✗', () => quick('cross')], ['pages', 'Rúbrica en todas las páginas', () => rubric()], ['text', 'Poner iniciales', () => quick('initials')], ['card', 'Poner mis datos', () => myDataMenu()], ['form', 'Llenar formulario', click('#bForm')], ['check', 'Revisar firmas', () => reviewSignatures()], ['text', 'Escribir encima', useTool('text')]]), 'mFirm');
  button(bar, 'wand', 'Asistente', () => assistant(), 'mAssist');
  button(bar, 'pages', 'Páginas', () => body.classList.toggle('side-open'), 'mPages');
  button(bar, 'more', 'Más', () => moreMenu(), 'mMore');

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
    $('#mMark').classList.toggle('on', ['highlight', 'pen', 'line', 'arrow', 'rect'].includes(tool));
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
  $('#mHome').innerHTML = `<header><h1 id="mLogo"><span class="mark">PDF</span><span><b>Editor PDF</b><small>by Andres HV</small></span></h1><input type="search" id="mFilter" placeholder="Buscar en recientes"></header>
    <div id="mActions"></div><div id="mFolders"></div><div id="mList"></div><button type="button" id="mFab">+ Abrir PDF</button>`;
  const actions = $('#mActions');
  button(actions, 'open', 'Abrir archivo', () => pick(true));
  button(actions, 'camera', 'Escanear', () => scanner.start());
  button(actions, 'image', 'Fotos a PDF', () => $('#fImgOpen').click());
  button(actions, 'join', 'Unir varios', () => { status('Elige todos los archivos que quieras unir.'); pick(true); });
  button(actions, 'card', 'Credencial', () => scanner.card());
  button(actions, 'sign', 'Mi firma', () => signatureMenu());
  $('#mFab').onclick = () => pick(true);
  const imagePicker = Object.assign(document.createElement('input'), { type: 'file', id: 'fImgOpen', accept: 'image/*', multiple: true, hidden: true });
  imagePicker.onchange = async () => { await openFiles(imagePicker.files, true); imagePicker.value = ''; };
  body.appendChild(imagePicker);

  // copias dentro de la app (no salen del teléfono)
  const MAX_FILES = 15, MAX_SIZE = 40 * 1048576;
  const database = new Promise((resolve, reject) => {
    const r = indexedDB.open('editorpdf', 3);
    r.onupgradeneeded = () => {
      const names = r.result.objectStoreNames;
      if (!names.contains('recent')) r.result.createObjectStore('recent', { keyPath: 'name' });
      if (!names.contains('draft')) r.result.createObjectStore('draft');
      if (!names.contains('trash')) r.result.createObjectStore('trash', { keyPath: 'name' });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  const run = async (mode, work, table = 'recent') => {
    const db = await database;
    return new Promise((resolve, reject) => {
      const t = db.transaction(table, mode), req = work(t.objectStore(table));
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
  async function store(blob, name, thumb, inherited) {
    if (blob.size > MAX_SIZE) return;
    try {
      const before = await run('readonly', s => s.get(name));
      await run('readwrite', s => s.put({ name, size: blob.size, date: Date.now(), blob, thumb, fav: !!before?.fav, folder: before?.folder ?? inherited ?? null }));
      // favoritos y documentos en carpetas no cuentan para el límite ni se borran solos
      for (const old of (await all()).filter(i => !i.fav && !i.folder).slice(MAX_FILES)) await toTrash(old);
      await list();
    } catch (e) { console.warn('recientes', e); }
  }
  const isLocked = () => pages.some(p => p.src && sources.get(p.src)?.encrypted);
  window.onOpened = async file => {
    try { docFolder = (await run('readonly', s => s.get(file.name)))?.folder ?? null; } catch { docFolder = null; }
    await store(file, file.name, isLocked() ? '' : await thumbnail());
  };
  window.onSaved = async (bytes, name) => {
    draft.clear();
    // un PDF guardado con contraseña no deja miniatura
    const protectedPdf = new TextDecoder('latin1').decode(bytes.slice(-2048)).includes('/Encrypt');
    await store(new Blob([bytes], { type: 'application/pdf' }), name, protectedPdf ? '' : await thumbnail(), docFolder);
  };

  /* carpetas dentro de la app */
  let folder = null, docFolder = null;   // carpeta que se ve y carpeta del documento abierto
  const FOLDERS = 'editorpdf.carpetas';
  const folders = () => { try { return JSON.parse(localStorage.getItem(FOLDERS)) ?? []; } catch { return []; } };
  const saveFolders = names => { try { localStorage.setItem(FOLDERS, JSON.stringify(names)); } catch { alert('No se pudo guardar la carpeta.'); } };
  async function newFolder() {
    const name = (await askText('Nombre de la carpeta', '', 'text'))?.trim().slice(0, 30);
    if (name && !folders().includes(name)) saveFolders([...folders(), name]);
    return name || null;
  }
  // cambia o quita la carpeta de todos los documentos que la tengan
  async function relabel(from, to) {
    for (const item of await all()) if (item.folder === from) await run('readwrite', s => s.put({ ...item, folder: to }));
    if (docFolder === from) docFolder = to;
  }
  function chips(trashCount = 0) {
    const row = $('#mFolders');
    row.innerHTML = '';
    const chip = (label, action, on) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label, onclick: action, className: on ? 'on' : '' });
      row.appendChild(b);
    };
    chip('Todos', () => { folder = null; trashView = false; list(); }, !folder && !trashView);
    for (const name of folders()) chip(name, () => { folder = name; trashView = false; list(); }, folder === name && !trashView);
    chip('+ Carpeta', async () => { const name = await newFolder(); if (name) { folder = name; trashView = false; list(); } });
    if (trashCount || trashView) chip(`Papelera (${trashCount})`, () => { trashView = true; picking = null; list(); }, trashView);
    if (!folder || trashView) return;
    chip('Renombrar', async () => {
      const name = (await askText('Nuevo nombre de la carpeta', folder, 'text'))?.trim().slice(0, 30);
      if (!name || name === folder || folders().includes(name)) return;
      saveFolders(folders().map(f => (f === folder ? name : f)));
      await relabel(folder, name);
      folder = name; list();
    });
    chip('Quitar carpeta', async () => {
      if (!confirm(`¿Quitar la carpeta "${folder}"? Sus documentos no se borran de inmediato: vuelven a recientes.`)) return;
      saveFolders(folders().filter(f => f !== folder));
      await relabel(folder, null);
      folder = null; list();
    });
  }
  function move(item) {
    const put = async name => {
      await run('readwrite', s => s.put({ ...item, folder: name }));
      status(name ? `Movido a ${name}.` : 'Fuera de carpetas.');
      list();
    };
    const mark = name => ((item.folder ?? null) === name ? ' ✓' : '');
    sheet('Mover a carpeta', [...folders().map(name => ['folder', esc(name) + mark(name), () => put(name)]),
      ['folder', 'Sin carpeta' + mark(null), () => put(null)],
      ['join', 'Nueva carpeta…', async () => { const name = await newFolder(); if (name) put(name); }]])();
  }

  async function list() {
    let items = [], trashCount = 0;
    try { items = await all(); trashCount = (await trashItems()).length; } catch (e) { console.warn('recientes', e); }
    chips(trashCount);
    const q = fold($('#mFilter').value.trim()), box = $('#mList');
    if (trashView) { $('#mPick')?.remove(); $('#mFab').hidden = true; return showTrash(box); }
    box.innerHTML = `<h2>${folder ? esc(folder) : 'Recientes'}</h2>`;
    const shown = items.filter(i => (!folder || i.folder === folder) && fold(i.name).includes(q)).sort((a, b) => !!b.fav - !!a.fav);
    if (!shown.length) box.insertAdjacentHTML('beforeend', `<p style="color:var(--mut);padding:0 8px">${q ? 'Sin coincidencias.' : folder ? 'Carpeta vacía. Usa el botón de carpeta de un documento para moverlo aquí.' : 'Aquí aparecerán los documentos que abras.'}</p>`);
    for (const item of shown) {
      const row = document.createElement('div');
      row.className = 'doc';
      const when = new Date(item.date).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      row.innerHTML = `${item.thumb ? `<img alt="" src="${esc(item.thumb)}">` : '<span class="ph"></span>'}<div><b>${esc(item.name)}</b><small>${when} · ${sizeText(item.size)}${item.folder && !folder ? ' · ' + esc(item.folder) : ''}</small></div>`;
      row.onclick = () => openFiles([asFile(item)], true);
      if (picking) {
        const n = picking.indexOf(item.name);
        row.classList.toggle('picked', n >= 0);
        row.insertAdjacentHTML('beforeend', `<i>${n >= 0 ? n + 1 : ''}</i>`);
        row.onclick = () => { n >= 0 ? picking.splice(n, 1) : picking.push(item.name); list(); };
        box.appendChild(row);
        continue;
      }
      const star = button(row, 'star', '', async e => {
        e.stopPropagation();
        await run('readwrite', s => s.put({ ...item, fav: !item.fav }));
        list();
      });
      star.classList.add('star');
      if (item.fav) star.classList.add('fav');
      button(row, 'folder', '', e => { e.stopPropagation(); move(item); }).classList.add('move');
      button(row, 'trash', '', async e => {
        e.stopPropagation();
        await toTrash(item);
        status(`"${item.name}" se movió a la papelera (30 días).`);
        list();
      });
      box.appendChild(row);
    }
    pickBar(items);
  }
  $('#mFilter').oninput = list;

  /* ---------- salir, atrás y compartir ---------- */
  function closeDocument() {
    docFolder = null;
    pages = []; undo = []; redo = []; dirty = false; sel = null; cur = null; pendingImage = null; found = []; foundQuery = '';
    for (const s of sources.values()) s.doc.loadingTask?.destroy();
    sources.clear(); images.clear();
    $('#find').value = ''; $('#findCount').textContent = '';
    body.classList.remove('searching', 'side-open', 'sheet-open');
    refresh(); setTool('select'); list();
  }
  function leave() {
    if (dirty && !confirm('Hay cambios sin guardar. ¿Salir y descartarlos?')) return;
    draft.clear();
    closeDocument();
  }
  window.goBack = () => {
    if (scanner.open()) scanner.back();
    else if ($('#mScan')) $('#mScan').remove();
    else if ($('#mSet') && !$('#dlg').open && !body.classList.contains('sheet-open')) $('#mSet').remove();
    else if ($('#dlg').open) $('#dlg').close('cancel');
    else if (body.classList.contains('sheet-open')) closeSheet();
    else if (reading) stopReading();
    else if (body.classList.contains('side-open')) body.classList.remove('side-open');
    else if (body.classList.contains('searching')) $('#mSearch').click();
    else if (tool !== 'select' || sel !== null) $('#mDone').click();
    else if (pages.length) leave();
    else if (trashView) { trashView = false; list(); }
    else if (picking) { picking = null; list(); }
    else return 'exit';
    return 'stay';
  };

  async function share() {
    try {
      status('Preparando…');
      const bytes = await lighter(await buildPdf(pages)), name = fileName + '.pdf';
      if (!bytes) return status('Cancelado.');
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

  /* ---------- nombre, página actual e impresión ---------- */
  async function rename() {
    const name = await askText('Nombre del documento', fileName, 'text');
    if (!name?.trim()) return;
    fileName = name.trim().replace(/[\\/:*?"<>|]/g, '_').replace(/\.pdf$/i, '');
    sync(); draft.later(true);
  }
  $('#mTitle').onclick = rename;

  const pill = Object.assign(document.createElement('button'), { type: 'button', id: 'mPage' });
  $('#main').appendChild(pill);
  function counter() { const i = pages.findIndex(p => p.id === cur); pill.textContent = i < 0 ? '' : `${i + 1} / ${pages.length}`; }
  $('#view').addEventListener('scroll', () => requestAnimationFrame(counter));
  $('#thumbs').addEventListener('click', () => setTimeout(counter));
  pill.onclick = async () => {
    const n = parseInt(await askText(`Ir a la página (1 a ${pages.length})`, '', 'number'), 10);
    if (n >= 1 && n <= pages.length) { setCurrent(pages[n - 1].id, true); counter(); }
  };

  // entrega un PDF a la app por partes
  const send = bytes => {
    Android.begin();
    for (let i = 0; i < bytes.length; i += 24576) Android.chunk(btoa(String.fromCharCode.apply(null, bytes.subarray(i, i + 24576))));
  };
  async function printDocument() {
    try {
      status('Preparando impresión…');
      const bytes = await buildPdf(pages);
      if (window.Android?.print) { send(bytes); Android.print(fileName); }
      else window.open(URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })));
      status('Elige la impresora.');
    } catch (e) { alert('No se pudo imprimir: ' + e.message); }
  }

  /* ---------- relleno rápido ---------- */
  let quickKind = null, initials = '', quickText = '';
  async function quick(kind, text = '') {
    quickText = text;
    if (kind === 'initials') {
      let saved = '';
      try { saved = localStorage.getItem('editorpdf.iniciales') ?? ''; } catch {}
      const value = await askText('Tus iniciales', saved, 'text');
      if (!value?.trim()) return;
      initials = value.trim();
      try { localStorage.setItem('editorpdf.iniciales', initials); } catch {}
    }
    quickKind = kind;
    setTool('quick');
    if (QUICK_NAMES[kind]) $('#mChip b').textContent = QUICK_NAMES[kind];
    status(kind === 'note' ? 'Toca donde quieras pegar la nota.' : 'Toca cada lugar donde quieras ponerlo y luego pulsa Listo.');
  }
  window.quickPlace = (p, vp, x, y) => {
    if (tool !== 'quick') return false;
    if (quickKind === 'note') { placeNote(p, vp, x, y); return true; }
    commit();
    const base = { m: inverse(vp.transform), color: '#10245c' }, k = 7;
    const stroke = pts => p.anns.push({ id: nid(), type: 'pen', width: 2.2, pts, ...base });
    if (quickKind === 'check') stroke([[x - k, y], [x - k * .3, y + k * .7], [x + k, y - k * .8]]);
    else if (quickKind === 'cross') { stroke([[x - k, y - k], [x + k, y + k]]); stroke([[x + k, y - k], [x - k, y + k]]); }
    else {
      const text = quickKind === 'date' ? new Date().toLocaleDateString('es-MX') : quickKind === 'data' ? quickText : initials;
      const plain = quickKind !== 'initials';
      p.anns.push({ id: nid(), type: 'text', text, size: quickKind === 'data' ? 11 : 12, x, y: y - 8, font: plain ? 'helv' : 'times', italic: !plain, ...base });
    }
    drawAll(); sync(); draft.later();
    $('#bUndo').disabled = false;
    return true;
  };

  /* ---------- borrador automático ---------- */
  const draft = (() => {
    let timer, last = '', offered = false, writing = Promise.resolve();
    const write = () => {
      clearTimeout(timer);
      if (!dirty || !pages.length) return writing;
      const state = snap(), key = state + fileName;
      if (key === last) return writing;
      last = key;
      const used = new Set(pages.map(p => p.src).filter(Boolean));
      const pictures = new Set(pages.flatMap(p => p.anns.map(a => a.img)).filter(Boolean));
      const data = { fileName, docFolder, state, date: Date.now(), uid,
        sources: [...used].map(id => [id, { bytes: sources.get(id).bytes, name: sources.get(id).name, censored: sources.get(id).censored }]),
        images: [...pictures].map(id => [id, images.get(id)]) };
      return (writing = run('readwrite', s => s.put(data, 'actual'), 'draft').catch(e => { last = ''; console.warn('borrador', e); }));
    };
    const clear = () => {
      clearTimeout(timer); last = '';
      $('#mDraft')?.remove(); offered = false;
      run('readwrite', s => s.delete('actual'), 'draft').catch(console.warn);
    };
    async function restore(data) {
      try {
        uid = Math.max(uid, data.uid) + 1;
        const ids = new Map();
        sources.clear(); images.clear();
        for (const [old, s] of data.sources) { const id = await loadSource(s.bytes, s.name); sources.get(id).censored = s.censored; ids.set(old, id); }
        for (const [id, im] of data.images) images.set(id, im);
        pages = JSON.parse(data.state);
        pages.forEach(p => { if (p.src) p.src = ids.get(p.src); });
        undo = []; redo = []; dirty = true; sel = null; cur = pages[0]?.id ?? null; fileName = data.fileName; docFolder = data.docFolder ?? null; last = '';
        $('#mDraft')?.remove(); offered = false;
        fit(false); refresh(); setTool('select');
        status('Borrador recuperado. Recuerda guardarlo.');
      } catch (e) { console.error(e); alert('No se pudo recuperar el borrador: ' + e.message); }
    }
    async function offer() {
      let data = null;
      try { data = await run('readonly', s => s.get('actual'), 'draft'); } catch (e) { console.warn(e); }
      if (!data || pages.length || $('#mDraft')) return;
      offered = true;
      const card = document.createElement('div');
      card.id = 'mDraft';
      card.innerHTML = `<span>Sin guardar: <b>${esc(data.fileName)}</b></span>`;
      button(card, 'edit', '', () => restore(data), 'mRestore');
      button(card, 'trash', '', () => { if (confirm('¿Descartar el borrador?')) clear(); }, 'mDiscard');
      $('#mActions').before(card);
    }
    const later = now => { clearTimeout(timer); timer = setTimeout(write, now === true ? 0 : 1200); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) write(); });
    $('#pages').addEventListener('pointerup', () => later());
    return { later, clear, offer, write };
  })();

  /* ---------- escáner: hojas, credencial y firma ---------- */
  const CARD = [242.65, 153];   // 85.6 × 54 mm en puntos
  const FILTERS = { color: 'Color', gris: 'Gris', bn: 'B y N', original: 'Original' };
  const scanner = (() => {
    let screen = null, shots = [], mode = 'pages', append = false, source = null, corners = null, pending = null, fromGallery = false;
    const input = (id, camera) => {
      const i = Object.assign(document.createElement('input'), { type: 'file', id, accept: 'image/*', hidden: true });
      if (camera) i.setAttribute('capture', 'environment');
      i.onchange = async () => {
        try { if (i.files[0]) await load(i.files[0]); } catch (e) { alert('No se pudo leer la foto: ' + e.message); }
        i.value = '';
      };
      document.body.appendChild(i);
      return i;
    };
    const picker = input('fScan', true), gallery = input('fGallery', false);
    const take = () => (fromGallery ? gallery.click() : window.Android?.capture ? Android.capture() : picker.click());
    window.captured = async ok => {
      if (!ok) return status('No se tomó la foto.');
      try { await load(await (await fetch('/capture', { cache: 'no-store' })).blob()); }
      catch (e) { alert('No se pudo leer la foto: ' + e.message); }
    };
    const close = () => { screen?.remove(); screen = null; shots = []; source = pending = null; };
    function back() {
      const n = shots.length + (pending && mode !== 'sign' ? 1 : 0);
      if (n && !confirm(`¿Salir y descartar ${n} foto(s) sin terminar?`)) return;
      close();
    }
    async function load(blob) {
      const url = URL.createObjectURL(blob), im = new Image();
      await new Promise((res, rej) => { im.onload = res; im.onerror = () => rej(new Error('imagen no válida')); im.src = url; });
      const k = Math.min(1, 2200 / Math.max(im.width, im.height));
      source = Object.assign(document.createElement('canvas'), { width: Math.round(im.width * k), height: Math.round(im.height * k) });
      source.getContext('2d').drawImage(im, 0, 0, source.width, source.height);
      URL.revokeObjectURL(url);
      pending = null;
      const W = source.width, H = source.height;
      corners = mode === 'sign' ? [[W * .08, H * .3], [W * .92, H * .3], [W * .92, H * .7], [W * .08, H * .7]] : findCorners(source);
      adjust();
    }
    function frame(html, buttons) {
      screen?.remove();
      screen = Object.assign(document.createElement('div'), { id: 'mScan' });
      screen.innerHTML = html + '<div id="mScanBar"></div>';
      document.body.appendChild(screen);
      for (const [label, action, primary, id] of buttons) {
        const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label, onclick: action, id: id ?? '' });
        if (primary) b.className = 'primary';
        screen.querySelector('#mScanBar').appendChild(b);
      }
    }
    const side = () => (mode === 'card' ? (shots.length ? 'Reverso. ' : 'Frente. ') : '');
    function adjust() {
      const help = mode === 'sign' ? 'Encierra solo tu firma con los cuatro puntos.' : side() + `Arrastra los puntos hasta las esquinas de la ${mode === 'card' ? 'credencial' : 'hoja'}.`;
      frame(`<p>${help}</p><div id="mScanArea"><div id="mScanBox"></div></div>`, [
        ['Repetir', take], ['Toda la foto', () => { corners = [[0, 0], [source.width, 0], [source.width, source.height], [0, source.height]]; draw(); }],
        ['Cancelar', back], ['Usar esta', accept, true, 'mScanOk']]);
      const box = screen.querySelector('#mScanBox'), area = screen.querySelector('#mScanArea');
      const view = document.createElement('canvas');
      const k = Math.min((area.clientWidth - 36) / source.width, (area.clientHeight - 36) / source.height);
      view.width = Math.round(source.width * k); view.height = Math.round(source.height * k);
      view.getContext('2d').drawImage(source, 0, 0, view.width, view.height);
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', `0 0 ${source.width} ${source.height}`);
      box.append(view, svg);
      let held = -1;
      const at = e => { const r = svg.getBoundingClientRect(); return [
        Math.max(0, Math.min(source.width, (e.clientX - r.left) * source.width / r.width)),
        Math.max(0, Math.min(source.height, (e.clientY - r.top) * source.height / r.height))]; };
      box.onpointerdown = e => {
        const [x, y] = at(e);
        held = corners.map((c, i) => [Math.hypot(c[0] - x, c[1] - y), i]).sort((a, b) => a[0] - b[0])[0][1];
        box.setPointerCapture(e.pointerId);
      };
      box.onpointermove = e => { if (held >= 0) { corners[held] = at(e); draw(); } };
      box.onpointerup = box.onpointercancel = () => held = -1;
      draw.radius = 13 / k;
      draw();
    }
    function draw() {
      const svg = screen.querySelector('svg');
      svg.innerHTML = '';
      el('polygon', { points: corners.map(c => c.join(',')).join(' '), fill: '#4f8cff33', stroke: '#4f8cff', 'stroke-width': draw.radius / 5 }, svg);
      for (const [x, y] of corners) el('circle', { cx: x, cy: y, r: draw.radius, fill: '#fff', stroke: '#4f8cff', 'stroke-width': draw.radius / 4 }, svg);
    }
    function accept() {
      let flat = warp(source, corners);
      if (mode === 'sign') { pending = { flat, level: 20 }; return reviewSignature(); }
      if (mode === 'card' && flat.height > flat.width) flat = turn(flat);   // la credencial va acostada
      let filter = 'color';
      try { filter = localStorage.getItem('editorpdf.filtro') ?? 'color'; } catch {}
      pending = { flat, filter: mode === 'card' ? 'original' : filter };
      review();
    }
    // vista de la foto ya recortada: filtro y giro antes de usarla
    function review() {
      const shown = applyFilter(pending.flat, pending.filter);
      pending.result = { url: shown.toDataURL('image/jpeg', .88), w: shown.width, h: shown.height };
      const more = mode === 'card'
        ? (shots.length ? [['Terminar', () => { keep(); finish(); }, true, 'mScanEnd']]
          : [['Solo frente', () => { keep(); finish(); }, false, 'mScanOne'], ['Tomar reverso', () => { keep(); take(); }, true, 'mScanNext']])
        : [['Otra página', () => { keep(); take(); }, false, 'mScanNext'], ['Terminar', () => { keep(); finish(); }, true, 'mScanEnd']];
      frame(`<p>${side()}Página ${shots.length + 1}</p><div id="mScanArea"><img alt="" id="mShot" src="${pending.result.url}"></div><div id="mFilters"></div>`,
        [['Quitar y repetir', () => { pending = null; take(); }], ['Girar', () => { pending.flat = turn(pending.flat); review(); }, false, 'mTurn'], ...more]);
      for (const [key, label] of Object.entries(FILTERS)) {
        const b = Object.assign(document.createElement('button'), { type: 'button', textContent: label, className: key === pending.filter ? 'on' : '' });
        b.dataset.f = key;
        b.onclick = () => {
          pending.filter = key;
          if (mode === 'pages') try { localStorage.setItem('editorpdf.filtro', key); } catch {}
          review();
        };
        screen.querySelector('#mFilters').appendChild(b);
      }
    }
    function keep() { shots.push(pending.result); pending = null; }
    function reviewSignature() {
      const ink = cutInk(pending.flat, pending.level);
      pending.result = ink;
      const again = delta => () => { pending.level = Math.max(4, Math.min(80, pending.level + delta)); reviewSignature(); };
      frame(`<p>${ink ? 'Así quedará tu firma.' : 'No se ve tinta. Prueba con "Más tinta" o repite la foto.'}</p><div id="mScanArea">${ink ? `<img alt="" id="mShot" class="paper" src="${ink.url}">` : ''}</div>`,
        [['Repetir', take], ['Menos tinta', again(8)], ['Más tinta', again(-8)], ['Cancelar', back], ...(ink ? [['Guardar firma', saveSignature, true, 'mSignOk']] : [])]);
    }
    async function saveSignature() {
      const { url } = pending.result;
      close();
      if (!storeStamps([...loadStamps(), { url, w: 180 }])) return;
      if (pages.length) await placeImage(await dataFile(url), 180);
      else status('Firma guardada. Úsala desde Firmar → Firmas y sellos.');
    }
    function addShot(page, shot, x, y, w, h) {
      const id = 'i' + nid();
      images.set(id, shot);
      page.anns.push({ id: nid(), type: 'image', m: [1, 0, 0, -1, 0, page.view[3]], img: id, x, y, w, h });
    }
    function finish() {
      const card = mode === 'card';
      let added;
      if (card && shots.length) {
        // frente y reverso en una hoja carta, a tamaño real
        const page = blankPage(612, 792);
        shots.forEach((shot, i) => addShot(page, shot, (612 - CARD[0]) / 2, 150 + i * (CARD[1] + 36), ...CARD));
        added = [page];
      } else added = shots.map(shot => {
        const height = Math.round(612 * shot.h / shot.w), page = blankPage(612, height);
        addShot(page, shot, 0, 0, 612, height);
        return page;
      });
      const joining = append && pages.length > 0;
      close();
      if (!added.length) return;
      if (joining) commit();
      else {
        undo = []; redo = []; sources.clear(); pages = []; dirty = true; docFolder = null;
        fileName = (card ? 'Credencial ' : 'Escaneo ') + new Date().toLocaleDateString('es-MX').replace(/\//g, '-');
      }
      pages.push(...added);
      cur = added[0].id; sel = null;
      fit(false); refresh(); setTool('select'); draft.later(true);
      status(card ? 'Listo. Para que salga a tamaño real, imprime al 100 %, sin "ajustar a la página".' : 'Listo. Usa Editar → Reconocer texto si quieres buscar o corregir.');
    }
    function begin(kind, join, library) {
      if (kind !== 'sign' && !join && dirty && !confirm('Hay cambios sin guardar. ¿Descartarlos?')) return;
      mode = kind; append = join; fromGallery = library; shots = []; pending = null; take();
    }
    return {
      start: (join = false) => begin('pages', join, false),
      card: () => begin('card', false, false),
      signature: library => begin('sign', false, library),
      open: () => !!screen,
      back,
    };
  })();
  const signatureMenu = () => sheet('Firma desde una foto (en papel blanco)', [['camera', 'Tomar foto', () => scanner.signature(false)], ['image', 'Elegir imagen', () => scanner.signature(true)]])();
  window.signaturePhoto = signatureMenu;

  const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  function turn(src) {
    const c = canvasOf(src.height, src.width), x = c.getContext('2d');
    x.translate(c.width, 0); x.rotate(Math.PI / 2); x.drawImage(src, 0, 0);
    return c;
  }
  // brillo de cada punto y promedio de su vecindad (aguanta sombras)
  function localLight(data, w, h) {
    const light = new Float32Array(w * h), sum = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) for (let x = 0, row = 0; x < w; x++) {
      const i = y * w + x;
      light[i] = data[i * 4] * .3 + data[i * 4 + 1] * .59 + data[i * 4 + 2] * .11;
      row += light[i];
      sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row;
    }
    const r = Math.max(8, Math.round(Math.max(w, h) / 32));
    const around = (x, y) => {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1), y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
      return (sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
    };
    return { light, around };
  }
  function applyFilter(src, name) {
    if (name === 'color') return enhance(src, false, true, false).canvas;
    if (name === 'gris') return enhance(src, false, true, true).canvas;
    if (name !== 'bn') return src;
    const w = src.width, h = src.height, c = canvasOf(w, h), x = c.getContext('2d');
    const img = src.getContext('2d').getImageData(0, 0, w, h), d = img.data, { light, around } = localLight(d, w, h);
    for (let y = 0; y < h; y++) for (let px = 0; px < w; px++) {
      const i = y * w + px;
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = light[i] < around(px, y) * .87 || light[i] < 60 ? 0 : 255;
    }
    x.putImageData(img, 0, 0);
    return c;
  }
  // deja solo la tinta (fondo transparente) y recorta lo que sobra
  function cutInk(src, level) {
    const k = Math.min(1, 900 / src.width), w = Math.max(1, Math.round(src.width * k)), h = Math.max(1, Math.round(src.height * k));
    const c = canvasOf(w, h), x = c.getContext('2d');
    x.drawImage(src, 0, 0, w, h);
    const img = x.getImageData(0, 0, w, h), d = img.data, { light, around } = localLight(d, w, h);
    let left = w, top = h, right = -1, bottom = -1;
    for (let y = 0; y < h; y++) for (let px = 0; px < w; px++) {
      const i = y * w + px, alpha = Math.max(0, Math.min(1, (around(px, y) - light[i] - level) / 25));
      d[i * 4 + 3] = Math.round(alpha * 255);
      for (let n = 0; n < 3; n++) d[i * 4 + n] *= .75;
      if (alpha > .5) { left = Math.min(left, px); right = Math.max(right, px); top = Math.min(top, y); bottom = Math.max(bottom, y); }
    }
    if (right - left < 8 || bottom - top < 4) return null;
    x.putImageData(img, 0, 0);
    left = Math.max(0, left - 6); top = Math.max(0, top - 6); right = Math.min(w - 1, right + 6); bottom = Math.min(h - 1, bottom + 6);
    const out = canvasOf(right - left + 1, bottom - top + 1);
    out.getContext('2d').drawImage(c, left, top, out.width, out.height, 0, 0, out.width, out.height);
    return { url: out.toDataURL('image/png'), w: out.width, h: out.height };
  }

  // esquinas de la hoja: la zona clara más grande de la foto
  function findCorners(canvas) {
    const k = 320 / Math.max(canvas.width, canvas.height), w = Math.max(1, Math.round(canvas.width * k)), h = Math.max(1, Math.round(canvas.height * k));
    const small = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = small.getContext('2d');
    x.filter = 'blur(1px)';
    x.drawImage(canvas, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, light = new Uint8Array(w * h), histogram = new Array(256).fill(0);
    for (let i = 0; i < w * h; i++) { light[i] = (d[i * 4] * 3 + d[i * 4 + 1] * 6 + d[i * 4 + 2]) / 10; histogram[light[i]]++; }
    // umbral de Otsu
    let total = 0; for (let v = 0; v < 256; v++) total += v * histogram[v];
    let count = 0, sum = 0, best = 0, cut = 127;
    for (let v = 0; v < 256; v++) {
      count += histogram[v]; sum += v * histogram[v];
      if (!count || count === w * h) continue;
      const score = count * (w * h - count) * (sum / count - (total - sum) / (w * h - count)) ** 2;
      if (score > best) { best = score; cut = v; }
    }
    const seen = new Uint8Array(w * h);
    let biggest = [];
    for (let start = 0; start < w * h; start++) {
      if (seen[start] || light[start] <= cut) continue;
      const area = [start]; seen[start] = 1;
      for (let n = 0; n < area.length; n++) {
        const i = area[n];
        for (const j of [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w])
          if (j >= 0 && j < w * h && !seen[j] && light[j] > cut) { seen[j] = 1; area.push(j); }
      }
      if (area.length > biggest.length) biggest = area;
    }
    const W = canvas.width, H = canvas.height, whole = [[0, 0], [W, 0], [W, H], [0, H]];
    if (biggest.length < w * h * .15) return whole;
    const pick = score => { let top = -Infinity, found; for (const i of biggest) { const px = i % w, py = (i / w) | 0, s = score(px, py); if (s > top) { top = s; found = [Math.min(W, (px + .5) / k), Math.min(H, (py + .5) / k)]; } } return found; };
    return [pick((a, b) => -a - b), pick((a, b) => a - b), pick((a, b) => a + b), pick((a, b) => b - a)];
  }
  // corrige la perspectiva: lleva el cuadrilátero a un rectángulo
  function warp(canvas, q) {
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    let w = Math.max(dist(q[0], q[1]), dist(q[3], q[2])), h = Math.max(dist(q[0], q[3]), dist(q[1], q[2]));
    const k = Math.min(1, 1900 / Math.max(w, h));
    w = Math.max(50, Math.round(w * k)); h = Math.max(50, Math.round(h * k));
    const [p0, p1, p2, p3] = q;
    const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], dx3 = p0[0] - p1[0] + p2[0] - p3[0];
    const dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], dy3 = p0[1] - p1[1] + p2[1] - p3[1];
    const den = dx1 * dy2 - dx2 * dy1 || 1;
    const g = (dx3 * dy2 - dx2 * dy3) / den, r = (dx1 * dy3 - dx3 * dy1) / den;
    const a = p1[0] - p0[0] + g * p1[0], b = p3[0] - p0[0] + r * p3[0], c = p0[0];
    const d = p1[1] - p0[1] + g * p1[1], e = p3[1] - p0[1] + r * p3[1], f = p0[1];
    const W = canvas.width, H = canvas.height, from = canvas.getContext('2d').getImageData(0, 0, W, H).data;
    const out = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = out.getContext('2d'), img = x.createImageData(w, h), to = img.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const u = (i + .5) / w, v = (j + .5) / h, z = g * u + r * v + 1;
      const sx = Math.max(0, Math.min(W - 1.001, (a * u + b * v + c) / z - .5)), sy = Math.max(0, Math.min(H - 1.001, (d * u + e * v + f) / z - .5));
      const ix = sx | 0, iy = sy | 0, fx = sx - ix, fy = sy - iy, n = (iy * W + ix) * 4, o = (j * w + i) * 4;
      for (let ch = 0; ch < 3; ch++) to[o + ch] = (from[n + ch] * (1 - fx) + from[n + 4 + ch] * fx) * (1 - fy) + (from[n + W * 4 + ch] * (1 - fx) + from[n + W * 4 + 4 + ch] * fx) * fy;
      to[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return out;
  }
  window.scanTools = { findCorners, warp };

  /* ---------- ajustes: tema y bloqueo ---------- */
  const header = $('#mHome header');
  const head = Object.assign(document.createElement('div'), { id: 'mHead' });
  head.appendChild(header.querySelector('h1'));
  header.prepend(head);
  const dark = matchMedia('(prefers-color-scheme: dark)');
  let theme = 'dark';
  try { theme = localStorage.getItem('editorpdf.tema') ?? 'dark'; } catch {}
  function applyTheme() {
    const isLight = theme === 'light' || (theme === 'auto' && !dark.matches);
    body.classList.toggle('light', isLight);
    window.Android?.theme?.(isLight);
  }
  const chooseTheme = value => () => { theme = value; try { localStorage.setItem('editorpdf.tema', value); } catch {} applyTheme(); };
  dark.addEventListener('change', applyTheme);
  button(head, 'gear', '', () => openSettings(), 'mSettings');
  window.lockChanged = on => { status(on ? 'Bloqueo activado.' : 'Bloqueo desactivado.'); if ($('#mSet')) openSettings(); };
  applyTheme();

  /* ---------- seleccionar varios ---------- */
  let picking = null;   // nombres elegidos, en orden
  const asFile = item => new File([item.blob], item.name, { type: item.blob.type || 'application/pdf' });
  function pickBar(items) {
    const title = $('#mList h2');
    if (title && items.length) title.appendChild(Object.assign(document.createElement('button'), {
      type: 'button', id: 'mSelect', textContent: picking ? 'Cancelar' : 'Seleccionar',
      onclick: () => { picking = picking ? null : []; list(); } }));
    $('#mPick')?.remove();
    $('#mFab').hidden = !!picking;
    if (!picking) return;
    const chosen = () => picking.map(n => items.find(i => i.name === n)).filter(Boolean);
    const bar = Object.assign(document.createElement('div'), { id: 'mPick' });
    const need = (min, work) => async () => {
      const list_ = chosen();
      if (list_.length < min) return status(`Elige al menos ${min} documento(s).`);
      try { await work(list_); } catch (e) { console.error(e); alert('No se pudo: ' + e.message); }
    };
    const done = () => { picking = null; list(); };
    button(bar, 'join', 'Unir', need(2, async docs => {
      picking = null;
      await openFiles(docs.map(asFile), true);
      if (!pages.length) return list();
      fileName = 'Documentos unidos'; dirty = true; sync(); draft.later(true); list();
    }), 'mJoin');
    button(bar, 'share', 'Compartir', need(1, async docs => { await shareMany(docs.map(asFile)); done(); }), 'mShareMany');
    button(bar, 'folder', 'Carpeta', need(1, async docs => {
      const put = async name => {
        for (const d of docs) await run('readwrite', s => s.put({ ...d, folder: name }));
        status(name ? `${docs.length} movido(s) a ${name}.` : 'Fuera de carpetas.'); done();
      };
      sheet('Mover a carpeta', [...folders().map(name => ['folder', esc(name), () => put(name)]), ['folder', 'Sin carpeta', () => put(null)],
        ['join', 'Nueva carpeta…', async () => { const name = await newFolder(); if (name) put(name); }]])();
    }), 'mMoveMany');
    button(bar, 'trash', 'Quitar', need(1, async docs => {
      for (const d of docs) await toTrash(d);
      status(`${docs.length} documento(s) en la papelera (30 días).`);
      done();
    }), 'mDropMany');
    $('#mHome').appendChild(bar);
  }
  async function shareMany(files) {
    if (window.Android?.shareAdd) {
      for (const f of files) { status('Preparando ' + f.name + '…'); send(new Uint8Array(await f.arrayBuffer())); Android.shareAdd(f.name); }
      Android.shareAll();
    } else if (navigator.canShare?.({ files })) await navigator.share({ files });
    else for (const f of files) download(new Uint8Array(await f.arrayBuffer()), f.name);
  }

  /* ---------- respaldo: documentos de la app, carpetas, firmas y ajustes ---------- */
  const MAGIC = 'EPDFBK1', text8 = new TextEncoder(), from8 = new TextDecoder();
  const setting = key => { try { return localStorage.getItem(key); } catch { return null; } };
  async function backupKey(password, salt) {
    const base = await crypto.subtle.importKey('raw', text8.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 310000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function backup() {
    const b = await dialog('Respaldar', `<p>Se guardan los documentos que ves en la app, tus carpetas, firmas y ajustes.</p>
      <p><label>Contraseña (recomendada) <input type="password" id="bk1" autocomplete="new-password"></label></p>
      <p><label>Repetir <input type="password" id="bk2" autocomplete="new-password"></label></p>
      <p style="color:var(--mut)">Sin contraseña, quien tenga el archivo puede ver tus documentos y firmas. Si la olvidas no se puede recuperar.</p>`);
    if (!b) return;
    const password = b.querySelector('#bk1').value;
    if (password !== b.querySelector('#bk2').value) return alert('Las contraseñas no coinciden. No se hizo el respaldo.');
    try {
      status('Preparando respaldo…');
      const items = await all();
      const head = text8.encode(JSON.stringify({
        folders: folders(), stamps: loadStamps(), initials: setting('editorpdf.iniciales'), theme: setting('editorpdf.tema'), myData: myData(),
        items: items.map(({ blob, ...i }) => ({ ...i, type: blob.type, length: blob.size })),
      }));
      const size = new Uint8Array(new Uint32Array([head.length]).buffer);
      let data = new Uint8Array(await new Blob([size, head, ...items.map(i => i.blob)]).arrayBuffer());
      let parts = [text8.encode(MAGIC + 'P'), data];
      if (password) {
        const salt = random(16), iv = random(12);
        data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await backupKey(password, salt), data));
        parts = [text8.encode(MAGIC + 'E'), salt, iv, data];
      }
      const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
      const name = `EditorPDF-${new Date().toLocaleDateString('en-CA')}.respaldo`;
      if (window.Android) { if (!await nativeSave(bytes, name, 'application/octet-stream')) return status('Cancelado.'); }
      else download(bytes, name);
      status(`Respaldo guardado: ${items.length} documento(s), ${sizeText(bytes.length)}.`);
    } catch (e) { console.error(e); alert('No se pudo respaldar: ' + e.message); }
  }
  const restorePicker = Object.assign(document.createElement('input'), { type: 'file', id: 'fRestore', accept: '.respaldo', hidden: true });
  body.appendChild(restorePicker);
  restorePicker.onchange = async () => {
    const file = restorePicker.files[0];
    if (!file) return;
    try { await restoreBackup(new Uint8Array(await file.arrayBuffer())); }
    catch (e) { console.error(e); alert('No se pudo restaurar: ' + e.message); }
    restorePicker.value = '';
  };
  async function restoreBackup(bytes) {
    const magic = from8.decode(bytes.subarray(0, 8));
    if (magic !== MAGIC + 'P' && magic !== MAGIC + 'E') throw new Error('el archivo no es un respaldo de Editor PDF.');
    let data = bytes.subarray(8);
    if (magic.endsWith('E')) {
      const password = await askText('Contraseña del respaldo', '', 'password');
      if (password === null) return;
      status('Abriendo respaldo…');
      try {
        data = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(24, 36) },
          await backupKey(password, bytes.slice(8, 24)), bytes.subarray(36)));
      } catch { throw new Error('contraseña incorrecta o archivo dañado.'); }
    }
    const length = new DataView(data.buffer, data.byteOffset, 4).getUint32(0, true);
    const head = JSON.parse(from8.decode(data.subarray(4, 4 + length)));
    const picture = s => typeof s === 'string' && s.startsWith('data:image/');
    let offset = 4 + length, added = 0;
    for (const i of head.items ?? []) {
      const part = data.slice(offset, offset + i.length);
      offset += i.length;
      if (part.length !== i.length) throw new Error('el respaldo está incompleto.');
      const name = String(i.name), existing = await run('readonly', s => s.get(name));
      if (existing && existing.date >= i.date) continue;   // no se pisa algo más nuevo
      await run('readwrite', s => s.put({ name, size: part.length, date: +i.date || Date.now(), blob: new Blob([part], { type: String(i.type) }),
        thumb: picture(i.thumb) ? i.thumb : '', fav: !!i.fav, folder: i.folder ? String(i.folder) : null }));
      added++;
    }
    saveFolders([...new Set([...folders(), ...(head.folders ?? []).map(String)])]);
    const have = new Set(loadStamps().map(s => s.url));
    const extra = (head.stamps ?? []).filter(s => picture(s.url) && !have.has(s.url)).map(s => ({ url: s.url, w: +s.w || 160 }));
    if (extra.length) storeStamps([...loadStamps(), ...extra]);
    try {
      if (head.initials) localStorage.setItem('editorpdf.iniciales', head.initials);
      if (head.myData && typeof head.myData === 'object') saveMyData({ ...Object.fromEntries(MY_FIELDS.map(([k]) => [k, String(head.myData[k] ?? '')]).filter(([, v]) => v)), ...myData() });
      if (['dark', 'light', 'auto'].includes(head.theme)) { localStorage.setItem('editorpdf.tema', head.theme); theme = head.theme; applyTheme(); }
    } catch {}
    await list();
    status(`Restaurado: ${added} documento(s) y ${extra.length} firma(s) o sello(s).`);
  }

  /* ---------- rúbrica en todas las páginas ---------- */
  async function rubric() {
    const saved = loadStamps();
    const choice = (value, content, on) => `<label><input type="radio" name="rs" value="${value}" ${on ? 'checked' : ''}> ${content}</label>`;
    const b = await dialog('Rúbrica en todas las páginas', `<div class="stamps">
        ${saved.map((s, i) => choice(i, `<img alt="" src="${esc(s.url)}">`, i === 0)).join('')}
        ${choice('text', `Iniciales <input id="rt" size="6" maxlength="12" value="${esc(setting('editorpdf.iniciales') ?? '')}">`, !saved.length)}
        ${choice('none', 'Quitar la rúbrica', false)}</div>
      <p><label>Lugar <select id="rp"><option value="right">Abajo a la derecha</option><option value="left">Abajo a la izquierda</option><option value="center">Abajo al centro</option><option value="side">Margen derecho, a media altura</option></select></label></p>
      <p><label>Tamaño <select id="rz"><option value="55">Chica</option><option value="85" selected>Mediana</option><option value="125">Grande</option></select></label></p>
      <p><label><input type="checkbox" id="rl"> Excepto la última (donde va la firma completa)</label></p>`);
    if (!b) return;
    const what = b.querySelector('[name=rs]:checked')?.value ?? 'none', where = b.querySelector('#rp').value;
    const width = +b.querySelector('#rz').value, text = b.querySelector('#rt').value.trim();
    if (what === 'text' && !text) return alert('Escribe tus iniciales.');
    let img = null;
    if (what !== 'none' && what !== 'text') img = await addImage(await dataFile(saved[+what].url));
    const targets = b.querySelector('#rl').checked ? pages.slice(0, -1) : pages;
    commit();
    for (const p of pages) p.anns = p.anns.filter(a => a.role !== 'rubric');
    if (what !== 'none') for (const p of targets) {
      const vp = viewport(p, 1), base = { id: nid(), role: 'rubric', m: inverse(vp.transform) };
      const size = width / 5;
      const w = img ? width : measure(text, size), h = img ? width * images.get(img).h / images.get(img).w : size * 1.2;
      const x = where === 'left' ? 24 : where === 'center' ? (vp.width - w) / 2 : vp.width - w - (where === 'side' ? 8 : 24);
      const y = where === 'side' ? (vp.height - h) / 2 : vp.height - h - 18;
      p.anns.push(img ? { ...base, type: 'image', img, x, y, w, h } : { ...base, type: 'text', text, size, x, y, color: '#10245c', font: 'times', italic: true });
    }
    refresh(); sync(); draft.later();
    status(what === 'none' ? 'Rúbrica quitada.' : `Rúbrica puesta en ${targets.length} página(s).`);
  }

  /* ---------- recortar páginas ---------- */
  async function cropPage() {
    const p = page(cur);
    if (!p) return;
    status('Preparando recorte…');
    const vp = viewport(p, 1);
    const shot = await renderFull(p, Math.min(2, 1400 / Math.max(vp.width, vp.height)));
    status('Listo.');
    let box = [.05, .05, .95, .95];   // izquierda, arriba, derecha, abajo (fracciones)
    const screen = Object.assign(document.createElement('div'), { id: 'mScan' });
    screen.innerHTML = '<p>Arrastra las esquinas. Recortar solo oculta: para borrar datos usa Censurar.</p><div id="mScanArea"><div id="mScanBox"></div></div><div id="mFilters"></div><div id="mScanBar"></div>';
    document.body.appendChild(screen);
    const add = (parent, label, action, id, primary) => parent.appendChild(Object.assign(document.createElement('button'),
      { type: 'button', textContent: label, onclick: action, id: id ?? '', className: primary ? 'primary' : '' }));
    const area = screen.querySelector('#mScanArea'), holder = screen.querySelector('#mScanBox');
    add(screen.querySelector('#mFilters'), 'Márgenes automáticos', () => { box = margins(shot); draw(); }, 'mAuto');
    if (pages.some(q => q.full)) add(screen.querySelector('#mFilters'), 'Deshacer recorte', () => {
      commit(); for (const q of pages) if (q.full) { q.view = q.full; delete q.full; } screen.remove(); fit(false); refresh(); sync(); draft.later();
    }, 'mUncrop');
    const bar = screen.querySelector('#mScanBar');
    add(bar, 'Cancelar', () => screen.remove());
    add(bar, 'Solo esta página', () => apply_([p]), 'mCropOne', true);
    if (pages.length > 1) add(bar, 'Todas las páginas', () => apply_(pages), 'mCropAll');
    const view = document.createElement('canvas');
    const k = Math.min((area.clientWidth - 36) / shot.width, (area.clientHeight - 36) / shot.height);
    view.width = Math.round(shot.width * k); view.height = Math.round(shot.height * k);
    view.getContext('2d').drawImage(shot, 0, 0, view.width, view.height);
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${view.width} ${view.height}`);
    holder.append(view, svg);
    const corners = () => [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]].map(([x, y]) => [x * view.width, y * view.height]);
    function draw() {
      svg.innerHTML = '';
      const c = corners();
      el('path', { d: `M0 0H${view.width}V${view.height}H0Z M${c.map(q => q.join(' ')).join('L')}Z`, fill: '#0008', 'fill-rule': 'evenodd' }, svg);
      el('polygon', { points: c.map(q => q.join(',')).join(' '), fill: 'none', stroke: '#4f8cff', 'stroke-width': 2 }, svg);
      for (const [x, y] of c) el('circle', { cx: x, cy: y, r: 12, fill: '#fff', stroke: '#4f8cff', 'stroke-width': 3 }, svg);
    }
    let held = -1;
    const at = e => { const r = svg.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
    holder.onpointerdown = e => {
      const [x, y] = at(e);
      held = corners().map(([cx, cy], i) => [Math.hypot(cx - x * view.width, cy - y * view.height), i]).sort((a, b) => a[0] - b[0])[0][1];
      holder.setPointerCapture(e.pointerId);
    };
    holder.onpointermove = e => {
      if (held < 0) return;
      const [x, y] = at(e), left = held === 0 || held === 3, up = held < 2;
      if (left) box[0] = Math.min(x, box[2] - .1); else box[2] = Math.max(x, box[0] + .1);
      if (up) box[1] = Math.min(y, box[3] - .1); else box[3] = Math.max(y, box[1] + .1);
      draw();
    };
    holder.onpointerup = holder.onpointercancel = () => held = -1;
    draw();
    function apply_(targets) {
      commit();
      for (const q of targets) {
        const v = viewport(q, 1), back = inverse(v.transform);
        const a = apply(back, box[0] * v.width, box[1] * v.height), b = apply(back, box[2] * v.width, box[3] * v.height);
        q.full ??= q.view;
        q.view = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
      }
      screen.remove(); fit(false); refresh(); sync(); draft.later();
      status(`Recortada(s) ${targets.length} página(s).`);
    }
  }
  // zona con contenido: lo que se distingue del color de la orilla
  function margins(canvas) {
    const w = canvas.width, h = canvas.height, d = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    const light = (x, y) => { const i = (y * w + x) * 4; return d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; };
    const edge = light(2, 2), differs = (x, y) => Math.abs(light(x, y) - edge) > 40;
    const used = (n, line) => { let c = 0; for (let k = 0; k < n; k += 2) if (differs(...line(k))) c++; return c > 1; };
    let left = 0, top = 0, right = w - 1, bottom = h - 1;
    while (left < w - 1 && !used(h, k => [left, k])) left++;
    while (right > left && !used(h, k => [right, k])) right--;
    while (top < h - 1 && !used(w, k => [k, top])) top++;
    while (bottom > top && !used(w, k => [k, bottom])) bottom--;
    if (right - left < w * .1 || bottom - top < h * .1) return [0, 0, 1, 1];
    const pad = Math.round(w * .02);
    return [Math.max(0, left - pad) / w, Math.max(0, top - pad) / h, Math.min(w, right + pad) / w, Math.min(h, bottom + pad) / h];
  }

  /* ---------- códigos QR ---------- */
  async function readQr() {
    if (!window.jsQR) return alert('El lector de QR no está incluido en esta compilación.');
    const found = new Map();
    try {
      for (const [n, p] of pages.entries()) {
        status(`Buscando códigos: página ${n + 1} de ${pages.length}…`);
        const vp = viewport(p, 1), canvas = await renderFull(p, Math.min(3, 1800 / Math.max(vp.width, vp.height)));
        const x = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
        // hoja completa y por mitades solapadas: un código chico se ve mejor de cerca
        const zones = [[0, 0, w, h]];
        for (const fx of [0, .25, .5]) for (const fy of [0, .25, .5]) zones.push([w * fx, h * fy, w * .5, h * .5].map(Math.round));
        for (const [zx, zy, zw, zh] of zones) for (let more = 0; more < 4; more++) {
          const code = jsQR(x.getImageData(zx, zy, zw, zh).data, zw, zh);
          if (!code) break;
          if (code.data && !found.has(code.data)) found.set(code.data, n + 1);
          // se tapa el que ya se leyó para encontrar otros
          const c = code.location, xs = [c.topLeftCorner, c.topRightCorner, c.bottomRightCorner, c.bottomLeftCorner];
          const left = Math.min(...xs.map(q => q.x)), top = Math.min(...xs.map(q => q.y));
          x.fillStyle = '#fff';
          x.fillRect(zx + left - 4, zy + top - 4, Math.max(...xs.map(q => q.x)) - left + 8, Math.max(...xs.map(q => q.y)) - top + 8);
        }
      }
    } catch (e) { console.error(e); return alert('No se pudo leer: ' + e.message); }
    status('Listo.');
    if (!found.size) return alert('No se encontró ningún código QR.');
    const list_ = [...found];
    await dialog('Códigos encontrados', list_.map(([value, n], i) => `<div class="qr"><small>Página ${n}</small><p style="word-break:break-all">${esc(value)}</p>
      <button type="button" data-copy="${i}">Copiar</button> ${/^https:\/\//i.test(value) ? `<a href="${esc(value)}" target="_blank" rel="noopener">Abrir en el navegador</a>` : ''}</div>`).join('<hr>')
      + '<p style="color:var(--mut)">Abre un enlace solo si reconoces la dirección.</p>', el_ => {
      el_.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => {
        try { await navigator.clipboard.writeText(list_[+b.dataset.copy][0]); b.textContent = 'Copiado'; }
        catch { b.textContent = 'No se pudo copiar'; }
      });
      el_.querySelectorAll('a').forEach(a => a.onclick = e => {
        if (!window.Android) return;
        e.preventDefault(); location.href = a.href;   // la app abre los enlaces externos en el navegador
      });
    });
  }

  /* ---------- quitar contraseña ---------- */
  async function removePassword() {
    if (!pages.some(p => p.src && sources.get(p.src).password !== undefined))
      return alert('Este documento no pide contraseña para abrirse.');
    if (!confirm('Se guardará una copia SIN contraseña. Las páginas protegidas quedan como imagen (con texto que se puede buscar); se pierden enlaces y campos. ¿Continuar?')) return;
    await save(pages, fileName + '_sin_clave.pdf');
  }

  /* ---------- accesos directos del icono ---------- */
  window.shortcut = async name => {
    if (scanner.open() || $('#mScan')) return;
    let pending_ = null;
    try { pending_ = await run('readonly', s => s.get('actual'), 'draft'); } catch {}
    if (!pages.length && pending_ && !confirm(`"${pending_.fileName}" quedó sin guardar y se reemplazará. ¿Continuar? Cancela para recuperarlo en el inicio.`)) return;
    if ($('#dlg').open) $('#dlg').close('cancel');
    closeSheet();
    if (name === 'card') scanner.card(); else scanner.start();
  };

  /* ---------- borrador mágico: rellena lo marcado con lo que hay alrededor (todo en el teléfono) ---------- */
  async function magicEraser() {
    const p = page(cur);
    if (!p) return;
    status('Preparando página…');
    const vp = viewport(p, 1);
    let work = await renderFull(p, Math.min(200 / 72, 2000 / Math.max(vp.width, vp.height)));
    status('Listo.');
    const history_ = [];
    let mode = 'paper', size = 28, changed = false;
    const screen = Object.assign(document.createElement('div'), { id: 'mScan' });
    screen.innerHTML = '<p>Pinta con el dedo lo que quieras quitar y pulsa Borrar.</p><div id="mScanArea"><div id="mScanBox"></div></div><div id="mFilters"></div><div id="mScanBar"></div>';
    document.body.appendChild(screen);
    const area = screen.querySelector('#mScanArea'), holder = screen.querySelector('#mScanBox'), options = screen.querySelector('#mFilters'), bar = screen.querySelector('#mScanBar');
    const add = (parent, label, action, id, primary) => parent.appendChild(Object.assign(document.createElement('button'),
      { type: 'button', textContent: label, onclick: action, id: id ?? '', className: primary ? 'primary' : '' }));
    const k = Math.min((area.clientWidth - 36) / work.width, (area.clientHeight - 36) / work.height);
    const view = canvasOf(Math.round(work.width * k), Math.round(work.height * k)), mask = canvasOf(work.width, work.height);
    mask.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;opacity:.5';
    holder.append(view, mask);
    const show = () => view.getContext('2d').drawImage(work, 0, 0, view.width, view.height);
    show();
    const mx = mask.getContext('2d');
    const clear = () => mx.clearRect(0, 0, mask.width, mask.height);
    let last = null;
    const at = e => { const r = mask.getBoundingClientRect(); return [(e.clientX - r.left) * work.width / r.width, (e.clientY - r.top) * work.height / r.height]; };
    const dab = (a, b) => {
      mx.strokeStyle = '#ff2d55'; mx.lineCap = mx.lineJoin = 'round'; mx.lineWidth = size / k;
      mx.beginPath(); mx.moveTo(...a); mx.lineTo(b[0] + .01, b[1]); mx.stroke();
    };
    holder.onpointerdown = e => { last = at(e); holder.setPointerCapture(e.pointerId); dab(last, last); };
    holder.onpointermove = e => { if (last) { const now = at(e); dab(last, now); last = now; } };
    holder.onpointerup = holder.onpointercancel = () => last = null;

    const chips = () => {
      options.innerHTML = '';
      const chip = (label, on, action, id) => add(options, label, () => { action(); chips(); }, id).classList.toggle('on', on);
      chip('Hoja', mode === 'paper', () => mode = 'paper', 'mModePaper');
      chip('Foto', mode === 'photo', () => mode = 'photo', 'mModePhoto');
      for (const [label, value] of [['Fino', 14], ['Medio', 28], ['Grueso', 52]]) chip(label, size === value, () => size = value);
    };
    chips();
    const step = (label, worker) => async () => {
      screen.classList.add('busy');
      status(label);
      await new Promise(r => setTimeout(r, 30));   // deja pintar el aviso
      try {
        const next = worker();
        if (next) { history_.push(work); if (history_.length > 6) history_.shift(); work = next; changed = true; clear(); show(); status('Listo.'); }
        else status('Primero pinta sobre lo que quieras quitar.');
      } catch (e) { console.error(e); alert('No se pudo borrar: ' + e.message); }
      screen.classList.remove('busy');
    };
    add(bar, 'Cancelar', () => screen.remove());
    add(bar, 'Deshacer', () => { if (history_.length) { work = history_.pop(); show(); } clear(); }, 'mEraseUndo');
    add(bar, 'Quitar sombras', step('Quitando sombras…', () => removeShadows(work)), 'mShadows');
    add(bar, 'Borrar', step('Borrando…', () => erase(work, mx.getImageData(0, 0, mask.width, mask.height).data, mode)), 'mErase', true);
    add(bar, 'Terminar', () => {
      screen.remove();
      if (!changed) return;
      commit();
      markCensored(p);
      const id = 'i' + nid(), v = viewport(p, 1), flat = blankPage(v.width, v.height);
      images.set(id, { url: work.toDataURL('image/jpeg', .92), w: work.width, h: work.height });
      flat.anns.push({ id: nid(), type: 'image', m: [1, 0, 0, -1, 0, v.height], img: id, x: 0, y: 0, w: v.width, h: v.height });
      pages = pages.map(q => (q.id === p.id ? flat : q));
      cur = flat.id; sel = null; refresh(); sync(); draft.later();
      status('Listo. La página quedó como imagen; usa el OCR si necesitas buscar texto.');
    }, 'mEraseDone', true);
  }
  function erase(src, painted, mode) {
    const W = src.width, H = src.height;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (painted[(y * W + x) * 4 + 3] > 20) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    if (x1 < 0) return null;
    // zona de trabajo: lo marcado más un margen de dónde copiar
    const pad = mode === 'paper' ? 24 : Math.round(Math.max(60, Math.max(x1 - x0, y1 - y0) * .9));
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W, x1 + pad + 1); y1 = Math.min(H, y1 + pad + 1);
    const w = x1 - x0, h = y1 - y0;
    const out = canvasOf(W, H), ox = out.getContext('2d');
    ox.drawImage(src, 0, 0);
    const img = ox.getImageData(x0, y0, w, h), mask = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) mask[y * w + x] = painted[((y + y0) * W + x + x0) * 4 + 3] > 20 ? 1 : 0;
    if (mode === 'paper') fillPaper(img.data, mask, w, h);
    else fillTexture(img, mask, w, h);
    ox.putImageData(img, x0, y0);
    return out;
  }
  // hoja: se rellena con el color del papel de alrededor (ignorando la tinta), con su mismo grano
  function fillPaper(d, mask, w, h) {
    const light = i => d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
    const ring = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (mask[i]) continue;
      let near = false;
      for (const [dx, dy] of [[8, 0], [-8, 0], [0, 8], [0, -8], [3, 3], [-3, -3], [3, -3], [-3, 3]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && mask[ny * w + nx]) { near = true; break; }
      }
      if (near) ring.push(i);
    }
    if (!ring.length) for (let i = 0; i < w * h; i++) if (!mask[i]) ring.push(i);
    if (!ring.length) return;
    const levels = ring.map(light).sort((a, b) => a - b), paper = levels[Math.floor(levels.length * .7)] - 28;
    let samples = ring.filter(i => light(i) >= paper);
    const every = Math.max(1, Math.floor(samples.length / 160));
    const grain = samples.filter((_, n) => n % 7 === 0).map(i => light(i));
    const mean = grain.reduce((a, b) => a + b, 0) / (grain.length || 1);
    const noise = Math.min(6, Math.sqrt(grain.reduce((a, b) => a + (b - mean) ** 2, 0) / (grain.length || 1)));
    samples = samples.filter((_, n) => n % every === 0).map(i => [i % w, (i / w) | 0, d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]);
    for (let i = 0; i < w * h; i++) {
      if (!mask[i]) continue;
      const x = i % w, y = (i / w) | 0;
      let r = 0, g = 0, b = 0, total = 0;
      for (const [sx, sy, sr, sg, sb] of samples) {
        const q = (sx - x) ** 2 + (sy - y) ** 2, weight = 1 / (q * q + 1);
        r += sr * weight; g += sg * weight; b += sb * weight; total += weight;
      }
      const n = (Math.random() - .5) * noise * 2;
      d[i * 4] = r / total + n; d[i * 4 + 1] = g / total + n; d[i * 4 + 2] = b / total + n;
    }
  }
  // foto: copia parches parecidos de alrededor, de lo grueso a lo fino
  function fillTexture(img, mask, w, h) {
    const k = Math.min(1, 420 / Math.max(w, h));
    const full = canvasOf(w, h);
    full.getContext('2d').putImageData(img, 0, 0);
    const maskFull = canvasOf(w, h), mf = maskFull.getContext('2d'), md = mf.createImageData(w, h);
    for (let i = 0; i < w * h; i++) md.data[i * 4 + 3] = mask[i] ? 255 : 0;
    mf.putImageData(md, 0, 0);
    const levels = [];
    for (let s = k; ; s /= 2) {
      const lw = Math.max(1, Math.round(w * s)), lh = Math.max(1, Math.round(h * s));
      const c = canvasOf(lw, lh), cx = c.getContext('2d'), m = canvasOf(lw, lh), mx = m.getContext('2d');
      cx.drawImage(full, 0, 0, lw, lh); mx.drawImage(maskFull, 0, 0, lw, lh);
      const a = mx.getImageData(0, 0, lw, lh).data, hole = new Uint8Array(lw * lh);
      for (let i = 0; i < lw * lh; i++) hole[i] = a[i * 4 + 3] > 8 ? 1 : 0;
      levels.push({ w: lw, h: lh, d: cx.getImageData(0, 0, lw, lh).data, hole });
      if (Math.min(lw, lh) < 48 || levels.length === 5) break;
    }
    let previous = null;
    for (let level = levels.length - 1; level >= 0; level--) { patchFill(levels[level], previous); previous = levels[level]; }
    const done = canvasOf(previous.w, previous.h);
    done.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(previous.d), previous.w, previous.h), 0, 0);
    const big = canvasOf(w, h), bx = big.getContext('2d');
    bx.drawImage(done, 0, 0, w, h);
    const filled = bx.getImageData(0, 0, w, h).data;
    for (let i = 0; i < w * h; i++) if (mask[i]) for (let c = 0; c < 3; c++) img.data[i * 4 + c] = filled[i * 4 + c];
  }
  function patchFill(level, coarse) {
    const { w, h, d, hole } = level, R = 3;
    const targets = [];
    for (let i = 0; i < w * h; i++) if (hole[i]) targets.push(i);
    if (!targets.length) return;
    // centros desde los que se puede copiar: su parche no toca lo marcado
    const valid = new Uint8Array(w * h), sources_ = [];
    for (let y = R; y < h - R; y++) for (let x = R; x < w - R; x++) {
      let clean_ = true;
      for (let dy = -R; dy <= R && clean_; dy++) for (let dx = -R; dx <= R; dx++) if (hole[(y + dy) * w + x + dx]) { clean_ = false; break; }
      if (clean_) { valid[y * w + x] = 1; sources_.push(y * w + x); }
    }
    if (!sources_.length) { fillPaper(d, hole, w, h); return; }
    const nnf = new Int32Array(w * h), cost = new Float64Array(w * h);
    const any = () => sources_[(Math.random() * sources_.length) | 0];
    if (coarse) {
      for (const i of targets) {
        const x = i % w, y = (i / w) | 0, cx = Math.min(coarse.w - 1, x >> 1), cy = Math.min(coarse.h - 1, y >> 1);
        const j = (cy * coarse.w + cx) * 4;
        d[i * 4] = coarse.d[j]; d[i * 4 + 1] = coarse.d[j + 1]; d[i * 4 + 2] = coarse.d[j + 2];
      }
    } else fillPaper(d, hole, w, h);
    const distance = (t, s, limit) => {
      const tx = t % w, ty = (t / w) | 0;
      let sum = 0, n = 0;
      for (let dy = -R; dy <= R; dy++) {
        const y = ty + dy;
        if (y < 0 || y >= h) continue;
        for (let dx = -R; dx <= R; dx++) {
          const x = tx + dx;
          if (x < 0 || x >= w) continue;
          const a = (y * w + x) * 4, b = (s + dy * w + dx) * 4;
          sum += (d[a] - d[b]) ** 2 + (d[a + 1] - d[b + 1]) ** 2 + (d[a + 2] - d[b + 2]) ** 2;
          n++;
        }
        if (sum > limit * 49) return Infinity;
      }
      return sum / n;
    };
    const consider = (t, s) => {
      if (!valid[s]) return;
      const c = distance(t, s, cost[t]);
      if (c < cost[t]) { cost[t] = c; nnf[t] = s; }
    };
    for (const t of targets) nnf[t] = any();
    for (let round = 0; round < 4; round++) {
      for (const t of targets) cost[t] = distance(t, nnf[t], Infinity);
      for (let it = 0; it < 4; it++) {
        const forward = it % 2 === 0, step = forward ? 1 : -1;
        for (let n = 0; n < targets.length; n++) {
          const t = targets[forward ? n : targets.length - 1 - n], x = t % w, y = (t / w) | 0;
          if (x - step >= 0 && x - step < w && hole[t - step]) consider(t, nnf[t - step] + step);
          if (y - step >= 0 && y - step < h && hole[t - step * w]) consider(t, nnf[t - step * w] + step * w);
          for (let radius = Math.max(w, h); radius >= 1; radius >>= 1) {
            const sx = (nnf[t] % w) + (((Math.random() * 2 - 1) * radius) | 0), sy = ((nnf[t] / w) | 0) + (((Math.random() * 2 - 1) * radius) | 0);
            if (sx >= R && sy >= R && sx < w - R && sy < h - R) consider(t, sy * w + sx);
          }
        }
      }
      // cada punto toma el promedio de lo que proponen los parches que lo cubren
      const sum = new Float64Array(w * h * 4);
      for (const t of targets) {
        const x = t % w, y = (t / w) | 0, weight = 1 / (1 + cost[t] / 400);
        for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
          const px = x + dx, py = y + dy;
          if (px < 0 || py < 0 || px >= w || py >= h || !hole[py * w + px]) continue;
          const i = (py * w + px) * 4, s = (nnf[t] + dy * w + dx) * 4;
          sum[i] += d[s] * weight; sum[i + 1] += d[s + 1] * weight; sum[i + 2] += d[s + 2] * weight; sum[i + 3] += weight;
        }
      }
      for (const t of targets) if (sum[t * 4 + 3]) for (let c = 0; c < 3; c++) d[t * 4 + c] = sum[t * 4 + c] / sum[t * 4 + 3];
    }
  }
  // sombras: se calcula la luz del papel por zonas y se compensa
  function removeShadows(src) {
    const W = src.width, H = src.height, k = 160 / Math.max(W, H), w = Math.max(4, Math.round(W * k)), h = Math.max(4, Math.round(H * k));
    const small = canvasOf(w, h), sx = small.getContext('2d');
    sx.drawImage(src, 0, 0, w, h);
    const s = sx.getImageData(0, 0, w, h);
    // el más claro de la vecindad (así no cuenta la tinta) y luego se suaviza
    const spread = (from, pick) => {
      const to = new Uint8ClampedArray(from);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) {
        const values = [];
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) values.push(from[(Math.max(0, Math.min(h - 1, y + dy)) * w + Math.max(0, Math.min(w - 1, x + dx))) * 4 + c]);
        to[(y * w + x) * 4 + c] = pick(values);
      }
      return to;
    };
    const light = spread(spread(s.data, v => Math.max(...v)), v => v.reduce((a, b) => a + b, 0) / v.length);
    s.data.set(light);
    sx.putImageData(s, 0, 0);
    const big = canvasOf(W, H), bx = big.getContext('2d');
    bx.drawImage(small, 0, 0, W, H);
    const bg = bx.getImageData(0, 0, W, H).data;
    const out = canvasOf(W, H), ox = out.getContext('2d');
    ox.drawImage(src, 0, 0);
    const img = ox.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = d[i + c] * 250 / Math.max(60, bg[i + c]);
    ox.putImageData(img, 0, 0);
    return out;
  }

  /* ---------- asistente: resumen, respuestas, datos y traducción, sin enviar nada ---------- */
  const STOP = new Set(('a al algo ante antes aqui asi aun cada como con contra cual cuales cuando de del desde donde dos el ella ellas ellos en entre era es esa ese eso esta estan estar este esto estos fue fueron ha han hasta hay la las le les lo los mas me mi mis muy no nos o os otra otro para pero poco por porque puede que quien se sea segun ser si sin sobre son su sus tal tambien tan te tiene todo todos tu un una unas uno unos y ya ' +
    'the of and to in is are was were be been it its this that these those for on with as by at from or an not have has had will would can could their they them there which who what when where how all any').split(' '));
  const words = s => (fold(s).match(/[a-zñ0-9]{2,}/g) ?? []);
  const stems = s => words(s).filter(w => !STOP.has(w)).map(w => w.slice(0, 6));
  async function documentText() {
    const out = [];
    for (const [n, p] of pages.entries()) {
      status(`Leyendo página ${n + 1} de ${pages.length}…`);
      out.push(await pageText(p));
    }
    status('Listo.');
    if (out.some(t => t.trim())) return out;
    alert('Este documento no tiene texto.\nSi es un escaneo, usa primero Editar → Reconocer texto (OCR).');
    return null;
  }
  // junta los renglones y separa en oraciones
  function sentences(text) {
    return text.replace(/-\n(?=[a-záéíóúñ])/g, '').replace(/([^.!?:;])\n(?=[a-záéíóúñ(])/g, '$1 ').split('\n')
      .flatMap(line => line.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡0-9])/)).map(s => s.trim()).filter(Boolean);
  }
  function summarize(texts, count) {
    const all_ = texts.flatMap((t, n) => sentences(t).map(s => ({ s, page: n + 1 }))).filter(x => words(x.s).length >= 5);
    const freq = new Map();
    for (const x of all_) for (const w of stems(x.s)) freq.set(w, (freq.get(w) ?? 0) + 1);
    const scored = all_.map((x, i) => {
      const w = stems(x.s);
      return { ...x, i, score: w.reduce((a, b) => a + freq.get(b), 0) / (w.length + 6) * (i < 3 ? 1.3 : 1) };
    }).sort((a, b) => b.score - a.score);
    const chosen = [], seen = new Set();
    for (const x of scored) {
      const key = stems(x.s).join(' ');
      if (!seen.has(key)) { seen.add(key); chosen.push(x); }
      if (chosen.length === count) break;
    }
    return chosen.sort((a, b) => a.i - b.i);
  }
  function answers(texts, question) {
    const wanted = [...new Set(stems(question))];
    if (!wanted.length) return [];
    const parts = texts.flatMap((t, n) => { const s = sentences(t); return s.map((x, i) => ({ text: [x, s[i + 1]].filter(Boolean).join(' '), first: stems(x), page: n + 1, i })); });
    const sets = parts.map(p => new Set(stems(p.text)));
    const idf = new Map(wanted.map(w => [w, Math.log(1 + parts.length / (1 + sets.filter(s => s.has(w)).length))]));
    return parts.map((p, i) => ({ ...p, score: wanted.reduce((a, w) => a + (sets[i].has(w) ? idf.get(w) * (p.first.includes(w) ? 1.5 : 1) : 0), 0) / Math.log(12 + sets[i].size) }))
      .filter(p => p.score > 0).sort((a, b) => b.score - a.score)
      .filter((p, i, list_) => !list_.slice(0, i).some(q => q.page === p.page && Math.abs(q.i - p.i) < 2)).slice(0, 3);
  }
  const KINDS = [
    ['Fecha', /\b\d{1,2}[\/-]\d{1,2}[\/-](?:\d{4}|\d{2})\b|\b\d{4}-\d{2}-\d{2}\b|\b\d{1,2} de (?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?: (?:de|del) \d{4})?/gi],
    ['Importe', /\$\s?\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\$\s?\d+(?:\.\d{1,2})?|\b\d{1,3}(?:,\d{3})*\.\d{2}\b(?!\s?%)/g],
    ['RFC', /(?<![A-ZÑ&0-9])[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}(?![A-Z0-9])/g],
    ['Folio fiscal', /\b[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}\b/gi],
    ['Correo', /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g],
    ['Teléfono', /(?<![\d$.,-])(?:\+52[ -]?)?(?:\(\d{2,3}\)[ -]?|\d{2,3}[ -])\d{3,4}[ -]\d{4}(?![\d-])|(?<![\d$.,A-Z-])\d{10}(?![\d.,A-Z-])/g],
  ];
  function findData(texts) {
    const rows = [], seen = new Set();
    texts.forEach((t, n) => t.split('\n').forEach(line => {
      for (const [kind, rule] of KINDS) for (const m of line.matchAll(rule)) {
        const key = `${kind}|${m[0]}|${n}|${line}`;
        if (!seen.has(key)) { seen.add(key); rows.push({ kind, value: m[0], page: n + 1, line: line.trim().slice(0, 120) }); }
      }
    }));
    return rows;
  }
  // texto para abrir en Excel; lo que parezca fórmula se neutraliza
  const csvCell = v => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const saveText = (name, type, text) => saveMany([{ name, type, make: async () => '﻿' + text }]);
  const goTo = n => { const p = pages[n - 1]; if (p) { setCurrent(p.id, true); counter(); } };
  // muestra un resultado con copiar y guardar
  function result(title, html, text, file, onShow) {
    return dialog(title, `${html}<p><button type="button" id="rCopy">Copiar</button> <button type="button" id="rSave">Guardar archivo</button></p>`, el_ => {
      el_.querySelector('#rCopy').onclick = async e => {
        try { await navigator.clipboard.writeText(text); e.target.textContent = 'Copiado'; } catch { e.target.textContent = 'No se pudo copiar'; }
      };
      el_.querySelector('#rSave').onclick = () => { $('#dlg').close('cancel'); saveText(file[0], file[1], text); };
      onShow?.(el_);
    });
  }
  async function summary() {
    const b = await dialog('Resumen', '<p><label>Largo <select id="sn"><option value="3">Corto (3 frases)</option><option value="6" selected>Medio (6)</option><option value="12">Largo (12)</option></select></label></p><p style="color:var(--mut)">Elige las frases más representativas del documento y las copia tal cual; no redacta uno nuevo.</p>');
    if (!b) return;
    const count = +b.querySelector('#sn').value, texts = await documentText();
    if (!texts) return;
    const found_ = summarize(texts, count);
    if (!found_.length) return alert('No hay frases suficientes para resumir.');
    await result('Frases principales', `<ul class="out">${found_.map(x => `<li>${esc(x.s)} <small>(pág. ${x.page})</small></li>`).join('')}</ul>`,
      found_.map(x => `• ${x.s} (pág. ${x.page})`).join('\r\n'), [fileName + '_resumen.txt', 'text/plain']);
  }
  async function ask() {
    const question = await askText('¿Qué quieres encontrar?', '', 'text');
    if (!question?.trim()) return;
    const texts = await documentText();
    if (!texts) return;
    const found_ = answers(texts, question);
    if (!found_.length) return alert('No encontré nada relacionado. Prueba con otras palabras, como las que usaría el documento.');
    await result('Partes relacionadas', `<div class="out">${found_.map(x => `<blockquote data-page="${x.page}">${esc(x.text)}<br><small>Página ${x.page} · toca para ir</small></blockquote>`).join('')}</div>`,
      found_.map(x => `(pág. ${x.page}) ${x.text}`).join('\r\n\r\n'), [fileName + '_respuesta.txt', 'text/plain'],
      el_ => el_.querySelectorAll('[data-page]').forEach(q => q.onclick = () => { $('#dlg').close('cancel'); goTo(+q.dataset.page); }));
  }
  async function dataTable() {
    const texts = await documentText();
    if (!texts) return;
    const rows = findData(texts);
    if (!rows.length) return alert('No encontré fechas, importes, RFC, folios, correos ni teléfonos.');
    const csv = [['Dato', 'Valor', 'Página', 'Renglón'], ...rows.map(r => [r.kind, r.value, r.page, r.line])].map(r => r.map(csvCell).join(',')).join('\r\n');
    await result(`Datos encontrados (${rows.length})`, `<div class="out"><table><tr><th>Dato</th><th>Valor</th><th>Pág.</th></tr>${rows.slice(0, 300).map(r =>
      `<tr title="${esc(r.line)}"><td>${r.kind}</td><td>${esc(r.value)}</td><td>${r.page}</td></tr>`).join('')}</table></div><p style="color:var(--mut)">Revísalos contra el documento. El archivo se abre en Excel.</p>`,
      csv, [fileName + '_datos.csv', 'text/csv']);
  }

  /* traducción: la hace la app de Android con modelos descargados en el teléfono */
  const LANGUAGES = { es: 'Español', en: 'Inglés', fr: 'Francés', de: 'Alemán', it: 'Italiano', pt: 'Portugués', zh: 'Chino', ja: 'Japonés', ko: 'Coreano' };
  let translating = null;
  const translate = (paragraphs, from, to) => new Promise((resolve, reject) => {
    translating = { resolve, reject };
    Android.translate(JSON.stringify(paragraphs), from, to);
  });
  window.translationStep = (n, total) => status(n ? `Traduciendo ${n} de ${total}…` : 'Preparando idioma (la primera vez se descarga)…');
  window.translated = (ok, value) => {
    const t = translating;
    translating = null;
    ok ? t?.resolve(value) : t?.reject(new Error(value));
  };
  async function translateDocument() {
    if (!window.Android?.translate) return alert('La traducción solo está disponible en la app de Android.');
    if (translating) return status('Ya hay una traducción en curso.');
    const options = chosen => Object.entries(LANGUAGES).map(([k, v]) => `<option value="${k}" ${k === chosen ? 'selected' : ''}>${v}</option>`).join('');
    const b = await dialog('Traducir', `<p><label>De <select id="tf">${options('en')}</select></label></p><p><label>A <select id="tt">${options('es')}</select></label></p>
      <p><label>Qué <select id="tw"><option value="one">Página actual</option><option value="all">Todo el documento</option></select></label></p>
      <p style="color:var(--mut)">La traducción se hace en tu teléfono. La primera vez de cada idioma hace falta internet (descarga de unos 30 MB). Sale como texto aparte, no cambia el PDF.</p>`);
    if (!b) return;
    const from = b.querySelector('#tf').value, to = b.querySelector('#tt').value, one = b.querySelector('#tw').value === 'one';
    if (from === to) return alert('Elige dos idiomas distintos.');
    const texts = await documentText();
    if (!texts) return;
    const chosen = one ? [texts[Math.max(0, pages.findIndex(p => p.id === cur))]] : texts;
    const paragraphs = chosen.flatMap((t, n) => [...(chosen.length > 1 ? [''] : []), ...sentences(t)]);
    if (!paragraphs.some(Boolean)) return alert('La página actual no tiene texto.');
    try {
      const out = await translate(paragraphs, from, to);
      status('Traducción lista.');
      const text = out.join('\r\n');
      await result(`Traducción (${LANGUAGES[to]})`, `<div class="out" style="white-space:pre-wrap">${esc(text)}</div><p style="color:var(--mut)">Traducción automática de Google (ML Kit). Revísala antes de usarla.</p>`,
        text, [`${fileName}_${to}.txt`, 'text/plain']);
    } catch (e) { status('No se tradujo.'); alert('No se pudo traducir: ' + e.message + '\nSi es la primera vez con ese idioma, revisa tu internet.'); }
  }
  // comprobación automática: la app solo la llama en la compilación de pruebas
  window.selfTest = () => translate(['Good morning. This is a contract.'], 'en', 'es')
    .then(r => console.log('autoprueba traducción: ' + r.join(' '))).catch(e => console.log('autoprueba traducción falló: ' + e.message));

  /* ---------- leer en voz alta, con la voz del propio teléfono ---------- */
  const voice = {
    say(text, lang, rate, id) {
      if (window.Android?.speak) return Android.speak(text, lang, rate, id);
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === 'en' ? 'en-US' : 'es-MX'; u.rate = rate;
      u.onend = () => window.spoke(id, true);
      u.onerror = e => { if (!['canceled', 'interrupted'].includes(e.error)) window.spoke(id, false); };
      speechSynthesis.speak(u);
    },
    stop() { if (window.Android?.speak) Android.stopSpeaking(); else window.speechSynthesis?.cancel(); },
  };
  let reading = null, sayId = 0;
  const english = text => {
    const w = words(text), count = list_ => w.filter(x => list_.includes(x)).length;
    return count(['the', 'and', 'of', 'to', 'is', 'for', 'with', 'this']) > count(['el', 'la', 'de', 'que', 'los', 'para', 'con', 'este']);
  };
  // trozos cortos: el motor de voz no acepta textos muy largos
  const pieces = text => sentences(text).flatMap(s => s.match(/.{1,400}(?:\s|$)|.{1,400}/g) ?? []);
  function drawReader() {
    const bar = $('#mRead'), r = reading;
    bar.querySelector('p').textContent = r.parts[r.i] ?? '';
    bar.querySelector('small').textContent = `Página ${r.n + 1} de ${pages.length}`;
    bar.querySelector('#rPlay').textContent = r.playing ? '❚❚' : '▶';
    bar.querySelector('#rRate').textContent = r.rate + '×';
    bar.querySelector('#rLang').textContent = r.lang === 'en' ? 'Inglés' : 'Español';
  }
  function speak() {
    reading.playing = true;
    reading.id = ++sayId;
    drawReader();
    voice.say(reading.parts[reading.i], reading.lang, reading.rate, reading.id);
  }
  function pause() {
    reading.playing = false;
    reading.id = ++sayId;
    voice.stop();
    drawReader();
  }
  // carga la página n (o la siguiente que tenga texto, en la dirección indicada)
  async function loadPage(n, direction, fromEnd) {
    const r = reading;
    for (; n >= 0 && n < pages.length; n += direction) {
      const parts = pieces(await pageText(pages[n]));
      if (reading !== r) return false;
      if (parts.length) {
        r.n = n; r.page = pages[n].id; r.parts = parts; r.i = fromEnd ? parts.length - 1 : 0;
        goTo(n + 1);
        return true;
      }
    }
    return false;
  }
  async function advance(direction) {
    const r = reading;
    if (!r) return;
    if (!pages.some(p => p.id === r.page)) return stopReading();
    const next = r.i + direction;
    if (next >= 0 && next < r.parts.length) r.i = next;
    else if (!await loadPage(r.n + direction, direction, direction < 0)) {
      if (reading !== r) return;
      if (direction > 0) { stopReading(); status('Fin de la lectura.'); }
      return;
    }
    r.playing ? speak() : drawReader();
  }
  window.spoke = (id, ok) => {
    if (!reading || id !== reading.id || !reading.playing) return;
    if (ok) return advance(1);
    pause();
    alert('El teléfono no pudo leer en ese idioma.\nRevisa Ajustes del teléfono → Texto a voz (Síntesis de voz) y descarga la voz.');
  };
  window.speechStopped = () => { if (reading?.playing) pause(); };
  function stopReading() {
    if (!reading) return;
    reading = null; sayId++;
    voice.stop();
    window.Android?.keepAwake?.(false);
    $('#mRead')?.remove();
  }
  async function readAloud() {
    if (!window.Android?.speak && !window.speechSynthesis) return alert('Este equipo no tiene lectura en voz alta.');
    stopReading();
    const r = reading = { n: 0, i: 0, parts: [], rate: +(setting('editorpdf.voz') ?? 1) || 1, lang: 'es', playing: false, id: 0 };
    const start = Math.max(0, pages.findIndex(p => p.id === cur));
    status('Preparando la lectura…');
    if (!await loadPage(start, 1)) {
      if (reading !== r) return;
      reading = null;
      return alert('No hay texto para leer desde esta página.\nSi es un escaneo, usa primero Editar → Reconocer texto (OCR).');
    }
    status('Listo.');
    if (english(r.parts.join(' '))) r.lang = 'en';
    const bar = Object.assign(document.createElement('div'), { id: 'mRead' });
    bar.innerHTML = '<p></p><small></small><div></div>';
    const row = bar.querySelector('div');
    const add = (id, label, action) => row.appendChild(Object.assign(document.createElement('button'), { type: 'button', id, textContent: label, onclick: action }));
    const again = () => r.playing ? speak() : drawReader();
    add('rBack', '⏮', () => advance(-1));
    add('rPlay', '', () => r.playing ? pause() : speak());
    add('rNext', '⏭', () => advance(1));
    add('rRate', '', () => { const rates = [.75, 1, 1.25, 1.5]; r.rate = rates[(rates.indexOf(r.rate) + 1) % rates.length]; try { localStorage.setItem('editorpdf.voz', r.rate); } catch {} again(); });
    add('rLang', '', () => { r.lang = r.lang === 'es' ? 'en' : 'es'; again(); });
    add('rClose', '✕', stopReading);
    document.body.appendChild(bar);
    window.Android?.keepAwake?.(true);
    speak();
  }

  const assistant = sheet('Asistente (en tu teléfono)', [['summary', 'Resumir documento', () => summary()], ['search', 'Preguntar al documento', () => ask()],
    ['table', 'Sacar datos a tabla', () => dataTable()], ['globe', 'Traducir', () => translateDocument()], ['speaker', 'Leer en voz alta', () => readAloud()]]);

  /* ---------- nombre automático: tipo, RFC y fecha que aparecen en el documento ---------- */
  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const KINDS_OF_DOC = [['Factura', /\bfactura|\bcfdi\b/], ['Estado de cuenta', /estado de cuenta/], ['Recibo', /\brecibo\b/], ['Contrato', /\bcontrato\b/],
    ['Constancia', /\bconstancia\b/], ['Comprobante', /\bcomprobante\b/], ['Cotizacion', /\bcotizacion\b/], ['Credencial', /\bcredencial|instituto nacional electoral/], ['Carta', /\bcarta\b/]];
  const isoDate = value => {
    let m = value.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})$/);
    if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return +m[2] <= 12 && +m[1] <= 31 ? `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; }
    m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return value;
    m = fold(value).match(/^(\d{1,2}) de ([a-z]+)(?: (?:de|del) (\d{4}))?/);
    if (m && m[3] && MONTHS.includes(m[2])) return `${m[3]}-${String(MONTHS.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return null;
  };
  async function suggestName() {
    const texts = [];
    for (const p of pages.slice(0, 2)) texts.push(await pageText(p));
    const all_ = fold(texts.join('\n'));
    if (!all_.trim()) return null;
    const rows = findData(texts);
    const kind = KINDS_OF_DOC.find(([, rule]) => rule.test(all_))?.[0];
    const rfc = rows.find(r => r.kind === 'RFC')?.value;
    const date = rows.filter(r => r.kind === 'Fecha').map(r => isoDate(r.value)).find(Boolean);
    const parts = [kind, rfc, date].filter(Boolean);
    return parts.length ? parts.join('_') : null;
  }
  const generic = name => /^(documento|escaneo .*|credencial .*|documentos unidos|img[-_ ]?\d.*|scan.*|image.*|imagen.*|\d+|untitled|sin titulo)$/i.test(fold(name));
  async function autoName() {
    status('Leyendo el documento…');
    const name = await suggestName();
    status('Listo.');
    if (!name) return alert('No encontré tipo de documento, RFC ni fecha para proponer un nombre.\nSi es un escaneo, usa primero Editar → Reconocer texto (OCR).');
    const chosen = await askText('Nombre sugerido (puedes cambiarlo)', name, 'text');
    if (!chosen?.trim()) return;
    fileName = chosen.trim().replace(/[\\/:*?"<>|]/g, '_').replace(/\.pdf$/i, '');
    sync(); draft.later(true);
  }
  // al guardar un documento con nombre genérico, se propone uno
  $('#mSave').onclick = async () => {
    if (pages.length && generic(fileName)) {
      const name = await suggestName().catch(() => null);
      if (name) {
        const chosen = await askText('¿Guardar con este nombre?', name, 'text');
        if (chosen === null) return status('Guardado cancelado.');
        if (chosen.trim()) { fileName = chosen.trim().replace(/[\\/:*?"<>|]/g, '_').replace(/\.pdf$/i, ''); sync(); }
      }
    }
    $('#bSave').click();
  };

  /* ---------- mis datos para formularios ---------- */
  const MY_FIELDS = [['nombre', 'Nombre completo'], ['rfc', 'RFC'], ['curp', 'CURP'], ['domicilio', 'Domicilio'], ['telefono', 'Teléfono'], ['correo', 'Correo']];
  const myData = () => { try { return JSON.parse(localStorage.getItem('editorpdf.misdatos')) ?? {}; } catch { return {}; } };
  const saveMyData = data => { try { localStorage.setItem('editorpdf.misdatos', JSON.stringify(data)); } catch { alert('No se pudieron guardar tus datos.'); } };
  function myDataMenu() {
    const data = myData(), filled = MY_FIELDS.filter(([k]) => data[k]?.trim());
    if (!filled.length) {
      alert('Primero escribe tus datos en Ajustes → Mis datos. Se guardan solo en este teléfono.');
      return openSettings('setMyData');
    }
    sheet('Poner mis datos', [...filled.map(([k, label]) => ['text', `${label}: ${esc(data[k])}`, () => quick('data', data[k].trim())]),
      ['gear', 'Cambiar mis datos', () => openSettings('setMyData')]])();
  }

  /* ---------- marca "solo para trámite de…" ---------- */
  async function procedureMark() {
    const what = await askText('Solo para trámite de… (ej.: apertura de cuenta en Banco X). Vacío = quitar la marca', '', 'text');
    if (what === null) return;
    commit();
    const text = `SOLO PARA TRÁMITE DE ${what.trim().toUpperCase()} · ${new Date().toLocaleDateString('es-MX')}`;
    for (const p of pages) {
      p.anns = p.anns.filter(a => a.role !== 'tramite');
      if (!what.trim()) continue;
      const vp = viewport(p, 1), r = -30 * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
      const size = Math.max(9, Math.min(30, vp.width * .8 / (measure(text, 100) / 100))), w = measure(text, size);
      for (const at of [.22, .5, .78]) {
        const m = mul(inverse(vp.transform), [c, s, -s, c, vp.width / 2, vp.height * at]);
        p.anns.push({ id: nid(), role: 'tramite', type: 'text', m, text, size, color: '#c0392b', opacity: .45, font: 'helv', bold: true, x: -w / 2, y: -size / 2 });
      }
    }
    refresh();
    if (what.trim()) status('Marca puesta. Para que no se pueda quitar, guárdalo con Comprimir.');
  }

  /* ---------- notas adhesivas ---------- */
  const wrap = (text, width) => text.split('\n').flatMap(line => {
    const out = [];
    let row = '';
    for (const w of line.split(' ')) { if ((row + ' ' + w).trim().length > width && row) { out.push(row); row = w; } else row = (row + ' ' + w).trim(); }
    return [...out, row];
  });
  async function placeNote(p, vp, x, y) {
    const b = await dialog('Nota adhesiva', '<p><textarea id="nt" rows="4" style="width:100%" placeholder="Escribe la nota"></textarea></p>', el_ => setTimeout(() => el_.querySelector('#nt').focus(), 50));
    const text = b?.querySelector('#nt').value.trim();
    setTool('select');
    if (!text) return;
    commit();
    const size = 10, lines = wrap(text, 34), w = Math.max(...lines.map(l => measure(l, size))) + 12, h = lines.length * size * 1.2 + 10;
    p.anns.push({ id: nid(), type: 'text', note: true, m: inverse(vp.transform), text: lines.join('\n'), size, color: '#3b3000', font: 'helv',
      x: x + 6, y: y + 5, bg: { x, y, w, h, color: '#fff3a3' } });
    drawAll(); sync(); draft.later();
    status('Nota puesta. Para moverla o borrarla, tócala.');
  }

  /* ---------- páginas como JPG ---------- */
  async function pagesAsJpg() {
    try {
      const files = [];
      for (const [n, p] of pages.entries()) {
        status(`Preparando página ${n + 1} de ${pages.length}…`);
        const blob = await new Promise(r => renderFull(p, 150 / 72).then(c => c.toBlob(r, 'image/jpeg', .88)));
        files.push(new File([blob], `${fileName}_pag${n + 1}.jpg`, { type: 'image/jpeg' }));
      }
      if (window.Android?.shareAdd || navigator.canShare?.({ files })) { await shareMany(files); status('Elige dónde enviar las imágenes.'); }
      else await saveMany(files.map(f => ({ name: f.name, type: f.type, make: async () => f })));
    } catch (e) { if (e.name !== 'AbortError') alert('No se pudieron preparar las imágenes: ' + e.message); }
  }

  /* ---------- comparar con otro PDF ---------- */
  const comparePicker = Object.assign(document.createElement('input'), { type: 'file', accept: 'application/pdf', hidden: true });
  body.appendChild(comparePicker);
  const linesOf = async list_ => {
    const out = [];
    for (const [n, p] of list_.entries()) for (const line of (await pageText(p)).split('\n')) if (line.trim()) out.push({ text: line.replace(/\s+/g, ' ').trim(), page: n + 1 });
    return out;
  };
  // diferencias por renglón (subsecuencia común más larga)
  function diffLines(a, b) {
    const n = a.length, m = b.length;
    if (n * m > 9e6) throw new Error('los documentos son demasiado largos para compararlos completos');
    const L = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i].text === b[j].text ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = [];
    let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && a[i].text === b[j].text) { i++; j++; }
      else if (i < n && (j === m || L[i + 1][j] >= L[i][j + 1])) out.push({ kind: 'del', ...a[i++] });
      else out.push({ kind: 'add', ...b[j++] });
    }
    return out;
  }
  // marca las palabras distintas entre dos renglones
  function wordMarks(before, after) {
    const a = before.split(' '), b = after.split(' '), same = new Set(a.filter(w => b.includes(w)));
    return [a.map(w => same.has(w) ? esc(w) : `<del>${esc(w)}</del>`).join(' '), b.map(w => same.has(w) ? esc(w) : `<ins>${esc(w)}</ins>`).join(' ')];
  }
  // dos renglones se consideran "el mismo, cambiado" si comparten la mayoría de palabras
  const similar = (x, y) => { const a = x.split(' '), b = new Set(y.split(' ')); return a.filter(w => b.has(w)).length >= Math.max(a.length, b.size) * .5; };
  function compare() {
    comparePicker.value = '';
    comparePicker.onchange = async () => {
      const f = comparePicker.files[0];
      if (!f) return;
      let id = null;
      try {
        status('Comparando…');
        id = await loadSource(new Uint8Array(await f.arrayBuffer()), f.name);
        const other = await pagesFrom(id);
        const mine = await linesOf(pages), theirs = await linesOf(other);
        if (!mine.length || !theirs.length) return alert('Uno de los dos documentos no tiene texto.\nSi es un escaneo, usa primero Editar → Reconocer texto (OCR).');
        const changes = diffLines(mine, theirs);
        status('Listo.');
        if (!changes.length) return alert(`El texto de los dos documentos es igual.\n(Solo se compara el texto, no imágenes ni firmas.)`);
        const rows = [];
        for (let k = 0; k < changes.length; k++) {
          const c = changes[k], next = changes[k + 1];
          if (c.kind === 'del' && next?.kind === 'add' && similar(c.text, next.text)) {
            const [x, y] = wordMarks(c.text, next.text);
            rows.push(`<blockquote data-page="${c.page}"><small>Cambió (pág. ${c.page} → ${next.page})</small><br>${x}<br>${y}</blockquote>`); k++;
          } else rows.push(`<blockquote data-page="${c.kind === 'del' ? c.page : ''}" class="${c.kind}"><small>${c.kind === 'del' ? `Quitado (pág. ${c.page})` : `Agregado en el otro (pág. ${c.page})`}</small><br>${esc(c.text)}</blockquote>`);
        }
        const text = changes.map(c => `${c.kind === 'del' ? '- ' : '+ '}(pág. ${c.page}) ${c.text}`).join('\r\n');
        await result(`Diferencias con ${f.name} (${rows.length})`, `<p style="color:var(--mut)">Este documento → ${esc(f.name)}. Solo se compara el texto.</p><div class="out cmp">${rows.slice(0, 400).join('')}</div>`,
          text, [fileName + '_diferencias.txt', 'text/plain'],
          el_ => el_.querySelectorAll('[data-page]').forEach(q => { if (q.dataset.page) q.onclick = () => { $('#dlg').close('cancel'); goTo(+q.dataset.page); }; }));
      } catch (e) { console.error(e); alert('No se pudo comparar: ' + e.message); }
      finally { if (id) { sources.get(id)?.doc.loadingTask?.destroy(); sources.delete(id); } }
    };
    status('Elige el otro PDF.');
    comparePicker.click();
  }

  /* ---------- compartir: ofrece mandarlo más ligero ---------- */
  async function lighter(bytes) {
    if (bytes.length <= 3e6) return bytes;
    const option = (value, label, on) => `<p><label><input type="radio" name="sz" value="${value}" ${on ? 'checked' : ''}> ${label}</label></p>`;
    const b = await dialog('Compartir', `<p>El documento pesa ${sizeText(bytes.length)}.</p>
      ${option(0, 'Tal cual', true)}${option(2e6, 'Ligero, para WhatsApp (máx. 2 MB)')}${bytes.length > 10e6 ? option(10e6, 'Para correo (máx. 10 MB)') : ''}
      <p style="color:var(--mut)">Al aligerarlo, las páginas quedan como imagen.</p>`);
    if (!b) return null;
    const max = +b.querySelector('[name=sz]:checked').value;
    if (!max) return bytes;
    status('Aligerando…');
    const fitted = await fitSize(pages, max);
    if (!fitted.fits) alert(`No se pudo bajar a ${max / 1e6} MB; se manda lo más ligero posible (${sizeText(fitted.bytes.length)}).`);
    return fitted.bytes;
  }

  /* ---------- herramientas usadas hace poco ---------- */
  const USED = 'editorpdf.usadas';
  const used = () => { try { return JSON.parse(localStorage.getItem(USED)) ?? []; } catch { return []; } };
  const remember = label => { try { localStorage.setItem(USED, JSON.stringify([label, ...used().filter(l => l !== label)].slice(0, 3))); } catch {} };
  function moreMenu() {
    const groups = [
      ['Documento', [['join', 'Unir otro PDF o imagen', click('#bAdd')], ['camera', 'Agregar páginas escaneadas', () => scanner.start(true)], ['split', 'Dividir', click('#bSplit')],
        ['crop', 'Recortar página', () => cropPage()], ['number', 'Numerar páginas', click('#bNums')], ['text', 'Cambiar nombre', () => rename()], ['wand', 'Nombre automático', () => autoName()]]],
      ['Convertir y enviar', [['export', 'Comprimir', () => saveOptions('compress')], ['image', 'Páginas como JPG', () => pagesAsJpg()],
        ['export', 'Exportar a imagen, texto o Word', click('#bExport')], ['print', 'Imprimir', () => printDocument()]]],
      ['Seguridad', [['lock', 'Poner contraseña', () => saveOptions('password')], ['unlock', 'Quitar contraseña', () => removePassword()],
        ['water', 'Marca "Solo para trámite de…"', () => procedureMark()], ['water', 'Marca de agua', click('#bMark')]]],
      ['Herramientas', [['scan', 'Mejorar escaneo', click('#bScan')], ['qr', 'Leer códigos QR', () => readQr()], ['table', 'Comparar con otro PDF', () => compare()], ['sign', 'Revisar firmas', () => reviewSignatures()]]],
    ];
    const items = groups.flatMap(([, list_]) => list_).map(([ic, label, action]) => [ic, label, () => { remember(label); action(); }]);
    const recent = used().map(l => items.find(i => i[1] === l)).filter(Boolean);
    const withTitles = [];
    if (recent.length) withTitles.push('Usadas hace poco', ...recent);
    let n = 0;
    for (const [title, list_] of groups) { withTitles.push(title, ...items.slice(n, n + list_.length)); n += list_.length; }
    sheet('Más herramientas', withTitles)();
  }

  /* ---------- papelera: lo que se quita de la app se guarda 30 días ---------- */
  const TRASH_DAYS = 30, TRASH_MAX = 20;
  let trashView = false;
  async function toTrash(item) {
    await run('readwrite', s => s.put({ ...item, deleted: Date.now() }), 'trash');
    await run('readwrite', s => s.delete(item.name));
  }
  async function trashItems() {
    let items = (await run('readonly', s => s.getAll(), 'trash')).sort((a, b) => b.deleted - a.deleted);
    const old = items.filter((i, n) => n >= TRASH_MAX || Date.now() - i.deleted > TRASH_DAYS * 864e5);
    for (const i of old) await run('readwrite', s => s.delete(i.name), 'trash');
    return items.filter(i => !old.includes(i));
  }
  async function showTrash(box) {
    const items = await trashItems();
    box.innerHTML = `<h2>Papelera</h2><p style="color:var(--mut);padding:0 8px">Se borran solos a los ${TRASH_DAYS} días. Los archivos originales nunca se borran.</p>`;
    if (items.length) box.querySelector('h2').appendChild(Object.assign(document.createElement('button'), { type: 'button', id: 'mEmptyTrash', textContent: 'Vaciar',
      onclick: async () => { if (!confirm(`¿Borrar para siempre ${items.length} documento(s) de la papelera?`)) return; await run('readwrite', s => s.clear(), 'trash'); trashView = false; list(); } }));
    else box.insertAdjacentHTML('beforeend', '<p style="padding:0 8px">La papelera está vacía.</p>');
    for (const item of items) {
      const row = document.createElement('div');
      row.className = 'doc';
      const until = new Date(item.deleted + TRASH_DAYS * 864e5).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
      row.innerHTML = `${item.thumb ? `<img alt="" src="${esc(item.thumb)}">` : '<span class="ph"></span>'}<div><b>${esc(item.name)}</b><small>Se borra el ${until} · ${sizeText(item.size)}</small></div>`;
      button(row, 'undo', '', async () => {
        if (await run('readonly', s => s.get(item.name)) && !confirm(`Ya hay un "${item.name}" en la app. ¿Reemplazarlo?`)) return;
        const { deleted, ...back } = item;
        await run('readwrite', s => s.put(back));
        await run('readwrite', s => s.delete(item.name), 'trash');
        status('Restaurado: ' + item.name); list();
      }).classList.add('restore');
      button(row, 'trash', '', async () => {
        if (!confirm(`¿Borrar "${item.name}" para siempre?`)) return;
        await run('readwrite', s => s.delete(item.name), 'trash'); list();
      });
      box.appendChild(row);
    }
  }

  /* ---------- pantalla de ajustes ---------- */
  function openSettings(focus) {
    $('#mSet')?.remove();
    const screen = Object.assign(document.createElement('div'), { id: 'mSet' });
    const option = (name, value, label, chosen) => `<button type="button" data-${name}="${value}" class="${chosen ? 'on' : ''}">${label}</button>`;
    const lockable = !!window.Android?.setLock, locked = lockable && Android.lockEnabled();
    const filter = setting('editorpdf.filtro') ?? 'color', count = loadStamps().length;
    screen.innerHTML = `<header><button type="button" id="mSetBack">${icon('back')}</button><h2>Ajustes</h2></header><div class="body">
      <h3>Apariencia</h3><div class="opts">${option('theme', 'dark', 'Oscuro', theme === 'dark')}${option('theme', 'light', 'Claro', theme === 'light')}${option('theme', 'auto', 'Del teléfono', theme === 'auto')}</div>
      ${lockable ? `<h3>Seguridad</h3><button type="button" class="line" id="setLock">${locked ? 'Quitar bloqueo con huella' : 'Bloquear con huella o PIN'}<small>${locked ? 'Activado' : 'Desactivado'}</small></button>` : ''}
      <h3>Escáner: filtro inicial</h3><div class="opts">${Object.entries(FILTERS).map(([k, v]) => option('filter', k, v, filter === k)).join('')}</div>
      <h3>Firmas</h3><label class="line">Mis iniciales<input id="setInitials" maxlength="12" value="${esc(setting('editorpdf.iniciales') ?? '')}"></label>
      <h3 id="setMyData">Mis datos (solo en este teléfono)</h3>${MY_FIELDS.map(([k, label]) => `<label class="line">${label}<input data-my="${k}" value="${esc(myData()[k] ?? '')}" maxlength="160"></label>`).join('')}
      <h3>Firmas y sellos</h3><button type="button" class="line" id="setSign">Agregar firma desde una foto</button>
      <button type="button" class="line" id="setStamps">Borrar firmas y sellos guardados<small>${count} guardado(s)</small></button>
      <h3>Documentos</h3><button type="button" class="line" id="setBackup">Respaldar mis documentos y firmas</button>
      <button type="button" class="line" id="setRestore">Restaurar un respaldo</button>
      <button type="button" class="line" id="setTrash">Papelera<small>Documentos quitados en los últimos 30 días</small></button>
      <button type="button" class="line" id="setClear">Vaciar recientes<small>Conserva favoritos y carpetas</small></button>
      ${window.Android?.deleteLanguages ? '<h3>Traducción</h3><button type="button" class="line" id="setLangs">Borrar idiomas descargados<small>Libera espacio</small></button>' : ''}
      <h3>Acerca de</h3><button type="button" class="line" id="setUpdate">Buscar actualización<small>Versión ${VERSION}</small></button></div>`;
    document.body.appendChild(screen);
    const q = s => screen.querySelector(s), close = () => screen.remove();
    q('#mSetBack').onclick = close;
    screen.querySelectorAll('[data-theme]').forEach(b => b.onclick = () => { chooseTheme(b.dataset.theme)(); openSettings(); });
    screen.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { try { localStorage.setItem('editorpdf.filtro', b.dataset.filter); } catch {} openSettings(); });
    if (lockable) q('#setLock').onclick = () => Android.setLock(!Android.lockEnabled());
    q('#setInitials').onchange = e => { try { localStorage.setItem('editorpdf.iniciales', e.target.value.trim()); } catch {} };
    screen.querySelectorAll('[data-my]').forEach(i => i.onchange = () => saveMyData({ ...myData(), [i.dataset.my]: i.value.trim() }));
    q('#setTrash').onclick = () => { close(); leave(); trashView = true; list(); };
    if (focus) setTimeout(() => q('#' + focus)?.scrollIntoView(), 50);
    q('#setSign').onclick = () => { close(); signatureMenu(); };
    q('#setStamps').onclick = () => { if (loadStamps().length && confirm('¿Borrar todas las firmas y sellos guardados?')) { storeStamps([]); openSettings(); } };
    q('#setBackup').onclick = () => { close(); backup(); };
    q('#setRestore').onclick = () => { close(); restorePicker.click(); };
    q('#setClear').onclick = async () => {
      if (!confirm('¿Mover a la papelera los documentos recientes? Los favoritos y los que están en carpetas se quedan. Puedes recuperarlos durante 30 días.')) return;
      for (const item of await all()) if (!item.fav && !item.folder) await toTrash(item);
      close(); list(); status('Recientes vaciados.');
    };
    if (q('#setLangs')) q('#setLangs').onclick = () => { Android.deleteLanguages(); status('Borrando idiomas descargados…'); };
    q('#setUpdate').onclick = async () => {
      const note = q('#setUpdate small');
      note.textContent = 'Buscando…';
      await checkUpdate();
      const link = $('#update');
      if (link.hidden) note.textContent = `Versión ${VERSION}: no hay una más nueva (o no hay internet).`;
      else { note.textContent = link.textContent; q('#setUpdate').onclick = () => openLink(link.href); }
    };
  }
  const openLink = url => (window.Android ? (location.href = url) : window.open(url, '_blank'));
  // el aviso de versión nueva está en la barra de escritorio: en el teléfono se muestra en el inicio
  const announce = () => {
    const link = $('#update');
    if (link.hidden || $('#mNew')) return;
    const b = Object.assign(document.createElement('button'), { type: 'button', id: 'mNew', textContent: link.textContent, onclick: () => openLink(link.href) });
    $('#mActions').before(b);
  };
  new MutationObserver(announce).observe($('#update'), { attributes: true });
  announce();

  window.onChange = () => { sync(); counter(); draft.later(); if (reading && !pages.some(p => p.id === reading.page)) stopReading(); };
  refresh();
  list();
  draft.offer();
}
window.Android?.ready();
