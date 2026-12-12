#!/usr/bin/env python3
"""Gera o Cap 15 (deploy: EC2 + GitHub Actions + Vercel) a partir de uma fonte única.

Entrada:  tooling/cap15/pagina.html (texto), tooling/cap15/prompts/*.md,
          tooling/cap15/api-referencia/ e tooling/cap15/web-referencia/ (resultado dos prompts, ensaiado).
Saída:    capitulos/15-deploy-aws-vercel/index.html e apoio/ (arquivos de conferência).

Marcadores aceitos no template:
  <!--CODE lang|Título-->...<!--/CODE-->   bloco livre; o conteúdo é escapado aqui
  <!--PROMPT n-->                          prompt n, lido de tooling/cap15/prompts/prompt-n-*.md
                                           (==trecho== dentro do prompt vira marca-texto; não entra na cópia)
  <!--REF caminho|a-b-->                   arquivo (ou linhas a..b) de api-referencia/
  <!--REFWEB caminho-->                    arquivo de web-referencia/
  <!--VIDEO nome-->                        player + transcrição (falas de video-mudanca/scripts/gerar.py)
  <!--MUSICA nome-->                       clipe do Ukelson + letra (tooling/cap15/musicas/musicas.json)
"""
from pathlib import Path
import os
import html, importlib.util, json, re, shutil, subprocess, zipfile, io

ROOT = Path(__file__).resolve().parents[1]


def carrega(nome, caminho):
    spec = importlib.util.spec_from_file_location(nome, caminho)
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod); return mod


b13 = carrega('build_cap13', ROOT / 'tooling/build-cap13.py')
CAP = ROOT / 'tooling/cap15'
CHAPTER = ROOT / 'capitulos/15-deploy-aws-vercel'
REF, WEB = CAP / 'api-referencia', CAP / 'web-referencia'
GERAR = CAP / 'video-mudanca/scripts/gerar.py'
BADGES = {**b13.BADGES, 'prompt': 'PROMPT', 'yaml': 'YAML', 'docker': 'Dockerfile', 'env': '.env'}

VIDEOS = {  # nome em gerar.py: (arquivo publicado, título, nota)
    'principal': ('mudanca', '🧩 A API sai de casa, peça por peça', 'As cinco peças do capítulo em sequência: a caixa, a sala alugada, quem mora junto, a esteira e a vitrine.'),
    'nuvem': ('vinheta-nuvem', '🎬 O que é a nuvem', ''),
    'caixa': ('vinheta-caixa', '🎬 A caixa de mudança', ''),
    'esteira': ('vinheta-esteira', '🎬 A esteira: do push ao ar', ''),
}
MUSICAS = {  # nome: (chamada da seção, frase antes do clipe)
    'mudanca': ('o plano inteiro em três verbos', 'Você acabou de ver o plano da mudança. Agora ele vai grudar na cabeça do jeito mais antigo que existe: cantando.'),
    'caixa': ('o fim do “na minha máquina funciona”', 'A sua API acabou de entrar na caixa. Antes de seguir, a turma inteira canta o motivo.'),
    'porteiro': ('os dois números do porteiro', 'O porteiro já está desenhado na planta. Para ninguém esquecer quais portas ele abre:'),
    'esteira': ('o erro que a gente comemora', 'O 401 apareceu no celular, pelo 4G. É o único erro do curso que merece música.'),
    'sala': ('a despedida da sala', 'Stack apagada, relógio parado. A última música do curso é sobre isso.'),
}
PAPEL = {'LLM': 'Tico', 'BETO': 'Beto', 'LIA': 'Lia'}


def hl_comentado(src):
    """YAML, Dockerfile e .env: só o comentário ganha cor; o resto fica literal."""
    saida = []
    for linha in src.split('\n'):
        m = re.match(r'^(\s*)(#.*)$', linha)
        saida.append(m.group(1) + b13.span('cm', m.group(2)) if m else b13.esc(linha))
    return '\n'.join(saida)


def colorir(lang, src):
    return hl_comentado(src) if lang in ('yaml', 'docker', 'env') else b13.highlight(lang, src)


def lang_de(caminho):
    nome = Path(caminho).name
    if nome == 'Dockerfile': return 'docker'
    if nome.startswith('.env'): return 'env'
    return {'.yaml': 'yaml', '.yml': 'yaml', '.json': 'json', '.properties': 'properties', '.js': 'js'}.get(Path(nome).suffix, 'texto')


def prompt_block(n):
    arquivo = next(CAP.glob(f'prompts/prompt-{n}-*.md'))
    texto = b13.esc(arquivo.read_text().rstrip('\n'))
    texto = re.sub(r'==(.+?)==', r'<mark>\1</mark>', texto)
    corpo = b13.bloco(f'Prompt {n} · cole no seu agente', 'PROMPT', texto, f' data-prompt="{n}"')
    return corpo.replace('<div class="code-block">', '<div class="code-block prompt-block">', 1)


def ref_block(base, caminho, faixa=None):
    arq = base / caminho
    assert arq.exists(), f'referência ausente: {arq} (o ensaio dos prompts gera esse arquivo)'
    linhas = arq.read_text().rstrip('\n').split('\n')
    titulo = caminho
    if faixa:
        a, b = (int(x) for x in faixa.split('-'))
        assert 1 <= a <= b <= len(linhas), f'{caminho}: faixa {faixa} fora do arquivo ({len(linhas)} linhas)'
        linhas = linhas[a - 1:b]; titulo = f'{caminho} · linhas {a} a {b}'
    lang = lang_de(caminho)
    return b13.bloco(titulo, BADGES[lang], colorir(lang, '\n'.join(linhas)), f' data-ref="{caminho}"')


def duracao(arq):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(arq)], capture_output=True, text=True).stdout
    return float(out) if out.strip() else 0


def video(m, gerar):
    nome = m.group(1); arq, titulo, nota = VIDEOS[nome]
    mp4 = CHAPTER / 'video' / f'{arq}.mp4'
    if gerar is None or not mp4.exists():
        print(f'  aviso: vídeo "{nome}" ainda não publicado; o player ficou de fora nesta geração')
        return ''
    d = duracao(mp4)
    tempo = f'{int(d // 60)} min {int(d % 60):02d} s' if d >= 60 else f'{round(d)} s'

    def legivel(texto):
        for falado, escrito in gerar.LEGENDA:
            texto = re.sub(re.escape(falado), escrito, texto, flags=re.I)
        return b13.esc(texto)
    falas = ''.join(f'<li><strong>{PAPEL.get(f[0], f[0])}:</strong> {legivel(f[1])}</li>' for f in gerar.VIDEOS[nome]['falas'])
    cls = 'video-pecas' + ('' if nome == 'principal' else ' vinheta')
    return (f'<figure class="{cls}" aria-labelledby="vid-{nome}"><video controls preload="none" playsinline poster="video/{arq}-capa.jpg" width="1920" height="1080">'
            f'<source src="video/{arq}.mp4" type="video/mp4">Seu navegador não reproduz vídeo. Use a transcrição abaixo.</video>'
            f'<figcaption id="vid-{nome}"><b>{titulo}</b> ({tempo}, com som).{" " + nota if nota else ""}</figcaption>'
            f'<details class="answer transcricao-box"><summary>Transcrição do vídeo</summary><div><ol class="transcricao">{falas}</ol></div></details></figure>')


def musica(m):
    """Clipe do Ukelson no fim da seção: mesmo formato da Aula 03 da turma 07 (vídeo sem autoplay, dica e letra recolhida)."""
    nome = m.group(1); chamada, frase = MUSICAS[nome]
    mp4 = CHAPTER / 'video' / f'clipe-{nome}.mp4'
    spec = CAP / 'musicas/musicas.json'
    if os.environ.get('SEM_MUSICA'):  # SEM_MUSICA=1 gera a página sem os clipes (enquanto o professor não aprovou)
        return ''
    if not mp4.exists() or not spec.exists():
        print(f'  aviso: clipe "{nome}" ainda não publicado; a música ficou de fora nesta geração')
        return ''
    c = json.loads(spec.read_text())[f'cap15-musica-{nome}']
    d = duracao(mp4); tempo = f'{int(d // 60)} min {int(d % 60):02d} s'
    versos = [b['linhas'] for b in c['blocos'] if b['tipo'] == 'verso']
    refrao = b13.esc(next(b['linhas'][0] for b in c['blocos'] if b['tipo'] == 'junto'))
    fim = next(b['linhas'] for b in c['blocos'] if b['tipo'] == 'fim')
    par = lambda linhas: '<p>' + '<br>'.join(b13.esc(l) for l in linhas) + '</p>'
    letra = (''.join(par(v) for v in versos) + f'<p><strong>{refrao}<br>{refrao}</strong></p>'
             f'<p><em>Canta comigo!</em> <strong>{refrao}</strong> <em>(várias vezes, com a turma)</em></p>' + par(fim))
    return (f'<div class="musica15" id="musica-{nome}"><h3>🎵 Hora da música: {chamada}</h3><p>{frase}</p>'
            f'<figure class="video-pecas vinheta" aria-labelledby="mus-{nome}"><video controls preload="none" playsinline poster="video/clipe-{nome}-capa.jpg" width="1920" height="1080">'
            f'<source src="video/clipe-{nome}.mp4" type="video/mp4">Seu navegador não reproduz vídeo. A letra está logo abaixo.</video>'
            f'<figcaption id="mus-{nome}"><b>🎵 {b13.esc(c["titulo"])}</b> ({tempo}, com som). Ukelson, o músico assistente do prof. Kelson.</figcaption>'
            f'<details class="answer transcricao-box"><summary>Ver a letra</summary><div class="letra15">{letra}</div></details></figure>'
            f'<div class="tip"><strong>Como funciona:</strong> quando o Ukelson gritar <strong>“canta comigo!”</strong>, o refrão aparece grande na tela e ele repete várias vezes, '
            f'mais baixinho, para a sala cantar por cima: <strong>“{refrao}”</strong></div></div>')


def build_html():
    gerar = carrega('gerar15', GERAR) if GERAR.exists() else None
    page = (CAP / 'pagina.html').read_text()

    def code_sub(m):
        lang, titulo, src = m.group(1), m.group(2), m.group(3).strip('\n')
        return b13.bloco(titulo, BADGES[lang], colorir(lang, src))
    page = re.sub(r'<!--CODE (\w+)\|([^>]*?)-->\n?(.*?)<!--/CODE-->', code_sub, page, flags=re.S)
    page = re.sub(r'<!--PROMPT (\d+)-->', lambda m: prompt_block(int(m.group(1))) + f'<div class="cena-prompt" data-cena="{m.group(1)}"></div>', page)
    page = re.sub(r'<!--REF ([\w/.\-]+)(?:\|(\d+-\d+))?-->', lambda m: ref_block(REF, m.group(1), m.group(2)), page)
    page = re.sub(r'<!--REFWEB ([\w/.\-]+)-->', lambda m: ref_block(WEB, m.group(1)), page)
    page = re.sub(r'<!--VIDEO (\w+)-->', lambda m: video(m, gerar), page)
    page = re.sub(r'<!--MUSICA (\w+)-->', musica, page)
    sobra = re.findall(r'<!--(?:CODE|PROMPT|REF|REFWEB|VIDEO|MUSICA)[^>]*-->', page)
    assert not sobra, f'Marcadores sem substituição: {sobra}'
    for pre in re.findall(r'<pre[^>]*><code>(.*?)</code></pre>', page, flags=re.S):
        cru = re.sub(r'</?(?:span|mark)[^>]*>', '', pre)
        assert '<' not in cru and '>' not in cru, f'< ou > sem escape dentro de <pre>: {cru[:80]!r}'
    (CHAPTER / 'index.html').write_text(page)
    return page


APOIO_API = ['Dockerfile', '.dockerignore', 'compose.yaml', '.env.example', 'infra.yaml', '.github/workflows/deploy.yml']


def build_apoio():
    """ZIP de conferência com os arquivos que o agente deveria ter escrito (resgate para quem travar)."""
    apoio = CHAPTER / 'apoio'; apoio.mkdir(parents=True, exist_ok=True)
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w', zipfile.ZIP_DEFLATED) as z:
        for rel in APOIO_API:
            if (REF / rel).exists():
                z.writestr(zipfile.ZipInfo('arquivos-de-deploy/' + rel, date_time=(2026, 12, 11, 12, 0, 0)), (REF / rel).read_bytes())
        if (WEB / 'vercel.json').exists():
            z.writestr(zipfile.ZipInfo('arquivos-de-deploy/gestorpro-web/vercel.json', date_time=(2026, 12, 11, 12, 0, 0)), (WEB / 'vercel.json').read_bytes())
    (apoio / 'arquivos-de-deploy.zip').write_bytes(buffer.getvalue())
    if (REF / 'infra.yaml').exists():
        shutil.copyfile(REF / 'infra.yaml', apoio / 'infra.yaml')
    colecao = CAP / 'insomnia' / 'gestorpro-insomnia.json'
    if colecao.exists():
        shutil.copyfile(colecao, apoio / 'gestorpro-insomnia.json')


if __name__ == '__main__':
    CHAPTER.mkdir(parents=True, exist_ok=True)
    build_apoio()
    pagina = build_html()
    print(f'OK: index.html ({len(pagina) // 1024} KB) em {CHAPTER.relative_to(ROOT)}')
