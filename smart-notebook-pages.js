// A folha é local: nunca se mistura ao vocabulário salvo em /api/memory.
(async function () {
  'use strict';
  const $ = id => document.getElementById('np-' + id);
  const make = (tag, cls) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    return el;
  };
  const button = (label, title, fn) => {
    const b = make('button');
    b.type = 'button';
    b.textContent = label;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.onclick = fn;
    return b;
  };
  const auth = window.Auth;
  if (!auth || !auth.ready) return;
  const user = await auth.ready().catch(() => null);
  const identity = u => u && u.id && u.role !== 'guest' && u.id !== 'guest' ? String(u.id) : '';
  const owner = identity(user);
  let locked = false;
  function lock() {
    if (locked) return;
    locked = true;
    $('blocks').replaceChildren();
    $('select').replaceChildren();
    $('title').value = '';
    $('editor').hidden = $('vocab').hidden = true;
    delete $('tabs').dataset.pane;
    $('tabs').textContent = 'A sessão mudou. Atualize a página para abrir o caderno.';
  }
  const key = 'capy:pages:v1:' + (owner ? 'user:' + owner : 'visitor');
  const check = () => {
    try {
      const current = JSON.parse(localStorage.getItem(auth.SESSION_KEY || 'capySession') || 'null');
      if (identity(current) !== owner) lock();
    } catch { if (owner) lock(); }
    return !locked;
  };
  window.addEventListener('capy:session', e => { if (identity(e.detail) !== owner) lock(); });
  window.addEventListener('storage', e => {
    if (!e.key || e.key === auth.SESSION_KEY) check();
  });
  window.addEventListener('pageshow', check);
  document.addEventListener('visibilitychange', check);
  $('tabs').hidden = false;
  if (!check()) return;
  const blank = () => ({ title:'', blocks:[{ kind:'text', text:'' }] });
  const types = { text:'Texto', note:'Post-it', task:'Tarefa', draw:'Lousa' };
  const palette = ['#2e2157','#ce256d','#087a73'];
  const tools = { pen:'Caneta', mark:'Marca-texto', erase:'Borracha', line:'Linha', arrow:'Seta', rect:'Retângulo', oval:'Elipse' };
  let book = { index:0, pages:[blank()] }, last = null, storage, blocked = false;
  const current = () => book.pages[book.index];
  const announce = (text, error = false) => {
    $('save').dataset.error = String(error);
    $('save').textContent = text;
  };
  $('storage').textContent = owner
    ? 'Páginas salvas apenas neste navegador, sem sincronização. Evite usar um aparelho compartilhado.'
    : 'Como visitante, suas páginas duram só até fechar esta aba. Não há sincronização.';
  try {
    storage = owner ? localStorage : sessionStorage;
    last = storage.getItem(key);
    if (last !== null) {
      const data = JSON.parse(last);
      const valid = data && Array.isArray(data.pages) && data.pages.length &&
        Number.isInteger(data.index) && data.pages[data.index] &&
        data.pages.every(p => p && typeof p.title === 'string' && Array.isArray(p.blocks) &&
          p.blocks.every(b => b && Object.hasOwn(types, b.kind) &&
            (b.kind === 'draw' ? Array.isArray(b.lines) && b.lines.every(l => l &&
              Object.hasOwn(tools, l.mode) && palette.includes(l.color) &&
              Array.isArray(l.points) && l.points.length && l.points.every(pt =>
                Array.isArray(pt) && pt.length === 2 && pt.every(Number.isFinite))) : typeof b.text === 'string')));
      if (!valid) throw Error('invalid');
      book = data;
    }
  } catch {
    blocked = true;
    announce('Caderno local indisponível. Alterações não serão salvas.', true);
  }
  function save() {
    if (!check() || blocked) return;
    try {
      if (storage.getItem(key) !== last) {
        announce('Outra aba alterou o caderno. Copie seu texto e recarregue antes de continuar.', true);
        blocked = true;
        return;
      }
      const next = JSON.stringify(book);
      storage.setItem(key, next);
      last = next;
      announce(owner ? '✓ Salvo neste navegador' : '✓ Salvo nesta aba');
    } catch { announce('Sem espaço para salvar. Copie suas anotações.', true); }
  }
  function resize(t) {
    t.style.height = 'auto';
    t.style.height = t.scrollHeight + 'px';
  }
  function resizeAll() { $('blocks').querySelectorAll('textarea').forEach(resize); }
  function openNotes(show) {
    if (locked) return;
    const tabs = $('tabs');
    // Position the lens immediately on first paint, including direct review links.
    if (tabs.dataset.pane) tabs.dataset.motion = 'ready';
    tabs.dataset.pane = show ? 'notes' : 'words';
    $('editor').hidden = !show;
    $('vocab').hidden = show;
    $('notes').setAttribute('aria-pressed',String(show));
    $('words').setAttribute('aria-pressed',String(!show));
    if (show) resizeAll();
  }
  function pageName(p, i) { return (i + 1) + '. ' + (p.title.trim() || 'Sem título'); }
  function drawBoard(box, block) {
    const toolbar = make('div','np-pens');
    const sel = make('select');
    sel.setAttribute('aria-label','Ferramenta de desenho');
    Object.entries(tools).forEach(([v, name]) => sel.add(new Option(name, v)));
    toolbar.append(sel);
    let color = palette[0], active = null, pointer = null;
    const redo = [];
    const swatches = palette.map((c, i) => {
      const b = button('', ['Roxo','Rosa','Verde'][i], () => {
        color = c;
        swatches.forEach(x => x.setAttribute('aria-pressed',String(x === b)));
      });
      const dot = make('span');
      dot.style.backgroundColor = c;
      b.append(dot);
      b.setAttribute('aria-pressed',String(!i));
      toolbar.append(b);
      return b;
    });
    const canvas = make('canvas','np-paper');
    canvas.width = 1200;
    canvas.height = 600;
    canvas.setAttribute('aria-label','Lousa de desenho. Arraste com o dedo ou o mouse.');
    const ctx = canvas.getContext('2d');
    const undoBtn = button('↶','Desfazer traço', () => {
      if (active || !block.lines.length) return;
      redo.push(block.lines.pop()); paint(); save();
    });
    const redoBtn = button('↷','Refazer traço', () => {
      if (active || !redo.length) return;
      block.lines.push(redo.pop()); paint(); save();
    });
    toolbar.append(undoBtn, redoBtn);
    box.append(toolbar,canvas);
    function stroke({mode,color,points}) {
      const [x,y] = points[0], [a,b] = points[points.length - 1];
      ctx.save();
      ctx.globalCompositeOperation = mode === 'erase' ? 'destination-out' : 'source-over';
      ctx.globalAlpha = mode === 'mark' ? .28 : 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = mode === 'erase' ? 48 : mode === 'mark' ? 40 : 7;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      if (mode === 'rect') ctx.rect(x,y,a-x,b-y);
      else if (mode === 'oval') ctx.ellipse((x+a)/2,(y+b)/2,Math.abs(a-x)/2,Math.abs(b-y)/2,0,0,Math.PI*2);
      else if (mode === 'arrow' || mode === 'line') {
        ctx.moveTo(x,y); ctx.lineTo(a,b);
        if (mode === 'arrow') {
          const angle = Math.atan2(b-y,a-x);
          for (const shift of [-.5,.5]) {
            ctx.moveTo(a,b);
            ctx.lineTo(a-33*Math.cos(angle+shift), b-33*Math.sin(angle+shift));
          }
        }
      } else {
        ctx.moveTo(x,y); ctx.lineTo(x+.1,y+.1);
        points.forEach(([u,v]) => ctx.lineTo(u,v));
      }
      ctx.stroke(); ctx.restore();
    }
    function paint() {
      ctx.clearRect(0,0,1200,600);
      block.lines.forEach(stroke);
      if (active) stroke(active);
      undoBtn.disabled = !block.lines.length;
      redoBtn.disabled = !redo.length;
    }
    function point(e) {
      const r = canvas.getBoundingClientRect();
      return [Math.round((e.clientX-r.left)*1200/r.width),Math.round((e.clientY-r.top)*600/r.height)];
    }
    canvas.onpointerdown = e => {
      if (active || e.button !== 0) return;
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
      active = {mode:sel.value,color,points:[point(e)]};
      paint();
    };
    canvas.onpointermove = e => {
      if (!active || pointer !== e.pointerId) return;
      if (['line','arrow','rect','oval'].includes(active.mode)) active.points.length = 1;
      active.points.push(point(e));
      paint();
    };
    function finish(e) {
      if (!active || pointer !== e.pointerId) return;
      if (e.type === 'pointerup') canvas.onpointermove(e);
      block.lines.push(active);
      redo.length = 0;
      active = null; pointer = null; paint(); save();
    }
    canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = finish;
    paint();
  }
  function render(focusIndex) {
    if (locked) return;
    const page = current();
    $('select').replaceChildren();
    book.pages.forEach((p,i) => $('select').add(new Option(pageName(p,i), String(i))));
    $('select').value = String(book.index);
    $('title').value = page.title;
    $('blocks').replaceChildren();
    const blocks = page.blocks;
    blocks.forEach((b,i) => {
      const box = make('section','np-block');
      box.dataset.kind = b.kind;
      const bar = make('div','np-bar');
      const name = make(b.kind === 'task' ? 'label' : 'span','np-kind');
      name.textContent = types[b.kind];
      bar.append(name);
      box.append(bar);
      if (b.kind === 'draw') drawBoard(box,b);
      else {
        const t = make('textarea');
        t.rows = 1;
        t.placeholder = {text:'Escreva aqui…',note:'Uma ideia para lembrar…',task:'O que praticar?'}[b.kind];
        t.setAttribute('aria-label',types[b.kind] + ' ' + (i+1));
        t.value = b.text;
        t.oninput = () => { b.text = t.value; resize(t); save(); };
        t.onfocus = t.onblur = () => resize(t);
        box.append(t);
        const style = () => {
          t.style.fontWeight = b.bold ? '800' : '500';
          t.style.fontStyle = b.italic ? 'italic' : 'normal';
          t.style.textDecoration = b.done ? 'line-through' : b.underline ? 'underline' : 'none';
          resize(t);
        };
        if (b.kind === 'task') {
          const check = make('input');
          check.type = 'checkbox';
          check.checked = !!b.done;
          check.onchange = () => { b.done = check.checked; style(); save(); };
          name.prepend(check);
        }
        for (const [prop,label,title] of [['bold','B','Negrito'],['italic','I','Itálico'],['underline','U','Sublinhado']]) {
          const toggle = button(label,title, () => {
            b[prop] = !b[prop];
            toggle.setAttribute('aria-pressed',String(b[prop]));
            style(); save();
          });
          toggle.setAttribute('aria-pressed',String(!!b[prop]));
          if (prop === 'italic') toggle.style.fontStyle = 'italic';
          if (prop === 'underline') toggle.style.textDecoration = 'underline';
          bar.append(toggle);
        }
        style();
      }
      for (const [step,symbol,title] of [[-1,'↑','Subir bloco'],[1,'↓','Descer bloco']]) {
        const move = button(symbol,title,() => {
          const to = i+step;
          if (!blocks[to]) return;
          [blocks[i],blocks[to]] = [blocks[to],blocks[i]];
          save(); render();
          $('blocks').children[to].scrollIntoView({block:'nearest'});
        });
        move.disabled = !blocks[i+step];
        bar.append(move);
      }
      bar.append(button('×','Remover bloco',() => {
        if ((b.text || b.lines?.length) && !confirm('Remover este bloco da página?')) return;
        blocks.splice(i,1); save(); render();
      }));
      $('blocks').append(box);
    });
    resizeAll();
    if (focusIndex !== undefined) {
      const target = $('blocks').children[focusIndex];
      target.querySelector('textarea')?.focus({preventScroll:true});
      target.scrollIntoView({block:'center'});
    }
  }
  $('notes').onclick = () => openNotes(true);
  $('words').onclick = () => openNotes(false);
  $('tabs').addEventListener('keydown', e => {
    if (locked || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
    e.preventDefault();
    const show = e.key === 'Home' || (e.key !== 'End' && e.target === $('words'));
    openNotes(show);
    $(show ? 'notes' : 'words').focus();
  });
  $('select').onchange = e => { book.index = Number(e.target.value); save(); render(); };
  $('title').oninput = e => {
    current().title = e.target.value;
    $('select').options[book.index].text = pageName(current(),book.index);
    save();
  };
  $('add').onclick = () => {
    book.index = book.pages.push(blank()) - 1;
    save(); render(); $('title').focus();
  };
  $('remove').onclick = () => {
    if (!confirm('Excluir esta página e todos os seus blocos?')) return;
    book.pages.splice(book.index,1);
    if (!book.pages.length) book.pages.push(blank());
    book.index = Math.min(book.index,book.pages.length-1);
    save(); render();
  };
  $('tools').querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
    const kind = b.dataset.add;
    const index = current().blocks.push(kind === 'draw' ? {kind,lines:[]} : {kind,text:''})-1;
    save(); render(index);
  });
  window.addEventListener('resize',resizeAll);
  if (document.fonts) document.fonts.ready.then(resizeAll);
  openNotes(new URLSearchParams(location.search).get('revisar') !== '1' && location.hash !== '#vocabulario');
  render();
})();
