// JusteCV : une mission de l'offre, dite comme dans un CV. Fichier à part : une page déjà en mémoire dans un navigateur ne peut pas en mélanger deux versions.

// « Vous préparez nos commandes » devient « Préparer les commandes : [nombre, fréquence ou résultat] ». Le blanc reste à la personne : sans lui, la ligne ne prouve rien.
const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const IRREGULIERS = { faites: "faire", fais: "faire", etes: "être", es: "être", tenez: "tenir", tiens: "tenir", maintenez: "maintenir", entretenez: "entretenir", entretiens: "entretenir", intervenez: "intervenir", interviens: "intervenir", prevenez: "prévenir", previens: "prévenir", recevez: "recevoir", recois: "recevoir", servez: "servir", sers: "servir", mettez: "mettre", mets: "mettre", transmettez: "transmettre", transmets: "transmettre", prenez: "prendre", prends: "prendre", vendez: "vendre", vends: "vendre", rendez: "rendre", rends: "rendre", repondez: "répondre", reponds: "répondre", conduisez: "conduire", conduis: "conduire", produisez: "produire", produis: "produire", construisez: "construire", construis: "construire", ecrivez: "écrire", ecris: "écrire", suivez: "suivre", suis: "suivre", lisez: "lire", lis: "lire", accueillez: "accueillir", accueilles: "accueillir", ouvrez: "ouvrir", ouvres: "ouvrir", offrez: "offrir", decouvrez: "découvrir", peignez: "peindre", peins: "peindre", joignez: "joindre", resolvez: "résoudre", concevez: "concevoir", concois: "concevoir", traduisez: "traduire", instruisez: "instruire", cuisez: "cuire", battez: "battre", rejoignez: "rejoindre", allez: "aller", vas: "aller", pouvez: "pouvoir", devez: "devoir", avez: "avoir", as: "avoir", promouvez: "promouvoir", defendez: "défendre", descendez: "descendre", tondez: "tondre", tonds: "tondre", pesez: "peser", peses: "peser", appelles: "appeler", rappelles: "rappeler", achetes: "acheter", leves: "lever", emmenes: "emmener", amenes: "amener" };
const sansAccent = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
function infinitif(verbe) {
  const v = verbe.toLowerCase(), i = IRREGULIERS[sansAccent(v)]; if (i) return i;
  // « reprenez », « remettez », « entreprenez » : le verbe simple donne la fin.
  const p = /^(.*?(?:re|ap|com|entre|sur|per|pro|sou|ad|de|dé|inter|par|main|ob|é))(prenez|prends|mettez|mets|tenez|tiens|venez|viens|faites|fais|vendez|vends)$/.exec(v); if (p) return p[1] + { p: "prendre", m: "mettre", t: "tenir", f: "faire", v: /^ve?n?d/.test(p[2]) ? "vendre" : "venir" }[p[2][0]];
  if (/^(?:(?:en|dé)caiss|laiss|délaiss|(?:r?a)?baiss|gliss|(?:dé|re)?viss|liss|tiss|hiss|rapetiss)ez$/.test(v)) return v.replace(/ez$/, "er"); if (/[^é]erez$/.test(v)) return v.replace(/erez$/, "er");
  if (/issez$/.test(v)) return v.replace(/issez$/, "ir"); if (/ez$/.test(v)) return v.replace(/ez$/, "er");
  if (/[aou]ies$/.test(v)) return v.replace(/ies$/, "yer"); if (/è([^aeiouy]{1,2})es$/.test(v)) return v.replace(/è([^aeiouy]{1,2})es$/, "é$1er");
  if (/es$/.test(v)) return v.replace(/es$/, "er"); return /is$/.test(v) ? v.replace(/is$/, "ir") : null;
}
const FEMININ = /(?:tion|sion|ée|té|tte|nce|ie|ure|ine|esse|elle|(?<!feu)ille|ise|ique|erie|ade|ude|ale|oire)$|^(?:équipe|caisse|salle|clientèle|cuisine|flotte|marque|page|ligne|gamme|force|base|structure|maison|table|chambre|cabine|zone|agence|carte|direction)$/i;
export function ligneMission(texte) {
  let t = String(texte || "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim().replace(/[\s.;:,]+$/, "");
  if (/\p{Lu}{4}/u.test(t) && t === t.toUpperCase()) t = t.toLowerCase();
  t = t.replace(/^(?:(?:au quotidien|chaque jour|ensuite|enfin|puis|aussi|également|vous (?:serez|êtes) (?:amenée?|chargée?)(?:\(e\)|·e)? (?:à|de)|(?:vous|tu) (?:pourrez|pourras|devrez|devras|pouvez|peux)(?: aussi| également)?|votre (?:rôle|mission) (?:est|sera) (?:de|d['’]))[\s,:]*)+/iu, "");
  // « La délivrance des ordonnances et le conseil au comptoir » : un CV ne met pas d'article. « Les accompagner » en garde un : c'est un pronom.
  if (/^(?:l['’]|(?:le|la|les) )(?!\p{L}+(?:er|ir)(?!\p{L}))/iu.test(t)) t = t.replace(/^(?:l['’]|(?:le|la|les) )/i, "").replace(/(\bet |, )(?:l['’]|(?:le|la|les) )(?!\p{L}+(?:er|ir)(?!\p{L}))/giu, "$1");
  t = t.replace(/(^|\b(?:et|ou|puis)\s+|,\s*)(?:vous|tu)\s+((?:l['’]|les |la |le |en |y |m['’]|nous |me |t['’]|te |vous )?)(\p{L}+)/giu, (tout, avant, pronom, verbe) => { const i = infinitif(verbe); return i ? `${avant}${/^(?:m|nous)/i.test(pronom) ? "" : /^(?:t|vous)/i.test(pronom) ? (/^[aeiouhéèê]/i.test(i) ? "s'" : "se ") : pronom}${i}` : tout; });
  t = t.replace(/^(\p{L}{3,}ez)(?![\p{L}-])/iu, (v) => infinitif(v) || v).replace(/,?\s+(?:quand|lorsque) (?:je|nous|on) .*$/iu, "").replace(/ avec (?:moi|nous)$/iu, "");
  // « Vous réceptionnez et rangez les colis » : le second verbe suit le premier.
  if (/^\p{L}+(?:er|ir|re)\b/iu.test(t)) t = t.replace(/\b(et|ou|puis)\s+(\p{L}{3,}ez)(?!\p{L})/giu, (tout, mot, verbe) => `${mot} ${infinitif(verbe) || verbe}`);
  t = t.replace(/\bde (?:vos|nos|tes) /giu, "des ").replace(/\bà (?:vos|nos|tes) /giu, "aux ").replace(/(?<!\p{L})(?:vos|nos|tes) /giu, "les ").replace(/(?<!\p{L})(de |à )?(?:votre|notre|ton|ta) (\p{L}+)/giu, (tout, de = "", nom) => (/^[aeiouhéèêâîô]/i.test(nom) ? `${de}l'${nom}` : FEMININ.test(nom) ? `${de}la ${nom}` : de ? `${/^d/i.test(de) ? "du" : "au"} ${nom}` : `le ${nom}`));
  return `${majuscule(t)} : [nombre, fréquence ou résultat]`;
}
