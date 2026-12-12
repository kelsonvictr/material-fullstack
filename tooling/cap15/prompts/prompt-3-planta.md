Escreva a planta do servidor na AWS num arquivo `infra.yaml` (CloudFormation), na raiz do projeto.

A planta cria:
- Um security group que libera entrada ==só nas portas 22 (SSH) e 8080 (API)==, de qualquer origem.
- Uma instância EC2 `t3.small` com Amazon Linux 2023 (pegue a imagem pelo parâmetro público do SSM, sem ID fixo), disco de 20 GB gp3, na rede padrão da conta, com o nome `gestorpro-servidor`. Sem par de chaves: a esteira vai entrar com chave temporária.
- No primeiro boot (user data): instalar o Docker com `dnf`, ligar o Docker junto com a máquina, colocar o usuário `ec2-user` no grupo `docker`, instalar o plugin Docker Compose baixando o binário oficial do GitHub (`docker/compose`, versão mais recente) em `/usr/local/lib/docker/cli-plugins/docker-compose` (ele não existe como pacote no Amazon Linux 2023) e criar 2 GB de swap com `dd`.
- Duas saídas: `IpPublico`, com o IP da instância, e `IdDaInstancia`, com o ID dela.

Regras: nada de IAM, Elastic IP, banco RDS ou load balancer. Comente cada bloco do YAML com uma linha em português. ==Não rode nenhum comando da AWS: quem monta a sala é a esteira, no próximo passo.==

Pronto quando: o arquivo existe e cada recurso tem um comentário.
