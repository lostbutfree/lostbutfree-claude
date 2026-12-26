# Assemble Lost in Frames : lost-in-frames/ (index.html en un seul fichier + les fichiers de l'app installable de web/).
# À lancer après tout changement ici ou dans compte/ : python3 source-lost-in-frames/build.py
# Le même résultat sert au site de test et au vrai site : c'est l'adresse de la page qui choisit la base (compte/sync_firebase.js).
import base64, hashlib, pathlib, re, shutil
ici = pathlib.Path(__file__).resolve().parent
site = ici.parent
sortie = site / 'lost-in-frames'
lire = lambda p: p.read_text(encoding='utf-8').replace('</script', '<\\/script')
src = lambda n: lire(ici / 'src' / n)
compte = lambda n: lire(site / 'compte' / n)   # le compte est le même que sur le reste du site : une seule version du code

# numéro affiché en pied de page : celui du site (commun.js), jamais un autre
version_app = re.search(r"VERSION = '(v[\d.]+)'", (site / 'commun.js').read_text(encoding='utf-8')).group(1)
out = (ici / 'src/app_template.html').read_text(encoding='utf-8')
for nom, contenu in {
    '__SCAN_LOGIC__': src('scan_logic.js'), '__KV_COMPTE__': compte('kv.js'), '__CRYPTO__': compte('crypto.js'),
    '__SYNC__': compte('sync_firebase.js') + '\n' + src('sync_engine.js'), '__ACCOUNT__': compte('account.js'),
    '__SEED__': (ici / 'src/seed_empty.json').read_text(encoding='utf-8').replace('</', '<\\/'), '__LIF_VERSION__': version_app,
}.items():
    if nom not in out:
        raise SystemExit('repère absent du gabarit : ' + nom)
    out = out.replace(nom, contenu)

# Protection CSP : seuls les scripts de l'app (empreintes calculées ici) et les services utilisés
# (TMDB, Wikipédia pour les bios, connexion et base Firebase, mesure d'audience Cloudflare) sont permis ; tout script injecté ou tout autre envoi est bloqué.
empreintes = sorted({"'sha256-" + base64.b64encode(hashlib.sha256(m.encode('utf-8')).digest()).decode() + "'"
                     for m in re.findall(r'<script>(.*?)</script>', out, re.S)})
csp = ("default-src 'self'; script-src 'self' https://static.cloudflareinsights.com " + ' '.join(empreintes) + "; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' data: blob: https://image.tmdb.org; font-src 'self'; "
       "connect-src 'self' https://api.themoviedb.org https://image.tmdb.org https://www.wikidata.org https://fr.wikipedia.org https://identitytoolkit.googleapis.com "
       "https://securetoken.googleapis.com https://firestore.googleapis.com https://cloudflareinsights.com; "
       "worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'")
out = out.replace('__CSP__', '<meta http-equiv="Content-Security-Policy" content="' + csp + '">\n', 1)

# cle-tmdb.js n'est pas à nous : le robot « Clé TMDB » l'écrit depuis le secret GitHub. On le garde tel quel.
cle = sortie / 'cle-tmdb.js'
garde = cle.read_text(encoding='utf-8') if cle.exists() else "window.LIF_TMDB = '';\n"
if sortie.exists():
    shutil.rmtree(sortie)
shutil.copytree(ici / 'web', sortie)
(sortie / 'index.html').write_text(out, encoding='utf-8')
# la version du service worker change dès qu'un fichier de l'app change
h = hashlib.sha256()
for f in sorted(p for p in sortie.rglob('*') if p.is_file() and p.name != 'sw.js'):
    h.update(f.relative_to(sortie).as_posix().encode()); h.update(f.read_bytes())
version = h.hexdigest()[:12]
sw = sortie / 'sw.js'
sw.write_text(sw.read_text(encoding='utf-8').replace('__VERSION__', version), encoding='utf-8')
cle.write_text(garde, encoding='utf-8')
print('lost-in-frames/index.html :', len(out), 'octets ·', version_app, '· copie', version)
