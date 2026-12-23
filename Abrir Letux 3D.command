#!/bin/zsh
# Abre Letux en 3D en Chrome (no necesita internet).
cd "$(dirname "$0")"
open -a "Google Chrome" "Letux 3D.html" || open "Letux 3D.html"
