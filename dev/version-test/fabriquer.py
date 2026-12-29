"""Fabrique la page de démonstration (Artefact) : l'aperçu, le module du MJ et des données d'exemple.
Usage : python3 dev/version-test/fabriquer.py sortie.html [fiches.json]"""
import sys, json, base64, pathlib, html
D = pathlib.Path(__file__).parent; dev = D.parent
def one(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:80]); return s.replace(a, b)
s = (dev / 'apercu.html').read_text()
s = one(s, '</style>', (dev / 'jeu-mj.css').read_text() + '''
.vt { margin: 0 0 1rem; padding: .7rem 1rem; border: 1px dashed var(--gold); border-radius: 3px; font-size: .92rem; line-height: 1.5; } .vt summary { cursor: pointer; font-weight: 600; } .vt p { margin: .5rem 0 0; }
</style>''')
F = json.loads(pathlib.Path(sys.argv[2]).read_text()) if len(sys.argv) > 2 else {'f': {}, 'i': {}}
img = 'data:image/svg+xml;base64,' + base64.b64encode((D / 'goryo.svg').read_bytes()).decode()
js = lambda v: json.dumps(v, ensure_ascii=False).replace('</', '<\\/')
s = one(s, "initPlaces();\ntry {", "initPlaces();\n" + (dev / 'jeu-mj-part.js').read_text()
  + f"\nconst GORYO_IMG = {js(img)}, EX_FICHES = {js(F['f'])}, EX_IMG = {js(F['i'])};\n" + (D / 'exemples.js').read_text() + "\ntry {")
s = one(s, 'const daysOf = id => {', 'const EX_JOURS = {};\nconst daysOf = id => { if (EX_JOURS[id]) return EX_JOURS[id];')
s = one(s, '''<p class="preview-note">Aperçu de l'interface : rien n'est enregistré ni envoyé sur Discord.</p>''',
  '''<details class="vt"><summary>Version test VERSION : rien n'est enregistré</summary><p>Tout ce que tu saisis disparaît quand tu fermes la page. Les contenus marqués « Exemple », la fiche de jeu et les contrats d'Unegen, l'historique et la météo des jours passés sont inventés. Choisis un joueur ci-dessous pour voir l'appli à sa place.</p>
      <p>Pas encore là : la Manifestation en cours, les signes et le tirage de la semaine, le Yokai caché derrière une actualité, le vote des dates, les lettres, la recopie depuis Journée RP et les envois sur Discord.</p></details>''')
s = one(s, "FP_RP = ['unegen'];", "FP_RP = [];")   # le site Fiches RP n'est pas joignable depuis la démonstration
s = one(s, 'Version test VERSION', 'Version test ' + (sys.argv[3] if len(sys.argv) > 3 else ''))
i = s.index('</title>') + 8
s = '<!DOCTYPE html>\n<html lang="fr">\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' + s[:i] + '\n<meta name="claude:search" content="Version test de l\'appli RP Chasse aux Yokais : Compendium, profils, Journal des entités et fiche d\'exemple du Goryō">' + s[i:]
pathlib.Path(sys.argv[1]).write_text(s)
print(len(s) // 1024, 'Ko')
