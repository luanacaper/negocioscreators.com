/* Studio Criativos · Snapshot
   Roda em qualquer site pelo favorito "📸 Capturar para o Studio".
   Passe o mouse, clique no pedaço (Esc cancela, ↑ pega o bloco de fora, ↓ volta)
   e ele vai para a área de transferência com os estilos já embutidos.
   No Studio: clique num slide e Ctrl+V. */
(() => {
  if (window.__studioSnap) { window.__studioSnap.sair(); return; }
  const COR = '#C4552F', LIMITE_IMG = 6e6;

  /* ---------- interface (num shadow root para não brigar com o site) ---------- */
  const host = document.createElement('div');
  host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483647';
  const sh = host.attachShadow({ mode: 'open' });
  sh.innerHTML = `<style>
    .caixa{position:fixed;border:2px solid ${COR};background:rgba(196,85,47,.08);border-radius:3px;transition:all .06s;pointer-events:none}
    .rot{position:fixed;background:${COR};color:#fff;font:600 12px/1.3 system-ui,sans-serif;padding:4px 8px;border-radius:6px;pointer-events:none;white-space:nowrap}
    .barra{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);background:#3B2318;color:#F6EEDF;font:500 13px/1.4 system-ui,sans-serif;padding:10px 16px;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.3);pointer-events:auto;display:flex;gap:10px;align-items:center}
    .barra b{color:#E3B23C}.barra button{font:600 13px system-ui,sans-serif;border:0;border-radius:8px;padding:7px 12px;cursor:pointer;background:#E3B23C;color:#3B2318}
    .barra button.sair{background:transparent;color:#F6EEDF;border:1px solid #F6EEDF55}
  </style><div class="caixa" hidden></div><div class="rot" hidden></div>
  <div class="barra"><span>📸 <b>Capturar para o Studio</b> · clique no pedaço · ↑ bloco de fora · Esc sai</span><button class="sair">Sair</button></div>`;
  document.documentElement.appendChild(host);
  const caixa = sh.querySelector('.caixa'), rot = sh.querySelector('.rot'), barra = sh.querySelector('.barra');
  sh.querySelector('.sair').onclick = () => sair();

  let alvo = null, pilha = [], ocupado = false;
  function mostrar(el) {
    alvo = el; if (!el) { caixa.hidden = rot.hidden = true; return; }
    const r = el.getBoundingClientRect();
    Object.assign(caixa.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); caixa.hidden = false;
    rot.textContent = `${el.tagName.toLowerCase()}${el.classList[0] ? '.' + el.classList[0] : ''} · ${Math.round(r.width)}×${Math.round(r.height)}`;
    rot.style.left = Math.max(4, r.left) + 'px'; rot.style.top = (r.top > 28 ? r.top - 26 : r.bottom + 4) + 'px'; rot.hidden = false;
  }
  const dentroDaUi = e => e.composedPath().includes(host);
  function mover(e) { if (ocupado || dentroDaUi(e)) return; const el = document.elementFromPoint(e.clientX, e.clientY); if (el && el !== alvo && el !== host) { pilha = []; mostrar(el); } }
  function tecla(e) {
    if (e.key === 'Escape') { e.preventDefault(); sair(); }
    else if (e.key === 'ArrowUp' && alvo && alvo.parentElement && alvo.parentElement !== document.documentElement) { e.preventDefault(); pilha.push(alvo); mostrar(alvo.parentElement); }
    else if (e.key === 'ArrowDown' && pilha.length) { e.preventDefault(); mostrar(pilha.pop()); }
    else if (e.key === 'Enter' && alvo) { e.preventDefault(); capturar(alvo); }
  }
  function bloquear(e) { if (dentroDaUi(e)) return; e.preventDefault(); e.stopPropagation(); }
  function clicar(e) { if (dentroDaUi(e)) return; e.preventDefault(); e.stopPropagation(); if (alvo && !ocupado) capturar(alvo); }
  addEventListener('mousemove', mover, true); addEventListener('keydown', tecla, true);
  addEventListener('click', clicar, true); ['mousedown', 'mouseup', 'pointerdown', 'pointerup'].forEach(t => addEventListener(t, bloquear, true));
  function sair() {
    removeEventListener('mousemove', mover, true); removeEventListener('keydown', tecla, true);
    removeEventListener('click', clicar, true); ['mousedown', 'mouseup', 'pointerdown', 'pointerup'].forEach(t => removeEventListener(t, bloquear, true));
    host.remove(); if (padrao) padrao.remove(); delete window.__studioSnap;
  }
  window.__studioSnap = { sair, montar: el => montar(el) };
  function aviso(html, botoes) {
    barra.innerHTML = `<span>${html}</span>`;
    (botoes || []).forEach(([txt, fn, cls]) => { const b = document.createElement('button'); b.textContent = txt; if (cls) b.className = cls; b.onclick = fn; barra.append(b); });
  }

  /* ---------- estilos: só o que difere do padrão ---------- */
  let padrao = null; const cachePadrao = {};
  function estiloPadrao(tag) {
    if (cachePadrao[tag]) return cachePadrao[tag];
    if (!padrao) {
      padrao = document.createElement('iframe'); padrao.setAttribute('aria-hidden', 'true');
      padrao.style.cssText = 'position:fixed;left:-9999px;top:0;width:800px;height:600px;border:0;visibility:hidden';
      document.documentElement.appendChild(padrao);
      const d = padrao.contentDocument; d.open(); d.write('<!DOCTYPE html><html><head></head><body></body></html>'); d.close();
    }
    const d = padrao.contentDocument; let el;
    try { el = d.createElement(tag); } catch (e) { el = d.createElement('div'); }
    d.body.appendChild(el); const cs = d.defaultView.getComputedStyle(el), o = {};
    for (let k = 0; k < cs.length; k++) o[cs[k]] = cs.getPropertyValue(cs[k]);
    el.remove(); return (cachePadrao[tag] = o);
  }
  const HERDA = new Set(['color', 'font-family', 'font-size', 'font-style', 'font-weight', 'font-variant', 'font-stretch', 'font-feature-settings', 'font-variation-settings', 'font-kerning', 'font-optical-sizing', 'line-height', 'letter-spacing', 'word-spacing', 'text-align', 'text-transform', 'text-indent', 'text-shadow', 'white-space', 'white-space-collapse', 'text-wrap', 'text-wrap-mode', 'word-break', 'overflow-wrap', 'hyphens', 'direction', 'visibility', 'list-style-type', 'list-style-position', 'list-style-image', 'quotes', 'tab-size', 'text-rendering', '-webkit-text-fill-color', '-webkit-text-stroke-color', '-webkit-text-stroke-width', 'caret-color', 'cursor', 'border-collapse', 'border-spacing', 'empty-cells', 'caption-side']);
  const PULAR = /^(transition|animation|cursor|pointer-events|will-change|user-select|-webkit-user|caret|outline|scroll|overscroll|touch-action|content-visibility|contain|view-transition|anchor|position-|inset-|margin-(block|inline)|padding-(block|inline)|border-(block|inline)|border-(start|end)-|(block|inline)-size|(min|max)-(block|inline)-size|overflow-(block|inline)|-webkit-(?!text-fill-color|text-stroke|background-clip|line-clamp|box-orient|box-decoration-break|mask))/;
  function estiloDe(el, cs, csPai) {
    const def = estiloPadrao(el.tagName.toLowerCase()), partes = [];
    for (let k = 0; k < cs.length; k++) {
      const p = cs[k]; if (PULAR.test(p)) continue;
      let v = cs.getPropertyValue(p);
      if (HERDA.has(p) && csPai) { if (v === csPai.getPropertyValue(p)) continue; }
      else if (v === def[p]) continue;
      if (p === 'position' && (v === 'fixed' || v === 'sticky')) v = 'relative';
      partes.push(`${p}:${v.replace(/"/g, "'")}`);
    }
    return partes;
  }

  /* ---------- imagens viram data URL quando o site deixa ---------- */
  let gastoImg = 0; const cacheImg = {};
  async function paraDataUrl(url) {
    if (!url || url.startsWith('data:')) return url;
    if (cacheImg[url]) return cacheImg[url];
    const p = (async () => {
      try {
        const r = await fetch(url, { mode: 'cors', credentials: 'omit' }); if (!r.ok) throw 0;
        const b = await r.blob(); if (!b.type.startsWith('image/') || gastoImg + b.size > LIMITE_IMG) return url;
        gastoImg += b.size;
        return await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = () => ok(url); fr.readAsDataURL(b); });
      } catch (e) { return url; }
    })();
    return (cacheImg[url] = p);
  }
  const absoluta = u => { try { return new URL(u, location.href).href; } catch (e) { return u; } };

  /* ---------- clonar a árvore ---------- */
  const TROCA = { button: 'div', a: 'span', form: 'div', label: 'span', select: 'div', option: 'span', details: 'div', summary: 'div', dialog: 'div', nav: 'div', header: 'div', footer: 'div', main: 'div', section: 'div', article: 'div', aside: 'div' };
  const FORA = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'LINK', 'META', 'OBJECT', 'EMBED']);
  const fontes = new Set(), tarefas = [];
  function pseudo(el, qual, cs) {
    const ps = getComputedStyle(el, qual), c = ps.getPropertyValue('content');
    if (!c || c === 'none' || c === 'normal' || ps.display === 'none') return null;
    const s = document.createElement('span'), partes = estiloDe({ tagName: 'SPAN' }, ps, cs);
    s.setAttribute('style', partes.join(';'));
    const m = /^"(.*)"$/s.exec(c); if (m) s.textContent = m[1].replace(/\\"/g, '"');
    return s;
  }
  function clonar(no, csPai) {
    if (no.nodeType === 3) return document.createTextNode(no.nodeValue);
    if (no.nodeType !== 1 || FORA.has(no.tagName) || no === host || no === padrao) return null;
    const cs = getComputedStyle(no); if (cs.display === 'none') return null;
    const tag = no.tagName.toLowerCase();
    if (no instanceof SVGElement) {
      if (tag !== 'svg') return null;
      const c = no.cloneNode(true), r = no.getBoundingClientRect();
      c.setAttribute('width', r.width); c.setAttribute('height', r.height);
      c.querySelectorAll('script,foreignObject').forEach(x => x.remove());
      c.setAttribute('style', estiloDe(no, cs, csPai).join(';') + `;color:${cs.color}`);
      c.querySelectorAll('image').forEach(im => { const h = im.getAttribute('href') || im.getAttribute('xlink:href'); if (h) tarefas.push(paraDataUrl(absoluta(h)).then(d => im.setAttribute('href', d))); });
      return c;
    }
    let c;
    if (tag === 'img') { c = document.createElement('img'); const src = no.currentSrc || no.src; c.setAttribute('alt', no.alt || ''); if (src) { c.setAttribute('src', src); tarefas.push(paraDataUrl(absoluta(src)).then(d => c.setAttribute('src', d))); } }
    else if (tag === 'canvas') { c = document.createElement('img'); try { c.setAttribute('src', no.toDataURL('image/png')); } catch (e) { c = document.createElement('div'); } }
    else if (tag === 'video') { c = document.createElement('img'); try { const cv = document.createElement('canvas'); cv.width = no.videoWidth; cv.height = no.videoHeight; cv.getContext('2d').drawImage(no, 0, 0); c.setAttribute('src', cv.toDataURL('image/jpeg', .85)); } catch (e) { if (no.poster) { c.setAttribute('src', no.poster); tarefas.push(paraDataUrl(absoluta(no.poster)).then(d => c.setAttribute('src', d))); } else c = document.createElement('div'); } }
    else if (tag === 'iframe') { c = document.createElement('div'); }
    else if (tag === 'input' || tag === 'textarea') { c = document.createElement('div'); const v = no.type === 'password' ? '••••••' : (no.value || no.placeholder || ''); if (no.type !== 'checkbox' && no.type !== 'radio' && no.type !== 'hidden') c.textContent = v; if (no.type === 'hidden') return null; }
    else { c = document.createElement(TROCA[tag] || (/^[a-z][a-z0-9]*$/.test(tag) && !tag.includes('-') ? tag : 'div')); }
    const partes = estiloDe(no, cs, csPai);
    if (['img', 'canvas', 'video', 'iframe', 'input', 'textarea'].includes(tag)) { const r = no.getBoundingClientRect(); partes.push(`width:${r.width}px`, `height:${r.height}px`); }
    if (tag === 'input' || tag === 'textarea') partes.push('overflow:hidden', 'white-space:nowrap');
    c.setAttribute('style', partes.join(';'));
    const bg = cs.backgroundImage;
    if (bg && bg.includes('url(')) {
      const urls = [...bg.matchAll(/url\("?([^")]+)"?\)/g)].map(m => m[1]);
      tarefas.push(Promise.all(urls.map(paraDataUrl)).then(ds => { let novo = bg; urls.forEach((u, k) => { novo = novo.split(u).join(ds[k]); }); c.style.backgroundImage = novo; }));
    }
    if (no.childNodes.length || cs.content) fontes.add(cs.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, ''));
    if (!['img', 'canvas', 'video', 'iframe', 'input', 'textarea'].includes(tag)) {
      const antesEl = pseudo(no, '::before', cs); if (antesEl) c.append(antesEl);
      const filhos = no.shadowRoot ? no.shadowRoot.childNodes : no.childNodes;
      for (const f of filhos) { const x = clonar(f, cs); if (x) c.append(x); }
      const depoisEl = pseudo(no, '::after', cs); if (depoisEl) c.append(depoisEl);
    }
    return c;
  }

  /* ---------- capturar e copiar ---------- */
  async function montar(el) {
    const r = el.getBoundingClientRect(), csRaiz = getComputedStyle(el);
    const c = clonar(el, null);
    // A raiz leva também o que ela herdou do site (cor, fonte, tamanho…).
    const herdado = [...HERDA].filter(p => !PULAR.test(p)).map(p => [p, csRaiz.getPropertyValue(p)]).filter(([, v]) => v).map(([p, v]) => `${p}:${v.replace(/"/g, "'")}`);
    c.setAttribute('style', herdado.join(';') + ';' + (c.getAttribute('style') || '') + `;width:${r.width}px;height:${r.height}px;margin:0;left:auto;top:auto;right:auto;bottom:auto;box-sizing:border-box`);
    if (csRaiz.backgroundColor === 'rgba(0, 0, 0, 0)') {
      // Fundo transparente: herda o fundo visível de quem está atrás.
      let p = el.parentElement; while (p) { const b = getComputedStyle(p).backgroundColor; if (b !== 'rgba(0, 0, 0, 0)') { c.style.backgroundColor = b; break; } p = p.parentElement; }
    }
    await Promise.all(tarefas);
    const genericas = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'ui-sans-serif', 'ui-serif', 'inherit', '', 'Arial', 'Helvetica', 'Helvetica Neue', 'Georgia', 'Times New Roman', 'Times', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Segoe UI', 'Courier New', 'Apple Color Emoji', 'Segoe UI Emoji', 'SF Pro Display', 'SF Pro Text']);
    c.setAttribute('data-studio-snapshot', '1');
    c.setAttribute('data-w', Math.round(r.width)); c.setAttribute('data-h', Math.round(r.height));
    c.setAttribute('data-origem', location.hostname + location.pathname);
    c.setAttribute('data-fontes', [...fontes].filter(f => !genericas.has(f)).join('|'));
    return `<meta charset="utf-8"><div>${c.outerHTML}</div>`;
  }
  function copiarComEvento(html, texto) {
    let ok = false;
    const h = e => { e.clipboardData.setData('text/html', html); e.clipboardData.setData('text/plain', texto); e.preventDefault(); ok = true; };
    document.addEventListener('copy', h, true);
    try { document.execCommand('copy'); } catch (e) {}
    document.removeEventListener('copy', h, true);
    return ok;
  }
  function capturar(el) {
    ocupado = true; caixa.style.borderStyle = 'dashed';
    aviso('⏳ Capturando… (trazendo imagens e estilos)');
    const texto = (el.innerText || '').slice(0, 5000);
    const pronto = montar(el);
    const fim = () => { aviso('✅ <b>Copiado!</b> Volte ao Studio, clique num slide e aperte <b>Ctrl+V</b>.', [['Capturar outro', () => { ocupado = false; caixa.style.borderStyle = 'solid'; aviso('📸 <b>Capturar para o Studio</b> · clique no pedaço · ↑ bloco de fora · Esc sai', [['Sair', sair, 'sair']]); }], ['Sair', sair, 'sair']]); };
    const plano_b = html => aviso('Quase lá: clique para copiar.', [['📋 Copiar', () => { if (copiarComEvento(html, texto)) fim(); else aviso('O site não deixou copiar. Tire um print.', [['Sair', sair, 'sair']]); }], ['Sair', sair, 'sair']]);
    // Caminho 1: Clipboard API com promessa (vale o clique atual mesmo com as imagens chegando depois).
    try {
      if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
        const item = new ClipboardItem({ 'text/html': pronto.then(h => new Blob([h], { type: 'text/html' })), 'text/plain': pronto.then(() => new Blob([texto], { type: 'text/plain' })) });
        navigator.clipboard.write([item]).then(fim, () => pronto.then(plano_b));
        return;
      }
    } catch (e) {}
    pronto.then(plano_b).catch(e => aviso('Não deu: ' + e.message, [['Sair', sair, 'sair']]));
  }
})();
