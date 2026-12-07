#!/usr/bin/env python3
"""Allège le corps de base de Niamh (niamh-base.vrm).

Ce qui pèse : les « morceaux de visage » (morph targets) que VRoid exporte,
57 en tout, dont le site n'utilise qu'une partie. Ce script :
  1. ne garde que les morceaux listés dans GARDER (le reste est retiré,
     et les expressions du VRM sont renumérotées) ;
  2. range ceux qui restent en « creux » (sparse) : seuls les points du
     visage qui bougent vraiment sont stockés, pas les 4 000 points ;
  3. stocke les poids d'os sur 1 octet au lieu de 4 (précision 1/255,
     invisible) ;
  4. passe les grosses textures opaques (peau, relief) en JPEG qualité 92 ;
  5. repacke le fichier sans les données devenues inutiles.

Usage : python3 alleger-visage.py entree.vrm sortie.vrm
"""
import json, struct, sys
import numpy as np
from importlib.machinery import SourceFileLoader
from pathlib import Path

rp = SourceFileLoader('rp', str(Path(__file__).with_name('recolorer-piece.py'))).load_module()

# Morceaux de visage gardés : ceux des expressions de VRoid (visage entier),
# le clignement, les voyelles, et ceux des expressions maison de Niamh
# (clin d'œil, sourire malicieux, moue, yeux écarquillés : voir character.js).
GARDER = [
    'Fcl_ALL_Neutral', 'Fcl_ALL_Angry', 'Fcl_ALL_Fun', 'Fcl_ALL_Joy', 'Fcl_ALL_Sorrow', 'Fcl_ALL_Surprised',
    'Fcl_EYE_Close', 'Fcl_EYE_Close_R', 'Fcl_EYE_Close_L',
    'Fcl_MTH_A', 'Fcl_MTH_I', 'Fcl_MTH_U', 'Fcl_MTH_E', 'Fcl_MTH_O',
    # expressions maison
    'Fcl_BRW_Angry', 'Fcl_BRW_Fun', 'Fcl_BRW_Surprised', 'Fcl_BRW_Sorrow',
    'Fcl_EYE_Joy_R', 'Fcl_EYE_Spread',
    'Fcl_MTH_Small', 'Fcl_MTH_Fun', 'Fcl_MTH_Sorrow', 'Fcl_MTH_SkinFung_R',
]

TYPES = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
DT = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8, 5122: np.int16, 5120: np.int8}


def main(entree, sortie):
    j, B = rp.lire(entree)
    vues = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
    acc = j['accessors']

    def lire_acc(i):
        a = acc[i]
        n = TYPES[a['type']]
        v = j['bufferViews'][a['bufferView']]
        data = vues[a['bufferView']]
        stride = v.get('byteStride')
        dt = np.dtype(DT[a['componentType']])
        off = a.get('byteOffset', 0)
        if stride and stride != dt.itemsize * n:
            raw = np.frombuffer(data, np.uint8)
            return np.stack([np.frombuffer(raw[off + k * stride: off + k * stride + dt.itemsize * n].tobytes(), dt)
                             for k in range(a['count'])])
        return np.frombuffer(data, dt, a['count'] * n, off).reshape(a['count'], n)

    def nouvelle_vue(data):
        vues.append(bytes(data))
        j['bufferViews'].append({'buffer': 0, 'byteLength': len(data)})
        return len(j['bufferViews']) - 1

    # --- 1. morceaux de visage gardés ---
    renum = {}  # mesh index -> {ancien index de target: nouveau}
    for mi, m in enumerate(j['meshes']):
        noms = (m.get('extras') or {}).get('targetNames')
        prim0 = m['primitives'][0]
        if not noms or not prim0.get('targets'):
            continue
        garder = [k for k, nom in enumerate(noms) if nom in GARDER]
        manque = set(GARDER) - {noms[k] for k in garder}
        if manque:
            print('absents :', sorted(manque))
        renum[mi] = {old: new for new, old in enumerate(garder)}
        m['extras']['targetNames'] = [noms[k] for k in garder]
        for p in m['primitives']:
            p['targets'] = [p['targets'][k] for k in garder]
            if (p.get('extras') or {}).get('targetNames'):
                p['extras']['targetNames'] = [noms[k] for k in garder]
        if m.get('weights'):
            m['weights'] = [m['weights'][k] for k in garder]
        print(f"{m['name']} : {len(garder)} morceaux gardés sur {len(noms)}")

    noeud_mesh = {i: n.get('mesh') for i, n in enumerate(j['nodes'])}
    vrm = j['extensions']['VRMC_vrm']
    for groupe in vrm['expressions'].values():
        for nom, e in groupe.items():
            binds = []
            for b in e.get('morphTargetBinds', []):
                r = renum.get(noeud_mesh.get(b['node']))
                if r is None:
                    binds.append(b)
                elif b['index'] in r:
                    binds.append({**b, 'index': r[b['index']]})
                else:
                    print(f'expression {nom} : morceau {b["index"]} retiré')
            if 'morphTargetBinds' in e:
                e['morphTargetBinds'] = binds

    # --- 2. morceaux en creux (sparse) ---
    deja = set()
    for mi in renum:
        for p in j['meshes'][mi]['primitives']:
            for t in p['targets']:
                for attr, ai in t.items():
                    if ai in deja:
                        continue
                    deja.add(ai)
                    a = acc[ai]
                    if 'bufferView' not in a:
                        continue
                    val = lire_acc(ai).astype(np.float32)
                    idx = np.nonzero(np.abs(val).max(axis=1) > 1e-7)[0].astype(np.uint32)
                    if len(idx) * 7 > a['count'] * 3 * 0.9:  # pas rentable
                        continue
                    if len(idx) == 0:
                        idx = np.array([0], np.uint32)
                    grand = idx.max() > 65535
                    ind = idx.astype(np.uint32 if grand else np.uint16)
                    vi = nouvelle_vue(ind.tobytes())
                    vv = nouvelle_vue(val[idx].astype(np.float32).tobytes())
                    del a['bufferView']
                    a.pop('byteOffset', None)
                    a['sparse'] = {'count': int(len(idx)),
                                   'indices': {'bufferView': vi, 'componentType': 5125 if grand else 5123},
                                   'values': {'bufferView': vv}}

    # --- 3. poids d'os sur 1 octet ---
    deja = set()
    for m in j['meshes']:
        for p in m['primitives']:
            ai = p['attributes'].get('WEIGHTS_0')
            if ai is None or ai in deja or acc[ai]['componentType'] != 5126:
                continue
            deja.add(ai)
            w = lire_acc(ai).astype(np.float64)
            s = w.sum(axis=1, keepdims=True)
            s[s == 0] = 1
            w = w / s * 255
            q = np.floor(w).astype(np.int32)
            reste = 255 - q.sum(axis=1)
            ordre = np.argsort(-(w - q), axis=1)
            for k in range(4):
                plus = reste > k
                q[np.arange(len(q))[plus], ordre[plus, k]] += 1
            a = acc[ai]
            a['bufferView'] = nouvelle_vue(q.astype(np.uint8).tobytes())
            a['byteOffset'] = 0
            a['componentType'] = 5121
            a['normalized'] = True
            a.pop('min', None); a.pop('max', None)

    # --- 4. grosses textures sans transparence en JPEG (peau, relief) ---
    import io
    from PIL import Image
    for im in j.get('images', []):
        if 'bufferView' not in im or len(vues[im['bufferView']]) < 90_000:
            continue
        img = Image.open(io.BytesIO(vues[im['bufferView']]))
        if img.mode in ('RGBA', 'LA') and np.asarray(img.convert('RGBA'))[..., 3].min() < 255:
            continue
        o = io.BytesIO()
        img.convert('RGB').save(o, 'JPEG', quality=92, subsampling=0, optimize=True)
        if len(o.getvalue()) < len(vues[im['bufferView']]):
            vues[im['bufferView']] = o.getvalue()
            j['bufferViews'][im['bufferView']]['byteLength'] = len(o.getvalue())
            im['mimeType'] = 'image/jpeg'
            print(f"texture {im.get('name')} : JPEG {len(o.getvalue()) // 1024} Ko")

    # --- 5. repack : seulement les vues encore utilisées ---
    utiles = set()
    for a in acc:
        if 'bufferView' in a:
            utiles.add(a['bufferView'])
        if 'sparse' in a:
            utiles.add(a['sparse']['indices']['bufferView'])
            utiles.add(a['sparse']['values']['bufferView'])
    for im in j.get('images', []):
        if 'bufferView' in im:
            utiles.add(im['bufferView'])
    # accessoires orphelins (morceaux retirés) : on les vide
    references = set()
    def ref(x):
        if isinstance(x, dict):
            for k, v in x.items():
                if k in ('attributes',) or k == 'targets':
                    pass
                ref(v)
        elif isinstance(x, list):
            for v in x:
                ref(v)
    for m in j['meshes']:
        for p in m['primitives']:
            references.update(p['attributes'].values())
            if 'indices' in p:
                references.add(p['indices'])
            for t in p.get('targets', []):
                references.update(t.values())
    for s in j.get('skins', []):
        if 'inverseBindMatrices' in s:
            references.add(s['inverseBindMatrices'])
    for an in j.get('animations', []):
        for sm in an['samplers']:
            references.update([sm['input'], sm['output']])
    for i, a in enumerate(acc):
        if i not in references:
            a.pop('bufferView', None); a.pop('byteOffset', None); a.pop('sparse', None)
            a['count'] = 1
            a.pop('min', None); a.pop('max', None)
    utiles = set()
    for a in acc:
        if 'bufferView' in a:
            utiles.add(a['bufferView'])
        if 'sparse' in a:
            utiles.add(a['sparse']['indices']['bufferView'])
            utiles.add(a['sparse']['values']['bufferView'])
    for im in j.get('images', []):
        if 'bufferView' in im:
            utiles.add(im['bufferView'])
    ordre = sorted(utiles)
    nouv = {o: n for n, o in enumerate(ordre)}
    j['bufferViews'] = [j['bufferViews'][o] for o in ordre]
    vues = [vues[o] for o in ordre]
    for a in acc:
        if 'bufferView' in a:
            a['bufferView'] = nouv[a['bufferView']]
        if 'sparse' in a:
            a['sparse']['indices']['bufferView'] = nouv[a['sparse']['indices']['bufferView']]
            a['sparse']['values']['bufferView'] = nouv[a['sparse']['values']['bufferView']]
    for im in j.get('images', []):
        if 'bufferView' in im:
            im['bufferView'] = nouv[im['bufferView']]
    rp.ecrire(sortie, j, vues)
    print(f'{entree} → {sortie} : {Path(entree).stat().st_size // 1024} Ko → {Path(sortie).stat().st_size // 1024} Ko')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
