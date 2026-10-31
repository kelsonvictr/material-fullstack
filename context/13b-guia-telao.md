# 13b — Guia de telão: do Fornecedor ao Produto, peça por peça

> Criado em 2026-10-31 a pedido do professor: "um guia rápido e muito ilustrativo para eu abrir na
> aula antes e durante a explicação do código", com vídeos no mesmo estilo do "SOLID peça por peça"
> (java-avancado, Cap 04) e fluxos animados de **tudo o que é novo em relação ao Fornecedor**.

## O que é
`capitulos/13b-mapa-das-novidades/` não substitui o Cap 13: é o material de projeção. Cada peça tem
vinheta, regra em uma frase, "antes × agora" (Fornecedor · Cap 12 × Produto · Cap 13), fluxo animado
com abas por mundo, o código lado a lado e um quiz.

As 7 peças: 📝 DTO · 💰 BigDecimal (+ régua de `numeric(10,2)`) · 🏭 esteira (stream/lambda) ·
🎁 404 (`orElseThrow(() -> …)`, PUT e DELETE) · 🚪 @Valid (inclui `@Email` do Cliente) · 🛎️ Tratador
(inclui `include-message`) · 🔗 @ManyToOne. Fechamento: Cliente (a mesma receita) e cola de bolso.

## Decisões
- **`() ->` em destaque** (pedido do prof: "pode confundir os alunos"): anatomia própria, tabela
  `x -> …` × `() -> …`, caixa de teclas, aba "id que existe" mostrando que a receita não roda, e no
  vídeo o editor destaca `() ->` e segura a linha 6 s.
- **Comparações usam o Fornecedor real da turma 06** (`~/Documents/workspace/curso-fullstack/turma06/api`).
  Diferença do roteiro do Cap 12: a turma **não tem DELETE** no Fornecedor; o fluxo e o código dizem isso.
  Os trechos de Produto seguem o que a turma digitou: `fornecedorId` no DTO desde o início e
  `@Column(name = "criado_em")` / `@JoinColumn(name = "fornecedor_id")` sem `nullable = false`.
- Fluxos sem autoplay, passo a passo (← → do teclado), estado remontado a cada passo, botão ⛶ Telão
  (tela cheia) e pacotes que viajam ~1,7 s ([[feedback-animacao-controlada]]). Motion via CDN quando
  disponível; sem ela, Web Animations API. Ligaduras desligadas com `!important` no fim do CSS, porque
  o atalho `font:` reseta `font-variant-ligatures`.

## Engenharia
- Página: `tooling/cap13b/pagina.html` → `python3 tooling/build-cap13b.py` (reusa o realce do
  `build-cap13.py`). Marcadores: `<!--CODE-->`, `<!--CMP Cap12|Cap13--> … <!--VS--> … <!--/CMP-->`
  (`! ` = linha velha, `+ ` = linha nova) e `<!--VIDEO nome-->` (player + transcrição das falas).
  Fluxos, anatomias e menu: `capitulos/13b-mapa-das-novidades/cap13b.js` (dados em `FLUXOS`/`ANATOMIAS`).
- Vídeos: `tooling/cap13b/video-api-pecas/` (motor 3D do SOLID adaptado: placa da API GestorPRO, sala da
  Programa AI) e `vinheta-<peça>/` por link simbólico. Fonte única `scripts/gerar.py`:
  `roteiros` → `vozes` (ElevenLabs Will/Lax/Jenifer + whisper) → `montar`. Cenários das vinhetas:
  clínica (DTO), cantina (BigDecimal), fábrica (esteira), achados e perdidos (404), portaria (@Valid),
  hotel (Tratador), arquivo de fichas (@ManyToOne). A voz fala por extenso ("arroba Valid",
  "quatro zero quatro"); a legenda troca pela grafia de código (`LEGENDA`).
- Vozes: 5.354 caracteres (principal 1.797 + 7 vinhetas). Principal 2 min 33 s; vinhetas 41–51 s.
- `sh tooling/cap13b/renderizar-videos.sh` renderiza e publica em `capitulos/13b-…/video/` (CRF 26 + capa).
  Só 16:9 (o SOLID também tinha 9:16; aqui não foi pedido).
