
// ---------- cenários das vinhetas (T.cenario): o lugar muda, o tabuleiro e as peças ficam ----------
const extras = new THREE.Group(); scene.add(extras);
function bloco(w, h, d, cor, x, y, z, r = .08) { const b = caixa(w, h, d, cor, r); b.position.set(x, y, z); extras.add(b); return b; }
function placaParede(txt, w, h, x, y, z, o = {}, rotY = 0) { const m = rotulo(txt, w, h, o); m.position.set(x, y, z); m.rotation.y = rotY; extras.add(m); return m; }
function semSala() { mesa.visible = false; }
const CENARIOS = {
  ceu() { // a nuvem: céu azul com nuvens na parede
    chao.material.map = piso('#e6f3fb', '#cfe6f5');
    paredeFundo.material.color.set('#bfe1f6'); paredeEsq.material.color.set('#b2d8f0'); scene.background.set('#a5cfea');
    semSala();
    for (const [x, y, s] of [[-8, 7.4, 1.5], [-1.5, 8.6, 1.1], [7.5, 7.2, 1.3], [-10.5, 4.2, .9]]) {
      for (const [dx, dy, r] of [[-1.1, 0, .8], [0, .35, 1.1], [1.2, 0, .85], [.2, -.25, .9]]) {
        const n = new THREE.Mesh(new THREE.SphereGeometry(r * s, 24, 16), mat('#ffffff', { roughness: .95 }));
        n.scale.z = .25; n.position.set(x + dx * s, y + dy * s, -11.8); extras.add(n);
      }
    }
    placaParede('Nuvem: um computador alugado, ligado 24 h', 11, 1.0, 3.4, 3.2, -11.9, { bg: '#1f232b', fg: '#ffd23f', raio: 20, escala: .45 });
    letreiro.position.set(2.6, 5.4, -11.95); letreiro.scale.setScalar(.6);
    tapete.userData.mesh.material.color.set('#5c9bd6');
    trocaQuadro('Prof. Kelson: desligou, parou de pagar', { bg: '#1f4f8a' });
  },
  deposito() { // a caixa: depósito de mudança
    chao.material.map = cimento();
    paredeFundo.material.color.set('#efe6d6'); paredeEsq.material.color.set('#e5d9c4'); scene.background.set('#d2c3a8');
    semSala();
    const pilha = [[-9.6, 0, 'FRÁGIL'], [-7.6, 0, 'API'], [-5.6, 0, 'JAVA 21'], [-8.6, 1.7, 'DADOS'], [-6.6, 1.7, 'MUDANÇA']];
    for (const [x, y, txt] of pilha) { const b = bloco(1.9, 1.7, 1.7, '#c79a63', x, y, -9.6, .06); naFrente(b, txt, { bg: '#ffffff', fg: '#1f232b', escala: .5 }); }
    placaParede('Funciona na sua máquina? Leve a máquina junto.', 10.5, 1.0, 3.6, 3.2, -11.9, { bg: '#1f232b', fg: '#ffd23f', raio: 20, escala: .45 });
    letreiro.position.set(2.6, 5.4, -11.95); letreiro.scale.setScalar(.6);
    tapete.userData.mesh.material.color.set('#e9a23b');
    trocaQuadro('Mudanças Prof. Kelson: nada fica para trás', { bg: '#7a4a1e' });
  },
  galpao() { // a esteira: galpão da transportadora
    chao.material.map = piso('#d7dbe0', '#c3c8cf');
    paredeFundo.material.color.set('#e4e8ee'); paredeEsq.material.color.set('#d8dee6'); scene.background.set('#b8c2cf');
    semSala();
    const faixa = new THREE.Mesh(new THREE.PlaneGeometry(40, .9), new THREE.MeshBasicMaterial({ map: listras(), toneMapped: false }));
    faixa.material.map.repeat.set(24, 1); faixa.position.set(0, 1.4, -11.9); extras.add(faixa);
    for (const x of [-9.4, -7.2]) { const b = bloco(1.8, 1.6, 1.6, '#c79a63', x, 0, -9.6, .06); naFrente(b, 'ENTREGA', { bg: '#ffffff', fg: '#1f232b', escala: .5 }); }
    placaParede('git push  ·  esteira  ·  no ar', 9.5, 1.0, 3.8, 3.6, -11.9, { bg: '#1f232b', fg: '#ffd23f', raio: 20, escala: .48, mono: true });
    letreiro.position.set(2.6, 5.8, -11.95); letreiro.scale.setScalar(.6);
    tapete.userData.mesh.material.color.set('#5c7fa3');
    trocaQuadro('Transportadora: entrega conferida pelo Prof. Kelson', { bg: '#1f232b' });
  },
};

// ---------- o tabuleiro (o mapa da mudança) ----------
const placa = caixa(10.4, TOP, 7.2, '#22252d', .14); scene.add(placa);
const led = new THREE.MeshStandardMaterial({ color: '#46f59b', emissive: '#46f59b', emissiveIntensity: 1.4 });
const leds = [];
for (let i = 0; i < 11; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.55, .05, .09), led); l.position.set(-4.6 + i * .92, TOP + .01, 3.42); scene.add(l); leds.push(l); }
for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.4, .14, .05), led); l.position.set(-1.6 + i * .8, .25, 3.61); scene.add(l); }

if (T.cenario && CENARIOS[T.cenario]) CENARIOS[T.cenario]();

const pecas = {};
function peca(nome, g, x, z, y = TOP) { g.position.set(x, y, z); g.userData.base = new THREE.Vector3(x, y, z); scene.add(g); pecas[nome] = g; return g; }
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const valido = x => x > -50 && x < 1e8;
function envelope(txt, cor = '#ffffff') { const g = caixa(1.5, .12, .8, cor, .04); noTopo(g, txt, { bg: null, fg: '#1f232b', mono: true, escala: .5 }); scene.add(g); return g; }
function cubo(txt, cor, lado = .95) { const g = caixa(lado + .1, lado, lado, cor, .16); naFrente(g, txt, { escala: .62 }); scene.add(g); return g; }

// a casa (o notebook) e a API que nasceu nela
const CASA = V(-3.7, TOP, -2.0), API_CASA = V(-4.7, TOP, .05);
const casa = peca('casa', new THREE.Group(), CASA.x, CASA.z);
const corpoCasa = caixa(2.3, 1.35, 1.6, '#fff1d6', .1); casa.add(corpoCasa);
naFrente(corpoCasa, 'SEU NOTEBOOK', { y: .28, bg: '#1f232b', fg: '#ffffff', escala: .56 });
{ const tel = new THREE.Mesh(new THREE.ConeGeometry(1.85, 1.0, 4), mat('#e2484f')); tel.rotation.y = Math.PI / 4; tel.scale.z = .74; tel.position.y = 1.35 + .5; tel.castShadow = true; casa.add(tel);
  const pl = rotulo('CASA', 1.1, .42, { bg: '#ffffff', fg: '#c42235', raio: 30, escala: .7 }); pl.position.set(0, 1.78, .78); pl.rotation.x = -.5; casa.add(pl); }
const matJanela = new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffd23f', emissiveIntensity: 1.2 });
for (const x of [-.62, .62]) { const j = new THREE.Mesh(new THREE.BoxGeometry(.5, .38, .05), matJanela); j.position.set(x, 1.0, .81); casa.add(j); }
const apiCasa = cubo('API', '#3d9bf0');
const java = cubo('JAVA 21', '#ff9f43', .62);

// Peça 1 · a caixa de mudança (imagem Docker)
const BOX = V(-2.7, TOP, -.1);
function caixaMudanca(txt) {
  const g = new THREE.Group();
  const corpo = caixa(1.7, 1.1, 1.3, '#c79a63', .06); g.add(corpo); naFrente(corpo, txt, { bg: '#ffffff', fg: '#1f232b', escala: .5 });
  const fundo = caixa(1.5, .02, 1.1, '#5b4326', .01); fundo.position.y = 1.1; g.add(fundo);
  const piv = new THREE.Group(); piv.position.set(0, 1.12, -.65); g.add(piv);
  const tampa = caixa(1.74, .08, 1.32, '#b98a52', .03); tampa.position.set(0, 0, .66); piv.add(tampa);
  const fita = caixa(.3, .02, 1.34, '#f6e7b4', .01); fita.position.set(0, .08, .66); piv.add(fita);
  const lacre = rotulo('LACRADA', 1.15, .36, { bg: '#e2484f', fg: '#ffffff', raio: 20, escala: .68 }); lacre.rotation.x = -Math.PI / 2; lacre.position.set(0, .108, .66); piv.add(lacre);
  g.userData = { h: 1.2, piv, fita, lacre }; scene.add(g); return g;
}
const tampaEm = (g, fechada) => { g.userData.piv.rotation.x = -1.9 * (1 - inOut(clamp(fechada))); };
const box1 = caixaMudanca('IMAGEM DOCKER'), box2 = caixaMudanca('CAIXA NOVA');

// Peça 2 · a sala alugada (EC2), a planta (infra.yaml) e o porteiro (security group)
const SALA = V(2.75, TOP, -1.55), PISO = TOP + .12;
const sala = peca('sala', new THREE.Group(), SALA.x, SALA.z);
{ const chaoS = caixa(4.4, .12, 3.2, '#e8eef7', .04); sala.add(chaoS);
  const fundo = caixa(4.4, 2.3, .16, '#cfd9e8', .05); fundo.position.z = -1.52; sala.add(fundo);
  const esq = caixa(.16, 2.3, 3.2, '#c2cee0', .05); esq.position.x = -2.12; sala.add(esq);
  const porta = caixa(.06, 1.5, .8, '#8a6a45', .03); porta.position.set(-2.03, .12, .9); sala.add(porta);
  const pl = rotulo('SALA ALUGADA · EC2', 3.3, .6, { bg: '#ff9f43', fg: '#1f232b', raio: 26, escala: .56 }); pl.position.set(.1, 1.86, -1.43); sala.add(pl);
  const topo = caixa(3.4, .72, .16, '#1f232b', .08); topo.position.set(0, 2.3, -1.52); sala.add(topo); naFrente(topo, 'PRÉDIO DA AWS', { bg: null, fg: '#ff9f43', escala: .8 }); }
const luz24 = new THREE.Mesh(new THREE.SphereGeometry(.14, 18, 12), new THREE.MeshStandardMaterial({ color: '#46f59b', emissive: '#46f59b', emissiveIntensity: 1.6 }));
luz24.position.set(1.95, 1.86, -1.38); sala.add(luz24);
const planta = caixa(2.3, .04, 1.6, '#2b59c3', .03); noTopo(planta, 'infra.yaml', { bg: null, fg: '#ffffff', escala: .7 }); scene.add(planta);
const PORT = V(.3, TOP, .8);
const porteiro = pessoa({ camisa: '#2b59c3', calca: '#1f232b' }); porteiro.rotation.y = .5; scene.add(porteiro);
{ const bone = caixa(.9, .22, .95, '#1f232b', .08); bone.position.set(0, 3.02, .08); porteiro.add(bone); }
const lista = peca('lista', new THREE.Group(), -.8, -.3); lista.rotation.y = .38;
{ for (const x of [-.8, .8]) { const p = caixa(.12, 1.2, .12, '#8a8f99', .03); p.position.x = x; lista.add(p); }
  const q = caixa(2.1, 1.7, .14, '#1f232b', .08); q.position.y = 1.1; lista.add(q);
  const linhas = [['LISTA DE PORTAS', null, '#ffd23f', .62], ['22 · manutenção', '#2f5d4f', '#ffffff', .6], ['8080 · API', '#2f5d4f', '#ffffff', .6]];
  linhas.forEach(([txt, bg, fg, e], i) => { const r = rotulo(txt, 1.9, .44, { bg, fg, raio: 18, escala: e }); r.position.set(0, 2.48 - i * .5, .08); lista.add(r); }); }
const envBanco = envelope('porta 5432', '#ffb4a3');
const chave = new THREE.Group(); scene.add(chave);
{ const ouro = mat('#e0b44c', { metalness: .6, roughness: .3 });
  const aro = new THREE.Mesh(new THREE.TorusGeometry(.26, .09, 12, 28), ouro); aro.castShadow = true; chave.add(aro);
  const haste = new THREE.Mesh(new THREE.BoxGeometry(.8, .12, .12), ouro); haste.position.x = .62; haste.castShadow = true; chave.add(haste);
  for (const x of [.8, .98]) { const d = new THREE.Mesh(new THREE.BoxGeometry(.1, .24, .12), ouro); d.position.set(x, -.14, 0); chave.add(d); } }

// Peça 3 · quem mora junto (compose): API + Postgres + o armário (volume)
const API_S = V(1.75, PISO, -1.2), PG = V(3.05, PISO, -1.55), ARM = V(4.3, PISO, -2.35), SALA_IN = V(2.3, PISO, -.75);
const apiS = ['API', 'API v2', 'API v3'].map((n, i) => cubo(n, ['#3d9bf0', '#2bb39b', '#f37ea8'][i]));
const pg = cilindro(.52, 1.0, '#336791'); naFrente(pg, 'POSTGRES', { escala: .6 }); scene.add(pg);
const armario = caixa(1.0, 1.7, .75, '#8e6cf0', .1); scene.add(armario);
naFrente(armario, 'ARMÁRIO', { y: .74, escala: .62 }); naFrente(armario, 'volume: dados', { y: .34, bg: '#1f232b', fg: '#ffd23f', escala: .5 });

// Peça 4 · a esteira (GitHub Actions) e o cofre (segredos)
const EST = { x: -2.2, z: 1.6, len: 5.0 };
const esteira = peca('esteira', new THREE.Group(), EST.x, EST.z);
{ const base = caixa(EST.len, .35, 1.0, '#5b6170', .08); esteira.add(base);
  const lona = caixa(EST.len - .1, .06, .82, '#1f232b', .02); lona.position.y = .35; esteira.add(lona);
  const pl = rotulo('ESTEIRA · GitHub Actions', 3.9, .62, { bg: '#ffd23f', fg: '#1f232b', raio: 26, escala: .56 }); pl.position.set(.45, .3, .82); pl.rotation.x = -.55; esteira.add(pl); }
const faixas = []; for (let i = 0; i < 10; i++) { const f = caixa(.12, .02, .7, '#ffd23f', .01); f.position.y = .41; esteira.add(f); faixas.push(f); }
const BELT0 = V(EST.x - 2.0, TOP + .41, EST.z), BELT1 = V(EST.x + 2.0, TOP + .41, EST.z);
const COFRE = V(-4.45, TOP, 2.95);
const cofre = peca('cofre', caixa(1.25, 1.15, .95, '#4a5160', .1), COFRE.x, COFRE.z); naFrente(cofre, 'COFRE', { y: .7, bg: '#ffd23f', fg: '#1f232b', escala: .7 });
{ const disco = cilindro(.17, .08, mat('#e0b44c', { metalness: .6, roughness: .3 })); disco.rotation.x = Math.PI / 2; disco.position.set(0, .3, .48); cofre.add(disco); }
const pacote = envelope('código', '#ffffff');
const placa401 = peca('placa401', new THREE.Group(), 1.15, 1.35);
{ const poste = caixa(.12, 1.3, .12, '#8a8f99', .04); placa401.add(poste); const p = rotulo('401', 1.3, .7, { bg: '#e2484f', fg: '#ffffff', raio: 30 }); p.position.set(0, 1.6, .08); placa401.add(p); placa401.rotation.y = .35; }

// Peça 5 · a vitrine (Vercel) e o celular
const VIT = V(3.4, TOP, 2.6);
const vitrine = peca('vitrine', new THREE.Group(), VIT.x, VIT.z);
{ const corpo = caixa(2.5, 1.45, .9, '#2bb39b', .12); vitrine.add(corpo); naFrente(corpo, 'GestorPRO · front', { y: .42, escala: .5 });
  const toldo = caixa(2.7, .14, 1.25, '#e2484f', .05); toldo.position.set(0, 1.45, .1); vitrine.add(toldo);
  const topo = caixa(2.5, .62, .14, '#1f232b', .08); topo.position.set(0, 1.59, -.3); vitrine.add(topo); naFrente(topo, 'VITRINE · Vercel', { bg: null, fg: '#ffd23f', escala: .8 });
  const cad = caixa(.36, .3, .12, '#ffd23f', .05); cad.position.set(-.95, .9, .47); vitrine.add(cad);
  const arco = new THREE.Mesh(new THREE.TorusGeometry(.11, .035, 10, 20, Math.PI), mat('#e9ecf1', { metalness: .5 })); arco.position.set(-.95, 1.2, .53); vitrine.add(arco); }
const CEL = V(1.25, TOP, 2.85);
const celular = peca('celular', caixa(.95, 1.75, .12, '#1f232b', .1), CEL.x, CEL.z); celular.rotation.y = .3;
{ const tela = rotulo('GestorPRO', .82, .5, { bg: '#ffffff', fg: '#1f4f8a', raio: 16, escala: .5 }); tela.position.set(0, 1.2, .065); celular.add(tela);
  const ok = rotulo('✓ no ar', .82, .5, { bg: '#2fd38a', fg: '#1f232b', raio: 16, escala: .6 }); ok.position.set(0, .62, .065); celular.add(ok); }
const envApi = envelope('/api/produtos', '#ffd23f'), envResp = envelope('resposta', '#9df0b8');
const envVisita = envelope('visita', '#ffffff');

// confete do final
const confete = []; { const r = rng(99); const cores = ['#ffd23f', '#3d9bf0', '#f37ea8', '#5ccf86', '#8e6cf0', '#ff9f43'];
  for (let i = 0; i < 70; i++) { const c = caixa(.16, .04, .22, cores[i % cores.length], .02); c.userData.p = new THREE.Vector3((r() - .5) * 14, 9 + r() * 6, (r() - .5) * 9); c.userData.s = .6 + r() * .8; c.userData.r = r() * 6; scene.add(c); confete.push(c); } }

// ---------- tempos derivados ----------
const tVolta = valido(EV.fecha) ? (valido(EV.caixa) && EV.caixa > EV.fecha ? Math.min(EV.caixa, valido(EV.typeCaixa) ? EV.typeCaixa : 1e9) : EV.fecha + 4.2) : -1e9;
const tMoraCh = EV.mora + 1.3;         // a caixa pousa na sala
const tAbre = tMoraCh + .5;            // a caixa abre: API e Postgres aparecem
const tChega = EV.leva + 2.4;          // a caixa nova chega pela esteira
const tFimEsteira = valido(EV.leva) ? tChega : EV.push + 5;

// ---------- chips (rótulos HTML presos a pontos 3D) ----------
const camada = document.getElementById('rotulos');
const chips = [];
function chip(txt, cls, ancora, de, ate) {
  if (!valido(de)) return;
  const el = document.createElement('div'); el.className = 'chip ' + (cls || ''); el.innerHTML = txt; camada.append(el);
  chips.push({ el, ancora, de, ate }); return el;
}
const sobre = (g, dy = .4) => () => { const v = new THREE.Vector3(); g.getWorldPosition(v); v.y += (g.userData.h || 1) * g.scale.y + dy; return v; };
const ponto = (x, y, z) => () => new THREE.Vector3(x, y, z);
const por = (de, d, ...lim) => Math.min(de + d, ...lim.filter(x => x > de + .4)); // dura d segundos, ou até o próximo acontecimento
chip('notebook fechado: API fora do ar', 'ruim', ponto(CASA.x, TOP + 3.3, CASA.z), EV.fecha + .2, por(EV.fecha + .2, 3.6, EV.visita + .4, tVolta));
chip('de fora, ninguém entra', 'ruim', ponto(CASA.x + .6, TOP + 3.3, CASA.z), EV.visita + .5, por(EV.visita + .5, 3.2, tVolta));
chip('dentro: API + Java 21', 'amarelo', ponto(BOX.x, TOP + 2.5, BOX.z), EV.entra + .3, por(EV.entra + .3, 4, EV.lacra));
chip('abre igual em qualquer lugar', '', ponto(BOX.x, TOP + 2.2, BOX.z), EV.lacra + .6, por(EV.lacra + .6, 3.2, EV.tituloCaixa, EV.mora));
chip('infra.yaml: a planta da sala', 'amarelo', ponto(SALA.x, TOP + 1.2, SALA.z + .4), EV.planta + .5, EV.planta + 3.1);
chip('ligada 24 h', '', ponto(SALA.x + 1.4, TOP + 3.7, SALA.z - 1.4), EV.sala + .6, por(EV.sala + .6, 3, EV.hora, EV.porteiro, EV.tituloSala));
chip('paga por hora: a aula custa centavos', 'amarelo', ponto(SALA.x, TOP + 3.7, SALA.z - 1.4), EV.hora, por(EV.hora, 4, EV.porteiro, EV.tituloSala));
chip('security group: o porteiro', '', ponto(-.6, TOP + 3.3, -.3), EV.porteiro + .5, por(EV.porteiro + .5, 3.4, EV.barra, EV.tituloSala));
chip('porta do banco: fora da lista', 'ruim', ponto(PORT.x - .2, TOP + 1.9, PORT.z + .6), EV.barra + .8, por(EV.barra + .8, 3.2, EV.tituloSala, EV.desmonta));
chip('chave SSH: entra pela porta 22', 'amarelo', ponto(.6, TOP + 3.3, -.6), EV.chave + .3, por(EV.chave + .3, 3.4, EV.leva + 1.2));
chip('planta apagada: parou de pagar', '', ponto(SALA.x, TOP + 1.6, SALA.z), EV.desmonta + .5, EV.desmonta + 6);
chip('compose.yaml: API + Postgres', '', ponto(2.4, TOP + 3.1, -2.6), tAbre + .4, por(tAbre + .4, 3.6, EV.armario, EV.tituloCompose));
chip('volume: o armário dos dados', 'amarelo', ponto(ARM.x - .4, TOP + 3.1, ARM.z), EV.armario + .4, por(EV.armario + .4, 3.4, EV.troca + .6, EV.tituloCompose));
chip('caixa nova, os dados ficam', '', ponto(2.6, TOP + 3.1, -2.4), EV.troca + .6, por(EV.troca + .6, 3.2, EV.tituloCompose));
chip('git push', 'amarelo', ponto(CASA.x, TOP + 3.3, CASA.z), EV.push + .1, EV.push + 2.6);
chip('caixa nova', '', ponto(BELT0.x, TOP + 2.3, BELT0.z), EV.empacota + .5, por(EV.empacota + .5, 3, EV.leva));
chip('segredos: IP, chave e senhas', 'amarelo', ponto(COFRE.x + .6, TOP + 2.0, COFRE.z), EV.cofre + .4, por(EV.cofre + .4, 3.4, EV.tituloEsteira, EV.leva + .3));
chip('API nova, ligada', '', ponto(API_S.x, TOP + 2.2, API_S.z), tChega + .5, por(tChega + .5, 2.8, EV.bate, EV.resp401, EV.tituloEsteira));
chip('GET http://IP:8080/produtos', '', ponto(1.3, TOP + 3.2, 1.0), EV.bate, por(EV.bate, 3.2, EV.resp401));
chip('401: no ar e trancada', 'amarelo', ponto(1.15, TOP + 2.75, 1.35), EV.resp401 + .3, por(EV.resp401 + .3, 5, EV.tituloEsteira));
chip('HTTPS: com cadeado', '', ponto(VIT.x, TOP + 2.75, VIT.z), EV.vitrine + .5, por(EV.vitrine + .5, 3.2, EV.repassa, EV.tituloVitrine));
chip('/api: a vitrine repassa para a sala', 'amarelo', ponto(VIT.x - .4, TOP + 2.75, VIT.z), EV.repassa + .2, por(EV.repassa + .2, 4, EV.tituloVitrine));
chip('abriu no celular!', 'amarelo', ponto(CEL.x, TOP + 3.0, CEL.z), EV.celular + .5, por(EV.celular + .5, 5, EV.carimbo, EV.fim));

const tmp = new THREE.Vector3();
function posicionaChips(t) {
  let titulo = 0; for (const [ev] of TIT) titulo = Math.max(titulo, t >= EV[ev] - .1 && t < EV[ev] + 3.2 ? 1 - prog(t, EV[ev] + 2.9, .3) : 0);
  for (const c of chips) {
    const vis = t >= c.de && t < c.ate;
    if (!vis) { c.el.style.opacity = 0; continue; }
    tmp.copy(c.ancora()).project(camera);
    const cw = c.el.offsetWidth / 2 + 30;
    const x = clamp((tmp.x * .5 + .5) * W, cw, W - cw); let y = Math.max(100, (-tmp.y * .5 + .5) * H);
    if (+ed.style.opacity > .05 && x - cw < 48 + ed.offsetWidth && y - 70 < 44 + ed.offsetHeight) y = 44 + ed.offsetHeight + 90; // nunca por cima do editor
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
  const s = TIROS[i], dt = t - s.t0, ang = Math.min(dt, 12) * .018;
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
const DIG = Object.keys(window.DIGITA).filter(ev => valido(EV[ev]));
const PASSO = .032;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function realce(s) { // textos entre aspas em verde; palavras-chave de Dockerfile e chaves de YAML em destaque
  return esc(s).replace(/("[^"\n]*")|^(\s*)(FROM|COPY|EXPOSE|ENTRYPOINT|RUN)\b|^(\s*-?\s*)([\w-]+):/gm, (m, st, e1, kw, e2, ch) =>
    st ? `<span class="st">${st}</span>` : kw ? `${e1}<span class="kw">${kw}</span>` : `${e2}<span class="an">${ch}</span>:`);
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
const TIT = [['tituloCaixa', 'DOCKER', 'A CAIXA DE MUDANÇA'], ['tituloSala', 'EC2', 'A SALA ALUGADA, COM PORTEIRO'], ['tituloCompose', 'COMPOSE', 'QUEM MORA JUNTO NA SALA'],
  ['tituloEsteira', 'ACTIONS', 'A ESTEIRA: DO PUSH AO AR'], ['tituloVitrine', 'VERCEL', 'A VITRINE NA RUA'], ['final', 'PARABÉNS!', 'A API SAIU DE CASA']]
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
const pulo = (t, t0, d = .6, a = .3) => (t >= t0 && t < t0 + d ? Math.abs(Math.sin(prog(t, t0, d) * Math.PI)) * a : 0);
const FORA = V(-1.2, TOP + 2.4, 7.5);
// um pedido que chega de fora, bate e volta rodando
function barrado(env, t, t0, alvo) {
  env.visible = false; if (!valido(t0) || t < t0) return;
  const dt = t - t0; env.visible = true; env.rotation.set(0, 0, 0); env.scale.setScalar(1);
  if (dt < .8) { voo(env, FORA, alvo, dt / .8, .5); return; }
  const k = (dt - .8) / 1.1; if (k >= 1) { env.visible = false; return; }
  env.position.set(alvo.x - k * 1.4, Math.max(TOP, alvo.y + 2.0 * k - 2.6 * k * k), alvo.z + k * 1.8); env.rotation.set(k * 5, 0, k * 4);
}
let t = 0;
function cena(tt) {
  t = tt;
  // você na mesa: o agente digitando o arquivo da vez
  const digitando = DIG.some(ev => t >= EV[ev] && t < EV[ev] + .15 + PASSO * window.DIGITA[ev].length);
  const dig = digitando ? Math.sin(t * 22) * .05 : 0;
  voce.userData.bracos.forEach((b, i) => { b.rotation.x = -1.1 + (i ? dig : -dig); b.position.z = .35; });
  leds.forEach((l, i) => { l.material.emissiveIntensity = 1.1 + .4 * Math.sin(t * 3 + i * .7); });

  // a casa (notebook): fechou, a API some; de fora, ninguém visita
  escala(casa, pop(t, EV.abre, .5));
  const fechado = t >= EV.fecha && t < tVolta;
  matJanela.emissiveIntensity = fechado ? 0 : 1.2; matJanela.color.set(fechado ? '#3a3f4b' : '#ffd23f'); matJanela.emissive.set(fechado ? '#000000' : '#ffd23f');
  corpoCasa.userData.mesh.material.color.set(fechado ? '#8f8676' : '#fff1d6');
  barrado(envVisita, t, EV.visita, V(CASA.x + .3, TOP + 1.4, CASA.z + 1.6));
  apiCasa.visible = t >= EV.abre + .3 && t < EV.entra + .75;
  if (apiCasa.visible) {
    let k = pop(t, EV.abre + .3, .4);
    if (fechado) k = 1 - prog(t, EV.fecha, .4); else if (t >= tVolta && t < tVolta + .5) k = pop(t, tVolta, .5);
    apiCasa.position.copy(API_CASA);
    if (t >= EV.entra) { voo(apiCasa, API_CASA, V(BOX.x - .2, TOP + .7, BOX.z), (t - EV.entra) / .7, 1.4); k *= 1 - .55 * prog(t, EV.entra + .35, .4); }
    apiCasa.scale.setScalar(Math.max(.001, k));
  }
  const JAVA0 = V(-3.75, TOP, .72);
  java.visible = t >= EV.caixa + .5 && t < EV.entra + 1.2 && !fechado;
  if (java.visible) {
    let k = pop(t, EV.caixa + .5, .4); java.position.copy(JAVA0);
    if (t >= EV.entra + .45) { voo(java, JAVA0, V(BOX.x + .3, TOP + .7, BOX.z), (t - EV.entra - .45) / .7, 1.2); k *= 1 - .5 * prog(t, EV.entra + .85, .35); }
    java.scale.setScalar(Math.max(.001, k));
  }

  // Peça 1 · a caixa: a API e o Java entram, a tampa fecha, o lacre aparece; depois ela viaja para a sala
  const k1 = pop(t, EV.caixa, .45) * (1 - prog(t, tAbre + .5, .4));
  escala(box1, k1);
  if (box1.visible) {
    if (t < EV.mora) box1.position.copy(BOX); else voo(box1, BOX, SALA_IN, (t - EV.mora) / 1.3, 2.4);
    box1.position.y += pulo(t, EV.lacra + .45, .5, .22);
    tampaEm(box1, prog(t, EV.lacra, .45) * (1 - prog(t, tMoraCh + .1, .4)));
    const lacrada = t >= EV.lacra + .4 && t < tMoraCh + .1; box1.userData.lacre.visible = lacrada; box1.userData.fita.visible = lacrada;
  }

  // Peça 2 · a planta chega, a AWS monta a sala; o porteiro confere a lista de portas
  const des = 1 - prog(t, EV.desmonta, .6);
  planta.visible = t >= EV.planta && t < EV.sala + .35;
  if (planta.visible) voo(planta, V(-7.2, 3.6, -8.2), V(SALA.x, TOP + .02, SALA.z + .3), prog(t, EV.planta, .9), 1.6);
  escala(sala, pop(t, EV.sala, .55) * des);
  luz24.material.emissiveIntensity = 1.2 + .8 * Math.sin(t * 4);
  escala(porteiro, .5 * pop(t, EV.porteiro, .45) * des);
  porteiro.position.set(PORT.x, TOP + pulo(t, EV.barra + .75, .5, .35), PORT.z);
  porteiro.userData.bracos[0].rotation.z = t >= EV.barra + .6 && t < EV.barra + 2 ? 1.2 : 0;
  escala(lista, pop(t, EV.porteiro + .25, .45) * des);
  barrado(envBanco, t, EV.barra, V(PORT.x + .2, TOP + 1.5, PORT.z + .7));
  chave.visible = valido(EV.chave) && t >= EV.chave && t < EV.chave + 3.2;
  if (chave.visible) {
    const de = valido(EV.cofre) && EV.cofre < EV.chave ? V(COFRE.x, TOP + 1.3, COFRE.z) : V(-6, TOP + 3.4, 5);
    voo(chave, de, V(.45, TOP + 1.35, -.55), prog(t, EV.chave, 1.0), 1.6);
    chave.rotation.set(0, .5, t >= EV.chave + 1.0 ? -Math.PI / 2 * inOut(prog(t, EV.chave + 1.1, .5)) : 0);
    chave.scale.setScalar(1.25 * (1 - prog(t, EV.chave + 2.8, .4)) + .001);
  }

  // Peça 3 · quem mora junto: a caixa abre na sala; API + Postgres; o armário guarda os dados
  const trocas = [EV.troca, tChega].filter(valido);
  let versao = 0, dip = 1;
  for (const s of trocas) { if (t >= s + .4) versao++; if (t >= s && t < s + .8) dip = 1 - Math.sin(prog(t, s, .8) * Math.PI) * .9; }
  apiS.forEach((a, i) => { a.visible = i === Math.min(versao, 2) && t >= tAbre && des > 0; a.position.copy(API_S); a.position.y += pulo(t, tChega + .8, .5, .3); a.scale.setScalar(Math.max(.001, pop(t, tAbre, .4) * dip * des)); });
  pg.position.copy(PG); escala(pg, pop(t, tAbre + .3, .4) * des);
  armario.position.copy(ARM); escala(armario, pop(t, EV.armario, .45) * des);
  const guarda = trocas.some(s => t >= s + .3 && t < s + 2.2);
  armario.userData.mesh.material.emissive.set(guarda ? '#3a2a80' : '#000000');
  if (guarda) armario.scale.setScalar(1 + .05 * Math.sin(t * 9));

  // Peça 4 · a esteira: git push, caixa nova, entrega na sala, API ligada, 401
  escala(esteira, pop(t, EV.esteira, .5));
  const rodando = valido(EV.push) && t >= EV.push && t < tFimEsteira;
  const desloc = valido(EV.push) ? (Math.min(t, tFimEsteira) - EV.push) * 1.7 : 0;
  faixas.forEach((f, i) => { const L = EST.len - .3; f.position.x = ((((i * L / 10 + (t >= EV.push ? desloc : 0)) % L) + L) % L) - L / 2; });
  esteira.position.y = TOP + (rodando ? Math.sin(t * 40) * .008 : 0);
  escala(cofre, pop(t, EV.cofre, .45)); cofre.position.y = TOP + pulo(t, EV.chave, .4, .2);
  pacote.visible = valido(EV.push) && t >= EV.push && t < Math.min(EV.empacota, EV.push + 4);
  if (pacote.visible) voo(pacote, V(CASA.x, TOP + 2.6, CASA.z), V(BELT0.x, BELT0.y + .1, BELT0.z), prog(t, EV.push, .8), 1.2);
  const k2 = pop(t, EV.empacota, .4) * (1 - prog(t, tChega - .15, .3));
  escala(box2, .78 * k2);
  if (box2.visible) {
    if (t < EV.leva) box2.position.copy(BELT0);
    else if (t < EV.leva + 1.6) box2.position.lerpVectors(BELT0, BELT1, inOut(prog(t, EV.leva, 1.6)));
    else voo(box2, BELT1, V(API_S.x, PISO + .3, API_S.z), (t - EV.leva - 1.6) / .8, 1.5);
    tampaEm(box2, prog(t, EV.empacota + .3, .4));
    const l = t >= EV.empacota + .65; box2.userData.lacre.visible = l; box2.userData.fita.visible = l;
  }
  escala(placa401, pop(t, EV.resp401, .45) * (1 - prog(t, EV.tituloEsteira + 3.4, .4)));
  placa401.rotation.z = t >= EV.resp401 && t < EV.resp401 + .8 ? Math.sin((t - EV.resp401) * 25) * .08 * (1 - prog(t, EV.resp401, .8)) : 0;

  // Peça 5 · a vitrine repassa /api para a sala; o sistema abre no celular
  escala(vitrine, pop(t, EV.vitrine, .5));
  const VTOP = V(VIT.x - .3, TOP + 2.5, VIT.z), ATOP = V(API_S.x, PISO + 1.5, API_S.z);
  envApi.visible = valido(EV.repassa) && t >= EV.repassa && t < EV.repassa + 1.3;
  if (envApi.visible) voo(envApi, VTOP, ATOP, prog(t, EV.repassa, 1.1), 1.0);
  envResp.visible = valido(EV.repassa) && t >= EV.repassa + 1.5 && t < EV.repassa + 2.8;
  if (envResp.visible) voo(envResp, ATOP, VTOP, prog(t, EV.repassa + 1.5, 1.1), 1.0);
  escala(celular, 1.35 * pop(t, EV.celular, .5)); celular.position.y = TOP + pulo(t, EV.celular + .5, .5, .25);

  // final: confete
  confete.forEach(c => { const dt = t - EV.final; c.visible = dt > 0 && dt < 7;
    if (c.visible) { const p = c.userData.p; c.position.set(p.x + Math.sin(dt * 2 + c.userData.r) * .4, Math.max(.05, p.y - dt * 2.4 * c.userData.s), p.z); c.rotation.set(dt * 4 + c.userData.r, dt * 3, dt * 2); } });
}

function desenhaQuadro(tt) {
  cena(tt); camera_em(tt); camera.updateMatrixWorld();
  renderer.render(scene, camera);
  editor(tt); posicionaChips(tt); titulos(tt); legenda(tt); finais(tt);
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
window.__hf.buildReady['mudanca'] = preparar();
window.addEventListener('hf-seek', e => desenhaQuadro(e.detail.time));
