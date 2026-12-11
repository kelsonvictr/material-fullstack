#!/usr/bin/env python3
"""Vídeos do Cap 15: "A API sai de casa, peça por peça" e três vinhetas, no motor do Cap 13b (mesmo pipeline do Cap 14).

Uso (de qualquer pasta):
  python3 tooling/cap15/video-mudanca/scripts/gerar.py roteiros          # voz/roteiro.json de cada vídeo + custo
  python3 tooling/cap15/video-mudanca/scripts/gerar.py vozes [nome...]    # vozes ElevenLabs + tempo de cada palavra
  python3 tooling/cap15/video-mudanca/scripts/gerar.py montar [nome...]   # scene.js, timings, trilha, efeitos e index.html
  (--ensaio em montar: sem vozes, durações estimadas pelo texto, para conferir a cena antes de pagar)

O principal mora em tooling/cap15/video-mudanca/; cada vinheta é um projeto irmão em tooling/cap15/vinheta-<nome>/,
com a cena (scene.js, hud.css, vendor, fontes, efeitos) por link simbólico. O assets/scene.js é GERADO: cabeçalho do
motor do Cap 13b (linhas 4–183 do scene.js dele: renderer, sala, fábrica de peças) + scripts/cena-cap15.js.

Eventos: só acontece o que uma fala marca. Na vinheta, os eventos de montagem anteriores ao trecho dela (ou listados
em 'pre') ficam no passado (-100 s: a peça já está montada); os demais ficam no futuro (1e9 s). Os de SO_MARCADO
nunca vão para o passado sozinhos. A voz fala o texto escrito; a legenda troca o que é falado por extenso pela
grafia de código (LEGENDA). O build do capítulo importa VIDEOS e LEGENDA para gerar a transcrição.
"""
from pathlib import Path
import json, re, shutil, subprocess, sys, unicodedata, wave
import numpy as np

AQUI = Path(__file__).resolve().parents[1]
RAIZ = AQUI.parent
MOTOR = RAIZ.parent / 'cap13b/video-api-pecas/assets/scene.js'
SKILL = Path.home() / '.claude/skills/video-8bit-didatico'
HF = 'hyperframes@0.8.222'
ENSAIO = '--ensaio' in sys.argv  # monta sem vozes (durações estimadas pelo texto), para conferir a cena antes de pagar
if ENSAIO:
    sys.argv.remove('--ensaio')

ORDEM_EV = ['abre', 'fecha', 'visita',
            'typeCaixa', 'caixa', 'entra', 'lacra', 'tituloCaixa',
            'typePlanta', 'planta', 'sala', 'hora', 'porteiro', 'barra', 'tituloSala', 'desmonta',
            'typeCompose', 'mora', 'armario', 'troca', 'tituloCompose',
            'typeEsteira', 'esteira', 'cofre', 'push', 'empacota', 'chave', 'leva', 'bate', 'resp401', 'tituloEsteira',
            'typeVitrine', 'vitrine', 'repassa', 'tituloVitrine',
            'final', 'celular', 'carimbo', 'fim']
SO_MARCADO = {'fecha', 'visita', 'hora', 'barra', 'desmonta', 'troca', 'chave', 'bate',
              'typeCaixa', 'typePlanta', 'typeCompose', 'typeEsteira', 'typeVitrine'}

# O que o "agente" escreve no editor: trechos reais de tooling/cap15/api-referencia e web-referencia.
# Nenhuma linha tem seta: nada de "->" para a fonte desenhar.
DIGITA = {
    'typeCaixa': 'FROM eclipse-temurin:21-jre-alpine\nCOPY --from=build /app/target/*.jar app.jar\nENTRYPOINT ["java", "-jar", "app.jar"]',
    'typePlanta': 'Servidor:\n  Type: AWS::EC2::Instance\n  Properties:\n    InstanceType: t3.small',
    'typeCompose': 'services:\n  db:\n    image: postgres:17\n  api:\n    image: gestorpro-api',
    'typeEsteira': 'name: Deploy na EC2\non:\n  push:\n    branches: [main]',
    'typeVitrine': '{ "source": "/api/(.*)",\n  "destination": "http://IP_DO_SERVIDOR:8080/$1" }',
}
TITULO_EDITOR = {
    'typeCaixa': 'Dockerfile · o agente escreveu', 'typePlanta': 'infra.yaml · o agente escreveu',
    'typeCompose': 'compose.yaml · o agente escreveu', 'typeEsteira': 'deploy.yml · o agente escreveu',
    'typeVitrine': 'vercel.json · o agente escreveu',
}
SEGURA = {'typeVitrine': 3.4}

# O que a voz fala por extenso -> como a legenda (e a transcrição do capítulo) escreve.
LEGENDA = [
    ('ê cê dois', 'EC2'), ('quatro zero um', '401'), ('ésse ésse agá', 'SSH'), ('á dábliu ésse', 'AWS'),
    ('compouse', 'compose'), ('guit push', 'git push'), ('vinte e quatro horas', '24 horas'), ('vinte e dois', '22'), ('oitenta oitenta', '8080'),
    ('barra api', '/api'), ('Gestor Pro', 'GestorPRO'), ('Programa Aí', 'Programa AI'), ('Cap catorze', 'Cap 14'),
]

ZONA = {  # câmera de cada peça: alvo, distância, direção
    'mesa': ('mesa', 0, None), 'casa': ([-3.3, 1.2, -.9], 10, None), 'caixa': ([-2.8, 1.1, -.5], 9, None),
    'sala': ([1.3, 1.5, -.5], 13, [.42, .82, 1]), 'mora': ([2.5, 1.4, -1.1], 10.5, [.42, .82, 1]),
    'esteira': ([-.2, 1.2, .2], 14.5, None), 'vitrine': ([2.6, 1.0, 1.3], 13.5, [.5, .85, 1]), 'celular': ([1.9, 1.3, 2.3], 9.5, [.3, .7, 1]),
    'tudo': ([0, 1.3, -.2], 15.5, None), 'porta': ([1.3, 1.4, .1], 11, [.42, .82, 1]), 'fim': ([0, 1.0, -.2], 20, None),
    'geral': ([0, 3, -6], 24, [.55, .62, 1]),
}

PRINCIPAL = {
    'cenario': None, 'nome': 'A API sai de casa', 'ev': ['abre', 'fim'],
    'falas': [
        ('LLM', 'A API do Gestor Pro nasceu no seu notebook. Ele é a casa dela.', [('abre', 'api', 0)]),
        ('LLM', 'Mas fechou o notebook... e a API some. De fora, ninguém consegue visitar.', [('fecha', 'fechou', 0), ('visita', 'ninguem', 0)]),
        ('BETO', 'Então ela precisa sair de casa!', []),
        ('LLM', 'Primeiro, a caixa de mudança. Dentro vão a API e o Java que ela precisa.', [('typeCaixa', None, 0), ('caixa', 'caixa', 0), ('entra', 'dentro', 0)]),
        ('LIA', 'Lacrou! Agora ela abre igual em qualquer lugar.', [('lacra', None, 0)]),
        ('LLM', 'Essa é a imagem Docker: a caixa de mudança.', [('tituloCaixa', None, .5)]),
        ('LLM', 'Agora, o destino. Você entrega a planta, e a á dábliu ésse monta uma sala alugada, ligada vinte e quatro horas.', [('typePlanta', None, 0), ('planta', 'planta', 0), ('sala', 'sala', 0)]),
        ('LLM', 'Na entrada fica o porteiro. Só entra quem vem pelas portas da lista.', [('porteiro', 'porteiro', 0)]),
        ('BETO', 'Tentei a porta do banco... e fui barrado!', [('barra', 'porta', 0)]),
        ('LLM', 'Essa é a ê cê dois: a sala alugada, com porteiro.', [('tituloSala', None, .5)]),
        ('LLM', 'A caixa chega na sala. E a API não mora sozinha: o Postgres mora junto.', [('typeCompose', None, 0), ('mora', 'chega', 0)]),
        ('LIA', 'Os dados ficam no armário. Trocou a caixa da API? O armário continua lá.', [('armario', 'dados', 0), ('troca', 'trocou', 0)]),
        ('LLM', 'Esse é o compouse: quem mora junto na sala.', [('tituloCompose', None, .5)]),
        ('LLM', 'Mas ninguém carrega caixa na mão: existe a esteira.', [('typeEsteira', None, 0), ('esteira', 'esteira', 0)]),
        ('LLM', 'A cada guit push, ela empacota a caixa nova, leva até a sala e liga.', [('push', 'push|pux|bush', 0), ('empacota', 'empacota', 0), ('leva', 'leva', 0)]),
        ('LIA', 'E a chave da sala fica guardada no cofre da esteira.', [('cofre', None, 0)]),
        ('LLM', 'Essa é a esteira: o GitHub Actions.', [('tituloEsteira', None, .5)]),
        ('LLM', 'Falta o front. Ele mora na vitrine, na rua, com cadeado.', [('typeVitrine', None, 0), ('vitrine', 'vitrine', 0)]),
        ('LLM', 'Pedido que começa com barra api, a vitrine repassa para a sala.', [('repassa', 'repassa', 0)]),
        ('LLM', 'Essa é a Vercel: a vitrine.', [('tituloVitrine', None, .5)]),
        ('LLM', 'Parabéns! Cinco peças, e o sistema abre no celular, de qualquer lugar.', [('final', None, 0), ('celular', 'celular', 0)]),
        ('LIA', 'E quem carregou as caixas foi o agente. A gente entendeu, pediu e conferiu. O professor Kelson aprovou!', [('carimbo', 'professor', 0)]),
        ('LLM', 'Na Programa Aí, a API sai de casa, peça por peça.', [('fim', 'programa', 0)]),
    ],
    'tiros': lambda E: [[0, *ZONA['mesa']], [E['abre'] - .5, *ZONA['casa']], [E['caixa'] - .6, *ZONA['caixa']], [E['planta'] - .3, *ZONA['sala']],
                        [E['mora'] - .2, *ZONA['mora']], [E['esteira'] - .5, *ZONA['esteira']], [E['vitrine'] - .5, *ZONA['vitrine']],
                        [E['final'] - .2, *ZONA['fim']], [E['celular'] - .4, *ZONA['celular']], [E['carimbo'] - .8, *ZONA['fim']]],
    'fim': ('A API <em>saiu de casa</em>', 'Cap 15 · Prof. Kelson · Programa AI'),
}

VINHETAS = {
    'nuvem': {
        'cenario': 'ceu', 'nome': 'O que é a nuvem', 'ev': ['fecha', 'desmonta'],
        'falas': [
            ('LLM', 'O que é a nuvem? Hoje, a sua API mora em casa: no notebook.', []),
            ('BETO', 'Fechei o notebook para ir embora... e a API sumiu!', [('fecha', 'notebook', 0)]),
            ('LLM', 'A nuvem é uma sala alugada num prédio da á dábliu ésse, ligada vinte e quatro horas.', [('typePlanta', None, 0), ('planta', None, .3), ('sala', 'sala', 0)]),
            ('LIA', 'E paga por hora de uso. A aula inteira custa centavos!', [('hora', 'hora', 0)]),
            ('LLM', 'Na entrada, o porteiro só deixa passar pelas portas da lista: a vinte e dois, da manutenção, e a oitenta oitenta, da API.', [('porteiro', 'porteiro', 0)]),
            ('BETO', 'E a porta do banco?', [('barra', None, 0)]),
            ('LIA', 'Não está na lista. Barrado!', []),
            ('LLM', 'Essa é a ê cê dois: a sala alugada na nuvem.', [('tituloSala', None, .5)]),
            ('LIA', 'Acabou a aula? Apagou a planta, a á dábliu ésse desmonta tudo e você para de pagar. Anotado, professor Kelson!', [('desmonta', 'desmonta', 0)]),
        ],
        'tiros': lambda E: [[0, *ZONA['geral']], [2.6, *ZONA['casa']], [E['planta'] - .3, *ZONA['mora']], [E['porteiro'] - .4, *ZONA['sala']], [E['tituloSala'] + 3.4, *ZONA['tudo']]],
        'fim': ('A <em>nuvem</em>', 'Uma sala alugada, ligada 24 horas · Prof. Kelson · Programa AI'),
        'titulos': {'tituloSala': ['EC2', 'A SALA ALUGADA NA NUVEM']},
    },
    'caixa': {
        'cenario': 'deposito', 'nome': 'A caixa de mudança', 'ev': ['typeCaixa', 'tituloCompose'], 'pre': ['planta', 'sala'],
        'falas': [
            ('BETO', 'Na minha máquina funciona!', []),
            ('LIA', 'E na máquina dos outros, Beto? Falta o Java, falta a versão certa...', []),
            ('LLM', 'Por isso existe a caixa de mudança. Dentro vão a API e o Java que ela precisa.', [('typeCaixa', None, 0), ('caixa', 'caixa', 0), ('entra', 'dentro', 0)]),
            ('LLM', 'O Dockerfile é a lista do que vai na caixa. Lacrou? Ela abre igual em qualquer lugar.', [('lacra', 'lacr', 0)]),
            ('LLM', 'Essa é a imagem Docker: a caixa lacrada.', [('tituloCaixa', None, .5)]),
            ('LLM', 'Na sala alugada, o compouse diz quem mora junto: a API e o Postgres.', [('typeCompose', None, 0), ('mora', 'sala', 0)]),
            ('LIA', 'E o volume é o armário. Trocou a caixa da API? O armário com os dados fica.', [('armario', 'volume', 0), ('troca', 'trocou', 0)]),
            ('LLM', 'Esse é o compouse: quem mora junto na sala.', [('tituloCompose', None, .5)]),
            ('BETO', 'Agora funciona em qualquer máquina. Anotado, professor Kelson!', []),
        ],
        'tiros': lambda E: [[0, *ZONA['geral']], [2.6, *ZONA['casa']], [E['caixa'] - .6, *ZONA['caixa']], [E['mora'] - .4, *ZONA['mora']], [E['armario'] - .3, *ZONA['mora']],
                            [E['tituloCompose'] + 3.4, *ZONA['tudo']]],
        'fim': ('A <em>caixa</em> de mudança', 'Abre igual em qualquer lugar · Prof. Kelson · Programa AI'),
        'titulos': {'tituloCaixa': ['DOCKER', 'A CAIXA LACRADA']},
    },
    'esteira': {
        'cenario': 'galpao', 'nome': 'A esteira', 'ev': ['typeEsteira', 'tituloEsteira'],
        'falas': [
            ('LLM', 'Peça quatro: a esteira. Tudo começa com um guit push.', [('typeEsteira', None, .2), ('esteira', 'esteira', 0), ('push', 'push|pux|bush', 0)]),
            ('LLM', 'O GitHub Actions pega o código e empacota uma caixa nova.', [('empacota', 'empacota', 0)]),
            ('BETO', 'E como a caixa entra na sala? Tem porteiro!', []),
            ('LIA', 'No cofre da esteira fica a chave da sala. Ela entra pela porta vinte e dois: é o ésse ésse agá.', [('cofre', 'cofre', 0), ('chave', 'entra', 0)]),
            ('LLM', 'A esteira leva a caixa, troca a antiga e liga a API.', [('leva', 'leva', 0)]),
            ('LLM', 'No fim, ela bate na porta oitenta oitenta. Respondeu quatro zero um?', [('bate', 'bate', 0), ('resp401', 'respond', 0)]),
            ('LIA', 'Então a API está no ar, e trancada! É o crachá do Cap catorze.', []),
            ('LLM', 'Essa é a esteira: do guit push ao ar, sem ninguém carregar caixa.', [('tituloEsteira', None, .5)]),
        ],
        'tiros': lambda E: [[0, *ZONA['geral']], [2.6, *ZONA['esteira']], [E['cofre'] - .5, *ZONA['tudo']], [E['leva'] - .4, *ZONA['esteira']],
                            [E['bate'] - .3, *ZONA['porta']], [E['tituloEsteira'] + 3.4, *ZONA['tudo']]],
        'fim': ('A <em>esteira</em>', 'Do git push ao ar · Prof. Kelson · Programa AI'),
        'titulos': {'tituloEsteira': ['ACTIONS', 'A ESTEIRA: DO PUSH AO AR']},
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


SOM = {'abre': 'pop', 'fecha': 'erro', 'visita': 'whoosh', 'caixa': 'pop', 'entra': 'whoosh', 'lacra': 'snap', 'tituloCaixa': 'ding',
       'planta': 'whoosh', 'sala': 'boom', 'hora': 'sino', 'porteiro': 'pop', 'barra': 'erro', 'tituloSala': 'ding', 'desmonta': 'whoosh',
       'mora': 'whoosh', 'armario': 'pop', 'troca': 'snap', 'tituloCompose': 'ding',
       'esteira': 'pop', 'cofre': 'pop', 'push': 'whoosh', 'empacota': 'snap', 'chave': 'sino', 'leva': 'moer', 'resp401': 'sino',
       'tituloEsteira': 'ding', 'vitrine': 'pop', 'repassa': 'whoosh', 'tituloVitrine': 'ding',
       'final': 'tada', 'celular': 'sino', 'carimbo': 'pop', 'fim': 'whoosh'}
DESTAQUE = {'api', 'notebook', 'casa', 'caixa', 'docker', 'dockerfile', 'java', 'lacrou', 'planta', 'aws', 'sala', 'ec2', 'porteiro',
            'lista', '22', '8080', 'banco', 'compose', 'postgres', 'armario', 'volume', 'dados', 'esteira', 'git', 'push', 'github',
            'actions', 'cofre', 'chave', 'ssh', '401', 'vitrine', 'vercel', 'celular', 'agente', 'kelson', 'programa', 'nuvem',
            'hora', 'centavos', '24', 'barrado', 'gestorpro', 'cap', '14'}


def legenda_palavras(texto):
    for falado, escrito in LEGENDA:
        texto = re.sub(re.escape(falado), escrito, texto, flags=re.I)
    return texto.replace('...', '…').split()


def cena():
    """assets/scene.js = cabeçalho do motor do Cap 13b (linhas 4–183) + scripts/cena-cap15.js."""
    motor = MOTOR.read_text().split('\n')[3:183]
    assert motor[0].startswith('import * as THREE') and 'tapete' in motor[-2] + motor[-1], 'o scene.js do Cap 13b mudou: confira o recorte'
    motor = '\n'.join(motor).replace("trocaQuadro('Cap 13 · DTO e validação · Prof. Kelson');", "trocaQuadro('Cap 15 · Deploy na nuvem · Prof. Kelson');")
    assert 'Cap 15' in motor
    (AQUI / 'assets/scene.js').write_text(
        '// A API sai de casa · Cap 15 · Programa AI\n'
        '// GERADO por scripts/gerar.py: motor do Cap 13b (renderer, sala, fábrica de peças) + scripts/cena-cap15.js. Edite a fonte.\n'
        '// Tudo é função do tempo t (hf-seek).\n' + motor + '\n' + (AQUI / 'scripts/cena-cap15.js').read_text())


def montar():
    cena()
    efeitos()
    sfx_dur = {p.stem: dur(p) for p in (AQUI / 'assets/sfx').glob('*.mp3')}
    (AQUI / 'assets/digita.js').write_text('window.DIGITA = ' + json.dumps(DIGITA, ensure_ascii=False) + ';\n'
                                           'window.TITULO_EDITOR = ' + json.dumps(TITULO_EDITOR, ensure_ascii=False) + ';\n'
                                           'window.SEGURA = ' + json.dumps(SEGURA) + ';\n')
    for nome in escolhidos():
        n_ep = list(VIDEOS).index(nome)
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
        i0 = ORDEM_EV.index(v['ev'][0])
        EV = {e: (-100.0 if (i < i0 or e in v.get('pre', [])) and e not in SO_MARCADO else 1e9) for i, e in enumerate(ORDEM_EV)}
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
                EV[ev] = round(t + base + atraso, 3)
            pausa = 1.1 if texto.startswith(('Esse é', 'Essa é')) else .4
            t += clip['duration'] + pausa
        if nome != 'principal':
            EV['final'] = EV['carimbo'] = 1e9; EV['fim'] = round(t + .2, 3)
        TOTAL = round(max(EV['fim'] + 3.2, t + 1.2), 2)
        for L in linhas.values():
            for p in L['w']:
                p.append(1 if norm(p[0]) in DESTAQUE else 0)
        timings = {'total': TOTAL, 'ev': EV, 'linhas': linhas, 'tiros': v['tiros'](EV), 'cenario': v['cenario'], 'titulos': v.get('titulos', {}),
                   'fim': {'h1': v['fim'][0], 'p': v['fim'][1]}}
        a = d / 'assets'; a.mkdir(parents=True, exist_ok=True)
        if nome != 'principal':
            for item in ['vendor', 'fonts', 'sfx', 'scene.js', 'hud.css', 'logo-full.svg', 'digita.js']:
                alvo = a / item
                if not alvo.exists() and not alvo.is_symlink():
                    alvo.symlink_to(Path('../../video-mudanca/assets') / item)
        (a / 'voz').mkdir(exist_ok=True)
        if not ENSAIO:
            usados = {L['file'] for L in linhas.values()}
            for f in (a / 'voz').glob('*.mp3'):
                if f.name not in usados: f.unlink()
            for f in usados:
                shutil.copy2(d / 'voz/audio' / f, a / 'voz' / f)
        (a / 'timings.js').write_text('// Gerado por video-mudanca/scripts/gerar.py. Fonte única de tempo da cena, da legenda e dos efeitos.\n'
                                      f'window.T = {json.dumps(timings, ensure_ascii=False)};\n')
        grava(a / 'trilha.mp3', trilha(TOTAL, 150 + n_ep))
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
        (d / 'index.html').write_text(pagina(1920, 1080, 'h', TOTAL, v['nome'], v['fim'], '\n'.join(tags)))
        if d != AQUI:
            shutil.copy2(AQUI / 'hyperframes.json', d / 'hyperframes.json')
        (d / 'package.json').write_text(json.dumps({'name': f'cap15-{nome}', 'private': True, 'type': 'module', 'scripts': {
            'check': f'npx --yes {HF} check', 'render': f'npx --yes {HF} render'}}, indent=2) + '\n')
        (d / 'meta.json').write_text(json.dumps({'id': f'cap15-{nome}', 'name': f'cap15-{nome}'}) + '\n')
        (d / '.gitignore').write_text('renders/\n.hyperframes/\nvoz/audio/*.mp3\n')
        print(f'{nome}: {TOTAL} s, {len(SFX)} efeitos, eventos: ' + ', '.join(f'{e}={EV[e]}' for e in ORDEM_EV if -1 < EV[e] < 1e8))


def pagina(W, H, classe, total, nome, fim, audios):
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width={W}, height={H}" />
<title>{nome} · Cap 15 · Programa AI</title>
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
  <div id="editor"><div class="barra"><i></i><i></i><i></i><span id="editor-titulo" data-layout-ignore>Editor</span></div><div id="editor-texto"></div></div>
  <div id="pecas">PEÇAS <b id="pecas-n">0/5</b></div>
  <div id="titulo-peca"><span id="titulo-letra"></span><span id="titulo-nome"></span></div>
  <div id="legenda"><span id="palavra"></span></div>
  <div id="carimbo">CONFERIDO<small>PROF. KELSON · PROGRAMA AI</small></div>
  <div id="fim"><img src="assets/logo-full.svg" alt="Programa AI" /><h1>{fim[0]}</h1><p>{fim[1]}</p></div>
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
