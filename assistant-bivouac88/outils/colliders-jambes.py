#!/usr/bin/env python3
"""Ajoute des « colliders » de jambes à un vêtement de la garde-robe, pour que
ses pans qui bougent (jupes, robes longues, pans de manteau) soient repoussés
par les cuisses et les tibias au lieu de passer au travers.

VRoid n'en met pas toujours (la robe longue de druide n'en avait aucun) :
les jambes traversaient alors la robe dès qu'elle marchait ou courait.

Usage : python3 colliders-jambes.py piece.vrm [autre.vrm ...]   (modifie en place)
"""
import sys
from importlib.machinery import SourceFileLoader
from pathlib import Path

rp = SourceFileLoader('rp', str(Path(__file__).with_name('recolorer-piece.py'))).load_module()

SPHERES = {  # os : (rayon, décalages vers le bas le long de l'os)
    'UpperLeg': (0.075, [0, -0.10, -0.20, -0.30]),
    'LowerLeg': (0.055, [0, -0.12, -0.24, -0.36]),
}

for chemin in sys.argv[1:]:
    j, B = rp.lire(chemin)
    vues = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
    sb = j.get('extensions', {}).get('VRMC_springBone')
    pans = [s for s in (sb or {}).get('springs', [])
            if 'Skirt' in j['nodes'][s['joints'][0]['node']].get('name', '')]
    if not pans:
        print(f'{chemin} : pas de pans mobiles, rien à faire'); continue
    nodes = {n.get('name'): i for i, n in enumerate(j['nodes'])}
    cols = sb.setdefault('colliders', []); groupes = sb.setdefault('colliderGroups', [])
    a_ajouter = []
    for cote in 'LR':
        for os_, (rayon, decal) in SPHERES.items():
            nom = f'J_Bip_{cote}_{os_}'
            if nom not in nodes: continue
            g = next((k for k, x in enumerate(groupes) if x.get('name') == nom), None)
            if g is None:
                debut = len(cols)
                for dy in decal:
                    cols.append({'node': nodes[nom], 'shape': {'sphere': {'offset': [0, dy, 0], 'radius': rayon}}})
                groupes.append({'name': nom, 'colliders': list(range(debut, len(cols)))})
                g = len(groupes) - 1
            a_ajouter.append(g)
    for s in pans:
        s['colliderGroups'] = sorted(set(s.get('colliderGroups', [])) | set(a_ajouter))
    rp.ecrire(chemin, j, vues)
    print(f'{chemin} : {len(pans)} pans mobiles, {len(a_ajouter)} groupes de jambes')
