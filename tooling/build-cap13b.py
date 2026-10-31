#!/usr/bin/env python3
"""Gera o Cap 13b (guia de telão) a partir de tooling/cap13b/pagina.html.

Marcadores aceitos no template:
  <!--CODE lang|Título-->...<!--/CODE-->             bloco de código colorido e escapado (mesmo do Cap 13)
  <!--CMP Título Cap 12|Título Cap 13-->             dois blocos lado a lado: Fornecedor × Produto
      linhas do Cap 12   (prefixo "! " = linha que muda/problema, fundo laranja)
  <!--VS-->
      linhas do Cap 13   (prefixo "+ " = linha nova, fundo verde)
  <!--/CMP-->
  <!--VIDEO nome-->                                   player do vídeo + transcrição (falas de gerar.py)
Rode: python3 tooling/build-cap13b.py
"""
from pathlib import Path
import importlib.util, json, re, subprocess

ROOT = Path(__file__).resolve().parents[1]
CHAPTER = ROOT / 'capitulos/13b-mapa-das-novidades'


def carrega(nome, caminho):
    spec = importlib.util.spec_from_file_location(nome, caminho)
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod); return mod


b13 = carrega('build13', ROOT / 'tooling/build-cap13.py')
gerar = carrega('gerar13b', ROOT / 'tooling/cap13b/video-api-pecas/scripts/gerar.py')

TITULOS = {'principal': ('🧩 A API peça por peça', 'Aperte play com a turma pronta: é o mapa da aula, com as sete peças em sequência.'),
           'dto': ('🎬 Peça 1 · DTO, na clínica', ''), 'bigdecimal': ('🎬 Peça 2 · BigDecimal, na cantina', ''),
           'esteira': ('🎬 Peça 3 · A esteira, na fábrica', ''), '404': ('🎬 Peça 4 · 404, nos achados e perdidos', ''),
           'valid': ('🎬 Peça 5 · @Valid, na portaria', ''), 'tratador': ('🎬 Peça 6 · Tratador, na recepção do hotel', ''),
           'manytoone': ('🎬 Peça 7 · @ManyToOne, no arquivo de fichas', '')}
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
    nome = m.group(1); arq = 'api-pecas' if nome == 'principal' else f'vinheta-{nome}'
    titulo, nota = TITULOS[nome]
    d = duracao(CHAPTER / 'video' / f'{arq}.mp4')
    tempo = f'{int(d // 60)} min {int(d % 60):02d} s' if d and d >= 60 else (f'{round(d)} s' if d else '')
    falas = ''.join(f'<li><strong>{PAPEL[p]}:</strong> {fala_legivel(t)}</li>' for p, t, _ in gerar.VIDEOS[nome]['falas'])
    cls = 'video-pecas' + ('' if nome == 'principal' else ' vinheta')
    return (f'<figure class="{cls}" aria-labelledby="vid-{nome}"><video controls preload="none" playsinline poster="video/{arq}-capa.jpg" width="1920" height="1080">'
            f'<source src="video/{arq}.mp4" type="video/mp4">Seu navegador não reproduz vídeo. Use a transcrição abaixo.</video>'
            f'<figcaption id="vid-{nome}"><b>{titulo}</b>{f" ({tempo}, com som)" if tempo else " (com som)"}. {nota}</figcaption>'
            f'<div class="toggler"><div class="toggler-header" onclick="toggleSection(this)"><span>Transcrição do vídeo</span><span class="toggler-icon">▼</span></div>'
            f'<div class="toggler-body"><ol class="transcricao">{falas}</ol></div></div></figure>')


def lado(linhas, marca, cls):
    saida = []
    for ln in linhas:
        if ln.startswith(marca):
            saida.append(f'<span class="{cls}">{b13.hl_java(ln[len(marca):])}</span>')
        else:
            saida.append(b13.hl_java(ln))
    return '\n'.join(saida)


def cmp(m):
    t12, t13 = m.group(1).split('|')
    a, d = m.group(2).strip('\n').split('\n<!--VS-->\n')
    la, ld = a.split('\n'), d.split('\n')  # o recuo vem depois do prefixo: "+     return" -> "    return"
    ba = b13.bloco(t12, 'Java', lado(la, '! ', 'ln-velho'))
    bd = b13.bloco(t13, 'Java', lado(ld, '+ ', 'ln-novo'))
    return f'<div class="cmp"><div class="lado a"><h5>FORNECEDOR · CAP 12</h5>{ba}</div><div class="lado d"><h5>PRODUTO · CAP 13</h5>{bd}</div></div>'


def build():
    page = (ROOT / 'tooling/cap13b/pagina.html').read_text()

    def code_sub(m):
        lang, titulo, src = m.group(1), m.group(2), m.group(3).strip('\n')
        return b13.bloco(titulo, b13.BADGES[lang], b13.highlight(lang, src))
    page = re.sub(r'<!--CODE (\w+)\|([^>]*?)-->\n?(.*?)<!--/CODE-->', code_sub, page, flags=re.S)
    page = re.sub(r'<!--CMP ([^>]*?)-->\n(.*?)\n<!--/CMP-->', cmp, page, flags=re.S)
    page = re.sub(r'<!--VIDEO ([\w]+)-->', video, page)
    sobra = re.findall(r'<!--(?:CODE|CMP|VS|VIDEO)[^>]*-->', page)
    assert not sobra, f'Marcadores sem substituição: {sobra}'
    (CHAPTER / 'index.html').write_text(page)
    return page


if __name__ == '__main__':
    p = build()
    print(f'OK: {CHAPTER.relative_to(ROOT)}/index.html ({len(p) // 1024} KB)')
