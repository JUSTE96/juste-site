// Le favori « Envoyer à JusteCV » : un bouton de la barre de favoris. Sur la page d'une offre, il lit l'annonce affichée et l'ouvre
// dans l'atelier, avec son lien. Il ne tourne qu'au clic, dans la page déjà ouverte par la personne, et n'envoie rien à un serveur :
// l'annonce voyage après le « # » de l'adresse, que le navigateur garde pour lui.

/** Copié tel quel dans l'adresse du favori : cette fonction ne peut donc rien utiliser d'autre que ce qu'elle contient. */
export function envoyer(atelier) {
  const propre = (s) => String(s || "").replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  const enTexte = (html) => {
    const h = String(html || "").replace(/<br\s*\/?>|<\/(?:p|li|h[1-6]|div|ul|ol|tr)>/gi, "\n").replace(/<li\b[^>]*>/gi, "- ");
    try { return new DOMParser().parseFromString(h, "text/html").body.textContent; } catch (_) { return h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&"); }
  };
  const o = { v: 1, t: "o", l: location.href, i: "", e: "", w: "", o: "" };
  const pli = (s) => propre(s).toLowerCase().replace(/[^a-z0-9\u00e0-\u00ff]+/g, " ").trim(), parle = (t) => (t.match(/profil|mission|exp\u00e9rience|contrat|cdi\b|cdd\b|poste|salaire|comp\u00e9tences/gi) || []).length > 1;
  // La page entière, y compris les composants fermés sur eux-mêmes (France Travail).
  const racines = [document]; for (let i = 0; i < racines.length && i < 60; i++) for (const el of racines[i].querySelectorAll("*")) if (el.shadowRoot) racines.push(el.shadowRoot);
  const voir = (sel) => { for (const r of racines) for (const el of r.querySelectorAll(sel)) if (propre(el.innerText)) return el; return null; };
  // Le titre de l'annonce ouverte : à côté d'une liste de résultats, le premier grand titre est souvent celui de la recherche.
  let titre = ""; for (const sel of ["[itemprop='title']", "[data-testid='jobsearch-JobInfoHeader-title']", ".jobsearch-JobInfoHeader-title", ".job-details-jobs-unified-top-card__job-title", ".top-card-layout__title", "[data-testid='job-metadata-block'] h2", "h1"]) { const el = voir(sel); if (el) { titre = propre(el.innerText).split("\n")[0].replace(/ - job post$/, ""); break; } }
  // 1. La fiche que presque tous les sites d'emploi publient avec l'annonce (schema.org, JobPosting). Une page peut en porter plusieurs, ou garder
  //    celle de l'annonce d'avant : elle n'est crue que si son titre est celui qui est affiché.
  const fiches = [];
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    try { const d = JSON.parse(s.textContent); for (const x of [].concat(d["@graph"] || d)) if (x && [].concat(x["@type"]).includes("JobPosting")) fiches.push(x); } catch (_) {}
  }
  const prendre = (j) => {
    let t = enTexte(j.description); if (/<\/?(?:p|li|ul|br|strong|div)\b/i.test(t)) t = enTexte(t);
    const lieu = ([].concat(j.jobLocation)[0] || {}).address || {};
    o.i = propre(j.title); o.e = propre((j.hiringOrganization || {}).name); o.w = propre(lieu.addressLocality); o.o = propre(t);
  };
  const vu = pli(titre), page = pli(document.title), memes = fiches.filter((j) => { const n = pli(j.title); return n && (n === vu || page.includes(n) || (vu.length > 5 && (n.includes(vu) || vu.includes(n)))); });
  const fiche = memes.find((j) => pli(j.title) === vu) || memes[0]; if (fiche) prendre(fiche);
  // 2. Le texte affiché.
  if (o.o.length < 200) {
    const ou = ["[itemprop='description']", "#jobDescriptionText", "#job-details", ".show-more-less-html__markup", "[data-cy='jobDescription']", "[data-testid='job-section-description']", ".offer-detail-description", "apec-poste-informations", "article", "main"];
    recherche: for (const sel of ou) for (const r of racines) {
      const l = r.querySelectorAll(sel), el = l[0]; if (!el || (sel === "article" && l.length > 1)) continue;
      // Plusieurs encadrés dans la page : ce sont les autres offres, pas celle-ci.
      let t = propre(el.innerText); const autres = sel === "main" ? [...el.querySelectorAll("article")] : []; if (autres.length > 1) for (const a of autres) t = propre(t.replace(propre(a.innerText), "\n"));
      if (t.length > 200 && (sel !== "main" || parle(t))) { o.o = t; break recherche; }
    }
    // Aucune zone connue : le plus long texte d'un seul tenant, s'il parle bien d'un poste.
    if (o.o.length < 200) for (const r of racines) { const t = propre(r === document ? document.body.innerText : [...r.children].map((e) => e.innerText || "").join("\n")); if (r.querySelectorAll("article").length < 2 && t.length > Math.max(200, o.o.length) && parle(t)) o.o = t; }
    if (o.o.length < 200 && fiches.length === 1) prendre(fiches[0]); else if (!fiche || titre) { o.i = titre || o.i; }
  }
  // 3. Ce que la personne a sélectionné passe avant tout le reste.
  const choisi = propre(window.getSelection()); if (choisi.length > 200) o.o = choisi;
  if (o.o.length < 200) { alert("JusteCV n'a pas trouvé d'annonce sur cette page. Ouvrez l'offre en entier, ou sélectionnez son texte à la souris, puis cliquez de nouveau."); return; }
  o.i = o.i.slice(0, 140); o.e = o.e.slice(0, 120); o.w = o.w.slice(0, 80); o.o = o.o.slice(0, 11500);
  let b = ""; for (const c of new TextEncoder().encode(JSON.stringify(o))) b += String.fromCharCode(c);
  const adresse = atelier + "#annonce=j" + btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), f = window.open(adresse, "_blank");
  if (!f) location.href = adresse;
}
/** L'adresse du favori. `atelier` : l'adresse complète de la page qui reçoit l'annonce. */
export const favori = (atelier) => "javascript:" + encodeURIComponent(`(${envoyer.toString().replace(/^\s*\/\/.*$/gm, "").replace(/\n\s*/g, "\n")})(${JSON.stringify(atelier)});void 0`);
