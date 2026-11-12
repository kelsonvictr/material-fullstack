# 14 — Plano do Cap 14 · A API ganha portaria: autenticação, roles e JWT (com IA)

> **CONSTRUÍDO em 2026-11-12**: API de referência, página do capítulo, sete máquinas, caderno e
> apoio (ver "API de referência" e "Implementação" no fim). Vídeos publicados no mesmo dia (ver "Vídeos" no fim).
> Pedido do professor: depois do CRUD completo
> de Fornecedor, Cliente e Produto, um capítulo de **autenticação com Spring Security feito todo com
> IA**. O que importa é o aluno **conhecer bem os conceitos** (autenticação, autorização, roles) e
> **entender muito bem o JWT**; a configuração e a arquitetura do Spring Security ficam a cargo do
> agente, com bons prompts. Com os vídeos didáticos que já vêm sendo feitos.
>
> Pasta proposta: `capitulos/14-spring-security-jwt/`.
>
> Itens marcados **(confirmar)** dependem de resposta do professor; itens marcados **(validar na
> referência)** só viram texto de capítulo depois de rodarem de verdade na API de referência.

## Ponto de partida e transformação

**Base:** `~/Desktop/api` (o professor apontou como "a base de onde quero chegar"). Pacote
`com.gestorpro.api`, Spring Boot 4.1.1, Java 21, PostgreSQL, Lombok. Em 2026-11-12 o Fornecedor
dessa base foi **nivelado** ao padrão de Produto e Cliente (ver "Base nivelada" no fim). Os três
cadastros têm RequestDTO/ResponseDTO, `@Valid`, 404 e conversão no Service. O `TratadorDeErros`
(400 de validação) já existe na base; na sala ele será feito no início da próxima aula.

**O que a turma já sabe e será reutilizado:**

- Cap 12 Parte 0: HTTP, status, cabeçalhos, "qualquer um manda requisição direto, sem a tela".
- Cap 13: DTO decide o formato; `@Valid` é a porta; `ResponseStatusException`; tratador de erros.
- Cap 9: agente, **prompt = mini-spec (4 ingredientes)**, **ritual de revisão ①–⑤**.
- Cap 10: `AGENTS.md`; e um **login mock** (usuários no `db.json`, senha em texto puro com aviso)
  com a promessa "o Java Spring real vem na metade backend". Este capítulo paga essa promessa.
- Ferramentas de requisição: Insomnia e arquivos `.http`.

**Ao final, o aluno deve conseguir:**

- explicar a diferença entre autenticação e autorização, e entre **401** e **403**;
- explicar por que senha vira hash e por que hash não é criptografia;
- abrir um JWT, apontar as três partes e dizer o que cada uma garante (e o que **não** garante);
- ler uma matriz de permissões e transformá-la em prompt;
- conduzir um agente para implementar segurança numa API que ele já conhece;
- **provar com requisições** que a implementação cumpre a matriz, e recusar a que não cumpre;
- apontar, no código gerado, qual arquivo faz o papel de cada conceito.

**Regra central (liga teoria, simulação e prática):** *toda requisição mostra o crachá. A API
confere o selo, lê o cargo e só então decide. Sem crachá válido: 401. Crachá válido sem
permissão: 403.*

**Regra de trabalho (o eixo "com IA"):** *a IA escreve a segurança; quem assina é você, e só
assina depois de provar com requisições.* Segurança é o assunto em que aceitar código sem conferir
custa mais caro; por isso o capítulo é montado em volta da verificação, não da geração.

**Caso contínuo:** o GestorPRO ganha funcionários. **Marina** (dona, `ADMIN`) e **Caio**
(`VENDEDOR`). A requisição-ataque é sempre a mesma e atravessa o capítulo inteiro:

| Momento | `DELETE /produtos/1` | Resposta |
|---|---|---|
| Hoje (API aberta) | qualquer pessoa | 204, o Teclado Mecânico some |
| Depois do prompt 3 | sem token | **401** |
| Depois do prompt 4 | com o token do Caio | **403** |
| Depois do prompt 4 | com o token da Marina | 204 |

**Analogia única: o crachá da empresa.** A recepção confere quem você é e entrega um crachá
(login → token). O crachá tem nome, cargo e validade impressos (payload), e um selo que denuncia
adulteração (assinatura). Cada catraca lê o crachá sem telefonar para a recepção (stateless).
O cargo impresso decide quais portas abrem (role).

- Não confundir com o Cap 13, que já usou "a porta confere" para o `@Valid`. Dizer explicitamente:
  **a catraca vem antes da porta**. A catraca pergunta *quem é você*; a porta do `@Valid` pergunta
  *o formulário está certo?*. Uma requisição sem crachá nem chega a ter o formulário conferido.

**Limites (ditos ao aluno):**

- O payload do JWT **não é segredo**: qualquer um lê. Nunca vai senha nem dado sensível ali.
- A assinatura garante que o conteúdo não foi alterado; não esconde o conteúdo.
- Token roubado funciona até expirar. Por isso existe validade, e por isso HTTPS em produção.
- Segurança no React (esconder botão) não substitui a da API; a regra mora no servidor.
- O agente pode gerar código que **parece** seguro. Aparência não é prova; requisição é.

## O que entra e o que fica de fora

**Entra:**

- Conceitos: autenticação × autorização, 401 × 403, hash de senha (BCrypt), sessão × token
  (bem curto), JWT (anatomia, assinatura, validade), roles, matriz de permissões, onde o Spring
  Security fica na viagem da requisição (cadeia de filtros, só como figura).
- Implementação pelo agente: `Usuario` + `Role`, registro, login, emissão e validação de JWT,
  regras por role, respostas 401/403 em JSON, seed do primeiro `ADMIN`.
- Um único passo **na mão**: adicionar a dependência do Spring Security e ver a API inteira
  responder 401 (seguro por padrão).
- `AGENTS.md` do backend com versões fixadas.
- Tour guiado do código gerado, auditoria com matriz de testes, BugZilla de segurança.

**Fica de fora (dito ao aluno, sem prometer data):**

- Refresh token, logout com lista de bloqueio, "esqueci minha senha".
- OAuth2, login social, resource server.
- **CORS e integração com o React**: continuam no capítulo único de integração (decisão de
  2026-10-09). Este capítulo não antecipa; só deixa a API pronta para ele.
- `@PreAuthorize` e segurança por método: um box "existe por aí".
- HTTPS na prática, rate limiting, auditoria de acessos, testes automatizados de segurança.

## Decisões técnicas recomendadas

| Tema | Recomendação | Por quê |
|---|---|---|
| Biblioteca JWT | **jjwt 0.12.6** (`jjwt-api`, `jjwt-impl`, `jjwt-jackson`) | É a que o projeto final antigo (`projetos-fullstack/final/api`) já usa; o professor conhece. |
| Estrutura | pacote `security/` com `SecurityConfig`, `JwtService`, `JwtAuthFilter`; `AuthController`, `AuthService`, `Usuario`, `Role`, `UsuarioRepository`, DTOs de auth | Mesmos nomes do projeto final antigo; cada arquivo corresponde a um conceito. Sem `Impl`. |
| Filtro próprio × resource server | **filtro próprio** | No resource server a validação fica invisível; com o filtro, o aluno abre um arquivo e vê "pega o cabeçalho, confere, libera". |
| Onde ficam as regras | **num lugar só**, por URL e verbo, no `SecurityConfig` | A config vira espelho da matriz; dá para ler uma ao lado da outra. |
| Roles | enum `Role { ADMIN, VENDEDOR }`; `ESTOQUISTA` no desafio solo **(confirmar)** | Dois cargos no guiado; o terceiro mostra por que role não é um booleano "é admin". |
| Login | por `email` + `senha` | Cliente já tem e-mail; é o que a tela do Cap 10 usa. |
| Token | HS256; claims `sub` (e-mail), `role`, `iat`, `exp`; validade em propriedade | Validade curta em propriedade permite a experiência "espere 1 minuto e tente de novo". |
| Segredo | `app.jwt.secret=${JWT_SECRET:valor-de-desenvolvimento}` e `app.jwt.expiration-ms` no `application.properties` (mesmos nomes do projeto final antigo) | Um box explica: em produção vem de variável de ambiente. Segredo dentro de classe Java é item da BugZilla. |
| Registro | `POST /auth/registrar` público, **sempre cria `VENDEDOR`** **(confirmar)** | Casa com a tela de registro do Cap 10. Role vinda do corpo é ignorada. |
| Primeiro ADMIN | seed na subida da aplicação, se não existir nenhum | Resolve "quem cria o primeiro admin?" sem endpoint aberto. |
| Dar cargo | `PUT /usuarios/{id}/role`, só `ADMIN` | Fixa a ideia: cargo quem dá é o admin, nunca o próprio usuário. |
| Erros | 401 e 403 em JSON, com mensagem em português | `@RestControllerAdvice` não alcança o filtro: é o erro previsível do capítulo. |

**Fatos conferidos em 2026-11-12:**

- O Spring Boot 4.1.1 resolve **Spring Security 7.1.1** (conferido pelo Maven na base).
- Agentes tendem a gerar sintaxe antiga (`WebSecurityConfigurerAdapter`, `antMatchers`,
  `authorizeRequests`, encadeamento com `.and()`), que não compila nessa versão. O prompt e o
  `AGENTS.md` fixam versões e proíbem essa sintaxe. Vira lição ligada ao Cap 9: o agente tem data
  de corte de conhecimento.

**Validado na referência em 2026-11-12** (respostas reais, PostgreSQL 17):

- **`/error` precisa estar liberado.** Sem a linha `requestMatchers("/error").permitAll()`, um
  `GET /produtos/999` com token válido de ADMIN responde **401 "Não autenticado"** em vez de 404; o
  409 de e-mail repetido e o 401 de login errado também viram o 401 genérico. O 400 de validação
  **não** é afetado (o `TratadorDeErros` responde direto, sem passar pelo `/error`).
- **O aviso "Using generated security password" continua no log** depois de toda a configuração,
  porque não há `UserDetailsService` (proibido no `AGENTS.md`, para o código ficar simples).
  Conferido: usar essa senha com autenticação Basic responde 401. É inofensivo; o capítulo precisa
  dizer isso, porque o aluno vai ver o aviso.
- **O jjwt escolhe o algoritmo pelo tamanho da chave.** Com o segredo de desenvolvimento (55 bytes),
  o uso mais comum (`Keys.hmacShaKeyFor` + `signWith(chave)`) geraria **HS384**. O prompt 2 manda
  HS256 explicitamente e diz que o segredo é texto UTF-8, não Base64. O Raio-X do crachá conta com isso.
- **Trocar o último caractere do token pode continuar dando 200**: os bits finais da assinatura em
  Base64URL são ignorados. Orientar o aluno a trocar um caractere **do meio**.
- **O Jackson do Boot 4.1.1 já ignora campo desconhecido**: `"role":"ADMIN"` no registro é
  descartado sem configuração.
- **Nenhum erro de compilação por sintaxe antiga** apareceu com o `AGENTS.md` fixando as versões.
  O item 1 da BugZilla continua valendo como trecho fabricado, para o aluno reconhecer.

## Matriz de permissões (a spec do capítulo)

É a peça central: o aluno recebe a matriz, entrega a matriz ao agente e, no fim, **preenche a
mesma matriz com o que a API respondeu**.

| Requisição | Sem token | `VENDEDOR` | `ADMIN` |
|---|---|---|---|
| `POST /auth/registrar`, `POST /auth/login` | 201 / 200 | 201 / 200 | 201 / 200 |
| `GET /auth/eu` | 401 | 200 | 200 |
| `GET` de `/fornecedores`, `/produtos`, `/clientes` (lista e por id) | 401 | 200 | 200 |
| `POST` e `PUT` em `/clientes` | 401 | 201 / 200 | 201 / 200 |
| `POST` e `PUT` em `/produtos` e `/fornecedores` | 401 | **403** | 201 / 200 |
| `DELETE` em qualquer cadastro | 401 | **403** | 204 |
| `GET /usuarios`, `PUT /usuarios/{id}/role` | 401 | **403** | 200 |

Linhas de regressão (a segurança não pode quebrar o que funcionava):

- `GET /produtos/999` com token → continua **404** com a mensagem.
- `POST /produtos` inválido com token de `ADMIN` → continua **400** com os campos.
- Token com um caractere trocado → 401. Token expirado → 401.
- Resposta de registro, de login e de `GET /usuarios` **nunca** traz a senha nem o hash.
- Registro enviando `"role": "ADMIN"` no corpo → usuário criado como `VENDEDOR`.

Desafio solo: a matriz ganha a coluna `ESTOQUISTA` (lê tudo; cadastra e edita produtos; não
escreve em clientes nem fornecedores; não exclui nada).

## Recorte e ritmo

Dois encontros **(confirmar)**, no mesmo molde dos Caps 12 e 13.

- **Encontro A · Quem é você?** conceitos, o passo na mão, prompts 1 a 3. Sai com login
  funcionando e a API trancada.
- **Encontro B · O que você pode?** roles, prompt 4, tour do código, desafio solo, BugZilla,
  termo de aceite.

Um conceito por vez, e nenhum prompt antes do conceito que ele implementa.

## Roteiro do capítulo

### Encontro A

**0. Abertura: a API está de porta aberta.** O professor (ou o aluno) apaga um produto pelo
Insomnia sem se identificar. Pergunta: quem fez isso? A API não sabe. Retoma o login mock do
Cap 10 e o aviso de senha em texto puro.

**1. Autenticação × autorização.** Duas perguntas diferentes: *quem é você?* e *o que você
pode?*. 401 = não sei quem você é. 403 = sei quem você é, e a resposta é não.
Vídeo/vinheta + máquina 🚦 **401 ou 403?**.

**2. Senha não se guarda: guarda-se o hash.** Mesma senha, duas vezes, dois hashes diferentes;
não existe caminho de volta; conferir é refazer a conta. Máquina 🔐 **Moedor de senhas**.
Limite: hash não é criptografia.

**3. Sessão × token (curto).** O servidor lembrar de cada um × cada um carregar o próprio
crachá. Por que API costuma usar token.

**4. JWT: o crachá, parte por parte.** Cabeçalho, payload, assinatura. Base64 não esconde nada.
A assinatura depende do conteúdo e do segredo. Validade. Máquina 🪪 **Raio-X do crachá**: o
aluno troca `VENDEDOR` por `ADMIN` no payload e vê o selo quebrar. É a seção mais longa e a que
mais pesa ("JWT, explicar muito bem").

**5. A viagem da requisição com crachá.** Login → token → `Authorization: Bearer …` → catraca
(filtro) → porta (`@Valid`) → Controller. Player fluxo a fluxo, sem autostart
(padrão `.fluxo-player`): login, requisição com token, sem token, token adulterado.

**6. Na mão: o cadeado padrão.** Único código digitado: a dependência
`spring-boot-starter-security` no `pom.xml`. Reiniciar, repetir `GET /produtos`: 401. Mostrar
o log real. Conceito: seguro por padrão; daqui em diante, o trabalho é dizer o que abre.

**7. `AGENTS.md` do backend.** Texto pronto para copiar: stack com versões, pacotes, convenções
da sala (DTO `record`, conversão no Service, `ResponseStatusException`, nomes dos campos
injetados, sem Mapper, sem `Impl`), e a lista do que é proibido (sintaxe removida, dependência
fora da lista, mexer nos cadastros sem pedir).

**8. Prompt 1 · Usuários com senha em hash.** `Usuario`, `Role`, registro. Por enquanto a config
libera tudo, para a API voltar a responder. **Prova:** registrar; abrir a tabela `usuarios` e ver
o hash; resposta sem senha; `"role": "ADMIN"` no corpo ignorado.

**9. Prompt 2 · Login devolve o crachá.** **Prova:** colar o token no Raio-X; senha errada → 401
com mensagem que não revela se o e-mail existe.

**10. Prompt 3 · Trancar a API.** Filtro + regra "tudo exige token, menos login e registro" +
401 em JSON + `GET /auth/eu`. **Prova:** a requisição-ataque sem token → 401; com token → 204;
token adulterado → 401; 404 e 400 continuam vivos.

**11. Fechamento do encontro A.** A API sabe quem é cada um. Falta decidir o que cada um pode.

### Encontro B

**12. Roles: cargos.** O cargo vai impresso no crachá. A matriz de permissões como documento
de negócio (quem decide é a Marina, não o programador). Máquina 🗂️ **Matriz viva**.

**13. Prompt 4 · A matriz vira regra.** O aluno entrega a matriz ao agente. Seed do ADMIN,
`/usuarios`, troca de role, 403 em JSON. **Prova:** a matriz inteira, linha por linha.

**14. Tour guiado: o que o agente construiu.** Um mapa dos arquivos, cada um ligado ao conceito
(recepção = `AuthController`/`AuthService`; cofre = BCrypt; máquina de crachá = `JwtService`;
catraca = `JwtAuthFilter`; quadro de regras = `SecurityConfig`). Lê-se o suficiente para
localizar cada regra da matriz no código. Não é leitura linha a linha.

**15. Sua vez: o cargo novo.** `ESTOQUISTA`. O aluno escreve o prompt com os 4 ingredientes a
partir da matriz ampliada, roda, revisa, prova.

**16. BugZilla de segurança.** Trechos "gerados" com defeito para o aluno recusar (lista abaixo).

**17. Termo de aceite.** A matriz preenchida com os status reais, no Caderno de Engenharia.

**18. Fechamento.** O que a API garante agora e o que ainda não garante (os limites). Sem
prometer a integração.

## Prompts

Os textos estão em `tooling/cap14/prompts/` e o `AGENTS.md` do backend em `tooling/cap14/AGENTS.md`.
Formato do Cap 10: "Leia o AGENTS.md antes de começar", o que criar, regras, "Pronto quando".
Nomes de classes, pacotes e endpoints **fixados no prompt**, para a turma chegar a um código
parecido e o professor conseguir socorrer.

| # | Arquivo | Entrega | Conferências do validador ao fim da etapa |
|---|---|---|---|
| 0 | (na mão) | dependência `spring-boot-starter-security` no `pom.xml` | 4 |
| 1 | `prompt-1-usuarios.md` | `Usuario`, `Role`, `UsuarioRepository`, DTOs, `POST /auth/registrar`, BCrypt, config liberando tudo | 12 |
| 2 | `prompt-2-login.md` | jjwt, `JwtService.gerarToken`, `POST /auth/login` | 25 |
| 3 | `prompt-3-trancar.md` | `JwtAuthFilter`, token obrigatório, 401 em JSON, `GET /auth/eu` | 51 |
| 4 | `prompt-4-roles.md` | regras da matriz, `AdminInicial`, `/usuarios`, troca de role, 403 em JSON, regra do último ADMIN | 121 |
| 5 (solo) | `prompt-5-estoquista.md` (olhinho; o aluno escreve o dele antes) | `ESTOQUISTA` | 143 |

Ajustes feitos nos prompts depois de rodá-los (cada um nasceu de um resultado real):

- Prompt 2: HS256 explícito e segredo em UTF-8 (ver "Validado na referência").
- Prompt 3: passou a citar o `AuthService`. O `/auth/eu` exige mexer nele, e o `AGENTS.md` proíbe
  alterar arquivo não citado; o agente resolveu sozinho, mas ficava em conflito com a regra.
- Prompt 4: ganhou a regra **"o sistema nunca fica sem ADMIN"** (409). Na primeira versão, rebaixar
  a única ADMIN respondia 200 e a aplicação **não subia mais** (o `AdminInicial` tentava recriar a
  Marina e batia no e-mail único). Também passou a citar o `UsuarioRepository` e a dizer "uma linha
  para cada verbo".

O prompt-modelo do `ESTOQUISTA` foi escrito e rodado (`prompt-5-estoquista.md`; ver "Implementação").
Ainda falta rodar os prompts em **outro agente (Codex)**. Lição do Cap 10 mantida: prompt vago dá
resultado genérico.

## BugZilla do capítulo

Cada item com a resposta ou o log **real**, capturado na referência.

1. **Sintaxe de versão antiga** (`WebSecurityConfigurerAdapter`, `antMatchers`): não compila.
   Correção: mandar o agente reler o `AGENTS.md`.
2. **Senha (ou hash) saindo no JSON**: o agente devolveu a entidade `Usuario`.
3. **Role aceita no registro**: qualquer visitante vira `ADMIN`.
4. **Segredo escrito numa classe Java.**
5. **Token sem validade.**
6. **404 virou 401** depois de ligar a segurança: faltou liberar `/error`. Resposta real:
   `{"status":401,"erro":"Não autenticado","mensagem":"Envie um token válido no cabeçalho Authorization"}`
   para um `GET /produtos/999` com token válido.
7. **Regra só no nome**: `SecurityConfig` com `permitAll()` esquecido do prompt 1.
8. **401 e 403 trocados**, ou os dois respondendo 403.
9. **Mensagem de login que entrega o jogo**: "e-mail não cadastrado" × "senha incorreta".
10. **`Bearer` esquecido** no cabeçalho (erro do aluno, não do agente): 401.
11. **Último ADMIN rebaixado**: a API aceita e não sobe mais. Log real:
    `duplicate key value violates unique constraint` seguido de `Application run failed`.
12. **Algoritmo errado**: token sai HS384 porque o agente deixou a biblioteca escolher.

## Experiências visuais

**Máquinas (no navegador, sem servidor):**

| Máquina | O que o aluno faz | Observação |
|---|---|---|
| 🚦 401 ou 403? | classifica cenários em 200 / 401 / 403 | rodadas, como "HTML ou JSX?" do Cap 4 |
| 🔐 Moedor de senhas | digita uma senha e vê o hash mudar a cada vez; confere | decidir na construção: BCrypt real vendorizado ou simulação declarada |
| 🪪 Raio-X do crachá | cola um token (inclusive o da própria API), vê as 3 partes, edita o payload e vê o selo quebrar | HMAC real pela Web Crypto; funciona offline |
| 🗂️ Matriz viva | clica em cargo × requisição e vê a resposta esperada | a mesma matriz vira o termo de aceite |
| 🛂 Catraca | player fluxo a fluxo da viagem da requisição | sem autostart, ritmo lento, botões por fluxo |

**Vídeos (confirmar o estilo).** Assumido o estilo mais recente, o do Cap 13b ("peça por peça"
com a placa da API GestorPRO + vinhetas por conceito). Alternativa: 8-bit com Tico, Beto e Lia.

- Principal: **a API ganha portaria, peça por peça** (recepção, cofre de senhas, máquina de
  crachá, catraca, quadro de regras).
- Vinhetas: autenticação × autorização · a senha que ninguém sabe · o crachá por dentro ·
  401 × 403 · cargos.
- Vozes ElevenLabs: **pedir autorização antes de gerar** (a aprovação de capítulos anteriores
  não vale para este). Ordem de grandeza: a do 13b (cerca de 5 mil caracteres).
- Voz fala por extenso ("jota dábliu tê", "quatro zero um"); legenda usa a grafia de código.

Pendência antiga relacionada: os 7 vídeos 8-bit dos Caps 12 e 13 seguem montados e **sem render**
(faltava disco em 2026-10-10; em 2026-11-12 há cerca de 10 GB livres).

## Apoio, validação e entrega

- **`tooling/cap14/api-referencia/`** (pronta): construída **rodando os prompts**, a partir da base
  nivelada. É a fonte dos trechos do tour e das respostas reais.
- **`tooling/validate-cap14.py --etapa N`** (pronto): sobe o projeto e percorre a matriz inteira
  (incluindo as linhas de regressão). É o mesmo teste que o aluno faz à mão.
- **Página**: `tooling/cap14/pagina-*.html` + `tooling/build-cap14.py`, reaproveitando o realce
  do `build-cap13.py` para o pouco Java exibido.
- **Apoio do aluno**: `apoio/requisicoes.http` com a matriz pronta para rodar; ZIP `api-inicial`
  (base nivelada) e ZIP `api-com-seguranca` (resgate para quem travar).
- **Caderno de Engenharia**: `caderno-config.js` com a matriz como termo de aceite.
- Regras de sempre: ligaduras desligadas, `<`, `>` e `&` escapados em `<pre>`, PT-BR, aviso de
  `->` se alguma lambda aparecer no tour.
- Hub: card do Cap 14 depois do 13c.

## Riscos

- **Cada aluno recebe um código diferente.** Mitigação: nomes fixados no prompt, `AGENTS.md`,
  aceite por comportamento (matriz) e ZIP de resgate.
- **Agente gera sintaxe antiga.** Mitigação: versões no `AGENTS.md`; item 1 da BugZilla.
- **Aluno aceita sem ler.** Mitigação: nenhuma etapa avança sem a prova; o tour obriga a
  localizar as regras no código.
- **Capítulo virar aula de configuração.** Mitigação: nenhuma linha de `SecurityConfig` é
  digitada; o tempo de sala vai para conceito, prompt e prova.
- **Turma em pontos diferentes do CRUD.** Mitigação: todos partem do ZIP `api-inicial` se
  preciso.

## Decisões do professor (aprovadas em 2026-11-12)

1. Vídeos no estilo do 13b ("peça por peça" + vinhetas).
2. Vozes autorizadas, na ordem de 5 mil caracteres. Se o roteiro passar muito disso, perguntar de novo.
3. Cargos: `ADMIN` e `VENDEDOR` no guiado, `ESTOQUISTA` no solo.
4. Registro público que sempre cria `VENDEDOR`, com ADMIN por seed.
5. Dois encontros.

## Base nivelada — 2026-11-12

Com autorização do professor, o Fornecedor de `~/Desktop/api` foi levado ao padrão do Cliente:

- Novos `dto/FornecedorRequestDTO` (`@NotBlank` em nome, CNPJ e categoria, que são
  `nullable = false` na entidade; telefone opcional) e `dto/FornecedorResponseDTO`.
- `FornecedorService`: `new` + `set`, `paraResposta`, `buscarOuFalhar`, `existsById` no excluir.
- `FornecedorController`: fala só DTO, com `@Valid` no POST e no PUT.
- Entidade e Repository intactos (o `ProdutoService` depende deles).

Testado com a API de pé, primeiro com H2 em memória e depois contra o PostgreSQL 17 pelo
`validate-cap14.py` (o mesmo código de Fornecedor está na referência): POST 201, `id` do corpo ignorado, branco → 400 com os três campos,
GET/PUT/DELETE de id inexistente → 404, POST de produto e de cliente seguem funcionando.
Continua em aberto, de propósito: excluir fornecedor com produtos responde 500.

A pasta não é um repositório git. As versões anteriores de `FornecedorController` e
`FornecedorService` são as do Cap 12 (ZIP `api-completa` do Cap 13).


## API de referência — 2026-11-12

Montada **rodando os prompts**, um por vez, cada um num agente limpo (subagente Claude sem acesso a
esta conversa: recebeu só o texto do prompt e o `AGENTS.md`, como o agente de um aluno).

- `tooling/cap14/api-inicial/`: a base nivelada (cópia de `~/Desktop/api`, sem `target` e `.idea`).
- `tooling/cap14/checkpoints/etapa-0` a `etapa-4`: o projeto ao fim de cada passo.
- `tooling/cap14/api-referencia/`: igual à `etapa-4`.
- `tooling/validate-cap14.py --etapa N [--projeto DIR]`: sobe um PostgreSQL 17 descartável no Docker,
  empacota, sobe a API e confere o comportamento esperado ao fim da etapa N. Inclui tokens forjados
  (vencido, outro segredo, `alg: none`, payload trocado para ADMIN com o selo antigo).

**Resultado:** as cinco etapas passaram no validador, a última com **121 de 121** conferências.
Os quatro agentes compilaram e subiram a aplicação de primeira, sem erro de sintaxe antiga.

O que o agente gerou (17 arquivos novos ou alterados sobre a base): `model/Role`, `model/Usuario`,
`repository/UsuarioRepository`, `dto/RegistroRequestDTO`, `dto/UsuarioResponseDTO`,
`dto/LoginRequestDTO`, `dto/LoginResponseDTO`, `dto/RoleRequestDTO`, `service/AuthService`,
`service/UsuarioService`, `controller/AuthController`, `controller/UsuarioController`,
`security/SecurityConfig`, `security/JwtService`, `security/JwtAuthFilter`, `security/AdminInicial`,
mais `pom.xml` e `application.properties`. No `SecurityConfig`, as regras ficaram uma por linha, na
ordem da matriz: dá para ler a config ao lado da tabela, como planejado para o tour.

**Limites desta validação:**

- **Um agente só.** Falta repetir no Codex antes de chamar os prompts de finais.
- O subagente não é idêntico ao Claude Code do aluno (não carrega o `AGENTS.md` sozinho; o prompt
  manda ler).
- A referência foi gerada uma vez por prompt. Agentes variam entre execuções; o validador existe
  para isso.

**Comportamentos que o capítulo precisa explicar (não são defeitos a corrigir):**

- **Crachá antigo continua valendo.** A role vai dentro do token. Depois do `PUT /usuarios/{id}/role`,
  o token antigo mantém o cargo antigo até expirar (2 h) ou até novo login. Vale nos dois sentidos:
  o promovido segue barrado e o rebaixado segue passando. É o limite real do JWT e entra na seção de
  limites, com a experiência no termo de aceite.
- **Dois formatos de erro convivem.** 401 "sem token" e 403 usam o JSON do capítulo
  (`status/erro/mensagem`); 401 de login errado, 404 e 409 usam o JSON padrão do Spring
  (`timestamp/status/error/message/path`), porque vêm de `ResponseStatusException`.
- **Role inválida** (`"CHEFE"`) responde 400 com a mensagem padrão do Jackson, em inglês.
- **Rota fora da matriz** exige token, mas qualquer cargo passa (`anyRequest().authenticated()`).

**Pontas conhecidas, deixadas de fora de propósito:**

- Se o banco não tiver ADMIN mas já tiver alguém com o e-mail da Marina, o `AdminInicial` quebra a
  subida. Orientar: não registrar `marina@gestorpro.com` à mão.
- A checagem de e-mail repetido e a do último ADMIN não têm trava contra requisições simultâneas.
- `GET /auth/eu` com token válido de usuário já apagado responde 404; o mesmo token ainda passa nas
  outras rotas (consequência de não consultar o banco no filtro).
- Segredo com menos de 32 bytes faz o login responder 500 (`WeakKeyException` do jjwt).

**Efeito sobre a base nivelada:** o validador exercita POST, GET, PUT e DELETE de Fornecedor contra o
PostgreSQL, com o mesmo código do `~/Desktop/api`. A ressalva "testado só com H2" deixou de valer.

## Implementação — 2026-11-12

Capítulo em `capitulos/14-spring-security-jwt/` (18 seções, 00 a 17, em dois encontros), card no hub
depois do 13c.

**Fonte e build.** `tooling/cap14/pagina-1-encontro-a.html` + `pagina-2-encontro-b.html` →
`python3 tooling/build-cap14.py` (reaproveita `bloco`/realce do `build-cap13.py` por importação).
Marcadores: `<!--CODE-->`, `<!--PROMPT n-->` (lê `prompts/prompt-n-*.md`), `<!--AGENTS-->`,
`<!--REF caminho|a-b-->` (trecho da referência por faixa de linhas) e `<!--POMSEC-->`. O build gera
`apoio/api-inicio-cap14.zip`, `apoio/api-com-seguranca.zip` e `apoio/AGENTS.md`, e falha se sobrar
`<` ou `>` sem escape dentro de `<pre>`. **Editar sempre a fonte, nunca o `index.html`.**
`cap14.css` = `cap13.css` + componentes novos no fim; `cap14.js` = navegação/quizzes dos Caps 12–13 +
máquinas.

**Máquinas (7 labs + 8 quizzes), todas offline:**

| Lab | Seção | O que faz |
|---|---|---|
| 01 🚦 Passa, 401 ou 403? | 01 | 8 casos, placar de acertos de primeira |
| 02 🔐 Moedor de senhas | 02 | sal + SHA-256 × 1000 (**simplificado e declarado**; a API usa BCrypt, com dois hashes reais na página) |
| 03 🪪 Raio-X do crachá | 03 | decodifica, lê datas, **confere a assinatura HS256 de verdade**, adultera e reassina; aceita o token da API do aluno |
| 04 🛂 A catraca | 04 | 5 viagens passo a passo, sem autoplay |
| 05 🗂️ Matriz viva | 10 | 24 células para prever e revelar |
| 06 📦 Coluna do ESTOQUISTA | 14 | o aluno deriva a coluna do pedido da Marina |
| Termo de aceite | 16 | 21 linhas com marcação salva em `localStorage` (`cap14:aceite`) |

SHA-256 e HMAC estão escritos em JavaScript puro no `cap14.js` (não dependem de `crypto.subtle`, que
exige contexto seguro). Conferidos contra o Python: `sha256("abc")`, entrada de vários blocos e a
assinatura de um token real da API.

**Mudanças em relação ao plano:**

- `apoio/requisicoes.http` não foi feito: a turma usa Insomnia. A matriz vive na página e no validador.
- O termo de aceite ficou na página (seção 16); o caderno é a folha livre de sempre.
- Entrou a seção 13, "O crachá antigo e outros limites", com dois experimentos em sala (promover a Ana;
  validade de um minuto).
- Prompt 5 e etapa 5 do validador existem (143 conferências). `checkpoints/etapa-5` é o projeto com
  `ESTOQUISTA`.

**Achados do desafio do cargo novo (reais, PostgreSQL 17):**

- O Hibernate cria `usuarios_role_check` listando os valores do enum; `ddl-auto=update` não a atualiza.
  Com o banco antigo, o `PUT` da role nova responde **500**. O prompt 5 manda o agente conferir o banco
  antes e **parar**, informando o `ALTER TABLE`; quem roda é o aluno. Testado nos dois caminhos.
- **O corpo desse 500 traz o hash da senha do usuário** (a linha inteira que falhou), por causa do
  `spring.web.error.include-message=always` do Cap 13. Virou o item 5 da BugZilla e um dos "fica de
  fora" do fechamento. Se algum capítulo futuro falar de deploy, essa propriedade precisa sair.

**Conferido no navegador (Chrome do app, desktop e 375 px):** sem erro de console, sem rolagem
horizontal, ligaduras desligadas em `pre`, no token colorido e nos campos; cada máquina exercitada com
acerto, erro e reinício; caderno e hub abrindo.

**Não feito:**

- Rodar os prompts no Codex.
- Nenhum teste com aluno; tempos de sala são estimativa.
- Nada foi commitado.

## Vídeos — 2026-11-12

Estilo do Cap 13b, aprovado pelo professor: cena 3D de brinquedo + legenda palavra por palavra + editor
mostrando o que "o agente escreveu", vozes Tico (Will), Beto (Lax) e Lia (Jenifer). Sem autoplay.

| Vídeo | Onde entra | Duração | Arquivo |
|---|---|---|---|
| 🧩 A API ganha portaria, peça por peça (5 peças) | abre o Encontro B (seção 10) | 2 min 08 s | `video/portaria.mp4` |
| 🎬 Duas perguntas: 401 e 403 (saguão do prédio) | seção 01, antes do LAB 01 | 50 s | `video/vinheta-perguntas.mp4` |
| 🎬 A senha que ninguém sabe (cozinha) | seção 02, antes do LAB 02 | 49 s | `video/vinheta-senha.mp4` |
| 🎬 O crachá por dentro (gráfica) | seção 03, antes do Raio-X | 42 s | `video/vinheta-cracha.mp4` |
| 🎬 Cargos e o crachá antigo (RH) | seção 13, antes do experimento | 47 s | `video/vinheta-cargos.mp4` |

**Engenharia.** `tooling/cap14/video-portaria/` (principal) + `tooling/cap14/vinheta-<nome>/` (cena por
link simbólico). Fonte única `video-portaria/scripts/gerar.py`: `roteiros` → `vozes` → `montar`
(`--ensaio` monta sem vozes, com durações estimadas, para conferir a cena antes de pagar). A cena é
`scripts/cena-cap14.js` colada depois do cabeçalho do motor do 13b (linhas 4–183 do `scene.js` do 13b:
renderer, sala, fábrica de peças); o `assets/scene.js` é gerado, editar a fonte. Eventos em `ORDEM_EV`;
os de `OPCIONAIS` só acontecem no vídeo cuja fala os marca. `python3 tooling/cap14/renderizar-videos.py`
renderiza (HyperFrames 0.8.222), comprime (CRF 26) e grava capa no quadro do título. O build do
capítulo lê os vídeos e as falas (`<!--VIDEO nome-->`) e gera player + transcrição.

**Vozes:** 3.481 caracteres (principal 1.498 + vinhetas 501/510/456/516). Uma fala foi regerada: "Senha
certa? A máquina imprime..." saiu engolida ("Sem a certa", em dois modelos do whisper); virou "Se a
senha confere, a máquina imprime...". A fala do editor nunca tem seta (`->`), para não depender de
ligaduras.

**Conferido:** `hyperframes check` nos cinco; quadros do ensaio revisados no navegador; vídeo renderizado
conferido por folha de quadros; volume médio -21 dB; players carregam, sem autoplay, um pausa o outro.
**Não conferido:** ninguém assistiu com som do começo ao fim.

