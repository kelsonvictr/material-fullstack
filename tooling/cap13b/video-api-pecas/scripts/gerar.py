#!/usr/bin/env python3
"""Vídeos do Cap 13b: "A API peça por peça" e uma vinheta por peça, no estilo do "SOLID peça por peça".

Uso (na pasta video-api-pecas):
  python3 scripts/gerar.py roteiros          # escreve voz/roteiro.json de cada vídeo e mostra o custo
  python3 scripts/gerar.py vozes [nome...]    # gera as vozes ElevenLabs e os tempos de palavra (whisper)
  python3 scripts/gerar.py montar [nome...]   # timings, trilha, efeitos e index.html de cada vídeo

O principal mora nesta pasta; cada vinheta é um projeto irmão em tooling/cap13b/vinheta-<nome>/, com a
cena (scene.js, hud.css, vendor, fontes, efeitos) por link simbólico. Na vinheta, os eventos das peças
anteriores ficam no passado (-100 s: a peça já está montada) e os das seguintes no futuro (1e9 s).
A voz fala o texto escrito; a legenda troca o que é falado por extenso pela grafia de código (LEGENDA).
"""
from pathlib import Path
import json, re, shutil, subprocess, sys, unicodedata, wave
import numpy as np

AQUI = Path(__file__).resolve().parents[1]
RAIZ = AQUI.parent
SKILL = Path.home() / '.claude/skills/video-8bit-didatico'

ORDEM_EV = ['abre', 'cap12', 'json', 'sobrescreve', 'beto', 'typeDTO', 'formulario', 'comprovante', 'idFora', 'tituloDTO',
            'double', 'quebrado', 'typeBig', 'moeda', 'tituloBig',
            'lista', 'typeStream', 'esteira', 'tituloStream',
            'pede', 'vazio', 'typeFalha', 'placa404', 'titulo404',
            'branco', 'gravou', 'typeValid', 'porta', 'barrado', 'tituloValid',
            'mudo', 'typeTrat', 'sino', 'motivo', 'tituloTrat',
            'semDono', 'typeMany', 'cabos', 'fk', 'tituloMany',
            'final', 'carimbo', 'fim']

DIGITA = {
    'cap12': '@RequestBody Fornecedor fornecedor',
    'typeDTO': 'public record ProdutoRequestDTO(',
    'typeBig': 'private BigDecimal preco;',
    'typeStream': '.map(produto -> paraResposta(produto))',
    'typeFalha': '.orElseThrow(() -> new ResponseStatusException(',
    'typeValid': '@Valid ProdutoRequestDTO dto',
    'typeTrat': '@RestControllerAdvice',
    'typeMany': '@ManyToOne',
}
SEGURA = {'typeFalha': 6.0, 'typeStream': 3.6}  # quanto tempo a linha fica na tela depois de digitada

# O que a voz fala por extenso -> como a legenda escreve (do mais longo para o mais curto).
LEGENDA = [
    ('arroba Rest Controller Advice', '@RestControllerAdvice'), ('Rest Controller Advice', '@RestControllerAdvice'),
    ('arroba Many To One', '@ManyToOne'), ('Many To One', '@ManyToOne'), ('arroba Valid', '@Valid'), ('arroba Email', '@Email'),
    ('arroba Not Blank', '@NotBlank'), ('arroba Positive', '@Positive'), ('or Else Throw', 'orElseThrow'),
    ('find By Id', 'findById'), ('find All', 'findAll'), ('to List', 'toList'), ('Big Decimal', 'BigDecimal'),
    ('Gestor Pro', 'GestorPRO'), ('Programa Aí', 'Programa AI'), ('noventa e nove mil, novecentos e noventa e nove', '99999'),
    ('noventa e nove mil', '99999'), ('quatro zero quatro', '404'), ('quatrocentos', '400'), ('duzentos', '200'),
    ('fornecedor id', 'fornecedor_id'), ('application properties', 'application.properties'),
    ('numeric dez vírgula dois', 'numeric(10,2)'), ('zero vírgula três', '0,3'), ('Tech Distrib', 'TechDistrib'),
]

ZONA = {  # câmera de cada peça: alvo, distância, direção
    'mesa': ('mesa', 0, None), 'placa': ([0, 1.4, 0], 12.5, None),
    'dto': ([-2.6, 1.0, .9], 9.2, None), 'big': ([3.5, 1.1, 2.3], 7.2, None), 'stream': ([-2.4, .8, -2.5], 8.4, [-.25, 1.55, .75]),
    '404': ([1.7, .9, -2.6], 7.2, [.3, 1.55, .75]), 'valid': ([1.2, 1.4, 2.6], 8.2, None), 'trat': ([2.3, 1.4, .3], 11, None),
    'many': ([-.2, 1.8, 0], 12, [.45, 1.05, 1]), 'fim': ([0, 1.0, -.2], 20, None),
}

PRINCIPAL = {
    'cenario': None, 'nome': 'A API peça por peça', 'ev': ['abre', 'fim'],
    'falas': [
        ('LLM', 'No Cap 12, a API do Gestor Pro funcionou: fornecedor entra, fornecedor sai. Linda.', [('abre', 'api', 0), ('cap12', 'fornecedor', 0)]),
        ('LLM', 'Mas alguém manda um id no corpo do POST... e o teclado vira mouse.', [('json', 'manda', 0), ('sobrescreve', 'vira', 0)]),
        ('BETO', 'Eu só cadastrei um produto novo!', [('beto', None, 0)]),
        ('LLM', 'Então a API ganha um formulário na entrada e um comprovante na saída.', [('typeDTO', None, 0), ('formulario', 'formul', 0), ('comprovante', 'comprov', 0)]),
        ('BETO', 'Mandei o id de novo... e ele nem entrou!', [('idFora', 'novo', 0)]),
        ('LLM', 'Esse é o DTO. Quem chama não escolhe o id.', [('tituloDTO', None, .5)]),
        ('LLM', 'Mas o preço vinha em double. Dez centavos mais vinte dá trinta... e uns quebradinhos.', [('double', 'double', 0), ('quebrado', 'quebr', 0)]),
        ('LIA', 'Quem ficou com o troco quebrado?', []),
        ('LLM', 'Então dinheiro vira Big Decimal: conta exata, com duas casas.', [('typeBig', None, 0), ('moeda', 'conta', 0)]),
        ('LLM', 'Esse é o Big Decimal. Dinheiro não é double.', [('tituloBig', None, .5)]),
        ('LLM', 'Mas o banco devolve uma lista de entidades, e a resposta precisa de um comprovante para cada produto.', [('lista', 'lista', 0)]),
        ('LLM', 'Então a lista passa pela esteira: entra produto, sai comprovante.', [('typeStream', None, 0), ('esteira', 'esteira', 0)]),
        ('LLM', 'Essa é a esteira: stream, map e to List.', [('tituloStream', None, .5)]),
        ('LLM', 'Mas alguém pede o produto noventa e nove mil... e a API responde duzentos, com nada dentro.', [('pede', 'pede', 0), ('vazio', 'duzentos|200', 0)]),
        ('BETO', 'Deu certo... só que não veio nada?', []),
        ('LLM', 'Então o Service abre a caixa. Veio vazia? O or Else Throw lança o erro: quatro zero quatro.', [('typeFalha', None, 0), ('placa404', 'quatro|404', 0)]),
        ('LIA', 'E repara nos parênteses vazios antes da seta: a receita do erro não recebe nada.', []),
        ('LLM', 'Esse é o quatro zero quatro. Não existe é não existe.', [('titulo404', None, .5)]),
        ('LLM', 'Mas um produto sem nome chega... e vai direto para o banco.', [('branco', 'sem', 0), ('gravou', 'banco', 0)]),
        ('LLM', 'Então a porta ganha um segurança: o arroba Valid, com as regras escritas no DTO.', [('typeValid', None, 0), ('porta', 'seguran', 0), ('barrado', 'regras', .3)]),
        ('LLM', 'Esse é o arroba Valid. Lixo para na porta.', [('tituloValid', None, .5)]),
        ('LLM', 'Mas o quatrocentos chega mudo. Barrou por quê?', [('mudo', 'mudo', 0)]),
        ('LIA', 'O nome? O preço? Os dois?', []),
        ('LLM', 'Então a recepção explica o não, campo por campo.', [('typeTrat', None, 0), ('sino', 'recep', 0), ('motivo', 'campo', 0)]),
        ('LLM', 'Esse é o tratador de erros. O não vem com o porquê.', [('tituloTrat', None, .5)]),
        ('LLM', 'Mas o produto não sabe de quem ele vem.', [('semDono', None, .3)]),
        ('LLM', 'Então ele aponta para a ficha do fornecedor, e o banco garante a ligação.', [('typeMany', None, 0), ('cabos', 'aponta', 0), ('fk', 'garante', 0)]),
        ('LLM', 'Esse é o Many To One. Muitos produtos, um fornecedor.', [('tituloMany', None, .5)]),
        ('LLM', 'Parabéns! Sete peças, uma API profissional.', [('final', None, 0)]),
        ('LIA', 'E o Cliente segue a mesma receita! O professor Kelson conferiu.', [('carimbo', 'professor', 0)]),
        ('LLM', 'Na Programa Aí, a gente monta peça por peça. Agora abre o IntelliJ!', [('fim', 'programa', 0)]),
    ],
    'tiros': lambda E: [[0, *ZONA['mesa']], [E['abre'] - .5, *ZONA['placa']], [E['json'] - .4, *ZONA['dto']], [E['double'] - .5, *ZONA['big']],
                        [E['lista'] - .5, *ZONA['stream']], [E['pede'] - .5, *ZONA['404']], [E['branco'] - .5, *ZONA['valid']],
                        [E['mudo'] - .4, *ZONA['trat']], [E['semDono'] - .5, *ZONA['many']], [E['final'] - .2, *ZONA['fim']]],
    'fim': ('A API <em>peça por peça</em>', 'Cap 13 · Prof. Kelson · Programa AI'),
}

VINHETAS = {
    'dto': {
        'cenario': 'clinica', 'nome': 'Peça 1 · DTO', 'ev': ['abre', 'tituloDTO'], 'zona': 'dto',
        'falas': [
            ('LLM', 'Peça um: o DTO. No Cap 12, o JSON do POST virava a entidade inteira, com id e tudo.', [('abre', 'cap', 0), ('cap12', 'json|jason', 0)]),
            ('BETO', 'Mandei um mouse com id um. Ué... cadê o teclado?', [('json', 'mandei', 0), ('sobrescreve', 'cad', 0)]),
            ('LIA', 'Você escreveu por cima dele, Beto!', [('beto', None, .3)]),
            ('LLM', 'Então a API ganha um formulário de entrada, sem vaga para id nem para a data do cadastro.', [('typeDTO', None, 0), ('formulario', 'formul', 0)]),
            ('LLM', 'E, na saída, um comprovante. O Service copia os campos, salva e monta a resposta.', [('comprovante', 'comprov', 0)]),
            ('BETO', 'Mandei o id de novo... e ele nem entrou!', [('idFora', 'novo', 0)]),
            ('LLM', 'Esse é o DTO: quem chama não escolhe o id.', [('tituloDTO', None, .5)]),
            ('LIA', 'Formulário na entrada, comprovante na saída. Anotado, professor Kelson!', []),
        ],
        'fim': ('DTO <em>na mão</em>', 'Formulário na entrada, comprovante na saída · Prof. Kelson · Programa AI'),
    },
    'bigdecimal': {
        'cenario': 'cantina', 'nome': 'Peça 2 · BigDecimal', 'ev': ['double', 'tituloBig'], 'zona': 'big',
        'falas': [
            ('LLM', 'Peça dois: o Big Decimal. Na cantina, a bala custa dez centavos, e o chiclete, vinte.', []),
            ('BETO', 'Somei em double: zero vírgula três... e mais um monte de quatro no final!', [('double', 'double', 0), ('quebrado', 'monte', 0)]),
            ('LIA', 'Trinta centavos e uns quebradinhos? Quem leva esse troco?', []),
            ('LLM', 'O double guarda o número em binário, e um décimo não cabe exato lá dentro.', []),
            ('LLM', 'Então dinheiro vira Big Decimal, e a coluna vira numeric dez vírgula dois: oito dígitos de reais e dois de centavos.', [('typeBig', None, 0), ('moeda', 'coluna', 0)]),
            ('LLM', 'Esse é o Big Decimal: dinheiro não é double.', [('tituloBig', None, .5)]),
            ('BETO', 'Trinta centavos. Redondinho, professor Kelson!', []),
        ],
        'fim': ('BigDecimal <em>na mão</em>', 'Dinheiro não é double · Prof. Kelson · Programa AI'),
    },
    'esteira': {
        'cenario': 'fabrica', 'nome': 'Peça 3 · A esteira', 'ev': ['lista', 'tituloStream'], 'zona': 'stream',
        'falas': [
            ('LLM', 'Peça três: a esteira. O find All devolve uma lista de entidades.', [('lista', 'lista', 0)]),
            ('LIA', 'Mas o Controller só fala DTO. E agora, um por um?', []),
            ('BETO', 'Eu faço um for, crio uma lista nova e adiciono um por um...', []),
            ('LLM', 'Funciona. Mas pegar cada item, transformar e juntar é tão comum que tem um jeito curto.', []),
            ('LLM', 'O stream liga a esteira. O map transforma cada produto em comprovante. E o to List junta tudo na caixa.', [('typeStream', None, 0), ('esteira', 'map', 0)]),
            ('LIA', 'E a setinha da lambda é hífen e sinal de maior. Não copia aquele símbolo de seta!', []),
            ('LLM', 'Essa é a esteira: entram três produtos, saem três comprovantes.', [('tituloStream', None, .5)]),
        ],
        'fim': ('A esteira <em>na mão</em>', 'stream · map · toList · Prof. Kelson · Programa AI'),
    },
    '404': {
        'cenario': 'achados', 'nome': 'Peça 4 · 404', 'ev': ['pede', 'titulo404'], 'zona': '404',
        'falas': [
            ('LLM', 'Peça quatro: o quatro zero quatro. Alguém pede o produto noventa e nove mil.', [('pede', 'pede', 0)]),
            ('BETO', 'E no Cap 12 a API respondeu duzentos, com nada dentro.', [('vazio', 'duzentos|200', 0)]),
            ('LIA', 'Deu certo, mas não veio nada? Que resposta é essa?', []),
            ('LLM', 'O find By Id devolve uma caixa, o Optional. Ela pode vir com o produto ou vazia.', []),
            ('LLM', 'Então o Service abre a caixa. Vazia? O or Else Throw lança o erro, e a resposta é quatro zero quatro.', [('typeFalha', None, 0), ('placa404', 'resposta', 0)]),
            ('LIA', 'E aqueles parênteses vazios com a seta?', []),
            ('LLM', 'É uma lambda sem parâmetro: a receita do erro. Ela não recebe nada, e só roda se a caixa vier vazia.', []),
            ('LLM', 'Esse é o quatro zero quatro: não existe é não existe.', [('titulo404', None, .5)]),
        ],
        'fim': ('404 <em>na mão</em>', 'orElseThrow(() -> ...) · Prof. Kelson · Programa AI'),
    },
    'valid': {
        'cenario': 'portaria', 'nome': 'Peça 5 · @Valid', 'ev': ['branco', 'tituloValid'], 'zona': 'valid',
        'falas': [
            ('LLM', 'Peça cinco: a porta. Chega um produto sem nome e com preço negativo.', [('branco', 'chega', 0)]),
            ('BETO', 'E o Cap 12 gravou assim mesmo!', [('gravou', 'gravou', 0)]),
            ('LIA', 'Um produto chamado nada, por menos cinco reais?', []),
            ('LLM', 'Então as regras vão para o próprio DTO: arroba Not Blank no nome, arroba Positive no preço.', [('typeValid', None, 0), ('porta', 'regras', 0)]),
            ('LLM', 'E o arroba Valid no Controller confere tudo antes de o método começar.', [('barrado', 'confere', 0)]),
            ('BETO', 'Barrado na porta: quatrocentos, Bad Request!', []),
            ('LIA', 'E no Cliente, o arroba Email confere o formato do e-mail.', []),
            ('LLM', 'Esse é o arroba Valid: lixo para na porta.', [('tituloValid', None, .5)]),
        ],
        'fim': ('@Valid <em>na mão</em>', 'Lixo para na porta · Prof. Kelson · Programa AI'),
    },
    'tratador': {
        'cenario': 'hotel', 'nome': 'Peça 6 · Tratador de erros', 'ev': ['mudo', 'tituloTrat'], 'zona': 'trat',
        'falas': [
            ('LLM', 'Peça seis: o tratador de erros. A porta barrou o produto, mas o quatrocentos chegou mudo.', [('mudo', 'mudo', 0)]),
            ('LIA', 'Barrou por quê? O nome? O preço? Os dois?', []),
            ('LLM', 'Então a recepção explica o não. Uma classe com arroba Rest Controller Advice atende todos os Controllers.', [('typeTrat', None, 0), ('sino', 'recep', 0)]),
            ('LLM', 'Ela pega cada campo recusado e devolve a mensagem que você escreveu no DTO.', [('motivo', 'mensagem', 0)]),
            ('BETO', 'Nome: o nome é obrigatório. Agora sim!', []),
            ('LLM', 'E uma linha no application properties faz o quatrocentos e quatro mostrar a mensagem também.', []),
            ('LLM', 'Esse é o tratador de erros: o não vem com o porquê.', [('tituloTrat', None, .5)]),
        ],
        'fim': ('Tratador <em>na mão</em>', 'O “não” vem com o porquê · Prof. Kelson · Programa AI'),
    },
    'manytoone': {
        'cenario': 'arquivo', 'nome': 'Peça 7 · @ManyToOne', 'ev': ['semDono', 'fim'], 'zona': 'many',
        'falas': [
            ('LLM', 'Peça sete: o Many To One. O teclado, o mouse e o monitor vêm da mesma Tech Distrib.', [('semDono', 'teclado', 0)]),
            ('BETO', 'Copio o CNPJ, o telefone e o endereço em cada produto?', []),
            ('LIA', 'E quando o telefone mudar, você troca em três lugares?', []),
            ('LLM', 'Então cada produto aponta para a ficha do fornecedor. No banco, a coluna fornecedor id é a chave estrangeira.', [('typeMany', None, 0), ('cabos', 'aponta', 0), ('fk', 'chave', 0)]),
            ('LLM', 'O Service busca o fornecedor antes de salvar. Não existe? Quatro zero quatro.', []),
            ('BETO', 'E apagar a Tech Distrib com produtos ligados... o banco não deixa!', []),
            ('LLM', 'Esse é o Many To One: muitos produtos, um fornecedor.', [('tituloMany', None, .5)]),
            ('LIA', 'Sete peças, uma API. O professor Kelson conferiu!', [('final', 'sete', 0), ('carimbo', 'conferiu', 0)]),
            ('LLM', 'Na Programa Aí, até a próxima!', []),
        ],
        'fim': ('@ManyToOne <em>na mão</em>', 'Ficha que aponta para ficha · Prof. Kelson · Programa AI'),
    },
}
VIDEOS = {'principal': PRINCIPAL, **VINHETAS}


def pasta(nome):
    return AQUI if nome == 'principal' else RAIZ / f'vinheta-{nome}'


def norm(x):
    x = unicodedata.normalize('NFD', x.lower())
    return re.sub(r'[^a-z0-9@\-_]', '', ''.join(c for c in x if unicodedata.category(c) != 'Mn'))


def escolhidos():
    return sys.argv[2:] or list(VIDEOS)


def roteiros():
    total = 0
    for nome in escolhidos():
        v = VIDEOS[nome]; p = pasta(nome) / 'voz'; p.mkdir(parents=True, exist_ok=True)
        if nome != 'principal':
            shutil.copy2(AQUI / 'voz/cast.json', p / 'cast.json')
        rot = {f'C{i:02d}': [{'role': r, 'text': t}] for i, (r, t, _) in enumerate(v['falas'], 1)}
        (p / 'roteiro.json').write_text(json.dumps(rot, ensure_ascii=False, indent=2) + '\n')
        n = sum(len(t) for _, t, _ in v['falas']); total += n
        print(f'{nome}: {len(v["falas"])} falas, {n} caracteres')
    print(f'total: {total} caracteres')


def vozes():
    for nome in escolhidos():
        d = pasta(nome)
        subprocess.run(['node', str(SKILL / 'scripts/generate-audio.mjs'), '--project', str(d / 'voz'), '--generate'], check=True)
        subprocess.run(['python3', str(SKILL / 'scripts/palavras.py'), str(d)], check=True)


# ---------------- áudio sintetizado (original, numpy) ----------------
SR = 44100


def grava(caminho, x):
    x = np.clip(x, -1, 1); wav = caminho.with_suffix('.wav')
    with wave.open(str(wav), 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(wav), '-b:a', '160k', str(caminho)], check=True); wav.unlink()


def env(n, a=.004, r=.25):
    tt = np.arange(n) / SR
    return np.minimum(1, tt / a) * np.exp(-tt / r)


def nota(f, dur, r=.25, timbre=(1, .35, .12)):
    n = int(dur * SR); tt = np.arange(n) / SR
    return sum(a * np.sin(2 * np.pi * f * (i + 1) * tt) for i, a in enumerate(timbre)) * env(n, .004, r)


hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def trilha(total, seed):
    """Marimba leve em Fá maior, 116 bpm (prima da trilha do SOLID, que é Dó maior a 112)."""
    rng = np.random.default_rng(seed); beat = 60 / 116; n_total = int(total * SR); mus = np.zeros(n_total)
    acordes = [[65, 69, 72], [62, 65, 69], [70, 74, 77], [72, 76, 79]]; padrao = [0, 2, 1, 2, 0, 1, 2, 1]; b = 0
    while b * beat * .5 < total:
        i0 = int(b * beat * .5 * SR); ac = acordes[(b // 8) % 4]
        x = nota(hz(ac[padrao[b % 8]]), .6, .18, (1, .25, .05)) * .22
        if b % 4 == 0:
            xb = nota(hz(ac[0] - 24), .9, .4, (1, .5, .1)) * .3; mus[i0:i0 + len(xb)] += xb[:max(0, n_total - i0)]
        hat = rng.normal(0, 1, int(.03 * SR)) * env(int(.03 * SR), .001, .01) * (.05 if b % 2 else .025)
        mus[i0:i0 + len(x)] += x[:max(0, n_total - i0)]; mus[i0:i0 + len(hat)] += hat[:max(0, n_total - i0)]; b += 1
    f = int(2.5 * SR); mus[-f:] *= np.linspace(1, 0, f); mus[:int(.5 * SR)] *= np.linspace(0, 1, int(.5 * SR))
    return mus * .9


def efeitos():
    """Os mesmos efeitos do SOLID (pop, ding, boom, erro...), sintetizados aqui para o projeto ser autônomo."""
    sfx = AQUI / 'assets/sfx'; sfx.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(7)

    def soma(*xs):
        out = np.zeros(max(len(x) for x in xs))
        for x in xs: out[:len(x)] += x
        return out
    grava(sfx / 'pop.mp3', soma(nota(880, .18, .05, (1, .3)) * .6, nota(1320, .12, .03) * .3))
    ding = np.zeros(int(.9 * SR))
    for atraso, m in [(0, 84), (.12, 91)]:
        x = nota(hz(m), .9 - atraso, .28); o = int(atraso * SR); ding[o:o + len(x)] += x * .45
    grava(sfx / 'ding.mp3', ding)
    ruido = rng.normal(0, 1, int(.7 * SR))
    grava(sfx / 'boom.mp3', ruido * env(len(ruido), .002, .18) * .7 + nota(70, .7, .25, (1,)) * .8)
    tk = rng.normal(0, 1, int(.025 * SR)) * env(int(.025 * SR), .0005, .006)
    sw = np.arange(int(.45 * SR)) / SR
    grava(sfx / 'whoosh.mp3', rng.normal(0, 1, len(sw)) * np.sin(np.pi * sw / sw[-1]) ** 2 * .25)
    grava(sfx / 'snap.mp3', rng.normal(0, 1, int(.08 * SR)) * env(int(.08 * SR), .0005, .02) * .8 + nota(1800, .08, .02) * .3)
    tada = np.zeros(int(1.6 * SR))
    for i, m in enumerate([72, 76, 79, 84]):
        x = nota(hz(m), 1.2 - i * .1, .4); o = int(i * .11 * SR); tada[o:o + len(x)] += x * .35
    grava(sfx / 'tada.mp3', tada)
    grava(sfx / 'erro.mp3', np.concatenate([nota(hz(52), .22, .12, (1, .6, .4)), nota(hz(47), .4, .2, (1, .6, .4))]) * .5)
    sino = soma(nota(hz(88), 1.2, .5, (1, .5, .3, .15)) * .4, nota(hz(95), 1.0, .4, (1, .3)) * .2)
    grava(sfx / 'sino.mp3', sino)
    dig = np.zeros(int(2.2 * SR))
    for i in range(24):
        o = int(i * .09 * SR); dig[o:o + len(tk)] += tk * (.8 + .2 * (i % 3 == 0))
    grava(sfx / 'digita.mp3', dig * .6)


def dur(arq):
    return round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(arq)],
                                      capture_output=True, text=True).stdout), 3)


SOM = {'abre': 'pop', 'json': 'whoosh', 'sobrescreve': 'erro', 'formulario': 'pop', 'comprovante': 'pop', 'idFora': 'snap',
       'tituloDTO': 'ding', 'double': 'pop', 'quebrado': 'erro', 'moeda': 'pop', 'tituloBig': 'ding', 'lista': 'pop', 'esteira': 'whoosh',
       'tituloStream': 'ding', 'pede': 'pop', 'vazio': 'erro', 'placa404': 'pop', 'titulo404': 'ding', 'branco': 'whoosh', 'gravou': 'erro',
       'porta': 'pop', 'barrado': 'boom', 'tituloValid': 'ding', 'mudo': 'erro', 'sino': 'pop', 'motivo': 'sino', 'tituloTrat': 'ding',
       'semDono': 'erro', 'cabos': 'whoosh', 'fk': 'pop', 'tituloMany': 'ding', 'final': 'tada', 'carimbo': 'pop', 'fim': 'whoosh'}
DESTAQUE = {'dto', 'formulario', 'comprovante', 'id', 'double', 'bigdecimal', 'quebradinhos', 'esteira', 'stream', 'map', 'tolist',
            '404', '400', '200', 'orelsethrow', 'vazia', 'vazios', 'lambda', 'optional', '@valid', '@notblank', '@positive', '@email',
            'porta', 'mudo', 'tratador', 'porque', '@restcontrolleradvice', '@manytoone', 'ficha', 'fornecedor', 'fornecedor_id',
            'estrangeira', 'kelson', 'programa', 'intellij', 'cliente', 'numeric1002', 'cap', '12', 'gestorpro', 'sete'}


def legenda_palavras(texto):
    for falado, escrito in LEGENDA:
        texto = re.sub(re.escape(falado), escrito, texto, flags=re.I)
    return texto.replace('...', '…').split()


def montar():
    efeitos()
    sfx_dur = {p.stem: dur(p) for p in (AQUI / 'assets/sfx').glob('*.mp3')}
    (AQUI / 'assets/digita.js').write_text('window.DIGITA = ' + json.dumps(DIGITA, ensure_ascii=False) + ';\n'
                                           'window.SEGURA = ' + json.dumps(SEGURA) + ';\n')
    for n_ep, nome in enumerate(escolhidos()):
        v = VIDEOS[nome]; d = pasta(nome)
        man = json.loads((d / 'voz/audio/manifest.js').read_text().split('=', 1)[1].strip().rstrip(';'))
        pal = json.loads((d / 'voz/palavras.json').read_text())
        i0, i1 = ORDEM_EV.index(v['ev'][0]), ORDEM_EV.index(v['ev'][1])
        EV = {e: (-100.0 if i < i0 else 1e9) for i, e in enumerate(ORDEM_EV)}
        linhas, t = {}, .8
        for i, (papel, texto, evs) in enumerate(v['falas'], 1):
            k = f'C{i:02d}'; clip = man[k][0]; ouv = pal[k]
            escritas = legenda_palavras(texto); H = len(ouv)
            palavras = [[w, round(t + (ouv[round(j * (H - 1) / max(1, len(escritas) - 1))][1] if H else 0), 3)] for j, w in enumerate(escritas)]
            linhas[k] = {'s': round(t, 3), 'd': round(clip['duration'], 3), 'file': clip['file'], 'role': papel, 'w': palavras}
            for ev, prefixo, atraso in evs:
                base = 0.0
                if prefixo is not None:
                    achou = [w[1] for w in ouv if any(norm(w[0]).startswith(norm(x)) for x in prefixo.split('|'))]  # o whisper escreve 200 ou duzentos
                    base = achou[0] if achou else 0.0
                    if not achou:
                        print(f'  aviso: {nome} {k} não ouviu "{prefixo}"; uso o início da fala')
                EV[ev] = round(t + base + atraso, 3)
            pausa = 1.1 if texto.startswith(('Esse é', 'Essa é')) else .4
            if nome == 'principal' and texto.startswith(('Então o Service abre', 'E repara')):
                pausa = 1.4  # tempo para ler o orElseThrow(() -> ...) no editor
            t += clip['duration'] + pausa
        # eventos deste vídeo que nenhuma fala marcou acontecem logo depois do anterior marcado
        ult = 0.0
        for e in ORDEM_EV[i0:i1 + 1]:
            if EV[e] in (-100.0, 1e9) and e not in ('final', 'carimbo', 'fim'):
                EV[e] = round(ult + .3, 3)
            if EV[e] not in (-100.0, 1e9):
                ult = EV[e]
        if EV['fim'] in (-100.0, 1e9) or nome != 'principal':
            EV['fim'] = round(t + .2, 3)
        TOTAL = round(max(EV['fim'] + 3.2, t + 1.2), 2)  # a última fala termina antes do corte
        if nome not in ('principal', 'manytoone'):
            EV['carimbo'] = 1e9; EV['final'] = 1e9
        for L in linhas.values():
            for p in L['w']:
                p.append(1 if norm(p[0]) in DESTAQUE else 0)
        # câmera: no principal, um tiro por peça; na vinheta, plano geral do cenário, a peça, e o geral de novo
        if nome == 'principal':
            tiros = v['tiros'](EV)
        else:
            abre = [[0, [0, 3, -6], 24, [.55, .62, 1]]]
            z = ZONA[v['zona']]
            tiros = abre + [[3.2, *z]]
            tit = [e for e in ORDEM_EV[i0:i1 + 1] if e.startswith('titulo')][0]
            if nome == 'manytoone':
                tiros.append([EV['final'] - .2, *ZONA['fim']])
            else:
                tiros.append([EV[tit] + 1.8, [0, 3, -6], 21, [.55, .62, 1]])
        timings = {'total': TOTAL, 'ev': EV, 'linhas': linhas, 'tiros': tiros, 'cenario': v['cenario'],
                   'fim': {'h1': v['fim'][0], 'p': v['fim'][1]}}
        a = d / 'assets'; a.mkdir(exist_ok=True)
        if nome != 'principal':
            for item in ['vendor', 'fonts', 'sfx', 'scene.js', 'hud.css', 'logo-full.svg', 'digita.js']:
                alvo = a / item
                if not alvo.exists() and not alvo.is_symlink():
                    alvo.symlink_to(Path('../../video-api-pecas/assets') / item)
        (a / 'voz').mkdir(exist_ok=True)
        for f in (d / 'voz/audio').glob('*.mp3'):
            shutil.copy2(f, a / 'voz' / f.name)
        (a / 'timings.js').write_text('// Gerado por video-api-pecas/scripts/gerar.py. Fonte única de tempo da cena, da legenda e dos efeitos.\n'
                                      f'window.T = {json.dumps(timings, ensure_ascii=False)};\n')
        grava(a / 'trilha.mp3', trilha(TOTAL, 50 + n_ep))
        SFX = [(som, EV[e], .7) for e, som in SOM.items() if -1 < EV[e] < TOTAL]
        SFX += [('digita', EV[e] + .15, .35) for e in DIGITA if -1 < EV[e] < TOTAL]
        tags = [f'<audio id="trilha" src="assets/trilha.mp3" data-start="0" data-duration="{TOTAL}" data-track-index="9" data-volume="0.28"></audio>']
        for k, L in linhas.items():
            tags.append(f'<audio id="voz-{k}" src="assets/voz/{L["file"]}" data-start="{L["s"]}" data-duration="{L["d"]}" data-track-index="8"></audio>')
        livre = {}
        for i, (n, tt, vol) in enumerate(sorted(SFX, key=lambda x: x[1])):
            tt = round(max(0, tt), 3); faixa = next(f for f in range(7, 0, -1) if livre.get(f, -1) <= tt)
            livre[faixa] = tt + sfx_dur[n] + .01
            tags.append(f'<audio id="sfx-{i:03d}" src="assets/sfx/{n}.mp3" data-start="{tt}" data-duration="{sfx_dur[n]}" data-track-index="{faixa}" data-volume="{vol}"></audio>')
        (d / 'index.html').write_text(pagina(1920, 1080, 'h', TOTAL, v['nome'], '\n'.join(tags)))
        for f in ['hyperframes.json']:
            if d != AQUI:
                shutil.copy2(AQUI / f, d / f)
        (d / 'package.json').write_text(json.dumps({'name': f'cap13b-{nome}', 'private': True, 'type': 'module', 'scripts': {
            'check': 'npx --yes hyperframes@0.8.222 check', 'render': 'npx --yes hyperframes@0.8.222 render'}}, indent=2) + '\n')
        (d / 'meta.json').write_text(json.dumps({'id': f'cap13b-{nome}', 'name': f'cap13b-{nome}'}) + '\n')
        (d / '.gitignore').write_text('renders/\n.hyperframes/\nvoz/audio/*.mp3\n')
        print(f'{nome}: {TOTAL} s, {len(SFX)} efeitos')


def pagina(W, H, classe, total, nome, audios):
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width={W}, height={H}" />
<title>{nome} · Cap 13b · Programa AI</title>
<link rel="stylesheet" href="assets/hud.css" />
<script type="importmap">{{"imports": {{"three": "./assets/vendor/three.module.js", "three/addons/": "./assets/vendor/addons/"}}}}</script>
<script src="assets/vendor/gsap.min.js"></script>
<script src="assets/timings.js"></script>
<script src="assets/digita.js"></script>
</head>
<body class="{classe}" style="width:{W}px;height:{H}px">
<div id="root" data-composition-id="main" data-start="0" data-duration="{total}" data-width="{W}" data-height="{H}" data-fps="30">
  <canvas id="cena" width="{W}" height="{H}"></canvas>
  <div id="rotulos"></div>
  <div id="editor"><div class="barra"><i></i><i></i><i></i><span id="editor-titulo" data-layout-ignore>IntelliJ</span></div><div id="editor-texto"></div></div>
  <div id="pecas">PEÇAS <b id="pecas-n">0/7</b></div>
  <div id="titulo-peca"><span id="titulo-letra"></span><span id="titulo-nome"></span></div>
  <div id="legenda"><span id="palavra"></span></div>
  <div id="carimbo">CONFERIDO<small>PROF. KELSON · PROGRAMA AI</small></div>
  <div id="fim"><img src="assets/logo-full.svg" alt="Programa AI" /><h1>A API <em>peça por peça</em></h1><p>Cap 13 · Prof. Kelson · Programa AI</p></div>
{audios}
</div>
<script>
  // A cena 3D é desenhada pelo hf-seek (scene.js); a linha do tempo GSAP só registra a composição.
  window.__timelines = window.__timelines || {{}};
  window.__timelines["main"] = gsap.timeline({{ paused: true }});
</script>
<script type="module" src="assets/scene.js"></script>
</body>
</html>
'''


if __name__ == '__main__':
    {'roteiros': roteiros, 'vozes': vozes, 'montar': montar}[sys.argv[1]]()
