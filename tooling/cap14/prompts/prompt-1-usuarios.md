Leia o AGENTS.md antes de começar.

A API acabou de receber a dependência spring-boot-starter-security e, por isso, todas as
rotas estão respondendo 401. Nesta etapa quero só o cadastro de usuários, com a senha
protegida. Login e token ficam para a próxima etapa.

Crie:

- model/Role.java: enum com ADMIN e VENDEDOR.
- model/Usuario.java: entidade da tabela "usuarios" com id, nome, email (único), senha e
  role (gravada como texto).
- repository/UsuarioRepository.java, com busca por e-mail.
- dto/RegistroRequestDTO.java: nome, email e senha. Nome obrigatório; e-mail obrigatório
  e válido; senha obrigatória com no mínimo 6 caracteres.
- dto/UsuarioResponseDTO.java: id, nome, email e role.
- service/AuthService.java, com o método registrar.
- controller/AuthController.java, com POST /auth/registrar respondendo 201 com
  UsuarioResponseDTO.
- security/SecurityConfig.java, com:
  - um bean PasswordEncoder usando BCrypt;
  - um SecurityFilterChain que, POR ENQUANTO, libera todas as rotas, desliga o CSRF e
    não cria sessão (STATELESS).

Regras:

- A senha é gravada com passwordEncoder.encode. Nunca em texto puro.
- Todo usuário registrado nasce com role VENDEDOR. O RegistroRequestDTO não tem o campo
  role: se o JSON trouxer "role", ele é ignorado.
- E-mail já cadastrado: 409 com a mensagem "E-mail já cadastrado".
- Não crie login, token nem filtro agora. Não adicione dependências.
- Não mexa em Fornecedor, Produto, Cliente nem no TratadorDeErros.

Pronto quando:

- a aplicação sobe sem erro;
- POST /auth/registrar com {"nome":"Caio","email":"caio@gestorpro.com","senha":"caio123"}
  responde 201 com id, nome, email e role "VENDEDOR", sem a senha;
- repetir o mesmo e-mail responde 409;
- GET /produtos voltou a responder 200.
