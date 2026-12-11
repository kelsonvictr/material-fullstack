Crie a esteira de deploy em `.github/workflows/deploy.yml`.

==A cada push na `main`==, e também por botão manual, ela:
1. Espera, por até 3 minutos, o comando `docker compose version` funcionar no servidor (no primeiro deploy a máquina ainda pode estar instalando o Docker).
2. Constrói a imagem `gestorpro-api` com o Dockerfile.
3. Envia para o servidor, por SSH: a imagem (`docker save` de um lado, `docker load` do outro), o `compose.yaml` e um arquivo `.env` montado com os segredos. Tudo na pasta `gestorpro` do usuário `ec2-user`.
4. No servidor, roda `docker compose up -d --no-build` e apaga as imagens antigas sem nome com `docker image prune -f`. Nunca apague volumes.
5. Por fim, espera a API responder em `http://IP:8080/produtos`. ==Resposta 401 conta como "no ar".== Se não responder em 2 minutos, a esteira falha e mostra o log do container.

Segredos que eu vou cadastrar no GitHub: ==`EC2_HOST`== (o IP), ==`EC2_SSH_KEY`== (a chave privada), ==`DB_PASSWORD`== e ==`JWT_SECRET`==.

Regras: ==nenhum segredo escrito no arquivo.== Na primeira conexão, aceite a identidade do servidor (`StrictHostKeyChecking accept-new`). Ao gravar a chave no runner, remova caracteres `\r` e use permissão 600. Use só `ssh` e `scp` do próprio runner; de actions prontas, apenas a oficial `actions/checkout`.

Depois, gere para mim uma senha de banco e um `JWT_SECRET` aleatórios (40 caracteres ou mais, só letras e números) e monte uma lista: nome do segredo, o que colar nele. Para a chave privada, diga só o caminho do arquivo. Não grave esses valores em nenhum arquivo do projeto.

Pronto quando: o arquivo existe e você me explicou cada passo dele em uma frase.
