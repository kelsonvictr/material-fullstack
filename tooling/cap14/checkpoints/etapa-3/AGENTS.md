# GestorPRO API · regras da casa

API REST do GestorPRO, um sistema de gestão com fornecedores, produtos e clientes.
Projeto de curso: o código precisa ser simples de ler por quem está aprendendo.

## Stack (versões exatas, não troque)

- Java 21
- Spring Boot 4.1.1 (webmvc, data-jpa, validation)
- Spring Security 7.1 (a versão que o Spring Boot 4.1.1 traz)
- PostgreSQL
- Lombok
- JWT com jjwt 0.12.6 (`jjwt-api`, `jjwt-impl`, `jjwt-jackson`)

Antes de escrever qualquer código de segurança, lembre que esta é a versão 7 do Spring Security.
Exemplos antigos da internet não compilam aqui.

## Pacotes (`com.gestorpro.api`)

`controller` · `dto` · `exception` · `model` · `repository` · `service` · `security`

## Como o código é escrito aqui

- Use `ClienteController`, `ClienteService`, `Cliente` e os DTOs de Cliente como modelo de estilo.
- Controller recebe e devolve **DTO**, nunca a entidade. Não tem regra de negócio.
- DTO é `record`, com sufixo `RequestDTO` ou `ResponseDTO`. Validação com Bean Validation e
  mensagens em português. O Controller usa `@RequestBody @Valid`.
- A conversão entre DTO e entidade fica **no Service**: `new` + `set` na entrada e um método
  `private ... paraResposta(...)` na saída.
- Erros de negócio: `throw new ResponseStatusException(HttpStatus.XXX, "mensagem em português")`.
- Injeção por construtor com `@RequiredArgsConstructor` e campos `private final` com o nome do tipo
  (`usuarioRepository`, `authService`).
- Entidade: `@Setter @Getter @NoArgsConstructor @AllArgsConstructor @Table(name = "...") @Entity`,
  nessa ordem, e `@Column(name = "...")` em todo campo que não é o id.
- Nomes de métodos, variáveis e mensagens em português.
- Status no Controller com `@ResponseStatus`.

## Proibido

- `WebSecurityConfigurerAdapter`, `antMatchers`, `mvcMatchers`, `authorizeRequests` e encadeamento
  com `.and()`. Use `SecurityFilterChain` como `@Bean`, `authorizeHttpRequests` e `requestMatchers`,
  sempre com lambdas.
- `AuthenticationManager`, `UserDetailsService` e `DaoAuthenticationProvider`. Aqui o login é
  conferido no `AuthService`, com `passwordEncoder.matches`.
- Adicionar dependência que o pedido não citou.
- Devolver senha ou hash de senha em qualquer resposta.
- Escrever segredo ou senha dentro de classe Java.
- Criar classe Mapper, interface de serviço com `Impl`, testes automatizados, Swagger, CORS ou
  refresh token.
- Alterar arquivos que o pedido não citou.

## Ao terminar cada pedido

Compile, suba a aplicação e confira os itens de "Pronto quando". Depois liste os arquivos criados
e alterados, com uma frase sobre o papel de cada um.
