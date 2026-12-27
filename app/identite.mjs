// Le nom écrit en tête d'un CV. Il sert à le masquer avant l'envoi, et à ne pas mélanger les coordonnées de deux personnes.
// Dans le doute, on ne rend rien : un intitulé de poste pris pour un nom serait masqué partout dans le CV.
const pli = (t) => String(t || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[\s-]+/g, " ").trim();
const JAMAIS = /\b(cv|curriculum|vitae|profil|experiences?|formations?|competences?|langues?|contact|coordonnees|objectif|parcours|projets?|loisirs|diplomes?|etudes|bac|bts|dut|cap|bep|cqp|licence|bachelor|master|mba|permis|anglais|stage|alternance|apprentissage|emploi|poste|recherche|candidature|disponible|junior|senior|confirmee?|debutante?|web|digital|marketing|ventes?|gestion|services?|logistique|administrati(?:f|ve)|commercial(?:e|es)?|polyvalente?|en|et|sur|pour|par|avec|sans|industri(?:e|el|elle|els)|informatiques?|systemes?|reseaux?|securite|batiment|btp|travaux|espaces|commerce|magasin|boutique|sante|soins?|restaurant|restauration|hotellerie|transports?|maintenance|production|qualite|equipes?|clientele|clients?|bureau|ecole|college|lycee|universite|centre|mission|rue|avenue|boulevard|entreprise|societe)\b/;
// Un métier en premier mot, c'est un titre. Plus loin, ce peut être un nom de famille : « Paul Boulanger ». Les terminaisons de métier
// suffisent presque toujours ; quelques prénoms finissent pareil et sont gardés.
const METIER = /^(?:[a-z]+(?:eur|euse|rice|i?ere?|iste|ienne|ien|ante|logue|aire|ment|age|tion|ure)|assistant|agente?|chef|cheffe|chargee?|responsable|employee?|ingenieur|aide|accompagnant|comptable|cariste|macon|peintre|designer|manager|product|data|full|front|back|software|project|business|sales|customer|community|office|key|account|human|art|enseignant|hote|hotesse|barman|barmaid|avocate?|analyste|architecte|attachee?|gerante?|commis|surveillant|consultant|etudiante?|jeune|femme|homme|valet|medecin|psychologue|cadre|adjointe?|premier|second|maitre|maitresse|charpentier|contremaitre|ouvrier|manoeuvre|manœuvre|pilote|cariste|garde|guide|clerc|expert|experte|intervenant|artisan|chimiste|chercheur|docteur|professeure?|directeur|apprentie?|marchande?|demi|sous|fabricant|night|store|prepose|kinesitherapeute|deleguee?|correspondant|accueillant|lieutenant|principale?|commercant|syndic|cadet|motard|grande?|petite|nouvelle|bon|bonne)\b/;
const PRENOM = /^(olivier|xavier|javier|didier|gaut(?:h)?ier|roger|robert|albert|hubert|norbert|esther|ester|jennifer|walter|alexander|peter|amer|omer|homere|werner|gunter|xavière|beatrice|maurice|patrice|fabrice|brice|clarice|baptiste|evariste|adrien|hadrien|julien|lucien|damien|fabien|bastien|sebastien|aurelien|vivien|flavien|emilien|gratien|cyprien|maximilien|valerien|adrienne|lucienne|julienne|fabienne|vivienne|etienne|fleur|ameur|claire|hilaire|clement|dante|pierre|jean|laure|maure|pere)\b/;
const MOT = /^(?:\p{Lu}[\p{L}'’.]*|d['’]\p{Lu}[\p{L}]*|d[eu]|des|la|le|van|von|el|al|ben|da|dos|di)(?:-\p{L}[\p{L}'’]*)*$/u;
const estNom = (t) => { const m = t.split(/\s+/); return m.length >= 2 && m.length <= 5 && t.length <= 60 && m.every((x) => MOT.test(x)) && m.filter((x) => /^\p{Lu}['’]?\p{L}/u.test(x)).length >= 2 && !JAMAIS.test(pli(t)) && (PRENOM.test(pli(t)) || !METIER.test(pli(t))); };

export function nomDuCv(cv) {
  const lignes = String(cv || "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 6);
  const champ = (re) => { for (const l of lignes) { const m = re.exec(l); if (m) return m[1].trim(); } return ""; };
  // « Nom : Exemple » et « Prénom : Camille », sur une ou deux lignes.
  const nom = champ(/^nom(?:\s+de\s+famille)?\s*:\s*(\S.{0,58})$/iu), prenom = champ(/^pr[ée]nom\s*:\s*(\S.{0,58})$/iu), ensemble = champ(/^(?:pr[ée]nom et nom|nom et pr[ée]nom|nom,? pr[ée]nom)\s*:\s*(\S.{0,58})$/iu);
  if (ensemble || nom || prenom) return ensemble || `${prenom} ${nom}`.trim();
  // Sinon la première ligne, ou la deuxième quand la première est un titre (« Curriculum vitae », un poste), jamais sous une rubrique.
  if (/^(?:exp|form|comp|lang|profil|parcours|dipl|loisir)/.test(pli(lignes[0]))) return "";
  for (const l of lignes.slice(0, 2)) { const t = l.split(/\s*[|,;·•(]|\s+[–—-]\s+|\s{3,}|\t/)[0].trim(); if (estNom(t)) return t; }
  return "";
}
export const memeNom = (a, b) => { const x = pli(a).split(" ").sort().join(" "); return !!x && x === pli(b).split(" ").sort().join(" "); };
/** Ce que le CV dit lui-même de sa personne. */
export const coordonneesDuCv = (cv) => ({ name: nomDuCv(cv), city: "", email: /[\p{L}\p{N}.+_-]+@[\p{L}\p{N}.-]+\.\p{L}{2,}/u.exec(cv)?.[0] || "", phone: /(?:^|\D)((?:\+33|0033|0)\s*(?:\(0\)\s*)?[1-9](?:[\s().-]*\d{2}){4})(?!\d)/.exec(cv)?.[1].trim() || "" });
