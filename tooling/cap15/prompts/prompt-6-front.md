Crie um front pequeno para a API do GestorPRO numa pasta nova chamada `gestorpro-web`, ao lado da pasta da API (não dentro dela). Use Vite + React com JavaScript (sem TypeScript), React Router e axios.

==Antes de escrever, leia os controllers e os DTOs da API para saber as rotas e os campos.== Não invente campo.

Telas:
- **Entrar** e **Criar conta**: tela dividida em duas. De um lado, um painel escuro com a marca GestorPRO, uma frase de impacto e três benefícios. Do outro, o formulário. Entrar guarda o token no `localStorage` e vai para Produtos; Criar conta volta para Entrar.
- **Produtos**: no topo, três indicadores (produtos cadastrados, valor total em estoque e quantos estão sem estoque). Abaixo, um campo de busca e a lista: nome, fornecedor, categoria em etiqueta, preço em reais e um selo de estoque (verde, âmbar abaixo de 10, vermelho em zero). Botão **Novo produto** abre um painel lateral com o formulário (o fornecedor é escolhido numa lista). Excluir pede confirmação.
- **Fornecedores**: cartões com as iniciais, nome, CNPJ, categoria e telefone. Botão **Novo fornecedor** abre o mesmo tipo de painel. A API não valida fornecedor: marque nome, CNPJ e categoria como obrigatórios no formulário.
- Menu com o nome e o e-mail de quem entrou (rota `/auth/eu`) e botão **Sair**. Redirecione para Entrar quando a API responder 401 (menos na própria tela Entrar, que mostra o erro).

Como o front fala com a API:
- ==Todas as chamadas vão para um caminho que começa com `/api`== (exemplo: `/api/produtos`), com o token no cabeçalho `Authorization: Bearer`.
- No desenvolvimento, o `vite.config.js` repassa `/api` para `http://localhost:8080`, tirando o `/api` do caminho.
- Na Vercel, um `vercel.json` repassa `/api/(.*)` para `http://IP_DO_SERVIDOR:8080/$1` e manda qualquer outra rota para o `index.html`. Deixe o texto `IP_DO_SERVIDOR` no arquivo, que eu troco.
- ==Não mexa na API e não configure CORS.==

Aparência: ==tem que parecer um produto de verdade, bonito e moderno, e funcionar bem no celular.==
- Menu lateral escuro `#0b1220`, fundo `#f3f5fa`, cartões brancos com borda fina, sombra suave e cantos de 14 px. Um único azul `#2563eb` para botões e destaques. Fonte Inter (Google Fonts), títulos em peso 700.
- Ícones em SVG de traço fino, desenhados no próprio código (sem biblioteca de ícones e sem emoji).
- Detalhes que dão acabamento: estado de carregando com blocos cinza piscando, tela vazia com ícone e botão de ação, aviso verde que some sozinho depois de cadastrar, foco visível nos campos, transições curtas.
- ==No celular (até 820 px)==: o menu vira uma barra fixa embaixo, a lista vira cartões empilhados e o painel de cadastro sobe de baixo. Nada pode estourar a largura da tela.
- Erros aparecem em vermelho: a mensagem que a API devolver ou, quando ela não mandar texto, uma frase sua conforme o status (401, 404, 409).
- Proibido: roxo, gradiente colorido, sombra pesada e tabela crua sem estilo.

Pronto quando: `npm run build` termina sem erro e, com a API local no ar, eu consigo criar conta, entrar, cadastrar um fornecedor e um produto. Antes de terminar, confira você mesmo a tela em 375 px de largura.
