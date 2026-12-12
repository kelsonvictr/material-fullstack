# 18 — Cap 15 · A API sai de casa: deploy na AWS e na Vercel (com IA)

> **Construído em 2026-12-11**, para a última aula da turma 06 (sábado, 12/12). Pedido do professor: levar a API
> e o banco para a AWS e um front rápido para a Vercel, tudo com agentes; aula **suave**, zero código digitado,
> prompts leves, marca-texto nas partes importantes, bastante Liga Pontos e vídeos no padrão dos Caps 13b/14.
>
> Pasta: `capitulos/15-deploy-aws-vercel/`. Fonte: `tooling/cap15/pagina.html` + `tooling/cap15/prompts/` →
> `python3 tooling/build-cap15.py`. **Editar sempre a fonte, nunca o `index.html`.**

## Arquitetura escolhida (e o que foi descartado)

| Peça | Escolha | Descartado, e por quê |
|---|---|---|
| API + banco | **Uma EC2 `t3.small`** com `docker compose` (API + Postgres 17 no mesmo compose, volume nomeado) | ECS/ALB/RDS: peças demais para uma aula e custo fixo (ALB e RDS cobram parados). Lambda + Serverless Framework: Spring Boot com JPA exige adaptador, cold start e banco externo. |
| Infra como código | **CloudFormation (`infra.yaml`) enviado pelo console** | Terraform: pede access key e arquivo de state. Fica como menção de mercado. |
| Deploy | **GitHub Actions por SSH**: build da imagem no runner → `docker save \| docker load` → `docker compose up -d --no-build` | Registry (GHCR/ECR): nome de imagem em minúsculas, permissão de pacote e login no servidor são fontes de erro com 20 alunos. |
| Credenciais | Segredos do GitHub: `EC2_HOST`, `EC2_SSH_KEY`, `DB_PASSWORD`, `JWT_SECRET`. **Nenhuma access key da AWS em lugar nenhum.** | Access key no GitHub: chave vazada de conta paga vira mineração. A chave SSH abre só uma máquina. |
| Front | Vite + React feito em um prompt, na **Vercel**, com `vercel.json` repassando `/api/(.*)` para `http://IP:8080/$1` | Chamar o IP direto: mixed content (site HTTPS × API HTTP). CORS: não é necessário, front e API ficam na mesma origem. |
| Conta AWS | **Conta paga** (decisão do professor: o plano gratuito bloqueia serviços). Região única `us-east-1`. Budget de 5 dólares. | — |

Custo estimado da aula: centavos de dólar por aluno, desde que a stack seja apagada no fim (seção 12 do capítulo).

## Analogia única: a mudança

Notebook = a casa · imagem Docker = a caixa lacrada (Dockerfile = a lista) · EC2 = a sala alugada · security group =
o porteiro (portas 22 e 8080) · chave SSH = a chave da sala (pública na fechadura, privada com você) ·
`infra.yaml` = a planta · compose = quem mora junto, volume = o armário · GitHub Actions = a esteira, Secrets = o
cofre · Vercel = a vitrine na rua, que repassa `/api` ao balcão dos fundos. **O 401 em `/produtos` é a prova de
que a API está no ar e trancada**, e é a mesma prova do começo ao fim.

## Roteiro (14 seções + 5 seções de Liga Pontos)

Parte 1 Entender: 00 localhost não abre no celular do colega + mapa + vídeo principal · 01 nuvem · 🔗1 · 02 caixa.
Parte 2 A API vai para a nuvem: 03 região + budget · 04 Prompt 1 (Dockerfile/compose/.env) · 🔗2 · 05 Prompt 2
(GitHub) · 06 Prompt 3 (planta + chave; stack pelo console; campo do IP) · 07 Prompt 4 (esteira; quatro segredos)
· 08 Prompt 5 (primeiro deploy; 401 no celular pelo 4G; segundo deploy) · 🔗3.
Parte 3 A vitrine: 09 Prompt 6 (front lendo controllers e DTOs) · 10 Prompt 7 + importar na Vercel · 🔗4.
Fechamento: 11 do sintoma à peça · 🔗 tabuleiros completos · 12 entregar a sala (apagar a stack) · 13 o que
ficou de fora.

## Componentes novos

- **Marca-texto**: `<mark>` no texto; nos prompts, `==trecho==` no `.md` vira `<mark>` no build (não entra na cópia).
- **Mapa clicável** (`.mapa15`): SVG com dois caminhos (deploy e pedido), um passo por clique, sem autoplay.
- **Campo do IP** (`#ip-campo`, `localStorage` `cap15:ip`): troca `SEU_IP_AQUI` em comandos, links e prompts.
  `IP_DO_SERVIDOR` é outro marcador, literal, que fica no `vercel.json` até o Prompt 7.
- **Lista de saída** (`#saida`, `cap15:saida`).
- **Liga Pontos neste site**: `shared/liga-pontos.js` e `.css` são cópia do motor da turma 07 (ClassContent);
  `shared/liga-pontos-local.js` fornece o `cc` com **localStorage** (`LigaPontosLocal.cc('cap15')`; chaves
  `liga:<capítulo>:<widget>` e `liga:material:liga-pontos.avatar`). Sem envio de nota.
  Dados em `capitulos/15-deploy-aws-vercel/liga15.js`: **dois jogos** (`liga-mudanca`, 8 pontos e 7 pontes;
  `liga-esteira`, 7 pontos e 7 pontes), porque 12 pontos num tabuleiro só ficavam sobrepostos. Quatro paradas
  (2, 2, 3 e 3 pontes) e os dois tabuleiros completos no fim (4 pontes novas).

## Ensaio dos prompts — 2026-12-11

Prompts 1, 3, 4 e 6 executados por um agente limpo sobre a cópia da API da turma (`tooling/cap15/api-inicial/`,
vinda de `curso-fullstack/turma06/api`); resultado em `tooling/cap15/api-referencia/` e
`tooling/cap15/web-referencia/` (sem `node_modules`).

**Conferido de verdade (Docker local):** `docker compose up -d --build` → 401 em `/produtos`; registro, login,
fornecedor e produto; dados sobrevivem a `restart` e a `down`/`up`; `infra.yaml` passa no cfn-lint; user data roda
em `amazonlinux:2023`; `docker save | gzip | docker load` + `compose up -d --no-build` sobe sem código-fonte;
`deploy.yml` passa no actionlint; front compila e faz o fluxo inteiro pelo proxy `/api`.

**NÃO conferido (não havia como sem criar recursos reais):** a stack numa conta AWS; a esteira no GitHub Actions
real (ssh/scp do runner, imagem amd64); **o rewrite da Vercel para `http://IP:8080`**; os prompts 2, 5 e 7
(git/gh). **O professor precisa ensaiar o caminho completo uma vez antes da aula.**

Ajustes de redação que nasceram do ensaio: imagem `eclipse-temurin:21-jre-alpine` e `DB_URL` explícitos (P1);
plugin Compose baixado do GitHub, porque não existe como pacote no Amazon Linux 2023, e chave já existente (P3);
espera por `docker compose version`, `docker image prune -f` e `accept-new` (P4); `git status` e `gh run watch`
(P5); erros sem mensagem da API, fornecedor sem validação e 401 na tela Entrar (P6); mostrar a linha alterada (P7).

Achados que viraram texto do capítulo: `.env` ausente; porta 8080 ocupada; push de workflow sem escopo
`workflow` (`gh auth refresh -s workflow`); chave colada pela metade; `DB_PASSWORD` trocado depois do primeiro
deploy; `JWT_SECRET` curto.

Pontas conhecidas: a API não devolve `message` em `ResponseStatusException` (o front usa frase própria por
status); `criadoEm` sai em UTC no container; a porta 8080 fica aberta para a internet; o IP muda se a instância
for parada e ligada; o `AGENTS.md` da turma cita `Cliente`, que essa API não tem.

## Vídeos

Ver a seção "Vídeos" no fim deste arquivo (preenchida quando os vídeos foram publicados).

### Vídeos — 2026-12-11

Estilo do 13b/14 (cena 3D de brinquedo, legenda palavra por palavra, editor com trechos reais da referência,
vozes Tico, Beto e Lia). Sem autoplay. Publicados em `capitulos/15-deploy-aws-vercel/video/`:
`mudanca.mp4` (principal, 1 min 59 s, seção 00), `vinheta-nuvem.mp4` (50 s, seção 01), `vinheta-caixa.mp4`
(49 s, seção 02) e `vinheta-esteira.mp4` (45 s, seção 07).

Fonte única `tooling/cap15/video-mudanca/scripts/gerar.py` (`roteiros` → `vozes` → `montar`; `--ensaio` monta sem
voz) + `cena-cap15.js`; `python3 tooling/cap15/renderizar-videos.py` renderiza um por vez. Vozes: 3.089
caracteres (duas falas regeradas: "git push" passou a ser escrito "guit push" para a voz).

**Não conferido:** ninguém assistiu com som do começo ao fim (pronúncia verificada só por transcrição; vale ouvir
"Lacrou!", "Vercel" e "compouse"). O principal ficou em -23 dB, cerca de 2 dB abaixo das vinhetas.

## API base da turma — 2026-12-11 (pedido do professor)

Para a sala inteira partir do mesmo back-end, a seção 04 começa com um **`git clone`** (preferido a um prompt de
construção): repositório público `kelsonvictr/gestorpro-api-turma06`, clonado na pasta `gestorpro-api`. Cópia de
trabalho em `~/Documents/workspace/curso-fullstack/turma06/gestorpro-api-turma06`; a fonte no material continua em
`tooling/cap15/api-inicial/` (**mudou a API? atualize os dois**).

- **Banco `gestorpro_deploy`**, criado pelo aluno no DBeaver: nome diferente de propósito, para não tocar no banco
  das aulas anteriores. O mesmo nome vale no compose (Prompt 1). Usuário `gestorpro` / senha local inalterados.
- **Collection do Insomnia** (`tooling/cap15/insomnia/gestorpro-insomnia.json` → `apoio/` e pasta `insomnia/` do
  repositório): 11 requisições numeradas, ambientes **Local** e **Nuvem (troque o IP)**, token encadeado a partir
  do login. Conferido: clone anônimo, API de pé num Postgres temporário e as 11 requisições com o status esperado
  (por script). **Não conferido: a importação e o encadeamento do token dentro do Insomnia de verdade.**
- Prompt 2 passou a mandar remover o `origin` do clone. `AGENTS.md` da base agora cita Produto, não Cliente.

## Cenas mudas abaixo dos prompts — 2026-12-12 (pedido do professor)

Abaixo de cada um dos 7 prompts há uma animação **sem som, com autoplay e em repetição** (`.cena-prompt`,
`capitulos/15-deploy-aws-vercel/cenas15.js` + bloco no fim de `cap15.css`): um mascote laranja em pixel, peças
que aparecem (arquivos, repositório, chave, esteira) e uma legenda por passo dizendo o que o agente faz.
Dados em `CENAS` no topo do `cenas15.js` (**mudou o prompt? atualize a cena**). O build insere o `div` depois de
cada `<!--PROMPT n-->`. Só roda quando está na tela, tem botão Pausar, e com movimento reduzido vira lista parada.
Exceção consciente à regra "sem autoplay" dos vídeos: aqui não há som e o pedido foi explícito.

## Músicas do Ukelson — 2026-12-12 (pedido do professor)

Mesmo formato da Aula 03 da turma 07 (ClassContent, `materiais/fullstack/tooling/musicas/` e
`tooling/videos/scripts/montar-clipe.py`): **cinco clipes musicais**, só ukulele e voz, 110 bpm, 67 s de música
(clipe de 1 min 09 s): intro, 2 estrofes, refrão 2×, **"canta comigo" de 26 s** (o cantor repete o refrão e o
refrão aparece grande na tela, palavra acendendo no compasso) e piada final. Sem autoplay, letra recolhida em
"Ver a letra", dica "Como funciona" abaixo do player. Sempre no fim da seção, antes do checkpoint:

| Clipe (`video/clipe-*.mp4`) | Seção | Refrão |
|---|---|---|
| `mudanca` | 00 `#casa` | Encaixota, aluga e publica! |
| `caixa` | 04 `#prompt1` | Lacrou a caixa, roda igual! |
| `porteiro` | 06 `#planta` | Só passa 22 e 8080! |
| `esteira` | 08 `#noar` | Deu 401, tá no ar! |
| `sala` | 12 `#desmontar` | Entregou a sala, parou o relógio! |

Fonte em `tooling/cap15/musicas/`:
- `gerar-musicas.py`: letras (par `(mostra, canta)` quando a voz precisa de outra grafia: "Dóquer fáil",
  "quatro zero um", "stéqui") e chamada ao Eleven Music (`music_v2_5`, chave `ELEVENLABS_API_KEY` no Keychain).
  Grava `final/<nome>.mp3` e `musicas.json`. **Cada música gerada é cobrada**; `--so-spec` regrava só o JSON.
- `whisper final/*.mp3 --model medium --language pt --word_timestamps True --output_format json --output_dir palavras`
- `montar-clipes.py montar` cria `clipes/clipe-*/` (HyperFrames; `base/` é cópia do motor, da cena do músico e
  do rodapé da turma 07) e `montar-clipes.py render [clipe-nome]` renderiza e publica mp4 + capa.
- Na página: marcador `<!--MUSICA nome-->` em `pagina.html`; textos de chamada em `MUSICAS` no `build-cap15.py`;
  a letra vem do `musicas.json`. Estilo `.musica15` no fim de `cap15.css`.

Foi gerada **uma tomada de cada música** (cinco gerações, sem regravação).

**Estado em 12/12, 13h30:** cinco clipes publicados em `capitulos/15-deploy-aws-vercel/video/clipe-*.mp4`
(1 min 09 s, ~15 MB cada) e na página. Conferido: transcrição das cinco letras (whisper), volume por bloco igual
ao da referência, quadros dos clipes, e no navegador a 375 px os cinco players sem autoplay, um deles tocando,
sem erro de console e sem estouro horizontal. **Não conferido: ninguém ouviu as músicas.** Vale ouvir o fim do
`porteiro` ("pela porta errada" saiu embolado na transcrição) e olhar o cartão final do `sala`, em que o título
longo encosta na borda esquerda. O render pede uns 3 GB livres em disco (o HyperFrames recusa com 1 GB).

## MUDANÇA DE ARQUITETURA DO DEPLOY — 2026-12-12 (decisão do professor)

O professor preferiu o mesmo desenho do Cap 05 de Backend Moderno: **chaves da AWS nos Secrets do GitHub e a
esteira cria tudo**. Isto substitui o que está escrito acima sobre "CloudFormation pelo console", "nenhuma access
key", par de chaves `gestorpro-deploy`, parâmetro `ChavePublica` e segredos `EC2_HOST`/`EC2_SSH_KEY`.

- **Aluno na AWS**: região + budget (seção 03); IAM → usuário `deploy-gestorpro` com AdministratorAccess → access
  key (seção 07); ver a stack nascer (seção 08); apagar a stack **e o usuário IAM** (seção 12).
- **Segredos (4)**: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `DB_PASSWORD`, `JWT_SECRET`.
- **Esteira** (`deploy.yml`): entra na AWS → `aws cloudformation deploy` do `infra.yaml` (stack `gestorpro`) → lê
  as saídas `IpPublico` e `IdDaInstancia` e escreve o IP no resumo → build da imagem → SSH com **chave descartável
  liberada por EC2 Instance Connect** (`send-ssh-public-key`, vale 60 s, antes de cada conexão) → save/load →
  compose up → espera o 401. Sem par de chaves na planta e sem chave SSH guardada em lugar nenhum.
- **Prompt 3** só escreve a planta (nada é criado). **Prompt 4** escreve a esteira e gera senha + JWT.
  **Prompt 5** faz o push; o primeiro deploy monta a sala. O campo do IP foi para a seção 08.
- **Risco novo tratado no texto**: com a chave no cofre, qualquer push recria a sala; por isso a seção 12 manda
  apagar o usuário IAM, e a lista de saída ganhou esse item.
- **NÃO conferido**: nada disso rodou numa conta real. Em especial o EC2 Instance Connect no Amazon Linux 2023 e
  o `cloudformation deploy` pela esteira. Os dois YAML só foram lidos por um parser (sem cfn-lint/actionlint
  desta vez). Os vídeos ainda dizem "você entrega a planta" e "a chave da sala no cofre": continuam aceitáveis.
- `SEM_MUSICA=1 python3 tooling/build-cap15.py` gera a página sem os clipes de música (usado na publicação de
  12/12, porque as músicas ainda não tinham sido aprovadas).

## Cortes para caber em 4 h — 2026-12-12 (decisão do professor)

Saíram do caminho principal e viraram blocos recolhidos "Opcional, para fazer em casa": o alarme de gastos
(seção 03), rodar a API pelo IntelliJ com banco criado no DBeaver (seção 04) e a collection do Insomnia (seções
04 e 08). Na aula: `git clone` → Prompt 1 (Docker sobe API + Postgres) → prova só com GET no navegador (401).
O DBeaver não entra na aula. A conta de usuário é criada pela tela do front, na seção 10.

## Front com acabamento — 2026-12-12 (pedido do professor: "bonito e moderno, isso é importante")

`tooling/cap15/web-referencia/` foi redesenhado: login em tela dividida, indicadores, busca, selos de estoque,
cartões de fornecedor, painel lateral de cadastro, aviso de sucesso, estados de carregando e vazio, e versão de
celular (barra embaixo, lista em cartões). Sem biblioteca nova. O Prompt 6 passou a descrever essas telas e a
aparência em detalhe, porque o resultado de cada aluno depende do agente dele. Conferido no navegador com a API
de referência no Docker (desktop e 375 px, cadastro de produto). Não conferido: o que o agente de um aluno gera
com o prompt novo.

**Plano B do front (12/12):** repositório público `kelsonvictr/gestorpro-web-turma06` (cópia de `tooling/cap15/web-referencia/`; cópia de trabalho em `~/Documents/workspace/curso-fullstack/turma06/gestorpro-web-turma06`). Bloco recolhido na seção 09. Mudou o front de referência? Atualize os dois.

## Repositórios criados pelo site — 2026-12-12 (decisão do professor)

Nada no caminho da aula depende do `gh`. O aluno cria os repositórios `gestorpro-api` e `gestorpro-web` em
github.com/new (privado, vazio), copia o endereço e troca `COLE_AQUI_O_ENDERECO_DO_REPOSITORIO` nos Prompts 2 e 7.
O Prompt 5 só faz o push: o aluno assiste a esteira na aba Actions e lê o IP em Summary.
