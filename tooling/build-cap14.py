#!/usr/bin/env python3
"""Gera o Cap 14 a partir de uma fonte única.

Entrada:  tooling/cap14/pagina-*.html (texto), tooling/cap14/prompts/*.md, tooling/cap14/AGENTS.md,
          tooling/cap14/api-inicial/ (ponto de partida) e tooling/cap14/api-referencia/ (resultado dos prompts).
Saída:    capitulos/14-spring-security-jwt/index.html e apoio/ (dois ZIPs e o AGENTS.md).

Marcadores aceitos no template:
  <!--CODE lang|Título-->...<!--/CODE-->   bloco livre; o conteúdo é escapado e colorido aqui
  <!--PROMPT n-->                          prompt n, lido de tooling/cap14/prompts/prompt-n-*.md
  <!--AGENTS-->                            o AGENTS.md do backend
  <!--REF caminho|a-b-->                   linhas a..b de um arquivo Java da referência (sem a-b: inteiro)
  <!--POMSEC-->                            dependência do Spring Security no pom.xml
  <!--VIDEO nome-->                         player do vídeo + transcrição (falas de video-portaria/scripts/gerar.py)
Rode depois: python3 tooling/validate-cap14.py --etapa 4   (comportamento da referência)
"""
from pathlib import Path
import html, importlib.util, io, re, shutil, subprocess, zipfile

ROOT = Path(__file__).resolve().parents[1]


def carrega(nome, caminho):
    spec = importlib.util.spec_from_file_location(nome, caminho)
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod); return mod


b13 = carrega('build_cap13', ROOT / 'tooling/build-cap13.py')
gerar = carrega('gerar14', ROOT / 'tooling/cap14/video-portaria/scripts/gerar.py')

CAP = ROOT / 'tooling/cap14'
CHAPTER = ROOT / 'capitulos/14-spring-security-jwt'
REF = CAP / 'api-referencia'
JAVA = 'src/main/java/com/gestorpro/api/'
BADGES = {**b13.BADGES, 'prompt': 'PROMPT', 'md': 'Markdown'}
POMSEC = '''<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-security</artifactId>
</dependency>'''
IGNORAR = {'target', '.idea', '.DS_Store', 'HELP.md'}


def prompt_block(n):
    arquivo = next(CAP.glob(f'prompts/prompt-{n}-*.md'))
    texto = arquivo.read_text().rstrip('\n')
    corpo = b13.bloco(f'Prompt {n} · cole no seu agente', 'PROMPT', b13.esc(texto), f' data-prompt="{n}"')
    return corpo.replace('<div class="code-block">', '<div class="code-block prompt-block">', 1)


def ref_block(caminho, faixa):
    linhas = (REF / JAVA / caminho).read_text().rstrip('\n').split('\n')
    titulo = caminho
    if faixa:
        a, b = (int(x) for x in faixa.split('-'))
        assert 1 <= a <= b <= len(linhas), f'{caminho}: faixa {faixa} fora do arquivo ({len(linhas)} linhas)'
        linhas = linhas[a - 1:b]
        recuo = min(len(l) - len(l.lstrip()) for l in linhas if l.strip())
        linhas = [l[recuo:] for l in linhas]
        titulo = f'{caminho} · linhas {a} a {b}'
    return b13.bloco(titulo, 'Java', b13.hl_java('\n'.join(linhas)), f' data-ref="{caminho}"')


VIDEOS = {  # nome em gerar.py: (arquivo publicado, título, nota)
    'principal': ('portaria', '🧩 A API ganha portaria, peça por peça', 'As cinco peças do capítulo em sequência: recepção, BCrypt, JWT, catraca e quadro de regras.'),
    'perguntas': ('vinheta-perguntas', '🎬 Duas perguntas: 401 e 403', ''),
    'senha': ('vinheta-senha', '🎬 A senha que ninguém sabe', ''),
    'cracha': ('vinheta-cracha', '🎬 O crachá por dentro', ''),
    'cargos': ('vinheta-cargos', '🎬 Cargos e o crachá antigo', ''),
}
PAPEL = {'LLM': 'Tico', 'BETO': 'Beto', 'LIA': 'Lia'}


def duracao(arq):
    if not arq.exists():
        return None
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(arq)], capture_output=True, text=True).stdout
    return float(out) if out.strip() else None


def fala_legivel(texto):
    for falado, escrito in gerar.LEGENDA:
        texto = re.sub(re.escape(falado), escrito, texto, flags=re.I)
    return b13.esc(texto)


def video(m):
    nome = m.group(1); arq, titulo, nota = VIDEOS[nome]
    mp4 = CHAPTER / 'video' / f'{arq}.mp4'
    assert mp4.exists(), f'vídeo não publicado: {mp4} (rode tooling/cap14/renderizar-videos.py)'
    d = duracao(mp4)
    tempo = f'{int(d // 60)} min {int(d % 60):02d} s' if d >= 60 else f'{round(d)} s'
    falas = ''.join(f'<li><strong>{PAPEL[p]}:</strong> {fala_legivel(t)}</li>' for p, t, _ in gerar.VIDEOS[nome]['falas'])
    cls = 'video-pecas' + ('' if nome == 'principal' else ' vinheta')
    return (f'<figure class="{cls}" aria-labelledby="vid-{nome}"><video controls preload="none" playsinline poster="video/{arq}-capa.jpg" width="1920" height="1080">'
            f'<source src="video/{arq}.mp4" type="video/mp4">Seu navegador não reproduz vídeo. Use a transcrição abaixo.</video>'
            f'<figcaption id="vid-{nome}"><b>{titulo}</b> ({tempo}, com som).{" " + nota if nota else ""}</figcaption>'
            f'<details class="answer transcricao-box"><summary>Transcrição do vídeo</summary><div><ol class="transcricao">{falas}</ol></div></details></figure>')


def build_html():
    page = ''.join(p.read_text() for p in sorted(CAP.glob('pagina-*.html')))

    def code_sub(m):
        lang, titulo, src = m.group(1), m.group(2), m.group(3).strip('\n')
        return b13.bloco(titulo, BADGES[lang], b13.highlight(lang, src))
    page = re.sub(r'<!--CODE (\w+)\|([^>]*?)-->\n?(.*?)<!--/CODE-->', code_sub, page, flags=re.S)
    page = re.sub(r'<!--PROMPT (\d+)-->', lambda m: prompt_block(int(m.group(1))), page)
    page = re.sub(r'<!--REF ([\w/.]+)(?:\|(\d+-\d+))?-->', lambda m: ref_block(m.group(1), m.group(2)), page)
    agents = (CAP / 'AGENTS.md').read_text().rstrip('\n')
    page = page.replace('<!--AGENTS-->', b13.bloco('AGENTS.md · na raiz do projeto, ao lado do pom.xml', 'Markdown', b13.esc(agents), ' data-agents'))
    page = re.sub(r'<!--VIDEO (\w+)-->', video, page)
    page = page.replace('<!--POMSEC-->', b13.bloco('pom.xml · dentro de <dependencies>', 'XML', b13.hl_xml(POMSEC), ' data-pom'))
    sobra = re.findall(r'<!--(?:CODE|PROMPT|REF|AGENTS|POMSEC|VIDEO)[^>]*-->', page)
    assert not sobra, f'Marcadores sem substituição: {sobra}'
    for pre in re.findall(r'<pre[^>]*><code>(.*?)</code></pre>', page, flags=re.S):
        cru = re.sub(r'</?span[^>]*>', '', pre)
        assert '<' not in cru and '>' not in cru, f'< ou > sem escape dentro de <pre>: {cru[:80]!r}'
    (CHAPTER / 'index.html').write_text(page)
    return page


def zipar(origem, destino):
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, 'w', zipfile.ZIP_DEFLATED) as z:
        for arquivo in sorted(origem.rglob('*')):
            rel = arquivo.relative_to(origem)
            if arquivo.is_dir() or IGNORAR & set(rel.parts):
                continue
            info = zipfile.ZipInfo('api/' + rel.as_posix(), date_time=(2026, 11, 12, 12, 0, 0))
            info.external_attr = (0o755 if rel.name == 'mvnw' else 0o644) << 16
            z.writestr(info, arquivo.read_bytes(), zipfile.ZIP_DEFLATED)
    destino.write_bytes(buffer.getvalue())


def build_apoio():
    apoio = CHAPTER / 'apoio'
    apoio.mkdir(parents=True, exist_ok=True)
    zipar(CAP / 'api-inicial', apoio / 'api-inicio-cap14.zip')
    zipar(REF, apoio / 'api-com-seguranca.zip')
    shutil.copyfile(CAP / 'AGENTS.md', apoio / 'AGENTS.md')


if __name__ == '__main__':
    CHAPTER.mkdir(parents=True, exist_ok=True)
    build_apoio()
    pagina = build_html()
    print(f'OK: index.html ({len(pagina) // 1024} KB), 2 ZIPs e AGENTS.md em {CHAPTER.relative_to(ROOT)}')
