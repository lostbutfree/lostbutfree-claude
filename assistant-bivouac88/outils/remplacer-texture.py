#!/usr/bin/env python3
"""Remplace une texture d'un vêtement de la garde-robe par une image PNG
(par exemple une texture brodée ou repeinte à la main).

Usage :
  python3 remplacer-texture.py entree.vrm image.png sortie.vrm [--image 0]

--image : numéro de l'image à remplacer (par défaut, la texture de base du
          premier matériau).
"""
import argparse, io
from PIL import Image
from importlib.machinery import SourceFileLoader
from pathlib import Path

rp = SourceFileLoader('rp', str(Path(__file__).with_name('recolorer-piece.py'))).load_module()

a = argparse.ArgumentParser()
a.add_argument('entree'); a.add_argument('png'); a.add_argument('sortie')
a.add_argument('--image', type=int)
o = a.parse_args()
j, B = rp.lire(o.entree)
vues = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
i_img = o.image
if i_img is None:
    t = j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
    i_img = j['textures'][t]['source']
tampon = io.BytesIO()
Image.open(o.png).convert('RGBA').save(tampon, 'PNG', optimize=True)
vues[j['images'][i_img]['bufferView']] = tampon.getvalue()
j['images'][i_img]['mimeType'] = 'image/png'
rp.ecrire(o.sortie, j, vues)
print(f'{o.sortie} : image {i_img} remplacée par {o.png}')
