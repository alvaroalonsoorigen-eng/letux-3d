# /// script
# requires-python = ">=3.10"
# dependencies = ["zopfli==0.4.3"]
# ///
"""Comprime un archivo en gzip con zopfli. Uso: uv run --script prensa.py ENTRADA SALIDA (lo llama solo scripts/cocer.mjs).
La versión y las huellas de zopfli están fijadas en prensa.py.lock."""
import os, sys
import zopfli.gzip
z = zopfli.gzip.compress(open(sys.argv[1], 'rb').read(), numiterations=5)
open(sys.argv[2] + '.tmp', 'wb').write(z); os.replace(sys.argv[2] + '.tmp', sys.argv[2])
