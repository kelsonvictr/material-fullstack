Crie a esteira de deploy em `.github/workflows/deploy.yml`. As chaves da AWS não ficam na minha máquina: estão só nos Secrets do repositório.

==A cada push na `main`==, e também por botão manual, um deploy por vez, ela:
1. Entra na AWS com os Secrets ==`AWS_ACCESS_KEY_ID`== e ==`AWS_SECRET_ACCESS_KEY`==, região `us-east-1`.
2. ==Monta a sala com a planta==: `aws cloudformation deploy` com o `infra.yaml`, stack `gestorpro`, sem falhar quando não houver mudança.
3. Lê da stack as saídas `IpPublico` e `IdDaInstancia` e escreve o IP no resumo da execução (`GITHUB_STEP_SUMMARY`), para eu copiar.
4. Constrói a imagem `gestorpro-api` com o Dockerfile.
5. Entra no servidor por SSH sem chave guardada: gera uma chave descartável na hora e, antes de cada conexão, libera essa chave com `aws ec2-instance-connect send-ssh-public-key` (usuário `ec2-user`; a liberação vale 60 segundos).
6. Espera, por até 5 minutos, `docker compose version` e `docker info` funcionarem no servidor (no primeiro deploy a máquina ainda está instalando o Docker).
7. Envia para a pasta `gestorpro` do servidor: a imagem (`docker save` de um lado, `docker load` do outro), o `compose.yaml` e um `.env` montado com os Secrets ==`DB_PASSWORD`== e ==`JWT_SECRET`==.
8. No servidor, roda `docker compose up -d --no-build` e apaga as imagens antigas sem nome com `docker image prune -f`. Nunca apague volumes.
9. Por fim, espera a API responder em `http://IP:8080/produtos`. ==Resposta 401 conta como "no ar".== Se não responder em 2 minutos, a esteira falha e mostra o log do container.

Regras: ==nenhum segredo escrito no arquivo==, só `${{ secrets.NOME }}`. Na primeira conexão, aceite a identidade do servidor (`StrictHostKeyChecking accept-new`). De actions prontas, só `actions/checkout` e `aws-actions/configure-aws-credentials`. Um comentário curto em cada passo. Não rode `git push` nem comando da AWS.

Depois, gere para mim uma senha de banco e um `JWT_SECRET` aleatórios (40 caracteres ou mais, só letras e números) e me mostre os dois, para eu guardar nos Secrets. Não grave esses valores em nenhum arquivo do projeto.

Pronto quando: o arquivo existe e você me explicou cada passo dele em uma frase.
