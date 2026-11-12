// A API ganha portaria · Cap 14 · Programa AI
// Montado a partir do motor do Cap 13b (renderer, sala, fábrica de peças) + scripts/cena-cap14.js.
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
trocaQuadro('Cap 14 · Segurança e JWT · Prof. Kelson');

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
function semSala() { mesa.visible = false; }
const CENARIOS = {
  predio() { // 401 × 403: o saguão do prédio, com catracas e guarita
    chao.material.map = piso('#d7dbe0', '#c3c8cf');
    paredeFundo.material.color.set('#e4e8ee'); paredeEsq.material.color.set('#d8dee6'); scene.background.set('#b8c2cf');
    semSala();
    const guarita = bloco(4, 2.4, 2.2, '#3a3f4b', -8.5, 0, -8.6, .14); naFrente(guarita, 'IDENTIFIQUE-SE', { y: .7, bg: '#ffd23f' });
    for (const x of [-3.6, -1.6, .4]) { bloco(.5, 1.5, .5, '#9aa3ad', x, 0, -9.6, .1); bloco(1.5, .12, .12, '#e2484f', x + .75, 1.2, -9.6, .04); }
    placaParede('1º quem é você?  ·  2º o que você pode?', 10, 1.0, 3.6, 5.8, -11.9, { bg: '#1f232b', fg: '#ffd23f', raio: 20, escala: .42 });
    letreiro.position.set(1.2, 7.8, -11.95); letreiro.scale.setScalar(.7);
    tapete.userData.mesh.material.color.set('#5c7fa3');
    trocaQuadro('Portaria: crachás conferidos pelo Prof. Kelson', { bg: '#1f232b' });
  },
  cozinha() { // hash: a cozinha do moedor
    chao.material.map = piso('#f4f1ea', '#d9534f', 10);
    paredeFundo.material.color.set('#e9f3f1'); paredeEsq.material.color.set('#dcebe8'); scene.background.set('#bfdcd6');
    semSala();
    const balcao = bloco(9, 1.8, 1.6, '#ffffff', -4.5, 0, -9.4, .1); bloco(9.2, .16, 1.8, '#9aa3ad', -4.5, 1.8, -9.4, .04);
    naFrente(balcao, 'COZINHA DA PROGRAMA AI', { y: .55, bg: '#d9534f', fg: '#ffffff' });
    for (const [x, c] of [[-7.5, '#3a3f4b'], [-5.6, '#d9534f'], [-3.7, '#3a3f4b']]) { const p = cilindro(.55, .7, c); p.position.set(x, 1.96, -9.4); extras.add(p); }
    placaParede('Entra senha, sai hash. Não tem volta.', 9, 1.0, 4.4, 5.8, -11.9, { bg: '#ffffff', fg: '#7a2b28', raio: 20, escala: .45 });
    letreiro.position.set(2.4, 7.8, -11.95); letreiro.scale.setScalar(.7);
    tapete.userData.mesh.material.color.set('#e9a23b');
    trocaQuadro('Chef Kelson: senha não se guarda', { bg: '#7a2b28' });
  },
  grafica() { // JWT: a gráfica de crachás
    chao.material.map = cimento();
    paredeFundo.material.color.set('#eae6f5'); paredeEsq.material.color.set('#dfd9ef'); scene.background.set('#c4bbe0');
    semSala();
    const prensa = bloco(4.4, 2.6, 2.0, '#3d9bf0', -7.6, 0, -9.2, .16); naFrente(prensa, 'CRACHÁS', { y: .7, bg: '#ffffff', fg: '#1f4f8a' });
    const cores = ['#ffb4a3', '#d4b8ff', '#8ddcf0'];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) placaParede(['CAIO', 'MARINA', 'ANA', 'BETO'][i] + ' · ' + ['VENDEDOR', 'ADMIN', 'VENDEDOR', 'VENDEDOR'][i], 2.2, .9, -1.8 + i * 2.6, 6.6 - j * 1.25, -11.9, { bg: cores[j], fg: '#1f232b', raio: 18, escala: .32 });
    placaParede('Impresso e selado aqui', 6.4, .9, 2.1, 2.9, -11.9, { bg: '#1f232b', fg: '#ffd23f', raio: 18, escala: .45 });
    letreiro.position.set(-7.6, 6.4, -11.95); letreiro.scale.setScalar(.6);
    tapete.userData.mesh.material.color.set('#8e6cf0');
    trocaQuadro('Selo oficial do Prof. Kelson', { bg: '#3b2a5a' });
  },
  rh() { // cargos: o RH com o organograma
    chao.material.map = carpete('#46607a');
    paredeFundo.material.color.set('#f1ece2'); paredeEsq.material.color.set('#e7e0d2'); scene.background.set('#cfc5b2');
    semSala();
    const org = [['MARINA · ADMIN', 0, 7.4, '#ffd23f'], ['CAIO · VENDEDOR', -3.2, 5.6, '#ffffff'], ['BETO · VENDEDOR', 0, 5.6, '#ffffff'], ['ANA · VENDEDOR', 3.2, 5.6, '#ffffff']];
    for (const [txt, x, y, bg] of org) placaParede(txt, 2.8, .8, x - 1, y, -11.9, { bg, fg: '#1f232b', raio: 16, escala: .36 });
    bloco(6.4, .08, .05, '#6b6f78', -1, 6.5, -11.92, .01); for (const x of [-4.2, -1, 2.2]) bloco(.08, .7, .05, '#6b6f78', x, 5.95, -11.92, .01);
    for (const x of [-8.5, -5.5]) { bloco(2.4, .14, 1.3, '#c98d55', x, 1.6, -9.6, .04); bloco(.14, 1.6, .14, '#8a8f99', x, 0, -9.6, .03); }
    placaParede('Cargo novo? Crachá novo.', 7, .9, 5.4, 3.6, -11.9, { bg: '#2f5d4f', fg: '#ffffff', raio: 18, escala: .45 });
    letreiro.position.set(5.4, 5.6, -11.95); letreiro.scale.setScalar(.6);
    tapete.userData.mesh.material.color.set('#7fa2c4');
    trocaQuadro('RH · cargos assinados pelo Prof. Kelson', { bg: '#2f5d4f' });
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
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function adesivo(g, txt, w, h, x, z, o = {}) { // etiqueta deitada no topo de uma peça, fora do centro
  const r = rotulo(txt, w, h, o); r.rotation.x = -Math.PI / 2; r.position.set(x, g.userData.h + .005, z); g.add(r); return r;
}

// Cap 13: a API com as três camadas, e o teclado que vai sumir
const API_Z = -1.6;
const api = peca('api', caixa(2.6, 1.45, 1.8, '#3d9bf0', .2), 0, API_Z); naFrente(api, 'API GESTORPRO');
const ROOF = TOP + 1.45;
const camadas = [['CONTROLLER', '#f7c948'], ['SERVICE', '#f37ea8'], ['REPOSITORY', '#5ccf86']].map(([n, c], i) => {
  const g = peca('c' + i, caixa(.78, .78, .78, c, .14), -.85 + i * .85, API_Z, ROOF); naFrente(g, n, { escala: .5 }); return g; });
const tec = peca('tec', caixa(1.1, .75, .8, '#f59e4b', .12), 3.6, -2.45); naFrente(tec, 'TECLADO');

// pedidos que chegam (envelopes) e o crachá que viaja com eles
function envelope(txt) { const g = caixa(1.25, .12, .8, '#ffffff', .04); noTopo(g, txt, { bg: null, fg: '#1f232b', mono: true, escala: .42 }); scene.add(g); return g; }
const envPedido = envelope('DELETE /produtos/1');
function miniCracha(cargo, cor) { const g = caixa(.62, .05, .4, cor, .03); noTopo(g, cargo, { bg: null, fg: '#1f232b', escala: .5 }); return g; }

// Peça 1 · a recepção
const recep = peca('recep', caixa(2.2, .95, 1.0, '#2bb39b', .14), -3.3, 2.45); naFrente(recep, 'RECEPÇÃO /auth', { escala: .5 });
const sinoR = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e0b44c', { metalness: .6, roughness: .3 }));
sinoR.castShadow = true; sinoR.position.set(.6, .95, 0); recep.add(sinoR);
const ficha = caixa(.9, .05, .55, '#ffffff', .03); noTopo(ficha, 'caio@gestorpro.com', { bg: null, fg: '#1f6f62', mono: true, escala: .4 }); scene.add(ficha);
const papelSenha = caixa(1.15, .7, .06, '#fffdf4', .03); naFrente(papelSenha, 'senha: caio123', { bg: null, fg: '#c42235', mono: true, escala: .5 }); scene.add(papelSenha);

// Peça 2 · o moedor (BCrypt)
const MOE = V(-3.9, TOP, -.35);
const moedor = peca('moedor', new THREE.Group(), MOE.x, MOE.z);
{ const corpo = caixa(1.3, 1.0, 1.1, '#8a8f99', .14); moedor.add(corpo); naFrente(corpo, 'BCrypt', { bg: '#1f232b', fg: '#ffd23f', escala: .6 });
  const funil = new THREE.Mesh(new THREE.CylinderGeometry(.62, .22, .7, 28, 1, true), mat('#b9bec7', { side: THREE.DoubleSide, metalness: .3 }));
  funil.position.y = 1.35; funil.castShadow = true; moedor.add(funil);
  const saida = caixa(.5, .3, .5, '#5b6170', .06); saida.position.set(.85, .35, 0); moedor.add(saida); }
const manivela = new THREE.Group(); manivela.position.set(-.72, .6, 0); moedor.add(manivela);
{ const b = caixa(.1, .6, .1, '#e2484f', .03); b.position.y = 0; manivela.add(b); const p = caixa(.12, .12, .3, '#1f232b', .04); p.position.set(0, .55, .15); manivela.add(p); }
function tira(txt) { const g = caixa(1.9, .05, .34, '#ffd23f', .02); noTopo(g, txt, { bg: null, fg: '#1f232b', mono: true, escala: .5 }); scene.add(g); return g; }
const tira1 = tira('$2a$10$1T9Z2BWRoz…'), tira2 = tira('$2a$10$9PQHkIB2g6…');
const senhaMoida1 = caixa(.5, .32, .05, '#fffdf4', .02); scene.add(senhaMoida1);
const senhaMoida2 = caixa(.5, .32, .05, '#fffdf4', .02); scene.add(senhaMoida2);

// Peça 3 · a máquina de crachás (JwtService)
const MAQ = V(-3.6, TOP, -2.55);
const maq = peca('maq', caixa(1.7, 1.1, 1.0, '#3d9bf0', .16), MAQ.x, MAQ.z); naFrente(maq, 'JwtService', { y: .66, mono: true, escala: .5 });
{ const fenda = caixa(1.1, .08, .14, '#1f232b', .02); fenda.position.set(0, .28, .46); maq.add(fenda); }
function cracha(cargo) {
  const g = caixa(1.6, .06, 1.0, '#ffffff', .05);
  adesivo(g, 'cabeçalho', 1.36, .18, 0, -.36, { bg: '#ffb4a3', fg: '#1f232b', raio: 20, escala: .62 });
  adesivo(g, 'CAIO', .9, .28, -.18, -.05, { bg: null, fg: '#1f232b', escala: .8 });
  const c = adesivo(g, cargo, .9, .22, -.18, .22, { bg: '#d4b8ff', fg: '#1f232b', raio: 20, escala: .62 });
  const selo = cilindro(.17, .035, mat('#e0b44c', { metalness: .55, roughness: .3, emissive: '#000000' })); selo.position.set(.52, .06, .2); g.add(selo);
  g.userData.selo = selo; g.userData.cargo = c; scene.add(g); return g;
}
const crachaCaio = cracha('VENDEDOR');
const rabisco = adesivo(crachaCaio, 'ADMIN', .9, .22, -.18, .22, { bg: '#ffffff', fg: '#e2484f', raio: 20, escala: .7 }); rabisco.position.y += .002;
const crachaNovo = cracha('ADMIN');
const SELO_OK = new THREE.Color('#e0b44c'), SELO_RUIM = new THREE.Color('#e2484f');

// Peça 4 · a catraca (JwtAuthFilter)
const CAT = V(.9, TOP, 2.55);
const catraca = peca('catraca', new THREE.Group(), CAT.x, CAT.z);
{ for (const x of [-.8, .8]) { const p = caixa(.28, 1.5, .34, '#ff9f43', .08); p.position.x = x; catraca.add(p); }
  const v = caixa(1.9, .42, .36, '#1f232b', .1); v.position.y = 1.5; catraca.add(v); naFrente(v, 'CATRACA', { bg: null, fg: '#ffd23f', escala: .7 }); }
const luz = new THREE.Mesh(new THREE.SphereGeometry(.16, 18, 12), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffd23f', emissiveIntensity: 1.2 }));
luz.position.set(0, 2.05, 0); catraca.add(luz);
const braco = new THREE.Group(); braco.position.set(-.66, .9, 0); catraca.add(braco);
{ const b = caixa(1.32, .1, .1, '#e2484f', .04); b.position.set(.66, 0, 0); b.children[0].position.y = 0; braco.add(b); }
const placa401 = peca('placa401', new THREE.Group(), -.7, 3.05);
{ const poste = caixa(.12, 1.3, .12, '#8a8f99', .04); placa401.add(poste); const p = rotulo('401', 1.1, .6, { bg: '#e2484f', fg: '#ffffff', raio: 30 }); p.position.set(0, 1.55, .08); placa401.add(p); }
const envPassa = envelope('GET /produtos'), envFalso = envelope('GET /produtos');
const mcPassa = miniCracha('VENDEDOR', '#d4b8ff'), mcFalso = miniCracha('ADMIN?!', '#ffb4a3');
envPassa.add(mcPassa); mcPassa.position.set(.15, .12, .05); envFalso.add(mcFalso); mcFalso.position.set(.15, .12, .05);

// Peça 5 · o quadro de regras (SecurityConfig)
const QUA = V(3.9, TOP, 1.45);
const quadroR = peca('quadro', new THREE.Group(), QUA.x, QUA.z); quadroR.rotation.y = -.3;
{ for (const x of [-.95, .95]) { const p = caixa(.12, 1.0, .12, '#8a8f99', .03); p.position.x = x; quadroR.add(p); }
  const q = caixa(2.3, 1.75, .14, '#1f232b', .08); q.position.y = .95; quadroR.add(q); }
const LINHAS = [['GET · todos com crachá', '#2f5d4f'], ['POST /clientes · VENDEDOR, ADMIN', '#2f5d4f'], ['DELETE · só ADMIN', '#5b3a1a']].map(([txt, bg], i) => {
  const r = rotulo(txt, 2.05, .42, { bg, fg: '#ffffff', raio: 18, escala: .44 }); r.position.set(0, 2.3 - i * .5, .08); quadroR.add(r); return r; });
const linhaDel = LINHAS[2];
const corDel = new THREE.Color('#ffffff'), corDelRuim = new THREE.Color('#ff9a8c'), corDelBoa = new THREE.Color('#9df0b8');
const placa403 = peca('placa403', new THREE.Group(), 4.75, -1.0);
{ const poste = caixa(.12, 1.3, .12, '#8a8f99', .04); placa403.add(poste); const p = rotulo('403', 1.1, .6, { bg: '#e2484f', fg: '#ffffff', raio: 30 }); p.position.set(0, 1.55, .08); placa403.add(p); }
const envCaio = envelope('DELETE /produtos/1'), envAntigo = envelope('DELETE /produtos/1'), envNovo = envelope('DELETE /produtos/1');
for (const [e, c, cor] of [[envCaio, 'VENDEDOR', '#d4b8ff'], [envAntigo, 'VENDEDOR', '#d4b8ff'], [envNovo, 'ADMIN', '#ffd23f']]) { const m = miniCracha(c, cor); e.add(m); m.position.set(.15, .12, .05); }

// confete do final
const confete = []; { const r = rng(99); const cores = ['#ffd23f', '#3d9bf0', '#f37ea8', '#5ccf86', '#8e6cf0', '#ff9f43'];
  for (let i = 0; i < 70; i++) { const c = caixa(.16, .04, .22, cores[i % cores.length], .02); c.userData.p = new THREE.Vector3((r() - .5) * 14, 9 + r() * 6, (r() - .5) * 9); c.userData.s = .6 + r() * .8; c.userData.r = r() * 6; scene.add(c); confete.push(c); } }

// ---------- tempos derivados (uma viagem pela catraca leva 2 s até o quadro) ----------
const VIA = { ida: .9, quadroR: 2.0 };
const bCaio = Math.max(EV.barrado403, EV.caio + VIA.quadroR);
const bAntigo = EV.antigo + VIA.quadroR;
const tNovo = EV.novo + .6;

// ---------- chips (rótulos HTML presos a pontos 3D) ----------
const camada = document.getElementById('rotulos');
const chips = [];
function chip(txt, cls, ancora, de, ate) {
  if (!(de > -50 && de < 1e8)) return;
  const el = document.createElement('div'); el.className = 'chip ' + (cls || ''); el.innerHTML = txt; camada.append(el);
  chips.push({ el, ancora, de, ate }); return el;
}
const sobre = (g, dy = .4) => () => { const v = new THREE.Vector3(); g.getWorldPosition(v); v.y += (g.userData.h || 1) * g.scale.y + dy; return v; };
const ponto = (x, y, z) => () => new THREE.Vector3(x, y, z);
const ate = (...xs) => Math.min(...xs.filter(x => x > -50));
chip('DELETE sem crachá', 'ruim', ponto(1.8, TOP + 2.2, 2), EV.pedido + .2, EV.some);
chip('quem apagou?', 'ruim', ponto(3.6, TOP + 1.1, -2.45), EV.some + .3, ate(EV.recepcao, EV.typeRecep) - .1);
chip('POST /auth/registrar', '', sobre(recep, .5), EV.registro + .2, EV.tituloRecep);
chip('texto puro!', 'ruim', ponto(-3.3, TOP + 2.6, 2.45), EV.senhaTexto + .3, EV.hash);
chip('$2a$10$1T9Z2BWRoz…', 'amarelo', ponto(-2.3, TOP + .9, -.35), EV.hash + 1.0, ate(EV.hash2, EV.tituloHash));
chip('2º hash: $2a$10$9PQH…', 'amarelo', ponto(-2.3, TOP + 1.1, .2), EV.hash2 + 1.0, EV.confere);
chip('✓ bateu: senha certa', '', sobre(moedor, 1.6), EV.confere + .1, EV.tituloHash);
chip('cabeçalho · dados · assinatura', 'amarelo', ponto(-3.6, TOP + 3.0, -1.6), EV.partes + .1, EV.le);
chip('qualquer um lê: CAIO · VENDEDOR · 2 h', '', ponto(-3.6, TOP + 3.0, -1.6), EV.le + .1, ate(EV.rasura, EV.tituloJwt));
if (EV.rasura < 1e8) chip('selo não bate!', 'ruim', ponto(-3.0, TOP + 2.7, -1.4), EV.selo + .1, EV.tituloJwt);
else chip('selo = segredo da API', 'amarelo', ponto(-3.0, TOP + 2.7, -1.4), EV.selo + .3, EV.tituloJwt);
chip('200 · CAIO · VENDEDOR', '', sobre(api, 1.0), EV.passa + VIA.ida + 1.0, ate(EV.falso, EV.tituloCatraca));
chip('crachá inválido', 'ruim', sobre(envFalso, .5), EV.falso + .3, EV.falso + VIA.ida + 1.0);
chip('DELETE · CAIO · VENDEDOR', '', sobre(envCaio, .5), EV.caio + .3, bCaio);
chip('403 · Acesso negado', 'ruim', ponto(4.75, TOP + 2.55, -1.0), bCaio + .2, ate(EV.promove, EV.tituloRegras));
chip('banco: Beto agora é ADMIN', 'amarelo', sobre(api, 1.0), EV.promove + .2, EV.novo);
chip('crachá antigo: VENDEDOR', 'ruim', ponto(4.75, TOP + 2.55, -1.0), bAntigo + .2, EV.novo);
chip('204 · crachá novo: ADMIN', 'amarelo', ponto(3.6, TOP + 1.3, -2.45), tNovo + 3.0, EV.tituloRegras);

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
const DIG = Object.keys(window.DIGITA).filter(ev => EV[ev] > -50 && EV[ev] < 1e8);
const PASSO = .045;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function realce(s) {
  return esc(s).replace(/("[^"\n]*")|(@\w+)|\b(new|public|private)\b/g, (m, st, an) => `<span class="${st ? 'st' : an ? 'an' : 'kw'}">${m}</span>`);
}
function editor(t) {
  let atual = null; for (const ev of DIG) if (t >= EV[ev] && (!atual || EV[ev] >= EV[atual])) atual = ev;
  if (!atual) { ed.style.opacity = 0; return; }
  const txt = window.DIGITA[atual], t0 = EV[atual] + .15;
  const n = Math.floor(clamp((t - t0) / (PASSO * txt.length)) * txt.length);
  const fimDig = t0 + PASSO * txt.length, some = prog(t, fimDig + (window.SEGURA?.[atual] ?? 2.6), .3);
  ed.style.opacity = (1 - some) * prog(t, EV[atual], .15);
  ed.style.transform = `translateY(${(1 - backOut(prog(t, EV[atual], .3))) * -30}px)`;
  edTit.textContent = window.TITULO_EDITOR[atual];
  const piscando = n >= txt.length && Math.floor((t - fimDig) * 2.5) % 2 === 1;
  edT.innerHTML = realce(txt.slice(0, n)) + (piscando ? '' : '<span class="cursor"></span>');
}
const pecasN = document.getElementById('pecas-n');
const TIT = [['tituloRecep', 'RECEPÇÃO', 'AUTENTICAÇÃO: QUEM É VOCÊ?'], ['tituloHash', 'BCrypt', 'A SENHA QUE NINGUÉM SABE'], ['tituloJwt', 'JWT', 'O CRACHÁ COM SELO'],
  ['tituloCatraca', 'CATRACA', 'SEM CRACHÁ VÁLIDO: 401'], ['tituloRegras', 'REGRAS', 'AUTORIZAÇÃO: O QUE VOCÊ PODE?'], ['final', 'PARABÉNS!', 'A API COM PORTARIA']]
  .map(([ev, l, n]) => [ev, ...(T.titulos?.[ev] || [l, n])]);
const tp = document.getElementById('titulo-peca'), tl = document.getElementById('titulo-letra'), tn = document.getElementById('titulo-nome');
function titulos(t) {
  let n = 0; for (const [ev] of TIT.slice(0, 5)) if (t >= EV[ev]) n++;
  pecasN.textContent = `${n}/5`;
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
const voo = (obj, de, para, k, altura) => { obj.position.lerpVectors(de, para, inOut(clamp(k))); obj.position.y += Math.sin(clamp(k) * Math.PI) * altura; };
const ENTRADA = V(.9, TOP + 2.2, 7.5), NA_CATRACA = V(.9, TOP + .75, 2.55), NA_API = V(.4, TOP + 1.1, -.6), NO_QUADRO = V(2.45, TOP + .75, 2.4);
// viagem de um pedido: chega à catraca, passa (ou volta), segue para o quadro ou para a API
function viagem(env, t0, { passa = true, para = 'api', barra = null } = {}) {
  env.visible = false;
  if (!(t0 > -50 && t0 < 1e8) || t < t0) return;
  const dt = t - t0;
  env.visible = true; env.rotation.set(0, 0, 0);
  if (dt < VIA.ida) { voo(env, ENTRADA, NA_CATRACA, dt / VIA.ida, .4); return; }
  if (!passa) { // barrado na catraca: volta rodando
    const k = (dt - VIA.ida) / 1.1; if (k >= 1) { env.visible = false; return; }
    env.position.set(NA_CATRACA.x - k * 1.6, Math.max(TOP, NA_CATRACA.y + 2.0 * k - 2.6 * k * k), NA_CATRACA.z + k * 1.4); env.rotation.set(k * 5, 0, k * 4); return;
  }
  const destino = para === 'api' ? NA_API : para === 'tec' ? V(3.6, TOP + 1.2, -2.45) : NO_QUADRO;
  const ida2 = para === 'tec' ? 1.6 : VIA.quadroR - VIA.ida - .3;
  if (dt < VIA.ida + .3) { env.position.copy(NA_CATRACA); return; }
  const k = (dt - VIA.ida - .3) / ida2;
  if (k < 1) { if (para === 'tec') { const m = k < .5 ? k * 2 : 1; voo(env, NA_CATRACA, NO_QUADRO, m, .2); if (k >= .5) voo(env, NO_QUADRO, destino, (k - .5) * 2, .6); } else voo(env, NA_CATRACA, destino, k, .3); return; }
  if (para === 'api' || para === 'tec') { env.visible = dt < VIA.ida + .3 + ida2 + .25; env.position.copy(destino); env.scale.setScalar(Math.max(.001, 1 - prog(t, t0 + VIA.ida + .3 + ida2, .25))); return; }
  env.position.copy(NO_QUADRO); env.scale.setScalar(1);
  if (barra !== null && t >= barra) { const b = t - barra; if (b > 1.2) { env.visible = false; return; }
    env.position.set(NO_QUADRO.x - b * 1.2, Math.max(TOP, NO_QUADRO.y + 2.2 * b - 3.2 * b * b), NO_QUADRO.z + b * 1.6); env.rotation.set(b * 5, 0, b * 3); }
}
let t = 0;
function cena(tt) {
  t = tt;
  // você digitando (as linhas que o agente escreve); susto quando o Beto reclama
  const digitando = DIG.some(ev => t >= EV[ev] && t < EV[ev] + .15 + PASSO * window.DIGITA[ev].length);
  const dig = digitando ? Math.sin(t * 22) * .05 : 0;
  voce.userData.bracos.forEach((b, i) => { b.rotation.x = -1.1 + (i ? dig : -dig); b.position.z = .35; });
  const susto = t >= EV.beto && t < EV.beto + 1.2 ? Math.sin((t - EV.beto) * 18) * .25 * (1 - prog(t, EV.beto, 1.2)) : 0;
  voce.userData.cabeca.forEach(c => { c.rotation.z = susto; });
  voce.position.y = t >= EV.beto ? Math.max(0, Math.sin(prog(t, EV.beto, .5) * Math.PI) * .5) : 0;
  leds.forEach((l, i) => { l.material.emissiveIntensity = 1.1 + .4 * Math.sin(t * 3 + i * .7); });

  // Cap 13: a API e o teclado; o DELETE sem crachá apaga o teclado
  escala(api, pop(t, EV.abre, .5));
  camadas.forEach((c, i) => { const t0 = EV.abre + .35 + i * .22; c.visible = t >= t0; c.position.copy(c.userData.base); c.position.y += queda(t, t0); });
  const volta = Math.min(EV.recepcao, EV.typeRecep);
  const sumido = t >= EV.some && t < volta;
  tec.visible = t >= EV.abre + 1.0 && !(sumido && t >= EV.some + .4);
  tec.position.copy(tec.userData.base); tec.position.y += queda(t, EV.abre + 1.0);
  tec.scale.setScalar(sumido ? Math.max(.001, 1 - prog(t, EV.some, .4)) : (t >= volta && t < volta + .5 ? Math.max(.001, pop(t, volta, .5)) : 1));
  envPedido.visible = t >= EV.pedido && t < EV.some + .1;
  if (envPedido.visible) voo(envPedido, ENTRADA, V(3.6, TOP + 1.0, -2.45), prog(t, EV.pedido, Math.max(.6, EV.some - EV.pedido)), 1.4);

  // Peça 1 · recepção e cadastro
  escala(recep, pop(t, EV.recepcao, .45));
  sinoR.position.y = .95 + (t >= EV.registro ? Math.abs(Math.sin((t - EV.registro) * 14)) * .14 * (1 - prog(t, EV.registro, .9)) : 0);
  ficha.visible = t >= EV.registro - .6 && t < EV.senhaTexto;
  if (ficha.visible) voo(ficha, V(-3.3, TOP + 3.5, 6.5), V(-3.0, TOP + 1.0, 2.45), prog(t, EV.registro - .6, .7), .8);

  // Peça 2 · a senha em texto puro vai para o moedor e sai hash
  const tHash = EV.hash, tHash2 = EV.hash2;
  papelSenha.visible = t >= EV.senhaTexto && t < tHash + .2;
  if (papelSenha.visible) {
    if (t < tHash - .8) { papelSenha.position.set(-3.3, TOP + 1.55 + Math.sin(t * 2) * .05, 2.45); papelSenha.scale.setScalar(Math.max(.001, pop(t, EV.senhaTexto, .4))); papelSenha.rotation.set(0, 0, 0); }
    else { papelSenha.scale.setScalar(1); voo(papelSenha, V(-3.3, TOP + 1.55, 2.45), V(MOE.x, TOP + 1.7, MOE.z), prog(t, tHash - .8, .8), 1.0); papelSenha.rotation.set(-Math.PI / 2 * prog(t, tHash - .8, .8), 0, 0); }
  }
  escala(moedor, pop(t, EV.moedor, .45));
  const moendo = (t >= tHash && t < tHash + 1.2) || (t >= tHash2 && t < tHash2 + 1.2);
  manivela.rotation.x = moendo ? (t - (t >= tHash2 ? tHash2 : tHash)) * 9 : 0;
  moedor.position.x = MOE.x + (moendo ? Math.sin(t * 50) * .03 : 0);
  const sai = (tr, t0, z) => { tr.visible = t >= t0 + .3; if (!tr.visible) return; const k = inOut(prog(t, t0 + .3, .9)); tr.position.set(MOE.x + .85 + 1.0 * k + .15, TOP + .42, MOE.z + z); };
  sai(tira1, tHash, 0); sai(tira2, tHash2, .5);
  senhaMoida1.visible = false; senhaMoida2.visible = t >= tHash2 - .8 && t < tHash2 + .1;
  if (senhaMoida2.visible) voo(senhaMoida2, V(-3.3, TOP + 1.55, 2.45), V(MOE.x, TOP + 1.7, MOE.z), prog(t, tHash2 - .8, .8), 1.0);
  if (t >= EV.confere && t < EV.confere + .9) moedor.position.y = TOP + Math.abs(Math.sin(prog(t, EV.confere, .9) * Math.PI)) * .3; else moedor.position.y = TOP;

  // Peça 3 · a máquina imprime o crachá; o selo denuncia a rasura
  escala(maq, pop(t, EV.maquina, .45));
  const imprimindo = t >= EV.cracha && t < EV.cracha + .9;
  maq.scale.y = imprimindo ? 1 + Math.sin((t - EV.cracha) * 30) * .025 : maq.scale.x;
  crachaCaio.visible = t >= EV.cracha;
  if (crachaCaio.visible) {
    const k1 = prog(t, EV.cracha, .9), k2 = inOut(prog(t, EV.cracha + .9, .8));
    const saida = V(MAQ.x, TOP + .78, MAQ.z + .5 + .6 * k1), alto = V(MAQ.x + .3, TOP + 2.0, MAQ.z + 1.2);
    crachaCaio.position.lerpVectors(saida, alto, k2);
    crachaCaio.rotation.set(1.05 * k2, -.25 * k2, 0);
    if (t >= EV.partes && t < EV.partes + 1.0) crachaCaio.scale.setScalar(1 + .12 * Math.sin(prog(t, EV.partes, 1.0) * Math.PI)); else crachaCaio.scale.setScalar(1);
  }
  const rasurado = t >= EV.rasura;
  rabisco.visible = rasurado; crachaCaio.userData.cargo.visible = !rasurado;
  const selo = crachaCaio.userData.selo, quebrou = rasurado && t >= EV.selo;
  selo.userData.mesh.material.color.copy(quebrou ? SELO_RUIM : SELO_OK);
  selo.userData.mesh.material.emissive.set(t >= EV.selo && t < EV.selo + 1.6 ? (quebrou ? '#5a0d14' : '#5a4310') : '#000000');
  selo.scale.setScalar(t >= EV.selo && t < EV.selo + .8 ? 1 + .6 * Math.sin(prog(t, EV.selo, .8) * Math.PI) : 1);
  if (quebrou && t < EV.selo + .7) crachaCaio.position.x += Math.sin(t * 45) * .05 * (1 - prog(t, EV.selo, .7));

  // Peça 4 · a catraca confere cada pedido
  escala(catraca, pop(t, EV.catraca, .45));
  viagem(envPassa, EV.passa, { passa: true, para: 'api' });
  viagem(envFalso, EV.falso, { passa: false });
  escala(placa401, pop(t, EV.placa401, .45) * (1 - prog(t, EV.tituloCatraca + 3.4, .4)));
  if (t >= EV.placa401 && t < EV.placa401 + .8) placa401.rotation.z = Math.sin((t - EV.placa401) * 25) * .08 * (1 - prog(t, EV.placa401, .8)); else placa401.rotation.z = 0;

  // Peça 5 · o quadro de regras lê o cargo
  escala(quadroR, pop(t, Math.min(EV.quadro, EV.typeRegras), .45));
  viagem(envCaio, EV.caio, { passa: true, para: 'quadro', barra: bCaio });
  viagem(envAntigo, EV.antigo, { passa: true, para: 'quadro', barra: bAntigo });
  viagem(envNovo, tNovo, { passa: true, para: 'tec' });
  const barrou = [bCaio, bAntigo].some(b => b < 1e8 && t >= b && t < b + 1.6);
  const liberou = t >= tNovo + 1.4 && t < tNovo + 3.0;
  linhaDel.material.color.copy(barrou ? corDelRuim : liberou ? corDelBoa : corDel);
  linhaDel.scale.setScalar(barrou || liberou ? 1.06 : 1);
  escala(placa403, pop(t, bCaio, .45));
  if ([bCaio, bAntigo].some(b => t >= b && t < b + .8)) { const b = t >= bAntigo ? bAntigo : bCaio; placa403.rotation.z = Math.sin((t - b) * 25) * .08 * (1 - prog(t, b, .8)); } else placa403.rotation.z = 0;
  // um crachá novo sai da máquina quando o Beto faz login de novo
  crachaNovo.visible = t >= EV.novo && t < tNovo + .4;
  if (crachaNovo.visible) { const k = prog(t, EV.novo, .6); crachaNovo.position.set(MAQ.x, TOP + .78 + k * 1.2, MAQ.z + .5 + .6 * k); crachaNovo.rotation.set(1.05 * k, 0, 0); crachaNovo.scale.setScalar(Math.max(.001, 1 - prog(t, tNovo, .4))); }

  // braço da catraca abre para quem tem crachá válido; a luz diz o resultado
  let abre = 0;
  for (const t0 of [EV.passa, EV.caio, EV.antigo, tNovo]) {
    if (!(t0 > -50 && t0 < 1e8)) continue;
    const a = t0 + VIA.ida - .1, b = t0 + VIA.ida + 1.0;
    if (t >= a && t < b) abre = Math.max(abre, clamp(Math.min(4 * (t - a), 4 * (b - t))));
  }
  const aberto = abre > 0, negado = EV.falso > -50 && EV.falso < 1e8 && t >= EV.falso + VIA.ida - .1 && t < EV.falso + VIA.ida + 1.4;
  braco.rotation.y = -Math.PI / 2 * inOut(abre);
  if (negado) braco.rotation.z = Math.sin((t - EV.falso) * 40) * .06; else braco.rotation.z = 0;
  luz.material.color.set(aberto ? '#46f59b' : negado ? '#e2484f' : '#ffd23f'); luz.material.emissive.set(aberto ? '#46f59b' : negado ? '#e2484f' : '#ffd23f');

  // final: confete
  confete.forEach(c => { const dt = t - EV.final; c.visible = dt > 0 && dt < 7;
    if (c.visible) { const p = c.userData.p; c.position.set(p.x + Math.sin(dt * 2 + c.userData.r) * .4, Math.max(.05, p.y - dt * 2.4 * c.userData.s), p.z); c.rotation.set(dt * 4 + c.userData.r, dt * 3, dt * 2); } });
}

function desenhaQuadro(tt) {
  cena(tt); camera_em(tt); camera.updateMatrixWorld();
  renderer.render(scene, camera);
  posicionaChips(tt); editor(tt); titulos(tt); legenda(tt); finais(tt);
}

// ---------- pronto para renderizar ----------
async function preparar() {
  await document.fonts.load('900 64px Nunito');
  await logoImg.decode();
  const x = letreiroCanvas.getContext('2d');
  x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(0, 0, 1024, 360, 60); x.fill();
  x.strokeStyle = '#2b59c3'; x.lineWidth = 14; x.beginPath(); x.roundRect(7, 7, 1010, 346, 54); x.stroke();
  x.drawImage(logoImg, 82, 51, 860, 258);
  const tx = new THREE.CanvasTexture(letreiroCanvas); tx.colorSpace = THREE.SRGBColorSpace; letreiro.material.map = tx; letreiro.material.needsUpdate = true;
  TEXTOS.forEach(f => f());
  desenhaQuadro(window.__hfThreeTime || 0);
}
window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady['portaria'] = preparar();
window.addEventListener('hf-seek', e => desenhaQuadro(e.detail.time));
