#!/usr/bin/env python3
"""Recolore un vêtement de la garde-robe (un .vrm découpé par decouper-tenue.py).

La texture garde ses ombres et ses plis : on la passe en niveaux de gris puis
on la teinte avec la couleur voulue (les parties déjà foncées restent foncées).
L'ombre du matériau (shadeColorFactor de MToon) est réglée sur la même teinte,
plus sombre, pour ne pas garder les ombres bleutées de VRoid.

Usage :
  python3 recolorer-piece.py entree.vrm sortie.vrm 4A8C5C [--image 0] [--ombre 0.72]

--image : numéro de l'image à teindre (par défaut, la texture de base du
          premier matériau). --ombre : luminosité de l'ombre (0 à 1).
"""
import argparse, io, json, struct
import numpy as np
from PIL import Image


def lire(chemin):
    f = open(chemin, 'rb').read()
    l = struct.unpack('<I', f[12:16])[0]
    j = json.loads(f[20:20 + l]); o = 20 + l
    return j, f[o + 8:o + 8 + struct.unpack('<I', f[o:o + 4])[0]]


def ecrire(chemin, j, vues):
    nouveau = bytearray()
    for v, data in zip(j['bufferViews'], vues):
        while len(nouveau) % 4: nouveau.append(0)
        v['byteOffset'] = len(nouveau); v['byteLength'] = len(data); nouveau += data
    while len(nouveau) % 4: nouveau.append(0)
    j['buffers'][0]['byteLength'] = len(nouveau)
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    with open(chemin, 'wb') as s:
        s.write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(nouveau)))
        s.write(struct.pack('<I4s', len(js), b'JSON')); s.write(js)
        s.write(struct.pack('<I4s', len(nouveau), b'BIN\0')); s.write(nouveau)


def main():
    a = argparse.ArgumentParser()
    a.add_argument('entree'); a.add_argument('sortie'); a.add_argument('couleur')
    a.add_argument('--image', type=int); a.add_argument('--ombre', type=float, default=0.72)
    o = a.parse_args()
    j, B = lire(o.entree)
    vues = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
    cible = np.array([int(o.couleur[i:i + 2], 16) for i in (0, 2, 4)], float) / 255

    i_img = o.image
    if i_img is None:
        t = j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
        i_img = j['textures'][t]['source']
    vue = j['images'][i_img]['bufferView']
    im = np.array(Image.open(io.BytesIO(vues[vue])).convert('RGBA')).astype(float) / 255
    gris = im[..., :3] @ np.array([0.299, 0.587, 0.114])
    # on étire pour que le blanc du tissu donne exactement la couleur voulue
    blanc = np.percentile(gris[im[..., 3] > 0.5], 95) if (im[..., 3] > 0.5).any() else 1
    gris = np.clip(gris / max(blanc, 1e-3), 0, 1.15)
    im[..., :3] = np.clip(gris[..., None] * cible, 0, 1)
    tampon = io.BytesIO()
    Image.fromarray((im * 255).round().astype(np.uint8), 'RGBA').save(tampon, 'PNG', optimize=True)
    vues[vue] = tampon.getvalue()
    j['images'][i_img]['mimeType'] = 'image/png'

    # Ombres : même teinte, plus sombre (et plus de bleu VRoid)
    for m in j['materials']:
        mt = m.get('extensions', {}).get('VRMC_materials_mtoon')
        t = m['pbrMetallicRoughness'].get('baseColorTexture', {}).get('index')
        if mt is not None and t is not None and j['textures'][t]['source'] == i_img:
            mt['shadeColorFactor'] = [o.ombre] * 3
    ecrire(o.sortie, j, vues)
    print(f'{o.sortie} : image {i_img} teinte en #{o.couleur}')


if __name__ == '__main__':
    main()
