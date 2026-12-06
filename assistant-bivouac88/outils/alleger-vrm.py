#!/usr/bin/env python3
"""Allège un .vrm VRoid : retire la miniature (≈ 1,6 Mo, inutile sur le site)
et le rebond de poitrine (chaînes « Bust ») : sinon la poitrine bouge
autrement que les vêtements découpés et passe à travers.

Usage : python3 alleger-vrm.py entree.vrm sortie.vrm
"""
import json, struct, sys


def main(entree, sortie):
    f = open(entree, 'rb').read()
    l = struct.unpack('<I', f[12:16])[0]
    j = json.loads(f[20:20 + l])
    o = 20 + l
    B = f[o + 8:o + 8 + struct.unpack('<I', f[o:o + 4])[0]]

    meta = j['extensions']['VRMC_vrm']['meta']
    vue_retiree = None
    if 'thumbnailImage' in meta:
        img = j['images'][meta.pop('thumbnailImage')]
        vue_retiree = img['bufferView']
        # image vide de 1×1 pixel, pour ne pas renuméroter les images
        png = bytes.fromhex('89504e470d0a1a0a0000000d4948445200000001000000010806000000'
                            '1f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4ca0000000049454e44ae426082')
    sb = j['extensions'].get('VRMC_springBone')
    if sb: sb['springs'] = [s for s in sb.get('springs', []) if s.get('name') != 'Bust']
    nouveau = bytearray()
    for i, v in enumerate(j['bufferViews']):
        o = v.get('byteOffset', 0)
        data = png if i == vue_retiree else B[o:o + v['byteLength']]
        while len(nouveau) % 4: nouveau.append(0)
        v['byteOffset'] = len(nouveau); v['byteLength'] = len(data)
        nouveau += data
    while len(nouveau) % 4: nouveau.append(0)
    j['buffers'][0]['byteLength'] = len(nouveau)
    js = json.dumps(j, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(nouveau)
    with open(sortie, 'wb') as s:
        s.write(struct.pack('<4sII', b'glTF', 2, total))
        s.write(struct.pack('<I4s', len(js), b'JSON')); s.write(js)
        s.write(struct.pack('<I4s', len(nouveau), b'BIN\0')); s.write(nouveau)
    print(f'{sortie} : {len(f) // 1024} Ko → {total // 1024} Ko')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
