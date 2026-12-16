/* Studio Criativos · bloco C (v3): trabalho em conjunto.
   - Multiplayer: quem está aqui (avatares), cursores ao vivo, seguir alguém, chat no cursor com "/".
   - Presença do Claude (o MCP grava nc_docs col studio_presenca id "claude").
   - A página grava a seleção atual em studio_presenca id "sel~<email>" (o MCP lê com ler_selecao).
   - Comentários com pino no slide (ferramenta C), respostas, anexo, resolver, busca, filtro e ordem.
   - Modo ver (só olhar e comentar) e Apresentar em tela cheia.
   - Exportar vídeo do carrossel (MP4 ou WebM, com transições). */
'use strict';
const CMT = 'studio_comentarios', PRES = 'studio_presenca';
const CORES_GENTE = ['#C8603A', '#7F9A6B', '#C99A2E', '#5A3A2E', '#3E7CB1', '#B5487A', '#2E8B7A', '#8A5CC2'];
const corDeGente = s => CORES_GENTE[[...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % CORES_GENTE.length];
const nomeDe = email => { const n = String(email || '?').split('@')[0].replace(/[._-]+/g, ' '); return n.charAt(0).toUpperCase() + n.slice(1); };
const quando = iso => { const s = (Date.now() - Date.parse(iso)) / 1000; if (s < 60) return 'agora'; if (s < 3600) return Math.floor(s / 60) + ' min'; if (s < 86400) return Math.floor(s / 3600) + ' h'; return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); };

/* ---------- Canal falso para o modo ?demo (várias abas do navegador conversam pelo BroadcastChannel) ---------- */
if (DEMO) {
  sb.channel = name => {
    const bc = new BroadcastChannel('sbf-' + name), ouvintes = { broadcast: {}, presence: {} }, estado = {}, eu = { key: null, meta: null };
    const disparaSync = () => (ouvintes.presence.sync || []).forEach(f => f());
    const limpa = () => { const t = Date.now(); let mudou = false; for (const k in estado) if (t - estado[k].t > 7000) { delete estado[k]; mudou = true; } if (mudou) disparaSync(); };
    bc.onmessage = ({ data: m }) => {
      if (m.tipo === 'b') (ouvintes.broadcast[m.event] || []).forEach(f => f({ payload: m.payload }));
      if (m.tipo === 'p') { const novo = !estado[m.key]; estado[m.key] = { meta: m.meta, t: Date.now() }; if (novo || m.mudou) disparaSync(); if (m.pergunta && eu.key) bc.postMessage({ tipo: 'p', key: eu.key, meta: eu.meta }); }
      if (m.tipo === 'x') { delete estado[m.key]; disparaSync(); }
    };
    let bat;
    const ch = {
      on(tipo, filtro, cb) { if (tipo === 'broadcast') (ouvintes.broadcast[filtro.event] = ouvintes.broadcast[filtro.event] || []).push(cb); if (tipo === 'presence') (ouvintes.presence[filtro.event] = ouvintes.presence[filtro.event] || []).push(cb); return ch; },
      subscribe(cb) { setTimeout(() => cb && cb('SUBSCRIBED'), 30); bat = setInterval(() => { if (eu.key) bc.postMessage({ tipo: 'p', key: eu.key, meta: eu.meta }); limpa(); }, 2500); addEventListener('pagehide', () => eu.key && bc.postMessage({ tipo: 'x', key: eu.key })); return ch; },
      async track(meta) { const k = ch._key || 'anon'; eu.key = k; eu.meta = meta; bc.postMessage({ tipo: 'p', key: k, meta, mudou: true, pergunta: true }); return 'ok'; },
      async send(m) { bc.postMessage({ tipo: 'b', event: m.event, payload: m.payload }); return 'ok'; },
      presenceState() { const o = {}; for (const k in estado) o[k] = [estado[k].meta]; if (eu.key) o[eu.key] = [eu.meta]; return o; },
      unsubscribe() { clearInterval(bat); bc.close(); },
    };
    return ch;
  };
}

/* ================= Multiplayer ================= */
const junto = { ch: null, gente: {}, cursores: {}, seguindo: null, eu: null, ultimoEnvio: 0, meuCursor: null, chat: null, claude: null };
function meuMeta() { return { email: st.user.email, nome: nomeDe(st.user.email), cor: corDeGente(st.user.email), carId: st.carId, titulo: st.car?.titulo || '', slide: st.sel?.i ?? st.ultimoI ?? 0, em: Date.now() }; }
function entrarCanal() {
  if (junto.ch) return;
  const email = st.user.email;
  const ch = DEMO ? sb.channel('studio-junto') : sb.channel('studio-junto', { config: { presence: { key: email }, broadcast: { self: false } } });
  if (DEMO) ch._key = email + '#' + Math.random().toString(36).slice(2, 6);
  junto.eu = DEMO ? ch._key : email; junto.ch = ch;
  ch.on('presence', { event: 'sync' }, () => { junto.gente = ch.presenceState(); desenharGente(); })
    .on('broadcast', { event: 'cursor' }, ({ payload: p }) => cursorRemoto(p))
    .on('broadcast', { event: 'slide' }, ({ payload: p }) => slideRemoto(p))
    .on('broadcast', { event: 'chat' }, ({ payload: p }) => { const c = junto.cursores[p.k]; if (c) { c.chat = p.texto; c.chatAte = Date.now() + (p.fim ? 5000 : 60000); desenharCursor(p.k); } })
    .on('broadcast', { event: 'coment' }, ({ payload: p }) => { if (p.carId === st.carId) carregarComentarios(); })
    .on('broadcast', { event: 'onde' }, ({ payload: p }) => { const g = junto.gente[p.k]; if (g && g[0]) { Object.assign(g[0], p); desenharGente(); seguir(p.k, true); } })
    .subscribe(async s => { if (s === 'SUBSCRIBED') await ch.track(meuMeta()); });
  setInterval(() => { if (!DEMO) return; junto.gente = ch.presenceState(); desenharGente(); }, 3000);
}
let tOnde;
function avisarOnde() {
  if (!junto.ch) return; clearTimeout(tOnde);
  tOnde = setTimeout(() => { const m = meuMeta(); junto.ch.track(m); junto.ch.send({ type: 'broadcast', event: 'onde', payload: { k: junto.eu, carId: m.carId, titulo: m.titulo, slide: m.slide } }); }, 250);
}
function pessoas() {
  const lista = [];
  for (const [k, metas] of Object.entries(junto.gente || {})) { const m = metas && metas[metas.length - 1]; if (m && k !== junto.eu) lista.push({ k, ...m }); }
  return lista;
}
function desenharGente() {
  const el = $('#pessoas'); if (!el) return;
  const gente = pessoas(), aqui = gente.filter(g => g.carId === st.carId), fora = gente.filter(g => g.carId !== st.carId);
  const cl = junto.claude && Date.now() - Date.parse(junto.claude.em) < 3 * 60e3 ? junto.claude : null;
  const bola = (g, extra = '') => `<button class="gente ${junto.seguindo === g.k ? 'seguindo' : ''} ${extra}" data-k="${esc(g.k)}" style="--c:${g.cor}" title="${esc(g.nome)}${g.carId === st.carId ? ' · slide ' + ((g.slide || 0) + 1) : ' · em “' + esc(g.titulo || 'outro carrossel') + '”'} — clique para seguir">${esc(g.nome[0])}</button>`;
  el.innerHTML = aqui.map(g => bola(g)).join('') + fora.map(g => bola(g, 'longe')).join('')
    + (cl ? `<span class="gente claude ${cl.carId === st.carId ? '' : 'longe'}" style="--c:#D97757" title="Claude ${esc(cl.acao || 'está mexendo')}${cl.carId === st.carId ? '' : ' em outro carrossel'}">✦</span>` : '');
  // bolinhas na lista de carrosséis
  document.querySelectorAll('.item-car .quem').forEach(x => x.remove());
  const porCar = {}; gente.forEach(g => (porCar[g.carId] = porCar[g.carId] || []).push(g)); if (cl) (porCar[cl.carId] = porCar[cl.carId] || []).push({ cor: '#D97757', nome: 'Claude' });
  for (const [id, gs] of Object.entries(porCar)) { const b = document.querySelector(`.item-car[data-id="${CSS.escape(id || '')}"]`); if (b) { const s = document.createElement('span'); s.className = 'quem'; s.innerHTML = gs.slice(0, 4).map(g => `<i style="background:${g.cor}" title="${esc(g.nome)}"></i>`).join(''); b.append(s); } }
  // cursores de quem saiu somem
  for (const k of Object.keys(junto.cursores)) if (!junto.gente[k]) { tirarCursor(k); delete junto.cursores[k]; }
}
async function seguir(k, soAtualiza) {
  if (!soAtualiza) junto.seguindo = junto.seguindo === k ? null : k;
  if (junto.seguindo !== k) { desenharGente(); return; }
  const g = (junto.gente[k] || [])[0]; if (!g) return;
  if (!soAtualiza) toast(`Seguindo ${esc(g.nome)} — mexa na tela para parar.`);
  if (g.carId && g.carId !== st.carId && st.lista[g.carId]) await abrir(g.carId);
  const card = document.querySelector(`.card[data-i="${g.slide || 0}"]`); card?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  desenharGente();
}
function pararDeSeguir() { if (junto.seguindo) { junto.seguindo = null; desenharGente(); } }

/* Cursores: coordenadas em px do slide (o iframe já está na escala do slide). */
function camadaJunto(i) {
  const d = doc(i); if (!d || !d.body) return null;
  let o = d.getElementById('__junto');
  if (!o) { o = d.createElement('div'); o.id = '__junto'; o.className = '__ov'; d.body.append(o); }
  return o;
}
function cursorRemoto(p) {
  if (p.carId !== st.carId) { if (junto.cursores[p.k]) { tirarCursor(p.k); delete junto.cursores[p.k]; } return; }
  const c = junto.cursores[p.k] = Object.assign(junto.cursores[p.k] || {}, p);
  desenharCursor(p.k);
  if (junto.seguindo === p.k && p.i >= 0) { const card = document.querySelector(`.card[data-i="${p.i}"]`); if (card && !card.dataset.visto) { card.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' }); } }
  void c;
}
function tirarCursor(k) { st.frames.forEach(f => f?.contentDocument?.querySelector(`.__cursor[data-k="${CSS.escape(k)}"]`)?.remove()); }
function desenharCursor(k) {
  const c = junto.cursores[k]; if (!c) return;
  tirarCursor(k); if (c.i == null || c.i < 0) return;
  const o = camadaJunto(c.i); if (!o) return;
  const g = (junto.gente[k] || [])[0] || {}, cor = g.cor || corDeGente(k), z = st.zoom;
  const d = o.ownerDocument.createElement('div'); d.className = '__cursor'; d.dataset.k = k;
  const chat = c.chat && Date.now() < (c.chatAte || 0) ? `<span class="__cchat">${esc(c.chat)}</span>` : '';
  d.style.cssText = `position:absolute;left:${c.x}px;top:${c.y}px;pointer-events:none;transform:scale(${1 / z});transform-origin:0 0;z-index:2147483647;font:600 12px/1.2 system-ui,sans-serif`;
  d.innerHTML = `<svg width="18" height="22" viewBox="0 0 18 22" style="display:block;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35))"><path d="M1 1l15 9-7 1.5L5.5 20z" fill="${cor}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>
    <span style="position:absolute;left:14px;top:18px;background:${cor};color:#fff;padding:3px 8px;border-radius:10px;white-space:nowrap;max-width:260px;overflow:hidden;text-overflow:ellipsis">${esc(g.nome || 'Alguém')}${chat ? ': ' + chat : ''}</span>`;
  o.append(d);
}
setInterval(() => { for (const [k, c] of Object.entries(junto.cursores)) if (c.chat && Date.now() > (c.chatAte || 0)) { c.chat = ''; desenharCursor(k); } }, 1000);
function enviarCursor(i, x, y) {
  junto.meuCursor = { i, x, y };
  if (!junto.ch || Date.now() - junto.ultimoEnvio < 45) return; junto.ultimoEnvio = Date.now();
  junto.ch.send({ type: 'broadcast', event: 'cursor', payload: { k: junto.eu, carId: st.carId, i, x: Math.round(x), y: Math.round(y) } });
}
/* Chat no cursor: "/" abre, Enter ou Esc fecha. */
function abrirChat() {
  if (junto.chat) return;
  const box = document.createElement('div'); box.className = 'chat-cursor';
  const fr = junto.meuCursor && st.frames[junto.meuCursor.i];
  if (fr) { const R = fr.getBoundingClientRect(); box.style.left = Math.min(innerWidth - 280, R.left + junto.meuCursor.x * st.zoom + 16) + 'px'; box.style.top = (R.top + junto.meuCursor.y * st.zoom + 16) + 'px'; }
  else { box.style.left = '45%'; box.style.top = '45%'; }
  box.style.setProperty('--c', corDeGente(st.user.email));
  box.innerHTML = `<input maxlength="120" placeholder="Diga algo… (Enter envia)" aria-label="Chat no cursor">`;
  document.body.append(box); junto.chat = box;
  const inp = box.querySelector('input'); inp.focus();
  const manda = fim => junto.ch?.send({ type: 'broadcast', event: 'chat', payload: { k: junto.eu, texto: inp.value, fim } });
  inp.oninput = () => manda(false);
  inp.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter' || ev.key === 'Escape') { manda(true); box.remove(); junto.chat = null; } };
  inp.onblur = () => setTimeout(() => { if (junto.chat === box) { manda(true); box.remove(); junto.chat = null; } }, 150);
}

/* Presença do Claude e seleção para o MCP */
async function lerClaude() {
  const { data } = await sb.from('nc_docs').select('id,data').eq('col', PRES).eq('id', 'claude');
  junto.claude = data && data[0] ? data[0].data : null; desenharGente();
}
let tSel;
function gravarSelecao() {
  clearTimeout(tSel);
  tSel = setTimeout(() => {
    if (!st.user || !st.car) return;
    const els = selEls(), i = st.sel?.i;
    const info = els.map(el => ({ tag: el.tagName.toLowerCase(), classe: el.getAttribute('class') || '', nome: el.dataset?.nome || '', texto: (el.textContent || '').trim().slice(0, 200), caminho: caminhoDe(el, i), html: limparClone(el.cloneNode(true)).outerHTML.slice(0, 4000) }));
    sb.from('nc_docs').upsert({ col: PRES, id: 'sel~' + st.user.email, data: { email: st.user.email, carId: st.carId, titulo: st.car.titulo || '', slide: i ?? null, slideId: i != null ? st.car.slides[i]?.id : null, selecionados: info, em: new Date().toISOString() } });
  }, 1200);
}
function caminhoDe(el, i) {
  const r = raiz(i); if (!r || !el) return ''; if (el === r) return '.slide';
  const partes = []; for (let x = el; x && x !== r; x = x.parentElement) { const p = x.parentElement; partes.unshift(`${x.tagName.toLowerCase()}:nth-child(${[...p.children].indexOf(x) + 1})`); }
  return '.slide > ' + partes.join(' > ');
}

/* ================= Comentários ================= */
const com = { itens: [], filtro: 'abertos', ordem: 'recentes', busca: '', aberto: null, mostrar: true };
async function carregarComentarios() {
  if (!st.carId) { com.itens = []; return desenharComentarios(); }
  const id = st.carId;
  const { data } = await sb.from('nc_docs').select('id,data').eq('col', CMT).like('id', id + '~%');
  if (id !== st.carId) return;
  com.itens = (data || []).map(r => ({ id: r.id, ...r.data })).filter(c => !c.apagado);
  desenharComentarios(); desenharPinos();
}
async function gravarComentario(c) {
  const { id, ...dados } = c;
  const { error } = await sb.from('nc_docs').upsert({ col: CMT, id, data: dados });
  if (error) { toast('Não deu para salvar o comentário: ' + error.message); return false; }
  junto.ch?.send({ type: 'broadcast', event: 'coment', payload: { carId: st.carId } });
  return true;
}
const slideIdx = c => st.car ? st.car.slides.findIndex(s => s.id === c.slideId) : -1;
function desenharPinos() {
  st.frames.forEach((f, i) => { const o = camadaJunto(i); if (o) o.querySelectorAll('.__pino').forEach(p => p.remove()); });
  if (!st.car || !com.mostrar) return;
  com.itens.forEach((c, n) => {
    const i = slideIdx(c); if (i < 0 || (c.resolvido && com.aberto !== c.id)) return;
    const o = camadaJunto(i); if (!o) return;
    const p = o.ownerDocument.createElement('button'); p.className = '__pino'; p.dataset.cid = c.id;
    const cor = c.resolvido ? '#9CAF88' : corDeGente(c.autor);
    p.style.cssText = `position:absolute;left:${c.x}px;top:${c.y}px;transform:translate(0,-100%) scale(${1 / st.zoom});transform-origin:0 100%;pointer-events:auto;cursor:pointer;border:2px solid #fff;background:${cor};color:#fff;width:30px;height:30px;border-radius:50% 50% 50% 0;font:800 13px system-ui;box-shadow:0 2px 8px rgba(0,0,0,.3)${com.aberto === c.id ? ';outline:3px solid #C99A2E' : ''}`;
    p.textContent = (c.respostas || []).length ? (c.respostas.length + 1) : nomeDe(c.autor)[0];
    p.title = `${nomeDe(c.autor)}: ${c.texto}`;
    p.onpointerdown = ev => { ev.stopPropagation(); ev.preventDefault(); abrirComentario(c.id); };
    o.append(p);
  });
}
function filtrados() {
  const q = com.busca.toLowerCase();
  const meu = c => c.autor === st.user.email || (c.respostas || []).some(r => r.autor === st.user.email);
  let l = com.itens.filter(c => com.filtro === 'todos' || (com.filtro === 'abertos' && !c.resolvido) || (com.filtro === 'resolvidos' && c.resolvido) || (com.filtro === 'meus' && meu(c)));
  if (q) l = l.filter(c => [c.texto, c.autor, ...(c.respostas || []).map(r => r.texto + ' ' + r.autor)].join(' ').toLowerCase().includes(q));
  const k = { recentes: (a, b) => (b.em || '').localeCompare(a.em || ''), antigos: (a, b) => (a.em || '').localeCompare(b.em || ''), slide: (a, b) => slideIdx(a) - slideIdx(b) || a.y - b.y }[com.ordem];
  return l.sort(k);
}
function htmlAnexo(a) { if (!a) return ''; const u = st.midia[a]; return u ? `<img class="com-anexo" src="${u}" alt="anexo">` : `<span class="dica">📎 imagem</span>`; }
function desenharComentarios() {
  const n = com.itens.filter(c => !c.resolvido).length, b = $('#nCom'); if (b) { b.hidden = !n; b.textContent = n; }
  const p = $('#abaComentarios'); if (!p || p.hidden) return;
  if (!st.car) { p.innerHTML = '<p class="dica">Abra um carrossel para ver os comentários.</p>'; return; }
  const l = filtrados();
  const opt = (v, t, at) => `<option value="${v}" ${at === v ? 'selected' : ''}>${t}</option>`;
  p.innerHTML = `<div class="sec"><span class="sec-t terracota">Comentários</span>
    <p class="dica">Aperte <b>C</b> (ou 💬 na barra) e clique no slide para comentar. <label style="display:inline-flex;gap:4px;align-items:center"><input type="checkbox" id="cmMostrar" ${com.mostrar ? 'checked' : ''}> mostrar pinos</label></p>
    <input class="cm-busca" id="cmBusca" placeholder="Buscar nos comentários…" value="${esc(com.busca)}">
    <div class="linha" style="gap:6px"><select id="cmFiltro">${opt('abertos', 'Abertos', com.filtro)}${opt('resolvidos', 'Resolvidos', com.filtro)}${opt('meus', 'Meus', com.filtro)}${opt('todos', 'Todos', com.filtro)}</select>
    <select id="cmOrdem">${opt('recentes', 'Mais recentes', com.ordem)}${opt('antigos', 'Mais antigos', com.ordem)}${opt('slide', 'Por slide', com.ordem)}</select></div></div>
    <div id="cmLista">${l.map(c => {
      const i = slideIdx(c), ab = com.aberto === c.id;
      return `<div class="com-cartao ${ab ? 'aberto' : ''} ${c.resolvido ? 'resolvido' : ''}" data-cid="${esc(c.id)}">
        <div class="com-cab"><i style="background:${corDeGente(c.autor)}">${esc(nomeDe(c.autor)[0])}</i><b>${esc(nomeDe(c.autor))}</b><span>${quando(c.em)} · ${i >= 0 ? 'slide ' + (i + 1) : 'slide apagado'}</span></div>
        <p>${esc(c.texto)}</p>${htmlAnexo(c.anexo)}
        ${ab ? (c.respostas || []).map((r, k) => `<div class="com-resp"><div class="com-cab"><i style="background:${corDeGente(r.autor)}">${esc(nomeDe(r.autor)[0])}</i><b>${esc(nomeDe(r.autor))}</b><span>${quando(r.em)}</span>${r.autor === st.user.email ? `<button class="mini-x" data-del-resp="${k}" title="Apagar resposta">×</button>` : ''}</div><p>${esc(r.texto)}</p>${htmlAnexo(r.anexo)}</div>`).join('') + `
          <textarea class="com-txt" id="cmResp" placeholder="Responder…" rows="2"></textarea>
          <div class="grupo-btn"><button class="btn terracota" data-resp="1">Responder</button><button class="btn claro" data-anexo="1" title="Anexar imagem">📎</button>
          <button class="btn claro" data-resolver="1">${c.resolvido ? '↺ Reabrir' : '✓ Resolver'}</button>${c.autor === st.user.email ? '<button class="btn claro" data-apagar="1">🗑</button>' : ''}</div>`
        : ((c.respostas || []).length ? `<span class="dica">${c.respostas.length} resposta${c.respostas.length > 1 ? 's' : ''}</span>` : '')}
      </div>`;
    }).join('') || `<p class="dica">${com.itens.length ? 'Nada com esse filtro.' : 'Nenhum comentário ainda.'}</p>`}</div>`;
  $('#cmMostrar').onchange = ev => { com.mostrar = ev.target.checked; desenharPinos(); };
  $('#cmBusca').oninput = ev => { com.busca = ev.target.value; const pos = ev.target.selectionStart; desenharComentarios(); const b = $('#cmBusca'); b.focus(); b.setSelectionRange(pos, pos); };
  $('#cmFiltro').onchange = ev => { com.filtro = ev.target.value; desenharComentarios(); };
  $('#cmOrdem').onchange = ev => { com.ordem = ev.target.value; desenharComentarios(); };
}
function abrirComentario(id) {
  com.aberto = com.aberto === id ? null : id;
  const c = com.itens.find(x => x.id === id);
  if (c && com.aberto) { const i = slideIdx(c); document.querySelector(`.card[data-i="${i}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); }
  const aba = document.querySelector('.aba[data-aba="comentarios"]'); if (aba && !aba.classList.contains('ativa')) aba.click(); else desenharComentarios();
  desenharPinos();
  setTimeout(() => { document.querySelector(`.com-cartao[data-cid="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' }); $('#cmResp')?.focus(); }, 60);
}
function novoComentario(i, x, y) {
  const fr = st.frames[i]; if (!fr) return;
  const R = fr.getBoundingClientRect(), box = document.createElement('div'); box.className = 'com-novo';
  box.style.left = Math.min(innerWidth - 300, R.left + x * st.zoom + 12) + 'px'; box.style.top = Math.min(innerHeight - 180, R.top + y * st.zoom) + 'px';
  box.innerHTML = `<textarea rows="3" placeholder="Escreva o comentário… (Ctrl+Enter envia)"></textarea><div class="grupo-btn"><button class="btn terracota" data-ok>Comentar</button><button class="btn claro" data-anexo title="Anexar imagem">📎</button><button class="btn claro" data-nao>Cancelar</button></div><div class="com-anexo-prev"></div>`;
  document.body.append(box);
  // pino provisório
  const o = camadaJunto(i), pv = o.ownerDocument.createElement('div'); pv.className = '__pino';
  pv.style.cssText = `position:absolute;left:${x}px;top:${y}px;transform:translate(0,-100%) scale(${1 / st.zoom});transform-origin:0 100%;width:30px;height:30px;border-radius:50% 50% 50% 0;background:${corDeGente(st.user.email)};border:2px solid #fff;opacity:.85`;
  o.append(pv);
  let anexo = null;
  const ta = box.querySelector('textarea'); ta.focus();
  const fechar = () => { box.remove(); pv.remove(); };
  const enviar = async () => {
    const t = ta.value.trim(); if (!t && !anexo) return ta.focus();
    const c = { id: st.carId + '~' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), carId: st.carId, slideId: st.car.slides[i].id, x: Math.round(x), y: Math.round(y), texto: t, autor: st.user.email, em: new Date().toISOString(), resolvido: false, respostas: [], anexo };
    fechar(); com.itens.push(c); com.aberto = c.id; desenharPinos(); desenharComentarios();
    if (await gravarComentario(c)) { toast('Comentário salvo ✓'); abrirComentario(c.id); com.aberto = c.id; desenharComentarios(); desenharPinos(); }
  };
  box.querySelector('[data-ok]').onclick = enviar; box.querySelector('[data-nao]').onclick = fechar;
  box.querySelector('[data-anexo]').onclick = () => pegarImagem(id => { anexo = id; box.querySelector('.com-anexo-prev').innerHTML = htmlAnexo(id); });
  ta.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) enviar(); if (ev.key === 'Escape') fechar(); };
}
function pegarImagem(cb) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => { const id = await guardarFoto(inp.files[0]); if (id) { await garantirMidia('midia:' + id); cb(id); } };
  inp.click();
}
async function acaoComentario(b) {
  const cart = b.closest('.com-cartao'); if (!cart) return; const c = com.itens.find(x => x.id === cart.dataset.cid); if (!c) return;
  if (b.dataset.resp) {
    const t = $('#cmResp').value.trim(); if (!t && !com.anexoResp) return;
    (c.respostas = c.respostas || []).push({ autor: st.user.email, texto: t, em: new Date().toISOString(), anexo: com.anexoResp || null }); com.anexoResp = null;
    desenharComentarios(); desenharPinos(); await gravarComentario(c); setTimeout(() => $('#cmResp')?.focus(), 30);
  } else if (b.dataset.anexo) pegarImagem(id => { com.anexoResp = id; b.textContent = '📎✓'; b.title = 'Imagem anexada à resposta'; });
  else if (b.dataset.resolver) { c.resolvido = !c.resolvido; c.resolvidoPor = st.user.email; if (c.resolvido) com.aberto = null; desenharComentarios(); desenharPinos(); await gravarComentario(c); toast(c.resolvido ? 'Resolvido ✓' : 'Reaberto'); }
  else if (b.dataset.apagar) { if (!confirm('Apagar este comentário e as respostas?')) return; c.apagado = true; com.itens = com.itens.filter(x => x !== c); com.aberto = null; desenharComentarios(); desenharPinos(); await gravarComentario({ ...c }); }
  else if (b.dataset.delResp != null) { c.respostas.splice(+b.dataset.delResp, 1); desenharComentarios(); desenharPinos(); await gravarComentario(c); }
}
window.ferramentasExtras.comentario = (ev, i) => { ev.preventDefault(); novoComentario(i, ev.clientX, ev.clientY); ferramenta('sel'); };

/* ================= Modo ver e Apresentar ================= */
let modoVer = false;
function alternarVer(forcar) {
  modoVer = forcar ?? !modoVer;
  document.body.classList.toggle('modo-ver', modoVer);
  $('#bVer').classList.toggle('ativo', modoVer); $('#bVer').textContent = modoVer ? '✎ Editar' : '👁 Ver';
  if (modoVer) { if (st.editando) terminarEdicao(); selecionar(0, null); ferramenta('sel'); const a = document.querySelector('.aba[data-aba="comentarios"]'); a?.click(); toast('Modo ver: dá para olhar, apresentar e comentar (C). Nada muda nos slides.'); }
}
function apresentar(de = 0) {
  if (!st.car) return; if (st.editando) terminarEdicao();
  const [w, h] = dims(), n = st.car.slides.length; let k = Math.max(0, Math.min(n - 1, de));
  const ov = document.createElement('div'); ov.className = 'apresentar';
  ov.innerHTML = `<div class="ap-palco"></div><div class="ap-barra"><button data-ap="-1" aria-label="Anterior">‹</button><span class="ap-n"></span><button data-ap="1" aria-label="Próximo">›</button><button data-ap="x" aria-label="Sair">✕</button></div>`;
  document.body.append(ov);
  const palco = ov.querySelector('.ap-palco');
  const mostra = () => {
    const esc_ = Math.min(innerWidth / w, (innerHeight - 70) / h) * .96;
    palco.innerHTML = `<div style="width:${w * esc_}px;height:${h * esc_}px;overflow:hidden;border-radius:8px;box-shadow:0 20px 60px rgba(0,0,0,.5)"><iframe tabindex="-1" style="width:${w}px;height:${h}px;border:0;transform:scale(${esc_});transform-origin:0 0;pointer-events:none"></iframe></div>`;
    palco.querySelector('iframe').srcdoc = docSlide(st.car.slides[k].html, st.car, false);
    ov.querySelector('.ap-n').textContent = `${k + 1} / ${n}`;
  };
  const sair = () => { ov.remove(); removeEventListener('keydown', tec, true); removeEventListener('resize', mostra); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  const ir = d => { k = Math.max(0, Math.min(n - 1, k + d)); mostra(); };
  const tec = ev => { ev.stopPropagation(); if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(ev.key)) { ev.preventDefault(); ir(1); } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(ev.key)) { ev.preventDefault(); ir(-1); } else if (ev.key === 'Escape') sair(); else if (ev.key === 'Home') { k = 0; mostra(); } else if (ev.key === 'End') { k = n - 1; mostra(); } };
  ov.onclick = ev => { const b = ev.target.closest('[data-ap]'); if (b) { if (b.dataset.ap === 'x') sair(); else ir(+b.dataset.ap); } else if (ev.target === ov || ev.target === palco) ir(ev.clientX < innerWidth / 3 ? -1 : 1); };
  addEventListener('keydown', tec, true); addEventListener('resize', mostra);
  document.addEventListener('fullscreenchange', function f() { if (!document.fullscreenElement && ov.isConnected) { document.removeEventListener('fullscreenchange', f); } });
  ov.requestFullscreen?.().catch(() => {}); mostra();
}

/* ================= Exportar vídeo ================= */
function mimeVideo(pref) {
  const mp4 = ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4'], webm = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  const lista = pref === 'webm' ? [...webm, ...mp4] : [...mp4, ...webm];
  return lista.find(m => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || '';
}
async function exportarVideo({ dur = 3, trans = 'fade', formato = 'mp4', indices } = {}) {
  if (!st.car) return; if (st.editando) terminarEdicao();
  if (!window.MediaRecorder) return toast('Este navegador não grava vídeo. Use o Chrome ou o Edge.');
  const [w, h] = dims(), W = w % 2 ? w + 1 : w, H = h % 2 ? h + 1 : h;
  indices = indices || [...Array(st.car.slides.length).keys()];
  const imgs = [];
  for (let k = 0; k < indices.length; k++) { toast(`Vídeo: preparando slide ${k + 1} de ${indices.length}…`); imgs.push(await createImageBitmap(await imagemDoSlide(indices[k], 'jpg', 1))); }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const mime = mimeVideo(formato), ext = mime.includes('mp4') ? 'mp4' : 'webm';
  const stream = cv.captureStream(30), rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8e6 }), partes = [];
  rec.ondataavailable = e => e.data.size && partes.push(e.data);
  const T = .5, total = imgs.length * dur;
  const desenha = (im, alfa = 1, dx = 0, esc_ = 1) => { g.globalAlpha = alfa; const ww = W * esc_, hh = H * esc_; g.drawImage(im, (W - ww) / 2 + dx, (H - hh) / 2, ww, hh); g.globalAlpha = 1; };
  const quadro = t => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const k = Math.min(imgs.length - 1, Math.floor(t / dur)), lt = t - k * dur, im = imgs[k], prox = imgs[k + 1];
    const kb = trans === 'zoom' ? 1 + .06 * (lt / dur) : 1;
    desenha(im, 1, 0, kb);
    if (prox && lt > dur - T && trans !== 'corte') {
      const p = (lt - (dur - T)) / T, e = p * p * (3 - 2 * p);
      if (trans === 'fade' || trans === 'zoom') desenha(prox, e);
      else if (trans === 'deslizar') { g.fillRect(0, 0, W, H); desenha(im, 1, -W * e); desenha(prox, 1, W * (1 - e)); }
    }
  };
  return new Promise(ok => {
    rec.onstop = () => { const b = new Blob(partes, { type: mime.split(';')[0] }); const base = (st.car.titulo || 'carrossel').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').toLowerCase(); baixarBlob(b, `${base}.${ext}`); toast(`Vídeo ${ext.toUpperCase()} baixado ✓ (${Math.round(total)} s)`); ok(b); };
    rec.start(250); const t0 = performance.now();
    const passo = () => { const t = (performance.now() - t0) / 1000; quadro(Math.min(t, total - .001)); toast(`Gravando o vídeo… ${Math.min(100, Math.round(t / total * 100))}% (deixe esta aba aberta)`); if (t < total) setTimeout(passo, 1000 / 30); else setTimeout(() => rec.stop(), 120); };
    passo();
  });
}
const _menuBaixar = menuBaixar;
menuBaixar = function () {
  _menuBaixar(); if (!st.car) return;
  const ir = $('#bxIr'); if (!ir) return;
  const d = document.createElement('div');
  const op = (v, b, t, at) => `<button class="opcao ${at ? 'ativa' : ''}" data-v="${v}"><b>${b}</b>${t}</button>`;
  const temMp4 = !!(window.MediaRecorder && ['video/mp4;codecs=avc1.42E01E', 'video/mp4'].some(m => MediaRecorder.isTypeSupported(m)));
  d.innerHTML = `<h3 style="margin:22px 0 8px">Vídeo do carrossel</h3><p class="dica">Os slides viram um vídeo (Reels, Stories, apresentação). Grava em tempo real: ${st.car.slides.length} slides × segundos.</p>
    <div class="f">Tempo por slide<div class="opcoes" id="vdDur">${op(2, '2 s', 'rápido')}${op(3, '3 s', 'padrão', 1)}${op(4, '4 s', 'calmo')}${op(6, '6 s', 'para ler')}</div></div>
    <div class="f">Transição<div class="opcoes" id="vdTr">${op('fade', 'Esmaecer', 'suave', 1)}${op('deslizar', 'Deslizar', 'tipo carrossel')}${op('zoom', 'Zoom', 'leve aproximação')}${op('corte', 'Corte', 'seco')}</div></div>
    <div class="f">Formato<div class="opcoes" id="vdFmt">${op('mp4', 'MP4', temMp4 ? 'Instagram, WhatsApp' : 'não disponível aqui', temMp4)}${op('webm', 'WebM', 'navegador, leve', !temMp4)}</div></div>
    <button class="btn mostarda" id="vdIr">🎬 Gerar vídeo</button>`;
  ir.after(d);
  let dur = 3, trans = 'fade', formato = temMp4 ? 'mp4' : 'webm';
  const marcar = (sel, cb) => $(sel).onclick = ev => { const b = ev.target.closest('.opcao'); if (!b) return; $(sel).querySelectorAll('.opcao').forEach(x => x.classList.toggle('ativa', x === b)); cb(b.dataset.v); };
  marcar('#vdDur', v => dur = +v); marcar('#vdTr', v => trans = v); marcar('#vdFmt', v => formato = v);
  $('#vdIr').onclick = () => { fecharModal(); exportarVideo({ dur, trans, formato }).catch(e => toast('Não deu para gerar o vídeo: ' + e.message)); };
};

/* ================= Ganchos ================= */
ganchosFrame.push((fr, i) => {
  const d = fr.contentDocument;
  d.addEventListener('pointermove', ev => enviarCursor(i, ev.clientX, ev.clientY));
  d.addEventListener('pointerleave', () => { if (junto.ch) junto.ch.send({ type: 'broadcast', event: 'cursor', payload: { k: junto.eu, carId: st.carId, i: -1, x: 0, y: 0 } }); });
  d.addEventListener('pointerdown', ev => {
    pararDeSeguir();
    if (modoVer && st.ferramenta !== 'comentario' && !(ev.target.closest && ev.target.closest('.__pino'))) { ev.stopImmediatePropagation(); ev.preventDefault(); }
  }, true);
  d.addEventListener('dblclick', ev => { if (modoVer) { ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
  d.addEventListener('keydown', ev => { if (ev.key === '/' && !st.editando && !junto.chat) { ev.preventDefault(); ev.stopImmediatePropagation(); abrirChat(); } }, true);
  setTimeout(() => { desenharPinos(); for (const k of Object.keys(junto.cursores)) desenharCursor(k); }, 50);
});
const _limparCloneJ = limparClone;
limparClone = function (c) { c.querySelectorAll('#__junto').forEach(x => x.remove()); return _limparCloneJ(c); };
const _selecionarJ = selecionar;
selecionar = function (i, el, manter) { _selecionarJ(i, el, manter); gravarSelecao(); avisarOnde(); };
const _abrirJ = abrir;
abrir = async function (id) { await _abrirJ(id); com.aberto = null; avisarOnde(); carregarComentarios(); desenharGente(); };
const _teclasJ = teclas;
teclas = function (ev) {
  const t = ev.target?.tagName;
  if (ev.key === '/' && !st.editando && !junto.chat && !['INPUT', 'TEXTAREA', 'SELECT'].includes(t) && !ev.target?.isContentEditable) { ev.preventDefault(); return abrirChat(); }
  if (modoVer && !st.editando && !['INPUT', 'TEXTAREA', 'SELECT'].includes(t)) {
    const k = ev.key.toLowerCase();
    if (ev.ctrlKey || ev.metaKey || ['delete', 'backspace', 'enter', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k) || ('trolapbgh'.includes(k) && k.length === 1)) return;
  }
  return _teclasJ(ev);
};
const _desenharListaJ = desenharLista;
desenharLista = function () { _desenharListaJ(); if (junto.ch) desenharGente(); };
const _mudarZoomJ = mudarZoom;
mudarZoom = function (f) { _mudarZoomJ(f); };
window.aoAba = aba => { if (aba === 'comentarios') desenharComentarios(); };
const _aoIniciar = window.aoIniciar;
window.aoIniciar = function () {
  _aoIniciar?.();
  entrarCanal(); lerClaude(); carregarComentarios();
  if (!DEMO) sb.channel('studio-junto-db').on('postgres_changes', { event: '*', schema: 'public', table: 'nc_docs' }, p => {
    const row = p.eventType === 'DELETE' ? p.old : p.new; if (!row) return;
    if (row.col === PRES && row.id === 'claude') { junto.claude = row.data; desenharGente(); }
    if (row.col === CMT && String(row.id).startsWith(st.carId + '~')) carregarComentarios();
  }).subscribe();
  setInterval(desenharGente, 30e3);
  $('#pessoas').onclick = ev => { const b = ev.target.closest('[data-k]'); if (b) seguir(b.dataset.k); };
  $('#bVer').onclick = () => alternarVer(); $('#bApresentar').onclick = () => apresentar(st.sel?.i ?? 0);
  $('#abaComentarios').addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) return acaoComentario(b); const c = ev.target.closest('.com-cartao'); if (c && !ev.target.closest('textarea')) abrirComentario(c.dataset.cid); });
  $('#tela').addEventListener('wheel', pararDeSeguir, { passive: true });
  $('#tela').addEventListener('pointermove', ev => { if (ev.target.closest && !ev.target.closest('iframe') && junto.meuCursor && junto.meuCursor.i >= 0) { junto.meuCursor.i = -1; junto.ch?.send({ type: 'broadcast', event: 'cursor', payload: { k: junto.eu, carId: st.carId, i: -1, x: 0, y: 0 } }); } });
};
Object.assign(window, { exportarVideo, apresentar, alternarVer, carregarComentarios, junto, com });

/* ================= Edição ao vivo em conjunto =================
   Cada elemento do slide tem data-u (identidade). Toda mudança local manda o HTML do slide pelo canal (a cada ~100 ms,
   inclusive durante o arraste). Quem recebe "costura" (morph) só o que mudou, sem recarregar o slide. No texto que a
   pessoa está digitando, as duas versões se juntam letra por letra (merge de 3 vias) e o cursor fica no lugar. */
const vivo = { aplicando: false, arrastando: null, pendente: {}, base: {}, ultimo: {}, t: {} };
const novoU = () => Math.random().toString(36).slice(2, 7);
function marcarUids(i) {
  /* Sem data-u ainda: a identidade vem da posição (igual em todos os computadores). Repetido (cópia): ganha uma nova. */
  const r = raiz(i); if (!r) return; const vistos = new Set();
  const anda = (e, cam) => {
    let u = e.dataset && e.dataset.u;
    if (!u) u = 'p' + cam; else if (vistos.has(u)) u = novoU();
    if (e.dataset.u !== u) e.dataset.u = u; vistos.add(u);
    if (e.tagName.toLowerCase() === 'svg') return;
    [...e.children].forEach((c, k) => anda(c, cam + '-' + k));
  };
  anda(r, '');
}
function htmlAtual(i) { const d = doc(i); if (!d) return ''; const c = limparClone(d.body.cloneNode(true)); return semMidia(c.innerHTML.trim()); }
function enviarSlide(i, ja) {
  if (vivo.aplicando || !junto.ch || !st.car || !st.car.slides[i]) return;
  clearTimeout(vivo.t[i]);
  const manda = () => {
    const html = ja ? htmlAtual(i) : st.car.slides[i].html;
    if (!html || html.length > 220000 || html === vivo.ultimo[i]) return; vivo.ultimo[i] = html;
    junto.ch.send({ type: 'broadcast', event: 'slide', payload: { k: junto.eu, carId: st.carId, sid: st.car.slides[i].id, html } });
  };
  if (ja) manda(); else vivo.t[i] = setTimeout(manda, 90);
}
/* merge de 3 vias por região alterada (digitação simultânea no mesmo texto) */
function regiao(a, b) { let p = 0; const n = Math.min(a.length, b.length); while (p < n && a[p] === b[p]) p++; let s = 0; while (s < n - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++; return [p, s]; }
/* Trechos alterados de a para b: [{s, e, ins}] = troque a[s..e) por ins. Diferença letra a letra (LCS) no miolo. */
function trechos(a, b) {
  let p = 0; const n = Math.min(a.length, b.length); while (p < n && a[p] === b[p]) p++;
  let q = 0; while (q < n - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++;
  const A = a.slice(p, a.length - q), Bm = b.slice(p, b.length - q);
  if (!A.length && !Bm.length) return [];
  if (!A.length || !Bm.length || A.length * Bm.length > 3e6) return [{ s: p, e: a.length - q, ins: Bm }];
  const N = A.length, M = Bm.length, L = Array.from({ length: N + 1 }, () => new Uint16Array(M + 1));
  for (let x = N - 1; x >= 0; x--) for (let y = M - 1; y >= 0; y--) L[x][y] = A[x] === Bm[y] ? L[x + 1][y + 1] + 1 : Math.max(L[x + 1][y], L[x][y + 1]);
  const hs = []; let x = 0, y = 0, cur = null;
  const fecha = () => { if (cur) { hs.push(cur); cur = null; } };
  while (x < N || y < M) {
    if (x < N && y < M && A[x] === Bm[y]) { fecha(); x++; y++; }
    else if (y < M && (x >= N || L[x][y + 1] >= L[x + 1][y])) { cur = cur || { s: p + x, e: p + x, ins: '' }; cur.ins += Bm[y]; y++; }
    else { cur = cur || { s: p + x, e: p + x, ins: '' }; cur.e = p + x + 1; x++; }
  }
  fecha(); return hs;
}
/* Merge de 3 vias: aplica as mudanças dos outros e as suas sobre a base comum. Igual nos dois lados = aplica uma vez.
   Mesmo trecho mexido diferente = fica o seu (ao terminar, o seu vai para os outros). */
function merge3(base, meu, deles) {
  if (deles === base || deles === meu) return meu; if (meu === base) return deles;
  const T = trechos(base, deles), Mh = trechos(base, meu), todos = [];
  for (const t of T) {
    const igual = Mh.some(m => m.s === t.s && m.e === t.e && m.ins === t.ins);
    const choca = Mh.some(m => (m.s < t.e && t.s < m.e) || (m.s === t.s && m.e === t.e && (m.s !== m.e || t.s !== t.e)) || (t.s === t.e && m.s < t.s && t.s < m.e) || (m.s === m.e && t.s < m.s && m.s < t.e));
    if (!igual && !choca) todos.push({ ...t, de: 'deles' });
  }
  Mh.forEach(m => todos.push({ ...m, de: 'meu' }));
  todos.sort((a, b) => a.s - b.s || a.e - b.e || (a.ins < b.ins ? -1 : a.ins > b.ins ? 1 : 0));
  let out = '', pos = 0;
  for (const h of todos) { if (h.s < pos) continue; out += base.slice(pos, h.s) + h.ins; pos = h.e; }
  return out + base.slice(pos);
}
function caretEm(el) { const d = el.ownerDocument, s = d.getSelection(); if (!s.rangeCount || !el.contains(s.anchorNode)) return null; const r = d.createRange(); r.selectNodeContents(el); r.setEnd(s.anchorNode, s.anchorOffset); return r.toString().length; }
function porCaret(el, pos) {
  const d = el.ownerDocument, w = d.createTreeWalker(el, 4); let n, resto = pos;
  while ((n = w.nextNode())) { if (resto <= n.length) { const r = d.createRange(); r.setStart(n, resto); r.collapse(true); const s = d.getSelection(); s.removeAllRanges(); s.addRange(r); return; } resto -= n.length; }
}
const CLS_ED = ['__sel', '__hov', '__multi', '__dentro'];
function morph(a, b, proteger) {
  if (a.nodeType !== 1 || b.nodeType !== 1) return;
  const editando = st.editando && st.editando.el === a;
  const protegido = proteger && proteger.has(a);
  // atributos
  for (const at of [...a.attributes]) if (!b.hasAttribute(at.name) && !['contenteditable', 'spellcheck', 'class'].includes(at.name) && !(protegido && at.name === 'style')) a.removeAttribute(at.name);
  for (const at of [...b.attributes]) {
    if (at.name === 'class') { const ed = CLS_ED.filter(c => a.classList.contains(c)); const v = [at.value, ...ed].join(' ').trim(); if (a.getAttribute('class') !== v) a.setAttribute('class', v); continue; }
    if (protegido && at.name === 'style') continue;
    if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
  }
  if (!b.hasAttribute('class')) { const ed = CLS_ED.filter(c => a.classList.contains(c)); if (ed.length) a.setAttribute('class', ed.join(' ')); else a.removeAttribute('class'); }
  if (editando) {
    const u = a.dataset.u, base = vivo.base[u] ?? a.innerHTML, meu = a.innerHTML, deles = b.innerHTML;
    const novo = merge3(base, meu, deles); vivo.base[u] = deles; if (novo !== deles) vivo.juntou = true;
    if (novo !== meu) { const tAntes = a.textContent, pos = caretEm(a); a.innerHTML = novo; const tDepois = a.textContent; const [pp] = regiao(tAntes, tDepois); if (pos != null) porCaret(a, pp < pos ? pos + (tDepois.length - tAntes.length) : pos); }
    return;
  }
  if (a.tagName.toLowerCase() === 'svg') { if (a.innerHTML !== b.innerHTML) a.innerHTML = b.innerHTML; return; }
  // filhos por identidade
  const porU = {}; [...a.children].forEach(c => { if (c.dataset && c.dataset.u) porU[c.dataset.u] = c; });
  const usados = new Set(); let k = 0;
  for (const bn of [...b.childNodes]) {
    let an;
    if (bn.nodeType === 1 && bn.dataset.u && porU[bn.dataset.u] && porU[bn.dataset.u].tagName === bn.tagName) { an = porU[bn.dataset.u]; morph(an, bn, proteger); }
    else if (bn.nodeType === 3) { const atual = a.childNodes[k]; if (atual && atual.nodeType === 3) { if (atual.data !== bn.data) atual.data = bn.data; an = atual; } else an = a.ownerDocument.createTextNode(bn.data); }
    else if (bn.nodeType === 1) an = a.ownerDocument.importNode(bn, true);
    else continue;
    usados.add(an);
    if (a.childNodes[k] !== an) a.insertBefore(an, a.childNodes[k] || null);
    k++;
  }
  [...a.childNodes].slice(k).forEach(n => { if (!usados.has(n) && !(n.nodeType === 1 && (n.id === '__ov' || n.id === '__junto'))) n.remove(); });
}
function aplicarSlideRemoto(i, html, proteger) {
  const d = doc(i), r = raiz(i); if (!d || !r) return false;
  const t = d.createElement('template'); t.innerHTML = trocaMidia(html);
  const nb = [...t.content.children].find(e => !['__ov', '__junto'].includes(e.id)); if (!nb) return false;
  if (r === d.body || nb.tagName !== r.tagName) return false;
  vivo.aplicando = true; vivo.juntou = false; let reenviar = false;
  try {
    morph(r, nb, proteger);
    const selSumiu = st.sel && st.sel.i === i && !d.contains(st.sel.el);
    if (selSumiu) selecionar(i, null); else if (st.sel && st.sel.i === i) desenharAlcas();
    _serializarOrig(i); vivo.ultimo[i] = html; reenviar = vivo.juntou;
    if (st.sel?.i === i && !st.editando) painelEditar();
  } finally { vivo.aplicando = false; }
  if (reenviar) enviarSlide(i); // o que juntou com o seu volta para os outros
  return true;
}
function slideRemoto(p) {
  if (p.carId !== st.carId || !st.car || p.k === junto.eu) return;
  const i = st.car.slides.findIndex(s => s.id === p.sid); if (i < 0) return;
  if (vivo.arrastando === i) { vivo.pendente[i] = p.html; return; }
  vivo.ultimo[i] = p.html;
  if (!aplicarSlideRemoto(i, p.html)) { st.car.slides[i].html = p.html; const fr = st.frames[i]; if (fr && !(st.editando && st.editando.i === i)) { fr.addEventListener('load', () => prepararFrame(fr, i), { once: true }); fr.srcdoc = docSlide(p.html); } }
}
/* Gravação de outra pessoa (ou do Claude) chegou pelo banco: costura slide a slide quando a estrutura é a mesma. */
window.aoMudarRemoto = function (dados) {
  if (!st.car || !dados || !Array.isArray(dados.slides)) return false;
  const mesmos = dados.slides.length === st.car.slides.length && dados.slides.every((s, k) => s.id === st.car.slides[k].id);
  const resto = ['formato', 'tema', 'css', 'titulo', 'legenda'].every(k => (dados[k] || '') === (st.car[k] || '')) && JSON.stringify(dados.fontes || []) === JSON.stringify(st.car.fontes || []) && JSON.stringify(dados.cores || []) === JSON.stringify(st.car.cores || []);
  if (!mesmos || !resto) return false;
  dados.slides.forEach((s, i) => { if (s.html !== st.car.slides[i].html && vivo.arrastando !== i) { if (!aplicarSlideRemoto(i, s.html)) st.car.slides[i].html = s.html; } });
  st.car.versao = Math.max(st.car.versao || 0, dados.versao || 0); st.lista[st.carId] = dados;
  return true;
};
const _serializarOrig = serializar;
serializar = function (i) { if (!vivo.aplicando) marcarUids(i); _serializarOrig(i); if (!vivo.aplicando) enviarSlide(i); };
ganchosFrame.push((fr, i) => {
  const d = fr.contentDocument; marcarUids(i);
  let ultimoMov = 0;
  d.addEventListener('pointerdown', ev => { if (ev.button === 0 && st.ferramenta === 'sel' && !st.editando) { vivo.arrastando = i; clearTimeout(vivo.solta); vivo.solta = setTimeout(() => soltarVivo(i), 20000); } });
  d.addEventListener('pointermove', ev => { if (vivo.arrastando === i && !ev.buttons) return soltarVivo(i); if (vivo.arrastando === i && ev.buttons === 1 && Date.now() - ultimoMov > 80) { ultimoMov = Date.now(); enviarSlide(i, true); } });
  d.addEventListener('pointerup', () => soltarVivo(i));
  d.addEventListener('focusin', ev => { const el = st.editando && st.editando.el; if (el && el.dataset.u) vivo.base[el.dataset.u] = el.innerHTML; });
});
function soltarVivo(i) {
  if (vivo.arrastando !== i) return; vivo.arrastando = null; clearTimeout(vivo.solta);
  const html = vivo.pendente[i]; delete vivo.pendente[i];
  if (html) aplicarSlideRemoto(i, html, new Set(selEls()));
}
const _comecarEdicaoJ = comecarEdicao;
comecarEdicao = function (i, el, ev) { marcarUids(i); _comecarEdicaoJ(i, el, ev); if (el.dataset.u) vivo.base[el.dataset.u] = el.innerHTML; };
const _htmlLimpoJ = window.htmlLimpo || htmlLimpo;
htmlLimpo = function (i) { return _htmlLimpoJ(i).replace(/\sdata-u="[^"]*"/g, ''); };

