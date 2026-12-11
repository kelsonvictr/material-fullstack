Crie um front pequeno para a API do GestorPRO numa pasta nova chamada `gestorpro-web`, ao lado da pasta da API (não dentro dela). Use Vite + React com JavaScript (sem TypeScript), React Router e axios.

==Antes de escrever, leia os controllers e os DTOs da API para saber as rotas e os campos.== Não invente campo.

Telas:
- **Entrar**: e-mail e senha. Guarda o token no `localStorage` e vai para Produtos. Tem um link para **Criar conta**, que depois de criar volta para Entrar.
- **Produtos**: lista em tabela, formulário de novo produto (o fornecedor é escolhido numa lista) e botão de excluir.
- **Fornecedores**: lista e formulário de novo fornecedor. A API não valida fornecedor: marque nome, CNPJ e categoria como obrigatórios no formulário.
- Botão **Sair** e redirecionamento para Entrar quando a API responder 401 (menos na própria tela Entrar, que mostra o erro).

Como o front fala com a API:
- ==Todas as chamadas vão para um caminho que começa com `/api`== (exemplo: `/api/produtos`), com o token no cabeçalho `Authorization: Bearer`.
- No desenvolvimento, o `vite.config.js` repassa `/api` para `http://localhost:8080`, tirando o `/api` do caminho.
- Na Vercel, um `vercel.json` repassa `/api/(.*)` para `http://IP_DO_SERVIDOR:8080/$1` e manda qualquer outra rota para o `index.html`. Deixe o texto `IP_DO_SERVIDOR` no arquivo, que eu troco.
- ==Não mexa na API e não configure CORS.==

Aparência: menu lateral escuro `#0f172a`, fundo `#f8fafc`, um único azul `#2563eb` para botões e links, fonte Inter (Google Fonts), cantos de 8 px. Erros aparecem em vermelho: a mensagem que a API devolver ou, quando ela não mandar texto, uma frase sua conforme o status (401, 404, 409). Proibido: gradiente, roxo, sombra pesada e emoji como ícone.

Pronto quando: `npm run build` termina sem erro e, com a API local no ar, eu consigo criar conta, entrar, cadastrar um fornecedor e um produto.
