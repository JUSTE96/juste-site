#!/usr/bin/env python3
"""Génère les fiches métiers à partir de donnees/rome-metiers.json (ROME 4.0, France Travail, Licence Ouverte).

  python3 outils/fiches-metiers.py   (demande aussi node, pour les lettres)

Écrit : metiers/<slug>.html (une page par métier), la liste de metiers.html (entre le chapeau et l'encart final),
moteur/metiers.mjs (repères de l'atelier) et les adresses des fiches dans sitemap.xml.
Les repères viennent du référentiel, mis en forme par les règles ci-dessous. La rubrique « La base du métier » vient de donnees/bases/ :
une trame écrite avec l'aide d'une IA, à relire et à confirmer par la personne (voir donnees/bases/LISEZ-MOI.txt).
"""
import html, json, re, pathlib, subprocess, unicodedata

from typographie import desserrer

RACINE = pathlib.Path(__file__).resolve().parent.parent


def capitales(x):
    """Le ROME écrit « Etablir », « Etre », « Etat » : en français, la capitale garde son accent (« Établir », « Être », « État »)."""
    if isinstance(x, dict):
        return {k: v if k in ("code", "slug") else capitales(v) for k, v in x.items()}
    if isinstance(x, list):
        return [capitales(v) for v in x]
    if not isinstance(x, str):
        return x
    # E suivi d'une seule consonne (ou de ch, cl, cr, gl, pl, pr, qu, tr…) puis d'une voyelle. « Electre » est un nom de logiciel.
    return re.sub(r"\bE(?!lectre\b|mail|vent\b|ditor)(?=(?:ch|cl|cr|gl|pl|pr|qu|tr|bl|br|dr|[bcdfgjklmnprstvz])[aeiouyéèêâîôû]|thique)",
                  lambda mo: "Ê" if re.match(r"E(tre|tes)\b", x[mo.start():]) else "É", x)


DONNEES = [capitales(m) for m in json.loads((RACINE / "donnees" / "rome-metiers.json").read_text())["metiers"]]
V_PAGES = "20"          # pages.css?v=… (à garder égal à celui des autres pages)
V_OFFRES = "7"          # offres.js?v=…
V_FICHE_CV = "1"        # fiche-cv.js?v=…
V_MODELES_CV = "3"      # modeles-cv.css?v=… (à garder égal à celui de modeles.html)
CHROME = "https://chromewebstore.google.com/detail/bgdhendedbikcjndmjladddmgkkiaakl"

FAMILLES = [
    ("logistique", "camion", "Logistique et transport"),
    ("commerce", "panier", "Commerce, vente et métiers de bouche"),
    ("restauration", "toque", "Hôtellerie, restauration et tourisme"),
    ("sante", "coeur", "Santé, social, éducation et sport"),
    ("administratif", "dossier", "Administratif, gestion, RH et droit"),
    ("banque", "euro", "Banque, assurance et immobilier"),
    ("numerique", "ecran", "Numérique, communication et médias"),
    ("batiment", "casque", "Bâtiment et travaux"),
    ("industrie", "engrenage", "Industrie et maintenance"),
    ("agriculture", "feuille", "Agriculture, nature et animaux"),
    ("services", "bouclier", "Services, propreté et sécurité"),
]
NOM_FAMILLE = {f: n for f, _, n in FAMILLES}

e = lambda s: html.escape(str(s), quote=True)


def _courants(x, vus):
    """Les mots que le référentiel écrit aussi en minuscules : ceux-là ne sont ni une marque, ni un logiciel, ni un lieu."""
    if isinstance(x, str):
        vus.update(re.findall(r"(?<![\w'’-])[a-zà-ÿœ]{2,}(?!\w)", x))
    elif isinstance(x, (dict, list)):
        for v in (x.values() if isinstance(x, dict) else x):
            _courants(v, vus)
    return vus


COURANTS = _courants(DONNEES, set())
COURANTS |= {"argumentation", "nourrissons", "polyactivité", "prestataire", "équilibreuse", "écoute", "anatomie", "édition", "ponceuses", "phytothérapie", "orthogénie", "toxicologie", "traumatologie", "phoniatrie", "typologie",
             "cryptologie", "infogérance", "connectique", "encres", "institution", "divertissements", "sténotypie", "écosystème", "économétrie", "biocontamination", "vignobles", "électricité", "électromécanique"}


def fil(liste):
    """Des intitulés mis bout à bout dans une phrase : une seule majuscule, et des points-virgules quand un intitulé contient déjà une virgule."""
    def doux(x):
        w = re.match(r"[^\W\d_]+", x)
        return x[0].lower() + x[1:] if w and w.group(0)[1:].islower() and w.group(0).lower() in COURANTS else x
    liste = list(liste)
    return (" ; " if any("," in re.sub(r"\([^)]*\)", "", x) for x in liste) else ", ").join([*liste[:1], *(doux(x) for x in liste[1:])])


def plier(s):
    return unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()


def masculin(t):
    t = t.strip()
    if " / " not in t:
        return t
    a, b = t.split(" / ", 1)
    if a.lower().startswith("homme "):
        return b.strip()
    return " ".join([a.strip()] + b.split()[len(a.split()):])


def minuscule(nom):
    """« Aide-soignant » -> « aide-soignant » ; les sigles (« UX », « BIM ») gardent leurs capitales."""
    return nom if len(nom) > 1 and nom[1].isupper() else nom[0].lower() + nom[1:]


def de(nom):
    n = minuscule(nom)
    return ("d'" if plier(n[0]) in "aeiouyh" else "de ") + n


def infinitif(t):
    mot, _, reste = t.partition(" ")
    return (mot[0].lower() + mot[1:] + " " + reste).strip()


def phrase1(t):
    m = re.match(r"(.+?[.!?])(\s|$)", t)
    return (m.group(1) if m else t).strip()


def coeur(m):
    return [i["t"] for g in m["savoirFaire"] for i in g["items"] if i["c"]]


def autres(m):
    return [i["t"] for g in m["savoirFaire"] for i in g["items"] if not i["c"]]


def savoirs(m):
    return [x for c in m["savoirs"] for x in c["items"]]


def certifs(m):
    return [x for c in m["savoirs"] if c["cat"].startswith("Certifications") for x in c["items"]]


def outils_savoirs(m):
    """Ce que la personne connaît ou utilise. Les diplômes et les habilitations ont leur propre liste."""
    return [x for c in m["savoirs"] if not c["cat"].startswith("Certifications") for x in c["items"]]


HABILITATION = re.compile(r"caces|\bpermis de conduire|habilitation|attestation d'aptitude|autorisation|\bssiap|\bsst\b|\bfimo\b|\bfco\b|\badr\b|premiers secours|secours civiques|certiphyto", re.I)


def titres(m):
    """Habilitations d'abord, puis diplômes. Les titres propres à un territoire et les CACES remplacés en 2020 restent dans le référentiel complet."""
    ls = [x for x in certifs(m) if "Polynésie" not in x and not re.search(r"R ?\.?(?:3[78]\d|390)\b", x)]
    return [x for x in ls if HABILITATION.search(x)] + [x for x in ls if not HABILITATION.search(x)]


def bloc_savoirs(m):
    sv, ti = outils_savoirs(m), titres(m)
    return (f'<h3>Savoirs et outils</h3><div class="chips">{chips(sv[:10])}</div>' if sv else "") + (
        f'\n        <h3>Diplômes, titres et habilitations</h3><p class="muted small">Cités par le référentiel. L\'offre dit lequel est exigé, s\'il y en a un : écrivez seulement ceux que vous avez, avec l\'année.</p><div class="chips">{chips(ti[:8])}</div>' if ti else "")


def pratique(m):
    ordre = ["Horaires et durée du travail", "Conditions de travail et risques professionnels", "Statut d'emploi", "Types de structures", "Lieux et déplacements", "Publics spécifiques"]
    prat = [(c, contexte(m, c)) for c in ordre if contexte(m, c)]
    prat += [(c["cat"], c["items"]) for c in m["contextes"] if c["cat"] not in ordre]
    lis = "".join(f"<li><strong>{e(c)}</strong><br>{e(fil(i))}</li>" for c, i in prat)
    if m["secteurs"]:
        lis += f"<li><strong>Secteurs</strong><br>{e(fil(m['secteurs']))}</li>"
    return lis


def conseil_outils(m):
    o = outils_savoirs(m)[:4]
    return f"<li><strong>Les outils et savoirs nommés.</strong> {e(fil(o))} : citez ceux que vous maîtrisez vraiment, dans une rubrique Compétences.</li>" if o else ""


VERIFIE = "<strong>Ce que JusteCV vérifie :</strong> chaque exigence de l'offre, une par une, avec la ligne de votre CV qui la prouve. Ce qui n'est pas prouvé est retiré et signalé, jamais inventé. L'atelier ajoute le gain de chaque point à travailler, la lisibilité de votre CV et les questions d'entretien probables pour l'offre."


def contexte(m, cat):
    for c in m["contextes"]:
        if c["cat"] == cat:
            return c["items"]
    return []


PAR_CODE = {m["code"]: m for m in DONNEES}
EXISTANTS = json.loads((RACINE / "donnees" / "existants.json").read_text())   # fiches écrites avant ce générateur

# Le ROME colle les phrases de ses définitions : « … des patients Réalise des soins … ». On remet le point.
PROTEGES = {"État", "France", "Travail", "Union", "Europe", "Internet", "Fonction", "Publique"}


def ponctuer(t):
    def remet(mo):
        mot = mo.group(2)
        if mot in PROTEGES:
            return mo.group(0)
        return mo.group(1) + ". " + mot
    t = re.sub(r"([a-zà-ÿ0-9)])\s+([A-ZÉÈÀ][a-zà-ÿ'’-]+(?:e|t|ent|it|nt)\b)", remet, t.strip())
    return t


for _m in DONNEES:
    _m["definition"] = ponctuer(_m["definition"])

TETE = """<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{titre}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="https://justecv.fr/metiers/{slug}.html">
<meta property="og:type" content="website"><meta property="og:site_name" content="JusteCV"><meta property="og:title" content="{titre}"><meta property="og:description" content="{desc}"><meta property="og:image" content="https://justecv.fr/assets/og.png"><meta property="og:url" content="https://justecv.fr/metiers/{slug}.html"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../favicon-32.png" type="image/png">
<link rel="apple-touch-icon" href="../apple-touch-icon.png">
<meta name="theme-color" content="#f7f4ef">
<link rel="preload" href="../fonts/schibsted-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="../fonts/lora-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="../pages.css?v={vp}">
<script type="application/ld+json">{ld}</script>
<link rel="stylesheet" href="../nuit.css?v=3">
<script src="../nuit.js?v=6"></script>
<link rel="manifest" href="../manifest.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="JusteCV">
<script src="../appli.js?v=1" defer></script>
</head>
<body><a class="sr-lien" href="#contenu">Aller au contenu</a>
<header class="nav"><div class="wrap">
  <a class="logo" href="../" aria-label="JusteCV, accueil"><span>Juste</span><span class="cv">CV</span></a>
  <nav class="nav-links" aria-label="Pages"><a href="../metiers.html" aria-current="page">Métiers</a><a href="../modeles.html">Modèles</a><a href="../guides.html">Guides</a><a href="../suivi.html">Suivi</a><a href="../atelier.html">Atelier</a><a href="../#prix">Prix</a></nav>
  <a class="btn btn-primary btn-sm nav-cta" href="../atelier.html">Mesurer une offre</a>
  <details class="nav-menu"><summary aria-label="Menu"><span></span><span></span><span></span></summary><nav aria-label="Pages (mobile)"><a href="../">Accueil</a><a href="../atelier.html">Atelier</a><a href="../modeles.html">Modèles de CV</a><a href="../app/">Analyse complète</a><a href="../metiers.html" aria-current="page">Métiers</a><a href="../situations.html">Par situation</a><a href="../guides.html">Guides</a><a href="../offres.html">Trouver une offre</a><a href="../comparer.html">Comparer des offres</a><a href="../suivi.html">Suivi</a><a href="../entretien.html">Entretien</a><a href="../groupes.html">Pour un groupe</a><a href="../#prix">Prix</a><a href="{chrome}" target="_blank" rel="noopener">Extension Chrome</a></nav></details>
</div></header>
"""

PIED = """<footer class="pied-site"><div class="wrap pied-grille">
  <div class="pied-tete"><a class="pied-marque" href="../" aria-label="JusteCV, accueil">Juste<span>CV</span></a><p class="pied-devise">Votre CV dit la vérité. Nous vous aidons à mieux la dire, jamais à l'arranger.</p></div>
  <nav aria-label="Pied de page"><div><h2>L'outil</h2><a href="../atelier.html">Atelier</a><a href="../app/">Analyse complète</a><a href="../offres.html">Trouver une offre</a><a href="../comparer.html">Comparer des offres</a><a href="../suivi.html">Suivi des candidatures</a><a href="../entretien.html">Entraînement à l'entretien</a><a href="../groupes.html">Atelier pour un groupe</a><a href="{chrome}" target="_blank" rel="noopener">Extension Chrome</a></div><div><h2>Repères</h2><a href="../metiers.html">Métiers</a><a href="../situations.html">Par situation</a><a href="../modeles.html">Modèles de CV</a><a href="../guides.html">Guides</a><a href="../#apropos">À propos</a><a href="../#faq">Questions</a></div><div><h2>Cadre</h2><a href="../mentions-legales.html">Mentions légales</a><a href="../cgv.html">CGV</a><a href="../confidentialite.html">Confidentialité</a><a href="mailto:contact@justecv.fr">contact@justecv.fr</a></div></nav>
  <p class="pied-bas"><span>© JusteCV</span><span>Bêta gratuite, éditée par un particulier</span></p>
</div><div class="wrap"><p class="src">Données : ROME 4.0 version 62 (France Travail, <a href="https://www.data.gouv.fr/fr/datasets/repertoire-operationnel-des-metiers-et-des-emplois-rome/" target="_blank" rel="noopener">Licence Ouverte</a>), offres d'emploi publiées par France Travail, RNCP (France compétences), enquête BMO 2026. Pages générées automatiquement, sans IA, à partir de ces données. JusteCV utilise une IA pour l'analyse des offres : relisez toujours votre CV avant de l'envoyer.</p></div></footer>
<script src="../passage.js?v=5" defer></script>
<script type="module" src="../offres.js?v={vo}"></script>
</body>
</html>
"""


def chips(liste, classe=None):
    return "".join(f'<span{" class=" + chr(34) + classe + chr(34) if classe else ""}>{e(x)}</span>' for x in liste)


def recherches(m):
    """Recherches en direct sur les grands sites d'offres, préremplies avec l'intitulé : rien n'est stocké ici."""
    q = m["nom"]
    from urllib.parse import quote
    liens = [
        ("France Travail", f"https://candidat.francetravail.fr/offres/recherche?motsCles={quote(q)}&offresPartenaires=true&tri=1"),
        ("Indeed", f"https://fr.indeed.com/emplois?q={quote(q)}&sort=date"),
        ("HelloWork", f"https://www.hellowork.com/fr-fr/emploi/recherche.html?k={quote(q)}"),
        ("Welcome to the Jungle", f"https://www.welcometothejungle.com/fr/jobs?query={quote(q)}"),
    ]
    return "".join(f'<a class="btn btn-ghost btn-sm" data-site="{e(n)}" href="{e(u)}" target="_blank" rel="noopener">{e(n)}</a> ' for n, u in liens).strip()


def questions(m):
    q = []
    for sf in coeur(m)[:3] or autres(m)[:3]:
        q.append(f"Racontez une situation où vous avez dû {e(infinitif(sf))}. Qu'avez-vous fait, et avec quel résultat ?")
    if m["savoirEtre"]:
        q.append(f"Donnez un exemple précis où vous avez su {e(infinitif(m['savoirEtre'][0]))}.")
    c = titres(m)
    if c and HABILITATION.search(c[0]):
        q.append(f"Avez-vous une habilitation ou un permis utile au poste, par exemple « {e(c[0])} » ? Ayez l'intitulé exact, la date et, s'il y a lieu, le numéro sous la main.")
    elif c:
        q.append("Quel diplôme ou titre vous a préparé à ce métier ? Ayez l'intitulé exact et l'année d'obtention sous la main.")
    h = contexte(m, "Horaires et durée du travail")
    if h:
        q.append(f"Le poste peut demander : {e(', '.join(x[0].lower() + x[1:] for x in h[:3]))}. Quelles sont vos disponibilités ?")
    q.append(f"Pourquoi le métier {de(m['nom'])}, et pourquoi cette structure plutôt qu'une autre ?")
    return "".join(f"<li>{x}</li>" for x in q)


def par_enjeu(m):
    blocs = []
    for g in m["savoirFaire"]:
        blocs.append(f'<h4>{e(g["enjeu"])}</h4><ul class="plain small enjeu">' + "".join(
            f'<li{" class=" + chr(34) + "core" + chr(34) if i["c"] else ""}>{e(i["t"])}</li>' for i in g["items"]) + "</ul>")
    for c in m["savoirs"]:
        blocs.append(f'<h4>{e(c["cat"])}</h4><ul class="plain small enjeu">' + "".join(f"<li>{e(x)}</li>" for x in c["items"]) + "</ul>")
    n = sum(len(g["items"]) for g in m["savoirFaire"]) + len(savoirs(m))
    return f'<details class="tout-rome"><summary>Tout le référentiel, rubrique par rubrique ({n} éléments)</summary>{"".join(blocs)}</details>'


SAUT = '\n  <p class="saut small"><a href="#direct">Offres du moment</a><a href="#mots-cles">Mots-clés</a><a href="#ecrire">Écrire le CV</a><a href="#entretien">Préparer l\'entretien</a></p>'


BASES = {c: ls for f in (RACINE / "moteur" / "bases").glob("*.json") for c, ls in json.loads(f.read_text()).items()}
RANGS = [(1, "Indispensable"), (2, "Souhaité"), (3, "Un plus")]
NOTE_BASE = "La rubrique « La base du métier » est rédigée par JusteCV avec l'aide d'une IA : elle décrit l'usage courant, l'offre passe toujours avant."


def bloc_base(m):
    """Attentes habituelles et lignes de CV prêtes (donnees/bases/), les mêmes que dans l'atelier et l'éditeur de CV."""
    blanc = lambda t: re.sub(r"\[[^\]]*\]", lambda mo: f'<mark class="blanc">{mo.group(0)}</mark>', e(t))
    listes = ""
    for n, titre in RANGS:
        ls = [x for x in BASES[m["code"]] if x[0] == n]
        if ls:
            listes += f'<h3>{titre}</h3><ul class="base-liste">' + "".join(
                f'<li><b>{e(t)}</b>{f"<span>{blanc(cv)}</span>" if cv != t else ""}</li>' for _, _, t, cv in ls) + "</ul>"
    return f'''      <section class="card base-prete" id="base">
        <h2>La base du métier, prête à ajuster</h2>
        <p class="muted small">Ce qu'on demande d'habitude, par ordre d'importance, avec une ligne de CV à compléter. Gardez ce qui est vrai pour vous et remplacez les [crochets] par vos chiffres, vos dates et vos lieux.</p>
        {listes}
        <div class="chips"><a class="btn btn-primary btn-sm" href="../modeles.html?metier={m["slug"]}">Faire mon CV avec cette base</a> <a class="btn btn-ghost btn-sm" href="../atelier.html?metier={m["slug"]}">Y comparer mon CV</a></div>
      </section>
'''


def bloc_cv_lettre(m):
    """Trois CV et une lettre du métier (dessinés par fiche-cv.js), et le texte d'une lettre à trous (outils/lettres-metiers.mjs)."""
    blanc = lambda t: re.sub(r"\[[^\]]*\]", lambda mo: f'<mark class="blanc">{mo.group(0)}</mark>', e(t))
    x, slug, dn = LETTRES[m["code"]], m["slug"], de(m["nom"])
    vue = lambda i, n, doc, quoi: (f'<a class="cv-apercu" data-modele="{i}" data-doc="{doc}" href="../modeles.html?metier={slug}&amp;modele={i}{"&amp;doc=lettre" if doc == "lettre" else ""}">'
                                   f'<span class="cm-vue" aria-hidden="true"></span><b><span class="sr-only">Modèle </span>{e(n)}</b><small>{quoi}</small></a>')
    vues = "".join(vue(i, n, "cv", "CV") for i, n in x["modeles"]) + vue(*x["modeles"][0], "lettre", "Lettre assortie")
    return f'''      <section class="card cv-fiche" id="cv-lettre" data-rome="{m["code"]}" data-nom="{e(m["nom"])}" data-famille="{m["famille"]}" data-css="../modeles-cv.css?v={V_MODELES_CV}">
        <h2>CV et lettre {e(dn)}, déjà écrits</h2>
        <p class="muted small">Chaque modèle arrive rempli pour ce métier : ouvrez celui qui vous plaît, remplacez les textes par les vôtres, enregistrez en PDF ou en Word. Gratuit, sans compte.</p>
        <div class="cv-fiche-liste">{vues}</div>
        <h3>Exemple de lettre de motivation {e(dn)}</h3>
        <div class="lettre-exemple">{"".join(f"<p>{blanc(t)}</p>" for t in x["textes"])}</div>
        <p class="muted small">Cet exemple suit la base du métier. Dans l'éditeur, la lettre part de votre CV, et de l'annonce si vous la collez : elle ne reprend que ce que votre CV prouve.</p>
        <div class="chips"><a class="btn btn-primary btn-sm" href="../modeles.html?metier={slug}&amp;doc=lettre">Écrire ma lettre</a> <a class="btn btn-ghost btn-sm" href="../modeles.html?metier={slug}">Voir tous les modèles</a></div>
      </section>
'''


BMO = json.loads((RACINE / "outils" / "bmo-2026.json").read_text())   # rapprochement métier / famille fait à la main
nombre = lambda n: f"{n:,}".replace(",", "\u202f")


def part(bornes, total):
    """« 57 % », ou « 57 à 60 % » quand l'enquête masque de petits effectifs."""
    a, b = (round(100 * x / total) for x in bornes)
    return f"{a} %" if a == b else f"{a} à {b} %"


def bloc_marche(m):
    """Enquête Besoins en main-d'œuvre 2026 : combien d'embauches prévues, avec quelle difficulté, dans quelles régions."""
    code = BMO["metiers"].get(m["code"])
    if not code:
        return ""
    x = BMO["familles"][code]; n = x["projets"]; dur = x["difficiles"][0] / n; sais = x["saisonniers"][0] / n
    haut = x["regions"][0][1]
    regions = "".join(f'<li style="--part:{100 * v / haut:.1f}%"><span>{e(r)}</span><b>{nombre(v)}</b></li>' for r, v in x["regions"])
    lire = ["Plus d'une embauche sur deux est jugée difficile, davantage que la moyenne de tous les métiers." if dur >= .5
            else "La difficulté à recruter est plus faible que la moyenne : la correspondance avec l'annonce compte d'autant plus." if dur < .36
            else "La difficulté à recruter est proche de la moyenne de tous les métiers."]
    if sais >= .4:
        lire.append("Beaucoup de contrats sont saisonniers : écrivez vos dates de disponibilité dans le CV.")
    return f'''      <section class="card marche-2026" id="recrutement">
        <h2>Qui recrute</h2>
        <p class="muted small">Les embauches que les employeurs ont prévues en 2026 pour la famille de métiers « {e(x["nom"])} », d'après la dernière enquête publiée. Ce sont des intentions, pas des annonces ouvertes.</p>
        <dl class="chiffres-2026"><div><dt>Embauches prévues en France</dt><dd>{nombre(n)}</dd></div><div><dt>Jugées difficiles par les employeurs</dt><dd>{part(x["difficiles"], n)}<small>44 % tous métiers confondus</small></dd></div><div><dt>Emplois saisonniers</dt><dd>{part(x["saisonniers"], n)}</dd></div></dl>
        <h3>Où il y en a le plus</h3>
        <ol class="regions-2026">{regions}</ol>
        <p class="small">{" ".join(lire)}</p>
        <p class="src">Source : <a href="https://statistiques.francetravail.org/bmo" target="_blank" rel="noopener">enquête Besoins en main-d'œuvre 2026</a> (France Travail, Licence Ouverte). Rapprochement avec la famille de métiers fait par JusteCV.{" Une fourchette s'affiche quand l'enquête masque de petits effectifs." if " à " in part(x["difficiles"], n) + part(x["saisonniers"], n) else ""}</p>
      </section>
'''


LETTRES = {}   # rempli par main() : la lettre se tire de moteur/metiers.mjs, écrit d'abord


def tete_fiche(m, s):
    """Haut de fiche : deux phrases de description, le reste à déplier, et les deux gestes utiles (mesurer une offre, faire son CV)."""
    s = re.sub(r'\s*<p class="fiche-actions">.*?</p>', "", s, flags=re.S)
    s = re.sub(r'(<p class="lede">.*?)</p>\s*<details class="lede-suite"><summary>.*?</summary><p>(.*?)</p></details>', r"\1 \2</p>", s, count=1, flags=re.S)

    def couper(mo):
        texte = mo.group(1).strip()
        if texte[-1:] not in ".!?…":
            texte += "."
        phrases = re.split(r"(?<=[.!?])\s+(?=[A-ZÉÈÊÀÂÎÔ])", texte)
        n = 1 if len(phrases[0]) > 170 else 2
        suite = ""
        if "<" not in texte and len(phrases) > n + 1:
            suite = f'\n  <details class="lede-suite"><summary>Lire toute la description</summary><p>{" ".join(phrases[n:])}</p></details>'
            texte = " ".join(phrases[:n])
        return (f'<p class="lede">{texte}</p>{suite}\n  <p class="fiche-actions"><a class="btn btn-primary" href="../atelier.html?metier={m["slug"]}">Mesurer une offre</a>'
                f'<a class="btn btn-ghost" href="../modeles.html?metier={m["slug"]}">Faire mon CV, déjà rempli</a></p>')
    return re.sub(r'<p class="lede">(.*?)</p>', couper, s, count=1, flags=re.S)


def poser_base(m, s):
    """Pose ou remplace les rubriques « base » et « CV et lettre » d'une fiche (devant les mots-clés), leurs liens rapides, leur script et la note du pied."""
    s = re.sub(r' *<section class="card (?:base-prete" id="base"|cv-fiche" id="cv-lettre"|marche-2026" id="recrutement")[^>]*>.*?</section>\n', "", s, flags=re.S)
    a = s.index('<section class="card" id="mots-cles">')
    s = s[:a].rstrip(" ") + bloc_base(m) + bloc_cv_lettre(m) + bloc_marche(m) + "      " + s[a:]
    if '<a href="#base">' not in s:
        s = s.replace('<a href="#direct">Offres du moment</a>', '<a href="#base">La base du métier</a><a href="#direct">Offres du moment</a>', 1)
    if '<a href="#cv-lettre">' not in s:
        s = s.replace('<a href="#base">La base du métier</a>', '<a href="#base">La base du métier</a><a href="#cv-lettre">CV et lettre</a>', 1)
    if m["code"] in BMO["metiers"] and '<a href="#recrutement">' not in s:
        s = s.replace('<a href="#mots-cles">Mots-clés</a>', '<a href="#recrutement">Qui recrute</a><a href="#mots-cles">Mots-clés</a>', 1)
    # L'ancienne ligne « Marché : caristes… » de deux fiches est remplacée par cette rubrique.
    s = re.sub(r'<p class="muted">Marché\b[^<]*<span class="src">.*?</span></p>\s*', "", s, flags=re.S)
    s = re.sub(r'<script type="module" src="\.\./fiche-cv\.js[^>]*></script>\n', "", s)
    s = s.replace("</body>", f'<script type="module" src="../fiche-cv.js?v={V_FICHE_CV}"></script>\n</body>', 1)
    if NOTE_BASE not in s:
        s = re.sub(r"Pages générées automatiquement, sans IA, à partir de ces données\.", "Pages générées automatiquement à partir de ces données. " + NOTE_BASE, s)
    # Le menu suit l'ordre des rubriques : les offres du moment viennent en premier.
    direct = '<a href="#direct">Offres du moment</a>'
    s = s.replace('<a href="#base">La base du métier</a><a href="#cv-lettre">CV et lettre</a>' + direct, direct + '<a href="#base">La base du métier</a><a href="#cv-lettre">CV et lettre</a>', 1)
    return tete_fiche(m, s)


def bloc_direct(m):
    return f'''      <section class="card offres-direct" id="direct" data-rome="{m["code"]}" data-nom="{e(m["nom"])}">
        <h2>Les offres du moment</h2>
        <p class="muted small" data-etat>Les annonces les plus récentes pour ce métier, triées par date, sur les grands sites d'emploi. Choisissez-en une, copiez son texte, et mesurez l'écart avec votre CV dans l'atelier.</p>
        <div class="chips liens-direct">{recherches(m)}</div>
        <div class="offres-liste" aria-live="polite"></div>
      </section>
      <section class="card marche" id="marche" data-rome="{m["code"]}" hidden></section>
'''


def bloc_entretien(m):
    return f'''      <section class="card" id="entretien">
        <h2>Préparer l'entretien</h2>
        <p class="muted small">Questions tirées des attendus du métier. Préparez pour chacune un exemple vrai, en trois temps : la situation, ce que vous avez fait, le résultat.</p>
        <ol class="conseils questions">{questions(m)}</ol>
        <p class="vers-entretien"><a class="btn btn-ghost btn-sm" href="../entretien.html?metier={m["slug"]}">M'entraîner à voix haute</a></p>
      </section>
'''


def page(m):
    nom, code, slug = m["nom"], m["code"], m["slug"]
    dn = de(nom)
    titre = f"CV {dn} : compétences, mots-clés et certifications attendus – JusteCV"
    desc = f"{phrase1(m['definition'])} Les savoir-faire, savoirs et conditions d'accès du métier d'après le ROME {code}, et comment les écrire dans votre CV."
    ld = [
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Accueil", "item": "https://justecv.fr/"},
            {"@type": "ListItem", "position": 2, "name": "Repères par métier", "item": "https://justecv.fr/metiers.html"},
            {"@type": "ListItem", "position": 3, "name": nom, "item": f"https://justecv.fr/metiers/{slug}.html"}]},
        ld_metier(m),
    ]
    out = TETE.format(titre=e(titre), desc=e(desc), slug=slug, vp=V_PAGES, ld=json.dumps(ld, ensure_ascii=False).replace("</", "<\\/"), chrome=CHROME)
    apps = m["appellations"]
    cs, au = coeur(m), autres(m)
    sf_chips = chips(cs[:14], "core") + chips(au[: max(0, 14 - len(cs))])
    fam = m["famille"]
    out += f'''<main id="contenu"><div class="wrap">
  <nav class="crumbs" aria-label="Fil d'Ariane"><a href="../">Accueil</a> › <a href="../metiers.html">Métiers</a> › <span>{e(nom)}</span></nav>
  <p class="eyebrow">Repères par métier</p>
  <h1>CV {e(dn)} : <span class="hl">ce que les recruteurs attendent</span>.</h1>
  <div class="badges"><span class="mono">ROME {code}</span><a class="pill" href="../metiers.html#{fam}">{e(NOM_FAMILLE[fam])}</a>{'<span class="pill pill-amber">Métier réglementé</span>' if m["regle"] else ""}</div>
  {f'<p class="muted small">Aussi appelé : {e(", ".join(apps[:6]))}.</p>' if apps else ""}
  <p class="lede">{e(m["definition"])}</p>
{SAUT}
  <div class="layout">
    <div class="main">
{bloc_direct(m)}      <section class="card" id="mots-cles">
        <h2>Les mots-clés du métier</h2>
        <p class="muted small">Tirés du référentiel public ROME 4.0. Les termes marqués d'une étoile sont le cœur du métier. Reprenez-les seulement s'ils correspondent à ce que vous avez fait.</p>
        <h3>Savoir-faire</h3><div class="chips">{sf_chips}</div>
        {bloc_savoirs(m)}
        {f'<h3>Savoir-être attendus</h3><div class="chips">{chips(m["savoirEtre"])}</div>' if m["savoirEtre"] else ""}
        {par_enjeu(m)}
      </section>
'''
    conseils = [f"<li><strong>L'intitulé que les recruteurs tapent.</strong> Écrivez « {e(nom)} » tel quel en titre de CV"
                + (f", ou l'une des appellations courantes : {e(', '.join(apps[:3]))}.</li>" if apps else ".</li>")]
    if cs or au:
        ex = (cs or au)[:2]
        conseils.append("<li><strong>Les savoir-faire, mot pour mot.</strong> Quand c'est vrai, reprenez la formulation du référentiel, par exemple "
                        + " ou ".join(f"« {e(x)} »" for x in ex) + ". Un logiciel de tri cherche ces termes, un recruteur les reconnaît.</li>")
    if conseil_outils(m):
        conseils.append(conseil_outils(m))
    if m["regle"]:
        conseils.append("<li><strong>Métier réglementé.</strong> Le diplôme ou la certification est obligatoire : écrivez son intitulé officiel exact, l'année d'obtention et, s'il y a lieu, le numéro d'inscription. Sans lui, ne postulez pas sur cet intitulé, mais sur un poste d'accès.</li>")
    elif m["acces"]:
        conseils.append(f"<li><strong>Formation et accès.</strong> {e(phrase1(m['acces']))} Indiquez le diplôme, le titre ou la certification avec l'année ; « en cours » si c'est le cas.</li>")
    conseils.append("<li><strong>Des chiffres.</strong> Volumes traités, taille d'équipe, délais tenus, taux atteints : un chiffre vrai vaut mieux qu'un adjectif.</li>")
    conseils.append("<li><strong>Ce que vous n'avez pas.</strong> Une exigence absente de votre parcours ne s'écrit pas dans le CV. Elle se traite dans la lettre, honnêtement. Voir le <a href=\"../guides.html#mots-cles\">guide des mots-clés</a>.</li>")
    out += f'''      <section class="card" id="ecrire">
        <h2>Comment l'écrire dans votre CV</h2>
        <ol class="conseils">{"".join(conseils)}</ol>
      </section>
{bloc_entretien(m)}      <section class="card" id="juste">
        <h2>Avec JusteCV</h2>
        <div class="verif"><p>{VERIFIE}</p></div>
        <div class="chips"><a class="btn btn-primary btn-sm" href="../atelier.html">Analyser une offre {e(dn)}</a> <a class="btn btn-ghost btn-sm" href="{CHROME}" target="_blank" rel="noopener">Ajouter à Chrome</a> <a class="btn btn-ghost btn-sm" href="../suivi.html">Suivre mes candidatures</a></div>
      </section>
'''
    mob = []
    for c in m["mobilites"][:8]:
        cible = PAR_CODE.get(c)
        if cible:
            mob.append(f'<li><a href="{cible["slug"]}.html">{e(cible["nom"])}</a></li>')
        else:
            mob.append(f'<li>{e(m["mobilitesNoms"].get(c, c))} <span class="src">(ROME {c})</span></li>')
    if mob:
        out += f'      <section class="card"><h2>Métiers proches</h2><p class="muted small">Mobilités indiquées par le ROME : des métiers accessibles avec une partie de vos compétences.</p><ul class="cols2">{"".join(mob)}</ul></section>\n'
    out += "    </div>\n    <aside class=\"side\">\n"
    if m["acces"]:
        out += f'      <section class="card">\n        <h2>Accès au métier</h2>\n        <p class="small">{e(m["acces"])}</p>\n      </section>\n'
    lis = pratique(m)
    if lis:
        out += f'      <section class="card"><h2>En pratique</h2><ul class="plain small">{lis}</ul></section>\n'
    out += f'''      <section class="card">
        <h2>Sources</h2>
        <p class="src"><a href="https://candidat.francetravail.fr/metierscope/fiche-metier/{code}" target="_blank" rel="noopener">ROME 4.0, fiche {code} « {e(m["intitule"])} »</a> (France Travail, Licence Ouverte, version 62). Intitulés repris tels quels, sans donnée de candidat. Offres : annonces publiques de France Travail, mises à jour automatiquement.</p>
      </section>
    </aside>
  </div>
</div></main>
'''
    return out + PIED.format(chrome=CHROME, vo=V_OFFRES)


def carte(m):
    d = m["definition"]
    court = d if len(d) <= 140 else d[:140].rstrip() + "…"
    s = " ".join([plier(m["nom"]), m["code"].lower()] + [plier(a) for a in m["appellations"]] + [plier(x) for x in m["secteurs"]])
    return (f'<a class="mcard" href="metiers/{m["slug"]}.html" data-s="{e(s.lower())}">\n'
            f'  <span class="mono">{m["code"]}</span><strong>{e(m["nom"])}</strong>\n'
            f'  <span class="muted small">{e(court)}</span>\n'
            f'  <span class="chips">{chips((coeur(m) or autres(m))[:3])}</span>\n'
            f'  <span class="more">Voir les repères →</span>\n</a>')


def index():
    p = RACINE / "metiers.html"
    s = desserrer(p.read_text())
    n = len(DONNEES)
    s = re.sub(r"\b\d+ métiers : savoir-faire", f"{n} métiers : savoir-faire", s)
    s = re.sub(r"pour \d+ métiers, les savoir-faire", f"pour {n} métiers, les savoir-faire", s)
    s = re.sub(r'pages\.css\?v=\d+', f"pages.css?v={V_PAGES}", s)
    blocs = []
    for f, ico, nom in FAMILLES:
        ms = sorted((m for m in DONNEES if m["famille"] == f), key=lambda m: plier(m["nom"]))
        if not ms:
            continue
        cartes = "".join(carte(m) for m in ms)
        blocs.append(f'<details class="famille" id="{f}">\n  <summary><h2><svg class="ico" aria-hidden="true"><use href="assets/icones.svg#{ico}"></use></svg>{e(nom)}</h2><span class="muted small">{len(ms)} métiers</span></summary>\n  <div class="mgrid">{cartes}</div>\n</details>')
    a = min(i for i in (s.find('<nav class="toc"'), s.find('<div class="familles">')) if i > 0); b = s.index('<div class="cta">')
    s = s[:a] + '<div class="familles">\n  ' + "\n  ".join(blocs) + "\n  </div>\n  " + s[b:]
    if NOTE_BASE not in s:
        s = s.replace("Pages générées automatiquement, sans IA, à partir de ces données.", "Pages générées automatiquement à partir de ces données. " + NOTE_BASE)
    p.write_text(s)


def moteur():
    """Index léger : retrouver un métier par son nom. Les attentes de chaque métier sont dans moteur/bases/<famille>.json."""
    ent = [{"nom": " ".join(w if w.isupper() or (len(w) > 1 and w[1].isupper() and w[0].isupper() and w[:2].isupper()) else w.lower() for w in m["nom"].split()),
            "fiche": m["slug"], "rome": m["code"], "famille": m["famille"], "alias": [masculin(a) for a in m["appellations"]]} for m in DONNEES]
    (RACINE / "moteur" / "metiers.mjs").write_text(
        "// Index des métiers, tiré du référentiel public ROME 4.0 (France Travail).\n"
        "// Fichier généré par outils/fiches-metiers.py : ne pas modifier à la main.\n"
        "export const METIERS = " + json.dumps(ent, ensure_ascii=False, separators=(",", ":")) + ";\n")


def sitemap():
    p = RACINE / "sitemap.xml"
    s = desserrer(p.read_text())
    s = re.sub(r"<url><loc>https://justecv\.fr/metiers/[^<]+</loc></url>\n", "", s)
    ajout = "".join(f"<url><loc>https://justecv.fr/metiers/{m['slug']}.html</loc></url>\n" for m in sorted(DONNEES, key=lambda m: m["slug"]))
    s = s.replace("</urlset>", ajout + "</urlset>")
    p.write_text(s)


def ld_metier(m):
    return {"@context": "https://schema.org", "@type": "Occupation", "name": m["nom"], "description": m["definition"][:500],
            "occupationalCategory": {"@type": "CategoryCode", "codeValue": m["code"], "inCodeSet": "ROME 4.0"},
            "skills": ", ".join(coeur(m)[:8]), "occupationLocation": {"@type": "Country", "name": "France"}}


def completer(m, s):
    """Fiche écrite avant ce générateur (parfois enrichie à la main : CACES, RNCP, BMO) : on ajoute les nouvelles
    rubriques sans toucher au reste. Sans effet si elles y sont déjà."""
    s = re.sub(r'pages\.css\?v=\d+', f"pages.css?v={V_PAGES}", s)
    s = re.sub(r'offres\.js\?v=\d+', f"offres.js?v={V_OFFRES}", s)
    if 'id="direct"' in s:
        return s
    nom, code = m["nom"], m["code"]
    s = s.replace("</script>\n<link rel=\"stylesheet\" href=\"../nuit.css",
                  "</script>\n<script type=\"application/ld+json\">" + json.dumps(ld_metier(m), ensure_ascii=False).replace("</", "<\\/") + "</script>\n<link rel=\"stylesheet\" href=\"../nuit.css", 1)
    s = re.sub(r'(<p class="lede">.*?</p>)', lambda mo: mo.group(1) + SAUT, s, count=1, flags=re.S)
    s = s.replace('<div class="main">', '<div class="main">\n' + bloc_direct(m), 1)
    a = s.index('id="mots-cles"'); b = s.index("</section>", a)
    s = s[:b] + "  " + par_enjeu(m) + "\n      " + s[b:]
    a = s.index('id="ecrire"'); b = s.index("</section>", a) + len("</section>")
    s = s[:b] + "\n" + bloc_entretien(m).rstrip("\n") + s[b:]
    # Métiers proches qui ont maintenant leur fiche : on fait le lien.
    def lier(mo):
        c = PAR_CODE.get(mo.group(2))
        return f'<li><a href="{c["slug"]}.html">{e(c["nom"])}</a></li>' if c else mo.group(0)
    s = re.sub(r'<li>([^<]*) <span class="src">\(ROME ([A-N]\d{4})\)</span></li>', lier, s)
    s = s.replace("Intitulés repris tels quels, sans donnée de candidat.</p>",
                  "Intitulés repris tels quels, sans donnée de candidat. Offres : annonces publiques de France Travail, mises à jour automatiquement.</p>", 1)
    s = s.replace("(France Travail, <a href=\"https://www.data.gouv.fr/fr/datasets/repertoire-operationnel-des-metiers-et-des-emplois-rome/\" target=\"_blank\" rel=\"noopener\">Licence Ouverte</a>), RNCP",
                  "(France Travail, <a href=\"https://www.data.gouv.fr/fr/datasets/repertoire-operationnel-des-metiers-et-des-emplois-rome/\" target=\"_blank\" rel=\"noopener\">Licence Ouverte</a>), offres d'emploi publiées par France Travail, RNCP", 1)
    s = s.replace("</body>", f'<script type="module" src="../offres.js?v={V_OFFRES}"></script>\n</body>', 1)
    return s


def relier(m, s):
    """Fiches écrites avant ce générateur : entraînement à l'entretien et atelier de groupe, dans le menu, le pied et le bloc entretien."""
    if "groupes.html" not in s:
        s = s.replace('<a href="../suivi.html">Suivi des candidatures</a>', '<a href="../suivi.html">Suivi des candidatures</a><a href="../entretien.html">Entraînement à l\'entretien</a><a href="../groupes.html">Atelier pour un groupe</a>')
        i = s.index('aria-label="Pages (mobile)"')
        s = s[:i] + s[i:].replace('<a href="../suivi.html">Suivi</a>', '<a href="../suivi.html">Suivi</a><a href="../entretien.html">Entretien</a><a href="../groupes.html">Pour un groupe</a>', 1)
    if "comparer.html" not in s:
        s = s.replace('<a href="../suivi.html">Suivi des candidatures</a>', '<a href="../comparer.html">Comparer des offres</a><a href="../suivi.html">Suivi des candidatures</a>')
        i = s.index('aria-label="Pages (mobile)"')
        s = s[:i] + s[i:].replace('<a href="../suivi.html">Suivi</a>', '<a href="../comparer.html">Comparer des offres</a><a href="../suivi.html">Suivi</a>', 1)
    if "offres.html" not in s:
        s = re.sub(r'<a href="\.\./comparer\.html">Comparer des offres</a>', r'<a href="../offres.html">Trouver une offre</a>\g<0>', s)
    if 'class="vers-entretien"' not in s:
        a = s.index('id="entretien"'); b = s.index("</section>", a)
        bouton = bloc_entretien(m); bouton = bouton[bouton.index('        <p class="vers-entretien">'):bouton.index("      </section>")]
        s = s[:b].rstrip(" ") + bouton + "      " + s[b:]
    return s


def ranger(m, s):
    """Fiches écrites avant ce générateur : les diplômes sortent de « Savoirs et outils », les conseils et les questions suivent."""
    if '<h3>Diplômes, titres et habilitations</h3>' not in s:
        s = re.sub(r'<h3>Savoirs et outils</h3><div class="chips">.*?</div>', lambda _: bloc_savoirs(m), s, count=1, flags=re.S)
    s = re.sub(r"<li><strong>Les outils et savoirs nommés\.</strong>.*?</li>", lambda _: conseil_outils(m), s, count=1, flags=re.S)
    if pratique(m):
        s = re.sub(r'(<h2>En pratique</h2><ul class="plain small">).*?(</ul>)', lambda mo: mo.group(1) + pratique(m) + mo.group(2), s, count=1, flags=re.S)
    a = s.index('id="entretien"'); b = s.index("</section>", a)
    s = s[:a] + re.sub(r'(<ol class="conseils questions">).*?(</ol>)', lambda mo: mo.group(1) + questions(m) + mo.group(2), s[a:b], count=1, flags=re.S) + s[b:]
    # Une promesse sans date n'aide personne : la fiche dit ce que l'atelier fait aujourd'hui.
    return re.sub(r"<strong>Ce que JusteCV vérifie[^<]*:</strong> chaque exigence de l'offre, une par une[^<]*s'ajoutent au fil des mois\.", lambda _: VERIFIE, s, count=1)


def accents_page(s):
    """Fiches écrites avant ce générateur : même règle des capitales, sur le texte affiché seulement (ni balises, ni scripts)."""
    morceaux = re.split(r"(<(?:script|style)\b[\s\S]*?</(?:script|style)>)", s)
    return "".join(x if i % 2 else re.sub(r">[^<]+<", lambda mo: capitales(mo.group(0)), x) for i, x in enumerate(morceaux))


def main():
    d = RACINE / "metiers"
    neuves = 0
    moteur()
    LETTRES.update(json.loads(subprocess.run(["node", str(RACINE / "outils" / "lettres-metiers.mjs")], check=True, capture_output=True, text=True).stdout))
    for m in DONNEES:
        f = d / f"{m['slug']}.html"
        if m["code"] in EXISTANTS and f.exists():
            f.write_text(accents_page(poser_base(m, ranger(m, relier(m, completer(m, desserrer(f.read_text())))))))
        else:
            f.write_text(poser_base(m, page(m))); neuves += 1
    index(); sitemap()
    print(len(DONNEES), "fiches, dont", neuves, "écrites de zéro")


if __name__ == "__main__":
    main()
    # Les pages viennent d'être réécrites : on y remet la politique de sécurité de contenu.
    import sys
    subprocess.run([sys.executable, str(RACINE / "outils" / "typographie.py")], check=True)
    subprocess.run([sys.executable, str(RACINE / "outils" / "securite.py")], check=True)
