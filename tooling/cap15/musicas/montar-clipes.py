#!/usr/bin/env python3
"""Clipes musicais do Ukelson no Cap 15: motor + cena-musico + rodapé num projeto HyperFrames, com a música e a letra no tempo.
Mesmo montador da Aula 03 da turma 07 (ClassContent, tooling/videos/scripts/montar-clipe.py); a base está copiada em base/.
Lê musicas.json (blocos com tempo exato) e palavras/<musica>.json (whisper com --word_timestamps True).
Uso: python3 tooling/cap15/musicas/montar-clipes.py [montar|render] [clipe ...]
  montar: cria clipes/<nome>/ (projeto HyperFrames)      render: renderiza e publica em capitulos/15-deploy-aws-vercel/video/"""
import json, shutil, subprocess, pathlib, re, sys
AQUI = pathlib.Path(__file__).resolve().parent; BASE = AQUI / 'base'; PALAVRAS = AQUI / 'palavras'
DEST = AQUI.parents[2] / 'capitulos/15-deploy-aws-vercel/video'
HF = ['npx', '--yes', 'hyperframes@0.8.222']
KW = re.compile(r'caixa|sala|nuvem|esteira|vitrine|push|planta|porteiro|22|8080|chave|cofre|401|ar\b|trancada|stack|lacrou|igual|encaixota|aluga|publica|entregou|relógio|imagem|dockerfile', re.I)
AMB = {'mudanca': {'fundo': '#dbe7fb', 'parede': '#e9f0fc', 'paredeEsq': '#d9e4f8', 'tapete': '#3d9bf0'},
       'caixa': {'fundo': '#f6e7c8', 'parede': '#f8efd9', 'paredeEsq': '#f1e3c4', 'tapete': '#ff9f43'},
       'porteiro': {'fundo': '#e7dcf2', 'parede': '#f1eaf7', 'paredeEsq': '#e9dff3', 'tapete': '#8e6cf0'},
       'esteira': {'fundo': '#d9f0ea', 'parede': '#e8f6f2', 'paredeEsq': '#d7eee7', 'tapete': '#3fc4ad'},
       'sala': {'fundo': '#f9dde3', 'parede': '#fbeaee', 'paredeEsq': '#f6d9e0', 'tapete': '#f37ea8'}}
SPEC = json.loads((AQUI / 'musicas.json').read_text())


def montar(musica, c):
    chave = musica.split('-')[-1]; nome = 'clipe-' + chave
    mp3 = AQUI / 'final' / (musica + '.mp3')
    dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(mp3)], capture_output=True, text=True).stdout)
    ws = [w for s in json.load(open(PALAVRAS / (musica + '.json')))['segments'] for w in s['words']]
    linhas, junto, n, avisos = {}, None, 0, []
    for b in c['blocos']:
        if b['tipo'] == 'intro': continue
        if b['tipo'] == 'junto': junto = {'s': b['s'], 'e': b['e'] - .2, 'texto': b['linhas'][0]}; continue
        toks = [t for l in b['linhas'] for t in l.split()]
        ouv = [w for w in ws if b['s'] - .25 <= w['start'] < b['e'] - .1]
        if len(ouv) == len(toks): tempos = [w['start'] for w in ouv]
        else:                                   # o whisper ouviu outra contagem: espalha por igual no trecho cantado
            a = max(b['s'] + .2, ouv[0]['start']) if ouv else b['s'] + 2.3; z = min(b['e'] - .4, ouv[-1]['end']) if ouv else b['e'] - .8
            tempos = [a + (z - a) * k / max(1, len(toks)) for k in range(len(toks))]; avisos.append(f"{b['tipo']}@{b['s']:.0f}: {len(ouv)} ouvidas x {len(toks)} escritas")
        i = 0
        for l in b['linhas']:
            k = len(l.split()); w = [[t, round(tempos[i + j], 2), 1 if KW.search(t) else 0] for j, t in enumerate(l.split())]; i += k
            prox = tempos[i] if i < len(tempos) else b['e']
            linhas[f'L{n:02d}'] = {'s': w[0][1], 'd': round(max(.5, min(prox, b['e']) - w[0][1] - .05), 2), 'w': w}; n += 1
    total = round(dur + 2.6, 2)
    ev = {'capa': 5.0, 'carimbo': 1e9, 'final': round(dur - 1.2, 2), 'fim': round(dur - .2, 2)}
    vistas = [([0, 2.6, .8], 19, [.3, .42, 1]), ([0, 3.0, .8], 12.5, [.42, .3, 1]), ([.6, 2.4, 1.0], 22, [.1, .5, 1]), ([0, 3.1, .8], 11.5, [.5, .28, 1])]
    tiros = [[round(k * junto['s'] / 4, 2), *v] for k, v in enumerate(vistas)] + [[round(junto['s'] - .6, 2), [0, 2.9, .8], 23, [.28, .5, 1]], [round(junto['e'], 2), [0, 2.8, .8], 15, [.3, .35, 1]]]
    T = {'total': total, 'bpm': 110, 'ev': ev, 'linhas': linhas, 'junto': junto, 'tiros': tiros, 'titulos': [], 'contador': {'texto': 'CAP 15 · <b>MÚSICA</b>'},
         'quadro': f"Cap 15 · {c['titulo']} · Ukelson", 'ambiente': AMB[chave], 'layout': [],
         'fim': {'h1': re.sub(r'(\S+ \S+)$', r'<em>\1</em>', c['titulo']), 'p': 'Ukelson · músico assistente do prof. Kelson · Programa AI'}}
    P = AQUI / 'clipes' / nome; (P / 'assets').mkdir(parents=True, exist_ok=True)
    shutil.copy(BASE / 'hyperframes.json', P / 'hyperframes.json')
    (P / 'package.json').write_text(json.dumps({'name': 'cap15-' + nome, 'private': True, 'type': 'module'}))
    for f in ['fonts', 'vendor']: shutil.copytree(BASE / 'assets' / f, P / 'assets' / f, dirs_exist_ok=True)
    for f in ['hud.css', 'logo-full.svg']: shutil.copy(BASE / 'assets' / f, P / 'assets' / f)
    shutil.copy(mp3, P / 'assets/musica.mp3')
    (P / 'meta.json').write_text(json.dumps({'id': 'cap15-' + nome, 'name': 'cap15-' + nome}))
    (P / 'assets/timings.js').write_text('// Gerado por montar-clipes.py.\nwindow.T = ' + json.dumps(T, ensure_ascii=False) + ';\n')
    (P / 'assets/digita.js').write_text('window.DIGITA = {}; window.TITULO_EDITOR = {}; window.TIPO_EDITOR = {}; window.VEL = {}; window.SEGURA = {};\n')
    (P / 'assets/scene.js').write_text('\n'.join((BASE / f).read_text() for f in ['motor.js', 'cena-musico.js', 'rodape.js']))
    html = re.sub(r'<audio[^\n]*\n', '', (BASE / 'index.html').read_text())
    html = re.sub(r'data-duration="[\d.]+"', f'data-duration="{total}"', html, count=1)
    html = re.sub(r'<title>.*?</title>', f"<title>{c['titulo']} · Ukelson · Programa AI</title>", html)
    html = html.replace('</div>\n<script>', f'<audio id="musica" src="assets/musica.mp3" data-start="0" data-duration="{round(dur, 2)}" data-track-index="8" data-volume="1"></audio>\n</div>\n<script>', 1)
    assert 'id="musica"' in html
    (P / 'index.html').write_text(html)
    print(nome, total, 's', len(linhas), 'linhas', '| avisos:', avisos or 'nenhum')


def render(musica):
    nome = 'clipe-' + musica.split('-')[-1]; P = AQUI / 'clipes' / nome; (P / 'renders').mkdir(exist_ok=True)
    bruto = P / 'renders/h.mp4'; DEST.mkdir(parents=True, exist_ok=True); final = DEST / f'{nome}.mp4'
    subprocess.run([*HF, 'render', str(P), '-o', str(bruto), '--quality', 'delivery', '--quiet'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(bruto), '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p',
                    '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', str(final)], check=True)
    # capa: o "canta comigo" com o refrão grande na tela
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '40', '-i', str(final), '-frames:v', '1', '-q:v', '3', str(DEST / f'{nome}-capa.jpg')], check=True)
    bruto.unlink(); print(f'ok {nome}: {final.stat().st_size // 1024} KB', flush=True)


if __name__ == '__main__':
    modo, quais = (sys.argv[1] if len(sys.argv) > 1 else 'montar'), sys.argv[2:]
    for musica, c in SPEC.items():
        if quais and 'clipe-' + musica.split('-')[-1] not in quais: continue
        montar(musica, c) if modo == 'montar' else render(musica)
    print('FIM')
