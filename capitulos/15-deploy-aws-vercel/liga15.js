/* 🔗 Liga Pontos · Cap 15: as peças do deploy e como elas se ligam.
   Dois tabuleiros, para nenhum ficar apertado: a mudança da API (1) e a esteira com a vitrine (2). */
window.LIGA_CAP15_MUDANCA = {
  widget: 'liga-mudanca',
  pontos: [
    { id: 'voce', emoji: '🧑‍💻', nome: 'Você', x: 7, y: 28, desc: 'quem entende as peças, pede ao agente e confere o resultado.' },
    { id: 'agente', emoji: '🤖', nome: 'Agente de IA', x: 20, y: 82, desc: 'quem escreve os arquivos e roda os comandos que você pediu.' },
    { id: 'note', emoji: '💻', nome: 'Seu notebook', x: 34, y: 18, desc: 'a casa onde a API nasceu. Fechou a tampa, ela sai do ar.' },
    { id: 'caixa', emoji: '📦', nome: 'Imagem Docker', x: 48, y: 80, desc: 'a caixa de mudança lacrada: a API e o Java que ela precisa, juntos.' },
    { id: 'banco', emoji: '🐘', nome: 'Postgres', x: 63, y: 22, desc: 'o banco. Mora na mesma sala da API e guarda os dados no armário (volume).' },
    { id: 'sala', emoji: '🏢', nome: 'Servidor EC2', x: 76, y: 70, desc: 'a sala alugada na AWS, ligada 24 horas, cobrada por hora.' },
    { id: 'porteiro', emoji: '🚪', nome: 'Security group', x: 93, y: 28, desc: 'o porteiro do prédio: só deixa entrar pelas portas da lista.' },
    { id: 'planta', emoji: '📐', nome: 'infra.yaml', x: 93, y: 92, desc: 'a planta da sala. A esteira entrega, e a AWS monta tudo o que está escrito nela.' }
  ],
  ligacoes: [
    { id: 'planta-sala', de: 'planta', para: 'sala', rotulo: 'CloudFormation',
      missao: 'Você não clicou em "criar máquina" nenhuma vez, e mesmo assim o servidor apareceu pronto. O que fez a AWS montar tudo?',
      com: { certa: 'A planta: a AWS leu o infra.yaml e criou cada item escrito nele', erradas: ['O Docker criou a máquina sozinho', 'A Vercel alugou o servidor para você'] },
      porque: 'Infraestrutura escrita em arquivo dá para ler, guardar no Git e desfazer inteira: apagou a stack, a AWS desmonta tudo.' },
    { id: 'porteiro-sala', de: 'porteiro', para: 'sala', rotulo: 'portas 22 e 8080',
      missao: 'Um curioso tenta entrar direto no banco de dados do seu servidor, pela porta 5432. Quem barra?',
      com: { certa: 'O security group: só as portas 22 e 8080 estão na lista', erradas: ['O JWT da API', 'O Dockerfile'] },
      porque: 'O porteiro vem antes de tudo. Porta fora da lista nem chega à sala. O JWT só confere quem já passou pela 8080.' },
    { id: 'note-caixa', de: 'note', para: 'caixa', rotulo: 'Dockerfile',
      missao: 'No seu notebook a API roda. No servidor não existe Java instalado. Como ela vai rodar lá sem você instalar nada?',
      com: { certa: 'O Dockerfile monta uma imagem com a API e o Java dentro', erradas: ['Copiando a pasta do IntelliJ para o servidor', 'O servidor baixa o Java sozinho quando precisa'] },
      porque: 'A caixa leva tudo de que a API precisa. Onde houver Docker, ela abre igual.' },
    { id: 'caixa-banco', de: 'caixa', para: 'banco', rotulo: 'compose.yaml',
      missao: 'Dentro do servidor, a API precisa achar o banco. Ninguém escreveu IP nenhum. O que apresenta um ao outro?',
      com: { certa: 'O compose.yaml: os dois moram juntos e a API chama o banco pelo nome db', erradas: ['O security group abre a porta 5432', 'O GitHub Actions avisa o endereço a cada pedido'] },
      porque: 'O compose cria uma rede só dos dois. Por isso a porta do banco nunca precisou abrir para a internet.' },
    { id: 'voce-agente', de: 'voce', para: 'agente', rotulo: 'prompt + "Pronto quando"',
      missao: 'Hoje você não digitou nenhum arquivo. O que garantiu que o agente entregou o que precisava, e não algo parecido?',
      com: { certa: 'O pedido com regras e um "Pronto quando" que dá para conferir', erradas: ['A sorte: desta vez ele acertou', 'O agente sempre sabe o que você quer'] },
      porque: 'Quem pede define o que é estar pronto. O 401 no navegador foi a prova, não a palavra do agente.' },
    { id: 'agente-note', de: 'agente', para: 'note', rotulo: 'arquivos no projeto',
      missao: 'Dockerfile, compose.yaml, infra.yaml, deploy.yml. Onde o agente deixou tudo isso?',
      com: { certa: 'Na pasta do projeto, no seu notebook, onde você pode abrir e ler', erradas: ['Direto no servidor da AWS', 'Na memória dele, até a próxima conversa'] },
      porque: 'O agente trabalha na sua máquina. O que ele escreveu é seu: dá para ler, corrigir e guardar no Git.' },
    { id: 'voce-sala', de: 'voce', para: 'sala', rotulo: 'apagar a stack',
      missao: 'A aula acabou. O que faz a AWS parar de cobrar pelo servidor?',
      com: { certa: 'Apagar a stack no console: a AWS desmonta tudo o que a planta criou', erradas: ['Fechar o notebook', 'Apagar o repositório no GitHub'] },
      porque: 'Enquanto a sala existir, o relógio corre. Entregar a sala é parte do trabalho, não um detalhe.' }
  ]
};

window.LIGA_CAP15_ESTEIRA = {
  widget: 'liga-esteira',
  pontos: [
    { id: 'voce', emoji: '🧑‍💻', nome: 'Você', x: 7, y: 26, desc: 'quem entende as peças, pede ao agente e confere o resultado.' },
    { id: 'note', emoji: '💻', nome: 'Seu notebook', x: 18, y: 84, desc: 'a casa onde a API nasceu. Fechou a tampa, ela sai do ar.' },
    { id: 'github', emoji: '🐙', nome: 'GitHub', x: 34, y: 40, desc: 'onde o código fica guardado e de onde tudo parte.' },
    { id: 'esteira', emoji: '🏭', nome: 'GitHub Actions', x: 54, y: 14, desc: 'a esteira: empacota a caixa nova e entrega na sala.' },
    { id: 'sala', emoji: '🏢', nome: 'Servidor EC2', x: 78, y: 40, desc: 'a sala alugada na AWS, ligada 24 horas, cobrada por hora.' },
    { id: 'vitrine', emoji: '🛍️', nome: 'Vercel', x: 56, y: 78, desc: 'a vitrine na rua: onde o front mora, com cadeado HTTPS.' },
    { id: 'cel', emoji: '📱', nome: 'Celular do cliente', x: 90, y: 88, desc: 'qualquer pessoa, em qualquer lugar, abrindo o seu sistema.' }
  ],
  ligacoes: [
    { id: 'note-github', de: 'note', para: 'github', rotulo: 'git push',
      missao: 'Você mudou o código no notebook. O que faz essa mudança sair da sua máquina?',
      com: { certa: 'git push: o commit vai para o repositório', erradas: ['Salvar o arquivo com Ctrl+S', 'docker compose up'] },
      porque: 'Tudo começa no push. Sem ele, o resto da esteira nem fica sabendo que algo mudou.' },
    { id: 'github-esteira', de: 'github', para: 'esteira', rotulo: 'push na main',
      missao: 'Ninguém apertou botão de deploy. Mesmo assim, segundos depois do push, a esteira começou a rodar. Por quê?',
      com: { certa: 'O deploy.yml manda rodar a cada push na main', erradas: ['A AWS fica vigiando o seu GitHub', 'O agente ficou acordado esperando'] },
      porque: 'O arquivo da esteira mora no próprio repositório. O GitHub lê e executa em uma máquina dele.' },
    { id: 'esteira-sala', de: 'esteira', para: 'sala', rotulo: 'chave no cofre',
      missao: 'A esteira roda em uma máquina do GitHub. Como ela consegue montar a sala e entregar a caixa na SUA conta da AWS?',
      com: { certa: 'Com a chave da AWS guardada nos Secrets do GitHub', erradas: ['Com o e-mail e a senha que você usa para entrar na AWS', 'Pela porta 8080, como qualquer visitante'] },
      porque: 'No cofre, a esteira usa a chave sem ninguém conseguir ler de volta. E no fim da aula a chave é apagada.' },
    { id: 'github-vitrine', de: 'github', para: 'vitrine', rotulo: 'importar repositório',
      missao: 'O front foi para o GitHub e, um minuto depois, tinha endereço na internet. Quem publicou?',
      com: { certa: 'A Vercel: ela acompanha o repositório e publica a cada push', erradas: ['O GitHub Actions, com o mesmo deploy.yml da API', 'O servidor EC2'] },
      porque: 'São duas esteiras diferentes. A do front é da própria Vercel e não precisou de arquivo nenhum.' },
    { id: 'vitrine-sala', de: 'vitrine', para: 'sala', rotulo: 'rewrite /api',
      missao: 'O site tem cadeado (HTTPS) e a API não tem. O navegador proíbe essa mistura. Como o login funciona mesmo assim?',
      com: { certa: 'O navegador só fala com a Vercel, e ela repassa o que começa com /api para o servidor', erradas: ['O navegador abre uma exceção para o seu site', 'O token JWT coloca o cadeado na API'] },
      porque: 'Para o navegador existe um endereço só, com cadeado. Quem conversa com a sala é a vitrine, nos bastidores.' },
    { id: 'cel-vitrine', de: 'cel', para: 'vitrine', rotulo: 'HTTPS',
      missao: 'Sua tia, em outra cidade, abre o link no celular. Com quem o celular dela conversa primeiro?',
      com: { certa: 'Com a Vercel, pelo endereço .vercel.app com cadeado', erradas: ['Direto com o seu notebook', 'Com o GitHub'] },
      porque: 'Seu notebook pode estar desligado. O sistema agora mora em máquinas que ficam ligadas.' },
    { id: 'voce-esteira', de: 'voce', para: 'esteira', rotulo: 'aba Actions',
      missao: 'A esteira terminou com um X vermelho. O que liga você ao que aconteceu lá dentro, numa máquina que não é sua?',
      com: { certa: 'A aba Actions do repositório, com o log de cada passo', erradas: ['O console da AWS', 'O terminal do seu notebook'] },
      porque: 'O log diz em qual passo quebrou e por quê. Essa mensagem é o melhor contexto para entregar ao agente.' }
  ]
};
