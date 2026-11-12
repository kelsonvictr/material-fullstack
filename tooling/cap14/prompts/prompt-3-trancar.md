Leia o AGENTS.md antes de começar.

O login já devolve o token. Agora a API passa a exigir o token em todas as rotas, menos
no registro e no login.

Faça:

- JwtService: métodos para validar um token e ler dele o e-mail (subject) e a role.
  Token adulterado, malformado ou expirado é inválido.
- security/JwtAuthFilter.java (OncePerRequestFilter): lê o cabeçalho Authorization. Se
  vier "Bearer <token>" e o token for válido, registra o usuário como autenticado no
  SecurityContextHolder, com o e-mail como principal e a autoridade "ROLE_" + role.
  E-mail e role são lidos DO TOKEN, sem consultar o banco. Token ausente ou inválido:
  o filtro não autentica e deixa a requisição seguir.
- SecurityConfig:
  - POST /auth/registrar e POST /auth/login continuam liberados;
  - o despacho de erro (/error) fica liberado, para que 400, 404 e 409 continuem
    respondendo com a mensagem de antes;
  - qualquer outra rota exige autenticação;
  - o JwtAuthFilter entra antes do UsernamePasswordAuthenticationFilter;
  - requisição sem autenticação responde 401 com este JSON:
    {"status":401,"erro":"Não autenticado","mensagem":"Envie um token válido no cabeçalho Authorization"}
- AuthService e AuthController: GET /auth/eu devolve o UsuarioResponseDTO do dono do
  token (a busca e a conversão ficam no AuthService).

Regras:

- Não crie regras por role agora: nesta etapa, qualquer usuário autenticado pode tudo.
- Não mexa em Fornecedor, Produto, Cliente nem no TratadorDeErros.

Pronto quando:

- GET /produtos sem token responde 401 com o JSON acima;
- GET /produtos com o token do Caio responde 200;
- o mesmo token com um caractere trocado responde 401;
- GET /auth/eu com o token do Caio devolve os dados do Caio, sem a senha;
- GET /produtos/999 com token continua respondendo 404 com a mensagem;
- POST /produtos com dados inválidos e com token continua respondendo 400 com os campos;
- POST /auth/registrar e POST /auth/login continuam funcionando sem token.
