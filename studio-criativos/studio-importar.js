/* Studio Criativos · importar (v4):
   - Colar direto do Figma (Ctrl+C no Figma → Ctrl+V aqui): lê o formato interno da área de transferência
     (fig-kiwi: esquema kiwi + dados compactados) e recria frames, formas, vetores, textos, cores, gradientes,
     contornos, sombras, desfoque, cantos, rotação e opacidade como camadas editáveis.
   - Snapshot: o favorito "Capturar para o Studio" copia um pedaço de qualquer site (com estilos) e o Ctrl+V aqui
     vira camadas; as imagens entram na biblioteca do Studio.
   - Fontes próprias: subir .ttf/.otf/.woff/.woff2 (coleção studio_fontes) e usar em qualquer carrossel.
   Bibliotecas (MIT), carregadas só quando precisa: kiwi-schema (Evan Wallace), pako, fzstd. */
'use strict';
const FONTES_COL = 'studio_fontes';
const libs = {};
async function lib(nome) {
  const url = { kiwi: 'https://cdn.jsdelivr.net/npm/kiwi-schema@0.5.0/+esm', pako: 'https://cdn.jsdelivr.net/npm/pako@2.1.0/+esm', zstd: 'https://cdn.jsdelivr.net/npm/fzstd@0.1.1/+esm' }[nome];
  return libs[nome] = libs[nome] || import(url);
}

/* ================= Figma ================= */
function b64bytes(s) { const bin = atob(s.replace(/\s+/g, '')); const u = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k); return u; }
async function descompactar(u) {
  if (u[0] === 0x28 && u[1] === 0xB5 && u[2] === 0x2F && u[3] === 0xFD) return (await lib('zstd')).decompress(u);
  const pako = await lib('pako');
  try { return pako.inflateRaw(u); } catch (e) { return pako.inflate(u); }
}
async function lerFigma(html) {
  const a = html.indexOf('(figma)'), b = html.indexOf('(/figma)'); if (a < 0 || b < 0) return null;
  const buf = b64bytes(html.slice(a + 7, b));
  const pre = String.fromCharCode(...buf.slice(0, 8)); if (pre !== 'fig-kiwi') throw new Error('formato do Figma desconhecido (' + pre + ')');
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength); let o = 12; const partes = [];
  while (o + 4 <= buf.length) { const n = dv.getUint32(o, true); o += 4; partes.push(buf.slice(o, o + n)); o += n; }
  const kiwi = await lib('kiwi');
  const esquema = kiwi.compileSchema(kiwi.decodeBinarySchema(await descompactar(partes[0])));
  return esquema.decodeMessage(await descompactar(partes[1]));
}
const chave = g => g ? g.sessionID + ':' + g.localID : '';
const rgba = (c, op = 1) => c ? `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${+((c.a ?? 1) * op).toFixed(3)})` : 'transparent';
const px = v => `${Math.round(v * 100) / 100}px`;
const PESO = [['thin', 100], ['hairline', 100], ['extralight', 200], ['ultralight', 200], ['light', 300], ['regular', 400], ['book', 400], ['medium', 500], ['semibold', 600], ['demibold', 600], ['extrabold', 800], ['ultrabold', 800], ['bold', 700], ['black', 900], ['heavy', 900]];
const pesoDe = estilo => { const s = String(estilo || '').toLowerCase().replace(/[\s-]/g, ''); for (const [n, w] of PESO) if (s.includes(n)) return w; return 400; };
function inv(m) { const d = m.m00 * m.m11 - m.m01 * m.m10 || 1; return { a: m.m11 / d, b: -m.m01 / d, c: -m.m10 / d, d: m.m00 / d, e: (m.m01 * m.m12 - m.m11 * m.m02) / d, f: (m.m10 * m.m02 - m.m00 * m.m12) / d }; }
function gradiente(p, w, h) {
  const stops = (p.stops || []).map(s => `${rgba(s.color, p.opacity ?? 1)} ${Math.round(s.position * 1000) / 10}%`).join(',');
  const m = p.transform ? inv(p.transform) : { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  const pt = (x, y) => [(m.a * x + m.b * y + m.e) * w, (m.c * x + m.d * y + m.f) * h];
  if (p.type === 'GRADIENT_LINEAR') { const [x1, y1] = pt(0, .5), [x2, y2] = pt(1, .5); const ang = Math.atan2(x2 - x1, -(y2 - y1)) * 180 / Math.PI; return `linear-gradient(${Math.round(ang)}deg,${stops})`; }
  const [cx, cy] = pt(.5, .5);
  if (p.type === 'GRADIENT_ANGULAR') return `conic-gradient(from 90deg at ${Math.round(cx / w * 100)}% ${Math.round(cy / h * 100)}%,${stops})`;
  const [rx, ry] = pt(1, .5), [qx, qy] = pt(.5, 1);
  return `radial-gradient(${Math.round(Math.hypot(rx - cx, ry - cy))}px ${Math.round(Math.hypot(qx - cx, qy - cy))}px at ${Math.round(cx)}px ${Math.round(cy)}px,${stops})`;
}
const FOTO_VAZIA = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#E9E2D8"/><path d="M150 190l40-50 30 35 20-22 40 47z" fill="#C9BBA8"/><circle cx="250" cy="115" r="16" fill="#C9BBA8"/><text x="200" y="250" font-family="sans-serif" font-size="18" fill="#9A8B78" text-anchor="middle">imagem do Figma: troque aqui</text></svg>');
function imagemDoPaint(p, blobs) {
  for (const im of [p.image, p.imageThumbnail]) if (im && im.dataBlob != null && blobs[im.dataBlob]) {
    const b = blobs[im.dataBlob].bytes, tipo = b[0] === 0x89 ? 'image/png' : b[0] === 0xFF ? 'image/jpeg' : 'image/webp';
    let s = ''; for (let k = 0; k < b.length; k += 0x8000) s += String.fromCharCode(...b.subarray(k, k + 0x8000)); return `data:${tipo};base64,${btoa(s)}`;
  }
  return null;
}
function caminhoDoBlob(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let k = 0, d = '';
  const f = () => { const v = dv.getFloat32(k, true); k += 4; return Math.round(v * 100) / 100; };
  while (k < bytes.length) {
    const c = bytes[k++];
    if (c === 0) d += 'Z'; else if (c === 1) d += `M${f()} ${f()}`; else if (c === 2) d += `L${f()} ${f()}`;
    else if (c === 3) d += `Q${f()} ${f()} ${f()} ${f()}`; else if (c === 4) d += `C${f()} ${f()} ${f()} ${f()} ${f()} ${f()}`; else break;
  }
  return d;
}
const MISTURA = n => n && !['NORMAL', 'PASS_THROUGH'].includes(n) ? n.toLowerCase().replace(/_/g, '-').replace('linear-burn', 'color-burn').replace('linear-dodge', 'color-dodge') : '';
function efeitos(n, ehTexto) {
  const sh = [], fil = []; let back = '';
  for (const e of (n.effects || [])) {
    if (e.visible === false) continue;
    const off = e.offset || { x: 0, y: 0 };
    if (e.type === 'DROP_SHADOW') { if (ehTexto) fil.push(`drop-shadow(${px(off.x)} ${px(off.y)} ${px((e.radius || 0) / 2)} ${rgba(e.color)})`); else sh.push(`${px(off.x)} ${px(off.y)} ${px(e.radius || 0)} ${px(e.spread || 0)} ${rgba(e.color)}`); }
    else if (e.type === 'INNER_SHADOW') sh.push(`inset ${px(off.x)} ${px(off.y)} ${px(e.radius || 0)} ${px(e.spread || 0)} ${rgba(e.color)}`);
    else if (e.type === 'FOREGROUND_BLUR' || e.type === 'LAYER_BLUR') fil.push(`blur(${px((e.radius || 0) / 2)})`);
    else if (e.type === 'BACKGROUND_BLUR') back = `blur(${px((e.radius || 0) / 2)})`;
  }
  return [sh.length ? `box-shadow:${sh.join(',')}` : '', fil.length ? `filter:${fil.join(' ')}` : '', back ? `backdrop-filter:${back};-webkit-backdrop-filter:${back}` : ''].filter(Boolean);
}
function estiloTexto(n) {
  const s = [], f = n.fontName || {};
  if (f.family) s.push(`font-family:'${f.family.replace(/['"<>]/g, '')}'`); if (f.style) s.push(`font-weight:${pesoDe(f.style)}`); if (/italic|oblique/i.test(f.style || '')) s.push('font-style:italic');
  if (n.fontSize) s.push(`font-size:${px(n.fontSize)}`);
  const ls = n.letterSpacing; if (ls && ls.value) s.push(`letter-spacing:${ls.units === 'PERCENT' ? (ls.value / 100).toFixed(3) + 'em' : px(ls.value)}`);
  const lh = n.lineHeight; if (lh && lh.value) s.push(`line-height:${lh.units === 'PERCENT' ? Math.round(lh.value) + '%' : lh.units === 'RAW' ? lh.value : px(lh.value)}`);
  const cor = (n.fillPaints || []).find(p => p.visible !== false && p.type === 'SOLID'); if (cor) s.push(`color:${rgba(cor.color, cor.opacity ?? 1)}`);
  const tc = { UPPER: 'uppercase', LOWER: 'lowercase', TITLE: 'capitalize' }[n.textCase]; if (tc) s.push(`text-transform:${tc}`);
  const td = { UNDERLINE: 'underline', STRIKETHROUGH: 'line-through' }[n.textDecoration]; if (td) s.push(`text-decoration:${td}`);
  return s;
}
function htmlTexto(n) {
  const td = n.textData || {}, txt = td.characters || '', ids = td.characterStyleIDs || [], tab = {};
  (td.styleOverrideTable || []).forEach(o => { tab[o.styleID] = o; });
  if (!ids.length || !Object.keys(tab).length) return esc(txt).replace(/\n/g, '<br>');
  let out = '', ini = 0;
  for (let k = 1; k <= txt.length; k++) {
    if (k < txt.length && (ids[k] || 0) === (ids[ini] || 0)) continue;
    const pedaco = esc(txt.slice(ini, k)).replace(/\n/g, '<br>'), o = tab[ids[ini] || 0];
    out += o ? `<span style="${estiloTexto(o).join(';')}">${pedaco}</span>` : pedaco; ini = k;
  }
  return out;
}
function figmaParaHtml(msg) {
  const nos = (msg.nodeChanges || []).filter(n => n.guid), blobs = msg.blobs || [], porK = {}, filhos = {}, fontes = new Set();
  let semImagem = 0;
  nos.forEach(n => { porK[chave(n.guid)] = n; });
  nos.forEach(n => { const p = chave(n.parentIndex && n.parentIndex.guid); (filhos[p] = filhos[p] || []).push(n); });
  Object.values(filhos).forEach(l => l.sort((a, b) => ((a.parentIndex || {}).position || '') < ((b.parentIndex || {}).position || '') ? -1 : 1));
  const PULA = ['DOCUMENT', 'CANVAS'];
  let raizes = nos.filter(n => !PULA.includes(n.type) && (!porK[chave(n.parentIndex && n.parentIndex.guid)] || PULA.includes(porK[chave(n.parentIndex.guid)].type)));
  raizes = raizes.filter(n => n.visible !== false);
  if (!raizes.length) return null;
  const tr = n => n.transform || { m00: 1, m01: 0, m02: 0, m10: 0, m11: 1, m12: 0 };
  const caixa = raizes.reduce((b, n) => { const m = tr(n), w = (n.size || {}).x || 0, h = (n.size || {}).y || 0; return { l: Math.min(b.l, m.m02), t: Math.min(b.t, m.m12), r: Math.max(b.r, m.m02 + w), b: Math.max(b.b, m.m12 + h) }; }, { l: 1e9, t: 1e9, r: -1e9, b: -1e9 });
  const no = (n, dx, dy) => {
    if (n.visible === false) return '';
    const m = tr(n), w = (n.size || {}).x || 0, h = (n.size || {}).y || 0, rot = Math.atan2(m.m10, m.m00) * 180 / Math.PI;
    const s = [`position:absolute`, `left:${px(m.m02 - dx)}`, `top:${px(m.m12 - dy)}`, `width:${px(w)}`, `height:${px(h)}`];
    if (Math.abs(rot) > .01) s.push(`transform:rotate(${Math.round(rot * 100) / 100}deg)`, 'transform-origin:0 0');
    if (n.opacity != null && n.opacity < 1) s.push(`opacity:${+n.opacity.toFixed(3)}`);
    const mb = MISTURA(n.blendMode); if (mb) s.push(`mix-blend-mode:${mb}`);
    const nome = esc(n.name || ''), tipo = n.type, fills = (n.fillPaints || []).filter(p => p.visible !== false);
    if (tipo === 'TEXT') {
      s.push(...estiloTexto(n), 'white-space:pre-wrap', 'margin:0');
      if (n.textAutoResize === 'WIDTH_AND_HEIGHT') { s[3] = 'width:max-content'; }
      s.push(`text-align:${{ CENTER: 'center', RIGHT: 'right', JUSTIFIED: 'justify' }[n.textAlignHorizontal] || 'left'}`);
      if (n.fontName && n.fontName.family) fontes.add(n.fontName.family);
      s.push(...efeitos(n, true));
      const st_ = (n.textData && n.textData.styleOverrideTable) || []; st_.forEach(o => o.fontName && o.fontName.family && fontes.add(o.fontName.family));
      return `<p data-nome="${nome}" style="${s.join(';')}">${htmlTexto(n)}</p>`;
    }
    const geo = (n.fillGeometry || []).concat([]), geoC = n.strokeGeometry || [];
    const ehVetor = ['VECTOR', 'STAR', 'REGULAR_POLYGON', 'LINE', 'BOOLEAN_OPERATION'].includes(tipo) || (tipo === 'ELLIPSE' && n.arcData && (n.arcData.innerRadius || Math.abs((n.arcData.endingAngle || 0) - (n.arcData.startingAngle || 0) - 2 * Math.PI) > .01));
    if (ehVetor && (geo.length || geoC.length)) {
      const cor = fills.find(p => p.type === 'SOLID'), corC = (n.strokePaints || []).find(p => p.visible !== false && p.type === 'SOLID');
      const ps = geo.map(g => blobs[g.commandsBlob] ? `<path fill="${cor ? rgba(cor.color, cor.opacity ?? 1) : fills[0] && fills[0].stops ? rgba(fills[0].stops[0].color) : 'none'}" fill-rule="${g.windingRule === 'ODD' ? 'evenodd' : 'nonzero'}" d="${caminhoDoBlob(blobs[g.commandsBlob].bytes)}"/>` : '').join('')
        + (corC ? geoC.map(g => blobs[g.commandsBlob] ? `<path fill="${rgba(corC.color, corC.opacity ?? 1)}" d="${caminhoDoBlob(blobs[g.commandsBlob].bytes)}"/>` : '').join('') : '');
      s.push('overflow:visible', ...efeitos(n, true));
      return `<svg data-nome="${nome}" viewBox="0 0 ${Math.max(w, .01)} ${Math.max(h, .01)}" preserveAspectRatio="none" style="${s.join(';')}">${ps}</svg>`;
    }
    // caixas: FRAME, RECTANGLE, ELLIPSE, GROUP, INSTANCE, SYMBOL, COMPONENT…
    const camadas = []; let img = null;
    for (const p of fills.slice().reverse()) {
      if (p.type === 'SOLID') camadas.push(`linear-gradient(${rgba(p.color, p.opacity ?? 1)},${rgba(p.color, p.opacity ?? 1)})`);
      else if (/^GRADIENT/.test(p.type)) camadas.push(gradiente(p, w, h));
      else if (p.type === 'IMAGE') { img = imagemDoPaint(p, blobs) || FOTO_VAZIA; if (img === FOTO_VAZIA) semImagem++; }
    }
    if (camadas.length) s.push(`background:${camadas.reverse().join(',')}`);
    if (tipo === 'ELLIPSE') s.push('border-radius:50%');
    else if (n.rectangleCornerRadiiIndependent) s.push(`border-radius:${px(n.rectangleTopLeftCornerRadius || 0)} ${px(n.rectangleTopRightCornerRadius || 0)} ${px(n.rectangleBottomRightCornerRadius || 0)} ${px(n.rectangleBottomLeftCornerRadius || 0)}`);
    else if (n.cornerRadius) s.push(`border-radius:${px(n.cornerRadius)}`);
    const corC = (n.strokePaints || []).find(p => p.visible !== false && p.type === 'SOLID');
    const efs = efeitos(n, false);
    if (corC && n.strokeWeight) {
      const c = rgba(corC.color, corC.opacity ?? 1), sw = n.strokeWeight;
      if (n.strokeAlign === 'OUTSIDE') s.push(`outline:${px(sw)} ${n.dashPattern && n.dashPattern.length ? 'dashed' : 'solid'} ${c}`);
      else if (n.strokeAlign === 'CENTER') s.push(`outline:${px(sw)} ${n.dashPattern && n.dashPattern.length ? 'dashed' : 'solid'} ${c}`, `outline-offset:${px(-sw / 2)}`);
      else { const bs = efs.findIndex(x => x.startsWith('box-shadow:')); const ins = `inset 0 0 0 ${px(sw)} ${c}`; if (bs >= 0) efs[bs] += ',' + ins; else efs.push('box-shadow:' + ins); }
    }
    s.push(...efs);
    if (['FRAME', 'SYMBOL', 'INSTANCE', 'COMPONENT', 'COMPONENT_SET'].includes(tipo) && n.frameMaskDisabled !== true) s.push('overflow:hidden');
    // filhos de grupo usam as coordenadas do pai do grupo; os de frame, as do frame
    const ehGrupoFig = tipo === 'GROUP' || tipo === 'BOOLEAN_OPERATION';
    const kids = (filhos[chave(n.guid)] || []).map(f => ehGrupoFig ? no(f, m.m02, m.m12) : no(f, 0, 0)).join('');
    const imgTag = img ? `<img src="${img}" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:inherit">` : '';
    return `<div data-nome="${nome}" style="${s.join(';')}">${imgTag}${kids}</div>`;
  };
  const W = caixa.r - caixa.l, H = caixa.b - caixa.t;
  const html = raizes.map(n => no(n, caixa.l, caixa.t)).join('');
  return { html, w: W, h: H, fontes: [...fontes], semImagem, n: nos.length };
}
async function colarFigma(html) {
  let msg; try { msg = await lerFigma(html); } catch (e) { toast('Não consegui ler o que veio do Figma: ' + e.message + '. No Figma use botão direito → Copiar como → SVG e cole aqui.'); return true; }
  if (!msg) return false;
  const r = figmaParaHtml(msg); if (!r) { toast('O que veio do Figma está vazio ou oculto.'); return true; }
  const i = slideDoColar(), [SW, SH] = dims(), cheio = r.w >= SW * .9 && r.h >= SH * .9;
  const k = Math.min(1, (SW - (cheio ? 0 : 176)) / r.w, (SH - (cheio ? 0 : 280)) / r.h);
  const div = doc(i).createElement('div'); div.className = 'livre colado figma'; div.dataset.nome = 'Do Figma';
  div.style.cssText = `left:${cheio ? 0 : 88}px;top:${cheio ? 0 : 140}px;width:${Math.round(r.w)}px;height:${Math.round(r.h)}px${k < 1 ? `;zoom:${k.toFixed(4)}` : ''}`;
  const t = limparExterno(r.html, true); div.append(doc(i).importNode(t.content, true));
  antes('colar-figma' + Math.random()); raiz(i).append(div);
  serializar(i); salvarLogo(); selecionar(i, div);
  await fontesQueFaltam(r.fontes);
  toast(`Colado do Figma ✓ (${r.n} camadas)${k < 1 ? ', reduzido para caber' : ''}${r.semImagem ? `. ${r.semImagem} imagem(ns) do Figma não vêm na cópia: dê duplo clique e troque.` : ''}`);
  return true;
}

/* ================= Snapshot (favorito no navegador) ================= */
const MARCA_SNAP = 'data-studio-snapshot';
async function colarSnapshot(html) {
  const t = limparExterno(html, true), raizSnap = t.content.querySelector(`[${MARCA_SNAP}]`); if (!raizSnap) return false;
  const imgs = [...raizSnap.querySelectorAll('img[src^="data:"]')];
  for (const im of imgs) { try { const b = await (await fetch(im.src)).blob(); const id = await guardarFoto(new File([b], 'snapshot.' + (b.type.split('/')[1] || 'png'), { type: b.type })); if (id) { await garantirMidia('midia:' + id); im.setAttribute('src', st.midia[id]); } } catch (e) {} }
  const i = slideDoColar(), [SW, SH] = dims(), w = parseFloat(raizSnap.getAttribute('data-w')) || 600, h = parseFloat(raizSnap.getAttribute('data-h')) || 400;
  const k = Math.min(1, (SW - 120) / w, (SH - 200) / h);
  const div = doc(i).createElement('div'); div.className = 'livre colado snapshot'; div.dataset.nome = 'Snapshot · ' + (raizSnap.getAttribute('data-origem') || 'site').slice(0, 40);
  div.style.cssText = `left:60px;top:100px;width:${Math.round(w)}px;height:${Math.round(h)}px${k < 1 ? `;zoom:${k.toFixed(4)}` : ''}`;
  raizSnap.removeAttribute(MARCA_SNAP); raizSnap.style.position = 'relative'; raizSnap.style.margin = '0';
  div.append(doc(i).importNode(raizSnap, true));
  antes('colar-snap' + Math.random()); raiz(i).append(div); serializar(i); salvarLogo(); selecionar(i, div);
  await fontesQueFaltam((raizSnap.getAttribute('data-fontes') || '').split('|').filter(Boolean));
  toast(`Snapshot colado ✓ (${imgs.length} imagem(ns) na biblioteca)${k < 1 ? ', reduzido para caber' : ''}`); return true;
}
function linkFavorito() {
  const src = new URL('snapshot.js', location.href).href;
  return `javascript:(()=>{const s=document.createElement('script');s.src='${src}?'+Date.now();s.onerror=()=>alert('Este site bloqueia o Capturar. Tire um print ou copie o texto.');document.body.appendChild(s)})()`;
}
function abrirSnapshot() {
  abrirModal(`<h2>📸 Capturar de um site (Snapshot)</h2>
    <p class="dica">Copia qualquer pedaço de um site (botão, card, seção, landing inteira) com cores, fontes e imagens, e vira camadas editáveis aqui.</p>
    <ol class="dica" style="line-height:1.7"><li>Arraste este botão para a barra de favoritos do Chrome (uma vez só): <a class="btn mostarda" id="snapFav" href="#" style="display:inline-block;margin:4px 0">📸 Capturar para o Studio</a></li>
    <li>No site que você quer, clique no favorito, passe o mouse e clique no pedaço (Esc cancela; ↑ pega o bloco de fora).</li>
    <li>Volte aqui, clique num slide e aperte <b>Ctrl+V</b>.</li></ol>
    <p class="dica">Alguns sites (com segurança mais rígida) bloqueiam favoritos assim; neles, use um print.</p>`);
  const a = $('#snapFav'); a.setAttribute('href', linkFavorito()); a.onclick = ev => { ev.preventDefault(); toast('Arraste o botão para a barra de favoritos.'); };
}

/* ================= Fontes próprias ================= */
st.fontesArq = st.fontesArq || {};
async function carregarFontesProprias(car = st.car) {
  const ids = (car && car.fontesProprias || []).map(f => f.id).filter(id => !st.fontesArq[id]); if (!ids.length) return;
  const { data } = await sb.from('nc_docs').select('id,data').eq('col', FONTES_COL).in('id', ids);
  (data || []).forEach(r => { st.fontesArq[r.id] = r.data; });
}
function cssFontesProprias(car) {
  return (car && car.fontesProprias || []).map(f => { const a = st.fontesArq[f.id]; return a ? `@font-face{font-family:"${f.nome}";src:url(${a.dataUrl}) format("${a.formato}");font-weight:${a.peso || '100 900'};font-style:${a.estilo || 'normal'};font-display:block}` : ''; }).join('');
}
async function subirFonte() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.ttf,.otf,.woff,.woff2,font/*'; inp.multiple = true;
  inp.onchange = async () => {
    for (const f of inp.files) {
      if (f.size > 4e6) { toast(`${f.name}: grande demais (máximo 4 MB).`); continue; }
      const ext = (f.name.split('.').pop() || '').toLowerCase(), formato = { ttf: 'truetype', otf: 'opentype', woff: 'woff', woff2: 'woff2' }[ext]; if (!formato) { toast(`${f.name}: use .ttf, .otf, .woff ou .woff2`); continue; }
      const base = f.name.replace(/\.[^.]+$/, ''), sugestao = base.replace(/[-_](thin|extralight|light|regular|book|medium|semibold|demibold|bold|extrabold|black|heavy|italic|variable|vf)+$/gi, '').replace(/[-_]+/g, ' ').trim();
      const nome = (prompt(`Nome da fonte para usar no Studio (${f.name}):`, sugestao) || '').trim(); if (!nome) continue;
      const peso = /variable|vf|\[/i.test(base) ? '100 900' : String(pesoDe(base)), estilo = /italic/i.test(base) ? 'italic' : 'normal';
      const dataUrl = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); });
      try { const ff = new FontFace(nome, `url(${dataUrl})`); await ff.load(); } catch (e) { toast(`${f.name}: o navegador não conseguiu abrir essa fonte.`); continue; }
      const id = novoId('f');
      const { error } = await sb.from('nc_docs').upsert({ col: FONTES_COL, id, data: { nome, arquivo: f.name, formato, peso, estilo, dataUrl, criadoEm: new Date().toISOString(), por: st.user.email } });
      if (error) { toast('Não deu para guardar a fonte: ' + error.message); continue; }
      st.fontesArq[id] = { nome, formato, peso, estilo, dataUrl };
      antes('fonte-propria'); (st.car.fontesProprias = st.car.fontesProprias || []).push({ id, nome });
      toast(`Fonte “${esc(nome)}” pronta ✓ (escolha no seletor de fonte)`);
    }
    await aplicarCarrossel(true); salvarLogo();
  };
  inp.click();
}
async function biblioFontes() {
  const { data } = await sb.from('nc_docs').select('id,nome:data->>nome,arquivo:data->>arquivo').eq('col', FONTES_COL);
  const usadas = new Set((st.car.fontesProprias || []).map(f => f.id));
  abrirModal(`<h2>Fontes próprias</h2><p class="dica">Fontes que já subiram no Studio. Marque para usar neste carrossel.</p>
    <div id="bfLista">${(data || []).map(r => `<label class="linha" style="justify-content:flex-start;gap:8px;margin:6px 0"><input type="checkbox" data-id="${esc(r.id)}" data-nome="${esc(r.nome)}" ${usadas.has(r.id) ? 'checked' : ''}> <b>${esc(r.nome)}</b> <span class="dica">${esc(r.arquivo || '')}</span></label>`).join('') || '<p class="dica">Nenhuma ainda.</p>'}</div>
    <div class="grupo-btn" style="margin-top:12px"><button class="btn mostarda" id="bfSubir">⬆ Subir fonte (.ttf .otf .woff .woff2)</button><button class="btn terracota" id="bfOk">Pronto</button></div>`);
  $('#bfSubir').onclick = () => { fecharModal(); subirFonte(); };
  $('#bfOk').onclick = async () => {
    const marcadas = [...document.querySelectorAll('#bfLista input:checked')].map(x => ({ id: x.dataset.id, nome: x.dataset.nome }));
    antes('fontes-proprias'); st.car.fontesProprias = marcadas; fecharModal(); await carregarFontesProprias(); await aplicarCarrossel(true); salvarLogo();
  };
}

/* ================= Ganchos ================= */
const _docSlideI = docSlide;
docSlide = function (html, car = st.car, comEditor = true) {
  const d = _docSlideI(html, car, comEditor), css = cssFontesProprias(car);
  return css ? d.replace('</head>', `<style id="__fontesProprias">${css}</style></head>`) : d;
};
const _aplicarCarrosselI = aplicarCarrossel;
aplicarCarrossel = async function (manter) { if (st.car) await carregarFontesProprias(st.car); return _aplicarCarrosselI(manter); };
const _aoColarI = aoColar;
aoColar = function (e) {
  if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName) || st.editando || !st.car || !e.clipboardData) return _aoColarI(e);
  const html = e.clipboardData.getData('text/html') || '';
  if (html.includes('(figma)') && html.includes('(/figma)')) { e.preventDefault(); clearTimeout(st.colarPend); toast('Lendo o que veio do Figma…'); colarFigma(html).catch(x => toast('Figma: ' + x.message)); return; }
  if (html.includes(MARCA_SNAP)) { e.preventDefault(); clearTimeout(st.colarPend); toast('Trazendo o snapshot…'); colarSnapshot(html).catch(x => toast('Snapshot: ' + x.message)); return; }
  return _aoColarI(e);
};
const _painelCarrosselI = painelCarrossel;
painelCarrossel = function () {
  _painelCarrosselI(); if (!st.car) return;
  const p = $('#abaCarrossel'), d = document.createElement('div'); d.className = 'sec';
  const lista = (st.car.fontesProprias || []).map(f => `<span class="chip">${esc(f.nome)}</span>`).join(' ');
  d.innerHTML = `<span class="sec-t salvia">Fontes próprias e importar</span>${lista ? `<p class="dica">${lista}</p>` : '<p class="dica">Suba a fonte da marca (.ttf, .otf, .woff2) e ela aparece no seletor.</p>'}
    <div class="grupo-btn"><button class="btn claro" id="bFonteP">🔤 Fontes próprias</button><button class="btn claro" id="bSnap">📸 Capturar de um site</button></div>
    <p class="dica" style="margin-top:6px">Do Figma: selecione as camadas lá, Ctrl+C, clique num slide aqui e Ctrl+V.</p>`;
  p.insertBefore(d, p.children[4] || null);
  $('#bFonteP').onclick = biblioFontes; $('#bSnap').onclick = abrirSnapshot;
};
/* As fontes próprias entram no seletor de fonte do painel Editar. */
const _fontesDispI = fontesDisponiveis;
fontesDisponiveis = function () { return [...new Set([..._fontesDispI(), ...((st.car && st.car.fontesProprias) || []).map(f => f.nome)])]; };
async function fontesQueFaltam(lista) {
  for (const f of lista) {
    const tem = (tema().fontes || []).some(x => x.toLowerCase() === f.toLowerCase()) || (st.car.fontes || []).some(x => x.nome.toLowerCase() === f.toLowerCase()) || (st.car.fontesProprias || []).some(x => x.nome.toLowerCase() === f.toLowerCase());
    if (!tem) { try { await adicionarFonte(f); } catch (e) {} }
  }
}
Object.assign(window, { colarFigma, figmaParaHtml, lerFigma, colarSnapshot, subirFonte, biblioFontes, abrirSnapshot });
