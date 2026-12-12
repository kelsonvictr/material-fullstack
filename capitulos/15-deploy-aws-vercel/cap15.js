/* Cap 15 · navegação, mapa da arquitetura, IP do servidor, lista de saída e Liga Pontos.
   Nada sai do navegador: IP, marcações e progresso do jogo ficam no localStorage. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const guarda = {
    le(chave) { try { return localStorage.getItem(chave); } catch { return null; } },
    grava(chave, valor) { try { valor === null ? localStorage.removeItem(chave) : localStorage.setItem(chave, valor); } catch { /* sem armazenamento: vale só nesta visita */ } }
  };

  // Navegação: mesma dos Caps 12 a 14, com foco preso no menu e Escape para fechar.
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

  // Copiar exatamente o texto visível do bloco (cores e marca-texto não entram).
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

  // ───────── Mapa: dois caminhos, um passo por clique (sem autoplay) ─────────
  const CAMINHOS = {
    deploy: [
      { nos: ['voce', 'github'], fios: ['voce-github'], fala: '1 de 4 · Você pede, o agente faz o commit e o git push. O código sai do notebook e vai para o GitHub.' },
      { nos: ['github', 'esteira'], fios: ['github-esteira'], fala: '2 de 4 · O push liga a esteira. Ninguém aperta botão: o GitHub Actions começa sozinho.' },
      { nos: ['esteira', 'api'], fios: ['esteira-api'], fala: '3 de 4 · A esteira confere a planta, monta a caixa nova da API, leva até a sala e liga. A API está atualizada.' },
      { nos: ['github', 'vitrine'], fios: ['github-vitrine'], fala: '4 de 4 · O front tem a esteira dele: a Vercel acompanha o repositório e publica a cada push.' }
    ],
    pedido: [
      { nos: ['cel', 'vitrine'], fios: ['cel-vitrine'], fala: '1 de 3 · O cliente abre o site no celular. Ele conversa só com a Vercel, com cadeado (HTTPS).' },
      { nos: ['vitrine', 'api'], fios: ['vitrine-api'], fala: '2 de 3 · Tudo o que começa com /api a Vercel repassa para o servidor, na porta 8080.' },
      { nos: ['api', 'banco'], fios: ['api-banco'], fala: '3 de 3 · A API confere o crachá e fala com o banco, que mora ao lado e não tem porta para a rua.' }
    ]
  };
  const mapa = $('#mapa'), fala = $('#mapa-fala'), prox = $('#mapa-prox');
  let modo = null, passo = -1;
  function pintaMapa() {
    $$('.m-no,.m-fio').forEach(n => n.classList.remove('on'));
    if (!modo) return;
    const p = CAMINHOS[modo][passo];
    p.nos.forEach(id => { const n = $(`.m-no[data-no="${id}"]`); n.classList.add('on'); n.classList.add('foi'); });
    p.fios.forEach(id => $(`.m-fio[data-fio="${id}"]`).classList.add('on'));
    fala.textContent = p.fala;
    const fim = passo === CAMINHOS[modo].length - 1;
    prox.disabled = fim; prox.textContent = fim ? 'Fim deste caminho ✓' : 'Próximo passo →';
  }
  function comeca(qual) { modo = qual; passo = 0; mapa.dataset.modo = qual; $$('.m-no').forEach(n => n.classList.remove('foi')); pintaMapa(); }
  $('#mapa-deploy').addEventListener('click', () => comeca('deploy'));
  $('#mapa-pedido').addEventListener('click', () => comeca('pedido'));
  prox.addEventListener('click', () => { if (modo && passo < CAMINHOS[modo].length - 1) { passo++; pintaMapa(); } });

  // ───────── IP do servidor: troca SEU_IP_AQUI na página inteira ─────────
  const MARCA = 'SEU_IP_AQUI', CHAVE_IP = 'cap15:ip';
  const nosDeTexto = [];
  const andador = document.createTreeWalker($('#conteudo'), NodeFilter.SHOW_TEXT);
  while (andador.nextNode()) { const n = andador.currentNode; if (n.nodeValue.includes(MARCA)) nosDeTexto.push([n, n.nodeValue]); }
  const links = $$('a.ip-link').map(a => [a, a.getAttribute('href')]);
  const campo = $('#ip-campo'), ipFala = $('#ip-fala'), ipAviso = $('#ip-aviso');
  const ipValido = t => /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(t) && t.split('.').every(p => Number(p) <= 255);
  function aplicaIp(ip) {
    nosDeTexto.forEach(([n, original]) => { n.nodeValue = ip ? original.split(MARCA).join(ip) : original; });
    links.forEach(([a, href]) => { if (ip) a.setAttribute('href', href.replace(MARCA, ip)); else a.setAttribute('href', href); });
    ipAviso.hidden = !!ip;
    ipFala.textContent = ip ? `✓ IP guardado: ${ip}. Os comandos, links e prompts desta página já estão com ele.` : 'Nenhum IP guardado ainda.';
  }
  $('#ip-salvar').addEventListener('click', () => {
    const ip = campo.value.trim();
    if (!ipValido(ip)) { ipFala.textContent = 'Isso não parece um IP. São quatro números separados por ponto, como 54.210.33.17, sem http:// e sem porta.'; return; }
    guarda.grava(CHAVE_IP, ip); aplicaIp(ip);
  });
  $('#ip-limpar').addEventListener('click', () => { campo.value = ''; guarda.grava(CHAVE_IP, null); aplicaIp(''); });
  const ipSalvo = guarda.le(CHAVE_IP);
  if (ipSalvo && ipValido(ipSalvo)) { campo.value = ipSalvo; aplicaIp(ipSalvo); } else aplicaIp('');

  // ───────── Lista de saída ─────────
  const CHAVE_SAIDA = 'cap15:saida', caixas = $$('#saida input'), saidaFala = $('#saida-fala');
  let feitos = []; try { feitos = JSON.parse(guarda.le(CHAVE_SAIDA) || '[]'); } catch { feitos = []; }
  function pintaSaida() {
    const n = caixas.filter(c => c.checked).length;
    saidaFala.textContent = n === caixas.length ? '✓ Sala entregue. O relógio parou.' : `${n} de ${caixas.length} marcados.`;
  }
  caixas.forEach(c => {
    c.checked = feitos.includes(c.dataset.s);
    c.addEventListener('change', () => { guarda.grava(CHAVE_SAIDA, JSON.stringify(caixas.filter(x => x.checked).map(x => x.dataset.s))); pintaSaida(); });
  });
  pintaSaida();

  // ───────── Liga Pontos: dois tabuleiros, quatro paradas e os dois completos no fim ─────────
  if (window.LigaPontos && window.LigaPontosLocal && window.LIGA_CAP15_MUDANCA) {
    const cc = window.LigaPontosLocal.cc('cap15');
    const mudanca = window.LigaPontos.cria(cc, window.LIGA_CAP15_MUDANCA);
    const esteira = window.LigaPontos.cria(cc, window.LIGA_CAP15_ESTEIRA);
    mudanca.tabuleiro($('#lp-1'), { so: ['planta-sala', 'porteiro-sala'] });
    mudanca.tabuleiro($('#lp-2'), { so: ['note-caixa', 'caixa-banco'] });
    esteira.tabuleiro($('#lp-3'), { so: ['note-github', 'github-esteira', 'esteira-sala'] });
    esteira.tabuleiro($('#lp-4'), { so: ['github-vitrine', 'vitrine-sala', 'cel-vitrine'] });
    mudanca.tabuleiro($('#lp-final-1'), { final: true });
    esteira.tabuleiro($('#lp-final-2'), { final: true });
  }
})();
