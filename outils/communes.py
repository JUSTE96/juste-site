#!/usr/bin/env python3
"""Écrit moteur/communes/grandes.txt et petites.txt : les communes que reconnaît le champ « Où ? ».

  python3 outils/communes.py chemin/vers/communes.json

Source : communes.json du paquet @etalab/decoupage-administratif (6.1.0), tiré du code officiel géographique et des populations de l'Insee
et des codes postaux de La Poste, sous Licence Ouverte. Le paquet n'est pas gardé dans le dépôt : à télécharger pour refaire les listes.

Une ligne par département, dans l'ordre alphabétique : « 69;123Lyon6 69001,259Vénissieux4 69200 ». Pour chaque commune : la fin de son code Insee,
son nom, sa taille (0 : moins de 2 000 habitants, 1 : 2 000, 2 : 5 000, 3 : 10 000, 4 : 20 000, 5 : 50 000, 6 : 100 000 et plus ; 0 n'est pas écrit)
et, dans la première liste, la fin de son premier code postal.
"""
import json, pathlib, sys

SEUILS = (2000, 5000, 10000, 20000, 50000, 100000)
DOSSIER = pathlib.Path(__file__).resolve().parent.parent / "moteur" / "communes"


def taille(c):
    return sum((c.get("population") or 0) >= s for s in SEUILS)


def ligne(dep, communes, postal):
    def une(c):
        cp = next((p for p in c.get("codesPostaux", []) if p.startswith(dep[:2].replace("2A", "20").replace("2B", "20"))), "") if postal else ""
        return c["code"][len(dep):] + c["nom"] + (str(taille(c)) if taille(c) else "") + (" " + cp if cp else "")
    return dep + ";" + ",".join(une(c) for c in sorted(communes, key=lambda c: c["code"]))


def ecrire(nom, choix, postal):
    par_dep = {}
    for c in choix:
        par_dep.setdefault(c["departement"], []).append(c)
    DOSSIER.mkdir(exist_ok=True)
    (DOSSIER / nom).write_text("\n".join(ligne(d, par_dep[d], postal) for d in sorted(par_dep)) + "\n", encoding="utf-8")
    print(f"{nom} : {len(choix)} communes")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    toutes = [c for c in json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")) if c["type"] == "commune-actuelle"]
    assert not [c for c in toutes if any(x in c["nom"] for x in ",;0123456789")], "un nom contient un séparateur"
    ecrire("grandes.txt", [c for c in toutes if taille(c)], True)
    ecrire("petites.txt", [c for c in toutes if not taille(c)], False)
