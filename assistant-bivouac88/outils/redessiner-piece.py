#!/usr/bin/env python3
"""Redessine toutes les textures d'un vêtement de la garde-robe, pour qu'il
soit 100 % à nous (outil générique, pour toute nouvelle pièce Booth faite
de textures posées sur les vêtements de VRoid).

Pour chaque texture :
  1. on garde seulement où le tissu est visible, bord lissé (les petites
     découpes, trous et festons disparaissent) ;
  2. on garde les grandes zones de couleur (celles que Tito a choisies),
     elles aussi lissées : poches, lacets, motifs, ombres peintes et petits
     détails du créateur disparaissent ;
  3. on redessine : couleur unie + grain de tissu maison, une couture sombre
     au bord de chaque zone et des points de couture dorés le long des bords.

Usage : python3 redessiner-piece.py piece.vrm [piece2.vrm ...] [--apercus dossier]
(réécrit les fichiers donnés)
"""
import io, sys
import numpy as np
from PIL import Image, ImageFilter
from importlib.machinery import SourceFileLoader
from pathlib import Path

ICI = Path(__file__).parent
rp = SourceFileLoader('rp', str(ICI / 'recolorer-piece.py')).load_module()
dc = SourceFileLoader('dc', str(ICI / 'dessiner-robe-capuche.py')).load_module()

MIN_OCTETS = 1000  # les petites images techniques de VRoid (1 px) restent


def kmoyennes(px, k, tours=12):
    rng = np.random.default_rng(1)
    centres = px[rng.choice(len(px), k, replace=False)]
    for _ in range(tours):
        d = ((px[:, None, :] - centres[None, :, :]) ** 2).sum(-1)
        lab = d.argmin(1)
        for i in range(k):
            if (lab == i).any():
                centres[i] = np.median(px[lab == i], axis=0)
    return centres, lab


def lisser(masque, rayon):
    m = Image.fromarray((masque * 255).astype(np.uint8))
    if rayon >= 1:
        taille = int(rayon) * 2 + 1
        m = m.filter(ImageFilter.MaxFilter(taille)).filter(ImageFilter.MinFilter(taille))  # ferme les trous
        m = m.filter(ImageFilter.MinFilter(taille)).filter(ImageFilter.MaxFilter(taille))  # retire les détails fins
    m = m.filter(ImageFilter.GaussianBlur(max(1.0, rayon / 2)))
    return (np.array(m) > 127).astype(np.float32)


def redessiner(img):
    a = np.array(img.convert('RGBA')).astype(np.float32) / 255
    h, w = a.shape[:2]
    echelle = w / 1024
    visible = lisser((a[:, :, 3] > 0.5).astype(np.float32), 10 * echelle)
    if visible.sum() < 50:
        return Image.new('RGBA', img.size, (0, 0, 0, 0))
    px = a[:, :, :3][visible > 0.5]
    # au plus 4 grandes zones de couleur ; on fusionne celles qui se ressemblent
    k = min(4, max(1, len(px) // 2000))
    centres, lab = kmoyennes(px.copy(), k)
    zones = np.full((h, w), -1)
    zones[visible > 0.5] = lab
    ordre = sorted(range(k), key=lambda i: -(zones == i).sum())
    rgb = dc.remplir(visible, tuple((centres[ordre[0]] * 255).astype(int)), 0.04)
    rayon_zone = 6 * echelle
    for i in ordre[1:]:
        z = (zones == i).astype(np.float32)
        if z.sum() < (40 * echelle) ** 2:  # zone trop petite : un détail du créateur
            continue
        # une vraie autre couleur (pas juste une ombre peinte plus sombre/claire)
        c0, c1 = centres[ordre[0]], centres[i]
        teinte = np.abs((c1 - c1.mean()) - (c0 - c0.mean())).max()
        if teinte < 0.07:
            continue
        z = lisser(z, rayon_zone) * visible
        rgb = dc.poser(rgb, z, tuple((centres[i] * 255).astype(int)), 1)
        bord = dc.distance_bord(z, 3)
        rgb = rgb * (1 - 0.35 * ((bord > 0) & (bord <= 1.6)))[:, :, None]  # petite couture sombre
    d = dc.distance_bord(visible, int(14 * echelle) + 2)
    y, x = np.mgrid[0:h, 0:w]
    pas = max(3, int(7 * echelle))
    points = ((d > 8 * echelle) & (d <= 8 * echelle + max(1.5, 2 * echelle)) & (((x + y) // pas) % 2 == 0))
    rgb = dc.poser(rgb, points.astype(np.float32), dc.OR_DOUX, 0.7)
    rgb = rgb * (1 - 0.3 * ((d > 0) & (d <= 1.6 * max(1, echelle))))[:, :, None]
    return dc.vers_image(rgb, visible)


def main():
    args = sys.argv[1:]
    apercus = None
    if '--apercus' in args:
        i = args.index('--apercus'); apercus = Path(args[i + 1]); del args[i:i + 2]
    for chemin in args:
        j, B = rp.lire(chemin)
        vues = [B[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']] for v in j['bufferViews']]
        for img in j['images']:
            vue = vues[img['bufferView']]
            if len(vue) < MIN_OCTETS or img.get('name') in ('Thumbnail',):
                continue
            neuf = redessiner(Image.open(io.BytesIO(vue)))
            t = io.BytesIO()
            neuf.save(t, 'PNG', optimize=True)
            vues[img['bufferView']] = t.getvalue()
            img['mimeType'] = 'image/png'
            if apercus:
                neuf.save(apercus / f"{Path(chemin).stem}-{img.get('name')}.png")
        rp.ecrire(chemin, j, vues)
        print(chemin, 'redessiné')


if __name__ == '__main__':
    main()
