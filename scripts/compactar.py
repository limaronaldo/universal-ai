"""Arquivos JS estáticos. Edite scripts/src e rode com esbuild 0.28.2 no PATH."""
from pathlib import Path
import subprocess
from hashlib import sha256
import sys
root=Path(__file__).resolve().parents[1]
for source in sorted((root/'scripts/src').glob('*.*')):
    target=root/source.name
    stamp='// scripts/src/'+source.name+' '+sha256(source.read_bytes()).hexdigest()+'\n'
    if source.suffix=='.css':stamp='/* '+stamp[3:-1]+' */\n'
    if '--check' in sys.argv:
        if not target.read_text().startswith(stamp):
            raise SystemExit('Regenere '+source.name+' com python3 scripts/compactar.py')
        continue
    compiled=subprocess.check_output(['esbuild',str(source),*(['--format=iife'] if source.name=='catalogo.js' else []),'--minify','--charset=utf8','--target=es2022'])
    target.write_bytes(stamp.encode()+compiled)
