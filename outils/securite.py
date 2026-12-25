#!/usr/bin/env python3
"""Écrit la politique de sécurité de contenu (CSP) dans chaque page du site.

    python3 outils/securite.py            écrit la balise dans toutes les pages
    python3 outils/securite.py --verifier ne change rien ; sort en erreur si une page n'est pas à jour

Le site est servi par GitHub Pages, qui ne permet pas d'envoyer d'en-têtes : la politique est donc portée par une
balise <meta http-equiv="Content-Security-Policy">, placée juste après <meta charset>, avant tout script.

Ce qu'elle garantit : la page n'exécute que les scripts du site (plus les quelques scripts écrits dans la page,
reconnus par leur empreinte), ne parle qu'au site, aux fichiers d'offres (raw.githubusercontent.com) et, pour le
studio, au serveur d'analyse. Un texte d'annonce ou de CV qui contiendrait du code ne peut donc rien exécuter.

À relancer après avoir modifié un script écrit dans une page (son empreinte change) ou ajouté une page.
outils/fiches-metiers.py le lance tout seul à la fin.
"""
import base64
import hashlib
import re
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
OFFRES = "https://raw.githubusercontent.com"
SERVEUR = "https://justecv.alwaysdata.net"

SCRIPT = re.compile(r"<script\b([^>]*)>(.*?)</script>", re.S | re.I)
META = re.compile(r'[ \t]*<meta http-equiv="Content-Security-Policy"[^>]*>\n?', re.I)
CHARSET = re.compile(r"<meta charset=[^>]*>\n?", re.I)
GESTIONNAIRE = re.compile(r"<[a-z][^>]*\son[a-z]+\s*=", re.I)


def empreintes(html):
    """Empreintes des scripts écrits dans la page (ni fichier, ni bloc de données JSON-LD)."""
    vues = []
    for attrs, corps in SCRIPT.findall(html):
        if re.search(r"\bsrc\s*=", attrs, re.I) or re.search(r"application/(ld\+)?json", attrs, re.I) or not corps.strip():
            continue
        h = "'sha256-" + base64.b64encode(hashlib.sha256(corps.encode("utf-8")).digest()).decode() + "'"
        if h not in vues:
            vues.append(h)
    return vues


def politique(html, studio):
    scripts = " ".join(["'self'"] + empreintes(html))
    parler = f"'self' {SERVEUR}" if studio else f"'self' {OFFRES}"
    return "; ".join([
        "default-src 'self'",
        f"script-src {scripts}",
        "style-src 'self' 'unsafe-inline'",      # les animations posent des styles en attribut (style="--i:3")
        "img-src 'self' data: blob:",
        "font-src 'self'",
        f"connect-src {parler}",
        "worker-src 'self' blob:",               # lecture des PDF dans un fil à part
        "media-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
    ])


def traiter(fichier, verifier):
    html = fichier.read_text(encoding="utf-8")
    if not CHARSET.search(html):
        return f"{fichier.relative_to(RACINE)} : pas de <meta charset>, page ignorée"
    studio = fichier.parent.name == "app"
    balise = f'<meta http-equiv="Content-Security-Policy" content="{politique(html, studio)}">\n'
    neuf = META.sub("", html)
    neuf = CHARSET.sub(lambda m: m.group(0).rstrip("\n") + "\n" + balise, neuf, count=1)
    alerte = None
    if GESTIONNAIRE.search(re.sub(SCRIPT, "", html)):
        alerte = f"{fichier.relative_to(RACINE)} : un attribut on…= ne fonctionnera plus (à remplacer par addEventListener)"
    if neuf != html:
        if verifier:
            return f"{fichier.relative_to(RACINE)} : politique absente ou périmée"
        fichier.write_text(neuf, encoding="utf-8")
    return alerte


def main():
    verifier = "--verifier" in sys.argv
    pages = sorted(RACINE.glob("*.html")) + sorted((RACINE / "metiers").glob("*.html")) + sorted((RACINE / "situations").glob("*.html")) + [RACINE / "app" / "index.html"]
    soucis = [s for s in (traiter(p, verifier) for p in pages if p.exists()) if s]
    for s in soucis:
        print(s)
    print(f"{len(pages)} pages, {len(soucis)} à revoir." if soucis else f"{len(pages)} pages : politique de sécurité à jour.")
    sys.exit(1 if soucis else 0)


if __name__ == "__main__":
    main()
