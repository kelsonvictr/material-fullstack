// Vídeos do Fullstack (boas-vindas e Aula 1) · Programa AI
// Motor do Cap 13b/14 (renderer, sala, fábrica de peças). O gerar.py cola: motor.js + cena-<mundo>.js + rodape.js.
// Tudo é função do tempo t (hf-seek).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const T = window.T, EV = T.ev;
const root = document.getElementById('root');
const W = +root.dataset.width, H = +root.dataset.height, VERT = H > W;
const TOP = 0.5; // altura do tampo da placa

// ---------- utilidades de tempo ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, t0, d) => clamp((t - t0) / d);
const backOut = x => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2; };
const inOut = x => (x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const bounce = x => {
  const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375;
  return n * (x -= 2.625 / d) * x + .984375;
};
const pop = (t, t0, d = .4) => (t < t0 ? 0 : backOut(prog(t, t0, d)));
const queda = (t, t0, d = .7) => (1 - bounce(prog(t, t0, d))) * 4; // deslocamento em y
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let r = Math.imul(seed ^ seed >>> 15, 1 | seed); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; }; }
const escala = (g, k) => { g.scale.setScalar(Math.max(.001, k)); g.visible = k > .001; };

// ---------- renderer, cena, luz ----------
const canvas = document.getElementById('cena');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#efe3cf');
const camera = new THREE.PerspectiveCamera(VERT ? 50 : 32, W / H, 0.1, 200);

const hemi = new THREE.HemisphereLight('#fff6e8', '#9a7350', 1.5); scene.add(hemi);
const amb = new THREE.AmbientLight('#ffffff', 0.35); scene.add(amb);
const sol = new THREE.DirectionalLight('#fff1dc', 2.6);
sol.position.set(9, 16, 11);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 50 });
sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.03;
scene.add(sol);

// ---------- fábrica de peças ----------
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: 0, ...o });
function caixa(w, h, d, cor, r = .12) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2)), typeof cor === 'string' ? mat(cor) : cor);
  m.castShadow = true; m.receiveShadow = true; m.position.y = h / 2;
  const g = new THREE.Group(); g.add(m); g.userData = { w, h, d, mesh: m }; return g;
}
function cilindro(r, h, cor, seg = 32) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), typeof cor === 'string' ? mat(cor) : cor);
  m.castShadow = true; m.receiveShadow = true; m.position.y = h / 2;
  const g = new THREE.Group(); g.add(m); g.userData = { w: r * 2, h, d: r * 2, mesh: m }; return g;
}
const TEXTOS = []; // etiquetas desenhadas em canvas: redesenhadas quando a fonte termina de carregar
function pintaTexto(c, txt, { w = 512, h = 160, bg = '#ffffff', fg = '#22252c', raio = 40, peso = 900, escala = .62, mono = false } = {}) {
  const x = c.getContext('2d'); x.clearRect(0, 0, w, h);
  if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, raio); x.fill(); }
  const fam = mono ? 'Menlo, monospace' : 'Nunito';
  let tam = h * escala; x.font = `${peso} ${tam}px ${fam}`;
  while (x.measureText(txt).width > w * .86 && tam > 10) { tam -= 2; x.font = `${peso} ${tam}px ${fam}`; }
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + tam * .04);
}
function texturaTexto(txt, o = {}) {
  const c = document.createElement('canvas'); c.width = o.w || 512; c.height = o.h || 160;
  pintaTexto(c, txt, o);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  TEXTOS.push(() => { pintaTexto(c, txt, o); tx.needsUpdate = true; });
  return tx;
}
function rotulo(txt, w, h, o = {}) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texturaTexto(txt, { w: 512, h: Math.round(512 * h / w), ...o }), transparent: true, toneMapped: false }));
}
function naFrente(g, txt, o = {}) { // etiqueta branca na face da frente (+z)
  const { w, h, d } = g.userData; const lw = Math.min(w * .82, 2.2), lh = Math.min(h * .42, lw * .34);
  const r = rotulo(txt, lw, lh, o); r.position.set(0, h * (o.y ?? .5), d / 2 + .004); g.add(r); return r;
}
function noTopo(g, txt, o = {}) {
  const { w, h, d } = g.userData; const r = rotulo(txt, w * .86, Math.min(d * .6, w * .3), o);
  r.rotation.x = -Math.PI / 2; r.position.set(0, h + .004, 0); g.add(r); return r;
}
function tubo(pontos, cor, raio = .07) {
  const curva = new THREE.CatmullRomCurve3(pontos.map(p => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curva, 64, raio, 10, false);
  const m = new THREE.Mesh(geo, mat(cor, { roughness: .4 })); m.castShadow = true;
  m.userData.total = geo.index.count; geo.setDrawRange(0, 0); scene.add(m); return m;
}
const desenha = (tb, p) => { tb.geometry.setDrawRange(0, Math.floor(tb.userData.total * clamp(p) / 3) * 3); tb.visible = p > 0; };
function pessoa({ camisa = '#2bb39b', calca = '#2c3550', pele = '#f1c8a0', cabelo = '#6b4329', sentado = false } = {}) {
  const g = new THREE.Group();
  const pernaY = sentado ? 1.25 : 0;
  for (const x of [-.22, .22]) {
    const p = caixa(.36, sentado ? .4 : 1.1, sentado ? 1.0 : .4, calca, .1); p.position.set(x, pernaY, sentado ? .3 : 0); g.add(p);
    if (sentado) { const c = caixa(.34, 1.05, .36, calca, .1); c.position.set(x, .2, .72); g.add(c); }
  }
  const tronco = caixa(1.0, 1.15, .6, camisa, .18); tronco.position.y = sentado ? 1.6 : 1.1; g.add(tronco);
  const braco = []; for (const x of [-.62, .62]) { const b = caixa(.28, .95, .3, camisa, .12); b.position.set(x, (sentado ? 1.75 : 1.25), 0); g.add(b); braco.push(b); }
  const cab = caixa(.78, .78, .74, pele, .2); cab.position.y = sentado ? 2.8 : 2.3; g.add(cab);
  const cabelo2 = caixa(.84, .32, .8, cabelo, .14); cabelo2.position.y = (sentado ? 2.8 : 2.3) + .58; g.add(cabelo2);
  const nuca = caixa(.84, .5, .2, cabelo, .08); nuca.position.set(0, (sentado ? 2.8 : 2.3) + .3, -.32); g.add(nuca);
  g.userData.bracos = braco; g.userData.cabeca = [cab, cabelo2, nuca];
  return g;
}

// ---------- a sala da Programa AI ----------
function texturaCanvas(desenhar, rep = 5, tam = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = tam; desenhar(c.getContext('2d'), tam);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function texturaMadeira(tons = ['#c98f58', '#bf8550', '#d39a62', '#c48a55']) {
  return texturaCanvas((x) => { const r = rng(11);
    for (let i = 0; i < 8; i++) {
      let px = 0; while (px < 1024) {
        const len = 260 + r() * 420; x.fillStyle = tons[Math.floor(r() * tons.length)];
        x.fillRect(px, i * 128, len, 128); x.fillStyle = 'rgba(80,45,20,.35)'; x.fillRect(px, i * 128, 3, 128); px += len;
      }
      x.fillStyle = 'rgba(80,45,20,.4)'; x.fillRect(0, i * 128, 1024, 3);
    } });
}
const piso = (a, b, n = 8) => texturaCanvas((x, T) => { const q = T / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * q, j * q, q, q); } }, 6);
const cimento = () => texturaCanvas((x, T) => { const r = rng(8); x.fillStyle = '#a3a39e'; x.fillRect(0, 0, T, T);
  for (let i = 0; i < 4000; i++) { x.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '40,40,40'},${.05 + r() * .06})`; x.fillRect(r() * T, r() * T, 3 + r() * 8, 3 + r() * 8); }
  x.strokeStyle = 'rgba(60,60,60,.35)'; x.lineWidth = 4; for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * T / 4, 0); x.lineTo(k * T / 4, T); x.moveTo(0, k * T / 4); x.lineTo(T, k * T / 4); x.stroke(); } }, 4);
const listras = () => texturaCanvas((x, T) => { for (let i = -T; i < 2 * T; i += 80) { x.save(); x.translate(i, 0); x.transform(1, 0, -1, 1, 0, 0); x.fillStyle = (i / 80) % 2 ? '#1f232b' : '#ffd23f'; x.fillRect(0, 0, 80, T); x.restore(); } }, 1, 256);
const carpete = (cor) => texturaCanvas((x, T) => { const r = rng(6); x.fillStyle = cor; x.fillRect(0, 0, T, T);
  for (let i = 0; i < 7000; i++) { x.fillStyle = `rgba(0,0,0,${.03 + r() * .05})`; x.fillRect(r() * T, r() * T, 2, 2); } }, 6);

const chao = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshStandardMaterial({ map: texturaMadeira(), roughness: .8 }));
chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; scene.add(chao);
const paredeFundo = new THREE.Mesh(new THREE.PlaneGeometry(70, 24), mat('#f3e7d4', { roughness: .9 }));
paredeFundo.position.set(0, 12, -12); paredeFundo.receiveShadow = true; scene.add(paredeFundo);
const paredeEsq = new THREE.Mesh(new THREE.PlaneGeometry(70, 24), mat('#efdfc6', { roughness: .9 }));
paredeEsq.rotation.y = Math.PI / 2; paredeEsq.position.set(-14, 12, 0); paredeEsq.receiveShadow = true; scene.add(paredeEsq);
const rodape = caixa(70, .5, .2, '#ffffff', .04); rodape.position.set(0, 0, -11.9); scene.add(rodape);

// letreiro da Programa AI na parede do fundo
const logoImg = new Image(); logoImg.src = 'assets/logo-full.svg';
const letreiroCanvas = document.createElement('canvas'); letreiroCanvas.width = 1024; letreiroCanvas.height = 360;
const letreiro = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.25), new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true }));
letreiro.position.set(1.5, 6.2, -11.95); scene.add(letreiro);
// quadro do professor na parede esquerda
let quadro = null;
function trocaQuadro(txt, o = {}) {
  if (quadro) scene.remove(quadro);
  quadro = rotulo(txt, 7, 1.6, { bg: '#2f5d4f', fg: '#f4f1e8', raio: 30, peso: 800, escala: .42, ...o });
  quadro.material.toneMapped = true; quadro.rotation.y = Math.PI / 2; quadro.position.set(-13.95, 5.6, -3); scene.add(quadro);
}
trocaQuadro(T.quadro || 'Programa AI · Prof. Kelson');

// mesa, monitor e você
const mesa = new THREE.Group(); mesa.position.set(-7.2, 0, -8.6); scene.add(mesa);
const tampo = caixa(5, .22, 2.3, '#c98d55', .06); tampo.position.y = 2.4; mesa.add(tampo);
for (const [x, z] of [[-2.3, -1], [2.3, -1], [-2.3, 1], [2.3, 1]]) { const p = caixa(.16, 2.4, .16, '#ffffff', .05); p.position.set(x, 0, z); mesa.add(p); }
const monitor = caixa(2.5, 1.45, .14, '#1d2028', .05); monitor.position.set(0, 3.15, -.7); mesa.add(monitor);
const pe = caixa(.18, .55, .18, '#1d2028', .05); pe.position.set(0, 2.62, -.75); mesa.add(pe);
(() => {
  const c = document.createElement('canvas'); c.width = 512; c.height = 290; const x = c.getContext('2d');
  x.fillStyle = '#14161c'; x.fillRect(0, 0, 512, 290); const cores = ['#c792ea', '#82aaff', '#c3e88d', '#ffcb6b', '#89ddff'];
  const r = rng(5); for (let i = 0; i < 11; i++) { let px = 22 + (i % 3) * 18; for (let j = 0; j < 4; j++) { const len = 30 + r() * 90; x.fillStyle = cores[Math.floor(r() * cores.length)]; x.fillRect(px, 20 + i * 23, len, 10); px += len + 12; } }
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.28), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), toneMapped: false }));
  tela.material.map.colorSpace = THREE.SRGBColorSpace; tela.position.set(0, 3.15 + .725, -.62); mesa.add(tela);
})();
const teclado = caixa(1.7, .1, .55, '#e9ecf1', .04); teclado.position.set(0, 2.62, .25); mesa.add(teclado);
const caneca = caixa(.32, .42, .32, '#e2484f', .1); caneca.position.set(1.7, 2.62, .1); mesa.add(caneca);
const cadeira = new THREE.Group(); cadeira.position.set(0, 0, 2.0); mesa.add(cadeira);
const assento = caixa(1.3, .22, 1.2, '#2a2e37', .08); assento.position.y = 1.05; cadeira.add(assento);
const encosto = caixa(1.2, 1.5, .2, '#2a2e37', .08); encosto.position.set(0, 1.25, .6); cadeira.add(encosto);
const haste = caixa(.14, 1.05, .14, '#5b6170', .05); cadeira.add(haste);
const voce = pessoa({ sentado: true }); voce.rotation.y = Math.PI; voce.position.set(0, 0, 1.75); mesa.add(voce);

const tapete = caixa(13, .06, 9.4, '#3fc4ad', .03); tapete.position.set(0, 0, .3); scene.add(tapete);


// ---------- ambiente de cada vídeo (cores da sala) ----------
const AMB = T.ambiente || {};
if (AMB.fundo) scene.background.set(AMB.fundo);
if (AMB.parede) paredeFundo.material.color.set(AMB.parede);
if (AMB.paredeEsq) paredeEsq.material.color.set(AMB.paredeEsq);
if (AMB.tapete) tapete.userData.mesh.material.color.set(AMB.tapete);

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ativo = ev => EV[ev] > -50 && EV[ev] < 1e8;   // o evento acontece dentro deste vídeo
const feito = (t, ev) => t >= EV[ev];                // já aconteceu (ou veio pronto de antes)

// ---------- chips (rótulos HTML presos a pontos 3D) ----------
const camada = document.getElementById('rotulos');
const chips = [];
function chip(txt, cls, ancora, de, ate) {
  if (!(de > -50 && de < 1e8)) return;
  const el = document.createElement('div'); el.className = 'chip ' + (cls || ''); el.textContent = txt; camada.append(el);
  chips.push({ el, ancora, de, ate }); return el;
}
const sobre = (g, dy = .4) => () => { const v = new THREE.Vector3(); g.getWorldPosition(v); v.y += (g.userData.h || 1) * g.scale.y + dy; return v; };
const ponto = (x, y, z) => () => new THREE.Vector3(x, y, z);
const ate = (...xs) => Math.min(...xs.filter(x => x > -50));

// ---------- personagens de brinquedo comuns aos dois mundos ----------
const brilho = (cor, k = 1.3) => new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: k });
function robo({ chapeu = false } = {}) { // o agente de IA: corpo claro, cabeça azul com tela e antena
  const g = new THREE.Group();
  const base = caixa(1.0, .28, .8, '#5b6170', .1); g.add(base);
  const corpo = caixa(1.1, 1.05, .8, '#e9ecf1', .18); corpo.position.y = .28; g.add(corpo);
  const peito = rotulo('AGENTE', .86, .26, { bg: '#3d9bf0', fg: '#ffffff', raio: 30, escala: .62 }); peito.position.set(0, .86, .405); g.add(peito);
  const cabeca = new THREE.Group(); cabeca.position.y = 1.36; g.add(cabeca);
  const cab = caixa(1.0, .74, .8, '#3d9bf0', .2); cabeca.add(cab);
  const tela = caixa(.8, .44, .04, '#14161c', .06); tela.position.set(0, .15, .4); cabeca.add(tela);
  const olhos = [-.18, .18].map(x => { const o = new THREE.Mesh(new THREE.BoxGeometry(.13, .13, .03), brilho('#5ff2ff', 1.6)); o.position.set(x, .37, .44); cabeca.add(o); return o; });
  const haste = cilindro(.03, .3, '#8a8f99'); haste.position.y = .74; cabeca.add(haste);
  const bola = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 10), brilho('#ff5f57', 1.2)); bola.position.y = 1.1; cabeca.add(bola);
  if (chapeu) {
    const faixa = cilindro(.34, .2, '#ffffff'); faixa.position.y = .74; cabeca.add(faixa);
    for (const [x, z] of [[-.16, 0], [.16, 0], [0, .12], [0, -.12]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), mat('#ffffff')); b.position.set(x, 1.02, z); b.castShadow = true; cabeca.add(b); }
    bola.visible = false; haste.visible = false;
  }
  const bracos = [-1, 1].map(s => { const b = new THREE.Group(); b.position.set(s * .68, 1.15, 0); const m = caixa(.22, .72, .22, '#c9ced6', .08); m.position.y = -.72; b.add(m);
    const mao = new THREE.Mesh(new THREE.SphereGeometry(.15, 14, 10), mat('#3d9bf0')); mao.position.y = -.78; b.add(mao); g.add(b); return b; });
  g.userData = { h: 2.4, cabeca, olhos, bracos, bola };
  return g;
}
function anima_robo(r, t, trabalhando = 0) { // trabalhando: 0 parado, 1 a toda
  const u = r.userData;
  u.bracos.forEach((b, i) => { b.rotation.x = trabalhando ? -1.2 + Math.sin(t * 26 + i * 2) * .9 * trabalhando : -.15 + Math.sin(t * 2 + i) * .06; b.rotation.z = (i ? -1 : 1) * (.12 + trabalhando * .25); });
  u.cabeca.rotation.y = trabalhando ? Math.sin(t * 9) * .35 * trabalhando : Math.sin(t * .9) * .15;
  const pisca = (t % 3.1) < .12 ? .15 : 1; u.olhos.forEach(o => { o.scale.y = pisca; });
  u.bola.material.emissiveIntensity = 1 + .6 * Math.sin(t * 6);
}
function lupa() {
  const g = new THREE.Group();
  const aro = new THREE.Mesh(new THREE.TorusGeometry(.42, .07, 12, 36), mat('#1f232b', { roughness: .35 })); aro.castShadow = true; g.add(aro);
  const vidro = new THREE.Mesh(new THREE.CircleGeometry(.42, 36), new THREE.MeshStandardMaterial({ color: '#bfe3ff', transparent: true, opacity: .28, roughness: .05, side: THREE.DoubleSide }));
  g.add(vidro);
  const cabo = caixa(.13, .75, .13, '#8a4b2a', .05); cabo.position.set(.42, -.95, 0); cabo.rotation.z = .55; g.add(cabo);
  g.userData.h = .9; return g;
}

// ================= Clipe musical · Ukelson, o músico assistente do prof. Kelson =================
// Um boneco de chapéu e óculos escuros toca ukulele no tapete da sala; o robô e a turma dançam.
const BPM = T.bpm || 110, batida = t => t * BPM / 60;
const JUNTO = T.junto || null;
const cantando = t => (JUNTO && t >= JUNTO.s && t < JUNTO.e) || Object.values(T.linhas).some(L => t >= L.s - .05 && t < L.s + L.d);
const CH = .06; // chão do tapete

// ---------- Ukelson ----------
const uk = pessoa({ camisa: '#ff7a59', calca: '#2c3550', pele: '#d9a273', cabelo: '#2a1a10' });
uk.userData.bracos.forEach(b => { b.visible = false; });
const ombro = x => { const p = new THREE.Group(); p.position.set(x, 2.12, 0); const b = caixa(.28, .95, .3, '#ff7a59', .12); b.position.y = -.95; p.add(b);
  const mao = caixa(.26, .22, .28, '#d9a273', .1); mao.position.y = -1.1; p.add(mao); uk.add(p); return p; };
const bracoBate = ombro(-.62), bracoCasa = ombro(.62);
const chapeuAba = cilindro(.66, .06, '#e8c77a'); chapeuAba.position.y = 3.2; uk.add(chapeuAba);
const chapeuCopa = cilindro(.42, .34, '#e8c77a'); chapeuCopa.position.y = 3.24; uk.add(chapeuCopa);
const fita = cilindro(.43, .1, '#e2484f'); fita.position.y = 3.26; uk.add(fita);
const oculos = caixa(.74, .2, .08, '#15171c', .05); oculos.position.set(0, 2.66, .37); uk.add(oculos);
const boca = caixa(.3, .12, .06, '#7a2a2a', .04); boca.position.set(0, 2.4, .37); uk.add(boca);
uk.userData.cabeca.push(chapeuAba, chapeuCopa, fita, oculos, boca);
uk.userData.cabeca.forEach(p => { p.userData.y0 = p.position.y; });
// o ukulele: caixa em "oito", braço e cabeça
const uke = new THREE.Group();
const deitado = (r, h, cor) => { const c = cilindro(r, h, cor); c.rotation.x = Math.PI / 2; return c; };
const bojo = deitado(.36, .16, '#c98d55'); uke.add(bojo);
const bojo2 = deitado(.27, .16, '#c98d55'); bojo2.position.x = .42; uke.add(bojo2);
const buraco = deitado(.11, .02, '#3b2416'); buraco.position.set(.16, 0, .17); uke.add(buraco);
const bracoUke = caixa(.85, .1, .1, '#7a4a25', .03); bracoUke.position.set(1.0, -.05, .1); uke.add(bracoUke);
const cabecaUke = caixa(.22, .18, .1, '#3b2416', .03); cabecaUke.position.set(1.5, -.09, .1); uke.add(cabecaUke);
for (let i = 0; i < 4; i++) { const c = caixa(1.25, .012, .012, '#f4f1e6', .004); c.position.set(.75, -.04 + i * .026, .2); uke.add(c); }
uke.position.set(-.12, 1.55, .48); uke.rotation.z = .32; uk.add(uke);
uk.position.set(0, CH, .6); uk.rotation.y = .42; uk.scale.setScalar(1.3); uk.userData.h = 3.6; scene.add(uk);
// o banquinho de palco e a placa
const palco = cilindro(1.7, .14, '#1f232b', 48); palco.position.set(0, CH, .6); scene.add(palco);
const placa = caixa(5.6, 1.5, .22, '#1f232b', .1); placa.position.set(-4.6, CH, 3.9); placa.rotation.y = .62; scene.add(placa);
const pl1 = rotulo('UKELSON', 3.0, .62, { bg: '#1f232b', fg: '#ffd23f', raio: 0 }); pl1.position.set(0, 1.02, .116); placa.add(pl1);
const pl2 = rotulo('músico assistente do prof. Kelson', 5.2, .5, { bg: '#1f232b', fg: '#ffffff', raio: 0, w: 1400, h: 135 }); pl2.position.set(0, .42, .116); placa.add(pl2);

// ---------- a plateia ----------
const robozinho = robo({ chapeu: false }); robozinho.position.set(4.3, CH, 1.4); robozinho.rotation.y = -.5; scene.add(robozinho);
const TURMA = [['#8e6cf0', '#3b2416', '#e9b98f', -4.4, 1.6, 1.0], ['#3d9bf0', '#6b4329', '#f1c8a0', -5.6, -.3, .8], ['#5ccf86', '#15171c', '#b9835a', 5.6, -.6, -.9]]
  .map(([camisa, cabelo, pele, x, z, ry]) => { const p = pessoa({ camisa, cabelo, pele }); p.position.set(x, CH, z); p.rotation.y = ry; scene.add(p); return p; });

// ---------- as notas que sobem ----------
const CORES = ['#ffd23f', '#3d9bf0', '#f37ea8', '#5ccf86', '#8e6cf0', '#ff9f43'];
const notas = CORES.concat(CORES).map((cor, i) => { const n = rotulo(i % 2 ? '♪' : '♫', .62, .62, { w: 256, bg: cor, fg: '#1f232b', raio: 128, escala: .7 }); scene.add(n); return n; });

chip('Ukelson · músico assistente do prof. Kelson', 'amarelo', sobre(uk, .5), .4, 7);
// ---------- "canta comigo": o refrão inteiro, grande, pulsando palavra por palavra ----------
const faixa = document.createElement('div'); faixa.id = 'junto';
faixa.innerHTML = '<div class="jc">🎤 CANTA COMIGO!</div><div class="jl"></div><div class="jr">de novo · bem alto</div>';
const estilo = document.createElement('style');
estilo.textContent = `#junto{position:absolute;left:0;right:0;top:${VERT ? 30 : 29}%;transform:translateY(-50%);text-align:center;opacity:0;font-family:Nunito,sans-serif;pointer-events:none;z-index:6}
#junto .jc{display:inline-block;background:#e2484f;color:#fff;font-weight:1000;font-size:54px;letter-spacing:3px;padding:10px 34px;border-radius:999px;border:6px solid #1f232b;box-shadow:0 10px 0 #1f232b}
#junto .jl{margin-top:34px;font-weight:1000;font-size:${VERT ? 92 : 112}px;line-height:1.08;padding:0 60px}
#junto .jl span{display:inline-block;margin:0 30px;color:#fff;-webkit-text-stroke:14px #1f232b;paint-order:stroke fill;text-shadow:0 10px 0 #1f232b}
#junto .jl span.on{color:#ffd23f}
#junto .jr{margin-top:26px;display:inline-block;background:#1f232b;color:#ffd23f;font-weight:900;font-size:36px;padding:8px 26px;border-radius:14px}`;
document.head.append(estilo); root.append(faixa);
const jl = faixa.querySelector('.jl'), jc = faixa.querySelector('.jc');
const JP = JUNTO ? JUNTO.texto.split(' ').map(w => { const e = document.createElement('span'); e.textContent = w; jl.append(e); return e; }) : [];
function cantaJunto(t) {
  if (!JUNTO) return;
  const dentro = t >= JUNTO.s && t < JUNTO.e;
  faixa.style.opacity = dentro ? Math.min(1, prog(t, JUNTO.s, .25)) * (1 - prog(t, JUNTO.e - .3, .3)) : 0;
  document.getElementById('legenda').style.visibility = dentro ? 'hidden' : 'visible';
  if (!dentro) return;
  const b = batida(t), i = Math.floor(b) % JP.length, k = 1 - (b % 1);
  JP.forEach((e, n) => { const on = n === i; e.className = on ? 'on' : ''; e.style.transform = `scale(${on ? 1.08 + .22 * k * k : 1}) rotate(${on ? (n % 2 ? 3 : -3) * k : 0}deg)`; });
  jc.style.transform = `scale(${1 + .08 * Math.abs(Math.sin(Math.PI * b / 2))}) rotate(${Math.sin(Math.PI * b / 2) * 2}deg)`;
}

function cena(t) {
  cantaJunto(t);
  const b = batida(t), sobe = Math.abs(Math.sin(Math.PI * b)), canta = cantando(t);
  // Ukelson: balança no compasso, bate nas cordas, abre a boca quando canta
  uk.position.y = CH + .14 + sobe * .1; uk.rotation.z = Math.sin(Math.PI * b / 2) * .05;
  bracoBate.rotation.set(-.55 + Math.sin(Math.PI * b * 2) * .2, 0, .38);
  bracoCasa.rotation.set(-.95, 0, -.5 + Math.sin(Math.PI * b / 4) * .04);
  const inclina = Math.sin(Math.PI * b / 2) * .09;
  uk.userData.cabeca.forEach(p => { p.rotation.z = inclina; p.position.x = -inclina * (p.userData.y0 - 2.3) * 1.0 + (p === uk.userData.cabeca[2] ? 0 : 0); });
  boca.scale.y = canta ? .6 + Math.abs(Math.sin(t * 13)) * 1.6 : .5;
  // plateia
  anima_robo(robozinho, t, .6); robozinho.position.y = CH + Math.abs(Math.sin(Math.PI * b + .5)) * .22; robozinho.rotation.z = Math.sin(Math.PI * b / 2) * .08;
  TURMA.forEach((p, i) => { p.position.y = CH + Math.abs(Math.sin(Math.PI * b + i)) * .16; p.rotation.z = Math.sin(Math.PI * b / 2 + i) * .07;
    p.userData.bracos.forEach((br, j) => { br.rotation.z = (j ? -1 : 1) * (.25 + sobe * .35); }); });
  // notas
  notas.forEach((n, i) => { const k = ((t * .28 + i / notas.length) % 1); const lado = i % 2 ? 1 : -1;
    n.position.set(lado * (1.3 + k * 2.2) + Math.sin(t * 2 + i) * .3, 2.6 + k * 4.2, .9 + Math.cos(i) * .6);
    n.quaternion.copy(camera.quaternion); const s = Math.sin(Math.PI * k) * (t > .6 && t < EV.fim ? 1 : 0); n.scale.setScalar(Math.max(.001, s)); n.visible = s > .01; });
}


// ---------- títulos de peça (vêm do timings: [evento, letra, nome, conta]) ----------
const TIT = (T.titulos || []).filter(([ev]) => ativo(ev));
const tmp = new THREE.Vector3();
function posicionaChips(t) {
  let titulo = 0; for (const [ev] of TIT) titulo = Math.max(titulo, t >= EV[ev] - .1 && t < EV[ev] + 3.2 ? 1 - prog(t, EV[ev] + 2.9, .3) : 0);
  for (const c of chips) {
    const vis = t >= c.de && t < c.ate;
    if (!vis) { c.el.style.opacity = 0; continue; }
    tmp.copy(c.ancora()).project(camera);
    const x = (tmp.x * .5 + .5) * W, y = (-tmp.y * .5 + .5) * H;
    const k = backOut(prog(t, c.de, .35)), sai = 1 - prog(t, c.ate - .2, .2);
    c.el.style.opacity = Math.min(1, prog(t, c.de, .12)) * sai * (1 - titulo);
    c.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%) scale(${.4 + .6 * k})`;
  }
}

// ---------- câmera ----------
const DIR = new THREE.Vector3(.55, .78, 1).normalize();
const DIST = VERT ? 1.12 : 1;
const tiro = (t0, alvo, dist, dir = DIR) => ({ t0, alvo: new THREE.Vector3(...alvo), pos: new THREE.Vector3(...alvo).addScaledVector(dir, dist * DIST) });
const TIROS = [];
for (const [t0, alvo, dist, dir] of T.tiros) {
  if (alvo === 'mesa') TIROS.push({ t0, alvo: new THREE.Vector3(-7.2, 3.3, -9.2), pos: new THREE.Vector3(-3.6, 6.2, -2.2) });
  else TIROS.push(tiro(t0, alvo, dist, dir ? new THREE.Vector3(...dir).normalize() : DIR));
}
TIROS.sort((a, b) => a.t0 - b.t0);
const pA = new THREE.Vector3(), pB = new THREE.Vector3(), aA = new THREE.Vector3(), aB = new THREE.Vector3();
function poseDe(i, t, pos, alvo) {
  const s = TIROS[i], dt = t - s.t0, ang = dt * .014;
  const off = s.pos.clone().sub(s.alvo); off.applyAxisAngle(new THREE.Vector3(0, 1, 0), ang).multiplyScalar(1 - Math.min(dt, 12) * .005);
  alvo.copy(s.alvo); pos.copy(s.alvo).add(off);
}
function camera_em(t) {
  let i = 0; while (i + 1 < TIROS.length && t >= TIROS[i + 1].t0) i++;
  poseDe(i, t, pA, aA);
  const k = i > 0 ? inOut(prog(t, TIROS[i].t0, 1.2)) : 1;
  if (k < 1) { poseDe(i - 1, t, pB, aB); pA.lerpVectors(pB, pA, k); aA.lerpVectors(aB, aA, k); }
  camera.position.copy(pA); camera.lookAt(aA);
}

// ---------- HUD: editor que digita ----------
const ed = document.getElementById('editor'), edT = document.getElementById('editor-texto'), edTit = document.getElementById('editor-titulo');
const DIGITA = window.DIGITA || {}, TIPO = window.TIPO_EDITOR || {}, VEL = window.VEL || {};
const DIG = Object.keys(DIGITA).filter(ativo).sort((a, b) => EV[a] - EV[b]);
const PASSO = .045;
const passo = ev => VEL[ev] || PASSO;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function pinta(s, re, classes) { // envolve cada grupo casado na classe do mesmo índice; o resto só é escapado
  let out = '', i = 0;
  s.replace(re, (m, ...g) => {
    const pos = g[g.length - 2]; out += esc(s.slice(i, pos));
    const k = g.slice(0, classes.length).findIndex(x => x !== undefined);
    out += k >= 0 ? `<span class="${classes[k]}">${esc(m)}</span>` : esc(m); i = pos + m.length; return m;
  });
  return out + esc(s.slice(i));
}
function realce(s, tipo) {
  if (tipo === 'txt') return esc(s);
  if (tipo === 'js') return pinta(s, /('[^'\n]*'?)|\b(let|function)\b|\b(\d+)\b/g, ['st', 'kw', 'va']);
  if (tipo === 'css') return pinta(s, /(^[^{\n]+(?=\{))|([a-z-]+(?=:))|(#[0-9a-fA-F]{3,6}|\d+px)/gm, ['sel', 'pr', 'va']);
  return pinta(s, /("[^"\n]*"?)|(<\/?[a-zA-Z][a-zA-Z0-9]*|>)|([a-z-]+(?==))/g, ['st', 'tg', 'at']);
}
// início de cada digitação: se o texto continua o anterior, só digita o que falta
const INICIO = {};
DIG.forEach((ev, i) => { const ant = DIG[i - 1]; INICIO[ev] = ant && DIGITA[ev].startsWith(DIGITA[ant]) ? DIGITA[ant].length : 0; });
const fimDigita = ev => EV[ev] + .15 + passo(ev) * (DIGITA[ev].length - INICIO[ev]);
function editor(t) {
  let atual = null; for (const ev of DIG) if (t >= EV[ev]) atual = ev;
  if (!atual) { ed.style.opacity = 0; return; }
  const txt = DIGITA[atual], t0 = EV[atual] + .15, n0 = INICIO[atual];
  const n = n0 + Math.floor(clamp((t - t0) / (passo(atual) * Math.max(1, txt.length - n0))) * (txt.length - n0));
  const fimDig = fimDigita(atual), some = prog(t, fimDig + (window.SEGURA?.[atual] ?? 2.6), .3);
  const continua = n0 > 0 && t < EV[atual] + .3; // continuação: o editor não pisca nem salta
  ed.style.opacity = (1 - some) * (continua ? 1 : prog(t, EV[atual], .15));
  ed.style.transform = continua ? 'none' : `translateY(${(1 - backOut(prog(t, EV[atual], .3))) * -30}px)`;
  edTit.textContent = (window.TITULO_EDITOR || {})[atual] || '';
  ed.className = TIPO[atual] === 'txt' ? 'prosa' : '';
  const piscando = n >= txt.length && Math.floor((t - fimDig) * 2.5) % 2 === 1;
  edT.innerHTML = realce(txt.slice(0, n), TIPO[atual]) + (piscando ? '' : '<span class="cursor"></span>');
}
const digitando = t => DIG.some(ev => t >= EV[ev] && t < fimDigita(ev));

// ---------- HUD: contador, títulos, legenda, carimbo, cartão final ----------
const pecasEl = document.getElementById('pecas'), CONT = T.contador || {};
const tp = document.getElementById('titulo-peca'), tl = document.getElementById('titulo-letra'), tn = document.getElementById('titulo-nome');
function titulos(t) {
  if (CONT.total) { let n = 0; for (const x of TIT) if (x[3] && t >= EV[x[0]]) n++; pecasEl.innerHTML = `${CONT.rotulo || 'PEÇAS'} <b>${n}/${CONT.total}</b>`; }
  else pecasEl.innerHTML = CONT.texto || '';
  pecasEl.style.opacity = 1 - prog(t, EV.fim - .2, .4);
  let at = null; for (const x of TIT) if (t >= EV[x[0]] && t < EV[x[0]] + 3.2) at = x;
  if (!at) { tp.style.opacity = 0; return; }
  const [ev, l, nome] = at, k = backOut(prog(t, EV[ev], .45));
  tl.textContent = l; tn.textContent = nome;
  tl.style.fontSize = l.length > 10 ? (VERT ? '92px' : '108px') : l.length > 3 ? (VERT ? '104px' : '124px') : '';
  tp.style.opacity = prog(t, EV[ev], .1) * (1 - prog(t, EV[ev] + 2.9, .3));
  tp.style.transform = `scale(${.3 + .7 * k}) rotate(${(1 - k) * -6}deg)`;
}
const pal = document.getElementById('palavra');
function legenda(t) {
  let linha = null; for (const L of Object.values(T.linhas)) if (t >= L.s - .05 && t < L.s + L.d + .3) linha = L;
  if (!linha) { pal.style.opacity = 0; return; }
  let p = linha.w[0]; for (const x of linha.w) if (t >= x[1] - .03) p = x;
  pal.textContent = p[0].replace(/[.,!?:…]+$/, '');
  pal.className = p[2] ? 'kw' : '';
  const k = backOut(prog(t, p[1] - .03, .14));
  pal.style.opacity = 1; pal.style.transform = `scale(${.7 + .3 * k})`;
}
const carimbo = document.getElementById('carimbo'), fim = document.getElementById('fim');
if (T.fim) { fim.querySelector('h1').innerHTML = T.fim.h1; fim.querySelector('p').textContent = T.fim.p; }
function finais(t) {
  const kc = backOut(prog(t, EV.carimbo, .35));
  carimbo.style.opacity = prog(t, EV.carimbo, .08) * (1 - prog(t, EV.fim - .3, .3));
  carimbo.style.transform = `rotate(-8deg) scale(${2.2 - 1.2 * kc})`;
  fim.style.opacity = prog(t, EV.fim, .5);
}

// confete do final
const confete = []; { const r = rng(99); const cores = ['#ffd23f', '#3d9bf0', '#f37ea8', '#5ccf86', '#8e6cf0', '#ff9f43'];
  for (let i = 0; i < 70; i++) { const c = caixa(.16, .04, .22, cores[i % cores.length], .02); c.userData.p = new THREE.Vector3((r() - .5) * 14, 9 + r() * 6, (r() - .5) * 9); c.userData.s = .6 + r() * .8; c.userData.r = r() * 6; scene.add(c); confete.push(c); } }
function confetes(t) {
  confete.forEach(c => { const dt = t - EV.final; c.visible = dt > 0 && dt < 7;
    if (c.visible) { const p = c.userData.p; c.position.set(p.x + Math.sin(dt * 2 + c.userData.r) * .4, Math.max(.05, p.y - dt * 2.4 * c.userData.s), p.z); c.rotation.set(dt * 4 + c.userData.r, dt * 3, dt * 2); } });
}

function desenhaQuadro(tt) {
  cena(tt); confetes(tt); camera_em(tt); camera.updateMatrixWorld();
  renderer.render(scene, camera);
  posicionaChips(tt); editor(tt); titulos(tt); legenda(tt); finais(tt);
}

// ---------- pronto para renderizar ----------
async function preparar() {
  await document.fonts.load('900 64px Nunito');
  await document.fonts.load('700 64px Nunito');
  await logoImg.decode();
  const x = letreiroCanvas.getContext('2d');
  x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(0, 0, 1024, 360, 60); x.fill();
  x.strokeStyle = '#2b59c3'; x.lineWidth = 14; x.beginPath(); x.roundRect(7, 7, 1010, 346, 54); x.stroke();
  x.drawImage(logoImg, 82, 51, 860, 258);
  const tx = new THREE.CanvasTexture(letreiroCanvas); tx.colorSpace = THREE.SRGBColorSpace; letreiro.material.map = tx; letreiro.material.needsUpdate = true;
  TEXTOS.forEach(f => f());
  if (typeof aoCarregarFontes === 'function') aoCarregarFontes();
  desenhaQuadro(window.__hfThreeTime || 0);
}
window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady['fullstack'] = preparar();
window.addEventListener('hf-seek', e => desenhaQuadro(e.detail.time));
