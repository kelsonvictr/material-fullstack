Leia o AGENTS.md antes de começar.

Quero rodar esta API dentro de containers Docker, junto com o banco, para depois levar para a nuvem.

Crie na raiz do projeto:
- `Dockerfile` em duas etapas: a primeira compila com o `mvnw` do projeto e Java 21, sem rodar testes; a segunda só executa o `.jar` com a imagem `eclipse-temurin:21-jre-alpine`. A aplicação escuta na porta 8080.
- `.dockerignore` deixando de fora `target`, `.git`, `.idea` e `.env`.
- `compose.yaml` com dois serviços, os dois com `restart: unless-stopped`:
  - `db`: imagem `postgres:17`, banco `gestorpro_deploy`, usuário `gestorpro`, ==senha vinda de `${DB_PASSWORD}`==, dados no volume nomeado `dados-postgres`, com healthcheck. ==Não publique a porta do banco.==
  - `api`: construída pelo Dockerfile, com o nome de imagem `gestorpro-api`, publicando a porta 8080, esperando o `db` ficar saudável. Recebe `DB_URL=jdbc:postgresql://db:5432/gestorpro_deploy`, `DB_USER=gestorpro`, `DB_PASSWORD` e `JWT_SECRET` vindos do `.env`, e `JAVA_TOOL_OPTIONS=-Xmx512m`.
- `.env.example` com `DB_PASSWORD=` e `JWT_SECRET=` vazios e um comentário mandando copiar para `.env`.

Altere:
- `application.properties`: endereço, usuário e senha do banco passam a vir das variáveis `DB_URL`, `DB_USER` e `DB_PASSWORD`, mantendo os valores de hoje como padrão (a API tem que continuar rodando pelo IntelliJ). Desligue o `show-sql`.
- `.gitignore`: acrescente `.env`.

Regras: ==nenhuma senha em arquivo que vai para o Git.== Não altere nenhuma classe Java.

Pronto quando: com um `.env` local criado por você (senha qualquer e `JWT_SECRET` com 40 caracteres ou mais), `docker compose up -d --build` sobe os dois containers e ==`curl -i http://localhost:8080/produtos` responde 401.==
