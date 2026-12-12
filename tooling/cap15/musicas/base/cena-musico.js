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
