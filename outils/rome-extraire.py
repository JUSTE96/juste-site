#!/usr/bin/env python3
"""Prépare donnees/rome-metiers.json à partir des fiches ROME 4.0 (France Travail, Licence Ouverte).

Usage : python3 outils/rome-extraire.py DOSSIER_DES_FICHES [codes.txt]
  DOSSIER_DES_FICHES : un fichier <CODE>.json par fiche, au format des fiches ROME 4.0
                       (rome, appellations, definition, acces_metier, competences, contextes_travail,
                       secteurs_activite, mobilites).
  codes.txt          : les codes ROME à publier (un par ligne ou séparés par des espaces).
                       Sans ce fichier, on reprend les codes déjà présents dans donnees/rome-metiers.json.

On ne garde que ce que les pages utilisent. Les métiers déjà publiés gardent leur adresse, leur nom affiché,
leur famille et leur mention « réglementé » : les liens existants ne cassent pas.
"""
import json, re, sys, unicodedata, pathlib

RACINE = pathlib.Path(__file__).resolve().parent.parent
SORTIE = RACINE / "donnees" / "rome-metiers.json"

# Professions dont l'exercice est encadré (diplôme d'État, ordre, carte professionnelle, agrément, permis).
REGLES = set("""J1102 J1104 J1202 J1306 J1402 J1403 J1404 J1405 J1406 J1503 J1504 J1510 J1511 J1312 K1104 A1504
K1201 K1309 K2110 K1915 K1901 K1707 K1708 K1745 M1211 F1101 G1224 G1204 N4101 N4113 N4102 N2101 C1505 C1501
I1602 G1237 K1308 J1103 J1302 J1401 J1408 J1409 J1412 K1305 J1310 N4112 N4131 K2504 K2510 K2115 I1617 F1103""".split())

# Nom affiché quand l'intitulé du ROME n'est pas celui des offres d'emploi (il reste dans les appellations).
NOMS = {
    "C1107": "Gestionnaire de sinistres", "C1201": "Chargé d'accueil bancaire", "C1502": "Chargé de gestion locative",
    "D1207": "Retoucheur", "D1219": "Vendeur en jardinerie", "D1223": "Vendeur en pièces automobiles", "D1409": "Assistant administration des ventes (ADV)",
    "D1422": "Chargé de recouvrement", "D1431": "Assistant achats", "D1511": "Employé de station-service",
    "E1205": "Graphiste", "F1103": "Diagnostiqueur immobilier", "F1502": "Charpentier métallique", "F1609": "Poseur de sols", "F1610": "Installateur de panneaux solaires",
    "F1611": "Façadier", "F1616": "Poseur de menuiseries", "F1704": "Manœuvre du bâtiment", "F1705": "Canalisateur",
    "G1217": "Coach en salle de sport", "H1211": "Attaché de recherche clinique (ARC)", "H1303": "Technicien HSE", "H1528": "Technicien qualité",
    "H2402": "Couturier industriel", "H2906": "Opérateur en fabrication mécanique", "I1203": "Agent de maintenance des bâtiments", "I1301": "Ascensoriste",
    "I1316": "Technicien de maintenance CVC", "I1401": "Technicien informatique", "I1402": "Dépanneur en électroménager", "I1404": "Technicien support informatique (helpdesk)",
    "I1603": "Mécanicien agricole", "I1617": "Contrôleur technique automobile", "J1302": "Technicien de laboratoire médical", "J1309": "Agent de stérilisation",
    "K1215": "Moniteur d'atelier (ESAT)", "K1225": "Conseiller en économie sociale et familiale (CESF)", "K1305": "Technicien de l'intervention sociale et familiale (TISF)",
    "K1743": "Agent de surveillance de la voie publique (ASVP)", "K1814": "Chargé de recrutement en intérim", "K2113": "Accompagnant d'élèves en situation de handicap (AESH)",
    "K2115": "Conseiller principal d'éducation (CPE)", "K2303": "Agent de collecte des déchets (éboueur)", "K2318": "Agent de déchèterie", "K2510": "Agent cynophile",
    "M1206": "Responsable comptable", "M1612": "Assistant juridique", "M1815": "Testeur logiciel (QA)", "M1816": "Technicien réseaux et télécoms", "M1851": "Analyste BI", "M1886": "Chef de projet web",
    "N1302": "Responsable d'entrepôt", "N4112": "Chauffeur VTC", "N4131": "Chauffeur de taxi", "N4203": "Agent d'exploitation transport", "N4306": "Contrôleur de train",
}


def plier(s):
    return unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", plier(s)).strip("-")


def masculin(intitule):
    """« Directeur / Directrice des ventes » -> « Directeur des ventes ». Sans « / », l'intitulé tel quel."""
    t = intitule.strip()
    if " - " in t and "/" not in t and not t.startswith("UX"):
        t = t.split(" - ")[0].strip()
    if " / " not in t:
        return accents(t)
    a, b = t.split(" / ", 1)
    if a.lower().startswith("homme "):          # « Homme sage-femme / Sage-femme »
        return accents(b.strip())
    reste = b.split()[len(a.split()):]
    return accents(" ".join([a.strip()] + reste).strip())


def accents(t):
    """Le ROME écrit les capitales sans accent : « Educateur », « Electricien »."""
    return re.sub(r"^E(?=(duc|conom|lag|lectr|lev|tal|tud|bén|quip))", "É", t)


def famille(code):
    l, sd = code[0], code[:3]
    if l == "A": return "agriculture"
    if l == "C": return "banque"
    if code == "D1216": return "services"
    if l == "D": return "commerce"
    if l in "EL": return "numerique"
    if l == "F" or code in ("I1315", "I1203"): return "batiment"
    if code in ("I1401", "I1404"): return "numerique"
    if code in ("G1217",): return "sante"
    if code == "K1814": return "administratif"
    if l == "G": return "sante" if sd == "G12" else "restauration"
    if l in "HI": return "industrie"
    if l == "J": return "sante"
    if l == "K":
        if sd in ("K11", "K12", "K13", "K21"): return "sante"
        if sd in ("K14", "K19"): return "administratif"
        return "services"
    if l == "M":
        if sd in ("M14", "M18"): return "numerique"
        if sd == "M17": return "commerce"
        return "administratif"
    return "logistique"


def compacter(d):
    sf = [{"enjeu": e["libelle"], "items": [{"t": i["libelle"], "c": i.get("coeur_metier") == "Principale"} for i in e["items"]]}
          for e in d["competences"]["savoir_faire"]["enjeux"]]
    sv = [{"cat": c["libelle"], "items": [i["libelle"] for i in c["items"]]} for c in d["competences"]["savoirs"]["categories"]]
    se = [i["libelle"] for e in d["competences"]["savoir_etre_professionnel"]["enjeux"] for i in e["items"]]
    return {
        "code": d["rome"]["code_rome"], "intitule": d["rome"]["intitule"],
        "appellations": [a["libelle"] for a in d.get("appellations") or []],
        "definition": (d.get("definition") or "").strip(), "acces": (d.get("acces_metier") or "").strip(),
        "savoirFaire": sf, "savoirs": sv, "savoirEtre": se,
        "contextes": [{"cat": c["libelle"], "items": [i["libelle"] for i in c["items"]]} for c in d.get("contextes_travail") or []],
        "secteurs": [s["libelle"] for s in d.get("secteurs_activite") or []],
        "mobilites": [m["rome_cible"][:5] for m in sorted(d.get("mobilites") or [], key=lambda m: m.get("ordre_mobilite") or 99)],
        "mobilitesNoms": {m["rome_cible"][:5]: masculin(m["rome_cible"][8:]) for m in d.get("mobilites") or []},
    }


def main():
    dossier = pathlib.Path(sys.argv[1])
    ancien = json.loads(SORTIE.read_text()) if SORTIE.exists() else {"metiers": []}
    deja = {m["code"]: m for m in ancien["metiers"]}
    existants = RACINE / "donnees" / "existants.json"
    if existants.exists():
        for c, e in json.loads(existants.read_text()).items():
            deja.setdefault(c, {"code": c, **e})
    codes = list(deja)
    if len(sys.argv) > 2:
        codes += [c for c in pathlib.Path(sys.argv[2]).read_text().split() if c not in deja]
    metiers, pris = [], set()
    for c in codes:
        f = dossier / f"{c}.json"
        if not f.exists():
            print("fiche absente :", c, file=sys.stderr); continue
        m = compacter(json.loads(f.read_text()))
        old = deja.get(c, {})
        m["nom"] = old.get("nom") or NOMS.get(c) or masculin(m["intitule"])
        m["slug"] = old.get("slug") or slug(m["nom"])
        m["famille"] = old.get("famille") or famille(c)
        if c[0] == "A": m["famille"] = "agriculture"
        if c[0] == "C": m["famille"] = "banque"
        m["regle"] = old.get("regle", c in REGLES)
        if m["slug"] in pris:
            m["slug"] += "-" + c.lower()
        pris.add(m["slug"])
        metiers.append(m)
    SORTIE.write_text(json.dumps({"source": "ROME 4.0 version 62, France Travail, Licence Ouverte", "metiers": metiers},
                                 ensure_ascii=False, separators=(",", ":")))
    print(len(metiers), "métiers ->", SORTIE.relative_to(RACINE))


if __name__ == "__main__":
    main()
