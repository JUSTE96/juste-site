// Petites règles d'écriture partagées. Un fichier à part : le suivi des candidatures n'a pas à charger tout le comparateur pour écrire « d'aide-soignant ».
const pli = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** « de » ou « d' » devant un métier : poste d'aide-soignant, poste d'hôtesse, poste de barman. */
export const de = (nom) => (/^([aeiouy]|h(?!arp|and|ock|aut|uit))/.test(pli(nom)) ? "d'" : "de ") + nom;
