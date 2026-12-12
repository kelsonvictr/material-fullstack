/* Cap 15 · cenas mudas abaixo de cada prompt: o agente fazendo, passo a passo, o que o prompt pede.
   Sem som, começa sozinha quando entra na tela, repete, tem pausa. Com movimento reduzido vira lista parada. */
(function () {
  'use strict';
  // v = o que o agente está fazendo · t = legenda · add = peças que aparecem [ícone, nome, 'ok' opcional]
  var CENAS = {
    1: [
      { v: 'lendo', t: 'Primeiro ele lê o projeto para saber o que a API precisa.', add: [['📄', 'pom.xml'], ['📄', 'application.properties']] },
      { v: 'escrevendo', t: 'Escreve o Dockerfile: a lista do que vai dentro da caixa.', add: [['📦', 'Dockerfile']] },
      { v: 'escrevendo', t: 'Escreve o compose.yaml: a API e o Postgres morando juntos, com o armário dos dados.', add: [['🏠', 'compose.yaml'], ['🗄️', 'volume dos dados']] },
      { v: 'guardando', t: 'Tira as senhas do código. Elas passam a vir de um arquivo .env, que não vai para o Git.', add: [['🔑', '.env'], ['🚫', '.gitignore']] },
      { v: 'rodando', t: 'Sobe tudo no seu computador com docker compose up.', add: [['🐳', 'api + db no ar']] },
      { v: 'conferindo', t: 'Confere: /produtos responde 401. A caixa funciona.', add: [['✅', '401 em /produtos', 'ok']] }
    ],
    2: [
      { v: 'conferindo', t: 'Antes de tudo, confere que nenhuma senha vai subir.', add: [['🚫', '.env fora do Git', 'ok']] },
      { v: 'ajustando', t: 'Desliga o projeto do repositório do professor: o novo vai ser seu.', add: [['✂️', 'origin antigo removido']] },
      { v: 'guardando', t: 'Faz um commit com o que mudou.', add: [['💾', 'commit']] },
      { v: 'criando', t: 'Cria um repositório privado na sua conta do GitHub.', add: [['🔒', 'gestorpro-api (privado)']] },
      { v: 'enviando', t: 'Envia o código para a branch main e mostra o endereço.', add: [['⬆️', 'push na main', 'ok']] }
    ],
    3: [
      { v: 'escrevendo', t: 'Escreve a planta da sala: o arquivo infra.yaml.', add: [['📐', 'infra.yaml']] },
      { v: 'desenhando', t: 'Na planta: um servidor pequeno, com o porteiro liberando só as portas 22 e 8080.', add: [['🖥️', 'servidor t3.small'], ['🚪', 'portas 22 e 8080']] },
      { v: 'desenhando', t: 'E a receita do primeiro dia: instalar o Docker e o Compose sozinho.', add: [['🐳', 'Docker no primeiro boot']] },
      { v: 'gerando', t: 'Gera o par de chaves da sala, no seu computador.', add: [['🗝️', 'chave privada (fica com você)'], ['🔓', 'chave pública']] },
      { v: 'mostrando', t: 'Mostra só a chave pública, para você colar no console.', add: [['📋', 'chave pública na tela', 'ok']] },
      { v: 'esperando', t: 'Ele não toca na AWS. Quem envia a planta pelo console é você.', add: [['🙋', 'sua vez: console da AWS']] }
    ],
    4: [
      { v: 'escrevendo', t: 'Escreve a esteira: o arquivo deploy.yml.', add: [['🏭', 'deploy.yml']] },
      { v: 'montando', t: 'Passo a passo da esteira: empacotar a caixa nova a cada push.', add: [['📦', 'construir a imagem']] },
      { v: 'montando', t: 'Levar a caixa até a sala, pela porta 22, com a chave.', add: [['🚚', 'enviar por SSH']] },
      { v: 'montando', t: 'Ligar tudo na sala e bater na porta 8080 até ouvir o 401.', add: [['▶️', 'compose up'], ['✅', 'esperar o 401', 'ok']] },
      { v: 'gerando', t: 'Gera uma senha de banco e um segredo do JWT aleatórios.', add: [['🎲', 'senha + JWT_SECRET']] },
      { v: 'listando', t: 'Entrega a lista dos quatro segredos. Quem guarda no cofre do GitHub é você.', add: [['🧾', '4 segredos para o cofre'], ['🙋', 'sua vez: GitHub Secrets']] }
    ],
    5: [
      { v: 'conferindo', t: 'Confere o que falta enviar: a planta e a esteira.', add: [['📐', 'infra.yaml'], ['🏭', 'deploy.yml']] },
      { v: 'enviando', t: 'Faz o commit e o push na main. É o push que liga a esteira.', add: [['⬆️', 'push na main']] },
      { v: 'acompanhando', t: 'Acompanha a esteira passo a passo, sem você atualizar a página.', add: [['⏳', 'esteira rodando']] },
      { v: 'lendo', t: 'Se algo falhar, lê o log, explica a causa e propõe o conserto antes de mexer.', add: [['🧯', 'log lido, causa explicada']] },
      { v: 'conferindo', t: 'Esteira verde, e o seu IP responde 401: a API está no ar.', add: [['🟢', 'esteira verde', 'ok'], ['✅', '401 no IP da nuvem', 'ok']] }
    ],
    6: [
      { v: 'lendo', t: 'Lê os controllers e os DTOs da API. As rotas e os campos saem de lá.', add: [['📄', 'controllers'], ['📄', 'DTOs']] },
      { v: 'criando', t: 'Cria um projeto novo, ao lado da API: Vite com React.', add: [['📁', 'gestorpro-web']] },
      { v: 'escrevendo', t: 'Monta as telas: Entrar, Criar conta, Produtos e Fornecedores.', add: [['🔐', 'Entrar / Criar conta'], ['🧾', 'Produtos'], ['🚛', 'Fornecedores']] },
      { v: 'ligando', t: 'Toda chamada começa com /api. No seu computador, um atalho leva para a porta 8080.', add: [['🔀', '/api → API']] },
      { v: 'escrevendo', t: 'Deixa o vercel.json pronto, com um espaço reservado para o IP.', add: [['🧩', 'vercel.json (IP_DO_SERVIDOR)']] },
      { v: 'conferindo', t: 'Roda o build e confere que o front fecha sem erro.', add: [['✅', 'build ok', 'ok']] }
    ],
    7: [
      { v: 'ajustando', t: 'Troca o espaço reservado do vercel.json pelo IP do seu servidor.', add: [['🧩', 'vercel.json com o seu IP']] },
      { v: 'mostrando', t: 'Mostra a linha alterada para você conferir: http, IP e porta 8080.', add: [['👀', 'linha conferida', 'ok']] },
      { v: 'criando', t: 'Cria o repositório privado do front no seu GitHub.', add: [['🔒', 'gestorpro-web (privado)']] },
      { v: 'enviando', t: 'Envia o front para a main, sem node_modules e sem senha.', add: [['⬆️', 'push na main', 'ok']] },
      { v: 'esperando', t: 'Daqui em diante é com você: importar o repositório na Vercel.', add: [['🙋', 'sua vez: Vercel']] }
    ]
  };

  var MASCOTE = '<svg class="cena-bicho" viewBox="0 0 16 13" aria-hidden="true" shape-rendering="crispEdges">' +
    '<rect x="3" y="1" width="10" height="8" fill="#d97757"/>' +
    '<rect class="cena-braco e" x="1" y="4" width="2" height="2" fill="#d97757"/><rect class="cena-braco d" x="13" y="4" width="2" height="2" fill="#d97757"/>' +
    '<rect x="5" y="3" width="1" height="2" fill="#1b1d2e"/><rect x="10" y="3" width="1" height="2" fill="#1b1d2e"/>' +
    '<g class="cena-pes a"><rect x="4" y="9" width="1" height="3" fill="#d97757"/><rect x="9" y="9" width="1" height="3" fill="#d97757"/></g>' +
    '<g class="cena-pes b"><rect x="6" y="9" width="1" height="3" fill="#d97757"/><rect x="11" y="9" width="1" height="3" fill="#d97757"/></g></svg>';

  var REDUZIDO = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PASSO_MS = 3400, FIM_MS = 5200;

  function criar(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  function montar(caixa) {
    var passos = CENAS[caixa.getAttribute('data-cena')];
    if (!passos) return;
    var topo = criar('div', 'cena-topo', '<span>🎞️ O que este prompt faz</span><span class="cena-nota">animação sem som</span>');
    var botao = criar('button', 'cena-pausa', 'Pausar'); botao.type = 'button';
    topo.appendChild(botao);
    var palco = criar('div', 'cena-palco');
    var lado = criar('div', 'cena-lado', MASCOTE + '<span class="cena-verbo"></span>');
    var mesa = criar('div', 'cena-mesa');
    palco.appendChild(lado); palco.appendChild(mesa);
    var legenda = criar('p', 'cena-legenda');
    var pontos = criar('div', 'cena-pontos');
    passos.forEach(function () { pontos.appendChild(criar('i')); });
    var lista = criar('ol', 'cena-lista');
    passos.forEach(function (p) { lista.appendChild(criar('li', '', p.t)); });
    caixa.appendChild(topo); caixa.appendChild(palco); caixa.appendChild(legenda); caixa.appendChild(pontos); caixa.appendChild(lista);
    caixa.setAttribute('role', 'group');
    caixa.setAttribute('aria-label', 'Animação sem som: o que este prompt faz, passo a passo');

    function peca(p) { return criar('span', 'cena-peca' + (p[2] ? ' ' + p[2] : ''), '<b>' + p[0] + '</b>' + p[1]); }

    if (REDUZIDO) {
      caixa.classList.add('parada'); botao.remove();
      passos.forEach(function (p) { p.add.forEach(function (x) { mesa.appendChild(peca(x)); }); });
      return;
    }
    palco.setAttribute('aria-hidden', 'true'); legenda.setAttribute('aria-hidden', 'true'); lista.classList.add('so-leitor');

    var i = -1, timer = null, visivel = false, pausado = false;
    function mostrar(n) {
      if (n === 0) mesa.innerHTML = '';
      var p = passos[n];
      p.add.forEach(function (x, k) { var e = peca(x); e.style.animationDelay = (0.5 + k * 0.45) + 's'; mesa.appendChild(e); });
      lado.querySelector('.cena-verbo').textContent = p.v + '…';
      legenda.textContent = p.t;
      legenda.classList.remove('entra'); void legenda.offsetWidth; legenda.classList.add('entra');
      [].forEach.call(pontos.children, function (d, k) { d.className = k < n ? 'feito' : (k === n ? 'agora' : ''); });
    }
    function proximo() {
      i = (i + 1) % passos.length;
      mostrar(i);
      timer = setTimeout(proximo, i === passos.length - 1 ? FIM_MS : PASSO_MS);
    }
    function ajustar() {
      var rodar = visivel && !pausado;
      caixa.classList.toggle('rodando', rodar);
      clearTimeout(timer); timer = null;
      if (rodar) { if (i < 0) proximo(); else timer = setTimeout(proximo, 1400); }
    }
    botao.addEventListener('click', function () { pausado = !pausado; botao.textContent = pausado ? 'Continuar' : 'Pausar'; ajustar(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visivel = es[0].isIntersecting; ajustar(); }, { threshold: 0.35 }).observe(caixa);
    } else { visivel = true; ajustar(); }
    document.addEventListener('visibilitychange', function () { if (document.hidden) { clearTimeout(timer); timer = null; } else ajustar(); });
  }

  function iniciar() { [].forEach.call(document.querySelectorAll('.cena-prompt[data-cena]'), montar); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
