/* Studio Criativos · bloco B (v3): shaders (WebGL), caneta de vetor com edição de pontos, colar SVG/HTML/texto,
   vetorizar imagem, ferramenta mão + Espaço, zoom com Ctrl+roda, pastas e abas de carrosséis. */
'use strict';
window.DICA_FERR = {
  caneta: 'clique para pôr pontos, arraste para curvar, clique no 1º ponto para fechar, Enter termina.',
  lapis: 'clique e arraste para desenhar à mão.', mao: 'arraste para mover a tela.', comentario: 'clique no slide onde quer comentar.',
  texto: 'clique no slide onde quer o texto.',
};
window.ferramentasExtras = window.ferramentasExtras || {};
const ganchosFrame = window.ganchosFrame = window.ganchosFrame || [];
const Z = () => st.zoom;
function corDesenho(i) {
  const fundo = hexDe(win(i).getComputedStyle(raiz(i)).backgroundColor), T = tema();
  const nomes = [T.desenho, ...Object.values(T.combos).map(c => c.dest), ...paleta().map(p => p[0])].filter(n => hexNome(n));
  return `var(--${nomes.find(n => hexNome(n).toUpperCase() !== fundo && n !== 'branco') || nomes[0]})`;
}

/* ================= Shaders (WebGL) ================= */
const SHADERS = {
  mesh: { nome: 'Mesh gradient', p: [['Distorção', .6, 0, 1.5], ['Redemoinho', .3, 0, 2], ['Nitidez', .4, 0, 1]] },
  grao: { nome: 'Degradê granulado', p: [['Ângulo', 135, 0, 360], ['Granulado', .35, 0, 1], ['Suavidade', .5, 0, 1]] },
  halftone: { nome: 'Halftone (pontos)', p: [['Tamanho do ponto', 26, 6, 80], ['Ângulo', 45, 0, 90], ['Contraste', .6, 0, 1]] },
  dither: { nome: 'Dithering', p: [['Pixel', 6, 2, 24], ['Ângulo', 90, 0, 360], ['Ruído', .4, 0, 1]] },
  ondas: { nome: 'Ondas líquidas', p: [['Frequência', 4, 1, 14], ['Distorção', .7, 0, 2], ['Contraste', .5, 0, 1]] },
  canelado: { nome: 'Vidro canelado', p: [['Caneluras', 14, 3, 60], ['Distorção', .5, 0, 1.5], ['Ângulo', 90, 0, 360]] },
  papel: { nome: 'Textura de papel', p: [['Fibras', .5, 0, 1], ['Manchas', .3, 0, 1], ['Granulado', .3, 0, 1]] },
  metal: { nome: 'Metal líquido', p: [['Faixas', 4, 1, 12], ['Distorção', .8, 0, 2], ['Brilho', .6, 0, 1]] },
  fumaca: { nome: 'Fumaça', p: [['Escala', 2.5, .5, 8], ['Detalhe', .6, 0, 1], ['Contraste', .5, 0, 1]] },
  aurora: { nome: 'Aurora', p: [['Cortinas', 3, 1, 8], ['Ondulação', .6, 0, 2], ['Brilho', .6, 0, 1]] },
  listras: { nome: 'Listras onduladas', p: [['Listras', 10, 2, 40], ['Ondulação', .4, 0, 2], ['Ângulo', 30, 0, 180]] },
  celulas: { nome: 'Células (voronoi)', p: [['Tamanho', 6, 2, 24], ['Borda', .3, 0, 1], ['Variação', .7, 0, 1]] },
  raios: { nome: 'Raios de sol', p: [['Raios', 16, 4, 48], ['Centro X', .5, 0, 1], ['Suavidade', .4, 0, 1]] },
  agua: { nome: 'Cáusticas (água)', p: [['Escala', 4, 1, 12], ['Intensidade', .7, 0, 1.5], ['Distorção', .5, 0, 1.5]] },
  mosaico: { nome: 'Mosaico pixel', p: [['Pixel', 40, 8, 160], ['Variação', .5, 0, 1], ['Rejunte', .1, 0, .4]] },
  espiral: { nome: 'Espiral', p: [['Voltas', 5, 1, 20], ['Braços', 3, 1, 8], ['Torção', .5, 0, 2]] },
  marmore: { nome: 'Mármore / tie-dye', p: [['Escala', 3, .5, 10], ['Turbulência', 1, 0, 3], ['Veios', .5, 0, 1]] },
  radial: { nome: 'Degradê radial granulado', p: [['Centro X', .3, 0, 1], ['Centro Y', .3, 0, 1], ['Granulado', .3, 0, 1]] },
};
const TIPOS_SH = Object.keys(SHADERS);
const FRAG = `precision highp float;
uniform vec2 R; uniform vec3 C0; uniform vec3 C1; uniform vec3 C2; uniform vec3 C3; uniform float P0; uniform float P1; uniform float P2; uniform float S; uniform int T;
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)))+S)*43758.5453);}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+S*13.7)*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int k=0;k<6;k++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 g4(float t){t=clamp(t,0.,1.)*3.;if(t<1.)return mix(C0,C1,t);if(t<2.)return mix(C1,C2,t-1.);return mix(C2,C3,t-2.);}
float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float bayer(vec2 a){return b2(.25*a)*.0625+b2(.5*a)*.25+b2(a);}
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
void main(){
 vec2 px=gl_FragCoord.xy; vec2 uv=px/R; uv.y=1.-uv.y; float asp=R.x/R.y; vec2 p=vec2(uv.x*asp,uv.y);
 vec3 c=C0;
 if(T==0){
  vec2 w=uv+P0*.35*(vec2(fbm(uv*2.+S),fbm(uv*2.+S+4.1))-.5);
  vec2 d=w-.5; float r=length(d); w=.5+rot(d,P1*(1.-r)*2.);
  vec2 q0=vec2(.18+.1*sin(S),.2),q1=vec2(.85,.22+.1*cos(S)),q2=vec2(.2,.82),q3=vec2(.8+.08*sin(S*2.),.85);
  float e=2.+P2*4.; float w0=1./pow(distance(w,q0)+.02,e),w1=1./pow(distance(w,q1)+.02,e),w2=1./pow(distance(w,q2)+.02,e),w3=1./pow(distance(w,q3)+.02,e);
  c=(C0*w0+C1*w1+C2*w2+C3*w3)/(w0+w1+w2+w3);
 } else if(T==1){
  float a=radians(P0); float t=dot(uv-.5,vec2(cos(a),sin(a)))*1.2+.5; t=mix(t,smoothstep(0.,1.,t),P2);
  t+=(h(px)-.5)*P1*.6; c=g4(t*.999);
 } else if(T==2){
  float a=radians(P1); vec2 q=rot(px,a); vec2 cell=floor(q/P0); vec2 f=fract(q/P0)-.5;
  vec2 cc=rot((cell+.5)*P0,-a)/R; float t=fbm(cc*2.5+S)*1.2; t=mix(.5,t,.5+P2);
  float rr=sqrt(clamp(t,0.,1.))*.62; float dot1=1.-smoothstep(rr-.04,rr+.04,length(f));
  c=mix(C0,C1,dot1);
 } else if(T==3){
  vec2 q=floor(px/P0); float a=radians(P1); float t=dot((q*P0/R)-.5,vec2(cos(a),sin(a)))+.5; t+=(fbm(q*P0/R*3.+S)-.5)*P2;
  c=t>bayer(q)?C1:C0;
 } else if(T==4){
  float t=.5+.5*sin(p.y*P0*3.14+fbm(p*2.5+S)*P1*6.+p.x*1.5); t=mix(.5,t,.4+P2*.6); c=g4(t);
 } else if(T==5){
  float a=radians(P2); vec2 q=rot(uv-.5,a)+.5; float k=fract(q.x*P0); float off=(k-.5)*P1*.35/P0*6.;
  float t=fbm(vec2((q.x+off)*2.,q.y*1.5)+S)*1.4-.15; t+= (q.y-.5)*.6; c=g4(t); c+=pow(1.-abs(k-.5)*2.,8.)*.12;
 } else if(T==6){
  float fib=fbm(vec2(p.x*60.,p.y*8.)+S)*.5+fbm(vec2(p.x*9.,p.y*70.)+S)*.5; float man=fbm(p*4.+S);
  c=C0*(1.-P0*.18*(fib-.5)*2.)-vec3(P1*.18*smoothstep(.55,.8,man)); c=mix(c,C1,P1*.25*smoothstep(.6,.9,man)); c+= (h(px)-.5)*P2*.12;
 } else if(T==7){
  float t=fbm(p*1.5+S+fbm(p*2.+S)*P1); float b=abs(sin(t*P0*3.14)); b=pow(b,1.5); c=mix(C0,C1,b); c=mix(c,C2,pow(b,12.)*P2); c=mix(c,C3,smoothstep(.7,1.,1.-b)*.5);
 } else if(T==8){
  vec2 q=p*P0; float t=fbm(q+fbm(q+S)*1.5+S); t=mix(.5,t,1.+P2); t=pow(clamp(t,0.,1.),1.+P1); c=g4(t);
 } else if(T==9){
  c=mix(C0,C0*.6,uv.y); for(int k=0;k<3;k++){float fk=float(k); float x=p.x*P0*.6+fk*1.7+S; float y=.25+.18*fk+P1*.12*sin(x*2.+fbm(vec2(x,fk)+S)*4.);
   float band=exp(-pow((uv.y-y)*7.,2.))*(.5+.5*fbm(vec2(p.x*P0*3.,fk)+S)); vec3 col=k==0?C1:(k==1?C2:C3); c+=col*band*(.5+P2);}
 } else if(T==10){
  float a=radians(P2); vec2 q=rot(uv-.5,a); float t=q.y*P0+sin(q.x*6.28*1.5+S)*P1+fbm(q*3.+S)*P1*.6; float k=fract(t); float idx=mod(floor(t),4.);
  c=idx<1.?C0:(idx<2.?C1:(idx<3.?C2:C3)); c*=1.-.08*smoothstep(.88,1.,k);
 } else if(T==11){
  vec2 q=p*P0; vec2 i0=floor(q),f0=fract(q); float md=8.,md2=8.; vec2 best=vec2(0.);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)); vec2 o=h2(i0+g); vec2 r=g+o-f0; float d=dot(r,r); if(d<md){md2=md;md=d;best=i0+g;}else if(d<md2)md2=d;}
  float e=sqrt(md2)-sqrt(md); float t=h(best)*P2+(1.-P2)*.5; float borda=smoothstep(0.,.02+P1*.12,e); c=mix(g4(t)*.35,g4(t),P1<.01?1.:borda);
 } else if(T==12){
  vec2 d=uv-vec2(P1,.5); d.x*=asp; float a=atan(d.y,d.x); float s=.5+.5*cos(a*P0+S); s=smoothstep(.5-P2*.5,.5+P2*.5,s); c=mix(C0,C1,s); c=mix(c,C2,exp(-length(d)*4.)*.7);
 } else if(T==13){
  vec2 q=p*P0; float t=0.; vec2 w=q+P2*vec2(fbm(q+S),fbm(q+S+3.)); for(int k=0;k<3;k++){float fk=float(k); vec2 g=w*(1.+fk*.5)+S*fk; t+=pow(abs(sin(g.x+sin(g.y*1.3))*sin(g.y+sin(g.x*1.1))),3.)*.6;}
  c=mix(C0,C1,uv.y*.6+.2); c=mix(c,C2,clamp(t*P1,0.,1.)); c+=C3*pow(clamp(t*P1,0.,1.),4.)*.5;
 } else if(T==14){
  vec2 cell=floor(px/P0); vec2 f=fract(px/P0); float t=fbm(cell*P0/R*2.5+S)*.8+h(cell)*P1*.5; c=g4(clamp(t,0.,1.)); float rj=step(f.x,P2)+step(f.y,P2); c=mix(c,C3*.3+C0*.2,clamp(rj,0.,1.)*step(.001,P2));
 } else if(T==15){
  vec2 d=uv-.5; d.x*=asp; float r=length(d), a=atan(d.y,d.x); float t=fract((a/6.2832)*P1+log(r+.001)*P0*.3+r*P2*3.+S*.1); c=g4(t);
 } else if(T==16){
  vec2 q=p*P0; float t=fbm(q+fbm(q*1.7+S)*P1*2.); float v=abs(sin((q.x+q.y)*2.+t*8.*P1)); v=pow(v,mix(1.,.15,P2)); c=g4(t*1.1); c=mix(c,C3,(1.-v)*P2*.8);
 } else {
  vec2 d=uv-vec2(P0,P1); d.x*=asp; float t=clamp(length(d)*1.1,0.,1.); t+=(h(px)-.5)*P2*.5; c=g4(clamp(t,0.,.999));
 }
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`;
let _gl;
function renderShader(cfg, w, h) {
  if (!_gl) {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { preserveDrawingBuffer: true });
    if (!gl) throw new Error('Sem WebGL neste navegador');
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    _gl = { cv, gl, pr };
  }
  const { cv, gl, pr } = _gl; cv.width = w; cv.height = h; gl.viewport(0, 0, w, h);
  const U = n => gl.getUniformLocation(pr, n), rgb = hx => { const v = parseInt((hx || '#000000').slice(1), 16); return [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]; };
  const cs = cfg.cores.map(c => hexNome((/--([\w-]+)/.exec(c) || [])[1]) || c);
  gl.uniform2f(U('R'), w, h); ['C0', 'C1', 'C2', 'C3'].forEach((k, n) => gl.uniform3fv(U(k), rgb(cs[n] || cs[cs.length - 1])));
  ['P0', 'P1', 'P2'].forEach((k, n) => gl.uniform1f(U(k), +cfg.p[n])); gl.uniform1f(U('S'), cfg.seed || 0); gl.uniform1i(U('T'), TIPOS_SH.indexOf(cfg.tipo));
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return cv;
}
function cfgPadrao(tipo) {
  const pal = paleta().filter(p => p[0] !== 'branco').map(p => `var(--${p[0]})`);
  return { tipo, p: SHADERS[tipo].p.map(x => x[1]), cores: [pal[0], pal[1] || pal[0], pal[2] || pal[0], pal[3] || pal[1] || pal[0]], seed: Math.round(Math.random() * 100) / 10 };
}
window.abrirShader = function (n) {
  const el = st.sel.el, fx = fxDe(el), f = (fx.fills || [])[n] || {};
  let cfg = f.shader ? JSON.parse(JSON.stringify(f.shader)) : cfgPadrao('mesh');
  const W = Math.max(40, el.offsetWidth), H = Math.max(40, el.offsetHeight);
  const pw = 360, ph = Math.round(pw * H / W);
  const desenhar = () => {
    $('#shTipos').innerHTML = TIPOS_SH.map(t => `<button class="btn-seg ${cfg.tipo === t ? 'ativo' : ''}" data-tipo="${t}">${SHADERS[t].nome}</button>`).join('');
    $('#shParams').innerHTML = SHADERS[cfg.tipo].p.map(([nome, , min, max], k) => `<div class="campo"><label>${nome}</label><input type="range" data-p="${k}" min="${min}" max="${max}" step="${(max - min) / 100}" value="${cfg.p[k]}"><span>${(+cfg.p[k]).toFixed(1)}</span></div>`).join('')
      + cfg.cores.map((c, k) => `<p class="dica">Cor ${k + 1}</p><div class="cor-mini" data-c="${k}">${paleta().map(([nm, hx]) => `<button class="amostra p ${c === `var(--${nm})` ? 'ativa' : ''}" data-v="var(--${nm})" style="background:${hx}"></button>`).join('')}<input type="color" value="${/^#/.test(c) ? c : '#C8603A'}"></div>`).join('');
    prev();
  };
  const prev = () => { try { const cv = renderShader(cfg, pw * 2, ph * 2); const o = $('#shPrev'); o.width = pw * 2; o.height = ph * 2; o.getContext('2d').drawImage(cv, 0, 0); } catch (e) { toast('Shader: ' + e.message); } };
  abrirModal(`<h2>Shader</h2><div class="shader-box"><div><canvas id="shPrev" style="width:${pw}px;height:${ph}px;border-radius:14px;box-shadow:0 6px 20px rgba(0,0,0,.15)"></canvas>
    <div class="grupo-btn" style="margin-top:8px"><button class="btn-seg" id="shSeed">🎲 Variar</button></div></div>
    <div class="shader-ctrl"><div class="grupo-btn" id="shTipos"></div><div id="shParams" style="margin-top:12px"></div></div></div>
    <button class="btn terracota" id="shOk" style="margin-top:14px">Aplicar shader</button>`, true);
  desenhar();
  $('#shTipos').onclick = ev => { const b = ev.target.closest('[data-tipo]'); if (!b) return; const cores = cfg.cores; cfg = cfgPadrao(b.dataset.tipo); cfg.cores = cores; desenhar(); };
  $('#shParams').oninput = ev => { const t = ev.target; if (t.dataset.p != null) { cfg.p[+t.dataset.p] = +t.value; t.nextElementSibling.textContent = (+t.value).toFixed(1); prev(); } else if (t.type === 'color') { cfg.cores[+t.closest('[data-c]').dataset.c] = t.value.toUpperCase(); prev(); } };
  $('#shParams').onclick = ev => { const b = ev.target.closest('[data-v]'); if (!b) return; cfg.cores[+b.closest('[data-c]').dataset.c] = b.dataset.v; desenhar(); };
  $('#shSeed').onclick = () => { cfg.seed = Math.round(Math.random() * 1000) / 10; prev(); };
  $('#shOk').onclick = async () => {
    const k = Math.min(2, 2000 / Math.max(W, H)), cv = renderShader(cfg, Math.round(W * k), Math.round(H * k));
    const dataUrl = cv.toDataURL('image/jpeg', .92), t = document.createElement('canvas'); t.width = 320; t.height = Math.round(320 * H / W); t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height);
    const id = novoId('m'); toast('Guardando o shader…');
    const { error } = await sb.from('nc_docs').upsert({ col: MID, id, data: { nome: 'shader-' + cfg.tipo, dataUrl, thumb: t.toDataURL('image/jpeg', .7), w: cv.width, h: cv.height, shader: cfg, criadoEm: new Date().toISOString() } });
    if (error) return toast('Não deu: ' + error.message);
    st.midia[id] = dataUrl; fecharModal();
    const fx2 = fxDe(el), fs = fx2.fills || []; fs[n] = { ...(fs[n] || {}), t: 'shader', img: id, shader: cfg, ajuste: 'cover' };
    mudarFx('fills', fs, 'shader' + Math.random()); painelEditar(); toast('Shader aplicado ✓');
  };
};

/* ================= Caneta de vetor (Bézier) e edição de pontos ================= */
let pen = null; // { i, el, pts:[{x,y,ix,iy,ox,oy}], fechado, sel, modo:'novo'|'editar' }
function dDe(pts, fechado) {
  if (!pts.length) return '';
  const f = v => (+v).toFixed(1); let d = `M${f(pts[0].x)},${f(pts[0].y)}`;
  for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k]; d += ` C${f(a.ox)},${f(a.oy)} ${f(b.ix)},${f(b.iy)} ${f(b.x)},${f(b.y)}`; }
  if (fechado && pts.length > 2) { const a = pts[pts.length - 1], b = pts[0]; d += ` C${f(a.ox)},${f(a.oy)} ${f(b.ix)},${f(b.iy)} ${f(b.x)},${f(b.y)} Z`; }
  return d;
}
function ptsParaSlide(el) {
  const vb = el.viewBox.baseVal, R = el.getBoundingClientRect(), sx = R.width / (vb.width || 1), sy = R.height / (vb.height || 1);
  const m = (x, y) => [R.left + (x - vb.x) * sx, R.top + (y - vb.y) * sy];
  return JSON.parse(el.dataset.pts || '[]').map(p => { const [x, y] = m(p.x, p.y), [ix, iy] = m(p.ix, p.iy), [ox, oy] = m(p.ox, p.oy); return { x, y, ix, iy, ox, oy }; });
}
function encaixarCaminho(el, pts, fechado) {
  // caixa do caminho = pontos + alças; viewBox em coordenadas do slide
  const xs = pts.flatMap(p => [p.x, p.ix, p.ox]), ys = pts.flatMap(p => [p.y, p.iy, p.oy]), pad = 4;
  const l = Math.min(...xs) - pad, t = Math.min(...ys) - pad, w = Math.max(...xs) - l + pad, h = Math.max(...ys) - t + pad;
  const P = el.offsetParent ? el.offsetParent.getBoundingClientRect() : { left: 0, top: 0 };
  Object.assign(el.style, { left: Math.round(l - P.left) + 'px', top: Math.round(t - P.top) + 'px', width: Math.round(w) + 'px', height: Math.round(h) + 'px', translate: '' });
  el.setAttribute('viewBox', `${l.toFixed(1)} ${t.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
  el.dataset.pts = JSON.stringify(pts.map(p => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, +(+v).toFixed(1)]))));
  el.dataset.fechado = fechado ? '1' : ''; if (!fechado) delete el.dataset.fechado;
  el.querySelector('path').setAttribute('d', dDe(pts, fechado));
}
function desenharPen(mouse) {
  if (!pen) return; const d = doc(pen.i); if (!d) return;
  let o = d.getElementById('__pen'); if (!o) { o = d.createElementNS('http://www.w3.org/2000/svg', 'svg'); o.id = '__pen'; o.setAttribute('style', 'position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;z-index:2147483646;pointer-events:none'); d.body.append(o); }
  const z = Z(), r = 7 / z, lw = 1.5 / z, f = v => (+v).toFixed(1);
  let s = `<path d="${dDe(pen.pts, pen.fechado)}" fill="none" stroke="#C99A2E" stroke-width="${lw}"/>`;
  if (mouse && pen.modo === 'novo' && pen.pts.length) { const a = pen.pts[pen.pts.length - 1]; s += `<path d="M${f(a.x)},${f(a.y)} C${f(a.ox)},${f(a.oy)} ${f(mouse[0])},${f(mouse[1])} ${f(mouse[0])},${f(mouse[1])}" fill="none" stroke="#C99A2E" stroke-dasharray="${4 / z}" stroke-width="${lw}"/>`; }
  pen.pts.forEach((p, k) => {
    const ativo = pen.sel === k || pen.modo === 'novo';
    if (ativo && (p.ix !== p.x || p.iy !== p.y)) s += `<line x1="${f(p.x)}" y1="${f(p.y)}" x2="${f(p.ix)}" y2="${f(p.iy)}" stroke="#7F9A6B" stroke-width="${lw}"/><circle data-h="i" data-k="${k}" cx="${f(p.ix)}" cy="${f(p.iy)}" r="${r * .8}" fill="#9CAF88" style="pointer-events:all;cursor:move"/>`;
    if (ativo && (p.ox !== p.x || p.oy !== p.y)) s += `<line x1="${f(p.x)}" y1="${f(p.y)}" x2="${f(p.ox)}" y2="${f(p.oy)}" stroke="#7F9A6B" stroke-width="${lw}"/><circle data-h="o" data-k="${k}" cx="${f(p.ox)}" cy="${f(p.oy)}" r="${r * .8}" fill="#9CAF88" style="pointer-events:all;cursor:move"/>`;
    s += `<rect data-h="p" data-k="${k}" x="${f(p.x - r)}" y="${f(p.y - r)}" width="${f(r * 2)}" height="${f(r * 2)}" rx="${f(r * .3)}" fill="${pen.sel === k ? '#C99A2E' : '#fff'}" stroke="#C99A2E" stroke-width="${lw * 1.4}" style="pointer-events:all;cursor:move"/>`;
  });
  o.innerHTML = s;
}
function fimPen(cancelar) {
  if (!pen) return; const { i, el, fechado, modo } = pen; const d = doc(i);
  const pts = pen.pts.filter((p, k, a) => !k || Math.hypot(p.x - a[k - 1].x, p.y - a[k - 1].y) > 2);
  d?.getElementById('__pen')?.remove(); pen = null;
  if (modo === 'novo' && (pts.length < 2 || cancelar)) { el.remove(); serializar(i); if (st.ferramenta !== 'sel') ferramenta('sel'); return; }
  encaixarCaminho(el, pts, fechado); serializar(i); salvarLogo();
  if (st.ferramenta !== 'sel') ferramenta('sel');
  selecionar(i, el);
}
function editarNos(i, el) {
  if (pen) fimPen(); antes('nos' + Math.random());
  pen = { i, el, pts: ptsParaSlide(el), fechado: !!el.dataset.fechado, sel: null, modo: 'editar' };
  selecionar(i, el); desenharAlcas(); doc(i).getElementById('__ov').innerHTML = '';
  el.style.translate = ''; encaixarCaminho(el, pen.pts, pen.fechado); desenharPen();
  toast('Editando pontos: arraste pontos e alças · Alt solta a alça · duplo clique no ponto = curva/canto · clique na linha adiciona · Delete apaga · Enter/Esc termina');
}
function pontoMaisPerto(pts, x, y) { let melhor = -1, dm = 1e9; pts.forEach((p, k) => { const dd = Math.hypot(p.x - x, p.y - y); if (dd < dm) { dm = dd; melhor = k; } }); return [melhor, dm]; }
function aoApertarPen(ev, i) {
  // devolve true se a caneta tratou o clique
  if (!pen || pen.i !== i) return false;
  const d = doc(i), x = ev.clientX, y = ev.clientY, alvo = ev.target, r = 10 / Z();
  ev.preventDefault(); ev.stopPropagation();
  const h = alvo.dataset && alvo.dataset.h, k = alvo.dataset ? +alvo.dataset.k : -1;
  if (pen.modo === 'novo' && h === 'p' && k === 0 && pen.pts.length > 2) { pen.fechado = true; fimPen(); return true; }
  if (pen.modo === 'editar' && !h) {
    if (alvo.closest && alvo.closest('svg') === pen.el) { // clique na linha: novo ponto no segmento mais próximo
      let melhor = 0, dm = 1e9; for (let s = 0; s < pen.pts.length - (pen.fechado ? 0 : 1); s++) { const a = pen.pts[s], b = pen.pts[(s + 1) % pen.pts.length]; const dd = Math.hypot((a.x + b.x) / 2 - x, (a.y + b.y) / 2 - y); if (dd < dm) { dm = dd; melhor = s; } }
      pen.pts.splice(melhor + 1, 0, { x, y, ix: x, iy: y, ox: x, oy: y }); pen.sel = melhor + 1; desenharPen(); encaixarCaminho(pen.el, pen.pts, pen.fechado); serializar(i); return true;
    }
    fimPen(); return false;
  }
  let alvoPt;
  if (pen.modo === 'novo' && !h) { alvoPt = { x, y, ix: x, iy: y, ox: x, oy: y }; pen.pts.push(alvoPt); pen.sel = pen.pts.length - 1; }
  else if (h) pen.sel = k;
  const p = pen.pts[pen.sel], x0 = x, y0 = y, orig = { ...p };
  const mover = e => {
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (alvoPt) { p.ox = p.x + dx; p.oy = p.y + dy; p.ix = p.x - dx; p.iy = p.y - dy; }
    else if (h === 'p') { p.x = orig.x + dx; p.y = orig.y + dy; p.ix = orig.ix + dx; p.iy = orig.iy + dy; p.ox = orig.ox + dx; p.oy = orig.oy + dy; }
    else if (h === 'i' || h === 'o') {
      const [a, b] = h === 'i' ? ['i', 'o'] : ['o', 'i']; p[a + 'x'] = orig[a + 'x'] + dx; p[a + 'y'] = orig[a + 'y'] + dy;
      if (!e.altKey) { const L = Math.hypot(orig[b + 'x'] - p.x, orig[b + 'y'] - p.y) || Math.hypot(p[a + 'x'] - p.x, p[a + 'y'] - p.y); const ang = Math.atan2(p[a + 'y'] - p.y, p[a + 'x'] - p.x) + Math.PI; p[b + 'x'] = p.x + Math.cos(ang) * L; p[b + 'y'] = p.y + Math.sin(ang) * L; }
    }
    pen.el.querySelector('path').setAttribute('d', dDe(pen.pts, pen.fechado)); desenharPen();
  };
  const soltar = () => { d.removeEventListener('pointermove', mover); d.removeEventListener('pointerup', soltar); if (pen && pen.modo === 'editar') { encaixarCaminho(pen.el, pen.pts, pen.fechado); serializar(i); salvarLogo(); desenharPen(); } };
  d.addEventListener('pointermove', mover); d.addEventListener('pointerup', soltar);
  desenharPen(); return true;
}
ferramentasExtras.caneta = (ev, i) => {
  if (pen && pen.i === i && pen.modo === 'novo') return aoApertarPen(ev, i);
  if (pen) fimPen();
  antes('caneta' + Math.random());
  const el = elDe(i, `<svg class="desenho livre caminho" preserveAspectRatio="none" viewBox="0 0 1 1" style="left:0;top:0;width:1px;height:1px;color:${corDesenho(i)};--traco:8px"><path d=""/></svg>`);
  raiz(i).append(el); pen = { i, el, pts: [], fechado: false, sel: null, modo: 'novo' };
  aoApertarPen(ev, i);
};

/* ================= Mão (H / Espaço) e zoom com Ctrl + roda ================= */
function arrastarTela(ev) {
  ev.preventDefault(); const tela = $('#tela'), x0 = ev.screenX, y0 = ev.screenY, sl = tela.scrollLeft, stp = tela.scrollTop, alvo = ev.target.ownerDocument;
  const mover = e => { tela.scrollLeft = sl - (e.screenX - x0); tela.scrollTop = stp - (e.screenY - y0); };
  const soltar = () => { alvo.removeEventListener('pointermove', mover); alvo.removeEventListener('pointerup', soltar); };
  alvo.addEventListener('pointermove', mover); alvo.addEventListener('pointerup', soltar);
}
ferramentasExtras.mao = ev => arrastarTela(ev);
let espacoAntes = null;
function teclaEspaco(ev, desce) {
  if (ev.code !== 'Space' || st.editando || ['INPUT', 'TEXTAREA', 'SELECT'].includes(ev.target?.tagName) || !$('#modal').hidden) return;
  ev.preventDefault();
  if (desce && espacoAntes == null && !ev.repeat) { espacoAntes = st.ferramenta; st.ferramenta = 'mao'; st.frames.forEach(f => f?.contentDocument?.body?.classList.add('__ferr', '__mao')); }
  if (!desce && espacoAntes != null) { st.ferramenta = espacoAntes; espacoAntes = null; st.frames.forEach(f => { const b = f?.contentDocument?.body; if (b) { b.classList.remove('__mao'); b.classList.toggle('__ferr', st.ferramenta !== 'sel'); } }); }
}
function rodaZoom(ev) { if (!(ev.ctrlKey || ev.metaKey)) return; ev.preventDefault(); clearTimeout(rodaZoom.t); rodaZoom.d = (rodaZoom.d || 0) + ev.deltaY; rodaZoom.t = setTimeout(() => { mudarZoom(rodaZoom.d < 0 ? .05 : -.05); rodaZoom.d = 0; }, 60); }
ganchosFrame.push((fr, i) => {
  const d = fr.contentDocument;
  d.addEventListener('keydown', ev => teclaEspaco(ev, true)); d.addEventListener('keyup', ev => teclaEspaco(ev, false));
  d.addEventListener('wheel', rodaZoom, { passive: false });
  d.addEventListener('pointermove', ev => { if (pen && pen.i === i && pen.modo === 'novo') desenharPen([ev.clientX, ev.clientY]); });
  d.addEventListener('pointerdown', ev => { if (pen && pen.i === i && pen.modo === 'editar' && st.ferramenta === 'sel') { if (aoApertarPen(ev, i)) ev.stopImmediatePropagation(); } }, true);
  d.addEventListener('dblclick', ev => {
    if (pen && pen.i === i && pen.modo === 'editar' && ev.target.dataset?.h === 'p') { const p = pen.pts[+ev.target.dataset.k], canto = p.ix === p.x && p.iy === p.y && p.ox === p.x && p.oy === p.y;
      if (canto) { const ant = pen.pts[(+ev.target.dataset.k - 1 + pen.pts.length) % pen.pts.length], ang = Math.atan2(p.y - ant.y, p.x - ant.x), L = 60 / 1; p.ox = p.x + Math.cos(ang) * L; p.oy = p.y + Math.sin(ang) * L; p.ix = p.x - Math.cos(ang) * L; p.iy = p.y - Math.sin(ang) * L; }
      else { p.ix = p.ox = p.x; p.iy = p.oy = p.y; }
      encaixarCaminho(pen.el, pen.pts, pen.fechado); serializar(i); salvarLogo(); desenharPen(); ev.stopImmediatePropagation(); return; }
    if (pen && pen.modo === 'novo') { ev.stopImmediatePropagation(); fimPen(); return; }
    const svg = ev.target.closest && ev.target.closest('svg.caminho');
    if (svg && st.ferramenta === 'sel' && !svg.dataset.trava) { ev.stopImmediatePropagation(); editarNos(i, svg); }
  }, true);
});
const _prepararFrame = prepararFrame;
prepararFrame = function (fr, i) { _prepararFrame(fr, i); ganchosFrame.forEach(g => { try { g(fr, i); } catch (e) { console.warn(e); } }); };
const _teclas = teclas;
teclas = function (ev) {
  if (pen) {
    if (ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); return fimPen(); }
    if ((ev.key === 'Delete' || ev.key === 'Backspace') && pen.sel != null) { ev.preventDefault(); pen.pts.splice(pen.sel, 1); pen.sel = null; if (pen.pts.length < 2) { fimPen(true); return; } pen.el.querySelector('path').setAttribute('d', dDe(pen.pts, pen.fechado)); encaixarCaminho(pen.el, pen.pts, pen.fechado); serializar(pen.i); salvarLogo(); desenharPen(); return; }
  }
  if (ev.key === 'Enter' && !st.editando && st.sel?.el?.classList?.contains('caminho')) { ev.preventDefault(); return editarNos(st.sel.i, st.sel.el); }
  return _teclas(ev);
};
const _ferramenta = ferramenta;
ferramenta = function (f) { if (pen && f !== 'caneta') fimPen(); _ferramenta(f); st.frames.forEach(fr => fr?.contentDocument?.body?.classList.toggle('__mao', f === 'mao')); };
const _limparClone = limparClone;
limparClone = function (c) { c.querySelectorAll('#__pen,.__cursor,.__pino').forEach(x => x.remove()); return _limparClone(c); };

/* ================= Colar SVG, HTML e texto ================= */
const MARCA_CLIP = '⟦studio-criativos⟧';
function limparExterno(html, svg) {
  const t = document.createElement('template'); t.innerHTML = html;
  t.content.querySelectorAll('script,iframe,object,embed,link,meta,title,base,form,input,button,textarea,select,noscript' + (svg ? '' : ',style')).forEach(x => x.remove());
  t.content.querySelectorAll('style').forEach(x => { x.textContent = x.textContent.replace(/@import[^;]*;?/g, ''); });
  t.content.querySelectorAll('*').forEach(x => [...x.attributes].forEach(a => { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value) || a.name === 'id' && !svg || a.name === 'srcset') x.removeAttribute(a.name); }));
  return t;
}
function slideDoColar() { return st.sel ? st.sel.i : Math.min(st.ultimoI || 0, st.car.slides.length - 1); }
function colarSvg(txt) {
  const i = slideDoColar(), t = limparExterno(txt.slice(txt.search(/<svg[\s>]/i)), true), svg = t.content.querySelector('svg'); if (!svg) return false;
  const w = parseFloat(svg.getAttribute('width')) || 300, h = parseFloat(svg.getAttribute('height')) || 300;
  if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const k = Math.min(1, 800 / Math.max(w, h)); svg.removeAttribute('width'); svg.removeAttribute('height');
  svg.setAttribute('class', ((svg.getAttribute('class') || '') + ' livre colado').trim()); svg.setAttribute('style', `left:140px;top:160px;width:${Math.round(w * k)}px;height:${Math.round(h * k)}px`);
  antes('colar-svg' + Math.random()); const el = doc(i).importNode(svg, true); raiz(i).append(el); serializar(i); salvarLogo(); selecionar(i, el); toast('SVG colado ✓'); return true;
}
function colarHtml(html) {
  const i = slideDoColar(), t = limparExterno(html, false);
  const div = doc(i).createElement('div'); div.className = 'livre colado'; div.style.cssText = 'left:88px;top:140px;width:904px';
  div.append(doc(i).importNode(t.content, true));
  if (!div.textContent.trim() && !div.querySelector('img,svg')) return false;
  antes('colar-html' + Math.random()); raiz(i).append(div); serializar(i); salvarLogo(); selecionar(i, div); toast('Conteúdo colado como camadas ✓ (duplo clique edita o texto)'); return true;
}
function colarTexto(txt) {
  const i = slideDoColar(); antes('colar-texto' + Math.random());
  const p = elDe(i, `<p class="corpo livre" style="left:88px;top:140px;width:904px">${esc(txt.trim()).replace(/\n/g, '<br>')}</p>`);
  raiz(i).append(p); serializar(i); salvarLogo(); selecionar(i, p); toast('Texto colado ✓');
}
const _aoColar = aoColar;
aoColar = function (e) {
  if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName) || st.editando || !st.car) return _aoColar(e);
  const dt = e.clipboardData; if (!dt) return _aoColar(e);
  if ([...dt.files].some(f => f.type.startsWith('image/'))) return _aoColar(e);
  const txt = dt.getData('text/plain') || '', html = dt.getData('text/html') || '';
  if (txt.startsWith(MARCA_CLIP) || (!txt && !html)) return _aoColar(e);
  clearTimeout(st.colarPend); e.preventDefault();
  if (/<svg[\s>]/i.test(txt)) { if (colarSvg(txt)) return; }
  if (/<svg[\s>]/i.test(html) && !/<(p|h\d|div)[\s>]/i.test(html)) { if (colarSvg(html)) return; }
  if (html && /<(div|p|h\d|span|section|img|ul|ol|table)[\s>]/i.test(html)) { if (colarHtml(html)) return; }
  if (txt.trim()) return colarTexto(txt);
};
const _copiar = copiar;
copiar = function (cortar) { _copiar(cortar); try { navigator.clipboard.writeText(MARCA_CLIP + Date.now()).catch(() => {}); } catch (e) {} };

/* ================= Vetorizar imagem (ImageTracer, domínio público) ================= */
async function vetorizar(cores) {
  const { i, el } = st.sel; if (el.tagName !== 'IMG') return;
  if (!window.ImageTracer) await carregarScript('https://cdn.jsdelivr.net/npm/imagetracerjs@1.2.6/imagetracer_v1.2.6.js');
  toast('Vetorizando…');
  const im = await new Promise((ok, erro) => { const x = new Image(); x.crossOrigin = 'anonymous'; x.onload = () => ok(x); x.onerror = erro; x.src = el.src; });
  const k = Math.min(1, 700 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
  const g = cv.getContext('2d'); g.drawImage(im, 0, 0, cv.width, cv.height);
  const svgTxt = ImageTracer.imagedataToSVG(g.getImageData(0, 0, cv.width, cv.height), { numberofcolors: cores, ltres: 1, qtres: 1, pathomit: 10, blurradius: 1, blurdelta: 20, strokewidth: 0, viewbox: true, roundcoords: 1 });
  const t = document.createElement('template'); t.innerHTML = svgTxt; const svg = t.content.querySelector('svg');
  const R = el.getBoundingClientRect(), P = (el.offsetParent || raiz(i)).getBoundingClientRect();
  svg.removeAttribute('width'); svg.removeAttribute('height'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('class', 'livre vetorizado');
  svg.setAttribute('style', `left:${Math.round(R.left - P.left)}px;top:${Math.round(R.top - P.top)}px;width:${Math.round(R.width)}px;height:${Math.round(R.height)}px`);
  antes('vetorizar' + Math.random()); const novo = doc(i).importNode(svg, true); el.after(novo); el.dataset.oculto = '1';
  serializar(i); salvarLogo(); selecionar(i, novo); toast(`Vetorizado com ${cores} cores ✓ (a foto original ficou oculta nas Camadas)`);
}
const _secoesPro = secoesPro;
secoesPro = function (el, k) {
  let h = _secoesPro(el, k);
  if (k.ehImg) h += `<div class="sec"><span class="sec-t terracota">Vetorizar</span><p class="dica">Transforma a imagem em vetor (SVG editável). Melhor para logos e ilustrações.</p><div class="grupo-btn">${[2, 4, 8, 16].map(n => `<button class="btn-seg" data-vetorizar="${n}">${n} cores</button>`).join('')}</div></div>`;
  if (el.classList.contains('caminho')) h += `<div class="sec"><span class="sec-t mostarda">Vetor</span><button class="btn claro cheio" data-editar-nos="1">✒ Editar pontos (Enter)</button>
    <div class="grupo-btn" style="margin-top:8px"><button class="btn-seg ${el.dataset.fechado ? 'ativo' : ''}" data-fechar-cam="1">${el.dataset.fechado ? 'Fechado' : 'Aberto'}</button></div></div>`;
  return h;
};
$('#abaEditar').addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b || !st.sel) return;
  if (b.dataset.vetorizar) vetorizar(+b.dataset.vetorizar).catch(e => toast('Não deu para vetorizar: ' + e.message));
  else if (b.dataset.editarNos) editarNos(st.sel.i, st.sel.el);
  else if (b.dataset.fecharCam) { const el = st.sel.el, pts = ptsParaSlide(el); antes('fechar'); encaixarCaminho(el, pts, !el.dataset.fechado); serializar(st.sel.i); salvarLogo(); painelEditar(); }
});

/* ================= Pastas e abas de carrosséis ================= */
const pastasFechadas = new Set((() => { try { return JSON.parse(localStorage.getItem('studio-pastas-fechadas')) || []; } catch (e) { return []; } })());
function itemCar([id, c]) {
  const cor = corDo(c), d = c.atualizadoEm ? new Date(c.atualizadoEm).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '';
  return `<button class="item-car ${id === st.carId ? 'ativo' : ''}" data-id="${esc(id)}">
    <span class="cor" style="background:${cor};color:${textoSobre(cor)}"><svg viewBox="0 0 100 100"><path fill="currentColor" fill-rule="evenodd" d="M50 0A50 50 0 1 1 49.99 0ZM39 29v42l34-21z"/></svg></span>
    <span><div class="t">${esc(c.titulo || 'Sem nome')}</div><div class="m">${(c.slides || []).length} slides · ${esc((TEMAS[c.tema || 'nc'] || {}).nome || '')}${d ? ' · ' + d : ''}</div></span></button>`;
}
desenharLista = function () {
  const q = ($('#busca').value || '').toLowerCase();
  const itens = Object.entries(st.lista).filter(([, c]) => !c.arquivado && ((c.titulo || '') + ' ' + (c.pasta || '')).toLowerCase().includes(q))
    .sort((a, b) => (b[1].atualizadoEm || '').localeCompare(a[1].atualizadoEm || ''));
  const grupos = {}; itens.forEach(it => (grupos[it[1].pasta || ''] = grupos[it[1].pasta || ''] || []).push(it));
  const nomes = Object.keys(grupos).sort((a, b) => a === '' ? 1 : b === '' ? -1 : a.localeCompare(b));
  $('#lista').innerHTML = nomes.map(p => p ? `<div class="pasta ${pastasFechadas.has(p) && !q ? 'fechada' : ''}"><button class="pasta-cab" data-pasta="${esc(p)}"><span class="pasta-seta">▾</span>📁 ${esc(p)}<small>${grupos[p].length}</small></button><div class="pasta-itens">${grupos[p].map(itemCar).join('')}</div></div>` : grupos[p].map(itemCar).join('')).join('')
    || '<p class="dica" style="color:var(--creme);opacity:.7;padding:8px">Nenhum carrossel ainda.</p>';
  desenharAbas();
};
$('#lista').addEventListener('click', ev => {
  const b = ev.target.closest('.pasta-cab'); if (!b) return; const p = b.dataset.pasta;
  pastasFechadas.has(p) ? pastasFechadas.delete(p) : pastasFechadas.add(p);
  try { localStorage.setItem('studio-pastas-fechadas', JSON.stringify([...pastasFechadas])); } catch (e) {}
  b.parentElement.classList.toggle('fechada');
});
let abasArq = (() => { try { return JSON.parse(localStorage.getItem('studio-abas')) || []; } catch (e) { return []; } })();
function desenharAbas() {
  let bar = $('#abasArq');
  if (!bar) { bar = document.createElement('div'); bar.id = 'abasArq'; bar.className = 'abas-arq'; $('#tela').prepend(bar);
    bar.onclick = ev => { const x = ev.target.closest('[data-fechar]'); if (x) { abasArq = abasArq.filter(a => a !== x.dataset.fechar); guardarAbas(); desenharAbas(); return; } const b = ev.target.closest('[data-aba-id]'); if (b) abrir(b.dataset.abaId); }; }
  abasArq = abasArq.filter(id => st.lista[id] && !st.lista[id].arquivado);
  bar.hidden = abasArq.length < 2;
  bar.innerHTML = abasArq.map(id => `<span class="aba-arq ${id === st.carId ? 'ativa' : ''}" data-aba-id="${esc(id)}"><i style="background:${corDo(st.lista[id])}"></i>${esc((st.lista[id].titulo || 'Sem nome').slice(0, 26))}<button data-fechar="${esc(id)}" title="Fechar aba">×</button></span>`).join('');
}
function guardarAbas() { try { localStorage.setItem('studio-abas', JSON.stringify(abasArq.slice(0, 8))); } catch (e) {} }
const _abrir2 = abrir;
abrir = async function (id) { await _abrir2(id); if (!abasArq.includes(id)) { abasArq.push(id); if (abasArq.length > 8) abasArq.shift(); guardarAbas(); } desenharAbas(); };
const _painelCarrossel2 = painelCarrossel;
painelCarrossel = function () {
  _painelCarrossel2(); if (!st.car) return;
  const pastas = [...new Set(Object.values(st.lista).map(c => c.pasta).filter(Boolean))].sort();
  const p = $('#abaCarrossel'), d = document.createElement('div'); d.className = 'sec';
  d.innerHTML = `<span class="sec-t mostarda">Pasta</span><div class="linha-campo"><input id="pastaNome" list="listaPastas" placeholder="Sem pasta" value="${esc(st.car.pasta || '')}"><button class="btn claro" id="pastaOk">Mover</button></div><datalist id="listaPastas">${pastas.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
  p.insertBefore(d, p.children[1] || null);
  $('#pastaOk').onclick = () => { st.car.pasta = $('#pastaNome').value.trim(); salvarLogo(); desenharLista(); toast(st.car.pasta ? 'Movido para a pasta ' + esc(st.car.pasta) + ' ✓' : 'Tirado da pasta ✓'); };
};

/* ================= Ligações ================= */
window.addEventListener('keydown', ev => teclaEspaco(ev, true)); window.addEventListener('keyup', ev => teclaEspaco(ev, false));
$('#tela').addEventListener('wheel', rodaZoom, { passive: false });
$('#tela').addEventListener('pointerdown', ev => { if ((st.ferramenta === 'mao') && !ev.target.closest('iframe,button,input')) arrastarTela(ev); });
