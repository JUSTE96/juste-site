// Entraînement à l'entretien : les questions que l'offre annonce déjà, dans l'ordre d'un vrai entretien.
// Aucune réponse n'est écrite à la place de la personne : seulement la question, une aide courte et de quoi se relire.

export const RELIRE = {
  presentation: ["J'ai tenu entre 45 secondes et une minute et demie", "J'ai cité ce que j'ai de plus proche du poste", "J'ai fini par ce qui m'amène à cette offre"],
  manque: ["J'ai dit clairement où j'en suis, sans inventer", "J'ai cité ce que j'ai fait de plus proche", "J'ai dit ce que je fais pour combler l'écart"],
  exemple: ["J'ai situé : où, quand, avec qui", "J'ai dit ce que j'ai fait, moi", "J'ai donné un résultat"],
  motivation: ["J'ai cité une mission de l'offre", "Je l'ai reliée à quelque chose que j'ai déjà fait", "Ma réponse ne marcherait pas pour une autre entreprise"],
  condition: ["J'ai répondu oui ou non, sans détour", "J'ai dit mes limites, s'il y en a", "J'ai demandé la précision qui me manque"],
  retour: ["J'ai posé au moins deux questions", "Elles portent sur le travail, pas seulement sur le salaire", "J'ai demandé la suite du recrutement"],
};
const RAPPEL = "Préparez la situation, ce que vous avez fait, le résultat. Un stage, une formation ou un engagement associatif comptent aussi.";
/** Une demande de l'offre, citée telle quelle, coupée à un mot entier si elle est très longue. */
export const citer = (t) => { const x = String(t).replace(/\.{2,}/g, "…").replace(/[\s.;:,]+$/, ""); return `« ${x.length > 170 ? x.slice(0, 170).replace(/\s+\S*$/, "") + "…" : x} »`; };
const surLaLigne = (c) => (c.preuve ? `Votre CV le dit ici : « ${c.preuve.replace(/^\s*[-–•*]\s*|\s*\.$/g, "")} ». Dites la situation, ce que vous avez fait, le résultat.` : RAPPEL);

// Une condition physique se confirme : on ne raconte pas « une situation où vous avez montré du port de charges ».
export const seMontre = (e) => e.categorie === "savoir-etre" && !/condition physique|r[ée]sistance physique|port de charges?|port des? epi|charges lourdes|v[ée]hicul|p[ée]nible|debout/i.test(e.texte);
// Une condition d'accès (agrément, inscription, âge) se vérifie, elle ne se raconte pas.
export const seRaconte = (e) => ["competence", "outil"].includes(e.categorie) && !/^(vous )?([êe]tre|avoir|[êe]tes|avez) (d[ée]j[àa] )?(agr[ée]|titulaire|asserment|inscrit|majeur|[âa]g[ée]|[ée]ligible|\d+ ans)/i.test(e.texte);

/** @param r résultat de ecart(), ou null sans CV. @returns {{type, q, aide, relire}[]} de cinq à neuf questions. */
export function preparer(profil, r) {
  const cs = r?.correspondances || [];
  const l = [{ type: "presentation", q: "Présentez-vous en une minute.", aide: "Trois temps suffisent : ce que vous faites aujourd'hui, votre expérience la plus proche du poste, ce qui vous amène à cette offre." }];
  const exemple = (e, aide) => l.push({ type: "exemple", q: `L'offre demande ${citer(e.texte)}. Donnez un exemple concret.`, aide });
  if (r) {
    for (const c of cs.filter((c) => c.statut !== "presente" && !c.horsScore && c.niveau === "obligatoire").slice(0, 2))
      l.push({ type: "manque", q: `L'offre demande ${citer(c.texte)}. Comment y répondez-vous ?`, aide: "Votre CV ne le montre pas clairement, la question viendra. Dites ce que vous avez d'approchant, puis ce que vous faites pour combler l'écart." });
    for (const c of cs.filter((c) => c.statut === "presente" && c.categorie === "experience").slice(0, 1)) l.push({ type: "exemple", q: "Parlez-moi de votre expérience la plus proche de ce poste.", aide: surLaLigne(c) });
    for (const c of cs.filter((c) => c.statut === "presente" && seRaconte(c)).slice(0, 2)) exemple(c, surLaLigne(c));
  } else {
    // Sans CV : les demandes principales qui se racontent (un permis ou un diplôme se montre, il ne se raconte pas).
    for (const e of profil.exigences.filter(seRaconte).sort((a, b) => RANG[a.niveau] - RANG[b.niveau]).slice(0, 3)) exemple(e, RAPPEL);
  }
  const qualite = profil.exigences.find(seMontre);
  if (qualite) l.push({ type: "exemple", q: `L'offre demande ${citer(qualite.texte)}. Racontez une situation où vous l'avez montré.`, aide: "Un fait daté vaut mieux qu'un adjectif." });
  l.push({ type: "motivation", q: "Pourquoi ce poste, et pourquoi chez nous ?", aide: "Reliez une mission de l'offre à ce que vous avez déjà aimé faire." });
  const c = cs.find((x) => x.horsScore); if (c) l.push({ type: "condition", q: `Le poste demande ${citer(c.texte)}. Est-ce possible pour vous ?`, aide: "Votre CV ne le dit pas, on vous le demandera sûrement. Répondez franchement : un oui forcé se paie dès le premier mois." });
  // Offre courte ou très formelle : deux questions qui reviennent dans la plupart des entretiens.
  const large = [["Racontez une journée de travail, de stage ou de formation dont vous êtes satisfait.", RAPPEL], ["Qu'avez-vous appris dans votre dernière expérience, et à quoi cela servirait ici ?", "Un geste, un outil, une façon de faire : une seule chose, bien racontée."]];
  for (const [q, aide] of large) if (l.length < 5) l.push({ type: "exemple", q, aide });
  l.push({ type: "exemple", q: "Racontez une difficulté, au travail ou en formation, et comment vous l'avez réglée.", aide: "Choisissez une vraie difficulté, de taille raisonnable. Ce qui compte est ce que vous avez fait ensuite." });
  l.push({ type: "retour", q: "Avez-vous des questions à nous poser ?", aide: "Par exemple : à quoi ressemble la première semaine ? Avec qui vais-je travailler ? Quelle est la suite du recrutement ?" });
  return l.map((x) => ({ ...x, relire: RELIRE[x.type] }));
}
const RANG = { obligatoire: 0, souhaitee: 1, atout: 2 };

/**
 * Durée et silences d'un enregistrement, mesurés sur le volume seul (aucune reconnaissance de la parole).
 * @param niveaux volume efficace (0 à 1), un point toutes les `pas` millisecondes.
 * @returns {{duree, parole, pauses}|null} en millisecondes ; pauses : silences de plus de deux secondes entre deux prises de parole.
 */
export function rythme(niveaux, pas) {
  if (niveaux.length * pas < 1500) return null;
  const tri = [...niveaux].sort((a, b) => a - b), fond = tri[Math.floor(tri.length * .1)], fort = tri[Math.floor(tri.length * .95)];
  if (fort < .008) return { duree: niveaux.length * pas, parole: 0, pauses: 0 };
  const seuil = Math.max(.006, Math.min(fond + (fort - fond) * .18, fort * .5)), parle = niveaux.map((v) => v > seuil);
  const debut = parle.indexOf(true), fin = parle.lastIndexOf(true); let pauses = 0, muet = 0;
  for (let i = debut; i <= fin; i++) { if (parle[i]) { if (muet * pas > 2000) pauses++; muet = 0; } else muet++; }
  return { duree: niveaux.length * pas, parole: (fin - debut + 1) * pas, pauses };
}
