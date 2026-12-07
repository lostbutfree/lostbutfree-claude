#!/usr/bin/env python3
"""Découpe une tenue VRoid (.vrm) en pièces de garde-robe.

Chaque vêtement (matériau « ..._CLOTH ») devient un petit .vrm à part, qui ne
contient que ce vêtement : sa géométrie, ses textures, le squelette et la
physique (spring bones) des os qu'il utilise. Le corps, le visage et les
cheveux restent dans la base (niamh-base.vrm), chargée une seule fois.

Les vêtements d'un même article VRoid (ex. N00_010_01_Onepiece) sont regroupés
dans une seule pièce.

Usage :
  python3 decouper-tenue.py tenue.vrm base.vrm dossier_sortie [prefixe]

Écrit aussi pieces.json (liste des pièces + hauteur de talon : VRoid remonte
le bassin quand les chaussures ont un talon).
"""
import json, struct, sys, os, re, copy
import numpy as np

COMP = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NB = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def lire(chemin):
    f = open(chemin, 'rb').read()
    l = struct.unpack('<I', f[12:16])[0]
    j = json.loads(f[20:20 + l])
    o = 20 + l
    lb = struct.unpack('<I', f[o:o + 4])[0]
    return j, f[o + 8:o + 8 + lb]


class Ecrivain:
    def __init__(self):
        self.bin = bytearray(); self.vues = []; self.acc = []

    def vue(self, data, cible=None):
        while len(self.bin) % 4: self.bin.append(0)
        v = {'buffer': 0, 'byteOffset': len(self.bin), 'byteLength': len(data)}
        if cible: v['target'] = cible
        self.bin += data; self.vues.append(v)
        return len(self.vues) - 1

    def accesseur(self, arr, type_, comp, cible=None, normalise=False, minmax=False):
        arr = np.ascontiguousarray(arr.astype(COMP[comp]))
        a = {'bufferView': self.vue(arr.tobytes(), cible), 'componentType': comp,
             'count': int(arr.shape[0]), 'type': type_}
        if normalise: a['normalized'] = True
        if minmax:
            a['min'] = arr.min(0).tolist(); a['max'] = arr.max(0).tolist()
        self.acc.append(a)
        return len(self.acc) - 1


def textures_de(objet, trouvees):
    """Toutes les références de texture ({"index": n} sous une clé ...Texture)."""
    if isinstance(objet, dict):
        for k, v in objet.items():
            if k.endswith('Texture') and isinstance(v, dict) and 'index' in v:
                trouvees.append(v)
            textures_de(v, trouvees)
    elif isinstance(objet, list):
        for v in objet: textures_de(v, trouvees)
    return trouvees


def decouper(chemin_tenue, chemin_base, sortie, prefixe):
    j, B = lire(chemin_tenue)
    jb, _ = lire(chemin_base)

    def lire_acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
        n = NB[a['type']]; dt = COMP[a['componentType']]
        o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        stride = bv.get('byteStride')
        taille = np.dtype(dt).itemsize * n
        if stride and stride != taille:
            brut = np.frombuffer(B, np.uint8, stride * (a['count'] - 1) + taille, o)
            lignes = [np.frombuffer(brut[k * stride:k * stride + taille].tobytes(), dt) for k in range(a['count'])]
            return np.array(lignes)
        arr = np.frombuffer(B, dt, a['count'] * n, o)
        return arr.reshape(-1, n) if n > 1 else arr

    # Hauteur de talon : écart du bassin entre la tenue et la base
    def bassin(jj):
        h = jj['extensions']['VRMC_vrm']['humanoid']['humanBones']['hips']['node']
        return jj['nodes'][h].get('translation', [0, 0, 0])[1]
    talon = round(bassin(j) - bassin(jb), 4)

    i_corps = next(i for i, m in enumerate(j['meshes']) if m['name'].startswith('Body'))
    i_noeud = next(i for i, n in enumerate(j['nodes']) if n.get('mesh') == i_corps)
    i_skin = j['nodes'][i_noeud]['skin']
    joints = j['skins'][i_skin]['joints']

    # Regrouper les primitives vêtement par article VRoid
    groupes = {}
    for prim in j['meshes'][i_corps]['primitives']:
        nom = j['materials'][prim['material']]['name']
        acc = re.match(r'Accessory_([A-Za-z]+?)(Low|High|Hi)?(Frame|Lens)?_\d+', nom)
        if acc:  # accessoires VRoid (chapeau, lunettes...) : monture et verres ensemble
            cle = 'Accessory_' + acc.group(1)
        elif 'CLOTH' in nom:
            m = re.match(r'(N\d+_\d+_\d+_[A-Za-z]+)', nom)
            cle = m.group(1) if m else nom
        else:
            continue
        groupes.setdefault(cle, []).append(prim)

    os.makedirs(sortie, exist_ok=True)
    liste = []
    for cle, prims in groupes.items():
        type_piece = re.sub(r'^(N\d+_\d+_\d+_|Accessory_)', '', cle).lower()
        nom_fichier = f'{prefixe}-{type_piece}.vrm'
        n = sum(1 for p in liste if p['type'] == type_piece)
        if n: nom_fichier = f'{prefixe}-{type_piece}-{n + 1}.vrm'
        w = Ecrivain()
        nj = copy.deepcopy(j)
        for cle_vide in ('accessors', 'bufferViews', 'meshes', 'materials', 'textures', 'images', 'skins'):
            nj[cle_vide] = []
        nj['buffers'] = [{'byteLength': 0}]

        # Matériaux + textures utilisés
        corr_mat, corr_tex, corr_img = {}, {}, {}
        def tex(i):
            if i in corr_tex: return corr_tex[i]
            t = copy.deepcopy(j['textures'][i])
            src = t.get('source')
            if src is not None:
                if src not in corr_img:
                    img = copy.deepcopy(j['images'][src]); bv = j['bufferViews'][img['bufferView']]
                    o = bv.get('byteOffset', 0)
                    img['bufferView'] = w.vue(B[o:o + bv['byteLength']])
                    nj['images'].append(img); corr_img[src] = len(nj['images']) - 1
                t['source'] = corr_img[src]
            nj['textures'].append(t); corr_tex[i] = len(nj['textures']) - 1
            return corr_tex[i]

        nouvelles_prims, os_utilises = [], set()
        for prim in prims:
            if prim['material'] not in corr_mat:
                mat = copy.deepcopy(j['materials'][prim['material']])
                for ref in textures_de(mat, []): ref['index'] = tex(ref['index'])
                nj['materials'].append(mat); corr_mat[prim['material']] = len(nj['materials']) - 1
            idx = lire_acc(prim['indices']).astype(np.int64).ravel()
            garde, nouv = np.unique(idx, return_inverse=True)
            np_ = {'material': corr_mat[prim['material']], 'attributes': {}}
            if 'mode' in prim: np_['mode'] = prim['mode']
            for nom_attr, ia in prim['attributes'].items():
                a = j['accessors'][ia]; arr = lire_acc(ia)[garde]
                if nom_attr == 'JOINTS_0':
                    poids = lire_acc(prim['attributes']['WEIGHTS_0'])[garde]
                    os_utilises.update(np.unique(arr[poids > 0]).tolist())
                np_['attributes'][nom_attr] = w.accesseur(
                    arr, a['type'], a['componentType'], 34962, a.get('normalized', False), nom_attr == 'POSITION')
            np_['indices'] = w.accesseur(nouv.astype(np.uint32), 'SCALAR', 5125, 34963)
            nouvelles_prims.append(np_)
        nj['meshes'] = [{'name': cle, 'primitives': nouvelles_prims}]

        skin = copy.deepcopy(j['skins'][i_skin])
        ibm = lire_acc(skin['inverseBindMatrices'])
        skin['inverseBindMatrices'] = w.accesseur(ibm, 'MAT4', 5126)
        nj['skins'] = [skin]
        for i, nd in enumerate(nj['nodes']):
            nd.pop('mesh', None); nd.pop('skin', None)
        nj['nodes'][i_noeud]['mesh'] = 0; nj['nodes'][i_noeud]['skin'] = 0
        nj['nodes'][i_noeud]['name'] = cle

        # VRM : on garde le squelette humanoïde, pas le visage
        vrm = nj['extensions']['VRMC_vrm']
        vrm['meta'].pop('thumbnailImage', None)
        for k in ('expressions', 'firstPerson', 'lookAt'): vrm.pop(k, None)
        # Physique : seulement les chaînes qui bougent ce vêtement
        noeuds_utilises = {joints[k] for k in os_utilises}
        sb = nj['extensions'].get('VRMC_springBone')
        if sb:
            # (sans le rebond de poitrine « Bust », retiré aussi de la base :
            # sinon corps et vêtements rebondissent chacun de leur côté)
            sb['springs'] = [s for s in sb.get('springs', []) if s.get('name') != 'Bust'
                             and any(jt['node'] in noeuds_utilises for jt in s['joints'])]
        nj['buffers'][0]['byteLength'] = len(w.bin)
        nj['accessors'] = w.acc; nj['bufferViews'] = w.vues
        nj['asset']['generator'] = 'decouper-tenue.py (Lost but Free)'

        js = json.dumps(nj, separators=(',', ':')).encode()
        js += b' ' * ((4 - len(js) % 4) % 4)
        bi = bytes(w.bin) + b'\0' * ((4 - len(w.bin) % 4) % 4)
        total = 12 + 8 + len(js) + 8 + len(bi)
        with open(os.path.join(sortie, nom_fichier), 'wb') as f:
            f.write(struct.pack('<4sII', b'glTF', 2, total))
            f.write(struct.pack('<I4s', len(js), b'JSON')); f.write(js)
            f.write(struct.pack('<I4s', len(bi), b'BIN\0')); f.write(bi)
        liste.append({'fichier': nom_fichier, 'type': type_piece, 'article': cle,
                      'ko': round(total / 1024), 'talon': talon if type_piece == 'shoes' else 0})
        print(f'{nom_fichier}: {round(total / 1024)} Ko, {len(nouvelles_prims)} morceau(x), '
              f'{len(sb["springs"]) if sb else 0} chaîne(s) de physique')

    with open(os.path.join(sortie, f'{prefixe}.json'), 'w') as f:
        json.dump({'tenue': prefixe, 'talon': talon, 'pieces': liste}, f, ensure_ascii=False, indent=2)
    print('talon :', talon)


if __name__ == '__main__':
    decouper(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4] if len(sys.argv) > 4 else 'tenue')
