// A API peça por peça · Cap 13b · Programa AI
// Mesmo motor do "SOLID peça por peça" (java-avancado, Cap 04): cena 3D de brinquedo + legenda,
// editor e chips. Tudo é função do tempo t (hf-seek): nada de relógio, nada de aleatório sem semente.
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
trocaQuadro('Cap 13 · DTO e validação · Prof. Kelson');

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

// ---------- cenários das vinhetas (T.cenario): o lugar muda, a placa e as peças ficam ----------
const extras = new THREE.Group(); scene.add(extras);
function bloco(w, h, d, cor, x, y, z, r = .08) { const b = caixa(w, h, d, cor, r); b.position.set(x, y, z); extras.add(b); return b; }
function placaParede(txt, w, h, x, y, z, o = {}, rotY = 0) { const m = rotulo(txt, w, h, o); m.position.set(x, y, z); m.rotation.y = rotY; extras.add(m); return m; }
function semSala() { for (const m of [mesa]) m.visible = false; }
function cadeiraEspera(x, z, cor) { bloco(1.1, .2, 1.0, cor, x, 1.0, z, .06); bloco(1.1, 1.1, .18, cor, x, 1.1, z - .45, .06); for (const [a, b] of [[-.45, -.4], [.45, -.4], [-.45, .4], [.45, .4]]) bloco(.1, 1.0, .1, '#8a8f99', x + a, 0, z + b, .03); }
function prateleira(x, z, rotY, cores, seed) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; extras.add(g); const r = rng(seed);
  const fundo = caixa(4.2, 6.2, .9, '#8a8f99', .06); g.add(fundo);
  for (let k = 0; k < 4; k++) {
    const prat = caixa(4.0, .14, .9, '#b9bec7', .03); prat.position.set(0, .4 + k * 1.45, .12); g.add(prat);
    let px = -1.8; while (px < 1.5) { const w = .55 + r() * .4, h = .5 + r() * .5;
      const b = caixa(w, h, .7, cores[Math.floor(r() * cores.length)], .06); b.position.set(px + w / 2, .54 + k * 1.45, .2); g.add(b); px += w + .08; }
  }
}
const CENARIOS = {
  clinica() { // DTO: a recepção da clínica (o formulário entra, o comprovante sai)
    chao.material.map = piso('#e8eef2', '#d6e0e7');
    paredeFundo.material.color.set('#d9eef0'); paredeEsq.material.color.set('#cfe7ea'); scene.background.set('#bfe0e3');
    semSala();
    const balcao = bloco(7, 1.9, 1.6, '#ffffff', -6, 0, -9.2, .12); naFrente(balcao, 'RECEPÇÃO', { y: .6, bg: '#2bb39b', fg: '#ffffff' });
    bloco(7.2, .2, 1.8, '#2bb39b', -6, 1.9, -9.2, .06);
    const cruz = new THREE.Group(); extras.add(cruz); cruz.position.set(7, 6.5, -11.9);
    for (const [w, h] of [[2.2, .7], [.7, 2.2]]) { const c = caixa(w, h, .15, '#2bb39b', .05); c.position.y = -h / 2; cruz.add(c); }
    placaParede('Preencha o formulário · só os campos que existem', 9, 1.0, -4.5, 4.6, -11.9, { bg: '#ffffff', fg: '#1f6f62', raio: 26, escala: .42 });
    for (const x of [6, 7.4, 8.8, 10.2]) cadeiraEspera(x, -7.6, '#5aa9e6');
    letreiro.position.set(-6, 7.7, -11.95); letreiro.scale.setScalar(.7);
    tapete.userData.mesh.material.color.set('#7cc6d6');
    trocaQuadro('Dr. Kelson · atende só com formulário', { bg: '#1f6f62' });
  },
  cantina() { // BigDecimal: o caixa da cantina
    chao.material.map = piso('#f2d7a6', '#e2bf86');
    paredeFundo.material.color.set('#ffe7b8'); paredeEsq.material.color.set('#ffdfa3'); scene.background.set('#f4cf8a');
    semSala();
    const balcao = bloco(9, 1.8, 1.6, '#e2484f', -4.5, 0, -9.4, .12); naFrente(balcao, 'CANTINA DA PROGRAMA AI', { y: .55 });
    const caixaReg = bloco(1.6, 1.1, 1.1, '#3a3f4b', -2.2, 1.8, -9.4, .1); bloco(1.2, .5, .1, '#46f59b', -2.2, 2.6, -8.9, .04);
    placaParede('Bala ......... R$ 0,10', 6.6, .9, -5, 6.6, -11.9, { bg: '#1f232b', fg: '#ffd23f', raio: 18, escala: .5, mono: true });
    placaParede('Chiclete ..... R$ 0,20', 6.6, .9, -5, 5.6, -11.9, { bg: '#1f232b', fg: '#ffd23f', raio: 18, escala: .5, mono: true });
    placaParede('Total ........ R$ 0,30', 6.6, .9, -5, 4.6, -11.9, { bg: '#1f232b', fg: '#46f59b', raio: 18, escala: .5, mono: true });
    letreiro.position.set(6, 6.4, -11.95); letreiro.scale.setScalar(.8);
    for (const [x, z] of [[8, -6], [10.6, -6]]) { bloco(2, .14, 1.4, '#ffffff', x, 1.6, z, .04); bloco(.14, 1.6, .14, '#8a8f99', x, 0, z, .03); }
    tapete.userData.mesh.material.color.set('#f59e4b');
    trocaQuadro('Troco exato ou o Prof. Kelson devolve', { bg: '#7a3b22' });
  },
  fabrica() { // stream: a fábrica com esteira
    chao.material.map = cimento();
    paredeFundo.material.color.set('#c9cfd6'); paredeEsq.material.color.set('#bcc3cb'); scene.background.set('#9aa4ae');
    semSala();
    const faixa = new THREE.Mesh(new THREE.PlaneGeometry(70, .6), new THREE.MeshStandardMaterial({ map: listras() })); faixa.material.map.repeat.set(40, 1); faixa.position.set(0, 1.2, -11.88); extras.add(faixa);
    const grande = bloco(20, .5, 1.6, '#2a2e37', -2, 1.2, -9.3, .1);
    for (let i = 0; i < 9; i++) bloco(.3, 1.2, .3, '#5b6170', -11 + i * 2.3, 0, -9.3, .05);
    const cx = ['#f59e4b', '#3d9bf0', '#5ccf86', '#f37ea8']; for (let i = 0; i < 6; i++) bloco(.8, .8, .8, cx[i % 4], -10 + i * 3.4, 1.7, -9.3, .1);
    placaParede('LINHA DE MONTAGEM · entra produto, sai comprovante', 11, 1.0, -3, 5.4, -11.9, { bg: '#ffd23f', fg: '#1f232b', raio: 20, escala: .42 });
    letreiro.position.set(8, 7.8, -11.95); letreiro.scale.setScalar(.7);
    tapete.userData.mesh.material.color.set('#f2c230');
    trocaQuadro('Supervisor de esteira: Prof. Kelson', { bg: '#1f232b' });
  },
  achados() { // 404: achados e perdidos (caixas que podem vir vazias)
    chao.material.map = carpete('#6c5a8a');
    paredeFundo.material.color.set('#e9e1f5'); paredeEsq.material.color.set('#ded3ee'); scene.background.set('#cbbde3');
    semSala();
    const cx = ['#c98d55', '#b97c45', '#d9a066'];
    prateleira(-9, -11.3, 0, cx, 3); prateleira(-4.4, -11.3, 0, cx, 4); prateleira(-13.3, -6, Math.PI / 2, cx, 5);
    placaParede('ACHADOS E PERDIDOS', 7, 1.2, 5, 7.4, -11.9, { bg: '#e2484f', fg: '#ffffff', raio: 24 });
    placaParede('Pediu um número que não existe? 404.', 8, .9, 5, 6.0, -11.9, { bg: '#ffffff', fg: '#3b2a5a', raio: 20, escala: .45 });
    letreiro.position.set(5, 3.4, -11.95); letreiro.scale.setScalar(.75);
    tapete.userData.mesh.material.color.set('#9f86c9');
    trocaQuadro('Caixa vazia? Fale com o Prof. Kelson', { bg: '#3b2a5a' });
  },
  portaria() { // @Valid: a portaria com catraca
    chao.material.map = piso('#d9d4c9', '#c4beb1');
    paredeFundo.material.color.set('#e7e2d6'); paredeEsq.material.color.set('#ddd7c9'); scene.background.set('#c8c1b2');
    semSala();
    const guarita = bloco(4, 3.2, 2.4, '#3a3f4b', -8, 0, -8.6, .14); bloco(3.2, 1.2, .1, '#9fd6f5', -8, 1.6, -7.35, .04);
    naFrente(guarita, 'PORTARIA', { y: .88, bg: '#ffd23f' });
    for (const x of [-3.5, -1.5]) { bloco(.5, 1.6, .5, '#9aa3ad', x, 0, -9.5, .1); bloco(1.6, .12, .12, '#e2484f', x + .8, 1.3, -9.5, .04); }
    placaParede('Sem nome? Preço negativo? Não entra.', 9, 1.0, 4, 5.8, -11.9, { bg: '#1f232b', fg: '#ffd23f', raio: 20, escala: .45 });
    letreiro.position.set(4, 7.8, -11.95); letreiro.scale.setScalar(.7);
    tapete.userData.mesh.material.color.set('#6f7b8a');
    trocaQuadro('Porteiro: @Valid · supervisão: Prof. Kelson', { bg: '#1f232b' });
  },
  hotel() { // Tratador: a recepção do hotel, com campainha
    chao.material.map = carpete('#8a2f3b');
    paredeFundo.material.color.set('#f5e6c8'); paredeEsq.material.color.set('#efdcb8'); scene.background.set('#d9bf8f');
    semSala();
    const balcao = bloco(8, 1.8, 1.6, '#6e4426', -5, 0, -9.3, .12); bloco(8.2, .18, 1.8, '#e0b44c', -5, 1.8, -9.3, .05);
    naFrente(balcao, 'RECEPÇÃO · TRATADOR DE ERROS', { y: .55, bg: '#e0b44c', fg: '#3a2414' });
    const sino = new THREE.Mesh(new THREE.SphereGeometry(.45, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e0b44c', { metalness: .6, roughness: .3 }));
    sino.position.set(-3, 1.98, -9.0); sino.castShadow = true; extras.add(sino);
    placaParede('Todo “não” sai daqui com o porquê', 8.4, 1.0, 4.5, 5.8, -11.9, { bg: '#3a2414', fg: '#f5e6c8', raio: 20, escala: .45 });
    for (const x of [7.5, 9.5]) { const v = new THREE.Mesh(new THREE.CylinderGeometry(.5, .35, 1.2, 20), mat('#2f6b4f')); v.position.set(x, .6, -10.5); v.castShadow = true; extras.add(v);
      const f = new THREE.Mesh(new THREE.SphereGeometry(.9, 16, 12), mat('#4fb36b')); f.position.set(x, 1.9, -10.5); extras.add(f); }
    letreiro.position.set(4.5, 7.8, -11.95); letreiro.scale.setScalar(.7);
    tapete.userData.mesh.material.color.set('#c9a34a');
    trocaQuadro('Gerente: Prof. Kelson · responde todo “não”', { bg: '#3a2414' });
  },
  arquivo() { // @ManyToOne: o arquivo de fichas
    chao.material.map = texturaMadeira(['#9b7a5a', '#8f6f50', '#a78462', '#94734f']);
    paredeFundo.material.color.set('#dfe7d6'); paredeEsq.material.color.set('#d4dfca'); scene.background.set('#b9c9ab');
    semSala();
    for (const x of [-10, -7.6, -5.2]) { const a = bloco(2.1, 5, 1.6, '#7d8b6a', x, 0, -10.6, .08);
      for (let k = 0; k < 4; k++) { bloco(1.8, 1.0, .1, '#93a37e', x, .3 + k * 1.2, -9.78, .04); bloco(.6, .14, .1, '#d4d9cc', x, .75 + k * 1.2, -9.7, .03); } }
    placaParede('FORNECEDORES · ficha nº 1 = TechDistrib', 9.4, 1.0, 4.4, 6.2, -11.9, { bg: '#ffffff', fg: '#3e5530', raio: 20, escala: .45 });
    placaParede('Teclado → ficha 1 · Mouse → ficha 1 · Monitor → ficha 1', 11, .9, 4.4, 4.9, -11.9, { bg: null, fg: '#3e5530', escala: .42 });
    letreiro.position.set(4.4, 8.2, -11.95); letreiro.scale.setScalar(.7);
    tapete.userData.mesh.material.color.set('#8fae6a');
    trocaQuadro('Arquivista: Prof. Kelson', { bg: '#3e5530' });
  },
};

// ---------- a placa (o servidor da API) ----------
const placa = caixa(10.4, TOP, 7.2, '#22252d', .14); scene.add(placa);
const led = new THREE.MeshStandardMaterial({ color: '#46f59b', emissive: '#46f59b', emissiveIntensity: 1.4 });
const leds = [];
for (let i = 0; i < 11; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.55, .05, .09), led); l.position.set(-4.6 + i * .92, TOP + .01, 3.42); scene.add(l); leds.push(l); }
for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.4, .14, .05), led); l.position.set(-1.6 + i * .8, .25, 3.61); scene.add(l); }

if (T.cenario && CENARIOS[T.cenario]) CENARIOS[T.cenario]();

const pecas = {};
function peca(nome, g, x, z, y = TOP) { g.position.set(x, y, z); g.userData.base = new THREE.Vector3(x, y, z); scene.add(g); pecas[nome] = g; return g; }

// Cap 12: a API com as três camadas no telhado, e o Fornecedor
const api = peca('api', caixa(2.6, 1.45, 1.8, '#3d9bf0', .2), 0, 0); naFrente(api, 'API GESTORPRO');
const ROOF = TOP + 1.45;
const camadas = [['CONTROLLER', '#f7c948'], ['SERVICE', '#f37ea8'], ['REPOSITORY', '#5ccf86']].map(([n, c], i) => {
  const g = peca('c' + i, caixa(.78, .78, .78, c, .14), -.85 + i * .85, 0, ROOF); naFrente(g, n, { escala: .5 }); return g; });
const forn = peca('forn', caixa(1.5, 1.1, 1.3, '#8e6cf0', .16), 3.85, -.2); naFrente(forn, 'TECHDISTRIB', { escala: .55 });

// produtos: teclado (que vira mouse no Cap 12), mouse (id 2) e monitor
const tec = peca('tec', caixa(1.1, .75, .8, '#f59e4b', .12), -3.9, -.75);
const tecNome = naFrente(tec, 'TECLADO'), tecMouse = naFrente(tec, 'MOUSE');
const corTec = new THREE.Color('#f59e4b'), corInvadido = new THREE.Color('#5ccf86');
const mouse = peca('mouse', caixa(1.1, .75, .8, '#5ccf86', .12), -3.9, .35); naFrente(mouse, 'MOUSE');
const moni = peca('moni', caixa(1.1, .75, .8, '#44b3c2', .12), -3.9, 1.45); naFrente(moni, 'MONITOR');

// DTO: o JSON que chega, o formulário e o comprovante
const envelope = caixa(1.1, .12, .75, '#ffffff', .04); scene.add(envelope); noTopo(envelope, '{ "id": 1 }', { bg: null, fg: '#1f232b', mono: true, escala: .5 });
const envelope2 = caixa(1.1, .12, .75, '#ffffff', .04); scene.add(envelope2); noTopo(envelope2, '{ "id": 1 }', { bg: null, fg: '#1f232b', mono: true, escala: .5 });
const idCubo = caixa(.36, .36, .36, '#e2484f', .08); scene.add(idCubo); naFrente(idCubo, 'id', { bg: null, fg: '#ffffff' });
function folha(cor, titulo, linhas) {
  const g = caixa(1.15, 1.45, .1, cor, .05); naFrente(g, titulo, { y: .84, escala: .55 });
  for (let i = 0; i < linhas; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.8, .05, .02), mat('#9aa3b5')); l.position.set(0, .95 - i * .2, .06); g.add(l); }
  return g;
}
const form = peca('form', folha('#eaf7ef', 'FORMULÁRIO', 4), -2.35, 2.7);
{ const clip = caixa(.42, .16, .14, '#5b6170', .04); clip.position.set(0, 1.42, 0); form.add(clip); }
const comp = peca('comp', folha('#fff3c2', 'COMPROVANTE', 6), -.95, 2.7);

// BigDecimal: a pilha de moedas
const moedas = new THREE.Group(); scene.add(moedas); moedas.position.set(3.7, TOP, 2.45);
const moeda = []; for (let i = 0; i < 4; i++) { const m = cilindro(.42, .14, mat('#f2c230', { metalness: .45, roughness: .35 })); moedas.add(m); moeda.push(m); }
const placaBig = rotulo('BigDecimal', 1.4, .42, { bg: '#1f232b', fg: '#ffd23f', raio: 22 }); placaBig.position.set(0, 1.25, 0); moedas.add(placaBig);
const farelos = []; { const r = rng(31); for (let i = 0; i < 12; i++) { const f = caixa(.09, .09, .09, '#f2c230', .02); f.userData.v = new THREE.Vector3((r() - .5) * 2.2, 1.5 + r() * 2, (r() - .5) * 2.2); scene.add(f); farelos.push(f); } }

// stream: a esteira (entra produto, sai comprovante)
const belt = peca('belt', caixa(3.9, .22, .95, '#2a2e37', .08), -2.85, -2.55);
for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(.06, .02, .9), mat('#5b6170')); r.position.set(-1.85 + i * .46, .225, 0); belt.add(r); }
const arcoMap = peca('arcoMap', new THREE.Group(), -2.85, -2.55);
{ for (const x of [-.5, .5]) { const p = caixa(.16, 1.2, .16, '#ff9f43', .05); p.position.x = x; arcoMap.add(p); }
  const v = caixa(1.2, .38, .2, '#ff9f43', .08); v.position.y = 1.15; arcoMap.add(v); const r = naFrente(v, 'map', { bg: null, fg: '#1f232b', escala: .7, mono: true }); }
const cxLista = peca('cxLista', caixa(.95, .5, .95, '#c98d55', .06), -.4, -2.55); naFrente(cxLista, 'toList', { mono: true, escala: .5 });
const itens = [['#f59e4b'], ['#5ccf86'], ['#44b3c2']].map(([c]) => { const g = caixa(.5, .5, .5, c, .1); scene.add(g); return g; });
const cartoes = itens.map(() => { const g = caixa(.62, .08, .44, '#fff3c2', .03); scene.add(g); return g; });

// 404: a caixa de presente (o Optional) e a placa
const presente = peca('presente', caixa(.95, .8, .95, '#e2484f', .08), 1.15, -2.55);
for (const [w, d] of [[.16, .97], [.97, .16]]) { const f = caixa(w, .82, d, '#ffd23f', .03); presente.add(f); }
const tampa = caixa(1.05, .22, 1.05, '#c93a44', .06); scene.add(tampa);
{ for (const [w, d] of [[.17, 1.07], [1.07, .17]]) { const f = caixa(w, .23, d, '#ffd23f', .03); tampa.add(f); } }
const placa404 = peca('placa404', new THREE.Group(), 2.2, -2.95);
{ const poste = caixa(.12, 1.3, .12, '#8a8f99', .04); placa404.add(poste); const p = rotulo('404', 1.1, .6, { bg: '#e2484f', fg: '#ffffff', raio: 30 }); p.position.set(0, 1.55, .08); placa404.add(p); }

// @Valid: o portal na entrada e o cartão sem nome
const portal = peca('portal', new THREE.Group(), 1.35, 2.7);
{ for (const x of [-.75, .75]) { const p = caixa(.26, 1.75, .3, '#ff9f43', .08); p.position.x = x; portal.add(p); }
  const v = caixa(1.85, .42, .34, '#1f232b', .1); v.position.y = 1.7; portal.add(v); naFrente(v, '@Valid', { bg: null, fg: '#ffd23f', escala: .72, mono: true }); }
const vazio1 = caixa(.8, .5, .08, '#d9dde4', .04); scene.add(vazio1); naFrente(vazio1, 'nome: ""', { bg: null, fg: '#c42235', mono: true, escala: .5 });
const vazio2 = caixa(.8, .5, .08, '#d9dde4', .04); scene.add(vazio2); naFrente(vazio2, 'nome: ""', { bg: null, fg: '#c42235', mono: true, escala: .5 });

// Tratador: o balcão com a campainha
const balcaoT = peca('balcaoT', caixa(1.6, .8, .85, '#a06a3e', .1), 3.55, -2.55); naFrente(balcaoT, 'TRATADOR', { escala: .55 });
const sinoT = new THREE.Mesh(new THREE.SphereGeometry(.28, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e0b44c', { metalness: .6, roughness: .3 }));
sinoT.castShadow = true; sinoT.position.set(.2, .8, 0); balcaoT.add(sinoT);
const caboTrat = tubo([[1.35, TOP + 2.1, 2.5], [2.6, TOP + 2.6, 0], [3.55, TOP + 1.3, -2.3]], '#ff4d5e', .05);

// @ManyToOne: os cabos de cada produto até a ficha do fornecedor
const cabos = [tec, mouse, moni].map((p, i) => tubo([[-3.9, TOP + .8, p.userData.base.z], [-1.5, TOP + 3.0 - i * .25, p.userData.base.z * .6], [2.0, TOP + 2.6 - i * .2, -.1], [3.6, TOP + 1.15, -.2]], '#8e6cf0', .06));

// confete do final
const confete = []; { const r = rng(99); const cores = ['#ffd23f', '#3d9bf0', '#f37ea8', '#5ccf86', '#8e6cf0', '#ff9f43'];
  for (let i = 0; i < 70; i++) { const c = caixa(.16, .04, .22, cores[i % cores.length], .02); c.userData.p = new THREE.Vector3((r() - .5) * 14, 9 + r() * 6, (r() - .5) * 9); c.userData.s = .6 + r() * .8; c.userData.r = r() * 6; scene.add(c); confete.push(c); } }

// ---------- chips (rótulos HTML presos a pontos 3D) ----------
const camada = document.getElementById('rotulos');
const chips = [];
function chip(txt, cls, ancora, de, ate) {
  const el = document.createElement('div'); el.className = 'chip ' + (cls || ''); el.innerHTML = txt; camada.append(el);
  chips.push({ el, ancora, de, ate }); return el;
}
const sobre = (g, dy = .4) => () => { const v = new THREE.Vector3(); g.getWorldPosition(v); v.y += (g.userData.h || 1) * g.scale.y + dy; return v; };
const ponto = (x, y, z) => () => new THREE.Vector3(x, y, z);
chip('o JSON vira a entidade', '', sobre(api, 1.0), EV.cap12 + .4, EV.json - .2);
chip('TECLADO SUMIU!', 'ruim', sobre(tec, .25), EV.sobrescreve + .1, EV.typeDTO + .3);
chip('sem vaga para id', '', sobre(form, .2), EV.formulario + .5, EV.idFora);
chip('id + criadoEm', 'amarelo', sobre(comp, .2), EV.comprovante + .4, EV.idFora);
chip('id: ignorado', 'ruim', () => { const v = new THREE.Vector3(); idCubo.getWorldPosition(v); v.y += .6; return v; }, EV.idFora + .5, EV.idFora + 2.3);
chip('MOUSE · id 2', 'amarelo', sobre(mouse, .2), EV.idFora + .9, EV.double - .3);
chip('0.30000000000000004', 'ruim', ponto(3.7, TOP + 1.6, 2.45), EV.quebrado, EV.moeda);
chip('R$ 0,30', 'amarelo', ponto(3.7, TOP + 2.0, 2.45), EV.moeda + .5, EV.lista - .3);
chip('List&lt;Produto&gt;', '', ponto(-4.5, TOP + 1.0, -2.55), EV.lista + .3, EV.esteira + 1.6);
chip('List&lt;ProdutoResponseDTO&gt;', 'amarelo', ponto(-.4, TOP + 1.2, -2.55), EV.esteira + 3.2, EV.pede - .3);
chip('GET /produtos/99999', '', ponto(1.15, TOP + 1.9, -2.55), EV.pede + .2, EV.vazio);
chip('200 · null ?!', 'ruim', ponto(1.15, TOP + 1.9, -2.55), EV.vazio + .1, EV.typeFalha - .1);
chip('404 Not Found', 'amarelo', sobre(placa404, .9), EV.placa404 + .4, EV.branco - .3);
chip('gravou nome ""', 'ruim', sobre(api, 1.0), EV.gravou, EV.porta);
chip('400 Bad Request', 'ruim', ponto(1.35, TOP + 2.6, 2.7), EV.barrado + .3, EV.mudo - .1);
chip('400 · motivo?', 'ruim', ponto(1.35, TOP + 2.6, 2.7), EV.mudo, EV.motivo);
chip('400<b>nome: O nome é obrigatório</b>', 'nota', sobre(balcaoT, .7), EV.motivo + .2, EV.semDono - .3);
chip('vem de quem?', 'ruim', sobre(tec, .25), EV.semDono, EV.cabos + .6);
chip('fornecedor_id = 1', 'amarelo', sobre(forn, .3), EV.fk, EV.final - .3);

const tmp = new THREE.Vector3();
function posicionaChips(t) {
  // enquanto o nome de uma peça está na tela, os chips saem do caminho
  let titulo = 0; for (const [ev] of TIT) titulo = Math.max(titulo, t >= EV[ev] - .1 && t < EV[ev] + 3.2 ? 1 - prog(t, EV[ev] + 2.9, .3) : 0);
  for (const c of chips) {
    const vis = t >= c.de && t < c.ate && c.de > -50; // chip de peça anterior (vinheta) não volta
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
  if (alvo === 'mesa') TIROS.push({ t0, alvo: new THREE.Vector3(-7.2, 3.3, -9.2), pos: new THREE.Vector3(-3.6, 6.2, -2.2).add(VERT ? new THREE.Vector3(.5, .6, 1.4) : new THREE.Vector3()) });
  else TIROS.push(tiro(t0, alvo, dist, dir ? new THREE.Vector3(...dir).normalize() : DIR));
}
const pA = new THREE.Vector3(), pB = new THREE.Vector3(), aA = new THREE.Vector3(), aB = new THREE.Vector3();
function poseDe(i, t, pos, alvo) { // pequena deriva dentro de cada tiro
  const s = TIROS[i], dt = t - s.t0, ang = dt * .018;
  const off = s.pos.clone().sub(s.alvo); off.applyAxisAngle(new THREE.Vector3(0, 1, 0), ang).multiplyScalar(1 - Math.min(dt, 12) * .006);
  alvo.copy(s.alvo); pos.copy(s.alvo).add(off);
}
function camera_em(t) {
  let i = 0; while (i + 1 < TIROS.length && t >= TIROS[i + 1].t0) i++;
  poseDe(i, t, pA, aA);
  const k = i > 0 ? inOut(prog(t, TIROS[i].t0, 1.1)) : 1;
  if (k < 1) { poseDe(i - 1, t, pB, aB); pA.lerpVectors(pB, pA, k); aA.lerpVectors(aB, aA, k); }
  camera.position.copy(pA); camera.lookAt(aA);
}

// ---------- HUD ----------
const ed = document.getElementById('editor'), edT = document.getElementById('editor-texto'), edTit = document.getElementById('editor-titulo');
const DIG = [['cap12', 'IntelliJ · o Cap 12'], ['typeDTO', 'IntelliJ · você digita'], ['typeBig', 'IntelliJ · você digita'], ['typeStream', 'IntelliJ · você digita'],
  ['typeFalha', 'IntelliJ · você digita'], ['typeValid', 'IntelliJ · você digita'], ['typeTrat', 'IntelliJ · você digita'], ['typeMany', 'IntelliJ · você digita']];
const KWJ = /(@\w+)|\b(class|record|public|private|new)\b/g;
const PASSO = .045;
function editor(t) {
  let atual = null; for (const [ev, tit] of DIG) if (t >= EV[ev]) atual = [ev, tit];
  if (!atual) { ed.style.opacity = 0; return; }
  const [ev, tit] = atual, txt = window.DIGITA[ev], t0 = EV[ev] + .15;
  const n = Math.floor(clamp((t - t0) / (PASSO * txt.length)) * txt.length);
  const fimDig = t0 + PASSO * txt.length, some = prog(t, fimDig + (window.SEGURA?.[ev] ?? 2.6), .3);
  ed.style.opacity = (1 - some) * prog(t, EV[ev], .15);
  ed.style.transform = `translateY(${(1 - backOut(prog(t, EV[ev], .3))) * -30}px)`;
  edTit.textContent = tit;
  const vis = txt.slice(0, n).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(KWJ, (m, a) => `<span class="${a ? 'an' : 'kw'}">${m}</span>`)
    .replace(/\(\) -&gt;/g, '<span class="seta">() -&gt;</span>');
  const piscando = n >= txt.length && Math.floor((t - fimDig) * 2.5) % 2 === 1;
  edT.innerHTML = vis + (piscando ? '' : '<span class="cursor"></span>');
}
const pecasN = document.getElementById('pecas-n');
const TIT = [['tituloDTO', 'DTO', 'FORMULÁRIO E COMPROVANTE'], ['tituloBig', 'BigDecimal', 'DINHEIRO EXATO'], ['tituloStream', 'STREAM', 'A ESTEIRA'],
  ['titulo404', '404', 'NÃO EXISTE É NÃO EXISTE'], ['tituloValid', '@Valid', 'O SEGURANÇA DA PORTA'], ['tituloTrat', 'TRATADOR', 'O “NÃO” COM O PORQUÊ'],
  ['tituloMany', '@ManyToOne', 'FICHA QUE APONTA PARA FICHA'], ['final', 'PARABÉNS!', 'API PROFISSIONAL']];
const tp = document.getElementById('titulo-peca'), tl = document.getElementById('titulo-letra'), tn = document.getElementById('titulo-nome');
function titulos(t) {
  let n = 0; for (const [ev] of TIT.slice(0, 7)) if (t >= EV[ev]) n++;
  pecasN.textContent = `${n}/7`;
  let ativo = null; for (const x of TIT) if (t >= EV[x[0]] && t < EV[x[0]] + 3.2) ativo = x;
  if (!ativo) { tp.style.opacity = 0; return; }
  const [ev, l, nome] = ativo, k = backOut(prog(t, EV[ev], .45));
  tl.textContent = l; tn.textContent = nome; tl.style.fontSize = l.length > 3 ? (VERT ? '104px' : '124px') : '';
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

// ---------- a cena no tempo t ----------
const voo = (obj, de, para, k, altura) => { obj.position.lerpVectors(de, para, inOut(k)); obj.position.y += Math.sin(clamp(k) * Math.PI) * altura; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function cena(t) {
  // você digitando; susto quando o Beto reclama
  const digitando = DIG.some(([ev]) => t >= EV[ev] && t < EV[ev] + .15 + PASSO * window.DIGITA[ev].length);
  const dig = digitando ? Math.sin(t * 22) * .05 : 0;
  voce.userData.bracos.forEach((b, i) => { b.rotation.x = -1.1 + (i ? dig : -dig); b.position.z = .35; });
  const susto = t >= EV.beto && t < EV.beto + 1.2 ? Math.sin((t - EV.beto) * 18) * .25 * (1 - prog(t, EV.beto, 1.2)) : 0;
  voce.userData.cabeca.forEach(c => { c.rotation.z = susto; });
  voce.position.y = t >= EV.beto ? Math.max(0, Math.sin(prog(t, EV.beto, .5) * Math.PI) * .5) : 0;
  leds.forEach((l, i) => { l.material.emissiveIntensity = 1.1 + .4 * Math.sin(t * 3 + i * .7); });

  // Cap 12: a API, as camadas, o fornecedor e o teclado
  escala(api, pop(t, EV.abre, .5));
  camadas.forEach((c, i) => { const t0 = EV.abre + .35 + i * .22; c.visible = t >= t0; c.position.copy(c.userData.base); c.position.y += queda(t, t0); });
  escala(forn, pop(t, EV.abre + 1.0, .45));
  tec.visible = t >= EV.abre + 1.3; tec.position.copy(tec.userData.base); tec.position.y += queda(t, EV.abre + 1.3); tec.rotation.set(0, 0, 0);

  // DTO · Cap 12: o JSON com id cai em cima do teclado e ele vira mouse
  const invadido = t >= EV.sobrescreve && t < EV.typeDTO;
  envelope.visible = t >= EV.json && t < EV.sobrescreve + .15;
  if (envelope.visible) voo(envelope, V(-9, 4, 4), V(-3.9, TOP + .8, -.75), prog(t, EV.json, Math.max(.6, EV.sobrescreve - EV.json)), 1.6);
  tecNome.visible = !invadido; tecMouse.visible = invadido;
  tec.userData.mesh.material.color.copy(corTec).lerp(corInvadido, invadido ? prog(t, EV.sobrescreve, .2) : 0);
  if (invadido) { tec.position.x += Math.sin(t * 40) * .04 * (1 - prog(t, EV.sobrescreve, 1)); tec.scale.setScalar(1 + .12 * Math.sin(prog(t, EV.sobrescreve, .3) * Math.PI)); }
  else tec.scale.setScalar(1);
  // DTO · Cap 13: formulário, comprovante e o id barrado
  escala(form, pop(t, EV.formulario, .45));
  escala(comp, pop(t, EV.comprovante, .45));
  envelope2.visible = t >= EV.idFora - .6 && t < EV.idFora + .2;
  if (envelope2.visible) voo(envelope2, V(-9, 4, 5), V(-2.35, TOP + 1.0, 3.1), prog(t, EV.idFora - .6, .8), 1.4);
  idCubo.visible = t >= EV.idFora && t < EV.idFora + 2.4;
  if (idCubo.visible) { const dt = t - EV.idFora; idCubo.position.set(-2.35 - dt * 1.6, Math.max(0, TOP + 1.1 + 3.2 * dt - 4.9 * dt * dt), 3.2 + dt * 1.1); idCubo.rotation.set(dt * 6, dt * 4, 0); }
  mouse.visible = t >= EV.idFora + 1.0; mouse.position.copy(mouse.userData.base); mouse.position.y += queda(t, EV.idFora + 1.0);

  // BigDecimal: moedas tortas em double, alinhadas em BigDecimal
  moedas.visible = t >= EV.double;
  const torto = t >= EV.double && t < EV.moeda;
  moeda.forEach((m, i) => { const t0 = EV.double + i * .18; m.visible = t >= t0;
    m.position.set(torto ? Math.sin(i * 2.1) * .14 : 0, .15 * i + queda(t, t0, .5), torto ? Math.cos(i * 1.7) * .12 : 0);
    m.rotation.set(torto ? .12 * Math.sin(i * 3) : 0, 0, torto ? .1 * Math.cos(i * 2) : 0); });
  if (t >= EV.moeda) moedas.position.y = TOP + Math.abs(Math.sin(prog(t, EV.moeda, .6) * Math.PI)) * .5; else moedas.position.y = TOP;
  placaBig.visible = t >= EV.moeda; placaBig.scale.setScalar(Math.max(.001, pop(t, EV.moeda, .4)));
  farelos.forEach(f => { const dt = t - EV.quebrado; f.visible = torto && dt > 0 && dt < 1.6;
    if (f.visible) { const v = f.userData.v; f.position.set(3.7 + v.x * dt, Math.max(TOP, TOP + .8 + v.y * dt - 4.9 * dt * dt), 2.45 + v.z * dt); f.rotation.set(dt * 7, dt * 5, 0); } });

  // stream: a esteira
  escala(belt, pop(t, EV.lista, .4)); escala(cxLista, pop(t, EV.lista + .3, .4));
  moni.visible = t >= EV.lista + .2; moni.position.copy(moni.userData.base); moni.position.y += queda(t, EV.lista + .2);
  escala(arcoMap, pop(t, EV.typeStream + .4, .45));
  // cada produto espera na pilha, anda pela esteira, passa pelo map e cai na caixa do toList como comprovante
  const T0 = i => EV.esteira + i * .75;
  itens.forEach((it, i) => {
    const k = prog(t, T0(i), 1.6), antes = t < EV.lista + .5;
    const x = -4.5 + 4.1 * inOut(k), y = TOP + .22, transformou = t >= T0(i) && x > -2.85;
    const sairam = [0, 1, 2].filter(j => j < i && t >= T0(j)).length;
    it.visible = !antes && !transformou;
    if (t < T0(i)) it.position.set(-4.5, y + (i - sairam) * .52 + queda(t, EV.lista + .5 + i * .2, .5) * .5, -2.55);
    else it.position.set(x, y, -2.55);
    it.rotation.y = t >= T0(i) ? k * Math.PI : 0;
    const c = cartoes[i]; c.visible = transformou && !antes;
    if (c.visible) { if (k < 1) c.position.set(x, y + .05, -2.55); else c.position.set(-.4, TOP + .52 + i * .09, -2.55); c.rotation.y = k < 1 ? k * Math.PI : 0; }
  });

  // 404: a caixa vem vazia, a placa sobe
  escala(presente, pop(t, EV.pede, .45));
  tampa.visible = presente.visible;
  const abre = prog(t, EV.vazio, .5);
  tampa.position.set(1.15, TOP + .8 + abre * 1.3, -2.55 + abre * .2); tampa.rotation.set(-abre * .6, 0, abre * .3);
  escala(placa404, pop(t, EV.placa404, .45));
  if (t >= EV.placa404 && t < EV.placa404 + .8) placa404.rotation.z = Math.sin((t - EV.placa404) * 25) * .08 * (1 - prog(t, EV.placa404, .8)); else placa404.rotation.z = 0;

  // @Valid: o cartão sem nome entra direto (Cap 12) e depois é barrado na porta
  vazio1.visible = t >= EV.branco && t < EV.gravou + .5;
  if (vazio1.visible) { const k = prog(t, EV.branco, Math.max(.8, EV.gravou - EV.branco)); vazio1.position.set(1.35 - 1.35 * inOut(k), TOP + .25, 6 - 6 * inOut(k)); vazio1.scale.setScalar(Math.max(.001, 1 - prog(t, EV.gravou, .45))); }
  escala(portal, pop(t, EV.porta, .5));
  vazio2.visible = t >= EV.barrado - .7 && t < EV.barrado + 1.4;
  if (vazio2.visible) {
    if (t < EV.barrado) { const k = prog(t, EV.barrado - .7, .7); vazio2.position.set(1.35, TOP + .25, 6.4 - 3.3 * k); vazio2.rotation.set(0, 0, 0); }
    else { const dt = t - EV.barrado; vazio2.position.set(1.35 + dt * .8, Math.max(TOP, TOP + .25 + 2.6 * dt - 4.9 * dt * dt), 3.1 + dt * 3.2); vazio2.rotation.set(dt * 5, 0, dt * 3); }
  }
  if (t >= EV.barrado && t < EV.barrado + .6) portal.rotation.z = Math.sin((t - EV.barrado) * 30) * .05 * (1 - prog(t, EV.barrado, .6)); else portal.rotation.z = 0;

  // Tratador: balcão, campainha e o recado
  escala(balcaoT, pop(t, EV.sino, .45));
  desenha(caboTrat, prog(t, EV.motivo - .5, .5) * (t < EV.semDono ? 1 : 0));
  sinoT.position.y = .8 + (t >= EV.motivo ? Math.abs(Math.sin((t - EV.motivo) * 14)) * .18 * (1 - prog(t, EV.motivo, 1)) : 0);

  // @ManyToOne: cada produto ganha um cabo até o fornecedor
  cabos.forEach((c, i) => desenha(c, prog(t, EV.cabos + i * .35, .6)));
  if (t >= EV.fk && t < EV.fk + .7) forn.position.y = TOP + Math.abs(Math.sin(prog(t, EV.fk, .7) * Math.PI)) * .4; else forn.position.y = TOP;

  // final: confete
  confete.forEach(c => { const dt = t - EV.final; c.visible = dt > 0 && dt < 7;
    if (c.visible) { const p = c.userData.p; c.position.set(p.x + Math.sin(dt * 2 + c.userData.r) * .4, Math.max(.05, p.y - dt * 2.4 * c.userData.s), p.z); c.rotation.set(dt * 4 + c.userData.r, dt * 3, dt * 2); } });
}

function desenhaQuadro(t) {
  cena(t); camera_em(t); camera.updateMatrixWorld();
  renderer.render(scene, camera);
  posicionaChips(t); editor(t); titulos(t); legenda(t); finais(t);
}

// ---------- pronto para renderizar ----------
async function preparar() {
  await document.fonts.load('900 64px Nunito');
  await logoImg.decode();
  const x = letreiroCanvas.getContext('2d');
  // placa branca com o logo nas cores originais (o "AI" tem letras vazadas; pintar de branco apagava tudo)
  x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(0, 0, 1024, 360, 60); x.fill();
  x.strokeStyle = '#2b59c3'; x.lineWidth = 14; x.beginPath(); x.roundRect(7, 7, 1010, 346, 54); x.stroke();
  x.drawImage(logoImg, 82, 51, 860, 258);
  const tx = new THREE.CanvasTexture(letreiroCanvas); tx.colorSpace = THREE.SRGBColorSpace; letreiro.material.map = tx; letreiro.material.needsUpdate = true;
  TEXTOS.forEach(f => f()); // as etiquetas nasceram antes da fonte: redesenha com a Nunito
  desenhaQuadro(window.__hfThreeTime || 0);
}
window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady['api-pecas'] = preparar();
window.addEventListener('hf-seek', e => desenhaQuadro(e.detail.time));
