/* Cap 14 · simulações locais: nenhum token, senha ou request sai do navegador. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };

  // Navegação: mesma dos Caps 12 e 13, com foco preso no menu e Escape para fechar.
  const menu = $('#chapter-menu'), toggle = $('.menu-toggle'), overlay = $('.sidebar-overlay');
  let previousFocus;
  function closeMenu(restore = true) {
    menu.classList.remove('open'); overlay.classList.remove('open');
    menu.inert = true; toggle.setAttribute('aria-expanded', 'false');
    if (restore && previousFocus) previousFocus.focus();
  }
  toggle.addEventListener('click', () => {
    previousFocus = document.activeElement;
    menu.inert = false; menu.classList.add('open'); overlay.classList.add('open');
    toggle.setAttribute('aria-expanded', 'true'); $('.sidebar-close').focus();
  });
  $('.sidebar-close').addEventListener('click', () => closeMenu());
  overlay.addEventListener('click', () => closeMenu());
  $$('.sidebar-link').forEach(a => a.addEventListener('click', () => {
    closeMenu(false);
    const id = a.getAttribute('href');
    if (id.startsWith('#')) { const target = $(id); target.tabIndex = -1; target.focus({ preventScroll: true }); }
    else toggle.focus();
  }));
  document.addEventListener('keydown', event => {
    if (menu.inert) return;
    if (event.key === 'Escape') { event.preventDefault(); closeMenu(); }
    if (event.key === 'Tab') {
      const items = [...menu.querySelectorAll('a,button')], first = items[0], last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  // Copiar exatamente o texto visível do bloco (as cores não entram).
  $$('.copy-code').forEach(button => button.addEventListener('click', async () => {
    const pre = button.closest('.code-block').querySelector('pre');
    try { await navigator.clipboard.writeText(pre.textContent); button.textContent = 'Copiado ✓'; }
    catch {
      const selection = window.getSelection(), range = document.createRange();
      range.selectNodeContents(pre); selection.removeAllRanges(); selection.addRange(range);
      button.textContent = 'Selecionei: Ctrl/Cmd+C';
    }
    setTimeout(() => { button.textContent = 'Copiar'; }, 2500);
  }));

  // Quizzes: errar é permitido; o feedback explica o motivo e convida a tentar de novo.
  $$('.decision').forEach(quiz => {
    quiz.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', () => {
      quiz.querySelectorAll('[data-choice]').forEach(option => { option.removeAttribute('data-result'); option.setAttribute('aria-pressed', 'false'); });
      const correct = button.dataset.choice === 'true';
      button.dataset.result = correct ? 'correct' : 'wrong'; button.setAttribute('aria-pressed', 'true');
      quiz.querySelector('.feedback').textContent = (correct ? '✓ Isso! ' : 'Ainda não. ') + quiz.dataset.explanation + (correct ? '' : ' Tente outra alternativa.');
    }));
  });

  // Um vídeo por vez: dar play em um pausa os outros.
  $$('video').forEach(v => v.addEventListener('play', () => $$('video').forEach(o => { if (o !== v) o.pause(); })));

  // ───────── Contas: SHA-256 e HMAC em JavaScript puro ─────────
  // Escritas aqui (e não com crypto.subtle) para o capítulo funcionar aberto direto do arquivo, sem internet.
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  function sha256(msg) {
    let h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const len = msg.length, total = ((len + 9 + 63) >> 6) << 6;
    const data = new Uint8Array(total); data.set(msg); data[len] = 0x80;
    const view = new DataView(data.buffer);
    view.setUint32(total - 8, Math.floor(len / 0x20000000)); view.setUint32(total - 4, (len * 8) >>> 0);
    const w = new Uint32Array(64);
    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, hh] = h;
      for (let i = 0; i < 64; i++) {
        const t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
        const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
        hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h = [h[0] + a, h[1] + b, h[2] + c, h[3] + d, h[4] + e, h[5] + f, h[6] + g, h[7] + hh].map(x => x >>> 0);
    }
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    h.forEach((x, i) => ov.setUint32(i * 4, x));
    return out;
  }
  const junta = (...partes) => { const r = new Uint8Array(partes.reduce((n, p) => n + p.length, 0)); let o = 0; partes.forEach(p => { r.set(p, o); o += p.length; }); return r; };
  function hmacSha256(chave, msg) {
    if (chave.length > 64) chave = sha256(chave);
    const bloco = new Uint8Array(64); bloco.set(chave);
    const ipad = bloco.map(b => b ^ 0x36), opad = bloco.map(b => b ^ 0x5c);
    return sha256(junta(opad, sha256(junta(ipad, msg))));
  }
  const utf8 = texto => new TextEncoder().encode(texto);
  const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const deB64url = texto => {
    let s = texto.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    return new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
  };
  const assinar = (cabecalhoEPayload, segredo) => b64url(hmacSha256(utf8(segredo), utf8(cabecalhoEPayload)));
  window.__cap14 = { sha256, hmacSha256, assinar, b64url, utf8 };   // usado só na conferência do material

  // ───────── LAB 01 · passa, 401 ou 403 ─────────
  const casos = [
    ['Alguém pede a lista de produtos sem mostrar crachá nenhum.', '401', 'A API não sabe quem está pedindo. Sem crachá: 401.'],
    ['Caio, vendedor, fez login e pede a lista de produtos. A regra da empresa: vendedor pode consultar.', '200', 'A API sabe quem é e o cargo permite. Passa.'],
    ['Caio, vendedor, fez login e tenta excluir um produto. A regra da empresa: só a administradora exclui.', '403', 'A API sabe que é o Caio. O problema é o cargo: 403.'],
    ['Marina, administradora, fez login e exclui um produto.', '200', 'Crachá válido e cargo com permissão. Passa.'],
    ['Caio fez login ontem. Hoje ele usa o mesmo crachá, que já venceu, para consultar clientes.', '401', 'Crachá vencido é crachá que não vale. A API volta a não saber quem é: 401.'],
    ['Um visitante sem crachá envia e-mail e senha corretos para fazer login.', '200', 'O login é a recepção. Não faz sentido exigir crachá de quem veio buscar o crachá. Passa.'],
    ['Alguém rabisca o próprio crachá, troca o cargo para administrador e tenta excluir um cliente.', '401', 'Crachá alterado não vale: o selo denuncia. A API não confia em nada do que está escrito nele, nem no nome: 401.'],
    ['Caio, vendedor, com crachá válido, tenta abrir a lista de funcionários, que só a administradora vê.', '403', 'Crachá válido, cargo sem permissão: 403.']
  ];
  let casoAtual = 0, acertos = 0, respondido = false;
  function mostrarCaso() {
    respondido = false;
    $('#st-cenario').textContent = `Caso ${casoAtual + 1} de ${casos.length}. ${casos[casoAtual][0]}`;
    $$('.status-choices button').forEach(b => { b.removeAttribute('data-result'); b.disabled = false; });
    $('#st-feedback').textContent = 'Qual é a resposta da API?';
    $('#st-placar').textContent = `Acertos de primeira: ${acertos}`;
    $('#st-next').disabled = true;
  }
  $$('.status-choices button').forEach(button => button.addEventListener('click', () => {
    const [, certo, porque] = casos[casoAtual], ok = button.dataset.st === certo;
    if (ok) {
      if (!respondido) acertos++;
      button.dataset.result = 'correct';
      $$('.status-choices button').forEach(b => { b.disabled = true; });
      $('#st-next').disabled = false;
      const fim = casoAtual === casos.length - 1;
      $('#st-feedback').textContent = '✓ ' + porque + (fim ? ` Fim: ${acertos} de ${casos.length} de primeira.` : '');
      $('#st-next').textContent = fim ? 'Fim dos casos' : 'Próximo caso →';
      if (fim) $('#st-next').disabled = true;
      $('#st-placar').textContent = `Acertos de primeira: ${acertos}`;
    } else {
      button.dataset.result = 'wrong';
      $('#st-feedback').textContent = 'Ainda não. Pergunte primeiro: a API sabe quem é? Se sabe, o cargo permite? Tente de novo.';
    }
    respondido = true;
  }));
  $('#st-next').addEventListener('click', () => { casoAtual++; mostrarCaso(); });
  $('#st-reset').addEventListener('click', () => { casoAtual = 0; acertos = 0; $('#st-next').textContent = 'Próximo caso →'; mostrarCaso(); });
  mostrarCaso();

  // ───────── LAB 02 · moedor de senhas (versão simplificada, declarada no texto) ─────────
  const RODADAS = 1000;
  let ultimoMoido = null;
  function sortearSal() {
    const sal = new Uint8Array(9);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(sal);
    else sal.forEach((_, i) => { sal[i] = Math.floor(Math.random() * 256); });
    return sal;
  }
  function moer(senha, sal) {
    let h = sha256(junta(sal, utf8(senha)));
    for (let i = 1; i < RODADAS; i++) h = sha256(junta(h, sal));
    return b64url(h);
  }
  $('#mo-moer').addEventListener('click', () => {
    const senha = $('#mo-senha').value;
    if (!senha) { $('#mo-feedback').textContent = 'Digite uma senha para moer.'; return; }
    const sal = sortearSal(), hash = moer(senha, sal);
    ultimoMoido = { sal, hash };
    const item = el('li');
    item.append(el('i', '', 'sal '), el('b', '', b64url(sal)), el('i', '', '  ·  resultado '), document.createTextNode(hash));
    $('#mo-lista').append(item);
    const n = $('#mo-lista').children.length;
    $('#mo-feedback').textContent = n === 1
      ? 'Este é o texto que iria para o banco: o sal e o resultado. A senha não aparece. Clique em “Moer” de novo, com a mesma senha.'
      : 'Mesma senha, sal diferente, resultado diferente. Quem olha o banco não consegue nem dizer que duas pessoas têm a mesma senha. Agora confira uma tentativa contra o último.';
  });
  $('#mo-limpar').addEventListener('click', () => {
    $('#mo-lista').replaceChildren(); ultimoMoido = null;
    $('#mo-feedback').textContent = 'Clique em “Moer” duas vezes com a mesma senha e compare os dois resultados.';
  });
  $('#mo-conferir').addEventListener('click', () => {
    if (!ultimoMoido) { $('#mo-feedback').textContent = 'Moa uma senha primeiro.'; return; }
    const tentativa = $('#mo-tentativa').value, refeito = moer(tentativa, ultimoMoido.sal);
    $('#mo-feedback').textContent = refeito === ultimoMoido.hash
      ? `✓ Confere. A tentativa “${tentativa}”, moída com o sal guardado, deu exatamente o mesmo resultado. É assim que o login funciona: a API nunca precisou saber a senha.`
      : `✗ Não confere. “${tentativa}” moída com o mesmo sal deu ${refeito.slice(0, 12)}…, diferente do guardado. A API só sabe dizer “não bateu”. Ela não sabe o quanto você chegou perto.`;
  });

  // ───────── LAB 03 · raio-x do crachá ─────────
  const campoToken = $('#rx-token'), campoSegredo = $('#rx-segredo');
  const dataHora = segundos => new Date(segundos * 1000).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' });
  function duracao(segundos) {
    const s = Math.abs(Math.round(segundos));
    if (s < 90) return `${s} segundos`;
    if (s < 5400) return `${Math.round(s / 60)} minutos`;
    if (s < 172800) return `${(s / 3600).toFixed(1).replace('.', ',')} horas`;
    return `${Math.round(s / 86400)} dias`;
  }
  function lerToken(token) {
    const partes = token.trim().split('.');
    if (partes.length !== 3) return { erro: `Um JWT tem três partes separadas por ponto. Aqui há ${partes.length}.` };
    try { return { partes, cab: JSON.parse(deB64url(partes[0])), pay: JSON.parse(deB64url(partes[1])) }; }
    catch { return { erro: 'As duas primeiras partes não são JSON em Base64URL. Confira se o token veio inteiro e sem aspas.' }; }
  }
  function raioX() {
    const texto = campoToken.value.trim(), selo = $('#rx-selo'), leitura = $('#rx-leitura');
    leitura.replaceChildren(); selo.removeAttribute('data-ok');
    if (!texto) {
      $('#rx-cab').textContent = ''; $('#rx-pay').textContent = ''; selo.textContent = '—';
      $('#rx-feedback').textContent = 'Cole um token no campo acima ou clique em “Emitir crachá do Caio”.';
      return;
    }
    const lido = lerToken(texto);
    if (lido.erro) {
      $('#rx-cab').textContent = ''; $('#rx-pay').textContent = ''; selo.textContent = '—';
      $('#rx-feedback').textContent = lido.erro; return;
    }
    const { partes, cab, pay } = lido;
    $('#rx-cab').textContent = JSON.stringify(cab, null, 2);
    $('#rx-pay').textContent = JSON.stringify(pay, null, 2);
    const linha = (rotulo, valor, alerta) => { const li = el('li'); li.append(el('b', '', rotulo + ': '), document.createTextNode(valor)); if (alerta) li.dataset.alerta = 'true'; leitura.append(li); };
    const agora = Date.now() / 1000;
    if (pay.sub !== undefined) linha('De quem é', pay.sub);
    if (pay.role !== undefined) linha('Cargo', pay.role);
    if (typeof pay.iat === 'number') linha('Emitido em', dataHora(pay.iat));
    let vencido = false;
    if (typeof pay.exp === 'number') {
      vencido = pay.exp <= agora;
      linha('Vale até', dataHora(pay.exp) + (vencido ? ` · vencido há ${duracao(agora - pay.exp)}` : ` · ainda vale por ${duracao(pay.exp - agora)}`), vencido);
    } else linha('Validade', '⚠️ este crachá não tem data de vencimento', true);
    Object.keys(pay).filter(k => /senha|password|hash/i.test(k)).forEach(k => linha('⚠️ Dado sensível', `o campo “${k}” está legível para qualquer pessoa`, true));

    if (cab.alg !== 'HS256') {
      selo.textContent = `Este Raio-X confere selos HS256. O cabeçalho diz ${cab.alg}.`; selo.dataset.ok = 'false';
      $('#rx-feedback').textContent = 'O algoritmo do selo não é o que o capítulo pede. Veja o item 12 da BugZilla.';
      return;
    }
    const confere = assinar(`${partes[0]}.${partes[1]}`, campoSegredo.value) === partes[2];
    selo.dataset.ok = String(confere);
    selo.textContent = confere ? '✓ Selo confere' : '✗ Selo NÃO confere';
    const quem = `${pay.sub ?? 'alguém'} · ${pay.role ?? 'sem cargo'}`;
    $('#rx-feedback').textContent = !confere
      ? 'A conta refeita com o segredo deu outro resultado. Ou o conteúdo foi alterado depois de assinado, ou o segredo usado na conferência não é o da API. A catraca recusa este crachá: 401.'
      : vencido ? 'O selo está perfeito, mas a validade passou. A catraca recusa: 401. É preciso fazer login de novo.'
      : `Selo certo e dentro da validade. A catraca anotaria: ${quem}.`;
  }
  function emitir(payload) {
    const corpo = `${b64url(utf8('{"alg":"HS256"}'))}.${b64url(utf8(JSON.stringify(payload)))}`;
    campoToken.value = `${corpo}.${assinar(corpo, campoSegredo.value)}`;
    raioX();
  }
  $('#rx-exemplo').addEventListener('click', () => {
    const agora = Math.floor(Date.now() / 1000);
    emitir({ sub: 'caio@gestorpro.com', role: 'VENDEDOR', iat: agora, exp: agora + 7200 });
  });
  $('#rx-adulterar').addEventListener('click', () => {
    const lido = lerToken(campoToken.value);
    if (lido.erro) { $('#rx-feedback').textContent = 'Emita ou cole um crachá antes de alterar.'; return; }
    const novo = b64url(utf8(JSON.stringify({ ...lido.pay, role: 'ADMIN' })));
    campoToken.value = `${lido.partes[0]}.${novo}.${lido.partes[2]}`;   // o selo antigo fica
    raioX();
  });
  $('#rx-reassinar').addEventListener('click', () => {
    const lido = lerToken(campoToken.value);
    if (lido.erro) { $('#rx-feedback').textContent = 'Emita ou cole um crachá antes de assinar.'; return; }
    const corpo = `${lido.partes[0]}.${lido.partes[1]}`;
    campoToken.value = `${corpo}.${assinar(corpo, campoSegredo.value)}`;
    raioX();
    if (lido.cab.alg === 'HS256') $('#rx-feedback').textContent += ' Você acabou de fabricar um selo válido, porque tinha o segredo. Quem não tem não consegue.';
  });
  campoToken.addEventListener('input', raioX);
  campoSegredo.addEventListener('input', raioX);
  $('#rx-exemplo').click();

  // ───────── LAB 04 · a catraca ─────────
  // Cada passo é um estado completo: voltar ou trocar de viagem nunca acumula efeitos.
  const ORDEM = ['cliente', 'catraca', 'regras', 'porta', 'controller', 'service', 'banco'];
  const NINGUEM = 'ninguém ainda';
  const viagens = {
    login: {
      pedido: 'POST /auth/login   ·   {"email": "caio@gestorpro.com", "senha": "caio123"}   ·   sem cabeçalho Authorization',
      passos: [
        { em: 'cliente', quem: NINGUEM, texto: 'O Caio ainda não tem crachá. Ele envia e-mail e senha para a recepção.' },
        { em: 'catraca', quem: 'ninguém (não há crachá)', texto: 'A catraca procura o cabeçalho Authorization. Não há. Ela não barra ninguém: só anota que ninguém se identificou e deixa a requisição seguir.' },
        { em: 'regras', quem: 'ninguém (não há crachá)', texto: 'O quadro de regras olha a rota: POST /auth/login está liberada para todos. É a recepção. Não faz sentido exigir crachá de quem veio buscar o crachá.' },
        { em: 'porta', quem: 'ninguém (não há crachá)', texto: 'O @Valid confere o formulário: e-mail e senha preenchidos. Passa.' },
        { em: 'controller', quem: 'ninguém (não há crachá)', texto: 'O AuthController recebe o formulário e repassa para o AuthService.' },
        { em: 'banco', quem: 'ninguém (não há crachá)', texto: 'O Service pede ao banco o usuário com esse e-mail. Volta o cadastro do Caio, com o hash da senha.' },
        { em: 'service', quem: 'Caio, a partir de agora', texto: 'O moedor confere: a senha digitada, moída com o sal guardado, dá o mesmo hash. A máquina de crachás emite o JWT com e-mail, cargo, validade e selo.', resposta: '200 OK · {"token": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIi..."}' }
      ]
    },
    com: {
      pedido: 'GET /produtos   ·   Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIi...   (crachá do Caio)',
      passos: [
        { em: 'cliente', quem: NINGUEM, texto: 'O Caio pede a lista de produtos e manda o crachá no cabeçalho.' },
        { em: 'catraca', quem: 'caio@gestorpro.com · VENDEDOR', texto: 'A catraca lê o crachá, refaz a conta do selo com o segredo e compara: confere. A validade não passou. Ela anota quem é e qual o cargo, sem consultar o banco.' },
        { em: 'regras', quem: 'caio@gestorpro.com · VENDEDOR', texto: 'O quadro de regras olha a rota: GET /produtos exige crachá. Há um crachá válido. Passa.' },
        { em: 'porta', quem: 'caio@gestorpro.com · VENDEDOR', texto: 'Um GET não traz formulário. Não há o que o @Valid conferir.' },
        { em: 'controller', quem: 'caio@gestorpro.com · VENDEDOR', texto: 'O ProdutoController recebe o pedido, como no Cap 13. Nada mudou daqui para dentro.' },
        { em: 'service', quem: 'caio@gestorpro.com · VENDEDOR', texto: 'O ProdutoService pede a lista ao Repository.' },
        { em: 'banco', quem: 'caio@gestorpro.com · VENDEDOR', texto: 'O banco devolve os produtos, o Service converte para DTO e a resposta volta.', resposta: '200 OK · [{"id": 1, "nome": "Teclado Mecânico", ...}]' }
      ]
    },
    sem: {
      pedido: 'GET /produtos   ·   sem cabeçalho Authorization',
      passos: [
        { em: 'cliente', quem: NINGUEM, texto: 'Alguém pede a lista de produtos sem enviar crachá.' },
        { em: 'catraca', quem: 'ninguém (não há crachá)', texto: 'A catraca não encontra o cabeçalho. Anota que ninguém se identificou e deixa seguir.' },
        { em: 'regras', barrado: true, quem: 'ninguém (não há crachá)', texto: 'O quadro de regras olha a rota: GET /produtos exige crachá. Ninguém se identificou. A requisição para aqui. Controller, Service e banco nunca ficam sabendo que ela existiu.', resposta: '401 Unauthorized · {"status": 401, "erro": "Não autenticado", ...}' }
      ]
    },
    falso: {
      pedido: 'DELETE /produtos/1   ·   Authorization: Bearer eyJ...   (cargo trocado para ADMIN, selo antigo)',
      passos: [
        { em: 'cliente', quem: NINGUEM, texto: 'O Caio abriu o próprio crachá, trocou VENDEDOR por ADMIN, manteve o selo e enviou.' },
        { em: 'catraca', quem: 'ninguém (crachá recusado)', texto: 'A catraca refaz a conta do selo com o segredo. O resultado não bate com o selo que veio: o conteúdo foi alterado. O crachá inteiro é descartado. O “ADMIN” escrito nele nunca chega a ser lido.' },
        { em: 'regras', barrado: true, quem: 'ninguém (crachá recusado)', texto: 'Para o quadro de regras, é como se não houvesse crachá. A rota exige um. Para aqui.', resposta: '401 Unauthorized · {"status": 401, "erro": "Não autenticado", ...}' }
      ]
    },
    cargo: {
      pedido: 'DELETE /produtos/1   ·   Authorization: Bearer eyJ...   (crachá verdadeiro do Caio)',
      passos: [
        { em: 'cliente', quem: NINGUEM, texto: 'O Caio, com o crachá verdadeiro, tenta excluir um produto.' },
        { em: 'catraca', quem: 'caio@gestorpro.com · VENDEDOR', texto: 'O selo confere e a validade não passou. A catraca anota: Caio, VENDEDOR.' },
        { em: 'regras', barrado: true, quem: 'caio@gestorpro.com · VENDEDOR', texto: 'O quadro de regras olha a rota e o verbo: excluir produto exige o cargo ADMIN. O crachá diz VENDEDOR. A API sabe quem é, e a resposta é não. (Esta regra entra no Encontro B.)', resposta: '403 Forbidden · {"status": 403, "erro": "Acesso negado", ...}' }
      ]
    }
  };
  let viagem = 'login', passo = 0;
  function desenharCatraca() {
    const lista = viagens[viagem].passos, atual = lista[passo];
    $('#ct-pedido').textContent = viagens[viagem].pedido;
    const visitados = new Set(lista.slice(0, passo).map(p => p.em));
    const terminouBarrado = passo === lista.length - 1 && !!atual.barrado;
    $$('#ct-trilha > div').forEach(caixa => {
      const nome = caixa.dataset.st;
      caixa.classList.toggle('active', nome === atual.em && !atual.barrado);
      caixa.classList.toggle('blocked', nome === atual.em && !!atual.barrado);
      caixa.classList.toggle('visited', nome !== atual.em && visitados.has(nome));
      caixa.classList.toggle('skipped', terminouBarrado && ORDEM.indexOf(nome) > ORDEM.indexOf(atual.em));
    });
    $('#ct-quem').textContent = atual.quem;
    $('#ct-legenda').textContent = atual.texto;
    $('#ct-resposta').textContent = atual.resposta ? 'Resposta: ' + atual.resposta : '';
    $('#ct-passo').textContent = `Passo ${passo + 1} de ${lista.length}`;
    $('#ct-prev').disabled = passo === 0;
    $('#ct-next').disabled = passo === lista.length - 1;
  }
  $$('[data-fluxo]').forEach(botao => botao.addEventListener('click', () => {
    viagem = botao.dataset.fluxo; passo = 0;
    $$('[data-fluxo]').forEach(b => b.setAttribute('aria-checked', String(b === botao)));
    desenharCatraca();
  }));
  $('#ct-prev').addEventListener('click', () => { if (passo > 0) { passo--; desenharCatraca(); } });
  $('#ct-next').addEventListener('click', () => { if (passo < viagens[viagem].passos.length - 1) { passo++; desenharCatraca(); } });
  $('#ct-reset').addEventListener('click', () => { passo = 0; desenharCatraca(); });
  desenharCatraca();

  // ───────── LAB 05 · matriz viva ─────────
  const QUEM = ['sem crachá', 'Caio (VENDEDOR)', 'Marina (ADMIN)'];
  const matriz = [
    ['GET /produtos', [401, 200, 200], 'consultar é permitido aos dois cargos'],
    ['POST /clientes', [401, 201, 201], 'cadastrar cliente é permitido aos dois cargos'],
    ['PUT /produtos/1', [401, 403, 200], 'editar produto exige ADMIN'],
    ['POST /fornecedores', [401, 403, 201], 'cadastrar fornecedor exige ADMIN'],
    ['DELETE /clientes/1', [401, 403, 204], 'excluir qualquer cadastro exige ADMIN'],
    ['GET /usuarios', [401, 403, 200], 'gerenciar usuários exige ADMIN'],
    ['GET /auth/eu', [401, 200, 200], 'qualquer pessoa com crachá pode ver os próprios dados'],
    ['POST /auth/login', [200, 200, 200], 'o login é a recepção e fica aberto']
  ];
  const corpoMatriz = $('#mz-corpo');
  function explicar(rota, status, coluna, regra) {
    if (status === 401) return `${rota} · ${QUEM[coluna]}: 401. A API não sabe quem está pedindo, então nem chega a olhar cargo.`;
    if (status === 403) return `${rota} · ${QUEM[coluna]}: 403. O crachá vale, mas ${regra}.`;
    return `${rota} · ${QUEM[coluna]}: ${status}. Passa, porque ${regra}.`;
  }
  function abrirCelula(botao, falar = true) {
    const status = Number(botao.dataset.status);
    botao.textContent = status; botao.dataset.aberta = 'true';
    botao.dataset.tipo = status === 401 ? '401' : status === 403 ? '403' : 'ok';
    if (falar) {
      $$('.mz-cell').forEach(b => b.removeAttribute('data-ativa')); botao.dataset.ativa = 'true';
      $('#mz-legenda').textContent = explicar(botao.dataset.rota, status, Number(botao.dataset.coluna), botao.dataset.regra);
    }
    const abertas = $$('.mz-cell[data-aberta="true"]').length;
    $('#mz-placar').textContent = `${abertas} de ${matriz.length * 3} células abertas`;
  }
  matriz.forEach(([rota, status, regra]) => {
    const tr = el('tr'), td = el('td'); td.append(el('code', '', rota)); tr.append(td);
    status.forEach((s, coluna) => {
      const celula = el('td'), botao = el('button', 'mz-cell', '?');
      botao.type = 'button'; botao.dataset.status = s; botao.dataset.rota = rota; botao.dataset.coluna = coluna; botao.dataset.regra = regra;
      botao.setAttribute('aria-label', `${rota}, ${QUEM[coluna]}: revelar a resposta`);
      botao.addEventListener('click', () => abrirCelula(botao));
      celula.append(botao); tr.append(celula);
    });
    corpoMatriz.append(tr);
  });
  $('#mz-placar').textContent = `0 de ${matriz.length * 3} células abertas`;
  $('#mz-revelar').addEventListener('click', () => {
    $$('.mz-cell').forEach(b => abrirCelula(b, false));
    $('#mz-legenda').textContent = 'Leia por colunas: sem crachá é sempre 401, menos na recepção. Nas colunas com crachá, a diferença entre os dois cargos é só 403 ou passa.';
  });
  $('#mz-reset').addEventListener('click', () => {
    $$('.mz-cell').forEach(b => { b.textContent = '?'; b.removeAttribute('data-aberta'); b.removeAttribute('data-tipo'); b.removeAttribute('data-ativa'); });
    $('#mz-legenda').textContent = 'Clique em uma célula com “?”.';
    $('#mz-placar').textContent = `0 de ${matriz.length * 3} células abertas`;
  });

  // ───────── LAB 06 · a coluna do ESTOQUISTA ─────────
  const estoquista = [
    ['Consultar produtos, clientes e fornecedores (GET)', 'pode', 'a Marina disse que ele pode “consultar o que quiser”.'],
    ['Cadastrar e editar produtos', 'pode', 'é o trabalho dele: “cadastrar e corrigir produtos”.'],
    ['Cadastrar e editar clientes', '403', '“não quero ele mexendo em cliente”.'],
    ['Cadastrar e editar fornecedores', '403', '“nem em fornecedor”.'],
    ['Excluir qualquer cadastro', '403', '“excluir continua só comigo”. Vale até para produto.'],
    ['Gerenciar usuários', '403', '“mexer em usuário continua só comigo”.'],
    ['Ver os próprios dados (GET /auth/eu)', 'pode', 'todo mundo com crachá pode ver quem é.']
  ];
  const linhasEq = $('#eq-linhas');
  estoquista.forEach(([texto], i) => {
    const label = el('label'), select = el('select');
    label.append(document.createTextNode(texto));
    [['', 'Escolha…'], ['pode', 'pode'], ['403', '403 · não pode']].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; select.append(o); });
    select.dataset.linha = i; label.append(select); linhasEq.append(label);
  });
  $('#eq-check').addEventListener('click', () => {
    const erros = []; let vazios = 0;
    $$('#eq-linhas select').forEach(select => {
      const [texto, certo, porque] = estoquista[select.dataset.linha], label = select.closest('label');
      if (!select.value) { vazios++; label.removeAttribute('data-result'); return; }
      const ok = select.value === certo; label.dataset.result = ok ? 'correct' : 'wrong';
      if (!ok) erros.push(`${texto}: ${porque}`);
    });
    const feedback = $('#eq-feedback');
    if (vazios) feedback.textContent = `Faltam ${vazios} linha(s).` + (erros.length ? ' Já há o que rever: ' + erros.join(' ') : '');
    else if (erros.length) feedback.textContent = 'Ainda não. Releia o pedido da Marina. ' + erros.join(' ');
    else feedback.textContent = '✓ Essa é a coluna. Repare na linha de excluir: o estoquista cadastra e edita produtos, mas não exclui. É o tipo de detalhe que precisa estar escrito no prompt.';
  });
  $('#eq-reset').addEventListener('click', () => {
    $$('#eq-linhas select').forEach(select => { select.value = ''; select.closest('label').removeAttribute('data-result'); });
    $('#eq-feedback').textContent = 'Faça suas escolhas e confira.';
  });

  // ───────── Termo de aceite (marcações guardadas neste navegador) ─────────
  const aceite = [
    ['A MATRIZ'],
    ['GET /produtos, /clientes e /fornecedores', '401 · 200 · 200'],
    ['GET /produtos/ID', '401 · 200 · 200'],
    ['POST /clientes', '401 · 201 · 201'],
    ['PUT /clientes/ID', '401 · 200 · 200'],
    ['POST /produtos', '401 · 403 · 201'],
    ['PUT /produtos/ID', '401 · 403 · 200'],
    ['POST /fornecedores', '401 · 403 · 201'],
    ['PUT /fornecedores/ID', '401 · 403 · 200'],
    ['DELETE /clientes/ID', '401 · 403 · 204'],
    ['DELETE /produtos/ID', '401 · 403 · 204'],
    ['DELETE /fornecedores/ID', '401 · 403 · 204'],
    ['GET /usuarios', '401 · 403 · 200'],
    ['PUT /usuarios/ID/role', '401 · 403 · 200'],
    ['GET /auth/eu', '401 · 200 · 200'],
    ['O QUE NÃO PODE TER QUEBRADO'],
    ['GET /produtos/999999 com crachá', '404, com “Produto não encontrado”'],
    ['POST /produtos inválido com o crachá da Marina', '400, com os campos'],
    ['O QUE NÃO PODE VAZAR NEM SER BURLADO'],
    ['Token com uma letra do meio trocada', '401'],
    ['Registro enviando "role": "ADMIN"', '201, e o cargo que volta é VENDEDOR'],
    ['Respostas do registro, do login, de /usuarios e de /auth/eu', 'nenhuma traz senha nem hash'],
    ['Coluna senha no banco (SELECT em usuarios)', 'todas começam com $2a$'],
    ['Rebaixar a única ADMIN', '409']
  ];
  const CHAVE = 'cap14:aceite';
  let feitos = [];
  try { feitos = JSON.parse(localStorage.getItem(CHAVE)) || []; } catch { feitos = []; }
  const totalAceite = aceite.filter(l => l.length === 2).length;
  function statusAceite() {
    const n = $$('#ac-lista input:checked').length;
    $('#ac-status').textContent = n === totalAceite
      ? `✓ ${n} de ${totalAceite}. A segurança da sua API está conferida por você. Agora sim: pode assinar.`
      : `${n} de ${totalAceite} linhas conferidas.`;
  }
  aceite.forEach((linha, i) => {
    const li = el('li');
    if (linha.length === 1) { li.className = 'grupo'; li.textContent = linha[0]; $('#ac-lista').append(li); return; }
    const label = el('label'), caixa = el('input'), texto = el('div');
    caixa.type = 'checkbox'; caixa.checked = feitos.includes(i); li.dataset.feito = String(caixa.checked);
    texto.append(el('b', '', linha[0]), el('span', '', linha[1]));
    caixa.addEventListener('change', () => {
      li.dataset.feito = String(caixa.checked);
      feitos = $$('#ac-lista input').map((c, n) => [c, n]).filter(([c]) => c.checked).map(([c]) => Number(c.dataset.i));
      try { localStorage.setItem(CHAVE, JSON.stringify(feitos)); } catch { /* sem armazenamento: as marcações valem só nesta visita */ }
      statusAceite();
    });
    caixa.dataset.i = i;
    label.append(caixa, texto); li.append(label); $('#ac-lista').append(li);
  });
  $('#ac-reset').addEventListener('click', () => {
    $$('#ac-lista input').forEach(c => { c.checked = false; c.closest('li').dataset.feito = 'false'; });
    feitos = []; try { localStorage.removeItem(CHAVE); } catch { /* idem */ }
    statusAceite();
  });
  statusAceite();
})();
