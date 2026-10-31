#!/bin/sh
# Renderiza o vídeo principal e as 7 vinhetas (16:9) e publica versões leves no Cap 13b.
# Uso: sh tooling/cap13b/renderizar-videos.sh   (de qualquer pasta)
set -e
cd "$(dirname "$0")"
DEST=../../capitulos/13b-mapa-das-novidades/video
HF="npx --yes hyperframes@0.8.222"
mkdir -p "$DEST"
publica() { # $1 projeto, $2 nome no capítulo, $3 segundo da capa
  mkdir -p "$1/renders"
  $HF render "$1" -o "$1/renders/h.mp4" --quality delivery --quiet
  ffmpeg -v error -y -i "$1/renders/h.mp4" -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "$DEST/$2.mp4"
  ffmpeg -v error -y -ss "$3" -i "$DEST/$2.mp4" -frames:v 1 -q:v 3 "$DEST/$2-capa.jpg"
  rm -f "$1/renders/h.mp4"
  echo "ok $2"
}
publica video-api-pecas api-pecas 26.6
for x in dto bigdecimal esteira 404 valid tratador manytoone; do publica "vinheta-$x" "vinheta-$x" 1.6; done
echo FIM
