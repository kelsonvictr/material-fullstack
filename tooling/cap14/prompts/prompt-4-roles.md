Leia o AGENTS.md antes de começar.

A API já exige token. Agora cada cargo (role) passa a ter permissões diferentes, conforme
esta matriz:

| Requisição                                              | VENDEDOR | ADMIN |
|---------------------------------------------------------|----------|-------|
| GET em /fornecedores/**, /produtos/** e /clientes/**    | pode     | pode  |
| POST e PUT em /clientes/**                              | pode     | pode  |
| POST e PUT em /produtos/** e /fornecedores/**           | 403      | pode  |
| DELETE em /fornecedores/**, /produtos/** e /clientes/** | 403      | pode  |
| Qualquer requisição em /usuarios/**                     | 403      | pode  |
| GET /auth/eu                                            | pode     | pode  |

Sem token, tudo isso continua respondendo 401. Registro e login continuam liberados.

Faça:

- SecurityConfig: escreva as regras da matriz dentro do authorizeHttpRequests, na mesma
  ordem da matriz, uma linha para cada verbo HTTP, com o verbo e o caminho. Rota que não
  está na matriz continua exigindo token. Requisição autenticada sem permissão responde
  403 com este JSON:
    {"status":403,"erro":"Acesso negado","mensagem":"Seu cargo não permite esta ação"}
- application.properties: acrescente
    app.admin.nome=Marina
    app.admin.email=marina@gestorpro.com
    app.admin.senha=${ADMIN_SENHA:marina123}
- security/AdminInicial.java (CommandLineRunner): quando a aplicação sobe, se não existir
  nenhum usuário com role ADMIN, cria um com os dados acima, com a senha em hash.
- repository/UsuarioRepository.java: acrescente a consulta por role que for necessária.
- dto/RoleRequestDTO.java: role, obrigatória.
- service/UsuarioService.java e controller/UsuarioController.java:
  - GET /usuarios: lista de UsuarioResponseDTO;
  - PUT /usuarios/{id}/role: troca a role do usuário e devolve UsuarioResponseDTO.
    Usuário inexistente: 404 com "Usuário não encontrado".
    O sistema nunca fica sem ADMIN: se o usuário for o único ADMIN, tirar a role ADMIN
    dele responde 409 com "O sistema precisa de pelo menos um ADMIN".

Regras:

- O registro continua criando só VENDEDOR. Quem dá outro cargo é um ADMIN, pelo
  PUT /usuarios/{id}/role.
- As regras de acesso ficam todas no SecurityConfig. Não use @PreAuthorize.
- Não mexa em Fornecedor, Produto, Cliente nem no TratadorDeErros.

Pronto quando:

- login com marina@gestorpro.com / marina123 funciona e o token traz role "ADMIN";
- DELETE /produtos/1 sem token responde 401; com o token do Caio responde 403 com o JSON
  acima; com o token da Marina responde 204 (ou 404, se o produto não existir);
- POST /clientes com o token do Caio responde 201;
- POST /produtos com o token do Caio responde 403;
- GET /usuarios com o token do Caio responde 403; com o da Marina responde 200, sem
  senha em nenhum item;
- PUT /usuarios/{id}/role com {"role":"ADMIN"} e o token da Marina responde 200;
- tentar trocar a role da própria Marina para VENDEDOR, enquanto ela é a única ADMIN,
  responde 409.
