#!/usr/bin/env python3
"""Ajoute à une paire de sandales (pièce de garde-robe) les pieds de Niamh
tels que VRoid les a formés pour ces sandales.

Pourquoi : VRoid ne se contente pas de poser la chaussure, il remodèle le
pied du corps exporté avec elle (orteils reculés, talon allongé...). Avec
le pied du corps de base, les orteils passent au travers des brides.
Les chaussures fermées n'en ont pas besoin (le pied de base y est rentré).

On prend dans la tenue d'origine les triangles de peau qui touchent les os
du pied (cheville comprise), on découpe le bout de texture qui leur sert,
et on les ajoute comme second morceau de la pièce. Le site rentre le pied
du corps de base dans la sandale, comme pour une chaussure fermée.

Usage : python3 ajouter-pieds.py tenue-origine.vrm piece-sandales.vrm
"""
import io, json, struct, sys, copy
import numpy as np
from PIL import Image
from importlib.machinery import SourceFileLoader
from pathlib import Path

dt_ = SourceFileLoader('dt', str(Path(__file__).with_name('decouper-tenue.py'))).load_module()
COMP, NB = dt_.COMP, dt_.NB


def lire_acc(j, B, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    n = NB[a['type']]; d = COMP[a['componentType']]
    o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    arr = np.frombuffer(B, d, a['count'] * n, o)
    return arr.reshape(-1, n) if n > 1 else arr


def main(tenue, piece):
    j, B = dt_.lire(tenue)
    i_corps = next(i for i, m in enumerate(j['meshes']) if m['name'].startswith('Body'))
    i_noeud = next(i for i, n in enumerate(j['nodes']) if n.get('mesh') == i_corps)
    joints = j['skins'][j['nodes'][i_noeud]['skin']]['joints']
    os_pied = {k for k, nd in enumerate(joints) if any(s in j['nodes'][nd].get('name', '') for s in ('Foot', 'Toe'))}
    prim = next(p for p in j['meshes'][i_corps]['primitives']
                if 'Body' in j['materials'][p['material']]['name'] and 'SKIN' in j['materials'][p['material']]['name'])
    A = {k: lire_acc(j, B, v) for k, v in prim['attributes'].items()}
    idx = lire_acc(j, B, prim['indices']).astype(np.int64).reshape(-1, 3)
    pied = np.zeros(len(A['POSITION']), bool)
    for k in range(4):
        pied |= np.isin(A['JOINTS_0'][:, k], list(os_pied)) & (A['WEIGHTS_0'][:, k] > 0.01)
    tri = idx[pied[idx].any(1)]
    garde, nouv = np.unique(tri.ravel(), return_inverse=True)

    # bout de texture utile (couleur de peau), coordonnées UV recalées
    mat = copy.deepcopy(j['materials'][prim['material']])
    src = j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
    bv = j['bufferViews'][j['images'][src]['bufferView']]
    img = Image.open(io.BytesIO(B[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGBA')
    W, H = img.size
    uv = A['TEXCOORD_0'][garde].astype(np.float64)
    x0, y0 = np.floor(uv.min(0) * [W, H]).astype(int) - 4
    x1, y1 = np.ceil(uv.max(0) * [W, H]).astype(int) + 4
    x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W), min(y1, H)
    morceau = img.crop((x0, y0, x1, y1))
    if max(morceau.size) > 512:
        s = 512 / max(morceau.size)
        morceau = morceau.resize((max(1, round(morceau.size[0] * s)), max(1, round(morceau.size[1] * s))), Image.LANCZOS)
    uv2 = ((uv * [W, H] - [x0, y0]) / [x1 - x0, y1 - y0]).astype(np.float32)
    tampon = io.BytesIO(); morceau.convert('RGB').save(tampon, 'PNG', optimize=True)

    # écrire dans la pièce : nouveau buffer complet (on recopie l'ancien)
    pj, PB = dt_.lire(piece)
    w = dt_.Ecrivain()
    w.bin = bytearray(PB); w.vues = pj['bufferViews']; w.acc = pj['accessors']
    i_img = len(pj['images']); pj['images'].append({'name': 'pieds', 'mimeType': 'image/png', 'bufferView': w.vue(tampon.getvalue())})
    i_tex = len(pj['textures']); pj['textures'].append({'source': i_img, 'sampler': pj['textures'][0].get('sampler', 0)} if pj['textures'] and 'sampler' in pj['textures'][0] else {'source': i_img})
    # matériau de peau : seulement couleur + ombre, sur notre bout de texture
    for ref in dt_.textures_de(mat, []): ref['index'] = i_tex
    mat['name'] = 'Pieds_SKIN'
    ext = mat.get('extensions', {}).get('VRMC_materials_mtoon', {})
    for k in [k for k in ext if k.endswith('Texture') and k not in ('shadeMultiplyTexture',)]:
        ext.pop(k)
    mat.pop('normalTexture', None); mat.pop('emissiveTexture', None)
    i_mat = len(pj['materials']); pj['materials'].append(mat)
    # les os de la tenue d'origine ne sont pas forcément rangés comme ceux de
    # la pièce (ex. pieds pris dans une autre tenue) : on les relie par leur nom
    noms_piece = {pj['nodes'][nd].get('name'): k for k, nd in enumerate(pj['skins'][0]['joints'])}
    vers_piece = np.array([noms_piece.get(j['nodes'][nd].get('name'), -1) for nd in joints])
    jt = vers_piece[A['JOINTS_0'][garde].astype(np.int64)]
    wt = A['WEIGHTS_0'][garde].astype(np.float32) * (jt >= 0)
    wt /= np.maximum(wt.sum(1, keepdims=True), 1e-6)
    A = dict(A)
    A['JOINTS_0'] = np.zeros((len(A['POSITION']), 4), np.uint16)
    A['JOINTS_0'][garde] = np.maximum(jt, 0)
    A['WEIGHTS_0'] = np.zeros((len(A['POSITION']), 4), np.float32)
    A['WEIGHTS_0'][garde] = wt
    np_ = {'material': i_mat, 'attributes': {}, 'indices': w.accesseur(nouv.astype(np.uint32), 'SCALAR', 5125, 34963)}
    for nom, arr in A.items():
        a = j['accessors'][prim['attributes'][nom]]
        val = uv2 if nom == 'TEXCOORD_0' else arr[garde]
        np_['attributes'][nom] = w.accesseur(val, a['type'], a['componentType'], 34962, a.get('normalized', False), nom == 'POSITION')
    pj['meshes'][0]['primitives'].append(np_)
    pj['buffers'][0]['byteLength'] = len(w.bin)
    js = json.dumps(pj, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    bi = bytes(w.bin) + b'\0' * ((4 - len(w.bin) % 4) % 4)
    with open(piece, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(js) + 8 + len(bi)))
        f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
        f.write(struct.pack('<I4s', len(bi), b'BIN\0')); f.write(bi)
    print(f'{piece} : pieds ajoutés ({len(tri)} triangles, texture {morceau.size})')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
