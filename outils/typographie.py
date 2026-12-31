#!/usr/bin/env python3
"""Espaces insécables du français dans les pages : « mot », deux-points, point-virgule, ! et ?.
Sans elles, un guillemet ou un deux-points se retrouve seul en début de ligne sur téléphone.
Ne touche que le texte affiché : ni les balises, ni les scripts, ni les styles, ni les zones de saisie.
Relançable sans effet de bord. fiches-metiers.py l'appelle en fin de génération, avant securite.py.
  python3 outils/typographie.py"""
import pathlib, re

RACINE = pathlib.Path(__file__).resolve().parent.parent
MORCEAUX = re.compile(r"(<!--.*?-->|<(script|style|textarea|pre|code)\b.*?</\2>|<[^>]*>)", re.S | re.I)
INSECABLE = "\u00a0"


def _texte(t):
    t = re.sub(r"« ", "«" + INSECABLE, t)
    return re.sub(r"(?<=\S) (?=[»:;!?](?:[\s.,)»]|$))", INSECABLE, t)


# « <strong>Premium</strong> : » : l'espace suit une balise, mais le deux-points ne doit pas s'en séparer non plus.
APRES_BALISE = re.compile(r"</(?:strong|b|a|em|i|span|mark|code|abbr|cite|small)>$", re.I)


def serrer(html):
    sortie, i = [], 0
    for m in MORCEAUX.finditer(html):
        sortie += [_suite(html, i, m.start()), m.group(0)]; i = m.end()
    return "".join(sortie + [_suite(html, i, len(html))])


def _suite(html, i, j):
    t = _texte(html[i:j])
    if re.match(r" [»:;!?](?:[\s.,)»]|$)", t) and APRES_BALISE.search(html, max(0, i - 12), i):
        t = INSECABLE + t[1:]
    return t


def desserrer(html):
    return html.replace(INSECABLE, " ")


def pages():
    return sorted(RACINE.glob("*.html")) + sorted((RACINE / "metiers").glob("*.html")) + sorted((RACINE / "situations").glob("*.html"))


if __name__ == "__main__":
    n = 0
    for p in pages():
        s = p.read_text(encoding="utf-8"); t = serrer(s)
        if t != s:
            p.write_text(t, encoding="utf-8"); n += 1
    print(f"typographie : {n} pages reprises.")
