/* Studio Criativos · recursos avançados (v3, 07/12/2026)
   Preenchimentos em camadas (cor, degradê linear/radial/cônico, imagem, no texto), sombras múltiplas,
   filtros, vidro (backdrop), mistura, granulado, cantos por canto, borda/contorno, texto avançado
   (contorno, sublinhado, linhas máximas, OpenType, eixos variáveis, estilo por trecho), máscaras,
   moldura de recorte, layout automático e restrições, versões, exportar PNG/JPG/WebP/SVG/PDF em 1x-3x
   e copiar como código (HTML, React, Tailwind).
   Tudo vira estilo inline + data-fx no HTML do slide, então o MCP renderiza igual sem JS. */
'use strict';
const VER = 'studio_versoes';
const fxDe = el => { try { return JSON.parse(el.dataset.fx || '{}'); } catch (e) { return {}; } };
const corOp = (c, op) => (op == null || op >= 100) ? c : `color-mix(in srgb, ${c} ${op}%, transparent)`;
const pegar = (o, cam) => cam.split('.').reduce((x, k) => x == null ? undefined : x[k], o);
function por(o, cam, v) { const ks = cam.split('.'); let x = o; ks.slice(0, -1).forEach((k, n) => { if (x[k] == null) x[k] = /^\d+$/.test(ks[n + 1]) ? [] : {}; x = x[k]; }); x[ks[ks.length - 1]] = v; }
const ehTxt = el => ehTexto(el);
const ehImgSvg = el => el.tagName === 'IMG' || el.tagName.toLowerCase() === 'svg';

const MASCARAS = {
  circulo: '<ellipse cx="50" cy="50" rx="50" ry="50"/>',
  arco: '<path d="M0 100V50A50 50 0 0 1 100 50V100Z"/>',
  estrela: '<path d="M50 0l14.7 29.8 32.9 4.8-23.8 23.2 5.6 32.7L50 75 20.6 90.5l5.6-32.7L2.4 34.6l32.9-4.8z"/>',
  coracao: '<path d="M50 94C20 72 0 54 0 31 0 14 13 1 28 1c10 0 18 5 22 13C54 6 62 1 72 1c15 0 28 13 28 30 0 23-20 41-50 63z"/>',
  hexagono: '<path d="M25 0h50l25 50-25 50H25L0 50z"/>',
  losango: '<path d="M50 0l50 50-50 50L0 50z"/>',
  triangulo: '<path d="M50 0l50 100H0z"/>',
  blob: '<path d="M79 11c14 11 24 30 20 49S78 94 58 98 15 92 6 76-3 38 9 22 31-2 49 1s16-1 30 10z"/>',
  onda: '<path d="M0 8c17-10 33 10 50 0s33 10 50 0v84c-17 10-33-10-50 0S17 82 0 92z"/>',
  ticket: '<path d="M0 0h100v40a10 10 0 0 0 0 20v40H0V60a10 10 0 0 0 0-20z"/>',
  balao: '<path d="M10 0h80a10 10 0 0 1 10 10v58a10 10 0 0 1-10 10H40L20 100V78H10A10 10 0 0 1 0 68V10A10 10 0 0 1 10 0z"/>',
  flor: '<path d="M50 0c12 0 20 12 18 24 10-8 25-5 30 6s-2 24-14 26c10 7 12 22 3 30s-24 5-29-6c-2 12-13 20-25 17s-17-17-11-28C10 72-2 62 0 50s16-18 27-12C22 26 32 0 50 0z"/>',
};
const urlMascara = k => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">${MASCARAS[k]}</svg>`)}")`;

/* ---------------- Aplicar o modelo data-fx no elemento ---------------- */
function camadaFill(f) {
  const ca = corOp(f.a || 'transparent', f.op), cb = corOp(f.b || f.a || 'transparent', f.op);
  if (f.t === 'cor') return `linear-gradient(${ca}, ${ca})`;
  if (f.t === 'linear') return `linear-gradient(${f.ang ?? 135}deg, ${ca}, ${cb})`;
  if (f.t === 'radial') return `radial-gradient(circle at ${f.x ?? 50}% ${f.y ?? 50}%, ${ca}, ${cb})`;
  if (f.t === 'conico') return `conic-gradient(from ${f.ang ?? 0}deg at ${f.x ?? 50}% ${f.y ?? 50}%, ${ca}, ${cb}, ${ca})`;
  if (f.t === 'imagem' || f.t === 'shader') return f.img ? `url("${st.midia[f.img] || 'midia:' + f.img}")` : 'none';
  return 'none';
}
function aplicarFx(el, fx) {
  fx = fx || fxDe(el);
  const s = el.style, txt = ehTxt(el), imsv = ehImgSvg(el);
  if (Object.keys(fx).length) el.dataset.fx = JSON.stringify(fx); else delete el.dataset.fx;
  // preenchimentos (em cima = primeiro da lista)
  if (('fills' in fx || 'grao' in fx) && !imsv) {
    // "background: var(--x)" vira longhands pendentes; mexer em uma apaga a cor. Converte antes.
    const sh = s.getPropertyValue('background');
    if (sh && /var\(/.test(sh) && !/gradient|url\(/.test(sh)) { s.removeProperty('background'); s.backgroundColor = sh.trim(); }
  }
  if ('fills' in fx && !imsv) {
    const fs = (fx.fills || []).filter(f => !f.oculto);
    s.backgroundImage = fs.map(camadaFill).join(', ') || '';
    s.backgroundSize = fs.map(f => (f.t === 'imagem' || f.t === 'shader') ? (f.ajuste === 'repetir' ? `${f.tam || 300}px` : f.ajuste || 'cover') : '100% 100%').join(', ') || '';
    s.backgroundPosition = fs.map(f => (f.t === 'imagem' || f.t === 'shader') ? `${f.x ?? 50}% ${f.y ?? 50}%` : '0 0').join(', ') || '';
    s.backgroundRepeat = fs.map(f => f.ajuste === 'repetir' ? 'repeat' : 'no-repeat').join(', ') || '';
    const noTexto = txt && fx.fillTexto && fs.length;
    s.webkitBackgroundClip = noTexto ? 'text' : ''; s.backgroundClip = noTexto ? 'text' : '';
    if (noTexto) s.color = 'transparent'; else if (s.color === 'transparent') s.color = '';
  }
  // sombras
  const filtros = [];
  if ('sombras' in fx) {
    const ss = (fx.sombras || []).filter(o => !o.oculto), sm = o => `${o.x ?? 0}px ${o.y ?? 12}px ${o.b ?? 30}px`, cor = o => corOp(o.cor || 'var(--c-tinta)', o.op ?? 35);
    const porFiltro = imsv || el.style.maskImage || el.style.webkitMaskImage;
    const semFundo = /rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle0(el).backgroundColor) && !(fx.fills || []).length;
    if (txt && semFundo) { s.textShadow = ss.map(o => `${sm(o)} ${cor(o)}`).join(', '); s.boxShadow = ''; }
    else if (porFiltro) { ss.forEach(o => filtros.push(`drop-shadow(${sm(o)} ${cor(o)})`)); s.boxShadow = ''; }
    else s.boxShadow = ss.map(o => `${o.dentro ? 'inset ' : ''}${sm(o)} ${o.s ?? 0}px ${cor(o)}`).join(', ');
  }
  if ('f' in fx || 'sombras' in fx) {
    const f = fx.f || {}, p = [];
    if (+f.blur) p.push(`blur(${f.blur}px)`); if (f.brilho != null && +f.brilho !== 100) p.push(`brightness(${f.brilho}%)`);
    if (f.contraste != null && +f.contraste !== 100) p.push(`contrast(${f.contraste}%)`); if (f.sat != null && +f.sat !== 100) p.push(`saturate(${f.sat}%)`);
    if (+f.cinza) p.push(`grayscale(${f.cinza}%)`); if (+f.sepia) p.push(`sepia(${f.sepia}%)`); if (+f.inverter) p.push(`invert(${f.inverter}%)`); if (+f.matiz) p.push(`hue-rotate(${f.matiz}deg)`);
    s.filter = [...p, ...filtros].join(' ');
  }
  if ('vidro' in fx) { s.backdropFilter = +fx.vidro ? `blur(${fx.vidro}px) saturate(140%)` : ''; s.webkitBackdropFilter = s.backdropFilter; }
  if ('mistura' in fx) s.mixBlendMode = fx.mistura || '';
  if ('mascara' in fx) {
    const u = fx.mascara && MASCARAS[fx.mascara] ? urlMascara(fx.mascara) : '';
    for (const pre of ['', '-webkit-']) { s.setProperty(pre + 'mask-image', u); s.setProperty(pre + 'mask-size', u ? '100% 100%' : ''); s.setProperty(pre + 'mask-repeat', u ? 'no-repeat' : ''); }
  }
  if ('raio' in fx && fx.raio) { const r = fx.raio; s.borderRadius = `${r.tl || 0}px ${r.tr || 0}px ${r.br || 0}px ${r.bl || 0}px`; }
  if ('bordaEstilo' in fx && fx.bordaEstilo && parseFloat(getComputedStyle0(el).borderTopWidth) > 0) s.borderStyle = fx.bordaEstilo;
  if ('contorno' in fx) { const o = fx.contorno; s.outline = o && +o.w ? `${o.w}px solid ${o.cor || 'var(--c-tinta)'}` : ''; s.outlineOffset = o && +o.w ? `${o.off || 0}px` : ''; }
  if ('txt' in fx && txt) {
    const t = fx.txt || {};
    s.webkitTextStroke = +t.stroke ? `${t.stroke}px ${t.strokeCor || 'var(--c-tinta)'}` : ''; s.paintOrder = +t.stroke && t.fora ? 'stroke fill' : '';
    s.textDecorationLine = t.deco || ''; s.textDecorationThickness = t.deco ? '.07em' : ''; s.textUnderlineOffset = t.deco === 'underline' ? '.12em' : '';
    if (+t.linhas) { s.display = '-webkit-box'; s.webkitLineClamp = t.linhas; s.webkitBoxOrient = 'vertical'; s.overflow = 'hidden'; }
    else if (s.webkitLineClamp) { s.display = ''; s.webkitLineClamp = ''; s.webkitBoxOrient = ''; s.overflow = ''; }
    const feats = ['tnum', 'smcp', 'onum', 'frac', 'ss01', 'salt', 'swsh'].filter(k => t[k]).map(k => `"${k}" 1`);
    if (t.semLiga) feats.push('"liga" 0');
    s.fontFeatureSettings = feats.join(', ');
    const eixos = []; if (t.wdth != null && +t.wdth !== 100) eixos.push(`"wdth" ${t.wdth}`); if (+t.slnt) eixos.push(`"slnt" ${t.slnt}`); if (t.opsz) eixos.push(`"opsz" ${t.opsz}`);
    s.fontVariationSettings = eixos.join(', '); s.fontStretch = t.wdth != null && +t.wdth !== 100 ? t.wdth + '%' : '';
    s.whiteSpace = t.nowrap ? 'nowrap' : '';
    s.textWrap = t.balance ? 'balance' : '';
  }
  // granulado: camada filha
  if ('grao' in fx && el.tagName !== 'IMG' && el.tagName.toLowerCase() !== 'svg') {
    let g = [...el.children].find(c => c.classList.contains('granulado'));
    if (+fx.grao) { if (!g) { g = el.ownerDocument.createElement('div'); g.className = 'granulado'; el.append(g); } g.style.opacity = (fx.grao / 100).toFixed(2); }
    else if (g) g.remove();
  }
}
function getComputedStyle0(el) { return el.ownerDocument.defaultView.getComputedStyle(el); }
function mudarFx(cam, v, chave) {
  if (!st.sel) return; const { i } = st.sel;
  antes(chave || 'fx-' + cam);
  selEls().forEach(el => { const fx = fxDe(el); por(fx, cam, v); aplicarFx(el, fx); });
  serializar(i); salvarLogo(); desenharAlcas();
}

/* ---------------- Controles do painel ---------------- */
function corMini(atual, cam) {
  return `<div class="cor-mini" data-pkc="${cam}">${paleta().map(([n, h]) => `<button class="amostra p ${atual === `var(--${n})` ? 'ativa' : ''}" data-pv="var(--${n})" style="background:${h}" title="${n}"></button>`).join('')}
    <input type="color" data-pk="${cam}" data-tipo="cor" value="${/^#/.test(atual || '') ? atual : '#5A3A2E'}" title="Outra cor"></div>`;
}
function faixa(rot, cam, val, min, max, passo = 1) {
  return `<div class="campo"><label>${rot}</label><input type="range" data-pk="${cam}" min="${min}" max="${max}" step="${passo}" value="${val}"><input type="number" data-pk="${cam}" step="${passo}" value="${val}"></div>`;
}
const seg = (cam, atual, ops) => `<div class="grupo-btn">${ops.map(([v, t]) => `<button class="btn-seg ${String(atual ?? '') === String(v) ? 'ativo' : ''}" data-pset="${cam}" data-pv='${JSON.stringify(v)}'>${t}</button>`).join('')}</div>`;
const tog = (cam, atual, txt) => `<button class="btn-seg ${atual ? 'ativo' : ''}" data-ptog="${cam}">${txt}</button>`;
const TIPOS_FILL = [['cor', 'Cor'], ['linear', 'Linear'], ['radial', 'Radial'], ['conico', 'Cônico'], ['imagem', 'Imagem'], ['shader', 'Shader']];
const MISTURAS = [['', 'Normal'], ['multiply', 'Multiplicar'], ['screen', 'Tela'], ['overlay', 'Sobrepor'], ['soft-light', 'Luz suave'], ['hard-light', 'Luz forte'], ['darken', 'Escurecer'], ['lighten', 'Clarear'], ['color-dodge', 'Subexpor'], ['color-burn', 'Superexpor'], ['difference', 'Diferença'], ['exclusion', 'Exclusão'], ['hue', 'Matiz'], ['saturation', 'Saturação'], ['color', 'Cor'], ['luminosity', 'Luminosidade']];

function secoesPro(el, k) {
  const fx = fxDe(el), c = k.c, txt = k.temTexto, imsv = k.ehImg || k.ehSvg;
  let h = '';
  // texto: trecho selecionado
  if (st.editando) {
    h += `<div class="sec"><span class="sec-t mostarda">Trecho selecionado</span><p class="dica">Selecione palavras e mude só elas.</p>
      <div class="campo"><label>Tamanho</label><input type="number" data-trecho="font-size" placeholder="px" min="8" max="400"></div>
      <div class="campo duplo"><label>Fonte</label><select data-trecho="font-family"><option value="">—</option>${fontesDisponiveis().map(f => `<option value='"${esc(f)}"'>${esc(f)}</option>`).join('')}</select></div>
      <div class="campo duplo"><label>Peso</label><select data-trecho="font-weight"><option value="">—</option>${[300, 400, 500, 600, 700, 800, 900].map(w => `<option>${w}</option>`).join('')}</select></div>
      <div class="grupo-btn"><button class="btn-seg" data-trecho-btn="underline"><u>Sublinhar</u></button><button class="btn-seg" data-trecho-btn="line-through"><s>Riscar</s></button><button class="btn-seg" data-trecho-btn="upper">MAIÚSC.</button><button class="btn-seg" data-trecho-btn="limpar">Limpar estilo</button></div></div>`;
  }
  // preenchimentos
  if (!imsv && !(k.grupo && !ehMoldura(el))) {
    const fs = fx.fills || [];
    h += `<div class="sec"><span class="sec-t terracota">Preenchimentos</span><p class="dica">Camadas por cima do fundo. A de cima aparece na frente.</p>
      ${fs.map((f, n) => `<div class="fill-cartao">
        <div class="fill-cab"><select data-pk="fills.${n}.t" data-tipo="txt">${TIPOS_FILL.map(([v, t]) => `<option value="${v}" ${f.t === v ? 'selected' : ''}>${t}</option>`).join('')}</select>
          <button class="cam-b" data-fill-acao="cima" data-n="${n}" title="Subir">↑</button><button class="cam-b" data-fill-acao="baixo" data-n="${n}" title="Descer">↓</button>
          <button class="cam-b" data-ptog="fills.${n}.oculto" title="Mostrar ou ocultar">${f.oculto ? '🙈' : '👁'}</button><button class="cam-b" data-fill-acao="tirar" data-n="${n}" title="Tirar">×</button></div>
        ${f.t === 'imagem' || f.t === 'shader' ? `<button class="btn claro cheio" data-fill-acao="${f.t === 'shader' ? 'shader' : 'img'}" data-n="${n}">${f.img ? (f.t === 'shader' ? 'Editar shader' : 'Trocar imagem') : (f.t === 'shader' ? 'Escolher shader' : 'Escolher imagem')}</button>
            ${seg(`fills.${n}.ajuste`, f.ajuste || 'cover', [['cover', 'Preencher'], ['contain', 'Caber'], ['repetir', 'Repetir']])}
            ${faixa('Posição ↔', `fills.${n}.x`, f.x ?? 50, 0, 100)}${faixa('Posição ↕', `fills.${n}.y`, f.y ?? 50, 0, 100)}`
          : `<p class="dica">Cor ${f.t === 'cor' ? '' : '1'}</p>${corMini(f.a, `fills.${n}.a`)}
            ${f.t !== 'cor' ? `<p class="dica">Cor 2</p>${corMini(f.b, `fills.${n}.b`)}` : ''}
            ${f.t === 'linear' || f.t === 'conico' ? faixa('Ângulo', `fills.${n}.ang`, f.ang ?? (f.t === 'linear' ? 135 : 0), 0, 360) : ''}
            ${f.t === 'radial' || f.t === 'conico' ? faixa('Centro ↔', `fills.${n}.x`, f.x ?? 50, 0, 100) + faixa('Centro ↕', `fills.${n}.y`, f.y ?? 50, 0, 100) : ''}`}
        ${faixa('Opacidade', `fills.${n}.op`, f.op ?? 100, 0, 100)}</div>`).join('')}
      <div class="grupo-btn"><button class="btn claro" data-fill-acao="novo">+ Preenchimento</button>${txt ? tog('fillTexto', fx.fillTexto, 'Aplicar no texto') : ''}</div></div>`;
  }
  // sombras
  if (!k.ehRaiz) {
    const ss = fx.sombras || [];
    h += `<div class="sec"><span class="sec-t chocolate">Sombras</span>
      ${ss.map((o, n) => `<div class="fill-cartao"><div class="fill-cab"><b style="flex:1;font-size:13px">Sombra ${n + 1}</b>${!txt && !imsv ? tog(`sombras.${n}.dentro`, o.dentro, 'Interna') : ''}
          <button class="cam-b" data-ptog="sombras.${n}.oculto">${o.oculto ? '🙈' : '👁'}</button><button class="cam-b" data-sombra-tirar="${n}">×</button></div>
        ${faixa('X', `sombras.${n}.x`, o.x ?? 0, -120, 120)}${faixa('Y', `sombras.${n}.y`, o.y ?? 12, -120, 120)}${faixa('Desfoque', `sombras.${n}.b`, o.b ?? 30, 0, 200)}
        ${!txt && !imsv ? faixa('Espalhar', `sombras.${n}.s`, o.s ?? 0, -60, 100) : ''}${faixa('Opacidade', `sombras.${n}.op`, o.op ?? 35, 0, 100)}${corMini(o.cor, `sombras.${n}.cor`)}</div>`).join('')}
      <button class="btn claro" data-sombra-nova="1">+ Sombra</button></div>`;
  }
  // filtros e efeitos
  const f = fx.f || {};
  h += `<div class="sec"><span class="sec-t salvia">Filtros e efeitos</span>
    ${faixa('Desfoque', 'f.blur', f.blur ?? 0, 0, 60)}${faixa('Brilho', 'f.brilho', f.brilho ?? 100, 0, 200)}${faixa('Contraste', 'f.contraste', f.contraste ?? 100, 0, 200)}
    ${faixa('Saturação', 'f.sat', f.sat ?? 100, 0, 300)}${faixa('Preto e branco', 'f.cinza', f.cinza ?? 0, 0, 100)}${faixa('Sépia', 'f.sepia', f.sepia ?? 0, 0, 100)}
    ${faixa('Inverter', 'f.inverter', f.inverter ?? 0, 0, 100)}${faixa('Matiz', 'f.matiz', f.matiz ?? 0, 0, 360)}
    ${!k.ehRaiz ? faixa('Vidro (desfoca atrás)', 'vidro', fx.vidro ?? 0, 0, 60) : ''}
    ${el.tagName !== 'IMG' && el.tagName.toLowerCase() !== 'svg' ? faixa('Granulado', 'grao', fx.grao ?? 0, 0, 100) : ''}
    <div class="campo duplo"><label>Mistura</label><select data-pk="mistura" data-tipo="txt">${MISTURAS.map(([v, t]) => `<option value="${v}" ${(fx.mistura || '') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <button class="btn-seg" data-fx-limpar="1">Tirar todos os efeitos</button></div>`;
  // cantos, borda, contorno
  if (!imsv || k.ehImg) {
    const rr = fx.raio || { tl: parseInt(c.borderTopLeftRadius) || 0, tr: parseInt(c.borderTopRightRadius) || 0, br: parseInt(c.borderBottomRightRadius) || 0, bl: parseInt(c.borderBottomLeftRadius) || 0 };
    const co = fx.contorno || {};
    h += `<div class="sec"><span class="sec-t terracota">Cantos e contorno</span>
      <div class="cantos">${[['tl', '↖'], ['tr', '↗'], ['bl', '↙'], ['br', '↘']].map(([q, s2]) => `<label>${s2}<input type="number" min="0" data-pk="raio.${q}" value="${rr[q] || 0}"></label>`).join('')}</div>
      ${parseFloat(c.borderTopWidth) > 0 ? `<div class="campo duplo"><label>Estilo da borda</label>${seg('bordaEstilo', fx.bordaEstilo || 'solid', [['solid', 'Lisa'], ['dashed', 'Tracejada'], ['dotted', 'Pontilhada'], ['double', 'Dupla']])}</div>` : ''}
      ${faixa('Contorno', 'contorno.w', co.w ?? 0, 0, 40)}${+co.w ? faixa('Afastamento', 'contorno.off', co.off ?? 0, -40, 60) + corMini(co.cor, 'contorno.cor') : ''}</div>`;
  }
  // texto avançado
  if (txt) {
    const t = fx.txt || {};
    h += `<div class="sec"><span class="sec-t mostarda">Texto avançado</span>
      ${faixa('Contorno da letra', 'txt.stroke', t.stroke ?? 0, 0, 20, .5)}${+t.stroke ? corMini(t.strokeCor, 'txt.strokeCor') + `<div class="grupo-btn">${tog('txt.fora', t.fora, 'Contorno por fora')}</div>` : ''}
      <div class="campo duplo"><label>Linha</label>${seg('txt.deco', t.deco || '', [['', 'Nenhuma'], ['underline', 'Sublinhado'], ['line-through', 'Riscado'], ['overline', 'Em cima']])}</div>
      ${faixa('Máx. de linhas', 'txt.linhas', t.linhas ?? 0, 0, 12)}
      ${faixa('Largura (wdth)', 'txt.wdth', t.wdth ?? 100, 50, 150)}${faixa('Inclinação (slnt)', 'txt.slnt', t.slnt ?? 0, -15, 15)}
      <p class="dica">OpenType</p><div class="grupo-btn">${tog('txt.tnum', t.tnum, 'Números tabulares')}${tog('txt.onum', t.onum, 'Números antigos')}${tog('txt.smcp', t.smcp, 'Versalete')}${tog('txt.frac', t.frac, 'Frações')}${tog('txt.ss01', t.ss01, 'Estilo alt. 1')}${tog('txt.salt', t.salt, 'Alternativas')}${tog('txt.swsh', t.swsh, 'Floreios')}${tog('txt.semLiga', t.semLiga, 'Sem ligaturas')}</div>
      <p class="dica" style="margin-top:8px">Caixa do texto</p><div class="grupo-btn">${tog('txt.nowrap', t.nowrap, 'Não quebrar')}${tog('txt.balance', t.balance, 'Linhas equilibradas')}<button class="btn-seg" data-auto-largura="1">Largura automática</button></div></div>`;
  }
  // máscara e moldura
  if (!k.ehRaiz) {
    h += `<div class="sec"><span class="sec-t salvia">Máscara</span><div class="mascaras">
      <button class="masc ${!fx.mascara ? 'ativa' : ''}" data-pset="mascara" data-pv='""' title="Sem máscara">∅</button>
      ${Object.keys(MASCARAS).map(m => `<button class="masc ${fx.mascara === m ? 'ativa' : ''}" data-pset="mascara" data-pv='"${m}"' title="${m}"><svg viewBox="0 0 100 100">${MASCARAS[m]}</svg></button>`).join('')}</div>
      ${k.ehImg && !ehMoldura(el.parentElement) ? '<button class="btn mostarda cheio" data-moldura="1" style="margin-top:10px">✂ Recortar (moldura)</button><p class="dica">A foto fica dentro de uma moldura: arraste e dê zoom nela por dentro.</p>' : ''}
      ${ehMoldura(el) ? '<p class="dica"><b>Duplo clique</b> na moldura para mover e dar zoom na foto por dentro.</p><button class="btn claro" data-tirar-moldura="1">Tirar a moldura</button>' : ''}
      ${k.ehImg && ehMoldura(el.parentElement) ? '<p class="dica">Você está ajustando a foto dentro da moldura. Esc volta.</p>' : ''}</div>`;
  }
  // layout automático
  const temFilhos = [...el.children].some(x => x.id !== '__ov' && !x.classList.contains('granulado'));
  if ((k.ehRaiz || (temFilhos && !txt && !imsv)) && !ehMoldura(el) && !el.classList.contains('grupo-livre')) {
    const flex = c.display.includes('flex'), lin = c.flexDirection.startsWith('row'), gneg = el.classList.contains('gap-neg');
    const gap = gneg ? parseInt(el.style.getPropertyValue('--gn')) || 0 : parseInt(c.rowGap) || 0;
    h += `<div class="sec"><span class="sec-t terracota">Layout automático</span>
      <div class="grupo-btn">${seg('@display', flex ? 'flex' : 'block', [['flex', 'Ligado'], ['block', 'Desligado']])}</div>
      ${flex ? `<div class="campo duplo"><label>Direção</label>${seg('@flex-direction', lin ? 'row' : 'column', [['column', '↓ Coluna'], ['row', '→ Linha']])}</div>
        <div class="campo duplo"><label>Alinhar</label>${seg('@align-items', c.alignItems, [['flex-start', 'Início'], ['center', 'Centro'], ['flex-end', 'Fim'], ['stretch', 'Esticar']])}</div>
        <div class="campo duplo"><label>Distribuir</label>${seg('@justify-content', c.justifyContent, [['flex-start', 'Início'], ['center', 'Centro'], ['flex-end', 'Fim'], ['space-between', 'Espaçar']])}</div>
        <div class="grupo-btn">${seg('@flex-wrap', c.flexWrap, [['nowrap', 'Sem quebra'], ['wrap', 'Quebrar linha']])}</div>
        <div class="campo"><label>Espaço</label><input type="range" data-gap="1" min="-120" max="200" value="${gap}"><input type="number" data-gap="1" value="${gap}"></div>
        <div class="cantos">${[['top', '↑'], ['right', '→'], ['bottom', '↓'], ['left', '←']].map(([q, s2]) => `<label>${s2}<input type="number" min="0" data-pad="${q}" value="${parseInt(c['padding' + q[0].toUpperCase() + q.slice(1)]) || 0}"></label>`).join('')}</div>` : ''}</div>`;
  }
  // posição: no fluxo ou solto, e fixar
  if (!k.ehRaiz && !ehMoldura(el.parentElement)) {
    const solto = ['absolute', 'fixed'].includes(c.position);
    h += `<div class="sec"><span class="sec-t chocolate">Restrições</span><div class="grupo-btn">${seg('@solto', solto ? '1' : '0', [['0', 'No fluxo do layout'], ['1', 'Solto (absoluto)']])}</div>
      ${solto ? `<p class="dica" style="margin-top:8px">Preso a</p><div class="grupo-btn">${seg('@fixarx', el.style.right && !el.style.left ? 'r' : 'l', [['l', '← Esquerda'], ['r', 'Direita →']])}${seg('@fixary', el.style.bottom && !el.style.top ? 'b' : 't', [['t', '↑ Topo'], ['b', 'Base ↓']])}</div>` : ''}</div>`;
  }
  return h;
}

/* ---------------- Eventos do painel (delegação em #abaEditar) ---------------- */
function valorDe(t) { if (t.dataset.tipo === 'txt') return t.value; if (t.dataset.tipo === 'cor') return t.value.toUpperCase(); return t.value === '' ? 0 : +t.value; }
function ligarPro() {
  const pe = $('#abaEditar');
  pe.addEventListener('input', ev => {
    const t = ev.target; if (!st.sel) return;
    if (t.dataset.pk) { const par = t.closest('.campo'); if (par) par.querySelectorAll('input[data-pk]').forEach(x => { if (x !== t) x.value = t.value; }); mudarFx(t.dataset.pk, valorDe(t)); if (t.tagName === 'SELECT') painelEditar(); }
    else if (t.dataset.gap) { t.closest('.campo').querySelectorAll('input').forEach(x => { if (x !== t) x.value = t.value; }); definirGap(+t.value); }
    else if (t.dataset.pad) { const { i, el } = st.sel; antes('pad-' + t.dataset.pad); el.style.setProperty('padding-' + t.dataset.pad, (+t.value || 0) + 'px'); serializar(i); salvarLogo(); desenharAlcas(); }
  });
  pe.addEventListener('change', ev => {
    const t = ev.target; if (!st.sel) return;
    if (t.dataset.trecho) { estiloTrecho({ [t.dataset.trecho]: t.dataset.trecho === 'font-size' ? (t.value ? t.value + 'px' : '') : t.value }); t.value = ''; }
  });
  pe.addEventListener('mousedown', ev => { if (st.editando && ev.target.closest('[data-trecho-btn]')) ev.preventDefault(); });
  pe.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b || !st.sel) return; const { i, el } = st.sel;
    if (b.dataset.pv != null && b.closest('[data-pkc]')) { mudarFx(b.closest('[data-pkc]').dataset.pkc, b.dataset.pv, 'cor' + Math.random()); painelEditar(); }
    else if (b.dataset.pset) {
      const v = JSON.parse(b.dataset.pv), k = b.dataset.pset;
      if (k.startsWith('@')) definirLayout(k.slice(1), v); else mudarFx(k, v, 'set' + Math.random());
      painelEditar();
    }
    else if (b.dataset.ptog) { const fx = fxDe(el); mudarFx(b.dataset.ptog, !pegar(fx, b.dataset.ptog), 'tog' + Math.random()); painelEditar(); }
    else if (b.dataset.fillAcao) acaoFill(b.dataset.fillAcao, +b.dataset.n);
    else if (b.dataset.sombraNova) { const fx = fxDe(el); mudarFx('sombras', [...(fx.sombras || []), { x: 0, y: 14, b: 36, s: 0, op: 35, cor: 'var(--c-tinta)' }], 'sombra' + Math.random()); painelEditar(); }
    else if (b.dataset.sombraTirar != null) { const fx = fxDe(el); const ss = fx.sombras || []; ss.splice(+b.dataset.sombraTirar, 1); mudarFx('sombras', ss, 'sombra' + Math.random()); painelEditar(); }
    else if (b.dataset.fxLimpar) {
      antes('fx-limpar' + Math.random());
      selEls().forEach(x => { const fx = fxDe(x); const vazio = {}; Object.keys(fx).forEach(k => { vazio[k] = Array.isArray(fx[k]) ? [] : (k === 'f' || k === 'txt' || k === 'contorno' ? {} : (k === 'raio' ? null : (k === 'fillTexto' ? false : (typeof fx[k] === 'number' ? 0 : '')))); }); aplicarFx(x, vazio); delete x.dataset.fx; });
      serializar(i); salvarLogo(); painelEditar(); desenharAlcas();
    }
    else if (b.dataset.trechoBtn) { const k = b.dataset.trechoBtn; estiloTrecho(k === 'limpar' ? null : k === 'upper' ? { 'text-transform': 'uppercase' } : { 'text-decoration-line': k }); }
    else if (b.dataset.autoLargura) { antes('auto-larg'); el.style.width = 'max-content'; el.style.maxWidth = 'none'; serializar(i); salvarLogo(); desenharAlcas(); }
    else if (b.dataset.moldura) criarMoldura();
    else if (b.dataset.tirarMoldura) tirarMoldura();
  });
}
function acaoFill(a, n) {
  const el = st.sel.el, fx = fxDe(el), fs = fx.fills || [];
  const pal = paleta().filter(p => p[0] !== 'branco');
  if (a === 'novo') fs.unshift({ t: 'linear', a: `var(--${pal[0][0]})`, b: `var(--${(pal[1] || pal[0])[0]})`, ang: 135, op: 100 });
  else if (a === 'tirar') fs.splice(n, 1);
  else if (a === 'cima' && n > 0) [fs[n - 1], fs[n]] = [fs[n], fs[n - 1]];
  else if (a === 'baixo' && n < fs.length - 1) [fs[n + 1], fs[n]] = [fs[n], fs[n + 1]];
  else if (a === 'img') return escolherMidia(id => { mudarFx(`fills.${n}.img`, id, 'fimg'); painelEditar(); });
  else if (a === 'shader') return window.abrirShader ? abrirShader(n) : toast('Shaders chegam no próximo bloco.');
  else return;
  mudarFx('fills', fs, 'fill' + Math.random()); painelEditar();
}
async function escolherMidia(cb) {
  abrirModal(`<h2>Escolher imagem</h2><button class="btn mostarda" id="emSubir">⬆ Subir do computador</button><div class="grade" id="emGrade" style="margin-top:12px"><p class="dica">Carregando…</p></div>`, true);
  const { data } = await sb.from('nc_docs').select('id,thumb:data->>thumb').eq('col', MID).order('updated_at', { ascending: false }).limit(80);
  $('#emGrade').innerHTML = (data || []).map(r => `<button class="tile foto" data-id="${esc(r.id)}"><img src="${r.thumb}" alt=""></button>`).join('') || '<p class="dica">Nenhuma foto ainda.</p>';
  $('#emGrade').onclick = async ev => { const b = ev.target.closest('[data-id]'); if (!b) return; fecharModal(); await garantirMidia('midia:' + b.dataset.id); cb(b.dataset.id); };
  $('#emSubir').onclick = () => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = async () => { const id = await guardarFoto(inp.files[0]); if (id) { fecharModal(); cb(id); } }; inp.click();
  };
}
async function guardarFoto(f) {
  if (!f) return null; toast('Preparando a imagem…');
  const img = await new Promise((ok, erro) => { const im = new Image(); im.onload = () => ok(im); im.onerror = erro; im.src = URL.createObjectURL(f); });
  const reduz = (max, q, tipo = 'image/jpeg') => { const k = Math.min(1, max / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); return cv.toDataURL(tipo, q); };
  const png = /png|svg|webp|gif/.test(f.type);
  const id = novoId('m'), dataUrl = reduz(2000, .86, png ? 'image/png' : 'image/jpeg'), thumb = reduz(320, .7);
  const { error } = await sb.from('nc_docs').upsert({ col: MID, id, data: { nome: f.name || 'imagem', dataUrl, thumb, w: img.width, h: img.height, criadoEm: new Date().toISOString() } });
  if (error) { toast('Não deu para subir: ' + error.message); return null; }
  st.midia[id] = dataUrl; return id;
}

/* ---------------- Estilo por trecho (rich text) ---------------- */
function estiloTrecho(estilo) {
  const e = st.editando; if (!e) return toast('Dê duplo clique no texto e selecione as palavras.');
  const d = doc(e.i), s = d.getSelection(); const r = s.rangeCount ? s.getRangeAt(0) : st.faixa;
  if (!r || r.collapsed) return toast('Selecione as palavras primeiro.');
  if (!estilo) { const frag = r.extractContents(); const t = d.createTextNode(frag.textContent); r.insertNode(t); }
  else {
    const sp = d.createElement('span'); Object.entries(estilo).forEach(([k, v]) => sp.style.setProperty(k, v));
    try { sp.append(r.extractContents()); r.insertNode(sp); } catch (x) { return toast('Não deu para aplicar nessa parte.'); }
    s.removeAllRanges(); const nr = d.createRange(); nr.selectNodeContents(sp); s.addRange(nr);
  }
  serializar(e.i); salvarLogo();
}

/* ---------------- Layout automático e restrições ---------------- */
function definirGap(v) {
  const { i, el } = st.sel; antes('gap');
  if (v < 0) { el.style.gap = '0px'; el.classList.add('gap-neg'); el.style.setProperty('--gn', v + 'px'); }
  else { el.classList.remove('gap-neg'); el.style.removeProperty('--gn'); el.style.gap = v + 'px'; }
  el.classList.toggle('lin', getComputedStyle0(el).flexDirection.startsWith('row'));
  serializar(i); salvarLogo(); desenharAlcas();
}
function definirLayout(prop, v) {
  const { i, el } = st.sel, w = win(i); antes('layout-' + prop + Math.random());
  if (prop === 'solto') {
    const solto = v === '1';
    if (solto) {
      const p = el.offsetParent || raiz(i), R = el.getBoundingClientRect(), P = p.getBoundingClientRect();
      el.style.translate = ''; el.classList.add('livre'); el.style.margin = '0';
      el.style.left = Math.round(R.left - P.left - p.clientLeft) + 'px'; el.style.top = Math.round(R.top - P.top - p.clientTop) + 'px';
      el.style.width = Math.round(R.width) + 'px';
    } else { el.classList.remove('livre', 'forma'); ['left', 'top', 'right', 'bottom', 'position'].forEach(k => el.style.removeProperty(k)); el.style.translate = ''; }
  } else if (prop === 'fixarx' || prop === 'fixary') {
    const p = el.parentElement, R = el.getBoundingClientRect(), P = p.getBoundingClientRect();
    el.style.translate = '';
    if (prop === 'fixarx') { if (v === 'r') { el.style.right = Math.round(P.right - R.right) + 'px'; el.style.left = ''; } else { el.style.left = Math.round(R.left - P.left) + 'px'; el.style.right = ''; } }
    else { if (v === 'b') { el.style.bottom = Math.round(P.bottom - R.bottom) + 'px'; el.style.top = ''; } else { el.style.top = Math.round(R.top - P.top) + 'px'; el.style.bottom = ''; } }
  } else {
    el.style.setProperty(prop, v);
    if (prop === 'flex-direction') el.classList.toggle('lin', v === 'row');
  }
  serializar(i); salvarLogo(); desenharAlcas();
}

/* ---------------- Moldura de recorte ---------------- */
function criarMoldura() {
  const { i, el } = st.sel; if (el.tagName !== 'IMG') return;
  antes('moldura' + Math.random());
  const c = win(i).getComputedStyle(el), d = doc(i), fr = d.createElement('div');
  fr.className = 'recorte';
  ['livre', 'foto-cheia', 'sobre'].forEach(k => { if (el.classList.contains(k)) { fr.classList.add(k); el.classList.remove(k); } });
  for (const p of ['left', 'top', 'right', 'bottom', 'translate', 'rotate', 'margin', 'align-self', 'flex', 'opacity', 'border-radius', 'mask-image', '-webkit-mask-image', 'mask-size', '-webkit-mask-size', 'mask-repeat', '-webkit-mask-repeat', 'box-shadow', 'filter']) {
    const v = el.style.getPropertyValue(p); if (v) { fr.style.setProperty(p, v); el.style.removeProperty(p); }
  }
  if (!fr.classList.contains('foto-cheia')) { fr.style.width = c.width; fr.style.height = c.height; }
  if (!fr.style.borderRadius) fr.style.borderRadius = c.borderRadius;
  if (el.dataset.fx) { fr.dataset.fx = el.dataset.fx; delete el.dataset.fx; }
  el.style.position = 'absolute'; el.style.left = '0px'; el.style.top = '0px'; el.style.width = '100%'; el.style.height = '100%'; el.style.margin = '0'; el.style.borderRadius = '0'; el.style.maxWidth = 'none';
  el.before(fr); fr.append(el);
  serializar(i); salvarLogo(); st.dentro = fr; selecionar(i, el, true);
  toast('Moldura pronta: arraste a foto por dentro e use as alças para dar zoom. Esc sai.');
}
function tirarMoldura() {
  const { i } = st.sel; let fr = st.sel.el; if (!ehMoldura(fr)) fr = fr.parentElement; if (!ehMoldura(fr)) return;
  const img = fr.querySelector('img'); if (!img) return; antes('tirar-moldura' + Math.random());
  const c = win(i).getComputedStyle(fr);
  ['position', 'left', 'top', 'width', 'height', 'margin', 'border-radius', 'translate', 'max-width'].forEach(k => img.style.removeProperty(k));
  ['livre', 'foto-cheia', 'sobre'].forEach(k => { if (fr.classList.contains(k)) img.classList.add(k); });
  for (const p of ['left', 'top', 'right', 'bottom', 'translate', 'rotate', 'margin', 'align-self', 'flex', 'opacity', 'border-radius', 'mask-image', '-webkit-mask-image', 'mask-size', '-webkit-mask-size', 'mask-repeat', '-webkit-mask-repeat', 'box-shadow', 'filter']) { const v = fr.style.getPropertyValue(p); if (v) img.style.setProperty(p, v); }
  if (!img.classList.contains('foto-cheia')) { img.style.width = c.width; img.style.height = c.height; }
  if (fr.dataset.fx) img.dataset.fx = fr.dataset.fx;
  fr.replaceWith(img); st.dentro = null; serializar(i); salvarLogo(); selecionar(i, img);
}

/* ---------------- Versões ---------------- */
const ultimaVersao = {};
async function guardarVersao(nome, dados) {
  if (!st.carId) return;
  dados = dados || st.car; if (!dados) return;
  const em = new Date().toISOString(), id = `${st.carId}~${em.replace(/\D/g, '').slice(0, 17)}`;
  const { error } = await sb.from('nc_docs').upsert({ col: VER, id, data: { car: st.carId, nome: nome || '', em, por: st.user?.email || '', titulo: dados.titulo || '', slides: (dados.slides || []).length, dados: JSON.parse(JSON.stringify(dados)) } });
  if (!error) ultimaVersao[st.carId] = Date.now(); else console.warn('versão', error);
  return error;
}
async function listarVersoes(carId) {
  const { data } = await sb.from('nc_docs').select('id,em:data->>em,por:data->>por,nome:data->>nome,slides:data->>slides').eq('col', VER).like('id', carId + '~%');
  return (data || []).sort((a, b) => (b.em || '').localeCompare(a.em || ''));
}
async function abrirVersoes() {
  if (!st.carId) return;
  abrirModal(`<h2>Histórico de versões</h2><p class="dica">O Studio guarda uma versão a cada 10 minutos de edição. Também dá para guardar uma agora, com nome.</p>
    <div class="linha-campo"><input id="vNome" placeholder="Nome (ex.: aprovada pelo cliente)"><button class="btn terracota" id="vGuardar">Guardar versão</button></div>
    <div id="vLista" class="versoes"><p class="dica">Carregando…</p></div>`, true);
  $('#vGuardar').onclick = async () => { if (st.sujo) await salvarAgora(); const e = await guardarVersao($('#vNome').value.trim()); toast(e ? 'Não deu: ' + e.message : 'Versão guardada ✓'); abrirVersoes(); };
  const vs = await listarVersoes(st.carId);
  $('#vLista').innerHTML = vs.map(v => `<div class="versao"><div><b>${esc(v.nome || 'Automática')}</b><br><span class="dica">${new Date(v.em).toLocaleString('pt-BR')} · ${esc(v.por || '')} · ${v.slides} slides</span></div>
    <div class="grupo-btn"><button class="btn-seg" data-ver="${esc(v.id)}">Ver</button><button class="btn-seg" data-restaurar="${esc(v.id)}">Restaurar</button></div></div>`).join('') || '<p class="dica">Nenhuma versão ainda.</p>';
  $('#vLista').onclick = async ev => {
    const b = ev.target.closest('button'); if (!b) return;
    const id = b.dataset.ver || b.dataset.restaurar;
    const { data } = await sb.from('nc_docs').select('id,data').eq('col', VER).eq('id', id);
    const v = data && data[0] && data[0].data; if (!v) return toast('Versão não encontrada.');
    if (b.dataset.ver) {
      const [w, h] = FORMATOS[v.dados.formato] || FORMATOS['4:5'], z = 160 / w;
      await garantirMidia(v.dados.slides.map(s => s.html).join(' '));
      abrirModal(`<h2>${esc(v.nome || 'Versão')} · ${new Date(v.em).toLocaleString('pt-BR')}</h2><div class="layouts">${v.dados.slides.map(s => `<div class="lay"><div class="lay-prev" style="height:${h * z}px"><iframe tabindex="-1" style="width:${w}px;height:${h}px;transform:scale(${z})" srcdoc="${esc(docSlide(s.html, v.dados, false))}"></iframe></div>${esc(s.nome || '')}</div>`).join('')}</div>
        <div class="grupo-btn" style="margin-top:14px"><button class="btn terracota" id="vRest">Restaurar esta versão</button><button class="btn claro" id="vVolta">Voltar</button></div>`, true);
      $('#vVolta').onclick = abrirVersoes; $('#vRest').onclick = () => restaurar(v);
    } else restaurar(v);
  };
}
async function restaurar(v) {
  if (!confirm('Restaurar esta versão? O estado atual fica guardado no histórico antes.')) return;
  if (st.sujo) await salvarAgora();
  await guardarVersao('Antes de restaurar');
  antes('restaurar' + Math.random());
  const manter = { versao: st.car.versao };
  st.car = { ...JSON.parse(JSON.stringify(v.dados)), ...manter };
  fecharModal(); await aplicarCarrossel(false); await salvarAgora(); toast('Versão restaurada ✓ (Ctrl+Z desfaz)');
}

/* ---------------- Exportar ---------------- */
let _jspdf;
function carregarScript(src) { return new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = erro; document.head.append(s); }); }
async function jsPDFClasse() { if (!_jspdf) { await carregarScript('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js'); _jspdf = window.jspdf.jsPDF; } return _jspdf; }
const MIME = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' };
function imagemDoSlide(i, fmt = 'png', escala = 2) {
  return prepararCaptura(i, (el, w, h) => modernScreenshot.domToBlob(el, { scale: escala, width: w, height: h, type: MIME[fmt] || 'image/png', quality: .92, backgroundColor: fmt === 'jpg' ? '#FFFFFF' : null }));
}
const blobParaDataUrl = b => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
async function pdfDe(indices, escala) {
  const J = await jsPDFClasse(), [w, h] = dims();
  const pdf = new J({ orientation: w > h ? 'l' : 'p', unit: 'px', format: [w, h], hotfixes: ['px_scaling'], compress: true });
  for (let k = 0; k < indices.length; k++) {
    toast(`PDF: slide ${k + 1} de ${indices.length}…`);
    if (k) pdf.addPage([w, h], w > h ? 'l' : 'p');
    pdf.addImage(await blobParaDataUrl(await imagemDoSlide(indices[k], 'jpg', escala)), 'JPEG', 0, 0, w, h, undefined, 'FAST');
  }
  return pdf.output('blob');
}
async function arquivoDoSlide(i, fmt, escala) {
  if (fmt === 'svg') return svgDoSlide(i);
  if (fmt === 'pdf') return pdfDe([i], escala);
  return imagemDoSlide(i, fmt, escala);
}
baixarSlide = async function (i, fmt = 'png', escala = 2) {
  if (st.editando) terminarEdicao(); toast('Gerando ' + fmt.toUpperCase() + '…');
  baixarBlob(await arquivoDoSlide(i, fmt, escala), nomeArq(i, fmt)); toast(fmt.toUpperCase() + ' baixado ✓');
};
baixarTudo = async function (fmt = 'png', escala = 2, pdfUnico = true) {
  if (!st.car) return; if (st.editando) terminarEdicao();
  const n = st.car.slides.length, base = (st.car.titulo || 'carrossel').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w]+/g, '-').toLowerCase();
  if (fmt === 'pdf' && pdfUnico) { baixarBlob(await pdfDe([...Array(n).keys()], escala), base + '.pdf'); return toast('PDF baixado ✓'); }
  const zip = new JSZip();
  for (let i = 0; i < n; i++) { toast(`Gerando ${i + 1} de ${n}…`); zip.file(nomeArq(i, fmt), await arquivoDoSlide(i, fmt, escala)); }
  if (st.car.legenda) zip.file('legenda.txt', st.car.legenda);
  baixarBlob(await zip.generateAsync({ type: 'blob' }), `${base}-${fmt}.zip`); toast(`<b>${n} ${fmt.toUpperCase()}</b> baixados ✓`);
};
menuBaixar = function () {
  if (!st.car) return;
  let fmt = 'png', quais = 'todos', escala = 2, pdfUnico = true;
  const op = (v, b, t, at) => `<button class="opcao ${at ? 'ativa' : ''}" data-v="${v}"><b>${b}</b>${t}</button>`;
  abrirModal(`<h2>Baixar</h2>
    <div class="f">Formato<div class="opcoes" id="bxFmt">${op('png', 'PNG', 'com transparência', 1)}${op('jpg', 'JPG', 'arquivo menor')}${op('webp', 'WebP', 'para site')}${op('svg', 'SVG', 'vetor, texto editável')}${op('pdf', 'PDF', 'mídia kit, proposta')}</div></div>
    <div class="f" id="bxEscalaF">Tamanho<div class="opcoes" id="bxEscala">${op(1, '1x', 'tamanho real')}${op(2, '2x', 'padrão Instagram', 1)}${op(3, '3x', 'extra nítido')}</div></div>
    <div class="f">Quais<div class="opcoes" id="bxQuais">${op('todos', 'Todos os slides', 'ZIP (ou PDF único)', 1)}${st.sel ? op('um', `Só o slide ${st.sel.i + 1}`, 'um arquivo') : ''}</div></div>
    <div class="f" id="bxPdfF" hidden>PDF<div class="opcoes" id="bxPdf">${op('1', 'Um PDF com tudo', 'uma página por slide', 1)}${op('0', 'Um PDF por slide', 'num ZIP')}</div></div>
    <button class="btn terracota" id="bxIr">Baixar</button>
    <h3 style="margin:22px 0 8px">Copiar como código</h3><p class="dica">Do slide ${st.sel ? st.sel.i + 1 : 1}, com o CSS do tema.</p>
    <div class="grupo-btn"><button class="btn claro" data-cod="html">HTML</button><button class="btn claro" data-cod="react">React (JSX)</button><button class="btn claro" data-cod="tailwind">Tailwind</button></div>`);
  const marcar = (sel, cb) => $(sel).onclick = ev => { const b = ev.target.closest('.opcao'); if (!b) return; $(sel).querySelectorAll('.opcao').forEach(x => x.classList.toggle('ativa', x === b)); cb(b.dataset.v); };
  marcar('#bxFmt', v => { fmt = v; $('#bxEscalaF').hidden = v === 'svg'; $('#bxPdfF').hidden = v !== 'pdf'; });
  marcar('#bxEscala', v => escala = +v); marcar('#bxQuais', v => quais = v); marcar('#bxPdf', v => pdfUnico = v === '1');
  $('#bxIr').onclick = () => { const i = st.sel?.i; fecharModal(); if (quais === 'um' && i != null) baixarSlide(i, fmt, escala); else baixarTudo(fmt, escala, pdfUnico); };
  $('#modal').querySelectorAll('[data-cod]').forEach(b => b.onclick = () => copiarCodigo(b.dataset.cod, st.sel ? st.sel.i : 0));
};

/* ---------------- Copiar como código ---------------- */
function htmlLimpo(i) {
  const c = limparClone(doc(i).body.cloneNode(true));
  c.querySelectorAll('[data-fx],[data-nome],[data-trava],[data-oculto]').forEach(x => { ['fx', 'nome', 'trava'].forEach(k => delete x.dataset[k]); if (x.dataset.oculto) x.remove(); });
  return trocaMidia(c.innerHTML.trim());
}
function estiloParaObj(s) {
  const o = {}; s.split(';').map(x => x.trim()).filter(Boolean).forEach(d => { const k = d.indexOf(':'); if (k < 0) return; let p = d.slice(0, k).trim(); const v = d.slice(k + 1).trim(); if (!p.startsWith('--')) p = p.replace(/^-webkit-/, 'Webkit-').replace(/-([a-z])/g, (m, l) => l.toUpperCase()); o[p] = v; }); return o;
}
function paraJSX(html) {
  const t = document.createElement('template'); t.innerHTML = html;
  const walk = (n, ind) => {
    if (n.nodeType === 3) { const tx = n.textContent.replace(/\s+/g, ' '); return tx.trim() ? ind + tx.trim().replace(/[{}<>]/g, c => `{'${c}'}`) : ''; }
    if (n.nodeType !== 1) return '';
    const tag = n.tagName.toLowerCase(), attrs = [...n.attributes].map(a => {
      if (a.name === 'class') return `className="${a.value}"`;
      if (a.name === 'style') return `style={${JSON.stringify(estiloParaObj(a.value))}}`;
      const nm = { 'fill-rule': 'fillRule', 'stroke-width': 'strokeWidth', 'viewbox': 'viewBox', 'preserveaspectratio': 'preserveAspectRatio', 'tabindex': 'tabIndex', 'for': 'htmlFor' }[a.name] || a.name;
      return `${nm}="${a.value.replace(/"/g, '&quot;')}"`;
    }).join(' ');
    const kids = [...n.childNodes].map(k => walk(k, ind + '  ')).filter(Boolean);
    const vazio = ['img', 'br', 'hr', 'input', 'path', 'line', 'ellipse', 'rect', 'circle'].includes(tag) && !kids.length;
    return vazio ? `${ind}<${tag}${attrs ? ' ' + attrs : ''} />` : `${ind}<${tag}${attrs ? ' ' + attrs : ''}>\n${kids.join('\n')}\n${ind}</${tag}>`;
  };
  return [...t.content.childNodes].map(n => walk(n, '    ')).filter(Boolean).join('\n');
}
function paraTailwind(html) {
  const t = document.createElement('template'); t.innerHTML = html;
  t.content.querySelectorAll('[style]').forEach(el => {
    const extra = el.getAttribute('style').split(';').map(x => x.trim()).filter(Boolean).map(d => { const k = d.indexOf(':'); return `[${d.slice(0, k).trim()}:${d.slice(k + 1).trim().replace(/\s+/g, '_')}]`; });
    el.removeAttribute('style'); el.setAttribute('class', [el.getAttribute('class') || '', ...extra].join(' ').trim());
  });
  return t.innerHTML;
}
async function copiarCodigo(tipo, i) {
  const html = htmlLimpo(i), cssTema = await (await fetch(tema().css)).text().catch(() => '');
  const base = await (await fetch('temas/base.css')).text().catch(() => '');
  const css = `/* CSS do tema ${tema().nome} (Studio Criativos) */\n${base}\n${cssTema.replace(/@import[^;]+;/g, '')}\n${st.car.css || ''}`;
  let out;
  if (tipo === 'html') out = `<!doctype html>\n<html><head><meta charset="utf-8">${fontesLinks(st.car)}\n<style>\n:root{--w:${dims()[0]}px;--h:${dims()[1]}px}\n${css}\n</style></head>\n<body>\n${html}\n</body></html>`;
  else if (tipo === 'react') out = `// Slide ${i + 1} · ${st.car.slides[i].nome || ''}\n// Importe o CSS do tema (comentado no fim deste arquivo) uma vez no app.\nexport default function Slide${i + 1}() {\n  return (\n${paraJSX(html)}\n  );\n}\n\n/*\n${css}\n*/`;
  else out = `<!-- Tailwind: estilos soltos viraram classes arbitrárias. As classes do tema dependem do CSS abaixo. -->\n${paraTailwind(html)}\n\n<style>\n${css}\n</style>`;
  try { await navigator.clipboard.writeText(out); toast(`${tipo === 'react' ? 'React' : tipo === 'tailwind' ? 'Tailwind' : 'HTML'} copiado ✓`); }
  catch (e) { abrirModal(`<h2>Código</h2><textarea class="legenda" style="height:60vh">${esc(out)}</textarea>`, true); }
}

/* ---------------- Ganchos no editor ---------------- */
const _aplicarCor = aplicarCor;
aplicarCor = function (acao, cor) { _aplicarCor(acao, cor); if (st.sel && st.sel.el.dataset.fx) { aplicarFx(st.sel.el); serializar(st.sel.i); } };
const _aplicarEstilo = aplicarEstilo;
aplicarEstilo = function (prop, valor, un) {
  if (prop === 'border-radius' && st.sel) { const fx = fxDe(st.sel.el); if (fx.raio) { delete fx.raio; st.sel.el.dataset.fx = JSON.stringify(fx); } }
  _aplicarEstilo(prop, valor, un);
};
const _salvarAgora = salvarAgora;
salvarAgora = async function () {
  const id = st.carId, anterior = id && st.lista[id] ? JSON.parse(JSON.stringify(st.lista[id])) : null;
  await _salvarAgora();
  if (id && anterior && Date.now() - (ultimaVersao[id] || 0) > 10 * 60e3 && (anterior.slides || []).length) guardarVersao('', anterior);
};
const _abrir = abrir;
abrir = async function (id) {
  await _abrir(id);
  if (ultimaVersao[id] == null) { ultimaVersao[id] = 0; listarVersoes(id).then(vs => { if (vs[0]) ultimaVersao[id] = Math.max(ultimaVersao[id], Date.parse(vs[0].em) || 0); }); }
};
const _painelCarrossel = painelCarrossel;
painelCarrossel = function () {
  _painelCarrossel(); if (!st.car) return;
  const p = $('#abaCarrossel'), d = document.createElement('div'); d.className = 'sec';
  d.innerHTML = `<span class="sec-t chocolate">Versões e código</span><div class="grupo-btn"><button class="btn claro" id="bVersoes">🕘 Histórico de versões</button><button class="btn claro" id="bCodigo">⌨ Copiar como código</button></div>`;
  p.insertBefore(d, p.children[3] || null);
  $('#bVersoes').onclick = abrirVersoes; $('#bCodigo').onclick = menuBaixar;
};
ligarPro();
