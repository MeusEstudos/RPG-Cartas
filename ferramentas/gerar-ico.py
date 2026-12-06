"""Monta favicon.ico (16, 32 e 48 px) e reduz o peso dos PNGs grandes dos ícones.

Uso:  python3 ferramentas/gerar-ico.py   (depois de node ferramentas/gerar-icones.cjs)
Depende de Pillow (pip install pillow).
"""
import os
from PIL import Image

raiz = os.path.join(os.path.dirname(__file__), '..')
pasta = os.path.join(raiz, 'assets', 'icones')
base = os.path.join(pasta, 'favicon-48.png')

Image.open(base).convert('RGBA').save(os.path.join(raiz, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)])
os.remove(base)

# Paleta de 256 cores: os ícones de app caem de ~260 KB para ~55 KB sem perda visível
for nome in ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-192.png', 'icon-maskable-512.png']:
    caminho = os.path.join(pasta, nome)
    Image.open(caminho).convert('RGB').quantize(256, method=Image.Quantize.MEDIANCUT).save(caminho, optimize=True)
print('favicon.ico e ícones prontos')
