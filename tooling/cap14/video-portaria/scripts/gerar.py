#!/usr/bin/env python3
"""Vídeos do Cap 14: "A API ganha portaria, peça por peça" e quatro vinhetas, no motor do Cap 13b.

Uso (de qualquer pasta):
  python3 tooling/cap14/video-portaria/scripts/gerar.py roteiros          # voz/roteiro.json de cada vídeo + custo
  python3 tooling/cap14/video-portaria/scripts/gerar.py vozes [nome...]    # vozes ElevenLabs + tempo de cada palavra
  python3 tooling/cap14/video-portaria/scripts/gerar.py montar [nome...]   # timings, trilha, efeitos e index.html

O principal mora em tooling/cap14/video-portaria/; cada vinheta é um projeto irmão em tooling/cap14/vinheta-<nome>/,
com a cena (scene.js, hud.css, vendor, fontes, efeitos) por link simbólico. Na vinheta, os eventos das peças
anteriores ficam no passado (-100 s: a peça já está montada) e os das seguintes no futuro (1e9 s).
Eventos OPCIONAIS só acontecem no vídeo cuja fala os marca. A voz fala o texto escrito; a legenda troca o que é
falado por extenso pela grafia de código (LEGENDA).
"""
from pathlib import Path
import json, re, shutil, subprocess, sys, unicodedata, wave
import numpy as np

AQUI = Path(__file__).resolve().parents[1]
RAIZ = AQUI.parent
SKILL = Path.home() / '.claude/skills/video-8bit-didatico'
HF = 'hyperframes@0.8.222'
ENSAIO = '--ensaio' in sys.argv  # monta sem vozes (durações estimadas pelo texto), para conferir a cena antes de pagar
if ENSAIO:
    sys.argv.remove('--ensaio')

ORDEM_EV = ['abre', 'cap13', 'pedido', 'some', 'beto',
            'typeRecep', 'recepcao', 'registro', 'tituloRecep',
            'senhaTexto', 'typeHash', 'moedor', 'hash', 'hash2', 'confere', 'tituloHash',
            'typeJwt', 'maquina', 'cracha', 'partes', 'le', 'rasura', 'selo', 'tituloJwt',
            'typeFiltro', 'catraca', 'passa', 'falso', 'placa401', 'tituloCatraca',
            'caio', 'typeRegras', 'quadro', 'barrado403', 'promove', 'antigo', 'novo', 'tituloRegras',
            'final', 'carimbo', 'fim']
OPCIONAIS = {'cap13', 'beto', 'registro', 'hash2', 'confere', 'partes', 'le', 'rasura', 'passa', 'promove', 'antigo', 'novo',
             'typeRecep', 'typeHash', 'typeJwt', 'typeFiltro', 'typeRegras'}

# O que o "agente" escreve no editor. Nenhuma linha tem seta: nada de "->" para a fonte desenhar.
DIGITA = {
    'typeRecep': '@PostMapping("/login")',
    'typeHash': 'passwordEncoder.encode(dto.senha())',
    'typeJwt': '.claim("role", usuario.getRole().name())',
    'typeFiltro': 'Authorization: Bearer eyJhbGciOiJIUzI1NiJ9...',
    'typeRegras': '.requestMatchers(HttpMethod.DELETE, "/produtos/**")\n        .hasRole("ADMIN")',
}
TITULO_EDITOR = {
    'typeRecep': 'AuthController · o agente escreveu', 'typeHash': 'AuthService · o agente escreveu',
    'typeJwt': 'JwtService · o agente escreveu', 'typeFiltro': 'Insomnia · cabeçalho da requisição',
    'typeRegras': 'SecurityConfig · o agente escreveu',
}
SEGURA = {'typeRegras': 3.6}

# O que a voz fala por extenso -> como a legenda escreve.
LEGENDA = [
    ('jota dábliu tê', 'JWT'), ('bê cripte', 'BCrypt'), ('quatro zero um', '401'), ('quatro zero três', '403'),
    ('caio um dois três', 'caio123'), ('Gestor Pro', 'GestorPRO'), ('Programa Aí', 'Programa AI'),
    ('Cap treze', 'Cap 13'), ('Cap dez', 'Cap 10'), ('admin', 'ADMIN'),
]

ZONA = {  # câmera de cada peça: alvo, distância, direção
    'mesa': ('mesa', 0, None), 'placa': ([0, 1.4, -.2], 12.5, None),
    'recep': ([-2.8, 1.2, 1.4], 10.5, [.45, .9, 1]), 'hash': ([-3.2, 1.2, .3], 11, [.35, 1.1, 1]),
    'jwt': ([-3.0, 2.0, -1.4], 8.2, [.3, .5, 1]), 'catraca': ([.6, 1.2, 1.6], 10, [.45, .8, 1]),
    'regras': ([2.3, 1.4, -.2], 11.5, [.25, .85, 1]), 'fim': ([0, 1.0, -.2], 20, None),
    'geral': ([0, 3, -6], 24, [.55, .62, 1]),
}

PRINCIPAL = {
    'cenario': None, 'nome': 'A API ganha portaria', 'ev': ['abre', 'fim'],
    'falas': [
        ('LLM', 'No Cap treze, a API do Gestor Pro aprendeu a recusar formulário errado.', [('abre', 'api', 0), ('cap13', 'recus', 0)]),
        ('LLM', 'Mas chega um pedido para apagar o teclado, sem ninguém se identificar... e ele some.', [('pedido', 'pedido', 0), ('some', 'some', 0)]),
        ('BETO', 'Quem apagou? Ninguém sabe!', [('beto', None, 0)]),
        ('LLM', 'Então a API ganha uma recepção. Quem chega se cadastra e, depois, faz login.', [('typeRecep', None, 0), ('recepcao', 'recep', 0), ('registro', 'cadastra', 0)]),
        ('LLM', 'Essa é a recepção: autenticação. Quem é você?', [('tituloRecep', None, .5)]),
        ('LLM', 'Mas a senha não pode ficar escrita no banco do jeito que a pessoa digitou.', [('senhaTexto', 'senha', 0)]),
        ('LIA', 'Quem vazar o banco leva a senha de todo mundo!', []),
        ('LLM', 'Então a senha passa pelo moedor. Sai um hash, e não tem caminho de volta.', [('typeHash', None, 0), ('moedor', 'moedor', 0), ('hash', 'sai', 0)]),
        ('LLM', 'Esse é o bê cripte: a API confere a senha sem nunca saber qual é.', [('tituloHash', None, .5)]),
        ('LLM', 'Se a senha confere, a máquina imprime um crachá: quem é, qual o cargo e até quando vale.', [('typeJwt', None, 0), ('maquina', 'maquina', 0), ('cracha', 'crach', 0)]),
        ('LIA', 'E esse selo no canto? É ele que denuncia qualquer rasura.', [('selo', 'selo', 0)]),
        ('LLM', 'Esse é o jota dábliu tê: qualquer um lê, ninguém altera sem o segredo.', [('tituloJwt', None, .5)]),
        ('LLM', 'Agora toda requisição mostra o crachá, e a catraca confere o selo e a validade.', [('typeFiltro', None, 0), ('catraca', 'catraca', 0), ('passa', 'confere', 0)]),
        ('BETO', 'Rabisquei o meu crachá, escrevi admin... e fui barrado!', [('falso', None, 0)]),
        ('LLM', 'Crachá inválido: quatro zero um. A API não sabe quem é.', [('placa401', 'quatro|401', 0)]),
        ('LLM', 'Essa é a catraca: quem é você, em toda requisição.', [('tituloCatraca', None, .5)]),
        ('LLM', 'Mas o Caio, vendedor, passa pela catraca com o crachá verdadeiro e tenta apagar um produto.', [('caio', 'caio', 0)]),
        ('LLM', 'Então o quadro de regras lê o cargo. Excluir é só para administrador.', [('typeRegras', None, 0), ('quadro', 'quadro', 0), ('barrado403', 'exclu', 0)]),
        ('BETO', 'Crachá verdadeiro... e mesmo assim, quatro zero três!', []),
        ('LLM', 'Esse é o quadro de regras: autorização. O que você pode?', [('tituloRegras', None, .5)]),
        ('LLM', 'Parabéns! Cinco peças: a API sabe quem é cada um e o que cada um pode.', [('final', None, 0)]),
        ('LIA', 'E quem escreveu o código foi o agente. A gente entendeu, pediu e provou. O professor Kelson conferiu!', [('carimbo', 'professor', 0)]),
        ('LLM', 'Na Programa Aí, a gente monta peça por peça.', [('fim', 'programa', 0)]),
    ],
    'tiros': lambda E: [[0, *ZONA['mesa']], [E['abre'] - .5, *ZONA['placa']], [E['recepcao'] - .5, *ZONA['recep']],
                        [E['senhaTexto'] - .3, *ZONA['hash']], [E['maquina'] - .5, *ZONA['jwt']], [E['catraca'] - .5, *ZONA['catraca']],
                        [E['caio'] - .4, *ZONA['regras']], [E['final'] - .2, *ZONA['fim']]],
    'fim': ('A API <em>com portaria</em>', 'Cap 14 · Prof. Kelson · Programa AI'),
}

VINHETAS = {
    'perguntas': {
        'cenario': 'predio', 'nome': 'Duas perguntas · 401 e 403', 'ev': ['typeFiltro', 'tituloRegras'],
        'falas': [
            ('LLM', 'Toda API com login faz duas perguntas. A primeira: quem é você?', [('catraca', 'primeira', 0)]),
            ('BETO', 'Sou o Beto, ué! Pode abrir.', [('falso', None, .3)]),
            ('LIA', 'Prova! Sem crachá válido, a catraca nem gira.', [('placa401', 'catraca', 0)]),
            ('LLM', 'Essa é a autenticação. Quando a API não sabe quem é: quatro zero um.', [('tituloCatraca', None, .4)]),
            ('LLM', 'A segunda pergunta vem depois: o que você pode?', [('caio', 'segunda', 0)]),
            ('BETO', 'Tenho crachá de vendedor... e quero apagar um produto.', [('quadro', 'apagar', 0)]),
            ('LIA', 'Ela sabe quem você é, Beto. E a resposta é não.', [('barrado403', 'resposta', 0)]),
            ('LLM', 'Essa é a autorização. Sabe quem é, mas não pode: quatro zero três.', [('tituloRegras', None, .4)]),
            ('LIA', 'Quatro zero um: quem é você? Quatro zero três: você, não. Anotado, professor Kelson!', []),
        ],
        'tiros': lambda E: [[0, *ZONA['geral']], [3.2, *ZONA['catraca']], [E['caio'] - .5, *ZONA['regras']], [E['tituloRegras'] + 1.8, *ZONA['geral']]],
        'fim': ('401 <em>e</em> 403', 'Quem é você? O que você pode? · Prof. Kelson · Programa AI'),
        'titulos': {'tituloCatraca': ['401', 'AUTENTICAÇÃO: QUEM É VOCÊ?'], 'tituloRegras': ['403', 'AUTORIZAÇÃO: VOCÊ, NÃO']},
    },
    'senha': {
        'cenario': 'cozinha', 'nome': 'A senha que ninguém sabe', 'ev': ['senhaTexto', 'tituloHash'],
        'falas': [
            ('LLM', 'Peça dois: o moedor. No Cap dez, a senha ficava escrita no arquivo: caio um dois três.', [('senhaTexto', 'arquivo', 0)]),
            ('LIA', 'Quem abrisse o arquivo lia todas as senhas!', []),
            ('LLM', 'Na API, a senha passa pelo moedor antes de ir para o banco. Sai um hash, e não existe botão de desmoer.', [('typeHash', None, 0), ('moedor', 'moedor', 0), ('hash', 'sai', 0)]),
            ('BETO', 'Moí a mesma senha duas vezes... e saíram dois hashes diferentes!', [('hash2', 'duas|2', 0)]),
            ('LLM', 'É o sal: um tempero sorteado a cada vez, guardado dentro do próprio hash.', []),
            ('LLM', 'No login, a API mói de novo, com o mesmo sal, e compara. Bateu? Senha certa.', [('confere', 'bateu', 0)]),
            ('LLM', 'Esse é o bê cripte: a API confere a senha sem nunca saber qual é.', [('tituloHash', None, .5)]),
        ],
        'tiros': lambda E: [[0, *ZONA['geral']], [3.2, *ZONA['hash']], [E['tituloHash'] + 1.8, *ZONA['geral']]],
        'fim': ('Hash <em>na mão</em>', 'A senha que ninguém sabe · Prof. Kelson · Programa AI'),
    },
    'cracha': {
        'cenario': 'grafica', 'nome': 'O crachá por dentro', 'ev': ['typeJwt', 'tituloJwt'],
        'falas': [
            ('LLM', 'Peça três: o crachá. A senha conferiu, e a máquina imprime um jota dábliu tê.', [('typeJwt', None, 0), ('maquina', 'maquina', 0), ('cracha', 'imprime', 0)]),
            ('LIA', 'Três partes: cabeçalho, dados e assinatura.', [('partes', 'tres', 0)]),
            ('LLM', 'Os dados não são segredo. Qualquer pessoa lê o e-mail, o cargo e a validade.', [('le', 'qualquer', 0)]),
            ('BETO', 'Então eu troco vendedor por admin, e pronto!', [('rasura', 'troco', 0)]),
            ('LLM', 'O selo foi feito com um segredo que só a API conhece. Mudou uma letra, o selo não bate.', [('selo', 'mudou', 0)]),
            ('LIA', 'Assinado não é escondido: senha nunca vai dentro do crachá!', []),
            ('LLM', 'Esse é o jota dábliu tê: qualquer um lê, ninguém altera sem o segredo.', [('tituloJwt', None, .5)]),
        ],
        'tiros': lambda E: [[0, *ZONA['geral']], [3.2, *ZONA['jwt']], [E['tituloJwt'] + 1.8, *ZONA['geral']]],
        'fim': ('JWT <em>na mão</em>', 'Qualquer um lê, ninguém altera · Prof. Kelson · Programa AI'),
    },
    'cargos': {
        'cenario': 'rh', 'nome': 'Cargos e o crachá antigo', 'ev': ['caio', 'tituloRegras'],
        'falas': [
            ('LLM', 'Peça cinco: o quadro de regras. O cargo vai impresso no crachá, e cada porta tem a sua regra.', [('typeRegras', None, .3), ('quadro', 'quadro', 0)]),
            ('BETO', 'Meu crachá é verdadeiro! Por que não posso apagar o produto?', [('caio', 'verdadeiro', 0), ('barrado403', 'apagar', 0)]),
            ('LIA', 'A API sabe quem você é. Quem não deixa é o cargo: quatro zero três.', []),
            ('LLM', 'E se a Marina promover o Beto agora, no banco?', [('promove', 'promov', 0)]),
            ('BETO', 'Virei administrador! Tenta de novo... quatro zero três?', [('antigo', 'tenta', 0)]),
            ('LLM', 'O crachá antigo ainda diz vendedor. Novo login, crachá novo.', [('novo', 'novo', 0)]),
            ('LLM', 'Esse é o quadro de regras: autorização. O que você pode?', [('tituloRegras', None, .5)]),
            ('LIA', 'Promoveu ou tirou acesso? Só vale no próximo crachá. Anotado, professor Kelson!', []),
        ],
        'tiros': lambda E: [[0, *ZONA['geral']], [3.2, *ZONA['regras']], [E['tituloRegras'] + 1.8, *ZONA['geral']]],
        'fim': ('Cargos <em>na mão</em>', 'Cargo novo, crachá novo · Prof. Kelson · Programa AI'),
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
    """Marimba leve em Sol maior, 112 bpm (prima das trilhas do SOLID e do Cap 13b)."""
    rng = np.random.default_rng(seed); beat = 60 / 112; n_total = int(total * SR); mus = np.zeros(n_total)
    acordes = [[67, 71, 74], [64, 67, 71], [72, 76, 79], [62, 66, 69]]; padrao = [0, 2, 1, 2, 0, 1, 2, 1]; b = 0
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
    grava(sfx / 'sino.mp3', soma(nota(hz(88), 1.2, .5, (1, .5, .3, .15)) * .4, nota(hz(95), 1.0, .4, (1, .3)) * .2))
    moer = rng.normal(0, 1, int(1.1 * SR)) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * np.arange(int(1.1 * SR)) / SR) ** 2)
    grava(sfx / 'moer.mp3', moer * env(len(moer), .05, .6) * .35)
    impr = np.zeros(int(1.0 * SR))
    for i in range(10):
        o = int(i * .085 * SR); x = nota(hz(60 + (i % 2) * 7), .06, .02, (1, .5)) * .25; impr[o:o + len(x)] += x
    grava(sfx / 'imprime.mp3', impr)
    dig = np.zeros(int(2.2 * SR))
    for i in range(24):
        o = int(i * .09 * SR); dig[o:o + len(tk)] += tk * (.8 + .2 * (i % 3 == 0))
    grava(sfx / 'digita.mp3', dig * .6)


def dur(arq):
    return round(float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(arq)],
                                      capture_output=True, text=True).stdout), 3)


SOM = {'abre': 'pop', 'pedido': 'whoosh', 'some': 'erro', 'recepcao': 'pop', 'registro': 'snap', 'tituloRecep': 'ding',
       'senhaTexto': 'erro', 'moedor': 'pop', 'hash': 'moer', 'hash2': 'moer', 'confere': 'sino', 'tituloHash': 'ding',
       'maquina': 'pop', 'cracha': 'imprime', 'partes': 'pop', 'le': 'whoosh', 'rasura': 'snap', 'selo': 'sino', 'tituloJwt': 'ding',
       'catraca': 'pop', 'passa': 'sino', 'falso': 'whoosh', 'placa401': 'erro', 'tituloCatraca': 'ding',
       'caio': 'whoosh', 'quadro': 'pop', 'barrado403': 'boom', 'promove': 'snap', 'antigo': 'erro', 'novo': 'imprime',
       'tituloRegras': 'ding', 'final': 'tada', 'carimbo': 'pop', 'fim': 'whoosh'}
DESTAQUE = {'autenticacao', 'autorizacao', 'recepcao', 'senha', 'hash', 'hashes', 'moedor', 'sal', 'bcrypt', 'cracha', 'jwt', 'selo',
            'segredo', 'assinatura', 'cabecalho', 'dados', 'catraca', '401', '403', 'cargo', 'regras', 'admin', 'administrador',
            'vendedor', 'agente', 'kelson', 'programa', 'login', 'caio123', 'validade', 'rasura', 'novo', 'antigo', 'cap', '13', '10', 'gestorpro'}


def legenda_palavras(texto):
    for falado, escrito in LEGENDA:
        texto = re.sub(re.escape(falado), escrito, texto, flags=re.I)
    return texto.replace('...', '…').split()


def montar():
    efeitos()
    sfx_dur = {p.stem: dur(p) for p in (AQUI / 'assets/sfx').glob('*.mp3')}
    (AQUI / 'assets/digita.js').write_text('window.DIGITA = ' + json.dumps(DIGITA, ensure_ascii=False) + ';\n'
                                           'window.TITULO_EDITOR = ' + json.dumps(TITULO_EDITOR, ensure_ascii=False) + ';\n'
                                           'window.SEGURA = ' + json.dumps(SEGURA) + ';\n')
    for n_ep, nome in enumerate(escolhidos()):
        v = VIDEOS[nome]; d = pasta(nome)
        if ENSAIO:
            man, pal = {}, {}
            for i, (_, texto, _) in enumerate(v['falas'], 1):
                k = f'C{i:02d}'; dd = round(len(texto) * .068 + .3, 3); ws = texto.split()
                man[k] = [{'duration': dd, 'file': ''}]
                pal[k] = [[w, round(j * (dd - .3) / max(1, len(ws)), 3)] for j, w in enumerate(ws)]
        else:
            man = json.loads((d / 'voz/audio/manifest.js').read_text().split('=', 1)[1].strip().rstrip(';'))
            pal = json.loads((d / 'voz/palavras.json').read_text())
        i0, i1 = ORDEM_EV.index(v['ev'][0]), ORDEM_EV.index(v['ev'][1])
        EV = {e: (-100.0 if i < i0 else 1e9) for i, e in enumerate(ORDEM_EV)}
        marcados = set()
        linhas, t = {}, .8
        for i, (papel, texto, evs) in enumerate(v['falas'], 1):
            k = f'C{i:02d}'; clip = man[k][0]; ouv = pal[k]
            escritas = legenda_palavras(texto); H = len(ouv)
            palavras = [[w, round(t + (ouv[round(j * (H - 1) / max(1, len(escritas) - 1))][1] if H else 0), 3)] for j, w in enumerate(escritas)]
            linhas[k] = {'s': round(t, 3), 'd': round(clip['duration'], 3), 'file': clip['file'], 'role': papel, 'w': palavras}
            for ev, prefixo, atraso in evs:
                base = 0.0
                if prefixo is not None:
                    achou = [w[1] for w in ouv if any(norm(w[0]).startswith(norm(x)) for x in prefixo.split('|'))]
                    base = achou[0] if achou else 0.0
                    if not achou:
                        print(f'  aviso: {nome} {k} não ouviu "{prefixo}"; uso o início da fala')
                EV[ev] = round(t + base + atraso, 3); marcados.add(ev)
            pausa = 1.1 if texto.startswith(('Esse é', 'Essa é')) else .4
            t += clip['duration'] + pausa
        # eventos obrigatórios que nenhuma fala marcou acontecem logo depois do anterior; opcionais não acontecem
        ult = 0.0
        for e in ORDEM_EV[i0:i1 + 1]:
            if e not in marcados and e in OPCIONAIS:
                EV[e] = 1e9; continue
            if e not in marcados and e not in ('final', 'carimbo', 'fim'):
                EV[e] = round(ult + .3, 3)
            if EV[e] not in (-100.0, 1e9):
                ult = EV[e]
        if EV['fim'] in (-100.0, 1e9) or nome != 'principal':
            EV['fim'] = round(t + .2, 3)
        TOTAL = round(max(EV['fim'] + 3.2, t + 1.2), 2)
        if nome != 'principal':
            EV['carimbo'] = 1e9; EV['final'] = 1e9
        for L in linhas.values():
            for p in L['w']:
                p.append(1 if norm(p[0]) in DESTAQUE else 0)
        timings = {'total': TOTAL, 'ev': EV, 'linhas': linhas, 'tiros': v['tiros'](EV), 'cenario': v['cenario'], 'titulos': v.get('titulos', {}),
                   'fim': {'h1': v['fim'][0], 'p': v['fim'][1]}}
        a = d / 'assets'; a.mkdir(exist_ok=True)
        if nome != 'principal':
            for item in ['vendor', 'fonts', 'sfx', 'scene.js', 'hud.css', 'logo-full.svg', 'digita.js']:
                alvo = a / item
                if not alvo.exists() and not alvo.is_symlink():
                    alvo.symlink_to(Path('../../video-portaria/assets') / item)
        (a / 'voz').mkdir(exist_ok=True)
        for f in (d / 'voz/audio').glob('*.mp3') if (d / 'voz/audio').exists() else []:
            shutil.copy2(f, a / 'voz' / f.name)
        (a / 'timings.js').write_text('// Gerado por video-portaria/scripts/gerar.py. Fonte única de tempo da cena, da legenda e dos efeitos.\n'
                                      f'window.T = {json.dumps(timings, ensure_ascii=False)};\n')
        grava(a / 'trilha.mp3', trilha(TOTAL, 70 + n_ep))
        SFX = [(som, EV[e], .7) for e, som in SOM.items() if -1 < EV[e] < TOTAL]
        SFX += [('digita', EV[e] + .15, .35) for e in DIGITA if -1 < EV[e] < TOTAL]
        tags = [f'<audio id="trilha" src="assets/trilha.mp3" data-start="0" data-duration="{TOTAL}" data-track-index="9" data-volume="0.28"></audio>']
        for k, L in linhas.items():
            if ENSAIO: continue
            tags.append(f'<audio id="voz-{k}" src="assets/voz/{L["file"]}" data-start="{L["s"]}" data-duration="{L["d"]}" data-track-index="8"></audio>')
        livre = {}
        for i, (n, tt, vol) in enumerate(sorted(SFX, key=lambda x: x[1])):
            tt = round(max(0, tt), 3); faixa = next(f for f in range(7, 0, -1) if livre.get(f, -1) <= tt)
            livre[faixa] = tt + sfx_dur[n] + .01
            tags.append(f'<audio id="sfx-{i:03d}" src="assets/sfx/{n}.mp3" data-start="{tt}" data-duration="{sfx_dur[n]}" data-track-index="{faixa}" data-volume="{vol}"></audio>')
        (d / 'index.html').write_text(pagina(1920, 1080, 'h', TOTAL, v['nome'], '\n'.join(tags)))
        if d != AQUI:
            shutil.copy2(AQUI / 'hyperframes.json', d / 'hyperframes.json')
        (d / 'package.json').write_text(json.dumps({'name': f'cap14-{nome}', 'private': True, 'type': 'module', 'scripts': {
            'check': f'npx --yes {HF} check', 'render': f'npx --yes {HF} render'}}, indent=2) + '\n')
        (d / 'meta.json').write_text(json.dumps({'id': f'cap14-{nome}', 'name': f'cap14-{nome}'}) + '\n')
        (d / '.gitignore').write_text('renders/\n.hyperframes/\nvoz/audio/*.mp3\n')
        print(f'{nome}: {TOTAL} s, {len(SFX)} efeitos, eventos: ' + ', '.join(f'{e}={EV[e]}' for e in ORDEM_EV if -1 < EV[e] < 1e8))


def pagina(W, H, classe, total, nome, audios):
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width={W}, height={H}" />
<title>{nome} · Cap 14 · Programa AI</title>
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
  <div id="pecas">PEÇAS <b id="pecas-n">0/5</b></div>
  <div id="titulo-peca"><span id="titulo-letra"></span><span id="titulo-nome"></span></div>
  <div id="legenda"><span id="palavra"></span></div>
  <div id="carimbo">CONFERIDO<small>PROF. KELSON · PROGRAMA AI</small></div>
  <div id="fim"><img src="assets/logo-full.svg" alt="Programa AI" /><h1>A API <em>com portaria</em></h1><p>Cap 14 · Prof. Kelson · Programa AI</p></div>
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
