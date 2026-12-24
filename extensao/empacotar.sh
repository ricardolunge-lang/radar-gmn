#!/bin/sh
# Gera public/analise-braza.zip, que a aba Extensão entrega para baixar.
cd "$(dirname "$0")" && rm -f ../public/analise-braza.zip && T=$(mktemp -d) && mkdir "$T/analise-braza" && cp manifest.json *.js *.html *.css *.png "$T/analise-braza/" && (cd "$T" && zip -qr - analise-braza) > ../public/analise-braza.zip
