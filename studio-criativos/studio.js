/* Studio Criativos · Negócios Creators
   Editor de carrosséis (substitui o Paper). Login e banco = Supabase da Central (nc_docs).
   Coleções: studio_carrosseis/<id> e studio_midia/<id>. O MCP do Claude grava nas mesmas coleções.
   v2 (07/12/2026): temas por marca + fontes do Google, alças de tamanho e giro, guias de alinhamento,
   seleção múltipla, grupos, copiar/colar, camadas (ocultar/travar), desenho livre e formas, exportar SVG. */
'use strict';
const SB_URL = 'https://ldwrkqlpigjnbulfxsbh.supabase.co';
const SB_KEY = 'sb_publishable_lY-olbrferdwg4fbm7op_w_9M5IymY1';
const COL = 'studio_carrosseis', MID = 'studio_midia';
const VEIO_DO_LINK = /type=(magiclink|recovery|signup|invite)/.test(location.hash);
/* Modo de teste: só em localhost com ?demo (banco falso no navegador, sem login). Nunca vale no domínio. */
const DEMO = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('demo');
function sbFalso() {
  const chave = 'studio-demo', ler = () => { try { return JSON.parse(localStorage.getItem(chave)) || {}; } catch (e) { return {}; } };
  const gravar = b => localStorage.setItem(chave, JSON.stringify(b));
  const consulta = t => { const f = { t, eq: {}, ids: null, cols: '', pref: null }; const q = {
    select(c) { f.cols = c || ''; return q; }, eq(k, v) { f.eq[k] = v; return q; }, in(k, v) { f.ids = v; return q; }, order() { return q; }, limit() { return q; },
    like(k, v) { f.pref = v.replace(/%$/, ''); return q; },
    delete() { f.apagar = true; return q; },
    then(ok, erro) { let data;
      if (t === 'nc_admins') data = [{ email: 'teste@local' }];
      else if (f.apagar) { const b = ler(); if (b[f.eq.col]) delete b[f.eq.col][f.eq.id]; gravar(b); data = []; }
      else { const b = ler(); data = Object.entries(b[f.eq.col] || {}).filter(([id]) => (!f.ids || f.ids.includes(id)) && (!f.pref || id.startsWith(f.pref)) && (!f.eq.id || id === f.eq.id)).map(([id, d]) => {
        if (!f.cols.includes(':')) return { id, data: d, updated_at: d.atualizadoEm };
        const o = { id }; f.cols.split(',').filter(c => c.includes(':')).forEach(c => { const [al, cam] = c.split(':'); o[al.trim()] = d[cam.split('->>')[1]]; }); return o; }); }
      return Promise.resolve({ data, error: null }).then(ok, erro); },
    upsert(r) { const b = ler(); (b[r.col] = b[r.col] || {})[r.id] = r.data; gravar(b); return Promise.resolve({ error: null }); } }; return q; };
  return { from: consulta, auth: { getSession: async () => ({ data: { session: { user: { email: 'teste@local' } } } }), signOut: async () => {} },
    channel: () => ({ on() { return this; }, subscribe() { return this; } }) };
}
const sb = DEMO ? sbFalso() : window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, detectSessionInUrl: true, flowType: 'implicit' } });
const B = window.NC_BLOCOS;
const BASE = new URL('./', location.href).href;
const FORMATOS = new Proxy({ '4:5': [1080, 1350, 'Feed 4:5'], '1:1': [1080, 1080, 'Quadrado 1:1'], '9:16': [1080, 1920, 'Stories 9:16'], '1.91:1': [1200, 628, 'Horizontal 1,91:1'], '16:9': [1920, 1080, 'Apresentação 16:9'], livre: [0, 0, 'Tamanho livre…'] }, {
  /* Tamanho livre: formato "LARGURAxALTURA" (ex.: 1440x900). */
  get(t, k) { if (k in t) return t[k]; const m = /^(\d{2,5})x(\d{2,5})$/.exec(String(k)); return m ? [+m[1], +m[2], `${m[1]}×${m[2]}`] : undefined; } });
function pedirTamanho(atual) {
  const v = prompt('Tamanho livre em pixels (largura x altura), ex.: 1440x900, 1200x1500, 2480x3508 (A4):', /x/.test(atual || '') ? atual : '1440x900');
  const m = /^\s*(\d{2,5})\s*[x×*]\s*(\d{2,5})\s*$/i.exec(v || ''); if (!m) { if (v) toast('Use o formato largura x altura, ex.: 1440x900'); return null; }
  return `${Math.min(6000, +m[1])}x${Math.min(6000, +m[2])}`;
}
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const novoId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const FONTES_POPULARES = ['Inter', 'Poppins', 'Montserrat', 'Playfair Display', 'DM Sans', 'DM Serif Display', 'Fraunces', 'Bricolage Grotesque', 'Manrope', 'Outfit', 'Sora', 'Space Grotesk', 'Archivo', 'Archivo Black', 'Anton', 'Bebas Neue', 'Oswald', 'Raleway', 'Lato', 'Nunito', 'Rubik', 'Work Sans', 'Lora', 'Merriweather', 'Cormorant Garamond', 'Libre Baskerville', 'PT Serif', 'Instrument Serif', 'Caveat', 'Dancing Script', 'Pacifico', 'Great Vibes', 'Permanent Marker', 'Hanken Grotesk', 'Public Sans', 'Syne', 'Unbounded', 'Righteous', 'Lobster', 'Abril Fatface'];

let TEMAS = {}, HEX = {};
const st = {
  user: null, lista: {}, carId: null, car: null, midia: {}, zoom: 0.4,
  sel: null, multi: [], dentro: null, ultimoI: 0, // seleção: { i, el } + extras
  editando: null, hist: [], fut: [], ultimaChave: '', ultimaT: 0,
  sujo: false, timer: null, frames: [], avisos: {}, comboNovo: null,
  ferramenta: 'sel', clip: null, abertos: new Set(), colarPend: null,
};
const tema = (car = st.car) => TEMAS[car?.tema || 'nc'] || TEMAS.nc;
function paleta(car = st.car) { return [...(tema(car).cores || []), ...((car && car.cores) || [])]; }
function hexNome(n, car = st.car) { const p = paleta(car).find(x => x[0] === n); return p ? p[1] : HEX[n] || null; }
function claro(hex) { if (!hex) return true; const n = parseInt(hex.slice(1), 16); const r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (r * 299 + g * 587 + b * 114) / 255000 > .6; }
const textoSobre = hex => claro(hex) ? '#3A2A24' : '#FFFFFF';
const doc = i => st.frames[i]?.contentDocument;
const win = i => st.frames[i]?.contentWindow;

/* ---------------- Entrada (login com senha, igual à Central) ---------------- */
async function entrar() {
  const { data: { session } } = await sb.auth.getSession();
  if (session) {
    const { data: adm } = await sb.from('nc_admins').select('email');
    if (adm && adm.length) { st.user = session.user; return true; }
    telaLogin('O e-mail ' + session.user.email + ' não tem acesso ao Studio.', true); return false;
  }
  telaLogin('', false); return false;
}
function bolas() {
  return `<div class="bola" style="width:520px;height:520px;right:-160px;top:-180px;background:var(--mostarda)"></div>
  <div class="bola" style="width:300px;height:300px;left:-90px;bottom:-80px;background:var(--salvia)"></div>
  <div class="bola" style="width:140px;height:140px;left:12%;top:14%;background:var(--chocolate)"></div>
  <div class="bola" style="width:70px;height:70px;right:18%;bottom:16%;background:var(--creme)"></div>`;
}
function telaLogin(msg, logado) {
  let salvo = ''; try { salvo = localStorage.getItem('nc-email') || ''; } catch (e) {}
  const e = $('#entrada'); e.hidden = false;
  e.innerHTML = `${bolas()}<form class="cartao" id="fLogin">
    <img src="marca/logo-creme-transparente.svg" alt="Negócios Creators">
    <h1>Studio <span>Criativos</span></h1>
    <p class="leg">Carrosséis da marca, do jeito que a gente quer. <span class="nota">bora criar!</span></p>
    <label class="f">E-mail<input id="lEmail" type="email" autocomplete="username" required></label>
    <label class="f">Senha<input id="lSenha" type="password" autocomplete="current-password"></label>
    <button class="btn terracota" type="submit">Entrar</button>
    <button class="link" type="button" id="lLink">Primeira vez ou esqueceu a senha? Receber link por e-mail</button>
    ${logado ? '<br><button class="link" type="button" id="lSair">Sair desta conta</button>' : ''}
    <p class="msg" id="lMsg" aria-live="polite"></p></form>`;
  const em = $('#lEmail'), se = $('#lSenha'), av = $('#lMsg');
  em.value = salvo; av.textContent = msg;
  $('#fLogin').addEventListener('submit', async ev => {
    ev.preventDefault(); const m = em.value.trim();
    if (!m || !se.value) { av.textContent = 'Preencha o e-mail e a senha.'; return; }
    try { localStorage.setItem('nc-email', m); } catch (x) {}
    av.textContent = 'Entrando…';
    const { error } = await sb.auth.signInWithPassword({ email: m, password: se.value });
    if (error) { av.textContent = /invalid/i.test(error.message) ? 'E-mail ou senha não conferem. Se ainda não criou a senha, use o link por e-mail.' : 'Não deu para entrar: ' + error.message; return; }
    location.reload();
  });
  $('#lLink').onclick = async () => {
    const m = em.value.trim(); if (!m) { av.textContent = 'Digite o seu e-mail primeiro.'; return; }
    av.textContent = 'Enviando…';
    const { error } = await sb.auth.signInWithOtp({ email: m, options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: false } });
    av.textContent = error ? 'Não deu para enviar: ' + error.message : 'Pronto! Abra o e-mail e clique no link. Ao entrar, crie a sua senha.';
  };
  const s = $('#lSair'); if (s) s.onclick = async () => { await sb.auth.signOut(); location.reload(); };
  setTimeout(() => (salvo ? se : em).focus(), 50);
}
function trocarSenha(primeira) {
  abrirModal(`<h2>${primeira ? 'Crie a sua senha' : 'Trocar a senha'}</h2>
    <form id="fSenha"><label class="f">Nova senha (mínimo 6 caracteres)<input id="n1" type="password" autocomplete="new-password"></label>
    <label class="f">Repita a senha<input id="n2" type="password" autocomplete="new-password"></label>
    <div class="linha" style="justify-content:flex-start"><button class="btn terracota" type="submit">Salvar senha</button></div>
    <p class="dica" id="nMsg" aria-live="polite"></p></form>`);
  $('#fSenha').addEventListener('submit', async ev => {
    ev.preventDefault(); const a = $('#n1').value, b = $('#n2').value, av = $('#nMsg');
    if (a.length < 6) { av.textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return; }
    if (a !== b) { av.textContent = 'As duas senhas não estão iguais.'; return; }
    av.textContent = 'Salvando…';
    const { error } = await sb.auth.updateUser({ password: a });
    if (error) { av.textContent = 'Não deu para salvar: ' + error.message; return; }
    av.textContent = 'Senha salva!'; setTimeout(fecharModal, 1200);
  });
}

/* ---------------- Banco ---------------- */
async function carregarLista() {
  const { data, error } = await sb.from('nc_docs').select('id,data,updated_at').eq('col', COL);
  if (error) { toast('Não deu para carregar: ' + error.message); return; }
  st.lista = {}; (data || []).forEach(r => { st.lista[r.id] = r.data; });
  desenharLista();
}
function ouvir() {
  sb.channel('studio').on('postgres_changes', { event: '*', schema: 'public', table: 'nc_docs' }, p => {
    const row = p.eventType === 'DELETE' ? p.old : p.new;
    if (!row || row.col !== COL) return;
    if (p.eventType === 'DELETE') { delete st.lista[row.id]; desenharLista(); return; }
    st.lista[row.id] = row.data; desenharLista();
    if (row.id === st.carId && st.car && (row.data.versao || 0) !== (st.car.versao || 0)) {
      if (window.aoMudarRemoto && window.aoMudarRemoto(row.data)) return;
      if (!st.sujo && !st.editando) { st.car = JSON.parse(JSON.stringify(row.data)); aplicarCarrossel(true); toast('Atualizado agora (outra tela ou o Claude).'); }
      else toast('Esse carrossel mudou em outro lugar. Suas mudanças daqui vão valer ao salvar.');
    }
  }).subscribe();
}
function salvarLogo() { st.sujo = true; status('Salvando…'); clearTimeout(st.timer); st.timer = setTimeout(salvarAgora, 800); }
async function salvarAgora() {
  clearTimeout(st.timer); if (!st.car) return;
  st.car.versao = (st.car.versao || 0) + 1;
  st.car.atualizadoEm = new Date().toISOString();
  st.car.atualizadoPor = st.user ? st.user.email : '';
  const id = st.carId, dados = JSON.parse(JSON.stringify(st.car));
  st.lista[id] = dados; desenharLista();
  const { error } = await sb.from('nc_docs').upsert({ col: COL, id, data: dados });
  if (error) { status('⚠ não salvou'); toast('Não deu para salvar: ' + error.message); return; }
  st.sujo = false; status('Salvo ✓');
}
async function garantirMidia(html) {
  const ids = [...new Set([...String(html).matchAll(/midia:([A-Za-z0-9_-]+)/g)].map(m => m[1]))].filter(id => !st.midia[id]);
  if (!ids.length) return;
  const { data } = await sb.from('nc_docs').select('id,data').eq('col', MID).in('id', ids);
  (data || []).forEach(r => { st.midia[r.id] = r.data.dataUrl; });
}


/* ---------------- Lista de carrosséis ---------------- */
function corDo(car) { const m = /bg-([\w-]+)/.exec(car?.slides?.[0]?.html || ''); return (m && hexNome(m[1], car)) || '#C8603A'; }
function desenharLista() {
  const q = ($('#busca').value || '').toLowerCase();
  const itens = Object.entries(st.lista).filter(([, c]) => !c.arquivado && (c.titulo || '').toLowerCase().includes(q))
    .sort((a, b) => (b[1].atualizadoEm || '').localeCompare(a[1].atualizadoEm || ''));
  $('#lista').innerHTML = itens.map(([id, c]) => {
    const cor = corDo(c);
    const d = c.atualizadoEm ? new Date(c.atualizadoEm).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '';
    return `<button class="item-car ${id === st.carId ? 'ativo' : ''}" data-id="${esc(id)}">
      <span class="cor" style="background:${cor};color:${textoSobre(cor)}"><svg viewBox="0 0 100 100"><path fill="currentColor" fill-rule="evenodd" d="M50 0A50 50 0 1 1 49.99 0ZM39 29v42l34-21z"/></svg></span>
      <span><div class="t">${esc(c.titulo || 'Sem nome')}</div><div class="m">${(c.slides || []).length} slides · ${esc((TEMAS[c.tema || 'nc'] || {}).nome || '')}${d ? ' · ' + d : ''}</div></span></button>`;
  }).join('') || '<p class="dica" style="color:var(--creme);opacity:.7;padding:8px">Nenhum carrossel ainda.</p>';
}

/* ---------------- Abrir carrossel ---------------- */
async function abrir(id) {
  if (st.sujo) await salvarAgora();
  const c = st.lista[id]; if (!c) return;
  st.carId = id; st.car = JSON.parse(JSON.stringify(c)); st.hist = []; st.fut = []; st.sel = null; st.multi = []; st.dentro = null; st.editando = null; st.ultimoI = 0;
  try { localStorage.setItem('studio-ultimo', id); } catch (e) {}
  history.replaceState(null, '', location.search + '#' + id);
  $('#lateral').classList.remove('aberta');
  await aplicarCarrossel(false);
  desenharLista();
}
async function aplicarCarrossel(manterSel) {
  const c = st.car; $('#vazio').hidden = !!c; $('#titulo').value = c ? (c.titulo || '') : '';
  $('#ferramentas').hidden = !c;
  if (!c) { $('#fila').innerHTML = ''; painelEditar(); return; }
  await garantirMidia(c.slides.map(s => s.html).join(' '));
  const selI = manterSel && st.sel ? st.sel.i : null;
  st.sel = null; st.multi = []; st.dentro = null; desenharFila();
  if (selI != null && selI < c.slides.length) setTimeout(() => { const r = raiz(selI); if (r) selecionar(selI, r); }, 400);
  painelEditar(); painelCarrossel(); painelCamadas(); status(st.sujo ? 'Salvando…' : 'Salvo ✓');
}
const dims = () => FORMATOS[st.car?.formato] || FORMATOS['4:5'];

/* ---------------- Documento de cada slide ---------------- */
const ED_CSS = `.__hov{outline:calc(2px/var(--z,1)) dashed rgba(201,154,46,.9)!important;outline-offset:2px}
.__sel{outline:calc(2px/var(--z,1)) solid #C99A2E!important;outline-offset:2px}
.__multi{outline:calc(2px/var(--z,1)) dashed #C99A2E!important;outline-offset:2px}
.__dentro{outline:calc(2px/var(--z,1)) dotted #7F9A6B!important;outline-offset:8px}
[contenteditable=true]{outline:calc(3px/var(--z,1)) solid #9CAF88!important;cursor:text}
[data-oculto]{visibility:visible!important;opacity:.2!important}
body.__mao,body.__mao *{cursor:grab!important} body{cursor:default;user-select:none;-webkit-user-select:none} [contenteditable=true],[contenteditable=true] *{user-select:text;-webkit-user-select:text} body.__ferr,body.__ferr *{cursor:crosshair!important}
.__ov{position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none}
.__h{position:absolute;width:calc(18px/var(--z,1));height:calc(18px/var(--z,1));margin:calc(-9px/var(--z,1)) 0 0 calc(-9px/var(--z,1));background:#fff;border:calc(2.5px/var(--z,1)) solid #C99A2E;border-radius:calc(5px/var(--z,1));pointer-events:auto;box-sizing:border-box}
.__h.rot{border-radius:50%;background:#C99A2E;cursor:grab}
.__g{position:absolute;background:#E5486F;pointer-events:none}
.__laco{position:absolute;border:calc(1.5px/var(--z,1)) solid #C99A2E;background:rgba(201,154,46,.12)}
.__caixa{position:absolute;outline:calc(2px/var(--z,1)) solid #C99A2E;pointer-events:none}`;
function trocaMidia(html) { return String(html).replace(/midia:([A-Za-z0-9_-]+)/g, (m, id) => st.midia[id] || m); }
function fontesLinks(car) {
  const specs = [...(tema(car).google || []).map(g => g[1]), ...((car.fontes) || []).map(f => f.spec)];
  return [...new Set(specs)].map(s => `<link rel="stylesheet" crossorigin="anonymous" href="https://fonts.googleapis.com/css2?family=${s}&display=block">`).join('');
}
function coresCss(car) {
  return ((car.cores) || []).map(([n, h]) => `:root{--${n}:${h}}.bg-${n}{background:var(--${n});color:${textoSobre(h)}}.t-${n}{color:var(--${n})}`).join('');
}
function docSlide(html, car = st.car, comEditor = true) {
  const [w, h] = FORMATOS[car.formato] || FORMATOS['4:5'];
  return `<!doctype html><html><head><meta charset="utf-8"><base href="${BASE}">${fontesLinks(car)}<link rel="stylesheet" href="${tema(car).css}">
<style>:root{--w:${w}px;--h:${h}px}${coresCss(car)}${car.css || ''}</style>${comEditor ? `<style id="__ed">${ED_CSS}</style>` : ''}</head><body>${trocaMidia(html)}</body></html>`;
}
function bgDoSlide(html) { const m = /class="slide[^"]*\bbg-([\w-]+)/.exec(html); return (m && hexNome(m[1])) || '#F3EBDF'; }
function desenharFila() {
  const c = st.car, [w, h] = dims(), z = st.zoom;
  $('#zVal').textContent = Math.round(z * 100) + '%';
  const fila = $('#fila'); fila.innerHTML = ''; st.frames = [];
  c.slides.forEach((s, i) => {
    const cor = bgDoSlide(s.html);
    const card = document.createElement('div'); card.className = 'card'; card.dataset.i = i;
    card.innerHTML = `<div class="card-cab" style="width:${w * z}px">
      <span class="card-num" style="background:${cor};color:${textoSobre(cor)}">${i + 1}</span>
      <input class="card-nome" value="${esc(s.nome || '')}" aria-label="Nome do slide ${i + 1}">
      <span class="selo-lugar"></span>
      <span class="card-acoes">
        <button data-a="esq" title="Mover para a esquerda">←</button><button data-a="dir" title="Mover para a direita">→</button>
        <button data-a="dup" title="Duplicar slide">⧉</button><button data-a="png" title="Baixar este slide (PNG)">⬇</button><button data-a="del" title="Apagar slide">🗑</button>
      </span></div>
      <div class="moldura" style="width:${w * z}px;height:${h * z}px"><iframe title="Slide ${i + 1}" style="width:${w}px;height:${h}px;transform:scale(${z})"></iframe></div>`;
    fila.append(card);
    const fr = card.querySelector('iframe'); st.frames[i] = fr;
    fr.addEventListener('load', () => prepararFrame(fr, i), { once: true });
    fr.srcdoc = docSlide(s.html);
    card.querySelector('.card-nome').addEventListener('change', ev => { antes('nome'); c.slides[i].nome = ev.target.value; salvarLogo(); });
    card.querySelector('.card-acoes').addEventListener('click', ev => { const a = ev.target.closest('button')?.dataset.a; if (a) acaoSlide(a, i); });
  });
  const novo = document.createElement('button'); novo.className = 'card-novo';
  novo.style.cssText = `width:${Math.max(160, w * z * .6)}px;height:${h * z}px`;
  novo.innerHTML = '<span><i>+</i>Novo slide</span>'; novo.onclick = () => escolherLayout(c.slides.length);
  fila.append(novo);
}
function raiz(i) { const d = doc(i); return d && d.body ? (d.body.firstElementChild?.id === '__ov' ? d.body : (d.body.firstElementChild || d.body)) : null; }
function prepararFrame(fr, i) {
  const d = fr.contentDocument, w = fr.contentWindow;
  d.documentElement.style.setProperty('--z', st.zoom);
  const ov = d.createElement('div'); ov.id = '__ov'; ov.className = '__ov'; d.body.append(ov);
  d.body.classList.toggle('__ferr', st.ferramenta !== 'sel');
  d.addEventListener('pointerdown', ev => aoApertar(ev, i));
  d.addEventListener('dblclick', ev => aoDuploClique(ev, i));
  d.addEventListener('mouseover', ev => { if (st.ferramenta !== 'sel') return; const el = escolher(ev.target, i); d.querySelectorAll('.__hov').forEach(x => x.classList.remove('__hov')); if (el && !selEls().includes(el) && el !== raiz(i)) el.classList.add('__hov'); });
  d.addEventListener('mouseleave', () => d.querySelectorAll('.__hov').forEach(x => x.classList.remove('__hov')));
  d.addEventListener('keydown', teclas);
  d.addEventListener('paste', aoColar);
  d.addEventListener('input', () => { if (st.editando) { serializar(i); salvarLogo(); } });
  d.addEventListener('click', ev => { if (ev.target.closest('a')) ev.preventDefault(); });
  d.addEventListener('selectionchange', () => { if (st.editando && st.editando.i === i) { const s = w.getSelection(); if (s.rangeCount) st.faixa = s.getRangeAt(0).cloneRange(); } });
  (d.fonts ? d.fonts.ready : Promise.resolve()).then(() => { conferirSlide(i); if (st.sel?.i === i) desenharAlcas(); });
}

/* ---------------- Seleção ---------------- */
const selEls = () => st.sel ? [st.sel.el, ...st.multi] : [];
const ehGrupo = el => !!el && el.classList && (el.classList.contains('grupo') || el.classList.contains('grupo-livre') || el.classList.contains('recorte'));
const ehMoldura = el => !!el && el.classList && el.classList.contains('recorte');
const TEXTO_CL = ['manchete', 'titulo', 'sub', 'corpo', 'mini', 'kicker', 'numero', 'nota', 'rotulo', 'adesivo', 'pilula'];
function ehTexto(el) {
  const t = el.tagName; if (t === 'IMG' || t.toLowerCase() === 'svg' || ehGrupo(el)) return false;
  if (TEXTO_CL.some(c => el.classList.contains(c))) return true;
  if (/^(H1|H2|H3|P|LI|SPAN)$/.test(t)) return !!el.textContent.trim();
  return [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
}
function escolher(alvo, i) {
  if (!alvo || alvo.nodeType !== 1) return null;
  if (alvo.closest('.__ov')) return null;
  const svg = alvo.closest('svg'); if (svg) alvo = svg;
  const d = doc(i), r = raiz(i);
  if (!r || alvo === d.body || alvo === d.documentElement || !r.contains(alvo)) return r;
  for (let x = alvo; x && x !== r; x = x.parentElement) if (x.dataset && x.dataset.trava) return r;
  const lim = st.dentro && st.dentro.contains(alvo) && st.dentro !== alvo ? st.dentro : r;
  let g = null; for (let x = alvo.parentElement; x && x !== lim; x = x.parentElement) if (ehGrupo(x)) g = x;
  return g || alvo;
}
function limparMarcas() { st.frames.forEach(f => f?.contentDocument?.querySelectorAll('.__sel,.__hov,.__multi,.__dentro').forEach(x => x.classList.remove('__sel', '__hov', '__multi', '__dentro'))); }
function selecionar(i, el, manterDentro) {
  limparMarcas();
  if (!manterDentro && st.dentro && !(el && st.dentro.contains(el) && st.dentro !== el)) st.dentro = null;
  document.querySelectorAll('.card.ativo').forEach(c => c.classList.remove('ativo'));
  st.sel = el ? { i, el } : null; st.multi = [];
  if (el) { st.ultimoI = i; if (el !== raiz(i)) el.classList.add('__sel'); document.querySelector(`.card[data-i="${i}"]`)?.classList.add('ativo'); }
  if (st.dentro) st.dentro.classList.add('__dentro');
  desenharAlcas(); painelEditar(); painelCamadas();
}
function alternarMulti(i, el) {
  if (!st.sel || st.sel.i !== i || st.sel.el === raiz(i)) return selecionar(i, el);
  if (el === raiz(i)) return;
  if (el === st.sel.el) {
    if (!st.multi.length) return selecionar(i, raiz(i));
    const n = st.multi.shift(); st.sel.el.classList.remove('__sel'); st.sel.el = n; n.classList.remove('__multi'); n.classList.add('__sel');
  } else if (st.multi.includes(el)) { st.multi = st.multi.filter(x => x !== el); el.classList.remove('__multi'); }
  else {
    if (selEls().some(x => x.contains(el) || el.contains(x))) return toast('Esse já faz parte da seleção.');
    st.multi.push(el); el.classList.add('__multi');
  }
  desenharAlcas(); painelEditar(); painelCamadas();
}
function selecionarVarios(i, els) {
  if (!els.length) return selecionar(i, raiz(i));
  selecionar(i, els[0]); st.multi = els.slice(1); st.multi.forEach(e => e.classList.add('__multi'));
  desenharAlcas(); painelEditar(); painelCamadas();
}

/* ---------------- Retângulos, alças e guias ---------------- */
function translateDe(el) { const t = (el.style.translate || '').trim().split(/\s+/); return [parseFloat(t[0]) || 0, parseFloat(t[1]) || 0]; }
function moverPor(el, dx, dy) { const [x, y] = translateDe(el); el.style.translate = `${Math.round(x + dx)}px ${Math.round(y + dy)}px`; }
function uniao(rs) { rs = rs.filter(Boolean); if (!rs.length) return { l: 0, t: 0, r: 0, b: 0 }; return { l: Math.min(...rs.map(r => r.l)), t: Math.min(...rs.map(r => r.t)), r: Math.max(...rs.map(r => r.r)), b: Math.max(...rs.map(r => r.b)) }; }
function retDe(el) {
  if (el.classList.contains('grupo-livre')) return uniao([...el.children].map(retDe));
  const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom };
}
function divOv(o, cls, est) { const x = o.ownerDocument.createElement('div'); x.className = cls; Object.assign(x.style, est); o.append(x); return x; }
function desenharAlcas() {
  st.frames.forEach(f => { const o = f?.contentDocument?.getElementById('__ov'); if (o) o.innerHTML = ''; });
  if (!st.sel || st.editando || st.ferramenta !== 'sel') return;
  const { i, el } = st.sel, r = raiz(i); if (!r || el === r) return;
  const o = doc(i)?.getElementById('__ov'); if (!o) return;
  const els = selEls(), R = uniao(els.map(retDe)), z = st.zoom;
  if (els.length > 1 || el.classList.contains('grupo-livre')) { divOv(o, '__caixa', { left: R.l + 'px', top: R.t + 'px', width: (R.r - R.l) + 'px', height: (R.b - R.t) + 'px' }); return; }
  if (el.dataset.trava) return;
  const cx = (R.l + R.r) / 2, cy = (R.t + R.b) / 2;
  const pos = { nw: [R.l, R.t], n: [cx, R.t], ne: [R.r, R.t], e: [R.r, cy], se: [R.r, R.b], s: [cx, R.b], sw: [R.l, R.b], w: [R.l, cy] };
  const dirs = ehTexto(el) ? ['nw', 'ne', 'e', 'se', 'sw', 'w'] : Object.keys(pos);
  dirs.forEach(dir => {
    const h = divOv(o, '__h', { left: pos[dir][0] + 'px', top: pos[dir][1] + 'px', cursor: dir + '-resize' });
    h.addEventListener('pointerdown', ev => comecarResize(ev, i, dir));
  });
  const g = divOv(o, '__h rot', { left: cx + 'px', top: (R.t - 46 / z) + 'px' }); g.title = 'Girar (Shift = de 15 em 15°)';
  g.addEventListener('pointerdown', ev => comecarGiro(ev, i));
}
function linhasAlvo(i, movs) {
  const r = raiz(i), w = win(i), cs = w.getComputedStyle(r), W = r.offsetWidth, H = r.offsetHeight;
  const pl = parseFloat(cs.paddingLeft), pr = parseFloat(cs.paddingRight), pt = parseFloat(cs.paddingTop), pb = parseFloat(cs.paddingBottom);
  const xs = [0, W / 2, W], ys = [0, H / 2, H];
  if (pl > 0) xs.push(pl); if (pr > 0) xs.push(W - pr); if (pt > 0) ys.push(pt); if (pb > 0) ys.push(H - pb);
  let n = 0;
  for (const el of r.querySelectorAll('*')) {
    if (++n > 300) break;
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
    if (movs.some(m => m === el || m.contains(el) || el.contains(m))) continue;
    if (el.closest('[data-oculto]') || ehGrupo(el)) continue;
    const q = el.getBoundingClientRect(); if (q.width < 4 || q.height < 4 || q.width > W * 1.2) continue;
    xs.push(q.left, (q.left + q.right) / 2, q.right); ys.push(q.top, (q.top + q.bottom) / 2, q.bottom);
  }
  return { xs, ys, W, H };
}
function encaixe(alvos, linhas, lim) { let melhor = null; for (const m of linhas) for (const a of alvos) { const d = a - m; if (Math.abs(d) <= lim && (melhor === null || Math.abs(d) < Math.abs(melhor.d))) melhor = { d, a }; } return melhor; }
function guias(i, gx, gy, L) {
  const o = doc(i)?.getElementById('__ov'); if (!o) return; const z = st.zoom;
  if (gx != null) divOv(o, '__g', { left: (gx - .75 / z) + 'px', top: '0px', width: (1.5 / z) + 'px', height: L.H + 'px' });
  if (gy != null) divOv(o, '__g', { left: '0px', top: (gy - .75 / z) + 'px', width: L.W + 'px', height: (1.5 / z) + 'px' });
}

/* ---------------- Mouse: mover, laço, tamanho, giro ---------------- */
function aoApertar(ev, i) {
  if (ev.button !== 0) return;
  if (ev.target.closest && ev.target.closest('.__ov')) return;
  if (st.ferramenta !== 'sel') return comecarDesenho(ev, i);
  const el = escolher(ev.target, i);
  if (st.editando) { if (st.editando.i === i && st.editando.el.contains(ev.target)) return; terminarEdicao(); }
  if (!el) return;
  if (ev.shiftKey || ev.ctrlKey || ev.metaKey) { alternarMulti(i, el); return; }
  const jaSel = selEls().includes(el);
  if (!jaSel) selecionar(i, el);
  if (el === raiz(i)) return comecarLaco(ev, i);
  if (el.dataset.trava) return;
  const movs = selEls().filter(m => !m.dataset.trava), ts = movs.map(translateDe), R0 = uniao(movs.map(retDe));
  const L = linhasAlvo(i, movs), lim = 7 / st.zoom, x0 = ev.clientX, y0 = ev.clientY, d = doc(i); let moveu = false;
  const mover = e => {
    let dx = e.clientX - x0, dy = e.clientY - y0;
    if (!moveu && Math.hypot(dx, dy) < 4) return;
    if (!moveu) { moveu = true; antes('arrastar' + Math.random()); }
    if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    let gx = null, gy = null;
    if (!e.altKey) {
      const sx = encaixe(L.xs, [R0.l + dx, (R0.l + R0.r) / 2 + dx, R0.r + dx], lim); if (sx) { dx += sx.d; gx = sx.a; }
      const sy = encaixe(L.ys, [R0.t + dy, (R0.t + R0.b) / 2 + dy, R0.b + dy], lim); if (sy) { dy += sy.d; gy = sy.a; }
    }
    movs.forEach((m, k) => { m.style.translate = `${Math.round(ts[k][0] + dx)}px ${Math.round(ts[k][1] + dy)}px`; });
    desenharAlcas(); guias(i, gx, gy, L);
  };
  const soltar = () => {
    d.removeEventListener('pointermove', mover); d.removeEventListener('pointerup', soltar);
    if (moveu) { serializar(i); salvarLogo(); desenharAlcas(); painelEditar(); }
    else if (jaSel && st.multi.length) selecionar(i, el);
  };
  d.addEventListener('pointermove', mover); d.addEventListener('pointerup', soltar);
}
function comecarLaco(ev, i) {
  const d = doc(i), o = d.getElementById('__ov'), x0 = ev.clientX, y0 = ev.clientY; let caixa = null, R = null;
  const mover = e => {
    if (!caixa && Math.hypot(e.clientX - x0, e.clientY - y0) < 6) return;
    caixa = caixa || divOv(o, '__laco', {});
    R = { l: Math.min(x0, e.clientX), t: Math.min(y0, e.clientY), r: Math.max(x0, e.clientX), b: Math.max(y0, e.clientY) };
    Object.assign(caixa.style, { left: R.l + 'px', top: R.t + 'px', width: (R.r - R.l) + 'px', height: (R.b - R.t) + 'px' });
  };
  const soltar = () => {
    d.removeEventListener('pointermove', mover); d.removeEventListener('pointerup', soltar);
    if (!caixa) return; caixa.remove();
    const dentro = [...raiz(i).children].filter(el => !el.dataset.trava && !el.closest('[data-oculto]') && !el.classList.contains('foto-cheia') && !el.classList.contains('veu'))
      .filter(el => { const q = retDe(el); return q.r - q.l > 0 && q.l >= R.l && q.r <= R.r && q.t >= R.t && q.b <= R.b; });
    selecionarVarios(i, dentro);
  };
  d.addEventListener('pointermove', mover); d.addEventListener('pointerup', soltar);
}
function comecarResize(ev, i, dir) {
  ev.preventDefault(); ev.stopPropagation();
  const el = st.sel.el, w = win(i), d = doc(i), cs = w.getComputedStyle(el), q = el.getBoundingClientRect();
  const W0 = parseFloat(cs.width) || q.width, H0 = parseFloat(cs.height) || q.height, fs0 = parseFloat(cs.fontSize);
  const [tx0, ty0] = translateDe(el), x0 = ev.clientX, y0 = ev.clientY;
  const texto = ehTexto(el), canto = dir.length === 2, midia = el.tagName === 'IMG' || el.tagName.toLowerCase() === 'svg';
  antes('tamanho' + Math.random());
  const mover = e => {
    const dx = e.clientX - x0, dy = e.clientY - y0;
    let nw = W0 + (dir.includes('e') ? dx : dir.includes('w') ? -dx : 0);
    let nh = H0 + (dir.includes('s') ? dy : dir.includes('n') ? -dy : 0);
    if (canto && (texto || (midia && !el.classList.contains('desenho')) || e.shiftKey)) {
      const k = Math.abs(nw / W0 - 1) > Math.abs(nh / H0 - 1) ? nw / W0 : nh / H0; nw = W0 * k; nh = H0 * k;
    }
    nw = Math.max(8, nw); nh = Math.max(8, nh);
    if (texto) {
      el.style.width = Math.round(nw) + 'px'; el.style.maxWidth = 'none';
      if (canto) el.style.fontSize = (fs0 * nw / W0).toFixed(1) + 'px';
      nh = el.offsetHeight || nh;
    } else { el.style.width = Math.round(nw) + 'px'; el.style.height = Math.round(nh) + 'px'; }
    el.style.translate = `${Math.round(tx0 + (dir.includes('w') ? W0 - nw : 0))}px ${Math.round(ty0 + (dir.includes('n') ? H0 - nh : 0))}px`;
    desenharAlcas();
  };
  const soltar = () => { d.removeEventListener('pointermove', mover); d.removeEventListener('pointerup', soltar); serializar(i); salvarLogo(); desenharAlcas(); painelEditar(); };
  d.addEventListener('pointermove', mover); d.addEventListener('pointerup', soltar);
}
function comecarGiro(ev, i) {
  ev.preventDefault(); ev.stopPropagation();
  const el = st.sel.el, d = doc(i), R = retDe(el), cx = (R.l + R.r) / 2, cy = (R.t + R.b) / 2;
  const a0 = Math.atan2(ev.clientY - cy, ev.clientX - cx), r0 = parseFloat(el.style.rotate) || 0;
  antes('giro' + Math.random());
  const mover = e => {
    let g = r0 + (Math.atan2(e.clientY - cy, e.clientX - cx) - a0) * 180 / Math.PI;
    g = ((g + 540) % 360) - 180; if (e.shiftKey) g = Math.round(g / 15) * 15; else if (Math.abs(g) < 2) g = 0;
    el.style.rotate = g.toFixed(1) + 'deg';
  };
  const soltar = () => { d.removeEventListener('pointermove', mover); d.removeEventListener('pointerup', soltar); serializar(i); salvarLogo(); desenharAlcas(); painelEditar(); };
  d.addEventListener('pointermove', mover); d.addEventListener('pointerup', soltar);
}

/* ---------------- Editar texto ---------------- */
function hospedeTexto(el, i) {
  const w = win(i), r = raiz(i);
  while (el && el !== r && el.parentElement && el.parentElement !== r && !ehGrupo(el.parentElement) && w.getComputedStyle(el).display.startsWith('inline') && !el.classList.contains('rotulo') && !el.classList.contains('adesivo')) el = el.parentElement;
  return el;
}
function aoDuploClique(ev, i) {
  if (st.ferramenta !== 'sel') return;
  let el = escolher(ev.target, i); if (!el || el === raiz(i)) return;
  if (ehGrupo(el)) { st.dentro = el; selecionar(i, escolher(ev.target, i), true); return; }
  if (el.tagName === 'IMG') { selecionar(i, el); trocarFoto(); return; }
  if (el.tagName.toLowerCase() === 'svg' || !el.textContent.trim()) return;
  comecarEdicao(i, hospedeTexto(el, i), ev);
}
function comecarEdicao(i, el, ev) {
  antes('texto-' + Math.random());
  selecionar(i, el, true); el.classList.remove('__sel');
  el.contentEditable = 'true'; el.spellcheck = true; el.focus();
  st.editando = { i, el }; desenharAlcas();
  const d = doc(i);
  if (ev && d.caretRangeFromPoint) { const r = d.caretRangeFromPoint(ev.clientX, ev.clientY); if (r) { const s = d.getSelection(); s.removeAllRanges(); s.addRange(r); } }
  painelEditar();
}
function terminarEdicao() {
  const e = st.editando; if (!e) return;
  e.el.removeAttribute('contenteditable'); e.el.removeAttribute('spellcheck');
  st.editando = null; st.faixa = null; serializar(e.i); salvarLogo(); selecionar(e.i, e.el, true);
}
function limparClone(c) {
  c.querySelectorAll('#__ov').forEach(x => x.remove());
  [c, ...c.querySelectorAll('*')].forEach(x => {
    if (!x.classList) return;
    x.classList.remove('__sel', '__hov', '__multi', '__dentro');
    if (x.getAttribute('class') === '') x.removeAttribute('class');
    x.removeAttribute('contenteditable'); x.removeAttribute('spellcheck');
  });
  return c;
}
function semMidia(html) { for (const [id, url] of Object.entries(st.midia)) if (url && html.includes(url)) html = html.split(url).join('midia:' + id); return html; }
let tCamadas;
function serializar(i) {
  const d = doc(i); if (!d) return;
  const c = limparClone(d.body.cloneNode(true));
  c.classList.remove('__ferr'); if (c.getAttribute('class') === '') c.removeAttribute('class');
  st.car.slides[i].html = semMidia(c.innerHTML.trim());
  conferirSlide(i);
  clearTimeout(tCamadas); tCamadas = setTimeout(painelCamadas, 80);
}

/* ---------------- Histórico ---------------- */
function antes(chave) {
  const t = Date.now();
  if (chave && chave === st.ultimaChave && t - st.ultimaT < 1200) { st.ultimaT = t; return; }
  st.ultimaChave = chave; st.ultimaT = t;
  st.hist.push(JSON.stringify({ slides: st.car.slides, css: st.car.css || '', formato: st.car.formato, tema: st.car.tema || 'nc', fontes: st.car.fontes || [], cores: st.car.cores || [] }));
  if (st.hist.length > 80) st.hist.shift();
  st.fut = [];
}
function desfazer(volta) {
  const de = volta ? st.fut : st.hist, para = volta ? st.hist : st.fut;
  if (!de.length || !st.car) return;
  if (st.editando) terminarEdicao();
  para.push(JSON.stringify({ slides: st.car.slides, css: st.car.css || '', formato: st.car.formato, tema: st.car.tema || 'nc', fontes: st.car.fontes || [], cores: st.car.cores || [] }));
  Object.assign(st.car, JSON.parse(de.pop())); st.ultimaChave = '';
  aplicarCarrossel(true); salvarLogo();
}


/* ---------------- Ações de slide ---------------- */
async function acaoSlide(a, i) {
  const s = st.car.slides;
  if (a === 'png') return baixarSlide(i, 'png');
  if (a === 'del') { if (s.length === 1) return toast('O carrossel precisa de pelo menos 1 slide.'); if (!confirm(`Apagar o slide ${i + 1}?`)) return; }
  if (st.editando) terminarEdicao();
  antes('slide-' + a + Math.random());
  if (a === 'esq' && i > 0) [s[i - 1], s[i]] = [s[i], s[i - 1]];
  else if (a === 'dir' && i < s.length - 1) [s[i + 1], s[i]] = [s[i], s[i + 1]];
  else if (a === 'dup') s.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(s[i])), id: novoId('s'), nome: (s[i].nome || '') + ' (cópia)' });
  else if (a === 'del') s.splice(i, 1);
  else return;
  st.sel = null; st.multi = []; desenharFila(); painelEditar(); salvarLogo();
}
function escolherLayout(pos) {
  const [w, h] = dims(), z = 150 / w, T = tema();
  if (!T.combos[st.comboNovo]) st.comboNovo = Object.keys(T.combos)[0];
  const desenhar = () => {
    const c = T.combos[st.comboNovo];
    $('#layouts').innerHTML = Object.entries(B.LAYOUTS).map(([k, L]) =>
      `<button class="lay" data-k="${k}"><div class="lay-prev" style="height:${h * z}px"><iframe tabindex="-1" style="width:${w}px;height:${h}px;transform:scale(${z})" srcdoc="${esc(docSlide(L.html(c, T), st.car, false))}"></iframe></div>${L.nome}</button>`).join('');
  };
  abrirModal(`<h2>Novo slide</h2><p class="dica">Escolha as cores (combinações da marca ${esc(T.nome)}) e o layout. Depois é só editar.</p>
    <div class="combos">${Object.entries(T.combos).map(([k, c]) => `<button class="combo ${k === st.comboNovo ? 'ativo' : ''}" data-c="${k}"><i style="background:${hexNome(c.bg)}"></i>${esc(c.nome)}</button>`).join('')}</div>
    <div class="layouts" id="layouts"></div>`, true);
  desenhar();
  $('#modal').querySelector('.combos').onclick = ev => { const b = ev.target.closest('.combo'); if (!b) return; st.comboNovo = b.dataset.c; $('#modal').querySelectorAll('.combo').forEach(x => x.classList.toggle('ativo', x === b)); desenhar(); };
  $('#layouts').onclick = ev => {
    const b = ev.target.closest('.lay'); if (!b) return;
    const L = B.LAYOUTS[b.dataset.k]; antes('novo-slide' + Math.random());
    st.car.slides.splice(pos, 0, { id: novoId('s'), nome: L.nome, html: L.html(T.combos[st.comboNovo], T) });
    fecharModal(); desenharFila(); salvarLogo();
    setTimeout(() => { document.querySelector(`.card[data-i="${pos}"]`)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); }, 100);
  };
}

/* ---------------- Painel: Editar ---------------- */
const cs = () => win(st.sel.i).getComputedStyle(st.sel.el);
function hexDe(rgb) { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(rgb || ''); if (!m || m[4] === '0') return null; return '#' + [m[1], m[2], m[3]].map(n => (+n).toString(16).padStart(2, '0')).join('').toUpperCase(); }
function nomeCor(hex) { return (paleta().find(([, h]) => h.toUpperCase() === hex) || [])[0] || null; }
function amostras(atual, acao, comNada) {
  const nm = nomeCor(atual);
  return `<div class="amostras" data-acao="${acao}">${comNada ? `<button class="amostra nada ${!atual ? 'ativa' : ''}" data-cor="" title="Sem cor"></button>` : ''}
    ${paleta().map(([n, h]) => `<button class="amostra ${nm === n ? 'ativa' : ''}" data-cor="var(--${n})" style="background:${h}" title="${n}"></button>`).join('')}
    <input type="color" value="${atual || '#5A3A2E'}" data-livre="1" title="Outra cor (fora da paleta)"></div>`;
}
function campo(rot, prop, val, min, max, passo = 1, un = 'px') {
  return `<div class="campo"><label>${rot}</label><input type="range" data-p="${prop}" data-un="${un}" min="${min}" max="${max}" step="${passo}" value="${val}"><input type="number" data-p="${prop}" data-un="${un}" step="${passo}" value="${val}"></div>`;
}
function fontesDisponiveis() { return [...new Set([...(tema().fontes || []), ...((st.car.fontes) || []).map(f => f.nome)])]; }
function seletorFonte(atual) {
  const l = fontesDisponiveis();
  return `<select data-fonte="1"><option value="">Padrão do tema</option>${l.map(f => `<option value="${esc(f)}" ${atual === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}
    ${atual && !l.includes(atual) ? `<option selected value="${esc(atual)}">${esc(atual)}</option>` : ''}<option value="+">+ Outra fonte do Google…</option></select>`;
}
const PESOS = [[100, 'Fino'], [200, 'Extra leve'], [300, 'Leve'], [400, 'Regular'], [500, 'Médio'], [600, 'Semi'], [700, 'Negrito'], [800, 'Extra'], [900, 'Black']];
function botoesAlinhar(varios) {
  return `<div class="campo duplo"><label>${varios ? 'Alinhar entre si' : 'No slide'}</label><div class="grupo-btn alinhar">
    <button class="btn-seg" data-alinhar="l" title="Esquerda">⇤</button><button class="btn-seg" data-alinhar="c" title="Centro horizontal">↔</button><button class="btn-seg" data-alinhar="r" title="Direita">⇥</button>
    <button class="btn-seg" data-alinhar="t" title="Topo">⤒</button><button class="btn-seg" data-alinhar="m" title="Meio vertical">↕</button><button class="btn-seg" data-alinhar="b" title="Base">⤓</button>
    ${varios ? '<button class="btn-seg" data-distribuir="x" title="Distribuir na horizontal">⋯</button><button class="btn-seg" data-distribuir="y" title="Distribuir na vertical">⋮</button>' : ''}</div></div>`;
}
function painelEditar() {
  const p = $('#abaEditar');
  if (!st.car) { p.innerHTML = '<p class="dica">Abra um carrossel.</p>'; return; }
  if (!st.sel) {
    p.innerHTML = `<div class="sec"><span class="sec-t terracota">Como editar</span>
      <p class="dica"><b>Clique</b> seleciona · <b>Shift + clique</b> soma vários · arraste no fundo para <b>laçar</b>.<br><b>Duplo clique</b> escreve no texto (ou entra no grupo).<br><b>Arraste</b> para mover: as <b>guias rosa</b> alinham sozinhas (Alt solta).<br><b>Alças</b> mudam o tamanho; a bolinha de cima <b>gira</b>.<br><b>Ctrl+C / Ctrl+V</b> copia e cola, até entre slides e carrosséis. <b>Ctrl+G</b> agrupa.<br><b>Ctrl+Z</b> desfaz · <b>Delete</b> apaga · <b>setas</b> ajustam.</p></div>
      <div class="sec"><span class="sec-t mostarda">Ferramentas</span><p class="dica"><b>V</b> selecionar · <b>H</b> mão · <b>T</b> texto · <b>R</b> retângulo · <b>O</b> elipse · <b>L</b> linha · <b>A</b> seta · <b>P</b> caneta de vetor · <b>B</b> lápis · <b>C</b> comentário · <b>Espaço</b> segura para arrastar a tela · <b>Ctrl + roda</b> zoom</p></div>
      ${tema().regras ? '<div class="sec"><span class="sec-t salvia">Dica da marca</span><p class="dica">No máximo <b>3 cores da marca por slide</b> e <b>uma palavra em destaque</b> por manchete. O botão “Conferir marca” avisa quando passar.</p></div>' : ''}`;
    return;
  }
  const { i, el } = st.sel, r = raiz(i); if (!r || !win(i)) return;
  const c = cs(), ehRaiz = el === r, ehImg = el.tagName === 'IMG', ehSvg = el.tagName.toLowerCase() === 'svg', ehDes = el.classList.contains('desenho'), grupo = ehGrupo(el);
  const temTexto = !ehImg && !ehSvg && !grupo && !!el.textContent.trim();
  const cam = []; let n = el; while (n && n !== r.parentElement) { cam.unshift(n); n = n.parentElement; }
  let h = `<div class="migalha">${cam.map((x, k) => `<button data-cam="${k}" class="${x === el ? 'atual' : ''}">${esc(x === r ? 'Slide' : nomeCamada(x, true))}</button>`).join('')}</div>`;
  if (st.multi.length) {
    p.innerHTML = h + `<div class="sec"><span class="sec-t terracota">${selEls().length} elementos</span>
      <p class="dica">Shift + clique soma ou tira. Arraste qualquer um para mover todos.</p>${botoesAlinhar(true)}
      <div class="grupo-btn" style="margin-top:10px"><button class="btn claro" data-agrupar="1">▣ Agrupar</button><button class="btn claro" data-copiar="1">Copiar</button><button class="btn claro" data-dup="1">⧉ Duplicar</button><button class="btn perigo" data-del="1">🗑 Apagar</button></div></div>`;
    return;
  }
  if (st.editando) {
    h += `<div class="sec"><span class="sec-t mostarda">Escrevendo</span><p class="dica">Selecione uma palavra e toque numa cor para <b>destacar</b>. Enter quebra a linha. Esc termina.</p>
      <div class="amostras" data-acao="destaque">${paleta().filter(([n]) => n !== 'branco').map(([n, hx]) => `<button class="amostra" data-cor="var(--${n})" style="background:${hx}" title="${n}"></button>`).join('')}
      <button class="btn-seg" data-cor="tirar">tirar</button></div>
      <div class="grupo-btn"><button class="btn-seg" data-cmd="bold">Negrito</button><button class="btn-seg" data-cmd="italic">Itálico</button><button class="btn-seg" data-fim="1">Pronto ✓</button></div></div>`;
  }
  if (ehRaiz) {
    h += `<div class="sec"><span class="sec-t terracota">Fundo do slide</span>${amostras(hexDe(c.backgroundColor), 'fundo-raiz')}
      <p class="dica">O texto do slide acompanha a cor do fundo.</p></div>
      <div class="sec"><span class="sec-t salvia">Margens</span>${campo('Margem', 'padding', parseInt(c.paddingLeft), 0, 200, 4)}${campo('Espaço', 'gap', parseInt(c.rowGap) || 0, 0, 120, 2)}</div>`;
  }
  if (grupo && !ehMoldura(el)) h += `<div class="sec"><span class="sec-t salvia">Grupo</span><p class="dica">Arraste para mover tudo junto. <b>Duplo clique</b> entra no grupo para mexer num item só.</p><button class="btn claro" data-desagrupar="1">Desagrupar (Ctrl+Shift+G)</button></div>`;
  if (temTexto) {
    const fam = (el.style.fontFamily || '').replace(/["']/g, '').split(',')[0].trim();
    h += `<div class="sec"><span class="sec-t terracota">Texto</span>
      ${amostras(hexDe(c.color), 'color')}
      ${campo('Tamanho', 'font-size', Math.round(parseFloat(c.fontSize)), 12, 400)}
      <div class="campo duplo"><label>Fonte</label>${seletorFonte(fam)}</div>
      <div class="campo duplo"><label>Peso</label><select data-setsel="font-weight">${PESOS.map(([w, t]) => `<option value="${w}" ${+c.fontWeight === w ? 'selected' : ''}>${w} · ${t}</option>`).join('')}</select></div>
      <div class="campo duplo"><label>Estilo</label><div class="grupo-btn">
        <button class="btn-seg ${c.fontStyle === 'italic' ? 'ativo' : ''}" data-tog="font-style" data-on="italic"><i>Itálico</i></button>
        <button class="btn-seg ${c.textTransform === 'uppercase' ? 'ativo' : ''}" data-tog="text-transform" data-on="uppercase">MAIÚSC.</button>
        <button class="btn-seg ${c.textShadow !== 'none' ? 'ativo' : ''}" data-tog="text-shadow" data-on="0 2px 14px rgba(0,0,0,.55)">Sombra</button></div></div>
      ${campo('Entrelinha', 'line-height', (parseFloat(c.lineHeight) / parseFloat(c.fontSize) || 1.2).toFixed(2), .7, 2, .01, '')}
      ${campo('Espaçamento', 'letter-spacing', (parseFloat(c.letterSpacing) / parseFloat(c.fontSize) * 100 || 0).toFixed(1), -8, 30, .5, 'pct')}
      <div class="campo duplo"><label>Alinhar texto</label><div class="grupo-btn">${[['left', 'Esq.'], ['center', 'Centro'], ['right', 'Dir.']].map(([v, t]) => `<button class="btn-seg ${c.textAlign === v || (v === 'left' && c.textAlign === 'start') ? 'ativo' : ''}" data-set="text-align" data-v="${v}">${t}</button>`).join('')}</div></div>
      ${st.editando ? '' : '<button class="btn claro cheio" data-editar="1">✎ Escrever neste texto</button>'}</div>`;
  }
  if (ehSvg) {
    if (ehDes) {
      const temPreench = !!el.querySelector('path:not(.ponta)');
      h += `<div class="sec"><span class="sec-t terracota">Traço</span>${amostras(hexDe(c.color), 'color')}
        ${campo('Espessura', '--traco', parseFloat(el.style.getPropertyValue('--traco')) || 10, 1, 80)}
        ${temPreench ? `<p class="dica">Preenchimento</p>${amostras(null, '--preench', true)}` : ''}</div>`;
    } else if (el.classList.contains('pontos')) h += `<div class="sec"><span class="sec-t terracota">Cores dos pontos</span><p class="dica">Ponto 1</p>${amostras(null, 'var-a')}<p class="dica">Ponto 2 (a interseção fica sempre branca)</p>${amostras(null, 'var-b')}</div>`;
    else h += `<div class="sec"><span class="sec-t terracota">Cor</span>${amostras(hexDe(c.color), 'color')}</div>`;
    h += `<div class="sec"><span class="sec-t salvia">Tamanho</span>${campo('Largura', 'width', Math.round(parseFloat(c.width)), 8, 1600)}${campo('Altura', 'height', Math.round(parseFloat(c.height)), 8, 2000)}</div>`;
  }
  if (ehImg) {
    const op = (c.objectPosition || '50% 30%').split(' ').map(v => parseFloat(v));
    h += `<div class="sec"><span class="sec-t chocolate">Foto</span><button class="btn mostarda cheio" data-foto="1">Trocar foto</button>
      <p class="dica" style="margin-top:10px">Ajuste o foco para o <b>rosto ficar inteiro</b>.</p>
      ${campo('Foco ↔', 'opx', op[0] || 50, 0, 100, 1, '%')}${campo('Foco ↕', 'opy', isNaN(op[1]) ? 30 : op[1], 0, 100, 1, '%')}
      ${campo('Largura', 'width', parseInt(c.width), 40, dims()[0], 2)}${campo('Altura', 'height', parseInt(c.height), 40, dims()[1], 2)}
      ${campo('Cantos', 'border-radius', parseInt(c.borderTopLeftRadius) || 0, 0, 600, 2)}</div>`;
  }
  if (!ehRaiz && !ehImg && !ehSvg && (!grupo || ehMoldura(el))) {
    const borda = c.borderTopStyle !== 'none' && parseFloat(c.borderTopWidth) > 0;
    h += `<div class="sec"><span class="sec-t salvia">Caixa</span><p class="dica">Fundo</p>${amostras(hexDe(c.backgroundColor), 'background', true)}
      <p class="dica">Borda</p>${amostras(borda ? hexDe(c.borderTopColor) : null, 'borda', true)}
      ${borda ? campo('Espessura', 'border-width', parseInt(c.borderTopWidth), 1, 40) : ''}
      ${campo('Cantos', 'border-radius', parseInt(c.borderTopLeftRadius) || 0, 0, 600, 2)}${campo('Respiro', 'padding', parseInt(c.paddingTop) || 0, 0, 160, 2)}
      ${campo('Largura', 'width', Math.round(parseFloat(c.width)) || 0, 10, Math.round(dims()[0] * 1.5), 2)}
      ${temTexto ? '' : campo('Altura', 'height', Math.round(parseFloat(c.height)) || 0, 4, Math.round(dims()[1] * 1.5), 2)}</div>`;
  }
  if (window.secoesPro) h += secoesPro(el, { ehRaiz, ehImg, ehSvg, ehDes, grupo, temTexto, c });
  if (!ehRaiz) {
    const [tx, ty] = translateDe(el);
    h += `<div class="sec"><span class="sec-t mostarda">Posição</span>${botoesAlinhar(false)}
      ${campo('Mover ↔', 'tx', tx, -dims()[0], dims()[0])}${campo('Mover ↕', 'ty', ty, -dims()[1], dims()[1])}
      ${campo('Girar', 'rotate', parseFloat(el.style.rotate) || 0, -180, 180, 1, 'deg')}
      ${campo('Opacidade', 'opacity', Math.round(parseFloat(c.opacity) * 100), 0, 100, 1, 'op')}
      <div class="grupo-btn"><button class="btn-seg" data-ordem="1">↑ Pra frente</button><button class="btn-seg" data-ordem="-1">↓ Pra trás</button>
      <button class="btn-seg ${el.dataset.trava ? 'ativo' : ''}" data-travar="1">${el.dataset.trava ? '🔒 Travado' : '🔓 Travar'}</button>
      <button class="btn-seg ${el.dataset.oculto ? 'ativo' : ''}" data-ocultar="1">${el.dataset.oculto ? '🙈 Oculto' : '👁 Ocultar'}</button>
      <button class="btn-seg" data-zerar="1">Voltar ao lugar</button></div></div>
      <div class="sec"><div class="grupo-btn"><button class="btn claro" data-copiar="1">Copiar</button><button class="btn claro" data-dup="1">⧉ Duplicar</button><button class="btn perigo" data-del="1">🗑 Apagar</button></div></div>`;
  }
  p.innerHTML = h;
}
function aplicarEstilo(prop, valor, un) {
  const { i, el } = st.sel; antes('est-' + prop);
  if (prop === 'tx' || prop === 'ty') { const [tx, ty] = translateDe(el); el.style.translate = prop === 'tx' ? `${valor}px ${ty}px` : `${tx}px ${valor}px`; }
  else if (prop === 'opx' || prop === 'opy') { const op = (el.style.objectPosition || cs().objectPosition || '50% 30%').split(' '); if (prop === 'opx') op[0] = valor + '%'; else op[1] = valor + '%'; el.style.objectPosition = op.join(' '); }
  else if (un === 'pct') el.style.letterSpacing = (valor / 100) + 'em';
  else if (un === 'op') el.style.opacity = valor / 100;
  else if (un === 'deg') el.style.rotate = valor + 'deg';
  else if (un === 'blur') el.style.filter = +valor ? `blur(${valor}px)` : '';
  else { if (prop === 'font-size' && ehTexto(el)) el.style.maxWidth = el.style.maxWidth || ''; el.style.setProperty(prop, un ? valor + un : valor); if (prop === 'border-width') el.style.borderStyle = 'solid'; }
  serializar(i); salvarLogo(); desenharAlcas();
}
function aplicarCor(acao, cor) {
  const { i, el } = st.sel;
  if (acao === 'destaque') return destacar(cor);
  antes('cor-' + acao);
  if (acao === 'fundo-raiz') {
    [...el.classList].filter(c => c.startsWith('bg-')).forEach(c => el.classList.remove(c)); el.style.background = '';
    const n = (/--([\w-]+)/.exec(cor) || [])[1];
    if (n && paleta().some(p => p[0] === n)) el.classList.add('bg-' + n); else el.style.background = cor;
  } else if (acao === 'var-a' || acao === 'var-b') el.style.setProperty(acao === 'var-a' ? '--a' : '--b', cor);
  else if (acao.startsWith('--')) { if (cor) el.style.setProperty(acao, cor); else el.style.removeProperty(acao); }
  else if (acao === 'borda') { if (cor) { el.style.borderColor = cor; el.style.borderStyle = 'solid'; if (!parseFloat(cs().borderTopWidth)) el.style.borderWidth = '6px'; } else { el.style.border = ''; el.style.borderStyle = 'none'; } }
  else if (acao === 'background') el.style.background = cor;
  else el.style.color = cor;
  serializar(i); salvarLogo(); painelEditar(); desenharCabecalhos();
}
function destacar(cor) {
  const e = st.editando; if (!e) return;
  const d = doc(e.i), s = d.getSelection();
  let r = s.rangeCount ? s.getRangeAt(0) : st.faixa;
  if (!r || r.collapsed) return toast('Selecione a palavra primeiro.');
  if (cor === 'tirar') {
    const sp = (r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement).closest('span[style*="color"]');
    if (sp && e.el.contains(sp) && sp !== e.el) sp.replaceWith(...sp.childNodes);
  } else {
    const sp = d.createElement('span'); sp.style.color = cor;
    try { sp.append(r.extractContents()); r.insertNode(sp); } catch (x) { return toast('Não deu para destacar essa parte.'); }
    s.removeAllRanges(); const nr = d.createRange(); nr.selectNodeContents(sp); s.addRange(nr);
  }
  serializar(e.i); salvarLogo();
}
function desenharCabecalhos() {
  st.car.slides.forEach((s, i) => {
    const cor = bgDoSlide(s.html), n = document.querySelector(`.card[data-i="${i}"] .card-num`);
    if (n) { n.style.background = cor; n.style.color = textoSobre(cor); }
  });
}
function alinhar(como) {
  const els = selEls().filter(e => !e.dataset.trava); if (!els.length) return;
  const i = st.sel.i, r = raiz(i);
  const A = els.length > 1 ? uniao(els.map(retDe)) : { l: 0, t: 0, r: r.offsetWidth, b: r.offsetHeight };
  antes('alinhar' + Math.random());
  els.forEach(e => {
    const R = retDe(e); let dx = 0, dy = 0;
    if (como === 'l') dx = A.l - R.l; if (como === 'r') dx = A.r - R.r; if (como === 'c') dx = (A.l + A.r) / 2 - (R.l + R.r) / 2;
    if (como === 't') dy = A.t - R.t; if (como === 'b') dy = A.b - R.b; if (como === 'm') dy = (A.t + A.b) / 2 - (R.t + R.b) / 2;
    moverPor(e, dx, dy);
  });
  serializar(i); salvarLogo(); desenharAlcas(); painelEditar();
}
function distribuir(eixo) {
  const els = selEls().filter(e => !e.dataset.trava); if (els.length < 3) return toast('Selecione 3 ou mais para distribuir.');
  const i = st.sel.i, k = eixo === 'x' ? ['l', 'r'] : ['t', 'b'];
  const it = els.map(e => ({ e, R: retDe(e) })).sort((a, b) => a.R[k[0]] - b.R[k[0]]);
  const ini = it[0].R[k[0]], fim = it[it.length - 1].R[k[1]], soma = it.reduce((s, x) => s + x.R[k[1]] - x.R[k[0]], 0), vao = (fim - ini - soma) / (it.length - 1);
  antes('distribuir' + Math.random()); let pos = ini;
  it.forEach(x => { const d = pos - x.R[k[0]]; moverPor(x.e, eixo === 'x' ? d : 0, eixo === 'y' ? d : 0); pos += x.R[k[1]] - x.R[k[0]] + vao; });
  serializar(i); salvarLogo(); desenharAlcas();
}
function ordem(dir) {
  const { i } = st.sel; antes('ordem' + Math.random());
  selEls().forEach(el => { if (dir > 0 && el.nextElementSibling && el.nextElementSibling.id !== '__ov') el.nextElementSibling.after(el); else if (dir < 0 && el.previousElementSibling) el.previousElementSibling.before(el); });
  serializar(i); salvarLogo(); desenharAlcas();
}

/* ---------------- Grupos, copiar e colar, apagar, duplicar ---------------- */
function agrupar() {
  const els = selEls(); if (!st.sel || els.length < 2) return toast('Selecione 2 ou mais (Shift + clique ou laço).');
  const i = st.sel.i, pai = els[0].parentElement, w = win(i);
  if (!els.every(e => e.parentElement === pai)) return toast('Para agrupar, os elementos precisam estar no mesmo nível (veja em Camadas).');
  const soltos = els.map(e => ['absolute', 'fixed'].includes(w.getComputedStyle(e).position));
  if (soltos.some(Boolean) && !soltos.every(Boolean)) return toast('Agrupe só elementos soltos, ou só elementos do fluxo do slide.');
  antes('grupo' + Math.random());
  const g = doc(i).createElement('div'), ord = [...pai.children].filter(c => els.includes(c));
  if (soltos[0]) { g.className = 'grupo-livre'; ord[ord.length - 1].after(g); }
  else {
    const pc = w.getComputedStyle(pai); g.className = 'grupo';
    if (pc.display.includes('flex')) g.style.cssText = `display:flex;flex-direction:${pc.flexDirection};gap:${pc.rowGap} ${pc.columnGap};align-items:${pc.alignItems}`;
    ord[0].before(g);
  }
  ord.forEach(e => g.append(e));
  serializar(i); salvarLogo(); selecionar(i, g); toast('Agrupado ✓ (duplo clique entra no grupo)');
}
function desagrupar() {
  const el = st.sel?.el; if (!ehGrupo(el)) return toast('Selecione um grupo.');
  const i = st.sel.i; antes('desagrupar' + Math.random());
  const [gx, gy] = translateDe(el), filhos = [...el.children];
  filhos.forEach(f => { if (gx || gy) moverPor(f, gx, gy); el.before(f); });
  el.remove(); st.dentro = null; serializar(i); salvarLogo(); selecionarVarios(i, filhos);
}
function copiar(cortar) {
  if (!st.sel) return; const i = st.sel.i, els = selEls().filter(e => e !== raiz(i)); if (!els.length) return;
  const w = win(i);
  st.clip = { car: st.carId, de: i, html: els.map(e => {
    const c = limparClone(e.cloneNode(true));
    if (!['absolute', 'fixed'].includes(w.getComputedStyle(e).position)) {
      // elemento do fluxo vira solto no mesmo lugar, para não empurrar o layout do slide onde for colado
      const R = retDe(e), cs0 = w.getComputedStyle(e);
      c.classList.add('livre'); c.style.translate = ''; c.style.margin = '0';
      c.style.left = Math.round(R.l) + 'px'; c.style.top = Math.round(R.t) + 'px'; c.style.width = Math.round(R.r - R.l) + 'px';
      if (cs0.alignSelf === 'flex-start' || /inline/.test(cs0.display)) c.style.width = 'max-content';
    }
    return semMidia(c.outerHTML);
  }) };
  try { localStorage.setItem('studio-clip', JSON.stringify(st.clip)); } catch (e) {}
  if (cortar) apagarSel(); toast(`${cortar ? 'Recortado' : 'Copiado'} ✓ · Ctrl+V cola em qualquer slide`);
}
async function colar() {
  let clip = st.clip; if (!clip) try { clip = JSON.parse(localStorage.getItem('studio-clip')); } catch (e) {}
  if (!clip || !st.car) return;
  const i = st.sel ? st.sel.i : Math.min(st.ultimoI || 0, st.car.slides.length - 1), r = raiz(i); if (!r) return;
  await garantirMidia(clip.html.join(' '));
  antes('colar' + Math.random());
  const mesmo = clip.car === st.carId && clip.de === i;
  const novos = clip.html.map(h => { const t = doc(i).createElement('template'); t.innerHTML = trocaMidia(h).trim(); const el = t.content.firstElementChild; if (mesmo) moverPor(el, 24, 24); r.append(el); return el; });
  clip.de = -1; serializar(i); salvarLogo(); selecionarVarios(i, novos);
}
function aoColar(e) {
  if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
  clearTimeout(st.colarPend);
  if (st.editando) { e.preventDefault(); const t = e.clipboardData?.getData('text/plain') || ''; doc(st.editando.i).execCommand('insertText', false, t); return; }
  const f = [...(e.clipboardData?.files || [])].find(f => f.type.startsWith('image/'));
  e.preventDefault();
  if (f) { st.fotoNova = true; subirFoto(f); } else colar();
}
function apagarSel() {
  if (!st.sel) return; const i = st.sel.i, els = selEls().filter(e => e !== raiz(i)); if (!els.length) return;
  antes('del' + Math.random()); els.forEach(e => e.remove()); serializar(i); salvarLogo(); selecionar(i, raiz(i));
}
function duplicarSel() {
  if (!st.sel) return; const i = st.sel.i, els = selEls().filter(e => e !== raiz(i)); if (!els.length) return;
  antes('dup' + Math.random());
  const novos = els.map(el => { const c = limparClone(el.cloneNode(true)); moverPor(c, 30, 30); el.after(c); return c; });
  serializar(i); salvarLogo(); selecionarVarios(i, novos);
}

/* ---------------- Painel: Camadas ---------------- */
const NOMES = { manchete: 'Manchete', titulo: 'Título', sub: 'Subtítulo', corpo: 'Texto', mini: 'Texto pequeno', kicker: 'Chamada', rotulo: 'Rótulo', nota: 'Notinha', adesivo: 'Adesivo', numero: 'Número',
  play: 'Ícone', pontos: 'Pontos cruzados', ponto: 'Ponto', circulo: 'Círculo', bloco: 'Bloco', linha: 'Linha', foto: 'Foto', 'foto-cheia': 'Foto de fundo', veu: 'Véu', logo: 'Logo', simbolo: 'Símbolo',
  grupo: 'Grupo', 'grupo-livre': 'Grupo', desenho: 'Desenho', forma: 'Forma', rodape: 'Rodapé', lista: 'Lista', espaco: 'Espaço', coluna: 'Coluna', 'linha-flex': 'Linha de itens', regua: 'Régua', recorte: 'Moldura', granulado: 'Granulado', shader: 'Fundo shader', caminho: 'Vetor' };
function nomeCamada(el, curto) {
  if (el.dataset.nome) return el.dataset.nome;
  const cl = [...el.classList].find(c => NOMES[c]);
  const n = cl ? NOMES[cl] : el.tagName === 'IMG' ? 'Imagem' : el.tagName.toLowerCase() === 'svg' ? 'Ícone' : /^(H1|H2|H3|P|SPAN|LI)$/.test(el.tagName) ? 'Texto' : el.tagName === 'UL' ? 'Lista' : 'Caixa';
  if (curto || ehGrupo(el) || el.tagName.toLowerCase() === 'svg') return n;
  const t = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 26);
  return t ? `${n} · ${t}` : n;
}
function filhosCamada(el) {
  if (el.tagName === 'IMG' || el.tagName.toLowerCase() === 'svg') return [];
  if ([...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && !ehGrupo(el)) return [];
  if (TEXTO_CL.some(c => el.classList.contains(c))) return [];
  return [...el.children].filter(c => c.id !== '__ov');
}
const elPorCaminho = (i, c) => String(c).split('/').reduce((el, k) => el && el.children[+k], raiz(i));
function painelCamadas() {
  const p = $('#abaCamadas'); if (!p || p.hidden) return;
  if (!st.car) { p.innerHTML = ''; return; }
  const i = st.sel ? st.sel.i : Math.min(st.ultimoI || 0, st.car.slides.length - 1), r = raiz(i);
  if (!r) { p.innerHTML = '<p class="dica">Carregando…</p>'; return; }
  const sel = new Set(selEls()), linhas = [];
  const passar = (el, prof, cam) => {
    const kids = filhosCamada(el), chave = i + ':' + cam, aberto = st.abertos.has(chave) || (kids.length && [...sel].some(s => el !== s && el.contains(s)));
    linhas.push(`<div class="camada ${sel.has(el) ? 'sel' : ''} ${el.dataset.oculto ? 'oculta' : ''}" draggable="true" data-c="${cam}" style="padding-left:${6 + prof * 16}px">
      ${kids.length ? `<button class="cam-seta" data-abrir="${chave}">${aberto ? '▾' : '▸'}</button>` : '<span class="cam-seta"></span>'}
      <span class="cam-nome" title="Duplo clique renomeia">${esc(nomeCamada(el))}</span>
      <button class="cam-b" data-olho="${cam}" title="Mostrar ou ocultar">${el.dataset.oculto ? '🙈' : '👁'}</button>
      <button class="cam-b" data-trava="${cam}" title="Travar ou destravar">${el.dataset.trava ? '🔒' : '🔓'}</button></div>`);
    if (aberto) [...kids].reverse().forEach(k => passar(k, prof + 1, cam + '/' + [...el.children].indexOf(k)));
  };
  [...r.children].filter(k => k.id !== '__ov').reverse().forEach(k => passar(k, 0, String([...r.children].indexOf(k))));
  p.innerHTML = `<div class="sec"><span class="sec-t terracota">Camadas · slide ${i + 1}</span>
    <p class="dica">Em cima = na frente. Arraste para mudar a ordem. Clique seleciona (Shift soma). Duplo clique renomeia.</p>
    <div class="grupo-btn" style="margin-bottom:8px"><button class="btn-seg" data-cam-acao="agrupar">▣ Agrupar</button><button class="btn-seg" data-cam-acao="desagrupar">Desagrupar</button><button class="btn-seg" data-cam-acao="slide">Selecionar o slide</button></div>
    <div class="camadas">${linhas.join('') || '<p class="dica">Slide vazio.</p>'}</div></div>`;
}
function ligarCamadas() {
  const p = $('#abaCamadas'); let arrastando = null;
  const slideI = () => st.sel ? st.sel.i : Math.min(st.ultimoI || 0, st.car.slides.length - 1);
  p.addEventListener('click', ev => {
    const i = slideI(), b = ev.target.closest('button');
    if (b?.dataset.abrir) { st.abertos.has(b.dataset.abrir) ? st.abertos.delete(b.dataset.abrir) : st.abertos.add(b.dataset.abrir); return painelCamadas(); }
    if (b?.dataset.camAcao) { const a = b.dataset.camAcao; return a === 'agrupar' ? agrupar() : a === 'desagrupar' ? desagrupar() : selecionar(i, raiz(i)); }
    if (b?.dataset.olho || b?.dataset.trava) {
      const el = elPorCaminho(i, b.dataset.olho || b.dataset.trava), k = b.dataset.olho ? 'oculto' : 'trava'; if (!el) return;
      antes('cam' + Math.random()); if (el.dataset[k]) delete el.dataset[k]; else el.dataset[k] = '1';
      serializar(i); salvarLogo(); painelCamadas(); desenharAlcas(); if (st.sel?.el === el) painelEditar(); return;
    }
    const row = ev.target.closest('.camada'); if (!row) return;
    const el = elPorCaminho(i, row.dataset.c); if (!el) return;
    if (st.editando) terminarEdicao();
    if (ev.shiftKey) alternarMulti(i, el); else { st.dentro = ehGrupo(el.parentElement) ? el.parentElement : null; selecionar(i, el, true); }
  });
  p.addEventListener('dblclick', ev => {
    const row = ev.target.closest('.camada'); if (!row || ev.target.closest('button')) return;
    const i = slideI(), el = elPorCaminho(i, row.dataset.c); if (!el) return;
    const n = prompt('Nome da camada:', el.dataset.nome || nomeCamada(el, true)); if (n == null) return;
    antes('nome' + Math.random()); if (n.trim()) el.dataset.nome = n.trim(); else delete el.dataset.nome;
    serializar(i); salvarLogo(); painelCamadas();
  });
  p.addEventListener('dragstart', ev => { const row = ev.target.closest('.camada'); if (!row) return; arrastando = row.dataset.c; ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', arrastando); });
  p.addEventListener('dragover', ev => { const row = ev.target.closest('.camada'); if (!row || arrastando == null) return; ev.preventDefault(); p.querySelectorAll('.alvo').forEach(x => x.classList.remove('alvo')); row.classList.add('alvo'); });
  p.addEventListener('drop', ev => {
    ev.preventDefault(); const row = ev.target.closest('.camada'); p.querySelectorAll('.alvo').forEach(x => x.classList.remove('alvo'));
    if (!row || arrastando == null || row.dataset.c === arrastando) return;
    const i = slideI(), a = elPorCaminho(i, arrastando), b = elPorCaminho(i, row.dataset.c); arrastando = null;
    if (!a || !b) return;
    if (a.parentElement !== b.parentElement) return toast('Dá para reordenar só dentro do mesmo nível. Para mudar de grupo, use Agrupar/Desagrupar.');
    antes('camada-ordem' + Math.random());
    const irm = [...a.parentElement.children]; if (irm.indexOf(a) < irm.indexOf(b)) b.after(a); else b.before(a);
    serializar(i); salvarLogo(); selecionar(i, a, true);
  });
  p.addEventListener('dragend', () => { arrastando = null; p.querySelectorAll('.alvo').forEach(x => x.classList.remove('alvo')); });
}

/* ---------------- Ferramentas de desenho ---------------- */
const FERR = { sel: 'Selecionar (V)', mao: 'Mão (H)', texto: 'Texto (T)', ret: 'Retângulo (R)', elipse: 'Elipse (O)', linha: 'Linha (L)', seta: 'Seta (A)', caneta: 'Caneta de vetor (P)', lapis: 'Lápis (B)', comentario: 'Comentário (C)' };
function ferramenta(f) {
  st.ferramenta = f;
  document.querySelectorAll('#ferramentas [data-ferr]').forEach(b => b.classList.toggle('ativa', b.dataset.ferr === f));
  st.frames.forEach(fr => fr?.contentDocument?.body?.classList.toggle('__ferr', f !== 'sel'));
  if (f !== 'sel') { if (st.editando) terminarEdicao(); toast(FERR[f] + ': ' + ((window.DICA_FERR || {})[f] || 'clique e arraste no slide.') + ' Esc volta.'); }
  desenharAlcas();
}
function elDe(i, html) { const t = doc(i).createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function geomLinha(el, x1, y1, x2, y2, seta) {
  const pad = 40, l = Math.min(x1, x2) - pad, t = Math.min(y1, y2) - pad, w = Math.abs(x2 - x1) + pad * 2, h = Math.abs(y2 - y1) + pad * 2;
  Object.assign(el.style, { left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px' });
  el.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const ln = el.querySelector('line'); const a = Math.atan2(y2 - y1, x2 - x1), tam = seta ? 34 : 0;
  const f1 = v => (+v).toFixed(1);
  ln.setAttribute('x1', f1(x1 - l)); ln.setAttribute('y1', f1(y1 - t)); ln.setAttribute('x2', f1(x2 - l - Math.cos(a) * tam * .6)); ln.setAttribute('y2', f1(y2 - t - Math.sin(a) * tam * .6));
  const p = el.querySelector('.ponta');
  if (p) { const tx = x2 - l, ty = y2 - t, q = (k) => `${(tx - tam * Math.cos(a + k)).toFixed(1)},${(ty - tam * Math.sin(a + k)).toFixed(1)}`; p.setAttribute('d', `M${tx.toFixed(1)},${ty.toFixed(1)} L${q(.45)} L${q(-.45)} Z`); }
}
function geomCaneta(el, pts) {
  const pad = 20, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const l = Math.min(...xs) - pad, t = Math.min(...ys) - pad, w = Math.max(...xs) - Math.min(...xs) + pad * 2, h = Math.max(...ys) - Math.min(...ys) + pad * 2;
  Object.assign(el.style, { left: l + 'px', top: t + 'px', width: w + 'px', height: h + 'px' });
  el.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const P = pts.map(([x, y]) => [+(x - l).toFixed(1), +(y - t).toFixed(1)]);
  let d = `M${P[0][0]},${P[0][1]}`;
  for (let k = 1; k < P.length - 1; k++) { const mx = ((P[k][0] + P[k + 1][0]) / 2).toFixed(1), my = ((P[k][1] + P[k + 1][1]) / 2).toFixed(1); d += ` Q${P[k][0]},${P[k][1]} ${mx},${my}`; }
  if (P.length > 1) d += ` L${P[P.length - 1][0]},${P[P.length - 1][1]}`;
  el.querySelector('path').setAttribute('d', d);
}
function comecarDesenho(ev, i) {
  if (window.ferramentasExtras && ferramentasExtras[st.ferramenta]) return ferramentasExtras[st.ferramenta](ev, i);
  ev.preventDefault();
  const f = st.ferramenta, d = doc(i), r = raiz(i), x0 = ev.clientX, y0 = ev.clientY;
  const fundo = hexDe(win(i).getComputedStyle(r).backgroundColor), T = tema();
  const nomes = [T.desenho, ...Object.values(T.combos).map(c => c.dest), ...paleta().map(p => p[0])].filter(n => hexNome(n));
  const cor = `var(--${nomes.find(n => hexNome(n).toUpperCase() !== fundo && n !== 'branco') || nomes[0]})`;
  if (st.editando) terminarEdicao();
  if (f === 'texto') {
    antes('texto-novo' + Math.random());
    const el = elDe(i, `<p class="sub livre" style="left:${Math.round(x0)}px;top:${Math.round(y0)}px;width:600px">Texto</p>`); r.append(el);
    ferramenta('sel'); serializar(i); comecarEdicao(i, el); d.execCommand('selectAll'); return;
  }
  antes('desenho' + Math.random());
  let el; const pts = [[x0, y0]];
  if (f === 'ret' || f === 'elipse') el = elDe(i, `<div class="forma livre" style="left:${x0}px;top:${y0}px;width:1px;height:1px;background:${cor};border-radius:${f === 'elipse' ? '50%' : '24px'}"></div>`);
  else el = elDe(i, `<svg class="desenho livre" preserveAspectRatio="none" viewBox="0 0 1 1" style="left:${x0}px;top:${y0}px;width:1px;height:1px;color:${cor};--traco:10px">${f === 'lapis' ? '<path d=""/>' : '<line/>'}${f === 'seta' ? '<path class="ponta" d=""/>' : ''}</svg>`);
  r.append(el);
  let x1 = x0, y1 = y0;
  const mover = e => {
    x1 = e.clientX; y1 = e.clientY;
    if (f === 'ret' || f === 'elipse') {
      let w = x1 - x0, h = y1 - y0; if (e.shiftKey) { const m = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w || 1) * m; h = Math.sign(h || 1) * m; }
      Object.assign(el.style, { left: Math.round(Math.min(x0, x0 + w)) + 'px', top: Math.round(Math.min(y0, y0 + h)) + 'px', width: Math.round(Math.abs(w)) + 'px', height: Math.round(Math.abs(h)) + 'px' });
    } else if (f === 'lapis') { const u = pts[pts.length - 1]; if (Math.hypot(x1 - u[0], y1 - u[1]) >= 3) { pts.push([x1, y1]); geomCaneta(el, pts); } }
    else { if (e.shiftKey) { const a = Math.round(Math.atan2(y1 - y0, x1 - x0) / (Math.PI / 4)) * Math.PI / 4, len = Math.hypot(x1 - x0, y1 - y0); x1 = x0 + Math.cos(a) * len; y1 = y0 + Math.sin(a) * len; } geomLinha(el, x0, y0, x1, y1, f === 'seta'); }
  };
  const soltar = () => {
    d.removeEventListener('pointermove', mover); d.removeEventListener('pointerup', soltar);
    const curto = Math.hypot(x1 - x0, y1 - y0) < 6;
    if (curto && (f === 'ret' || f === 'elipse')) Object.assign(el.style, { left: (x0 - 150) + 'px', top: (y0 - 150) + 'px', width: '300px', height: '300px' });
    else if (curto && (f === 'linha' || f === 'seta')) geomLinha(el, x0 - 150, y0, x0 + 150, y0, f === 'seta');
    else if (f === 'lapis' && pts.length < 2) { el.remove(); st.hist.pop(); return; }
    ferramenta('sel'); serializar(i); salvarLogo(); selecionar(i, el);
  };
  d.addEventListener('pointermove', mover); d.addEventListener('pointerup', soltar);
}

/* ---------------- Painel: Adicionar ---------------- */
async function painelAdicionar() {
  const p = $('#abaAdicionar'), T = tema();
  const els = Object.entries(B.ELEMENTOS).filter(([k, e]) => k !== 'foto' && (!e.so || e.so === (st.car?.tema || 'nc')));
  p.innerHTML = `<div class="sec"><span class="sec-t terracota">Textos e formas</span><div class="grade">${els.map(([k, e]) => `<button class="tile" data-el="${k}">${k === 'play' ? B.PLAY.replace('<svg', `<svg style="color:${hexNome(T.desenho)};width:34px;height:34px"`) : k === 'seta' ? B.SETA.replace('<svg', `<svg style="color:${hexNome(T.desenho)};width:34px;height:34px"`) : k === 'pontos' ? B.pontos() : '<b style="font-weight:800;font-size:15px">Aa</b>'}${e.nome}</button>`).join('')}</div></div>
    <div class="sec"><span class="sec-t mostarda">Desenhar</span><div class="grade">${['ret', 'elipse', 'linha', 'seta', 'caneta', 'lapis', 'texto'].map(f => `<button class="tile" data-ferr="${f}"><b style="font-size:20px">${{ ret: '▭', elipse: '◯', linha: '╱', seta: '→', caneta: '✒', lapis: '✎', texto: 'T' }[f]}</b>${FERR[f].replace(/ \(.\)/, '')}</button>`).join('')}</div></div>
    <div class="sec"><span class="sec-t chocolate">Fotos</span><button class="btn mostarda cheio" data-subir="1">⬆ Subir foto do computador</button>
      <p class="dica" style="margin:8px 0">Clique numa foto para pôr no slide (ou trocar a foto selecionada). Também dá para colar uma imagem com Ctrl+V.</p><div class="grade" id="fotos"><p class="dica">Carregando…</p></div></div>
    ${T.logos ? `<div class="sec"><span class="sec-t salvia">Logo e símbolo</span><div class="grade">${B.LOGOS.map(l => `<button class="tile logo" style="background:${hexNome((/(terracota|creme|chocolate|salvia|mostarda)/.exec(l.replace('sobre-imagem', 'chocolate')) || [, 'creme'])[1]) || '#5A3A2E'}" data-logo="${l}"><img src="marca/${l}.svg" alt="${l}"></button>`).join('')}</div></div>` : ''}`;
  const { data } = await sb.from('nc_docs').select('id,thumb:data->>thumb').eq('col', MID).order('updated_at', { ascending: false }).limit(60);
  const g = $('#fotos'); if (!g) return;
  g.innerHTML = (data || []).map(r => `<button class="tile foto" data-midia="${esc(r.id)}"><img src="${r.thumb}" alt=""></button>`).join('') || '<p class="dica">Nenhuma foto ainda.</p>';
}
function slideAlvo() { return st.sel ? st.sel.i : (st.car.slides.length ? Math.min(st.ultimoI || 0, st.car.slides.length - 1) : null); }
function inserir(html) {
  const i = slideAlvo(); if (i == null) return;
  antes('add' + Math.random());
  const r = raiz(i), el = elDe(i, html); r.append(el);
  serializar(i); salvarLogo(); selecionar(i, el);
  document.querySelector(`.card[data-i="${i}"]`)?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
}
async function usarMidia(id) {
  await garantirMidia('midia:' + id);
  if (st.sel && st.sel.el.tagName === 'IMG' && !st.multi.length) { antes('foto'); st.sel.el.src = st.midia[id]; serializar(st.sel.i); salvarLogo(); return; }
  inserir(B.ELEMENTOS.foto.html.replace('marca/avatar-terracota.png', st.midia[id]));
}
function trocarFoto() { $('#arquivo').click(); }
async function subirFoto(f) {
  if (!f) return; toast('Preparando a foto…');
  const img = await new Promise((ok, erro) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => ok(im); im.onerror = erro; im.src = u; });
  const reduz = (max, q) => { const k = Math.min(1, max / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', q); };
  const id = novoId('m'), dataUrl = reduz(2000, .86), thumb = reduz(320, .7);
  const { error } = await sb.from('nc_docs').upsert({ col: MID, id, data: { nome: f.name || 'colada.png', dataUrl, thumb, w: img.width, h: img.height, criadoEm: new Date().toISOString() } });
  if (error) return toast('Não deu para subir: ' + error.message);
  st.midia[id] = dataUrl; toast('Foto pronta ✓'); await usarMidia(id); if (!$('#abaAdicionar').hidden) painelAdicionar();
}

/* ---------------- Fontes do Google e cores do carrossel ---------------- */
async function adicionarFonte(nome) {
  nome = (nome || '').trim().replace(/\s+/g, ' '); if (!nome) return null;
  const ja = (st.car.fontes || []).find(f => f.nome.toLowerCase() === nome.toLowerCase()) || (tema().fontes || []).find(f => f.toLowerCase() === nome.toLowerCase());
  if (ja) return typeof ja === 'string' ? ja : ja.nome;
  const fam = nome.replace(/ /g, '+');
  const specs = [`${fam}:ital,wght@0,100..900;1,100..900`, `${fam}:wght@100..900`, `${fam}:ital,wght@0,400;0,700;1,400;1,700`, `${fam}:wght@300;400;500;600;700;800;900`, `${fam}:wght@400;700`, fam];
  toast('Procurando a fonte ' + esc(nome) + '…');
  for (const s of specs) {
    try { const r = await fetch(`https://fonts.googleapis.com/css2?family=${s}&display=block`); if (r.ok) { antes('fonte'); (st.car.fontes = st.car.fontes || []).push({ nome, spec: s }); salvarLogo(); await aplicarCarrossel(false); toast('Fonte ' + esc(nome) + ' pronta ✓'); return nome; } } catch (e) {}
  }
  toast('Não achei “' + esc(nome) + '” no Google Fonts. Confira o nome em fonts.google.com.'); return null;
}
function slugCor(n) { return (n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cor'; }

/* ---------------- Painel: Carrossel ---------------- */
function painelCarrossel() {
  const p = $('#abaCarrossel'); if (!st.car) { p.innerHTML = ''; return; }
  const c = st.car, T = tema();
  p.innerHTML = `<div class="sec"><span class="sec-t terracota">Marca (tema)</span><div class="grupo-btn">${Object.entries(TEMAS).map(([k, t]) => `<button class="btn-seg ${(c.tema || 'nc') === k ? 'ativo' : ''}" data-tema="${k}">${esc(t.nome)}</button>`).join('')}</div>
      <p class="dica" style="margin-top:8px">O tema traz as cores, as fontes e os layouts de cada marca.</p></div>
    <div class="sec"><span class="sec-t terracota">Formato</span><div class="grupo-btn">${Object.entries(FORMATOS).map(([k, f]) => `<button class="btn-seg ${c.formato === k || (k === 'livre' && /x/.test(c.formato || '')) ? 'ativo' : ''}" data-formato="${k}">${k === 'livre' && /x/.test(c.formato || '') ? c.formato.replace('x', '×') : f[2]}</button>`).join('')}</div></div>
    <div class="sec"><span class="sec-t salvia">Fontes do Google</span>
      <div class="chips">${(T.fontes || []).map(f => `<span class="chip">${esc(f)} <small>tema</small></span>`).join('')}${(c.fontes || []).map((f, k) => `<span class="chip" style="font-family:'${esc(f.nome)}'">${esc(f.nome)} <button data-tirar-fonte="${k}" title="Tirar">×</button></span>`).join('')}</div>
      <div class="linha-campo"><input id="novaFonte" list="listaFontes" placeholder="Nome da fonte (ex.: Montserrat)"><button class="btn claro" id="addFonte">Adicionar</button></div>
      <datalist id="listaFontes">${FONTES_POPULARES.map(f => `<option value="${f}">`).join('')}</datalist></div>
    <div class="sec"><span class="sec-t mostarda">Cores do carrossel</span><p class="dica">Somam à paleta da marca (aparecem nas bolinhas de cor).</p>
      <div class="chips">${(c.cores || []).map(([n, h], k) => `<span class="chip"><i style="background:${h}"></i>${esc(n)} <button data-tirar-cor="${k}" title="Tirar">×</button></span>`).join('')}</div>
      <div class="linha-campo"><input type="color" id="novaCorHex" value="#E5486F"><input id="novaCorNome" placeholder="Nome (ex.: verde-fast)"><button class="btn claro" id="addCor">Adicionar</button></div></div>
    <div class="sec"><span class="sec-t mostarda">Legenda do post</span><textarea class="legenda" id="legenda" placeholder="Legenda para o Instagram…">${esc(c.legenda || '')}</textarea>
      <button class="btn claro" id="copiarLeg" style="margin-top:8px">Copiar legenda</button></div>
    <div class="sec"><span class="sec-t salvia">Ações</span><div class="grupo-btn">
      <button class="btn claro" id="dupCar">⧉ Duplicar carrossel</button><button class="btn perigo" id="arqCar">Arquivar</button></div>
      <p class="dica" style="margin-top:10px">Arquivar tira da lista, mas não apaga. Última edição: ${c.atualizadoEm ? new Date(c.atualizadoEm).toLocaleString('pt-BR') : '—'}${c.atualizadoPor ? ' por ' + esc(c.atualizadoPor) : ''}.</p></div>
    <div class="sec"><span class="sec-t chocolate">Link</span><p class="dica">${esc(location.origin + location.pathname)}#${esc(st.carId)}</p></div>`;
  p.querySelectorAll('[data-tema]').forEach(b => b.onclick = () => {
    if ((c.tema || 'nc') === b.dataset.tema) return;
    if (!confirm('Trocar a marca deste carrossel? Os slides já feitos podem perder as cores da marca antiga. Para começar do zero, use “+ Novo”.')) return;
    antes('tema'); c.tema = b.dataset.tema; st.comboNovo = null; aplicarCarrossel(false); salvarLogo();
  });
  p.querySelectorAll('[data-formato]').forEach(b => b.onclick = () => { let f = b.dataset.formato; if (f === 'livre') { f = pedirTamanho(c.formato); if (!f) return; } antes('formato'); c.formato = f; aplicarCarrossel(false); salvarLogo(); });
  p.querySelectorAll('[data-tirar-fonte]').forEach(b => b.onclick = () => { antes('fonte'); c.fontes.splice(+b.dataset.tirarFonte, 1); aplicarCarrossel(false); salvarLogo(); });
  p.querySelectorAll('[data-tirar-cor]').forEach(b => b.onclick = () => { antes('cor'); c.cores.splice(+b.dataset.tirarCor, 1); aplicarCarrossel(false); salvarLogo(); });
  $('#addFonte').onclick = () => adicionarFonte($('#novaFonte').value);
  $('#novaFonte').onkeydown = ev => { if (ev.key === 'Enter') adicionarFonte(ev.target.value); };
  $('#addCor').onclick = () => {
    const hex = $('#novaCorHex').value.toUpperCase(), nome = slugCor($('#novaCorNome').value || hex.slice(1));
    if (paleta().some(x => x[0] === nome)) return toast('Já existe uma cor com esse nome.');
    antes('cor'); (c.cores = c.cores || []).push([nome, hex]); aplicarCarrossel(false); salvarLogo();
  };
  $('#legenda').oninput = ev => { c.legenda = ev.target.value; salvarLogo(); };
  $('#copiarLeg').onclick = () => navigator.clipboard.writeText(c.legenda || '').then(() => toast('Legenda copiada ✓'));
  $('#dupCar').onclick = async () => { const id = novoId('c'); const n = { ...JSON.parse(JSON.stringify(c)), titulo: (c.titulo || '') + ' (cópia)', versao: 0 }; st.lista[id] = n; await abrir(id); await salvarAgora(); };
  $('#arqCar').onclick = async () => { if (!confirm('Arquivar este carrossel? Ele sai da lista, mas continua guardado.')) return; c.arquivado = true; await salvarAgora(); st.car = null; st.carId = null; history.replaceState(null, '', location.pathname + location.search); aplicarCarrossel(false); desenharLista(); };
}

/* ---------------- Novo carrossel ---------------- */
function novoCarrossel() {
  let formato = '4:5', base = 'exemplo', temaId = st.car?.tema || 'nc';
  const bases = () => `<button class="opcao ${base === 'exemplo' ? 'ativa' : ''}" data-v="exemplo" ${temaId !== 'nc' ? 'hidden' : ''}><b>Exemplo colorido</b>8 slides com todas as cores da marca</button>
      <button class="opcao ${base === 'simples' ? 'ativa' : ''}" data-v="simples"><b>Capa + chamada</b>2 slides para completar</button>
      ${st.car ? `<button class="opcao ${base === 'dup' ? 'ativa' : ''}" data-v="dup"><b>Cópia do atual</b>mesmo conteúdo</button>` : ''}`;
  abrirModal(`<h2>Novo carrossel</h2>
    <label class="f">Nome<input id="nTit" placeholder="Ex.: Mídia kit que marca responde"></label>
    <div class="f">Marca<div class="opcoes" id="nTema">${Object.entries(TEMAS).map(([k, t]) => `<button class="opcao ${k === temaId ? 'ativa' : ''}" data-v="${k}"><b>${esc(t.nome)}</b><span class="mini-paleta">${t.cores.slice(0, 5).map(c => `<i style="background:${c[1]}"></i>`).join('')}</span></button>`).join('')}</div></div>
    <div class="f">Formato<div class="opcoes" id="nFmt">${Object.entries(FORMATOS).map(([k, f]) => `<button class="opcao ${k === formato ? 'ativa' : ''}" data-v="${k}"><b>${f[2]}</b>${k === 'livre' ? 'você escolhe' : f[0] + '×' + f[1]}</button>`).join('')}</div></div>
    <div class="f">Começar com<div class="opcoes" id="nBase"></div></div>
    <button class="btn terracota" id="nCriar">Criar carrossel</button>`);
  const pintarBases = () => { if (temaId !== 'nc' && base === 'exemplo') base = 'simples'; $('#nBase').innerHTML = bases(); };
  pintarBases();
  const marcar = (sel, cb) => $(sel).onclick = ev => { const b = ev.target.closest('.opcao'); if (!b) return; $(sel).querySelectorAll('.opcao').forEach(x => x.classList.toggle('ativa', x === b)); cb(b.dataset.v); };
  marcar('#nFmt', v => { if (v === 'livre') { const t = pedirTamanho(formato); if (t) { formato = t; $('#nFmt [data-v=livre] b').textContent = t.replace('x', '×'); } } else formato = v; }); marcar('#nBase', v => base = v); marcar('#nTema', v => { temaId = v; pintarBases(); });
  setTimeout(() => $('#nTit')?.focus(), 50);
  $('#nCriar').onclick = async () => {
    const titulo = $('#nTit').value.trim() || 'Carrossel novo', T = TEMAS[temaId], cs = Object.values(T.combos);
    let slides;
    if (base === 'dup') slides = JSON.parse(JSON.stringify(st.car.slides));
    else if (base === 'simples') slides = [{ id: novoId('s'), nome: 'Capa', html: B.LAYOUTS.capa.html(cs[0], T) }, { id: novoId('s'), nome: 'Chamada', html: B.LAYOUTS.cta.html(cs[1] || cs[0], T) }];
    else slides = exemplo().slides;
    const id = novoId('c');
    st.lista[id] = { titulo, formato, tema: temaId, css: '', fontes: base === 'dup' ? (st.car.fontes || []) : [], cores: base === 'dup' ? (st.car.cores || []) : [], legenda: base === 'exemplo' ? exemplo().legenda : '', slides, versao: 0, criadoEm: new Date().toISOString() };
    fecharModal(); await abrir(id); await salvarAgora();
  };
}
function exemplo() {
  const P = B.PLAY, pt = B.pontos, id = () => novoId('s');
  const p = (c, s = 40) => P.replace('class="play"', `class="play" style="width:${s}px;height:${s}px;color:var(--${c})"`);
  return { legenda: 'Seu mídia kit tá trabalhando por você ou contra? ▶\n\nJuntei 6 ajustes rápidos que fazem a marca responder: resultado primeiro, público claro, poucos cases, pacotes, link vivo e foco no que a marca ganha.\n\nSalva pra revisar o seu hoje e manda pra amiga criadora que tá montando o dela 💛\n\n#creators #ugc #midiakit #negocioscreators', slides: [
    { id: id(), nome: 'Capa', html: `<section class="slide bg-terracota">
  <div class="circulo" style="width:660px;height:660px;right:-250px;top:-230px;background:var(--mostarda)"></div>
  <div class="circulo" style="width:170px;height:170px;right:150px;top:380px;background:var(--creme)"></div>
  <span class="rotulo sobre" style="color:var(--terracota)">${p('terracota', 34)}Dicas pra criadores</span>
  <div class="espaco"></div>
  <span class="adesivo sobre" style="background:var(--creme);color:var(--terracota);align-self:flex-start">6 ajustes</span>
  <h1 class="manchete sobre">Seu mídia kit tá <span style="color:var(--mostarda-clara)">afastando</span> marca?</h1>
  <p class="sub sobre">O que mudar pra marca ler, entender e responder.</p>
  <div class="rodape"><span>@negocioscreators</span><span class="linha-flex" style="gap:14px">arrasta pro lado<span style="color:var(--mostarda-clara)">${p('mostarda-clara', 40).replace(/style="[^"]*"/, 'style="width:40px;height:40px"')}</span></span></div>
</section>` },
    { id: id(), nome: 'Resultado', html: `<section class="slide bg-mostarda">
  <div class="linha-flex"><span class="rotulo" style="background:var(--chocolate);color:var(--creme)">${p('mostarda', 34)}Ajuste 1</span></div>
  <div class="espaco"></div>
  <div class="numero t-creme">01</div>
  <h2 class="titulo">Comece pelo resultado</h2>
  <p class="corpo" style="max-width:860px">A marca lê em segundos. Abra com o que você já entregou: views, cliques, cupom usado. Número com print, nunca de cabeça.</p>
  <div class="rodape"><span>@negocioscreators</span><span>1/6</span></div>
</section>` },
    { id: id(), nome: 'Público', html: `<section class="slide bg-salvia">
  <div class="circulo" style="width:460px;height:460px;right:-170px;top:-170px;background:var(--creme)"></div>
  <span class="rotulo" style="background:var(--creme)">${p('salvia', 34)}Ajuste 2</span>
  <div class="espaco"></div>
  <h2 class="titulo">Mostre quem te <span class="t-creme">assiste</span></h2>
  <div class="bloco" style="background:var(--chocolate);color:var(--creme)">
    <ul class="lista">
      <li>${p('salvia', 44)}<span>Idade e gênero do público</span></li>
      <li>${p('salvia', 44)}<span>Cidades que mais assistem</span></li>
      <li>${p('salvia', 44)}<span>Do que essa galera gosta</span></li>
    </ul>
  </div>
  <p class="sub sobre">Isso pesa mais que o total de seguidores.</p>
  <div class="rodape"><span>@negocioscreators</span><span>2/6</span></div>
</section>` },
    { id: id(), nome: 'Cases', html: `<section class="slide bg-chocolate">
  <span class="rotulo">${p('chocolate', 34)}Ajuste 3</span>
  <div class="espaco"></div>
  <div class="linha-flex" style="gap:18px;align-items:flex-end">
    <div class="numero t-mostarda">3</div>
    <div class="coluna" style="gap:6px;padding-bottom:26px"><span class="sub">cases,</span><span class="sub" style="opacity:.75">não 30</span></div>
  </div>
  <h2 class="titulo">Escolha os trabalhos que conversam com a marca que você quer fechar</h2>
  <p class="corpo" style="opacity:.85">Menos portfólio, mais encaixe.</p>
  <div class="rodape"><span>@negocioscreators</span><span>3/6</span></div>
</section>` },
    { id: id(), nome: 'Pacotes', html: `<section class="slide bg-creme">
  <span class="rotulo" style="background:var(--terracota);color:var(--creme)">${p('creme', 34)}Ajuste 4</span>
  <h2 class="titulo" style="margin-top:30px">Tenha <span class="t-terracota">pacotes</span>, não um preço solto</h2>
  <div class="coluna" style="gap:18px;margin-top:20px">
    <div class="bloco linha-flex" style="width:820px;background:var(--terracota);color:var(--creme);justify-content:space-between"><span class="sub" style="font-weight:800">Básico</span><span class="corpo">1 reels</span></div>
    <div class="bloco linha-flex" style="width:820px;background:var(--chocolate);color:var(--creme);justify-content:space-between;translate:42px 0"><span class="sub" style="font-weight:800">Completo</span><span class="corpo">reels + stories</span></div>
    <div class="bloco linha-flex" style="width:820px;background:var(--terracota);color:var(--creme);justify-content:space-between;translate:84px 0"><span class="sub" style="font-weight:800">Campanha</span><span class="corpo">+ uso de imagem</span></div>
  </div>
  <div class="rodape"><span>@negocioscreators</span><span>4/6</span></div>
</section>` },
    { id: id(), nome: 'Link vivo', html: `<section class="slide bg-terracota">
  <div class="circulo" style="width:380px;height:380px;right:-110px;top:180px;background:var(--mostarda)"></div>
  <span class="rotulo" style="color:var(--terracota)">${p('terracota', 34)}Ajuste 5</span>
  <div class="espaco"></div>
  <span class="adesivo" style="background:var(--creme);color:var(--terracota);align-self:flex-start;transform:rotate(4deg)">PDF de 2024? 👀</span>
  <h2 class="manchete">Um link só, sempre <span class="t-mostarda-clara">atualizado</span></h2>
  <p class="sub">Atualize todo mês. Mídia kit parado no Drive não fecha publi.</p>
  <div class="rodape"><span>@negocioscreators</span><span>5/6</span></div>
</section>` },
    { id: id(), nome: 'Ganho da marca', html: `<section class="slide bg-salvia" style="padding:0;gap:0">
  <div class="coluna" style="flex:1.1;padding:96px 88px 50px;justify-content:flex-end">
    <span class="rotulo" style="background:var(--chocolate);color:var(--creme)">${p('salvia', 34)}Ajuste 6</span>
    <h2 class="titulo">Fale do que a marca ganha</h2>
  </div>
  <div class="coluna" style="flex:1;padding:50px 88px 80px;background:var(--creme);color:var(--chocolate)">
    <p class="sub">Troque “eu amo a sua marca” por <b style="font-weight:800">o que ela leva</b>: alcance no público certo, conteúdo pronto pra anúncio e venda.</p>
    <div class="espaco"></div>
    <div class="rodape" style="margin-top:0">${pt('var(--salvia)', 'var(--chocolate)')}<span>6/6</span></div>
  </div>
</section>` },
    { id: id(), nome: 'Chamada', html: `<section class="slide bg-chocolate centro" style="justify-content:center">
  <div class="circulo" style="width:340px;height:340px;left:-120px;bottom:-120px;background:var(--mostarda)"></div>
  <div class="circulo" style="width:200px;height:200px;right:-60px;top:110px;background:var(--creme)"></div>
  <img class="logo sobre" style="height:200px" src="marca/logo-chocolate-transparente.svg" alt="Negócios Creators">
  <h2 class="titulo sobre" style="margin-top:50px">Bora dar o <span class="t-mostarda">play</span> no seu mídia kit?</h2>
  <p class="sub sobre">Salva e manda pra amiga criadora.</p>
  <p class="nota sobre t-mostarda" style="transform:rotate(-4deg)">salva esse!</p>
</section>` },
  ] };
}


/* ---------------- Conferir marca ---------------- */
function fundoDe(el, w) { while (el) { const b = hexDe(w.getComputedStyle(el).backgroundColor); if (b) return b; el = el.parentElement; } return null; }
function conferirSlide(i) {
  const fr = st.frames[i], d = fr?.contentDocument, w = fr?.contentWindow; if (!d || !d.body) return;
  const r = raiz(i), T = tema(), usadas = new Set(), fora = new Set(), av = [];
  const BRAND = {}; paleta().forEach(([n, h]) => { BRAND[h.toUpperCase()] = n.replace('mostarda-clara', 'mostarda'); });
  const temFotoCheia = !!r.querySelector('.foto-cheia');
  [r, ...r.querySelectorAll('*')].forEach(el => {
    if (el.closest('[data-oculto]')) return;
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') {
      if (el.closest('svg.pontos') || el.closest('svg.play')) { const f = hexDe(w.getComputedStyle(el).fill); if (f && BRAND[f] && BRAND[f] !== 'branco') usadas.add(BRAND[f]); }
      return;
    }
    if (el.tagName === 'IMG') return;
    const c = w.getComputedStyle(el); if (c.display === 'none' || +c.opacity === 0) return;
    const bg = hexDe(c.backgroundColor);
    if (bg && !el.classList.contains('veu')) { if (BRAND[bg]) { if (BRAND[bg] !== 'branco') usadas.add(BRAND[bg]); } else fora.add(bg); }
    const textoProprio = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (textoProprio || el.tagName.toLowerCase() === 'svg') {
      const tx = hexDe(c.color); if (!tx) return;
      if (BRAND[tx]) { if (BRAND[tx] !== 'branco' && textoProprio) usadas.add(BRAND[tx]); } else if (tx === '#000000' && T.regras) av.push('Texto preto puro: use a cor de texto da marca.'); else if (textoProprio) fora.add(tx);
      if (!textoProprio || temFotoCheia || !T.regras) return;
      const f = BRAND[fundoDe(el, w)], t = BRAND[tx], g = parseFloat(c.fontSize);
      const trecho = '“' + el.textContent.trim().slice(0, 24) + '”';
      if (tx === '#C99A2E' && (f === 'creme' || f === 'salvia')) av.push(`Texto mostarda sobre ${f}: ${trecho}`);
      if (t === 'salvia' && f === 'creme') av.push(`Texto sálvia sobre creme: ${trecho}`);
      if (t === 'terracota' && f === 'mostarda' && g < 40) av.push(`Terracota pequeno sobre mostarda: ${trecho}`);
      if (tx === fundoDe(el, w)) av.push(`Texto da mesma cor do fundo: ${trecho}`);
    }
  });
  if (T.regras && usadas.size > 3) av.unshift(`${usadas.size} cores da marca neste slide (${[...usadas].join(', ')}). O máximo é 3.`);
  if (fora.size) av.push('Cor fora da paleta: ' + [...fora].join(', '));
  st.avisos[i] = av;
  const lugar = document.querySelector(`.card[data-i="${i}"] .selo-lugar`);
  if (lugar) lugar.innerHTML = av.length ? `<span class="selo av" title="${esc(av.join('\n'))}">⚠ ${av.length}</span>` : '<span class="selo ok">✓ marca</span>';
}
function conferirTudo() {
  st.car?.slides.forEach((_, i) => conferirSlide(i));
  const itens = Object.entries(st.avisos).filter(([, a]) => a.length);
  abrirModal(`<h2>Conferir marca</h2>${itens.length ? `<p class="dica">Regras da marca ${esc(tema().nome)}. Clique no slide para corrigir.</p>
    ${itens.map(([i, a]) => `<p style="font-weight:800;margin:14px 0 6px">Slide ${+i + 1} · ${esc(st.car.slides[i]?.nome || '')}</p><ul class="avisos">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`).join('')}`
    : `<p class="dica" style="font-size:16px">Tudo dentro das regras da marca ✓${tema().regras ? '<br>Até 3 cores por slide, sem combinação proibida, sem preto puro.' : '<br>Todas as cores estão na paleta.'}</p>`}`);
}

/* ---------------- Exportar PNG e SVG ---------------- */
async function prepararCaptura(i, fn) {
  const d = doc(i), [w, h] = dims();
  d.querySelectorAll('.__sel,.__hov,.__multi,.__dentro').forEach(x => x.classList.remove('__sel', '__hov', '__multi', '__dentro'));
  const ov = d.getElementById('__ov'); if (ov) ov.innerHTML = '';
  const ed = d.getElementById('__ed'); if (ed) ed.disabled = true;
  try { await d.fonts.ready; return await fn(raiz(i), w, h); }
  finally { if (ed) ed.disabled = false; if (st.sel?.i === i) { if (st.sel.el !== raiz(i)) st.sel.el.classList.add('__sel'); st.multi.forEach(m => m.classList.add('__multi')); desenharAlcas(); } }
}
const pngDoSlide = i => prepararCaptura(i, (el, w, h) => modernScreenshot.domToBlob(el, { scale: 2, width: w, height: h, type: 'image/png' }));
/* SVG vetorial de verdade (texto vira <text>, formas viram <rect>/<path>): abre editável no Figma, Illustrator e Canva. */
let _domSvg;
const svgDoSlide = i => prepararCaptura(i, async (el, w, h) => {
  _domSvg = _domSvg || await import('https://cdn.jsdelivr.net/npm/dom-to-svg@0.12.2/+esm');
  const svgDoc = _domSvg.elementToSVG(el);
  await _domSvg.inlineResources(svgDoc.documentElement);
  const raizSvg = svgDoc.documentElement; raizSvg.setAttribute('width', w); raizSvg.setAttribute('height', h); raizSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const css = fontesLinks(st.car).match(/href="([^"]+)"/g) || [];
  if (css.length) { const st2 = svgDoc.createElementNS('http://www.w3.org/2000/svg', 'style'); st2.textContent = css.map(c => `@import url(${c.slice(6, -1).replace(/&amp;/g, '&')});`).join(''); raizSvg.prepend(st2); }
  return new Blob([new XMLSerializer().serializeToString(svgDoc)], { type: 'image/svg+xml' });
});
const nomeArq = (i, ext) => `${String(i + 1).padStart(2, '0')}-${(st.car.slides[i].nome || 'slide').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').toLowerCase()}.${ext}`;
function baixarBlob(blob, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
async function baixarSlide(i, fmt) { if (st.editando) terminarEdicao(); toast('Gerando ' + fmt.toUpperCase() + '…'); baixarBlob(await (fmt === 'svg' ? svgDoSlide(i) : pngDoSlide(i)), nomeArq(i, fmt)); toast(fmt.toUpperCase() + ' baixado ✓'); }
async function baixarTudo(fmt = 'png') {
  if (!st.car) return; if (st.editando) terminarEdicao();
  const zip = new JSZip(), n = st.car.slides.length;
  for (let i = 0; i < n; i++) { toast(`Gerando ${i + 1} de ${n}…`); zip.file(nomeArq(i, fmt), await (fmt === 'svg' ? svgDoSlide(i) : pngDoSlide(i))); }
  if (st.car.legenda) zip.file('legenda.txt', st.car.legenda);
  const base = (st.car.titulo || 'carrossel').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').toLowerCase();
  baixarBlob(await zip.generateAsync({ type: 'blob' }), `${base}${fmt === 'svg' ? '-svg' : ''}.zip`); toast(`<b>${n} ${fmt.toUpperCase()}</b> baixados ✓`);
}
function menuBaixar() {
  if (!st.car) return;
  let fmt = 'png', quais = 'todos';
  abrirModal(`<h2>Baixar</h2>
    <div class="f">Formato<div class="opcoes" id="bxFmt"><button class="opcao ativa" data-v="png"><b>PNG em alta</b>2x (2160 px), pronto pro Instagram</button><button class="opcao" data-v="svg"><b>SVG (vetor)</b>abre no Figma, Illustrator e Canva</button></div></div>
    <div class="f">Quais<div class="opcoes" id="bxQuais"><button class="opcao ativa" data-v="todos"><b>Todos os slides</b>num ZIP, com a legenda</button>${st.sel ? `<button class="opcao" data-v="um"><b>Só o slide ${st.sel.i + 1}</b>um arquivo</button>` : ''}</div></div>
    <button class="btn terracota" id="bxIr">Baixar</button>`);
  const marcar = (sel, cb) => $(sel).onclick = ev => { const b = ev.target.closest('.opcao'); if (!b) return; $(sel).querySelectorAll('.opcao').forEach(x => x.classList.toggle('ativa', x === b)); cb(b.dataset.v); };
  marcar('#bxFmt', v => fmt = v); marcar('#bxQuais', v => quais = v);
  $('#bxIr').onclick = () => { const i = st.sel?.i; fecharModal(); if (quais === 'um' && i != null) baixarSlide(i, fmt); else baixarTudo(fmt); };
}

/* ---------------- Teclado ---------------- */
function teclas(ev) {
  const k = ev.key, kl = (k || '').toLowerCase(), mod = ev.ctrlKey || ev.metaKey;
  if (st.editando) {
    if (k === 'Escape') { ev.preventDefault(); terminarEdicao(); }
    else if (k === 'Enter' && !ev.shiftKey) { ev.preventDefault(); doc(st.editando.i).execCommand('insertLineBreak'); }
    return;
  }
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(ev.target?.tagName)) return;
  if (!st.car || !$('#modal').hidden) return;
  if (mod && kl === 'z') { ev.preventDefault(); desfazer(ev.shiftKey); return; }
  if (mod && kl === 'y') { ev.preventDefault(); desfazer(true); return; }
  if (mod && kl === 's') { ev.preventDefault(); salvarAgora(); return; }
  if (mod && kl === 'c') { if (st.sel) { ev.preventDefault(); copiar(false); } return; }
  if (mod && kl === 'x') { if (st.sel) { ev.preventDefault(); copiar(true); } return; }
  if (mod && kl === 'v') { clearTimeout(st.colarPend); st.colarPend = setTimeout(colar, 80); return; }
  if (mod && kl === 'g') { ev.preventDefault(); ev.shiftKey ? desagrupar() : agrupar(); return; }
  if (mod && kl === 'a') { ev.preventDefault(); const i = slideAlvo(); if (i != null) selecionarVarios(i, [...raiz(i).children].filter(e => e.id !== '__ov' && !e.dataset.trava)); return; }
  if (mod && kl === 'd') { ev.preventDefault(); duplicarSel(); return; }
  if (!mod && !ev.altKey) { const f = { v: 'sel', h: 'mao', t: 'texto', r: 'ret', o: 'elipse', l: 'linha', a: 'seta', p: 'caneta', b: 'lapis', c: 'comentario' }[kl]; if (f) { ferramenta(f); return; } }
  if (k === 'Escape') {
    if (st.ferramenta !== 'sel') return ferramenta('sel');
    if (st.dentro && st.sel) { const g = st.dentro; st.dentro = null; return selecionar(st.sel.i, g); }
    return selecionar(null, null);
  }
  if (!st.sel) return;
  const { i, el } = st.sel; if (el === raiz(i)) return;
  if (k === 'Delete' || k === 'Backspace') { ev.preventDefault(); apagarSel(); }
  else if (k === 'Enter') { ev.preventDefault(); if (ehGrupo(el)) { st.dentro = el; selecionar(i, el.firstElementChild, true); } else if (el.textContent.trim() && el.tagName !== 'IMG' && el.tagName.toLowerCase() !== 'svg') comecarEdicao(i, hospedeTexto(el, i)); }
  else if (k.startsWith('Arrow')) {
    ev.preventDefault(); const p = ev.shiftKey ? 10 : 2; antes('seta');
    const dx = k === 'ArrowLeft' ? -p : k === 'ArrowRight' ? p : 0, dy = k === 'ArrowUp' ? -p : k === 'ArrowDown' ? p : 0;
    selEls().filter(e => !e.dataset.trava).forEach(e => moverPor(e, dx, dy)); serializar(i); salvarLogo(); desenharAlcas();
  }
}

/* ---------------- Modal / toast / status ---------------- */
function abrirModal(html, larga) { const m = $('#modal'); m.hidden = false; m.innerHTML = `<div class="caixa ${larga ? 'larga' : ''}" role="dialog" aria-modal="true"><button class="fechar" aria-label="Fechar">×</button>${html}</div>`; m.querySelector('.fechar').onclick = fecharModal; m.onclick = ev => { if (ev.target === m) fecharModal(); }; }
function fecharModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; }
let tToast; function toast(h) { const t = $('#toast'); t.innerHTML = h; t.hidden = false; clearTimeout(tToast); tToast = setTimeout(() => t.hidden = true, 3200); }
function status(t) { $('#status').textContent = t; }
function mudarZoom(f) { st.zoom = Math.min(1, Math.max(.15, Math.round((st.zoom + f) * 100) / 100)); try { localStorage.setItem('studio-zoom', st.zoom); } catch (e) {} if (st.car) { const sel = st.sel?.i; desenharFila(); st.sel = null; st.multi = []; if (sel != null) setTimeout(() => { const r = raiz(sel); if (r) selecionar(sel, r); }, 400); } }

/* ---------------- Ligações da interface ---------------- */
function ligar() {
  $('#bNovo').onclick = novoCarrossel; $('#bNovo2').onclick = novoCarrossel;
  $('#bExemplo').onclick = async () => { const id = novoId('c'); const e = exemplo(); st.lista[id] = { titulo: 'Exemplo · Mídia kit que marca responde', formato: '4:5', tema: 'nc', css: '', legenda: e.legenda, slides: e.slides, versao: 0, criadoEm: new Date().toISOString() }; await abrir(id); await salvarAgora(); };
  $('#bMenu').onclick = () => $('#lateral').classList.toggle('aberta');
  $('#busca').oninput = desenharLista;
  $('#lista').onclick = ev => { const b = ev.target.closest('.item-car'); if (b) abrir(b.dataset.id); };
  $('#titulo').oninput = ev => { if (st.car) { st.car.titulo = ev.target.value; salvarLogo(); } };
  $('#bDesfazer').onclick = () => desfazer(false); $('#bRefazer').onclick = () => desfazer(true);
  $('#bConferir').onclick = conferirTudo; $('#bBaixar').onclick = menuBaixar;
  $('#zMenos').onclick = () => mudarZoom(-.05); $('#zMais').onclick = () => mudarZoom(.05);
  $('#ferramentas').innerHTML = Object.entries({ sel: '↖', mao: '✋', texto: 'T', ret: '▭', elipse: '◯', linha: '╱', seta: '→', caneta: '✒', lapis: '✎', comentario: '💬' }).map(([f, s]) => `<button data-ferr="${f}" class="${f === 'sel' ? 'ativa' : ''}" title="${FERR[f]}">${s}</button>`).join('');
  $('#ferramentas').onclick = ev => { const b = ev.target.closest('[data-ferr]'); if (b) ferramenta(b.dataset.ferr); };
  $('#bConta').textContent = (st.user.email || '?')[0].toUpperCase();
  $('#bConta').onclick = () => { abrirModal(`<h2>Sua conta</h2><p class="dica">${esc(st.user.email)}</p><div class="linha" style="justify-content:flex-start"><button class="btn" id="cSenha">Trocar senha</button><button class="btn perigo" id="cSair">Sair</button></div>`); $('#cSenha').onclick = () => trocarSenha(false); $('#cSair').onclick = async () => { await sb.auth.signOut(); location.reload(); }; };
  document.querySelectorAll('.aba').forEach(a => a.onclick = () => {
    document.querySelectorAll('.aba').forEach(x => x.classList.toggle('ativa', x === a));
    document.querySelectorAll('.aba-corpo').forEach(c => c.hidden = c.id !== 'aba' + a.dataset.aba[0].toUpperCase() + a.dataset.aba.slice(1));
    window.aoAba?.(a.dataset.aba);
    if (a.dataset.aba === 'adicionar') painelAdicionar(); if (a.dataset.aba === 'carrossel') painelCarrossel(); if (a.dataset.aba === 'camadas') painelCamadas();
  });
  const pe = $('#abaEditar');
  pe.addEventListener('mousedown', ev => { if (st.editando && ev.target.closest('button')) ev.preventDefault(); });
  pe.addEventListener('input', ev => { const t = ev.target; if (!st.sel) return;
    if (t.dataset.p) { const par = t.closest('.campo'); par.querySelectorAll('input').forEach(x => { if (x !== t) x.value = t.value; }); aplicarEstilo(t.dataset.p, t.value, t.dataset.un); }
    if (t.dataset.livre) aplicarCor(t.closest('.amostras').dataset.acao, t.value);
  });
  pe.addEventListener('change', async ev => { const t = ev.target; if (!st.sel) return; const { i, el } = st.sel;
    if (t.dataset.setsel) { antes('set-' + t.dataset.setsel); el.style.setProperty(t.dataset.setsel, t.value); serializar(i); salvarLogo(); desenharAlcas(); }
    if (t.dataset.fonte) {
      let f = t.value;
      if (f === '+') { f = await adicionarFonte(prompt('Nome da fonte no Google Fonts (ex.: Montserrat):') || ''); if (!f) return painelEditar(); }
      const s = st.sel; if (!s) return; antes('fonte'); s.el.style.fontFamily = f ? `"${f}"` : ''; serializar(s.i); salvarLogo(); painelEditar(); setTimeout(desenharAlcas, 300);
    }
  });
  pe.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || !st.sel) return; const { i, el } = st.sel;
    if (b.dataset.cam != null) { const r = raiz(i), cam = []; let n = el; while (n && n !== r.parentElement) { cam.unshift(n); n = n.parentElement; } if (st.editando) terminarEdicao(); const alvo = cam[+b.dataset.cam]; st.dentro = alvo !== r && ehGrupo(alvo.parentElement) ? alvo.parentElement : null; selecionar(i, alvo, true); }
    else if (b.dataset.cor != null) aplicarCor(b.closest('.amostras').dataset.acao, b.dataset.cor);
    else if (b.dataset.set) { antes('set-' + b.dataset.set); el.style.setProperty(b.dataset.set, b.dataset.v); serializar(i); salvarLogo(); painelEditar(); }
    else if (b.dataset.tog) { antes('tog-' + b.dataset.tog); const atual = win(i).getComputedStyle(el).getPropertyValue(b.dataset.tog); const ligado = b.dataset.tog === 'text-shadow' ? atual !== 'none' : atual === b.dataset.on; el.style.setProperty(b.dataset.tog, ligado ? (b.dataset.tog === 'text-shadow' ? 'none' : b.dataset.tog === 'font-style' ? 'normal' : 'none') : b.dataset.on); serializar(i); salvarLogo(); painelEditar(); desenharAlcas(); }
    else if (b.dataset.cmd) { doc(i).execCommand(b.dataset.cmd); serializar(i); salvarLogo(); }
    else if (b.dataset.fim) terminarEdicao();
    else if (b.dataset.editar) comecarEdicao(i, hospedeTexto(el, i));
    else if (b.dataset.foto) trocarFoto();
    else if (b.dataset.alinhar) alinhar(b.dataset.alinhar);
    else if (b.dataset.distribuir) distribuir(b.dataset.distribuir);
    else if (b.dataset.ordem) ordem(+b.dataset.ordem);
    else if (b.dataset.travar || b.dataset.ocultar) { const k = b.dataset.travar ? 'trava' : 'oculto'; antes(k + Math.random()); if (el.dataset[k]) delete el.dataset[k]; else el.dataset[k] = '1'; serializar(i); salvarLogo(); painelEditar(); desenharAlcas(); }
    else if (b.dataset.zerar) { antes('zerar'); el.style.translate = ''; el.style.rotate = ''; serializar(i); salvarLogo(); painelEditar(); desenharAlcas(); }
    else if (b.dataset.agrupar) agrupar();
    else if (b.dataset.desagrupar) desagrupar();
    else if (b.dataset.copiar) copiar(false);
    else if (b.dataset.dup) duplicarSel();
    else if (b.dataset.del) apagarSel();
  });
  $('#abaAdicionar').addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || !st.car) return;
    if (b.dataset.el) inserir(B.ELEMENTOS[b.dataset.el].html);
    else if (b.dataset.ferr) ferramenta(b.dataset.ferr);
    else if (b.dataset.logo) inserir(`<img class="logo livre" style="left:88px;top:96px;height:120px" src="marca/${b.dataset.logo}.svg" alt="logo">`);
    else if (b.dataset.midia) usarMidia(b.dataset.midia);
    else if (b.dataset.subir) { st.fotoNova = true; trocarFoto(); }
  });
  ligarCamadas();
  $('#arquivo').onchange = async ev => {
    const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    if (!st.fotoNova && st.sel?.el.tagName !== 'IMG') st.sel = null;
    st.fotoNova = false; await subirFoto(f);
  };
  document.addEventListener('keydown', teclas);
  document.addEventListener('paste', aoColar);
  window.addEventListener('beforeunload', ev => { if (st.sujo) { salvarAgora(); ev.preventDefault(); ev.returnValue = ''; } });
}

/* ---------------- Início ---------------- */
async function iniciar() {
  TEMAS = await (await fetch('temas/temas.json', { cache: 'no-cache' })).json();
  Object.values(TEMAS).forEach(t => t.cores.forEach(([n, h]) => { if (!HEX[n]) HEX[n] = h; }));
  if (!(await entrar())) return;
  try { st.zoom = parseFloat(localStorage.getItem('studio-zoom')) || (innerWidth < 1300 ? .32 : .4); } catch (e) {}
  $('#app').hidden = false; ligar();
  await carregarLista(); ouvir();
  let alvo = location.hash.slice(1); try { alvo = alvo || localStorage.getItem('studio-ultimo'); } catch (e) {}
  if (alvo && st.lista[alvo] && !st.lista[alvo].arquivado) await abrir(alvo); else aplicarCarrossel(false);
  if (VEIO_DO_LINK) setTimeout(() => trocarSenha(true), 600);
  window.aoIniciar?.();
}
/* Espera todos os scripts (studio-pro, studio-vetor, studio-junto) carregarem antes de ligar a interface. */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
