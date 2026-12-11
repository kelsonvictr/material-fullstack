# context/ — Memória viva do projeto (SDD)

Esta pasta guarda o **contexto de design e didática** do material de Frontend do curso
Fullstack. Antes de criar ou editar qualquer capítulo, leia os docs relevantes aqui.
A ideia (Spec-Driven Development) é simples: **nunca perder o contexto** — qualquer pessoa
(ou IA) que abrir o projeto consegue continuar do mesmo jeito.

## Índice

| Arquivo | O que documenta |
|---------|-----------------|
| [00-overview.md](00-overview.md) | Visão geral: público, professor, stack, como o front se conecta ao back |
| [01-design-system.md](01-design-system.md) | Cores, tipografia, componentes, classes obrigatórias |
| [02-padroes-didaticos.md](02-padroes-didaticos.md) | Como ensinar: analogia antes do código, estrutura de capítulo, tom |
| [03-padrao-olhinho.md](03-padrao-olhinho.md) | O padrão 👀 de esconder a resposta (dica → PARE! → solução) |
| [04-conteudo-curso.md](04-conteudo-curso.md) | Mapa de capítulos do front (o arco completo) |
| [05-decisoes.md](05-decisoes.md) | Log de decisões de arquitetura/didática (com datas) |
| [06-imagens-e-memes.md](06-imagens-e-memes.md) | Política de imagens, memes aprovados e como gerar via OpenAI |
| [07-sequencia-http-fetch-axios.md](07-sequencia-http-fetch-axios.md) | Quando HTTP/fetch/axios entram no arco (e por que não antecipar) |
| [08-plano-caps-06-07.md](08-plano-caps-06-07.md) | Spec dos Caps 6 (useState) e 7 (useEffect): seções, máquinas, vídeos HyperFrames, treinos |
| [09-plano-caps-09-10.md](09-plano-caps-09-10.md) | Spec dos Caps 9 (IA & Agentes) e 10 (Projeto GestorPRO) |
| [10-caderno-engenharia.md](10-caderno-engenharia.md) | Caderno de Engenharia: documentador digital do aluno (motor `shared/caderno.js`) |
| [11-plano-cap-11-java.md](11-plano-cap-11-java.md) | Spec do Cap 11 (Java & OO direto ao ponto) — uma manhã, um projeto e teatro didático |
| [11a-levantamento-backend.md](11a-levantamento-backend.md) | O que o material de backend assume vs ensina de Java (base do Cap 11) |
| [11b-catalogo-erros-javac.md](11b-catalogo-erros-javac.md) | Mensagens REAIS do javac/JVM 21 (25 erros + 14 saídas de runtime) para citar verbatim |
| [12-plano-cap-12-spring.md](12-plano-cap-12-spring.md) | Plano e implementação do Cap 12: Initializr, Docker/PostgreSQL, SQL, IntelliJ/JDK 21 e CRUD de Fornecedor; checkpoints e validação |
| [12a-plano-teoria-http.md](12a-plano-teoria-http.md) | Parte 0 do Cap 12: HTTP, API e REST com o filme HyperFrames `jornada-http` (6 fluxos, player controlado pelo professor), labs de status e de endpoints |
| [13-plano-cap-13-dto-validacao.md](13-plano-cap-13-dto-validacao.md) | Plano e implementação do Cap 13: Produto com DTO/record (conversão no Service, sem Mapper desde 24/10), BigDecimal, lambda/stream, 404, Bean Validation (400), tratador de erros, @ManyToOne e Cliente feito pelo aluno; fonte única `tooling/cap13/` + build e validadores |
| [13b-guia-telao.md](13b-guia-telao.md) | Cap 13b: guia de telão do Cap 13 (7 peças × Fornecedor da turma 06), vídeos 3D "peça por peça", fluxos animados, `() ->` em destaque |
| [14-plano-cap-14-security-jwt.md](14-plano-cap-14-security-jwt.md) | Plano e implementação do Cap 14: Spring Security + JWT + roles feito com IA; analogia do crachá, matriz de permissões como spec e termo de aceite, prompts rodados de verdade, API de referência, validador `validate-cap14.py`, BugZilla de segurança e máquinas; fonte única `tooling/cap14/` + `build-cap14.py` |
| [15-novo-arco-turma-07.md](15-novo-arco-turma-07.md) | **Novo arco a partir da turma 07** (direção aprovada em 26/11, não implementado): front nível 1 curto com agente → Java na mão → Spring → TS-ponte → front nível 2 com React feito por agente e auditado sobre a API real; vídeos no padrão do Spring no curso inteiro; orçamento tentativo e decisões em aberto |
| [18-plano-cap-15-deploy.md](18-plano-cap-15-deploy.md) | Cap 15: deploy da API na EC2 (compose + CloudFormation + GitHub Actions por SSH) e front na Vercel, tudo com IA; Liga Pontos com localStorage neste site |

## Regra de ouro

Quando aprender algo novo sobre o projeto, **registre aqui**. Contexto que mora só na
cabeça de alguém é contexto perdido.
</content>
