#!/usr/bin/env python3
"""Renderiza o vídeo principal e as quatro vinhetas do Cap 14 (16:9) e publica versões leves no capítulo.

Uso (de qualquer pasta):  python3 tooling/cap14/renderizar-videos.py [principal perguntas senha cracha cargos]
Antes: python3 tooling/cap14/video-portaria/scripts/gerar.py montar
A capa de cada vídeo é o quadro do título da peça (ou o "Parabéns!" no principal).
"""
from pathlib import Path
import json, subprocess, sys

AQUI = Path(__file__).resolve().parent
DEST = AQUI.parents[1] / 'capitulos/14-spring-security-jwt/video'
HF = ['npx', '--yes', 'hyperframes@0.8.222']
VIDEOS = {  # nome: (pasta do projeto, arquivo publicado, evento da capa)
    'principal': ('video-portaria', 'portaria', 'final'),
    'perguntas': ('vinheta-perguntas', 'vinheta-perguntas', 'tituloRegras'),
    'senha': ('vinheta-senha', 'vinheta-senha', 'tituloHash'),
    'cracha': ('vinheta-cracha', 'vinheta-cracha', 'tituloJwt'),
    'cargos': ('vinheta-cargos', 'vinheta-cargos', 'tituloRegras'),
}


def capa(projeto, evento):
    texto = (AQUI / projeto / 'assets/timings.js').read_text()
    ev = json.loads(texto.split('window.T = ', 1)[1].rstrip().rstrip(';'))['ev']
    return round(ev[evento] + 1.2, 2)


def publica(nome):
    projeto, arquivo, evento = VIDEOS[nome]
    pasta = AQUI / projeto; (pasta / 'renders').mkdir(exist_ok=True)
    bruto = pasta / 'renders/h.mp4'
    subprocess.run([*HF, 'render', str(pasta), '-o', str(bruto), '--quality', 'delivery', '--quiet'], check=True)
    final = DEST / f'{arquivo}.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(bruto), '-c:v', 'libx264', '-preset', 'slow', '-crf', '26',
                    '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', str(final)], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(capa(projeto, evento)), '-i', str(final), '-frames:v', '1', '-q:v', '3',
                    str(DEST / f'{arquivo}-capa.jpg')], check=True)
    bruto.unlink()
    print(f'ok {arquivo}: {final.stat().st_size // 1024} KB')


if __name__ == '__main__':
    DEST.mkdir(parents=True, exist_ok=True)
    for nome in sys.argv[1:] or list(VIDEOS):
        publica(nome)
    print('FIM')
