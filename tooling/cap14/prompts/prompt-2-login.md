Leia o AGENTS.md antes de começar.

Os usuários já se registram com a senha em hash. Agora quero o login: quem informa e-mail
e senha corretos recebe um token JWT.

Faça:

- pom.xml: adicione jjwt-api, jjwt-impl e jjwt-jackson, versão 0.12.6 (os dois últimos
  com escopo runtime).
- application.properties: acrescente
    app.jwt.secret=${JWT_SECRET:gestorpro-segredo-de-desenvolvimento-troque-em-producao}
    app.jwt.expiration-ms=7200000
- security/JwtService.java, com o método gerarToken(Usuario): token assinado com HS256
  usando o segredo, com subject = e-mail do usuário, claim "role" = nome da role, data de
  emissão e data de expiração. A chave é o próprio texto do segredo em bytes UTF-8 (o
  segredo NÃO está em Base64) e o algoritmo é sempre HS256, qualquer que seja o tamanho
  do segredo.
- dto/LoginRequestDTO.java (email e senha, obrigatórios) e dto/LoginResponseDTO.java
  (token).
- AuthService.login e, no AuthController, POST /auth/login respondendo 200 com
  LoginResponseDTO.

Regras:

- A senha é conferida com passwordEncoder.matches.
- E-mail inexistente e senha errada dão a MESMA resposta: 401 com a mensagem
  "E-mail ou senha inválidos".
- O token não carrega senha nem hash.
- O segredo é lido só do application.properties.
- Não crie filtro e não mude as regras de acesso: tudo continua liberado nesta etapa.

Pronto quando:

- POST /auth/login com {"email":"caio@gestorpro.com","senha":"caio123"} responde 200 com
  um token de três partes separadas por ponto;
- o payload do token mostra sub, role "VENDEDOR", iat e exp;
- senha errada responde 401;
- e-mail que não existe responde 401 com a mesma mensagem.
