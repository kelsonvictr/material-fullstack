# 15 — Novo arco do curso (a partir da turma 07)

> **Status:** direção aprovada pelo prof em 2026-11-26. **Nada implementado ainda.**
> A turma 06 segue o arco atual (`04-conteudo-curso.md`) até o fim; esta reforma vale da próxima
> turma em diante. Nenhum capítulo existente deve ser apagado por causa deste documento.

## Por que mudar

Diagnóstico do prof (2026-11-26), com o qual a análise concordou:

1. **O React feito à mão ficou cansativo.** Os Caps 4–8 somam ~7.600 linhas e mais de 30 passos de
   digitação encadeada antes de a IA aparecer no Cap 9. A aula vira caçar vírgula, não entender.
2. **A turma engaja muito mais no backend.** Motivação é o recurso mais escasso com iniciante.
3. **O front construído no começo é esquecido.** Quando a API ficava pronta, ninguém lembrava mais
   como era o projeto do front.
4. **O front precisava de um backend de mentira.** `json-server`, `db.json`, mocks no formato do ERP
   e login mock com senha em texto puro existiam só porque a API ainda não existia.
5. **A teoria de HTTP/API aparecia três vezes** (Cap 3, Cap 7 e Parte 0 do Cap 12), sempre porque a
   turma "ainda não viu backend".

### O que o curso passa a vender

O curso que transmite sintaxe ficou datado: a IA escreve sintaxe de graça. O presencial vale pelo que
a IA não entrega: **modelo mental** (máquinas, teatro, vídeos), **critério para julgar código**
(matriz de auditoria, ritual de revisão), **alguém que destrava** e ritmo de turma.

> Posicionamento: **fullstack para quem vai trabalhar com IA — você aprende a dirigir e a auditar.**

### O que o mercado ainda cobra (e o que não cobra)

- Decorar a sintaxe de `useState`/`useEffect` vale cada vez menos.
- **Explicar** o que está por trás vale mais: o que causa re-render, quando um efeito roda, onde mora
  o estado. Entrevistas de júnior ainda perguntam isso, às vezes em live coding sem IA.
- Os erros que a IA comete em React são conceituais (efeito sem dependências virando loop de
  requisições, estado duplicado, mutar array, `key={index}`). Quem entende o conceito enxerga o bug;
  quem não entende aceita o código.

## Regras do novo arco

1. **A IA nunca entra num conceito que o aluno ainda não fez à mão pelo menos uma vez.**
   O núcleo à mão é curto (um contador, um efeito, um `.map()` com `key`), mas existe.
2. **Front "dirigido e auditado", não vibe coding.** Vibe coding é aceitar código sem ler; aqui todo
   código gerado passa por checklist de auditoria ligado aos conceitos.
3. **Java na mão.** IA só como **tutora** ("me explica esse erro sem me dar a resposta"), nunca como
   escritora, no Java básico.
4. **TS só depois do Java.** No começo é peso morto; depois do Java é "o JS que você já viu, com
   tipos, igual ao Java" e cabe numa aula curta.
5. **O front final consome a API Spring que a turma acabou de construir.** A conexão entre front e
   back é a semana seguinte, não seis meses depois. Não existe mais um projeto de front contínuo do
   começo ao fim do curso.
6. **Vídeos no padrão dos caps de Spring em todo o curso** (pedido do prof, 2026-11-26 — ver
   "Vídeos" abaixo).
7. Continuam valendo: PT-BR, escapar `<>&` em `<pre>`, ligatures desligadas, aviso de IDE para `->`
   e `=>`, olhinho, caderno de engenharia, didática progressiva.

## O desenho

| Bloco | O que é | Proporção mão × agente |
|---|---|---|
| **Front nível 1** | HTML/CSS → agente mexe na página do aluno → IA conceitual → JS mínimo → página consumindo API pública | ~20% à mão, 80% agente auditado |
| **Java + OO** | Pré-Spring | à mão; IA só como tutora |
| **Spring** | API completa (fluxo atual dos Caps 12–14) | à mão no começo; IA nas partes burocráticas (como o Cap 14 já faz) |
| **TS-ponte** | "JS com tipos, igual ao Java" | 1 aula curta |
| **Front nível 2** | Conceitos de React com as máquinas atuais → agente monta as telas da API deles → integração → deploy | conceito à mão, telas com agente |

### Front nível 1, aula a aula

**Aula 1 — HTML/CSS e o primeiro agente** (sem teoria de IA ainda)
- HTML/CSS bem básico, exemplos simples. O "uau, apareceu na tela" da primeira aula é o que mais
  engaja; preservar.
- Primeiro uso do agente: **ele modifica a página que o aluno acabou de escrever à mão** ("deixa com
  cara de portfólio", "adiciona uma seção de contato"), em vez de criar uma do zero. O aluno compara
  o que ele fez com o que a IA fez, reconhece as tags e lê o diff. Criar do zero seria mágica.

**Aula 2 — IA conceitual, JS mínimo e API pública**
- IA conceitual e teórica (LLM, próxima palavra, loop do agente, prompt = spec, ritual de revisão).
  Vem depois de eles sentirem o agente: o "como isso funciona?" já está na cabeça deles.
- **JavaScript**, não TypeScript. Poucas coisas à mão: variável, função, `if`, evento de clique.
- Volta aos agentes: construir algo com HTML + CSS + JS consumindo uma **API pública**
  (`fakestoreapi.com`, já usada no Cap 3).
- API explicada **por cima**, com a promessa explícita: "vamos abrir essa caixa no backend". É um
  gancho, não uma dívida.
- Fecha o front nível 1.

### Java + OO
- Na mão. O compilador é professor: o erro de `javac` ensina tipo, escopo e sintaxe (catálogo real em
  `11b-catalogo-erros-javac.md`). OO é o modelo mental do Spring inteiro (classe, objeto,
  construtor, interface, injeção de dependência); quem não fez à mão só copia `@Service`.
- ⚠️ **O Cap 11 atual cabe numa manhã porque a turma já viu JS** (tipos, `if` e `for` em 35 min). No
  novo arco o JS é mínimo, então o Java vira, na prática, a primeira linguagem séria da turma. O
  Cap 11 precisa de mais tempo para lógica (provável: duas manhãs).

### Spring
- Segue o fluxo atual: Parte 0 de HTTP/API/REST (Cap 12, agora a explicação "de verdade" prometida
  no front nível 1) → primeira API (Cap 12) → DTO/validação/`@ManyToOne` (Caps 13, 13b) → Security +
  JWT feito com IA (Cap 14). Secretos (12b, 13c) continuam como desafios.

### TS-ponte
- Uma aula curta, logo antes do front nível 2. O template `react-ts` do Vite e os agentes geram TS
  por padrão; depois de meses de Java, o aluno lê tipos com naturalidade.

### Front nível 2
- Conceitos de React com as máquinas que já existem nos Caps 4–7: componente/props, `useState`,
  `useEffect`, `key`, condicional, e no máximo rotas. Um exercício curto à mão por conceito.
- O agente monta as telas sobre a API Spring da turma. O aluno audita com checklist: "onde mora o
  estado?", "quando esse efeito roda?", "o token está indo no header?", "o que aparece com 401/403?".
- A integração vira aula de verdade: CORS, token no header, 401/403 na tela, loading e erro.
- Deploy: Vercel para o front. ⚠️ A API Spring + PostgreSQL precisa de outro host (Render, Railway
  ou similar), o que é uma aula de deploy por si só — ver "Decisões em aberto".

## Vídeos: o padrão dos caps de Spring vale para o curso inteiro

Pedido do prof (2026-11-26): os vídeos dos Caps 12–14 ficaram muito bons e devem existir em todos os
blocos do novo arco, front incluído.

- **Referência:** o motor do Cap 13b ("peça por peça", vídeo principal + vinhetas, usado de novo no
  Cap 14 em `tooling/cap14/video-portaria/`) e os vídeos 8-bit dos Caps 12/13 (Tico, Beto e Lia;
  skill `video-8bit-didatico`). Gerador com modo `--ensaio` (sem voz) antes de gastar voz.
- **Formato por capítulo:** um vídeo principal que abre o encontro (recapitula o anterior e apresenta
  a peça nova) + vinhetas curtas por conceito. Sem autoplay, player controlado pelo professor
  (`.fluxo-player` de `capitulos/12-spring-primeira-api/parte0.js`: sem autostart, ritmo lento,
  botões fluxo a fluxo).
- **Vídeos do front antigo** (Remotion e HyperFrames dos Caps 3–7: `jornada-fetch`, `o-que-e-api`,
  `anatomia-json`, `esteira-map`, `vida-do-componente`…) são aproveitáveis como base, mas os que
  ficarem no novo arco devem ser **refeitos ou nivelados ao padrão do Spring** (voz, legenda,
  personagens, ritmo), para o curso ter uma cara só.
- **Candidatos naturais:** aula 1 (a página que o agente transformou, tag por tag), aula 2 (o que é
  um LLM / o loop do agente / o que é uma API "por cima"), Java + OO (o teatro do Cap 11 já existe;
  avaliar vídeo), TS-ponte (Java × TS lado a lado), front N2 (estado → re-render, efeito e
  dependências, o token viajando no header, CORS).
- **Custo:** vozes ElevenLabs são cobradas. Cada lote de geração precisa de autorização própria do
  prof, com estimativa de caracteres (o Cap 14 usou 3.481 de ~5 mil autorizados).

## Orçamento tentativo (15 sábados)

> Proposta para discussão, **não aprovada**. Ajustar antes de planejar capítulos.

| Sábado | Conteúdo |
|---:|---|
| 1 | Front N1 · aula 1: HTML/CSS + agente mexe na página do aluno |
| 2 | Front N1 · aula 2: IA conceitual + JS mínimo + agente com API pública |
| 3–4 | Java + OO na mão (Cap 11 expandido) |
| 5 | HTTP/API/REST + Spring: primeira API (Cap 12) |
| 6–8 | Cap 12 (fim) + Cap 13 (DTO, validação, `@ManyToOne`) + 13b |
| 9–10 | Cap 14 (Security + JWT, dois encontros) |
| 11 | TS-ponte + conceitos de React com máquinas |
| 12–13 | Front N2: agente monta as telas da API + integração |
| 14 | Deploy |
| 15 | Apresentação / formatura |

## O que acontece com o material atual

| Material atual | No novo arco |
|---|---|
| Cap 0 / 00b (fullstack, ambiente) | Fica; 00b ganha a instalação do agente como **tarefa pré-aula** |
| Cap 1 HTML/CSS | **Enxugado** para a aula 1; Forja de Tags e mini-browser reaproveitados |
| Cap 2 JavaScript | **Enxugado** ao mínimo da aula 2 |
| Cap 3 DOM/eventos/fetch | Vídeos `o-que-e-api`, `anatomia-json`, `jornada-fetch` e o 🧪 API ao vivo vão para a aula 2 |
| Cap 9 IA & agentes | Parte conceitual vai para a aula 2; setup de agente para 00b/aula 1 |
| Caps 4–7 React | **Máquinas e vídeos** vão para o front N2; treinos de digitação saem |
| Cap 8 Router | Comprimido: rotas viram um conceito curto no front N2 |
| 05b Desafios | Sai do caminho principal |
| Cap 10 GestorPRO | Vira o front N2 sobre a **API Spring real**; sai `json-server` e login mock; caderno e mapa de engenharia adaptados |
| Cap 11 Java | Expandido (mais lógica) |
| Caps 12–14 Spring | Ficam como estão |
| `07-sequencia-http-fetch-axios.md` | Revogado para o novo arco (as regras de "não antecipar" deixam de valer) |

## Decisões em aberto

1. **Destino dos Caps 4–8 e 05b:** acervo de consulta (trilha extra para quem quer React à mão) ou
   arquivados fora do hub?
2. **Front N1 em 2 ou 3 sábados?** Um terceiro sábado permitiria um mini-projeto próprio de front N1.
3. **Agente na aula 1:** qual ferramenta, e a turma precisa de conta paga? Instalar na própria aula 1
   come o tempo do "uau visual"; provável que vire tarefa pré-aula no 00b.
4. **Deploy da API:** onde hospedar Spring + PostgreSQL, ou se a demo final aponta para `localhost`.
5. **Cap 11 em uma ou duas manhãs**, dado que o JS do front N1 é mínimo.
6. **Vídeos:** qual motor por bloco (13b "peça por peça" × 8-bit) e quais vídeos antigos do front
   são refeitos ou aposentados.
7. **Formato do capítulo de front N2:** reaproveitar o padrão do Cap 14 (conceito → prompt pronto →
   "o que deve aparecer" → pontos de revisão → prova) parece natural.

## Próximo passo sugerido

Antes de reescrever tudo, **prototipar um capítulo** no formato novo e ver a reação da turma. Os
candidatos são a aula 1 do front N1 (mais barata) ou o conceito de `useState` do front N2 (o que mais
testa a regra "à mão antes do agente").

## Docs a atualizar quando a reforma for implementada

`00-overview.md` (ordem front × back, stack), `04-conteudo-curso.md` (mapa), `07-sequencia-http-fetch-axios.md`
(revogação), `09-plano-caps-09-10.md` (Cap 9/10 redistribuídos), hub `index.html`.
