Leia o AGENTS.md antes de começar.

O GestorPRO ganhou um cargo novo: ESTOQUISTA. Ele cuida dos produtos e não mexe em
clientes nem em fornecedores. A matriz de permissões passa a ser esta:

| Requisição                                              | VENDEDOR | ESTOQUISTA | ADMIN |
|---------------------------------------------------------|----------|------------|-------|
| GET em /fornecedores/**, /produtos/** e /clientes/**    | pode     | pode       | pode  |
| POST e PUT em /clientes/**                              | pode     | 403        | pode  |
| POST e PUT em /produtos/**                              | 403      | pode       | pode  |
| POST e PUT em /fornecedores/**                          | 403      | 403        | pode  |
| DELETE em /fornecedores/**, /produtos/** e /clientes/** | 403      | 403        | pode  |
| Qualquer requisição em /usuarios/**                     | 403      | 403        | pode  |
| GET /auth/eu                                            | pode     | pode       | pode  |

Faça:

- model/Role.java: acrescente ESTOQUISTA.
- SecurityConfig: reescreva as regras do authorizeHttpRequests para espelhar a matriz
  acima, na mesma ordem, uma linha para cada verbo HTTP.

Regras:

- O registro continua criando só VENDEDOR. Quem transforma alguém em ESTOQUISTA é um
  ADMIN, pelo PUT /usuarios/{id}/role, que já existe.
- O banco já tem a tabela usuarios criada e com dados. Antes de mudar o código, confira
  se ela aceita gravar a role nova. Se não aceitar, PARE: me diga o motivo e o comando
  SQL para corrigir, sem executá-lo. Eu rodo o comando e peço para você continuar.
- Não mexa em mais nenhum arquivo.

Pronto quando:

- PUT /usuarios/{id}/role com {"role":"ESTOQUISTA"} e o token de um ADMIN responde 200;
- depois de um novo login, esse usuário consegue POST /produtos (201) e GET /clientes
  (200), e recebe 403 em POST /clientes, POST /fornecedores e DELETE /produtos/{id};
- o VENDEDOR e o ADMIN continuam com as mesmas permissões de antes.
