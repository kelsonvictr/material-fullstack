/* Cap 13b · guia de telão. Fluxos animados passo a passo (sem autoplay), anatomias de código,
   menu e quizzes. Tudo local: nenhum request sai do navegador. Motion (motion.dev) deixa os
   movimentos mais vivos quando a CDN responde; sem ela, a Web Animations API faz o mesmo. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html !== undefined) n.innerHTML = html; return n; };
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let motion = null;
  import('https://cdn.jsdelivr.net/npm/motion@11/+esm').then(m => { motion = m; }).catch(() => {});
  function anima(alvo, quadros, opts = {}) {
    if (reduz) return Promise.resolve();
    if (motion) return motion.animate(alvo, quadros, { duration: (opts.duration ?? 600) / 1000, delay: (opts.delay ?? 0) / 1000, easing: opts.easing || [.22, 1, .36, 1] }).finished;
    const kf = Object.entries(quadros).reduce((acc, [k, v]) => { (Array.isArray(v) ? v : [v]).forEach((x, i) => { (acc[i] ||= {})[k] = x; }); return acc; }, []);
    return alvo.animate(kf, { duration: opts.duration ?? 600, delay: opts.delay ?? 0, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }).finished;
  }

  // ───────── menu lateral (mesmo do Cap 13) ─────────
  const menu = $('#chapter-menu'), toggle = $('.menu-toggle'), overlay = $('.sidebar-overlay');
  let foco;
  function fechaMenu(volta = true) {
    menu.classList.remove('open'); overlay.classList.remove('open'); menu.inert = true; toggle.setAttribute('aria-expanded', 'false');
    if (volta && foco) foco.focus();
  }
  toggle.addEventListener('click', () => { foco = document.activeElement; menu.inert = false; menu.classList.add('open'); overlay.classList.add('open'); toggle.setAttribute('aria-expanded', 'true'); $('.sidebar-close').focus(); });
  $('.sidebar-close').addEventListener('click', () => fechaMenu());
  overlay.addEventListener('click', () => fechaMenu());
  $$('.sidebar-link').forEach(a => a.addEventListener('click', () => {
    fechaMenu(false); const id = a.getAttribute('href');
    if (id.startsWith('#')) { const alvo = $(id); alvo.tabIndex = -1; alvo.focus({ preventScroll: true }); }
  }));
  document.addEventListener('keydown', e => { if (!menu.inert && e.key === 'Escape') { e.preventDefault(); fechaMenu(); } });
  // link ativo no menu conforme a seção na tela
  const links = new Map($$('.sidebar-link[href^="#"]').map(a => [a.getAttribute('href').slice(1), a]));
  const vigia = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { links.forEach(a => a.classList.remove('ativo')); links.get(e.target.id)?.classList.add('ativo'); }
  }), { rootMargin: '-35% 0px -60% 0px' });
  $$('.step-section').forEach(s => vigia.observe(s));

  // ───────── copiar código ─────────
  $$('.copy-code').forEach(b => b.addEventListener('click', async () => {
    const pre = b.closest('.code-block').querySelector('pre');
    try { await navigator.clipboard.writeText(pre.textContent); b.textContent = 'Copiado ✓'; }
    catch { const s = getSelection(), r = document.createRange(); r.selectNodeContents(pre); s.removeAllRanges(); s.addRange(r); b.textContent = 'Selecionei: Ctrl/Cmd+C'; }
    setTimeout(() => { b.textContent = 'Copiar'; }, 2500);
  }));

  // ───────── quizzes ─────────
  $$('.decision').forEach(q => q.querySelectorAll('[data-choice]').forEach(b => b.addEventListener('click', () => {
    q.querySelectorAll('[data-choice]').forEach(o => { o.removeAttribute('data-result'); o.setAttribute('aria-pressed', 'false'); });
    const ok = b.dataset.choice === 'true'; b.dataset.result = ok ? 'correct' : 'wrong'; b.setAttribute('aria-pressed', 'true');
    q.querySelector('.feedback').textContent = (ok ? '✓ Isso! ' : 'Ainda não. ') + q.dataset.explanation + (ok ? '' : ' Tente outra alternativa.');
    if (ok && !reduz) anima(b, { scale: [1, 1.04, 1] }, { duration: 420 });
  })));

  // ───────── tela cheia (telão) ─────────
  $$('[data-tela-cheia]').forEach(b => b.addEventListener('click', () => {
    const alvo = b.closest('.fluxo, .anatomia, .regua-wrap');
    if (document.fullscreenElement) document.exitFullscreen(); else alvo.requestFullscreen?.();
  }));

  /* ══════════════════════ FLUXOS ══════════════════════
     Cada fluxo tem nós fixos (posição em % do palco) e um ou mais modos (Cap 12 × Cap 13).
     Um passo pode: escrever a legenda (t), acender nós (on), mandar pacotes (p: [de, para, rótulo, classe, atraso]),
     mudar o estado de nós (s: ok | erro | novo | apagado | ''), trocar o corpo (c), mostrar/esconder (v) e o selo (r).
     Estados são cumulativos: voltar e recomeçar remontam o quadro inteiro a partir do passo 0. */
  const slot = (nome, valor, cls = '') => `<span class="slot ${cls}"><i>${nome}</i><b>${valor ?? '—'}</b></span>`;
  const linha = (txt, cls = '') => `<span class="ln ${cls}">${txt}</span>`;
  const FLUXOS = {};

  // 00 · o mapa: onde cada peça mora
  FLUXOS.mapa = {
    nos: {
      cli: [7, 50, 12, '🌐 Insomnia', 'manda JSON'],
      porta: [22, 50, 12, '🚪 porta', '@Valid'],
      ctrl: [38, 50, 14, '🎮 Controller', ''],
      serv: [56, 50, 15, '⚙️ Service', ''],
      repo: [74, 50, 13, '🗄️ Repository', ''],
      banco: [91, 50, 13, '🐘 PostgreSQL', ''],
      trat: [38, 13, 18, '🛎️ TratadorDeErros', ''],
    },
    arestas: [['cli', 'porta'], ['porta', 'ctrl'], ['ctrl', 'serv'], ['serv', 'repo'], ['repo', 'banco']],
    modos: {
      'Fornecedor · Cap 12': {
        ini: { v: { porta: false, trat: false }, c: { ctrl: linha('recebe a <b>entidade</b>'), serv: linha('só repassa'), repo: linha('save · findById'), banco: linha('fornecedores') } },
        passos: [
          { t: 'No Cap 12, o <b>JSON vira a entidade</b> logo na entrada: <code>@RequestBody Fornecedor</code>.', on: ['ctrl'], p: [['cli', 'ctrl', 'Fornecedor (JSON)']] },
          { t: 'A mesma entidade atravessa tudo, do Controller até o banco. Quem chama a API mexe direto no que é gravado.', on: ['serv', 'repo'], p: [['ctrl', 'serv', 'Fornecedor'], ['serv', 'repo', 'Fornecedor', '', 500]] },
          { t: 'E volta igualzinha. Funciona, mas deixou <b>três contas abertas</b>: id sobrescrito, 200 com null e nome vazio gravado.', on: ['banco'], p: [['repo', 'banco', 'save()'], ['banco', 'cli', 'Fornecedor inteiro', 'erro', 700]], r: ['3 contas abertas', 'erro'] },
        ],
      },
      'Produto · Cap 13': {
        ini: { v: { porta: false, trat: false }, c: { ctrl: '', serv: '', repo: linha('save · findById'), banco: linha('produtos') } },
        passos: [
          { t: '<b>Peça 1 · DTO.</b> Na fronteira, o Controller só fala com formulário e comprovante. A entidade fica do lado de dentro.', on: ['ctrl'], c: { ctrl: linha('📝 RequestDTO', 'novo') + linha('🧾 ResponseDTO', 'novo') }, s: { ctrl: 'novo' } },
          { t: '<b>Peça 2 · BigDecimal.</b> O preço é dinheiro exato, e a coluna vira <code>numeric(10,2)</code>.', on: ['banco'], c: { banco: linha('produtos') + linha('preco numeric(10,2)', 'novo') }, s: { banco: 'novo' } },
          { t: '<b>Peça 3 · A esteira.</b> No Service, <code>stream().map(...).toList()</code> converte a lista inteira.', on: ['serv'], c: { serv: linha('🏭 stream · map', 'novo') }, s: { serv: 'novo' } },
          { t: '<b>Peça 4 · 404.</b> Também no Service: <code>orElseThrow(() -&gt; ...)</code> abre a caixa do findById.', on: ['serv'], c: { serv: linha('🏭 stream · map', 'novo') + linha('🎁 orElseThrow → 404', 'novo') } },
          { t: '<b>Peça 5 · @Valid.</b> Uma porta nova, antes do Controller: confere as regras escritas no DTO.', on: ['porta'], v: { porta: true }, s: { porta: 'novo' }, c: { porta: linha('@NotBlank · @Positive', 'novo') } },
          { t: '<b>Peça 6 · Tratador.</b> Fica do lado: quando a porta barra, ele monta o 400 com o motivo de cada campo.', on: ['trat'], v: { trat: true }, s: { trat: 'novo' }, c: { trat: linha('@RestControllerAdvice', 'novo') } },
          { t: '<b>Peça 7 · @ManyToOne.</b> O Service busca o fornecedor, e o banco ganha a chave estrangeira <code>fornecedor_id</code>.', on: ['serv', 'banco'], c: { serv: linha('🏭 stream · map', 'novo') + linha('🎁 orElseThrow → 404', 'novo') + linha('🔗 busca o fornecedor', 'novo'), banco: linha('produtos') + linha('preco numeric(10,2)', 'novo') + linha('fornecedor_id → FK', 'novo') } },
          { t: 'Sete peças, as mesmas camadas do Cap 12. <b>Nada foi jogado fora:</b> cada peça encaixou num lugar que você já conhece.', on: ['porta', 'ctrl', 'serv', 'repo', 'banco', 'trat'], r: ['7 peças no lugar', 'ok'] },
        ],
      },
    },
  };

  // 01 · DTO: o mesmo POST com id, nos dois mundos
  FLUXOS.dto = {
    nos: {
      cli: [8, 30, 13, '🌐 Insomnia', 'POST'],
      entrada: [33, 30, 21, '', ''],
      lixo: [33, 82, 15, '🗑️ ignorado', 'sem vaga'],
      serv: [58, 30, 19, '⚙️ Service', ''],
      banco: [86, 30, 20, '🐘 banco', ''],
      saida: [65, 80, 25, '', ''],
    },
    arestas: [['cli', 'entrada'], ['entrada', 'serv'], ['serv', 'banco'], ['banco', 'saida'], ['saida', 'cli']],
    modos: {
      'Fornecedor · Cap 12': {
        ini: { v: { lixo: false }, t: { entrada: '🧾 Fornecedor (entidade)', saida: '🧾 resposta = a entidade' },
          c: { entrada: slot('id') + slot('nome') + slot('cnpj') + slot('categoria'), serv: linha('save(fornecedor)'), banco: linha('1 · TechDistrib') + linha('2 · Papelaria Nordeste'), saida: '' } },
        passos: [
          { t: 'Alguém manda um POST para <code>/fornecedores</code> com o <b>id de um fornecedor que já existe</b>.', on: ['cli'], p: [['cli', 'entrada', '{ "id": 1, "nome": "Mouse Ltda" … }']] },
          { t: 'O <code>@RequestBody</code> preenche a <b>entidade</b>. Ela tem vaga para tudo, inclusive para o <code>id</code>.', on: ['entrada'], c: { entrada: slot('id', '1', 'erro') + slot('nome', 'Mouse Ltda') + slot('cnpj', '11.222…') + slot('categoria', 'Periféricos') } },
          { t: 'O Service só repassa para o <code>save</code>, do jeito que veio.', on: ['serv'], p: [['entrada', 'serv', 'Fornecedor (id 1)', 'erro']] },
          { t: 'Para o JPA, <b>id preenchido = “esse já existe”</b>. Em vez de inserir, o <code>save</code> atualiza a linha 1.', on: ['banco'], p: [['serv', 'banco', 'save(id 1)', 'erro']], s: { banco: 'erro' }, c: { banco: linha('1 · Mouse Ltda ⚠️ era TechDistrib', 'erro') + linha('2 · Papelaria Nordeste') } },
          { t: 'A resposta diz <b>201 Created</b>… mas nada foi criado. A TechDistrib sumiu, sem erro nenhum.', on: ['saida', 'cli'], p: [['banco', 'saida', 'Fornecedor'], ['saida', 'cli', '201 { "id": 1 … }', 'erro', 700]], r: ['201 mentiroso', 'erro'] },
        ],
      },
      'Produto · Cap 13': {
        ini: { t: { entrada: '📝 ProdutoRequestDTO', saida: '🧾 ProdutoResponseDTO' },
          c: { entrada: slot('nome') + slot('preco') + slot('estoque') + slot('categoria') + slot('fornecedorId'), serv: '', banco: linha('1 · Teclado Mecânico') + linha('2 · Mouse Gamer'), saida: slot('id') + slot('nome') + slot('criadoEm') } },
        passos: [
          { t: 'O mesmo “ataque”: POST para <code>/produtos</code> com <code>id</code> e uma data inventada.', on: ['cli'], p: [['cli', 'entrada', '{ "id": 1, "nome": "Monitor", "criadoEm": "2000-01-01", "fornecedorId": 1 … }']] },
          { t: 'O formulário só tem as vagas que existem. <b><code>id</code> e <code>criadoEm</code> não têm onde entrar</b> e são ignorados, sem erro.', on: ['entrada', 'lixo'], p: [['entrada', 'lixo', 'id · criadoEm', 'erro']], c: { entrada: slot('nome', 'Monitor', 'ok') + slot('preco', '1450.00', 'ok') + slot('estoque', '4', 'ok') + slot('categoria', 'Monitores', 'ok') + slot('fornecedorId', '1', 'ok') } },
          { t: 'O Service monta a entidade: <code>new Produto()</code> e <b>um <code>set</code> para cada campo</b> do formulário.', on: ['serv'], p: [['entrada', 'serv', 'dto']], c: { serv: linha('new Produto()', 'novo') + linha('setNome(dto.nome())') + linha('setPreco(dto.preco())') + linha('setEstoque · setCategoria') } },
          { t: 'A data é regra do servidor: <code>setCriadoEm(LocalDateTime.now())</code>.', on: ['serv'], c: { serv: linha('new Produto()') + linha('setNome(dto.nome())') + linha('setPreco(dto.preco())') + linha('setEstoque · setCategoria') + linha('setCriadoEm(now())', 'novo') } },
          { t: '<code>save</code> sem id = <b>INSERT</b>. O banco gera o id 3. Ninguém foi sobrescrito.', on: ['banco'], p: [['serv', 'banco', 'save(produto)']], s: { banco: 'ok' }, c: { banco: linha('1 · Teclado Mecânico') + linha('2 · Mouse Gamer') + linha('3 · Monitor ✓ novo', 'ok') } },
          { t: '<code>paraResposta(salvo)</code> monta o comprovante, com o id e a data que <b>o servidor</b> decidiu.', on: ['saida'], p: [['banco', 'saida', 'Produto salvo']], s: { saida: 'novo' }, c: { saida: slot('id', '3', 'ok') + slot('nome', 'Monitor') + slot('criadoEm', 'agora', 'ok') } },
          { t: '201 Created, desta vez de verdade. <b>Quem chama a API não escolhe o id nem a data.</b>', on: ['cli'], p: [['saida', 'cli', '201 · comprovante', 'ok']], r: ['201 de verdade', 'ok'] },
        ],
      },
    },
  };

  // 02 · BigDecimal
  FLUXOS.big = {
    nos: {
      bala: [12, 26, 18, '🍬 bala', ''], chic: [12, 76, 18, '🫧 chiclete', ''],
      soma: [46, 51, 16, '➕ soma', ''], res: [82, 51, 26, '🧾 total', ''],
    },
    arestas: [['bala', 'soma'], ['chic', 'soma'], ['soma', 'res']],
    modos: {
      'double': {
        ini: { c: { bala: linha('0.1'), chic: linha('0.2'), soma: linha('double'), res: '' } },
        passos: [
          { t: '<code>double</code> guarda números em <b>binário</b>. 0.1 não cabe exato: vira o binário mais próximo.', on: ['bala'], c: { bala: linha('0.1') + linha('≈ 0.1000000000000000055…', 'erro') }, p: [['bala', 'soma', '≈ 0.1', 'erro']] },
          { t: 'Com o 0.2 acontece o mesmo.', on: ['chic'], c: { chic: linha('0.2') + linha('≈ 0.2000000000000000111…', 'erro') }, p: [['chic', 'soma', '≈ 0.2', 'erro']] },
          { t: 'Somando as aproximações, aparecem os “quebradinhos”: <b>0.30000000000000004</b>.', on: ['res'], p: [['soma', 'res', '0.1 + 0.2', 'erro']], s: { res: 'erro' }, c: { res: linha('0.30000000000000004', 'erro grande') } },
          { t: 'Para jogo e física, ótimo. <b>Para dinheiro, não.</b> Centavo errado vira troco errado, nota errada, relatório errado.', r: ['dinheiro ≠ double', 'erro'] },
        ],
      },
      'BigDecimal': {
        ini: { c: { bala: linha('0.10'), chic: linha('0.20'), soma: linha('BigDecimal'), res: '' } },
        passos: [
          { t: '<code>BigDecimal</code> guarda o número <b>em decimal, dígito por dígito</b>. 0.10 é exatamente 0.10.', on: ['bala'], p: [['bala', 'soma', '0.10', 'ok']] },
          { t: 'O 0.20 também.', on: ['chic'], p: [['chic', 'soma', '0.20', 'ok']] },
          { t: 'A soma é exata: <b>0.30</b>. Trinta centavos, redondinho.', on: ['res'], p: [['soma', 'res', '0.10 + 0.20', 'ok']], s: { res: 'ok' }, c: { res: linha('0.30', 'ok grande') } },
          { t: 'Na API, você só troca o tipo do campo: <code>private BigDecimal preco;</code>. O Jackson converte o número do JSON sozinho.', r: ['dinheiro = BigDecimal', 'ok'] },
        ],
      },
    },
  };

  // 02b · a régua de numeric(10,2): precision e scale
  FLUXOS.regua = (() => {
    const nos = {};
    for (let i = 0; i < 10; i++) nos['d' + i] = [7 + i * 8.6 + (i >= 8 ? 4 : 0), 46, 7, '', ''];
    nos.virgula = [75.6, 46, 2, '', ''];
    nos.info = [50, 86, 70, '', ''];
    const cel = (txt, cls = '') => Object.fromEntries([...Array(10)].map((_, i) => ['d' + i, `<b class="dig ${cls}">${txt[i] ?? ''}</b>`]));
    const marca = (de, ate, s) => Object.fromEntries([...Array(10)].map((_, i) => ['d' + i, i >= de && i < ate ? s : '']));
    return {
      nos, arestas: [], palco: 'baixo',
      modos: {
        'numeric(10,2)': {
          ini: { c: { ...cel('          '), virgula: '<b class="dig">,</b>', info: '' }, t: { info: '' } },
          passos: [
            { t: '<code>precision = 10</code>: o número tem <b>no máximo 10 dígitos no total</b>, contando os dois lados da vírgula.', s: marca(0, 10, 'novo'), c: { info: linha('precision = 10 → 10 casinhas', 'grande') } },
            { t: '<code>scale = 2</code>: <b>2 desses 10</b> ficam depois da vírgula. São os centavos.', s: { ...marca(0, 8, ''), ...marca(8, 10, 'ok') }, c: { info: linha('scale = 2 → as 2 últimas são centavos', 'grande') } },
            { t: 'Sobram <b>8 para os reais</b>. O maior preço possível é <b>99.999.999,99</b>.', s: { ...marca(0, 8, 'novo'), ...marca(8, 10, 'ok') }, c: { ...cel('9999999999'), info: linha('máximo: R$ 99.999.999,99', 'grande ok') } },
            { t: 'Mais de 2 casas decimais? O banco <b>arredonda</b>: 320.555 vira <b>320.56</b>.', s: marca(0, 0, ''), c: { ...cel('     32056'), info: linha('320.555 → 320.56 (arredonda)', 'grande') } },
            { t: 'Mais de 8 dígitos nos reais? O banco <b>recusa</b>: <code>numeric field overflow</code>, e a API responde 500.', s: marca(0, 10, 'erro'), c: { ...cel('1500000000'), info: linha('150000000.00 → recusado (500)', 'grande erro') } },
            { t: 'Por que 10? Não é lei: é o teto que <b>nós escolhemos</b> para o preço de uma loja. 10 é um costume comum para dinheiro; uma empresa grande usaria mais.', s: marca(0, 0, ''), c: { ...cel('          '), info: linha('“10 é o total, 2 são os centavos, sobram 8 para os reais.”', 'grande') } },
          ],
        },
      },
    };
  })();

  // 03 · a esteira (stream)
  FLUXOS.esteira = {
    nos: {
      repo: [9, 50, 15, '🗄️ findAll()', ''],
      belt: [40, 50, 24, '🏭 stream()', 'a esteira'],
      map: [40, 14, 30, '🔁 map(produto -&gt; paraResposta(produto))', ''],
      caixa: [70, 50, 18, '📦 toList()', ''],
      cli: [92, 50, 13, '🌐 JSON', ''],
    },
    arestas: [['repo', 'belt'], ['belt', 'caixa'], ['caixa', 'cli']],
    modos: {
      'Fornecedor · Cap 12': {
        ini: { v: { belt: false, map: false, caixa: false }, c: { repo: '', cli: '' } },
        passos: [
          { t: '<code>findAll()</code> devolve uma <code>List&lt;Fornecedor&gt;</code>: entidades.', on: ['repo'], c: { repo: linha('List&lt;Fornecedor&gt;') } },
          { t: 'No Cap 12 não havia conversão: o Controller devolvia <b>a entidade inteira</b>, do jeito que veio do banco.', on: ['cli'], p: [['repo', 'cli', 'List&lt;Fornecedor&gt;']], c: { cli: linha('entidades inteiras') } },
          { t: 'Com DTO, cada produto precisa virar um comprovante. Um por um. É aí que entra a esteira.', r: ['falta converter', 'erro'] },
        ],
      },
      'Produto · Cap 13': {
        ini: { c: { repo: '', belt: '', caixa: '', cli: '', map: '' } },
        passos: [
          { t: '<code>findAll()</code> devolve uma <code>List&lt;Produto&gt;</code> com três entidades.', on: ['repo'], c: { repo: linha('🟧 Teclado') + linha('🟩 Mouse') + linha('🟦 Monitor') } },
          { t: '<code>stream()</code> liga a esteira e coloca os produtos nela, <b>um atrás do outro</b>.', on: ['belt'], p: [['repo', 'belt', '3 produtos']], c: { repo: '' } },
          { t: '<code>map(...)</code> é a estação de trabalho: <b>entra Produto, sai ProdutoResponseDTO</b>. Um de cada vez.', on: ['map', 'belt'], s: { map: 'novo' },
            p: [['belt', 'caixa', '🟧 → 🧾', 'ok', 0], ['belt', 'caixa', '🟩 → 🧾', 'ok', 900], ['belt', 'caixa', '🟦 → 🧾', 'ok', 1800]] },
          { t: '<code>toList()</code> é a caixa no fim: junta os comprovantes numa <b>lista nova</b>. A lista original não muda.', on: ['caixa'], s: { caixa: 'ok' }, c: { caixa: linha('🧾 🧾 🧾') + linha('List&lt;ProdutoResponseDTO&gt;') } },
          { t: 'Entram 3 produtos, saem 3 comprovantes, na mesma ordem. O Controller devolve a lista: <b>200</b>.', on: ['cli'], p: [['caixa', 'cli', '[ 🧾, 🧾, 🧾 ]', 'ok']], r: ['200 · 3 comprovantes', 'ok'] },
        ],
      },
    },
  };

  // 04 · 404: o mesmo GET de um id que não existe
  const noBusca = {
    cli: [8, 30, 13, '🌐 Insomnia', ''], ctrl: [29, 30, 15, '🎮 Controller', ''], serv: [51, 30, 17, '⚙️ Service', ''],
    repo: [72, 30, 14, '🗄️ Repository', ''], banco: [91, 30, 13, '🐘 banco', ''], caixa: [72, 80, 22, '🎁 Optional', 'a caixa'], resp: [29, 80, 24, '📨 resposta', ''],
  };
  const idaBusca = (rota, id) => [
    { t: `<code>GET ${rota}/${id}</code>: um id que <b>não existe</b>.`, on: ['cli'], p: [['cli', 'ctrl', `GET …/${id}`]] },
    { t: 'O Controller repassa para o Service, que pede ao Repository.', on: ['serv', 'repo'], p: [['ctrl', 'serv', `buscar(${id})`], ['serv', 'repo', `findById(${id})`, '', 700]] },
    { t: 'O banco procura e <b>não encontra nenhuma linha</b>.', on: ['banco'], p: [['repo', 'banco', 'SELECT … id = ' + id]], s: { banco: 'erro' }, c: { banco: linha('0 linhas', 'erro') } },
    { t: 'O <code>findById</code> sempre devolve uma <b>caixa</b>, o <code>Optional</code>. Esta veio <b>vazia</b>.', on: ['caixa'], p: [['banco', 'caixa', 'nada']], s: { caixa: 'erro' }, c: { caixa: linha('Optional.empty', 'erro') } },
  ];
  FLUXOS.f404 = {
    nos: noBusca, arestas: [['cli', 'ctrl'], ['ctrl', 'serv'], ['serv', 'repo'], ['repo', 'banco'], ['banco', 'caixa']],
    modos: {
      'Fornecedor · Cap 12': {
        ini: { c: { serv: linha('return findById(id)'), banco: '', caixa: '', resp: '' } },
        passos: [...idaBusca('/fornecedores', 99999),
          { t: 'O Service devolve <b>a caixa fechada</b>, e o Controller também (<code>Optional&lt;Fornecedor&gt;</code>).', on: ['resp'], p: [['caixa', 'resp', 'caixa fechada', 'erro']], c: { resp: linha('200 OK') + linha('null', 'erro') } },
          { t: 'Para quem chamou: <b>“deu certo… mas não veio nada?”</b> Status 200 com <code>null</code> é uma resposta confusa.', on: ['cli'], p: [['resp', 'cli', '200 · null', 'erro']], r: ['200 · null ?!', 'erro'] },
        ],
      },
      'Produto · Cap 13': {
        ini: { c: { serv: linha('buscarOuFalhar(id)'), banco: '', caixa: '', resp: '' } },
        passos: [...idaBusca('/produtos', 99999),
          { t: '<code>orElseThrow</code> abre a caixa: “me dê o produto; <b>ou então</b>, se estiver vazia, lance o erro”.', on: ['serv', 'caixa'], c: { serv: linha('.orElseThrow(') + linha('() -&gt; new ResponseStatusException(', 'seta') + linha('NOT_FOUND, "Produto não encontrado"))') } },
          { t: 'Caixa vazia: a receita <code>() -&gt; …</code> <b>roda agora</b> e cria a exceção. O <code>throw</code> interrompe o método: o <code>return</code> nem executa.', on: ['serv'], s: { serv: 'erro' } },
          { t: 'O Spring transforma a <code>ResponseStatusException</code> em <b>404 Not Found</b>. Não existe é não existe.', on: ['resp', 'cli'], s: { resp: 'ok' }, c: { resp: linha('404 Not Found', 'ok') + linha('"Produto não encontrado"') }, p: [['serv', 'resp', 'exceção 404', 'ok'], ['resp', 'cli', '404', 'ok', 800]], r: ['404 · não existe', 'ok'] },
        ],
      },
      'Produto · id que existe': {
        ini: { c: { serv: linha('buscarOuFalhar(id)'), banco: '', caixa: '', resp: '' } },
        passos: [
          { t: '<code>GET /produtos/1</code>: agora o id <b>existe</b>.', on: ['cli'], p: [['cli', 'ctrl', 'GET …/1'], ['ctrl', 'serv', 'buscar(1)', '', 700]] },
          { t: 'O banco encontra o teclado, e a caixa vem <b>cheia</b>.', on: ['repo', 'banco', 'caixa'], p: [['serv', 'repo', 'findById(1)'], ['banco', 'caixa', '🟧 Teclado', 'ok', 800]], s: { caixa: 'ok' }, c: { caixa: linha('Optional[Teclado]', 'ok') } },
          { t: 'Caixa cheia: <code>orElseThrow</code> entrega o produto, e <b>a receita <code>() -&gt; …</code> nunca roda</b>.', on: ['serv'], c: { serv: linha('.orElseThrow(…) → Teclado', 'ok') + linha('() -&gt; …  não executou', 'apagado') } },
          { t: '<code>paraResposta(produto)</code> monta o comprovante: <b>200</b> com o teclado.', on: ['resp', 'cli'], p: [['serv', 'resp', 'comprovante', 'ok'], ['resp', 'cli', '200', 'ok', 700]], c: { resp: linha('200 OK', 'ok') + linha('{ "id": 1, "nome": "Teclado…" }') }, r: ['200 · achou', 'ok'] },
        ],
      },
    },
  };

  // 04b · PUT e DELETE com 404
  FLUXOS.putdel = {
    nos: {
      cli: [9, 30, 15, '🌐 Insomnia', ''], serv: [42, 30, 22, '⚙️ Service', ''], banco: [84, 30, 24, '🐘 banco', ''],
      obj: [42, 80, 30, '🧠 objeto na memória', ''],
    },
    arestas: [['cli', 'serv'], ['serv', 'banco'], ['serv', 'obj']],
    modos: {
      'PUT · Fornecedor (Cap 12)': {
        ini: { c: { serv: linha('fornecedor.setId(id)') + linha('save(fornecedor)'), banco: linha('1 · TechDistrib · (83) 3333-1111'), obj: '' } },
        passos: [
          { t: 'PUT na TechDistrib mudando só a categoria. O JSON <b>não traz o telefone</b>.', on: ['cli'], p: [['cli', 'serv', '{ nome, cnpj, categoria }']] },
          { t: '<code>setId(1)</code>: um objeto <b>novo</b>, montado do JSON, vira o id 1. O que não veio fica <code>null</code>.', on: ['obj'], s: { obj: 'erro' }, c: { obj: slot('id', '1') + slot('categoria', 'Eletrônicos', 'ok') + slot('telefone', 'null', 'erro') } },
          { t: 'O <code>save</code> grava por cima: <b>o telefone foi apagado</b>, sem ninguém pedir.', on: ['banco'], p: [['obj', 'banco', 'save', 'erro']], s: { banco: 'erro' }, c: { banco: linha('1 · TechDistrib · telefone: null ⚠️', 'erro') }, r: ['apagou o que não veio', 'erro'] },
        ],
      },
      'PUT · Produto (Cap 13)': {
        ini: { c: { serv: linha('buscarOuFalhar(id)') + linha('set… (4 campos)') + linha('save(produto)'), banco: linha('1 · Teclado · criadoEm 09/10 14:50'), obj: '' } },
        passos: [
          { t: 'PUT no teclado: ficou RGB e mais caro. O JSON não tem <code>criadoEm</code> (nem pode ter).', on: ['cli'], p: [['cli', 'serv', '{ nome: "Teclado RGB", preco: 349.90 … }']] },
          { t: '<b>Primeiro busca</b> o produto que já existe (<code>buscarOuFalhar</code>: 404 se não houver).', on: ['obj', 'banco'], p: [['banco', 'obj', 'Produto 1 do banco', 'ok']], c: { obj: slot('id', '1') + slot('nome', 'Teclado') + slot('criadoEm', '09/10 14:50') } },
          { t: 'Os <code>set</code> copiam <b>só os campos do formulário</b>. Não há <code>new Produto()</code> aqui.', on: ['obj'], s: { obj: 'novo' }, c: { obj: slot('id', '1') + slot('nome', 'Teclado RGB', 'ok') + slot('criadoEm', '09/10 14:50', 'ok') } },
          { t: '<code>save</code>: mesmo id, dados novos e o <b>mesmo <code>criadoEm</code></b>.', on: ['banco'], p: [['obj', 'banco', 'save', 'ok']], s: { banco: 'ok' }, c: { banco: linha('1 · Teclado RGB · criadoEm 09/10 14:50 ✓', 'ok') }, r: ['200 · nada se perdeu', 'ok'] },
        ],
      },
      'DELETE · só deleteById': {
        ini: { v: { obj: false }, c: { serv: linha('deleteById(id)'), banco: linha('1 · TechDistrib') } },
        passos: [
          { t: 'O Fornecedor da turma ainda <b>não tem DELETE</b>. Se ele fosse só um <code>deleteById</code>, como no roteiro do Cap 12… <code>DELETE /fornecedores/99999</code>.', on: ['cli'], p: [['cli', 'serv', 'DELETE …/99999']] },
          { t: '<code>deleteById</code> não encontra nada para apagar… <b>e não avisa ninguém</b>.', on: ['banco'], p: [['serv', 'banco', 'deleteById(99999)']] },
          { t: 'Resposta: <b>204 No Content</b>, como se tivesse apagado. Outra resposta enganosa.', on: ['cli'], p: [['serv', 'cli', '204', 'erro']], r: ['204 mentiroso', 'erro'] },
        ],
      },
      'DELETE · Produto (Cap 13)': {
        ini: { v: { obj: false }, c: { serv: linha('if (!existsById(id))') + linha('  throw … NOT_FOUND') + linha('deleteById(id)'), banco: linha('1 · Teclado RGB') } },
        passos: [
          { t: '<code>DELETE /produtos/99999</code>.', on: ['cli'], p: [['cli', 'serv', 'DELETE …/99999']] },
          { t: '<b>Confere o alvo antes de apagar:</b> <code>existsById(99999)</code>?', on: ['banco'], p: [['serv', 'banco', 'existsById(99999)?']] },
          { t: 'O banco responde <code>false</code>. O <code>!</code> inverte para <code>true</code>, e o <code>if</code> lança o 404.', on: ['serv'], p: [['banco', 'serv', 'false', 'erro']], s: { serv: 'erro' } },
          { t: '<b>404 Not Found.</b> E o DELETE repetido do mesmo id também dá 404: já foi apagado.', on: ['cli'], p: [['serv', 'cli', '404', 'ok']], r: ['404 · nada apagado', 'ok'] },
        ],
      },
    },
  };

  // 05 · @Valid: a porta
  const regras = lst => lst.map(([r, ok, msg]) => linha(`${ok === undefined ? '⏳' : ok ? '✅' : '❌'} ${r}${msg && ok === false ? ` <em>${msg}</em>` : ''}`, ok === undefined ? '' : ok ? 'ok' : 'erro')).join('');
  FLUXOS.valid = {
    nos: {
      cli: [8, 34, 13, '🌐 Insomnia', ''], porta: [28, 34, 14, '🚪 @Valid', 'a porta'], prancheta: [28, 82, 30, '📋 regras do DTO', ''],
      ctrl: [50, 34, 15, '🎮 Controller', ''], serv: [70, 34, 14, '⚙️ Service', ''], banco: [90, 34, 15, '🐘 banco', ''],
    },
    arestas: [['cli', 'porta'], ['porta', 'ctrl'], ['ctrl', 'serv'], ['serv', 'banco'], ['porta', 'prancheta']],
    modos: {
      'Fornecedor · Cap 12': {
        ini: { v: { porta: false, prancheta: false }, c: { banco: linha('1 · TechDistrib') } },
        passos: [
          { t: 'POST de fornecedor com <code>"nome": ""</code>. No Cap 12 <b>não existe porta</b>.', on: ['cli'], p: [['cli', 'ctrl', '{ "nome": "" … }', 'erro']] },
          { t: 'O Controller e o Service deixam passar: ninguém confere nada.', on: ['ctrl', 'serv'], p: [['ctrl', 'serv', 'Fornecedor', 'erro']] },
          { t: 'O banco grava um fornecedor <b>sem nome</b> (texto vazio não é <code>null</code>, então o NOT NULL não barra).', on: ['banco'], p: [['serv', 'banco', 'INSERT nome = ""', 'erro']], s: { banco: 'erro' }, c: { banco: linha('1 · TechDistrib') + linha('2 · "" ⚠️ sem nome', 'erro') } },
          { t: '<b>201 Created</b> para um cadastro lixo. E se o JSON nem trouxer <code>nome</code>? O banco recusa e a resposta é <b>500</b>, o status errado.', on: ['cli'], p: [['banco', 'cli', '201 · lixo gravado', 'erro']], r: ['lixo no banco', 'erro'] },
        ],
      },
      'Produto · Cap 13': {
        ini: { c: { prancheta: regras([['@NotBlank nome'], ['@Positive preco'], ['@PositiveOrZero estoque'], ['@NotNull fornecedorId']]), banco: linha('1 · Teclado') } },
        passos: [
          { t: 'POST de produto com nome vazio e preço negativo. Agora existe uma <b>porta</b> antes do Controller.', on: ['cli', 'porta'], p: [['cli', 'porta', '{ "nome": "", "preco": -5, "estoque": 3, "fornecedorId": 1 }', 'erro']] },
          { t: 'O <code>@Valid</code> pega a prancheta do <code>ProdutoRequestDTO</code> e confere <b>regra por regra</b>.', on: ['prancheta'], s: { prancheta: 'novo' } },
          { t: '<code>@NotBlank</code> no nome: <code>""</code> é texto em branco. <b>Falhou.</b>', on: ['prancheta'], c: { prancheta: regras([['@NotBlank nome', false, 'O nome é obrigatório'], ['@Positive preco'], ['@PositiveOrZero estoque'], ['@NotNull fornecedorId']]) } },
          { t: '<code>@Positive</code> no preço: -5 não é maior que zero. <b>Falhou.</b> Estoque 3 e fornecedor 1 passam.', on: ['prancheta'], c: { prancheta: regras([['@NotBlank nome', false, 'O nome é obrigatório'], ['@Positive preco', false, 'O preço deve ser maior que zero'], ['@PositiveOrZero estoque', true], ['@NotNull fornecedorId', true]]) } },
          { t: 'Uma regra que falha basta: o Spring lança <code>MethodArgumentNotValidException</code>. <b>O método do Controller nem começa.</b>', on: ['porta'], s: { porta: 'erro', ctrl: 'apagado', serv: 'apagado', banco: 'apagado' } },
          { t: '<b>400 Bad Request.</b> Lixo para na porta: Controller, Service e banco nem ficaram sabendo.', on: ['cli'], p: [['porta', 'cli', '400 Bad Request', 'ok']], r: ['400 na porta', 'ok'] },
        ],
      },
      'Cliente · @Email': {
        ini: { c: { prancheta: regras([['@NotBlank nome'], ['@NotBlank email'], ['@Email email']]), banco: linha('1 · Ana Souza') } },
        passos: [
          { t: 'No Cliente, a peça nova é o <code>@Email</code>. POST com <code>"email": "ana@"</code>.', on: ['cli', 'porta'], p: [['cli', 'porta', '{ "nome": "Ana", "email": "ana@" }', 'erro']] },
          { t: 'Nome preenchido, e-mail preenchido: os dois <code>@NotBlank</code> passam.', on: ['prancheta'], s: { prancheta: 'novo' }, c: { prancheta: regras([['@NotBlank nome', true], ['@NotBlank email', true], ['@Email email']]) } },
          { t: '<code>@Email</code> confere o <b>formato</b>: “ana@” não é um e-mail. Falhou.', on: ['prancheta'], c: { prancheta: regras([['@NotBlank nome', true], ['@NotBlank email', true], ['@Email email', false, 'Informe um e-mail válido']]) } },
          { t: 'Por isso as duas juntas: <code>@Email</code> sozinho <b>aceita vazio</b>. <code>@NotBlank</code> + <code>@Email</code> = obrigatório e com formato.', on: ['cli'], s: { porta: 'erro', ctrl: 'apagado', serv: 'apagado', banco: 'apagado' }, p: [['porta', 'cli', '400', 'ok']], r: ['400 · e-mail inválido', 'ok'] },
        ],
      },
    },
  };

  // 06 · o tratador de erros
  FLUXOS.trat = {
    nos: {
      cli: [8, 30, 13, '🌐 Insomnia', ''], porta: [30, 30, 14, '🚪 @Valid', ''], spring: [56, 30, 24, '⚡ exceção', ''],
      trat: [84, 30, 22, '🛎️ TratadorDeErros', '@RestControllerAdvice'], resp: [44, 80, 46, '📨 corpo da resposta', ''],
    },
    arestas: [['cli', 'porta'], ['porta', 'spring'], ['spring', 'trat'], ['trat', 'resp'], ['spring', 'resp']],
    modos: {
      'Sem tratador': {
        ini: { v: { trat: false }, c: { spring: '', resp: '' } },
        passos: [
          { t: 'A porta barra o produto com nome vazio e preço negativo.', on: ['porta'], p: [['cli', 'porta', '{ "nome": "", "preco": -5 … }', 'erro']], s: { porta: 'erro' } },
          { t: 'O Spring lança a exceção da validação.', on: ['spring'], p: [['porta', 'spring', 'falhou']], c: { spring: linha('MethodArgumentNotValidException') } },
          { t: 'Ninguém atende essa exceção, então o Spring monta a <b>resposta padrão</b>.', on: ['resp'], p: [['spring', 'resp', 'padrão']], s: { resp: 'erro' },
            c: { resp: linha('{ "timestamp": "…",') + linha('  "status": 400, "error": "Bad Request",') + linha('  "path": "/produtos" }') } },
          { t: '<b>400 mudo.</b> Qual campo? Qual regra? Nenhuma pista para quem chamou.', on: ['cli'], p: [['resp', 'cli', '400 · ?', 'erro']], r: ['400 sem motivo', 'erro'] },
        ],
      },
      'Com TratadorDeErros': {
        ini: { c: { spring: '', trat: linha('@ExceptionHandler(…)'), resp: '' } },
        passos: [
          { t: 'Mesma requisição, mesma porta barrando.', on: ['porta'], p: [['cli', 'porta', '{ "nome": "", "preco": -5 … }', 'erro']], s: { porta: 'erro' } },
          { t: 'A exceção é lançada igual.', on: ['spring'], p: [['porta', 'spring', 'falhou']], c: { spring: linha('MethodArgumentNotValidException') } },
          { t: '<code>@RestControllerAdvice</code> = <b>um atendente para todos os Controllers</b>. O <code>@ExceptionHandler</code> diz qual exceção ele atende.', on: ['trat'], p: [['spring', 'trat', 'a exceção']], s: { trat: 'novo' } },
          { t: 'Um <code>for</code> passa por cada <code>FieldError</code>: o nome do campo e a <code>message</code> que você escreveu no DTO viram uma linha do <code>Map</code>.', on: ['trat'],
            c: { trat: linha('erros.put(campo, mensagem)') + linha('nome → O nome é obrigatório', 'ok') + linha('preco → O preço deve ser…', 'ok') } },
          { t: 'O <code>Map</code> vira o JSON da resposta: <b>o “não” vem com o porquê</b>.', on: ['resp', 'cli'], p: [['trat', 'resp', 'Map'], ['resp', 'cli', '400 + motivos', 'ok', 800]], s: { resp: 'ok' },
            c: { resp: linha('{ "nome": "O nome é obrigatório",', 'ok') + linha('  "preco": "O preço deve ser maior que zero" }', 'ok') }, r: ['400 com motivo', 'ok'] },
        ],
      },
      '404 com mensagem': {
        ini: { v: { porta: false, trat: false }, c: { spring: '', resp: '' } },
        passos: [
          { t: 'O <code>orElseThrow</code> lança <code>ResponseStatusException(NOT_FOUND, "Produto não encontrado")</code>.', on: ['spring'], p: [['cli', 'spring', 'GET /produtos/99999']], c: { spring: linha('ResponseStatusException 404') } },
          { t: 'Por padrão, o Spring <b>esconde a mensagem</b> que você escreveu.', on: ['resp'], p: [['spring', 'resp', '404']], s: { resp: 'erro' }, c: { resp: linha('{ "status": 404, "error": "Not Found",') + linha('  "path": "/produtos/99999" }') } },
          { t: 'Uma linha no <code>application.properties</code>: <code>spring.web.error.include-message=always</code>.', on: ['spring'], c: { spring: linha('ResponseStatusException 404') + linha('include-message=always', 'novo') } },
          { t: 'Agora o 404 explica: <b>"message": "Produto não encontrado"</b>. No Spring Boot 4 é <code>spring.web</code>, não <code>server</code>.', on: ['resp', 'cli'], s: { resp: 'ok' },
            c: { resp: linha('{ "status": 404, "error": "Not Found",') + linha('  "message": "Produto não encontrado" … }', 'ok') }, p: [['resp', 'cli', '404 + mensagem', 'ok']], r: ['404 com mensagem', 'ok'] },
        ],
      },
    },
  };

  // 07 · @ManyToOne
  FLUXOS.many = {
    nos: {
      cli: [7, 50, 12, '🌐 Insomnia', ''], porta: [22, 50, 11, '🚪 @Valid', ''], serv: [42, 50, 18, '⚙️ ProdutoService', ''],
      frepo: [66, 14, 20, '🗄️ FornecedorRepository', ''], prepo: [66, 86, 20, '🗄️ ProdutoRepository', ''], banco: [89, 50, 20, '🐘 banco', ''],
    },
    arestas: [['cli', 'porta'], ['porta', 'serv'], ['serv', 'frepo'], ['serv', 'prepo'], ['frepo', 'banco'], ['prepo', 'banco']],
    modos: {
      'POST · fornecedorId 1': {
        ini: { c: { serv: '', banco: linha('fornecedores: 1 · TechDistrib') + linha('produtos: (vazio)') } },
        passos: [
          { t: 'O JSON do produto traz <b>só o número</b> do fornecedor: <code>"fornecedorId": 1</code>.', on: ['cli'], p: [['cli', 'porta', '{ "nome": "Teclado" … "fornecedorId": 1 }']] },
          { t: 'A porta confere <code>@NotNull</code>: o número está lá. Passa.', on: ['porta'], p: [['porta', 'serv', 'dto', 'ok']], s: { porta: 'ok' } },
          { t: '<code>buscarFornecedorOuFalhar(1)</code>: o Service pergunta ao <code>FornecedorRepository</code>.', on: ['frepo'], p: [['serv', 'frepo', 'findById(1)']] },
          { t: 'Achou a TechDistrib. A caixa veio cheia.', on: ['serv'], p: [['frepo', 'serv', '🏢 TechDistrib', 'ok']], c: { serv: linha('fornecedor = TechDistrib', 'ok') } },
          { t: '<code>produto.setFornecedor(...)</code>: o produto aponta para o <b>objeto</b> fornecedor, não para um número.', on: ['serv'], s: { serv: 'novo' }, c: { serv: linha('fornecedor = TechDistrib', 'ok') + linha('setFornecedor(TechDistrib)', 'novo') } },
          { t: 'Ao gravar, o Hibernate transforma o objeto no número da coluna <code>fornecedor_id</code>: a <b>chave estrangeira</b>.', on: ['prepo', 'banco'], p: [['serv', 'prepo', 'save(produto)'], ['prepo', 'banco', 'INSERT … fornecedor_id = 1', 'ok', 700]], s: { banco: 'ok' },
            c: { banco: linha('fornecedores: 1 · TechDistrib') + linha('produtos: 1 · Teclado → fornecedor_id 1', 'ok') } },
          { t: 'O comprovante mostra o id e o <b>nome</b> do fornecedor, não a ficha inteira: <code>fornecedorId</code> + <code>fornecedorNome</code>.', on: ['cli'], p: [['banco', 'cli', '201 { …, "fornecedorNome": "TechDistrib" }', 'ok']], r: ['201 · ligado', 'ok'] },
        ],
      },
      'POST · fornecedorId 99999': {
        ini: { c: { serv: '', banco: linha('fornecedores: 1 · TechDistrib') + linha('produtos: 1 · Teclado') } },
        passos: [
          { t: 'Formulário bem preenchido, mas com <code>"fornecedorId": 99999</code>.', on: ['cli'], p: [['cli', 'porta', '{ … "fornecedorId": 99999 }']] },
          { t: 'A porta deixa passar: o número está lá. <b>A porta não sabe se o fornecedor existe</b>; ela só vê o JSON.', on: ['porta'], p: [['porta', 'serv', 'dto', 'ok']], s: { porta: 'ok' } },
          { t: 'Só consultando o banco dá para saber: <code>findById(99999)</code>.', on: ['frepo'], p: [['serv', 'frepo', 'findById(99999)']] },
          { t: 'Caixa vazia: <code>orElseThrow</code> lança <b>404 “Fornecedor não encontrado”</b>. O <code>save</code> nunca é chamado.', on: ['serv', 'cli'], p: [['frepo', 'serv', 'vazio', 'erro'], ['serv', 'cli', '404', 'ok', 800]], s: { serv: 'erro', prepo: 'apagado' }, r: ['404 · nada gravado', 'ok'] },
        ],
      },
      'DELETE · fornecedor com produtos': {
        ini: { v: { porta: false, prepo: false }, t: { serv: '⚙️ FornecedorService' }, c: { serv: '', banco: linha('fornecedores: 1 · TechDistrib') + linha('produtos: 3 apontam para 1') } },
        passos: [
          { t: '<code>DELETE /fornecedores/1</code>: apagar a TechDistrib.', on: ['cli'], p: [['cli', 'serv', 'DELETE …/1'], ['serv', 'frepo', 'deleteById(1)', '', 700]] },
          { t: 'Mas três produtos ainda têm <code>fornecedor_id = 1</code>.', on: ['banco'], p: [['frepo', 'banco', 'DELETE id = 1']] },
          { t: 'O banco <b>protege os dados</b> e recusa: <code>violates foreign key constraint</code>. Senão, o teclado apontaria para uma ficha que não existe.', on: ['banco'], s: { banco: 'erro' }, c: { banco: linha('fornecedores: 1 · TechDistrib') + linha('❌ violates foreign key constraint', 'erro') } },
          { t: 'A API responde <b>500</b>. O banco está certo; falta traduzir para um status melhor. Isso fica para os próximos capítulos.', on: ['cli'], p: [['banco', 'cli', '500', 'erro']], r: ['500 · o banco protegeu', 'erro'] },
        ],
      },
    },
  };

  // ───────── o motor ─────────
  function montaFluxo(raiz) {
    const def = FLUXOS[raiz.dataset.fluxo]; if (!def) return;
    const nomesModos = Object.keys(def.modos);
    raiz.classList.add('fluxo'); if (def.palco) raiz.classList.add('palco-' + def.palco);
    const topo = el('div', 'fluxo-topo');
    const abas = el('div', 'fluxo-abas'); abas.setAttribute('role', 'tablist');
    nomesModos.forEach((m, i) => { const b = el('button', 'aba', m); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.modo = m; abas.append(b);
      if (/Cap 12/.test(m)) b.classList.add('aba-12'); else if (/Cap 13|Produto|Cliente|BigDecimal|numeric/.test(m)) b.classList.add('aba-13'); });
    if (nomesModos.length < 2) abas.hidden = true;
    const tela = el('button', 'tela-cheia', '⛶ Telão'); tela.type = 'button'; tela.title = 'Tela cheia'; tela.dataset.telaCheia = '';
    tela.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else raiz.requestFullscreen?.(); });
    topo.append(abas, tela);
    const rolagem = el('div', 'palco-rolagem'), palco = el('div', 'palco'); palco.tabIndex = 0;
    palco.setAttribute('aria-label', 'Fluxo animado. Use as setas do teclado para avançar e voltar.');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'arestas'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none');
    palco.append(svg);
    const nos = {};
    for (const [id, [x, y, w, titulo, sub]] of Object.entries(def.nos)) {
      const n = el('div', 'no'); n.dataset.id = id; n.style.left = x + '%'; n.style.top = y + '%'; n.style.width = w + '%';
      n.innerHTML = `<b class="no-titulo">${titulo}</b>${sub ? `<small>${sub}</small>` : ''}<div class="no-corpo"></div>`;
      palco.append(n); nos[id] = n;
    }
    for (const [a, b] of def.arestas) {
      const [x1, y1] = def.nos[a], [x2, y2] = def.nos[b];
      const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      Object.entries({ x1, y1, x2, y2 }).forEach(([k, v]) => ln.setAttribute(k, v)); svg.append(ln);
    }
    const selo = el('div', 'selo'); palco.append(selo);
    rolagem.append(palco);
    const legenda = el('p', 'fluxo-legenda'); legenda.setAttribute('aria-live', 'polite');
    const ctrl = el('div', 'fluxo-ctrl');
    const bAnt = el('button', 'b-ant', '← Voltar'), bProx = el('button', 'b-prox', 'Próximo →'), bRei = el('button', 'b-rei', '⟲ Recomeçar'), cont = el('span', 'fluxo-cont');
    [bAnt, bProx, bRei].forEach(b => { b.type = 'button'; });
    ctrl.append(bAnt, cont, bProx, bRei);
    raiz.append(topo, rolagem, legenda, ctrl);

    let modo = nomesModos[0], passo = -1;
    function estado(ate) {
      const m = def.modos[modo], st = { s: {}, c: {}, v: {}, t: {}, r: null };
      const aplica = x => { if (!x) return; for (const k of ['s', 'c', 'v', 't']) Object.assign(st[k], x[k] || {}); if (x.r !== undefined) st.r = x.r; };
      aplica(m.ini); for (let i = 0; i <= ate; i++) aplica(m.passos[i]);
      return st;
    }
    function pinta(animar) {
      const m = def.modos[modo], st = estado(passo), atual = m.passos[passo];
      for (const [id, n] of Object.entries(nos)) {
        const vis = st.v[id] !== false;
        n.hidden = !vis;
        n.className = 'no' + (st.s[id] ? ' ' + st.s[id] : '') + (atual?.on?.includes(id) ? ' on' : '');
        if (st.t[id] !== undefined) n.querySelector('.no-titulo').innerHTML = st.t[id];
        else n.querySelector('.no-titulo').innerHTML = def.nos[id][3];
        const corpo = n.querySelector('.no-corpo'), novo = st.c[id] ?? '';
        if (corpo.innerHTML !== novo) { corpo.innerHTML = novo; if (animar && novo) anima(corpo, { opacity: [0, 1], transform: ['translateY(6px)', 'translateY(0)'] }, { duration: 450 }); }
        if (animar && atual?.on?.includes(id)) anima(n, { transform: ['translate(-50%,-50%) scale(1)', 'translate(-50%,-50%) scale(1.06)', 'translate(-50%,-50%) scale(1)'] }, { duration: 550 });
      }
      $$('line', svg).forEach((ln, i) => { const [a, b] = def.arestas[i]; ln.style.opacity = (st.v[a] === false || st.v[b] === false) ? 0 : 1; });
      selo.className = 'selo' + (st.r ? ' ' + st.r[1] + ' on' : ''); selo.textContent = st.r ? st.r[0] : '';
      if (animar && st.r && atual?.r) anima(selo, { transform: ['translate(-50%,0) scale(.4) rotate(-8deg)', 'translate(-50%,0) scale(1) rotate(-3deg)'], opacity: [0, 1] }, { duration: 520 });
      $$('.pacote', palco).forEach(p => p.remove());
      if (atual?.p) atual.p.forEach(([de, para, rot, cls = '', atraso = 0]) => pacote(de, para, rot, cls, animar ? atraso : 0, animar));
      legenda.innerHTML = passo < 0 ? '<b>Aperte “Próximo”</b> (ou a seta → com o fluxo selecionado) para começar.' : atual.t;
      cont.textContent = `${Math.max(0, passo + 1)} / ${m.passos.length}`;
      bAnt.disabled = passo < 0; bProx.disabled = passo >= m.passos.length - 1;
      abas.querySelectorAll('.aba').forEach(b => { b.setAttribute('aria-selected', String(b.dataset.modo === modo)); b.classList.toggle('ativa', b.dataset.modo === modo); });
      raiz.dataset.modo = /Cap 12|double|Sem tratador/.test(modo) ? 'antes' : 'depois';
    }
    function pacote(de, para, rot, cls, atraso, animar) {
      const [x1, y1] = def.nos[de], [x2, y2] = def.nos[para];
      const p = el('div', 'pacote ' + cls, rot); palco.append(p);
      p.style.left = x2 + '%'; p.style.top = y2 + '%';
      if (!animar || reduz) { p.remove(); return; } // remontando o quadro: o pacote já foi entregue
      const W = palco.clientWidth, H = palco.clientHeight, dx = (x1 - x2) / 100 * W, dy = (y1 - y2) / 100 * H;
      p.style.opacity = 0;
      anima(p, { transform: [`translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.7)`, `translate(-50%,-50%) translate(${dx * .5}px,${dy * .5 - 26}px) scale(1.05)`, 'translate(-50%,-50%) translate(0,0) scale(1)'], opacity: [1, 1, 1] },
        { duration: 1700, delay: atraso }).then(() => anima(p, { opacity: [1, 0], transform: ['translate(-50%,-50%) scale(1)', 'translate(-50%,-50%) scale(.6)'] }, { duration: 500, delay: 700 })).then(() => p.remove());
      setTimeout(() => { p.style.opacity = 1; }, atraso);
    }
    const vai = d => { const n = def.modos[modo].passos.length; const novo = Math.min(n - 1, Math.max(-1, passo + d)); if (novo === passo) return; passo = novo; pinta(d > 0); };
    bProx.addEventListener('click', () => vai(1)); bAnt.addEventListener('click', () => vai(-1));
    bRei.addEventListener('click', () => { passo = -1; pinta(false); });
    abas.addEventListener('click', e => { const b = e.target.closest('.aba'); if (!b) return; modo = b.dataset.modo; passo = -1; pinta(false); });
    raiz.addEventListener('keydown', e => {
      if (e.target.closest('button') && !e.target.closest('.palco')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); vai(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); vai(-1); }
    });
    palco.addEventListener('click', () => palco.focus());
    pinta(false);
  }
  $$('[data-fluxo]').forEach(montaFluxo);

  /* ══════════════════════ ANATOMIAS ══════════════════════
     Um trecho de código, parte por parte: cada passo acende uma parte e explica. */
  const ANATOMIAS = {
    seta: {
      codigo: [['.orElseThrow(', 'metodo'], ['()', 'parenteses'], [' ', ''], ['->', 'seta'], [' new ResponseStatusException(HttpStatus.NOT_FOUND, "Produto não encontrado")', 'corpo'], [')', 'metodo']],
      passos: [
        ['metodo', '<code>orElseThrow( … )</code>: “me dê o que está na caixa; <b>ou então</b>, se ela vier vazia, lance o erro que eu vou te passar aqui dentro”.'],
        ['parenteses', '<code>()</code>: os <b>parâmetros</b> da lambda. Vazios = ela <b>não recebe nada</b>. Compare com <code>produto -&gt; …</code> da esteira, que recebe um produto.'],
        ['seta', '<code>-&gt;</code>: <b>hífen + sinal de maior</b>, dois caracteres. O IntelliJ pode desenhar <span class="falsa">→</span>, mas você digita <kbd>-</kbd> e <kbd>&gt;</kbd>. Seta copiada dá <code>illegal character: \'\\u2192\'</code>.'],
        ['corpo', 'O <b>corpo</b>: a receita do erro. Cria a exceção com o status 404 e a mensagem. Não tem <code>return</code>: o resultado do corpo é devolvido sozinho.'],
        ['tudo', 'Quando roda? <b>Só se a caixa vier vazia.</b> Caixa cheia: o <code>orElseThrow</code> entrega o produto e a receita nunca é executada.'],
      ],
    },
    lambda: {
      codigo: [['.map(', ''], ['produto', 'param'], [' ', ''], ['->', 'seta'], [' ', ''], ['paraResposta(produto)', 'corpo'], [')', '']],
      passos: [
        ['param', 'À esquerda da seta, o <b>parâmetro</b>: o item que está passando na esteira. O nome <code>produto</code> é escolha sua.'],
        ['seta', '<code>-&gt;</code> é <b>hífen + maior</b>. No JavaScript do Cap 2 era <code>=&gt;</code> (igual + maior). Trocar um pelo outro dá <code>illegal start of expression</code>.'],
        ['corpo', 'À direita, o <b>corpo</b>: o que fazer com cada item. O resultado volta sozinho, sem <code>return</code>.'],
        ['tudo', 'Lendo em voz alta: <b>“para cada produto, devolva paraResposta(produto)”</b>.'],
      ],
    },
    record: {
      codigo: [['public ', ''], ['record', 'kw'], [' ProdutoRequestDTO(', 'nome'], ['String nome, BigDecimal preco, Integer estoque, String categoria, Long fornecedorId', 'comp'], [') { }', 'chaves']],
      passos: [
        ['kw', '<code>record</code> no lugar de <code>class</code>: um tipo feito <b>só para carregar dados</b>. É o formato perfeito para DTO.'],
        ['comp', 'Os <b>componentes</b> ficam entre parênteses. O Java cria sozinho os campos, o construtor e a leitura de cada um.'],
        ['nome', 'A leitura é pelo nome, <b>sem <code>get</code></b>: <code>dto.nome()</code>, <code>dto.preco()</code>. Na entidade (Lombok) continua <code>produto.getNome()</code>.'],
        ['chaves', 'Não tem <code>set</code>: depois de criado, um record <b>não muda</b>. O formulário chega e fica do jeito que veio.'],
      ],
    },
    valida: {
      codigo: [['@NotBlank', 'anot'], ['(', ''], ['message = "O nome é obrigatório"', 'msg'], [')', ''], ['\nString nome', 'campo']],
      passos: [
        ['anot', '<code>@NotBlank</code>: a regra. Recusa <code>null</code>, <code>""</code> e só espaços. Fica <b>no DTO</b>, colada no campo que ela confere.'],
        ['msg', '<code>message</code>: o texto que o Tratador vai devolver no 400. <b>Você escreve, em português, para quem chama a API.</b>'],
        ['campo', 'O campo conferido. Sem <code>@Valid</code> no Controller, a regra existe mas <b>ninguém confere</b>.'],
      ],
    },
    many: {
      codigo: [['@ManyToOne', 'anot'], ['\n@JoinColumn(name = "fornecedor_id")', 'join'], ['\nprivate ', ''], ['Fornecedor', 'tipo'], [' fornecedor;', '']],
      passos: [
        ['anot', '<code>@ManyToOne</code>: <b>muitos</b> produtos para <b>um</b> fornecedor. Lido a partir do Produto.'],
        ['join', '<code>@JoinColumn</code>: o <b>nome da coluna</b> da chave estrangeira na tabela <code>produtos</code>.'],
        ['tipo', 'O tipo é o <b>objeto</b> <code>Fornecedor</code>, não um <code>Long</code>. Em Java ligamos objetos; o Hibernate traduz para o número da coluna.'],
      ],
    },
  };
  function montaAnatomia(raiz) {
    const def = ANATOMIAS[raiz.dataset.anatomia]; if (!def) return;
    raiz.classList.add('anatomia');
    const pre = el('pre', 'ana-codigo'), code = el('code');
    def.codigo.forEach(([txt, parte]) => { const s = el('span', parte ? 'parte' : ''); s.textContent = txt; if (parte) s.dataset.parte = parte; code.append(s); });
    pre.append(code);
    const leg = el('p', 'ana-legenda'); leg.setAttribute('aria-live', 'polite');
    const ctrl = el('div', 'fluxo-ctrl'), bA = el('button', 'b-ant', '← Voltar'), bP = el('button', 'b-prox', 'Próxima parte →'), cont = el('span', 'fluxo-cont');
    const tela = el('button', 'tela-cheia', '⛶ Telão'); [bA, bP, tela].forEach(b => { b.type = 'button'; });
    tela.addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else raiz.requestFullscreen?.(); });
    ctrl.append(bA, cont, bP);
    raiz.append(tela, pre, leg, ctrl);
    let i = -1;
    function pinta(animar) {
      const atual = def.passos[i];
      code.querySelectorAll('.parte').forEach(s => {
        const on = atual && (atual[0] === 'tudo' || s.dataset.parte === atual[0]);
        s.classList.toggle('on', !!on); s.classList.toggle('dim', !!atual && !on);
        if (on && animar) anima(s, { transform: ['translateY(0)', 'translateY(-4px)', 'translateY(0)'] }, { duration: 500 });
      });
      leg.innerHTML = atual ? atual[1] : '<b>Aperte “Próxima parte”</b> para desmontar o código.';
      cont.textContent = `${i + 1} / ${def.passos.length}`; bA.disabled = i < 0; bP.disabled = i >= def.passos.length - 1;
    }
    bP.addEventListener('click', () => { i = Math.min(def.passos.length - 1, i + 1); pinta(true); });
    bA.addEventListener('click', () => { i = Math.max(-1, i - 1); pinta(false); });
    raiz.tabIndex = 0;
    raiz.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); bP.click(); } if (e.key === 'ArrowLeft') { e.preventDefault(); bA.click(); } });
    pinta(false);
  }
  $$('[data-anatomia]').forEach(montaAnatomia);

  // ───────── cartões das peças: entram em cascata quando aparecem ─────────
  const grade = $$('.pecas-grade, .cliente-grade');
  if (!reduz) grade.forEach(g => new IntersectionObserver((es, obs) => es.forEach(e => {
    if (!e.isIntersecting) return; obs.disconnect();
    [...g.children].forEach((c, i) => anima(c, { opacity: [0, 1], transform: ['translateY(18px) scale(.96)', 'translateY(0) scale(1)'] }, { duration: 520, delay: i * 90 }));
  }), { threshold: .2 }).observe(g));

  // vídeos: só um toca por vez
  $$('video').forEach(v => v.addEventListener('play', () => $$('video').forEach(o => { if (o !== v) o.pause(); })));
})();
