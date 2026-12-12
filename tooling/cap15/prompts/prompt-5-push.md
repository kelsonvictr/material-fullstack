Os quatro segredos já estão cadastrados no GitHub. Faça o commit de tudo o que estiver pendente (confira com `git status`; devem ser o `infra.yaml` e a esteira) e ==envie para a `main`==.

Depois acompanhe a execução da esteira (com `gh run watch`, se o `gh` estiver disponível) e me avise quando terminar. O primeiro deploy demora mais, porque a esteira ainda vai montar o servidor. Se falhar, leia o log do passo que quebrou, me explique a causa em uma frase e proponha a correção antes de mexer.

Pronto quando: ==a esteira terminou verde, você me mostrou o IP do servidor e `http://IP:8080/produtos` responde 401.==
