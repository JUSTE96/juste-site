// Où chercher : une ville, un code postal, un département ou une région, compris une fois pour tous les sites.
//   lireLieu("Lyon (69)")      → le lieu, son département, son code Insee
//   chargerCommunes()          → les communes de 2 000 habitants et plus ; chargerCommunes(true) y ajoute toutes les autres
//   suggerer("véni")           → « Vénissieux (69) », « Venise »…
// Les listes viennent des données publiques (Insee, La Poste ; Licence Ouverte), mises en forme par outils/communes.py.

const pli = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[^a-z0-9]+/g, " ").trim();

const DEPARTEMENTS = "01 Ain,02 Aisne,03 Allier,04 Alpes-de-Haute-Provence,05 Hautes-Alpes,06 Alpes-Maritimes,07 Ardèche,08 Ardennes,09 Ariège,10 Aube,11 Aude,12 Aveyron,13 Bouches-du-Rhône,14 Calvados,15 Cantal,16 Charente,17 Charente-Maritime,18 Cher,19 Corrèze,2A Corse-du-Sud,2B Haute-Corse,21 Côte-d'Or,22 Côtes-d'Armor,23 Creuse,24 Dordogne,25 Doubs,26 Drôme,27 Eure,28 Eure-et-Loir,29 Finistère,30 Gard,31 Haute-Garonne,32 Gers,33 Gironde,34 Hérault,35 Ille-et-Vilaine,36 Indre,37 Indre-et-Loire,38 Isère,39 Jura,40 Landes,41 Loir-et-Cher,42 Loire,43 Haute-Loire,44 Loire-Atlantique,45 Loiret,46 Lot,47 Lot-et-Garonne,48 Lozère,49 Maine-et-Loire,50 Manche,51 Marne,52 Haute-Marne,53 Mayenne,54 Meurthe-et-Moselle,55 Meuse,56 Morbihan,57 Moselle,58 Nièvre,59 Nord,60 Oise,61 Orne,62 Pas-de-Calais,63 Puy-de-Dôme,64 Pyrénées-Atlantiques,65 Hautes-Pyrénées,66 Pyrénées-Orientales,67 Bas-Rhin,68 Haut-Rhin,69 Rhône,70 Haute-Saône,71 Saône-et-Loire,72 Sarthe,73 Savoie,74 Haute-Savoie,75 Paris,76 Seine-Maritime,77 Seine-et-Marne,78 Yvelines,79 Deux-Sèvres,80 Somme,81 Tarn,82 Tarn-et-Garonne,83 Var,84 Vaucluse,85 Vendée,86 Vienne,87 Haute-Vienne,88 Vosges,89 Yonne,90 Territoire de Belfort,91 Essonne,92 Hauts-de-Seine,93 Seine-Saint-Denis,94 Val-de-Marne,95 Val-d'Oise,971 Guadeloupe,972 Martinique,973 Guyane,974 La Réunion,976 Mayotte";
const REGIONS = "84 Auvergne-Rhône-Alpes,27 Bourgogne-Franche-Comté,53 Bretagne,24 Centre-Val de Loire,94 Corse,44 Grand Est,32 Hauts-de-France,11 Île-de-France,28 Normandie,75 Nouvelle-Aquitaine,76 Occitanie,52 Pays de la Loire,93 Provence-Alpes-Côte d'Azur";
const DE_REGION = new Map("11 75 77 78 91 92 93 94 95|24 18 28 36 37 41 45|27 21 25 39 58 70 71 89 90|28 14 27 50 61 76|32 02 59 60 62 80|44 08 10 51 52 54 55 57 67 68 88|52 44 49 53 72 85|53 22 29 35 56|75 16 17 19 23 24 33 40 47 64 79 86 87|76 09 11 12 30 31 32 34 46 48 65 66 81 82|84 01 03 07 15 26 38 42 43 63 69 73 74|93 04 05 06 13 83 84|94 2A 2B".split("|").map((l) => [l.slice(0, 2), l.slice(3).split(" ")]));
// Les villes où l'on cherche le plus, connues sans rien charger. Les autres arrivent avec les listes de moteur/communes.
const VILLES = "01 Bourg-en-Bresse Oyonnax|02 Laon Saint-Quentin Soissons|03 Moulins Vichy Montluçon|04 Digne-les-Bains Manosque|05 Gap Briançon|06 Nice Cannes Antibes Grasse Cagnes-sur-Mer|07 Privas Annonay Aubenas|08 Charleville-Mézières Sedan|09 Foix Pamiers|10 Troyes|11 Carcassonne Narbonne|12 Rodez Millau|13 Marseille Aix-en-Provence Arles Martigues Aubagne Istres Salon-de-Provence Vitrolles Marignane|14 Caen Lisieux Bayeux|15 Aurillac|16 Angoulême Cognac|17 La_Rochelle Saintes Rochefort Royan|18 Bourges Vierzon|19 Tulle Brive-la-Gaillarde|2A Ajaccio Porto-Vecchio|2B Bastia Corte|21 Dijon Beaune|22 Saint-Brieuc Lannion Dinan|23 Guéret|24 Périgueux Bergerac|25 Besançon Montbéliard Pontarlier|26 Valence Montélimar Romans-sur-Isère|27 Évreux Vernon Louviers|28 Chartres Dreux|29 Quimper Brest Concarneau Morlaix|30 Nîmes Alès|31 Toulouse Colomiers Blagnac Muret|32 Auch|33 Bordeaux Mérignac Pessac Libourne Arcachon|34 Montpellier Béziers Sète Lunel Frontignan Agde|35 Rennes Saint-Malo Fougères Vitré|36 Châteauroux Issoudun|37 Tours Joué-lès-Tours|38 Grenoble Bourgoin-Jallieu Vienne Échirolles Voiron|39 Lons-le-Saunier Dole|40 Mont-de-Marsan Dax|41 Blois Vendôme Romorantin-Lanthenay|42 Saint-Étienne Roanne Saint-Chamond|43 Le_Puy-en-Velay|44 Nantes Saint-Nazaire Saint-Herblain Rezé|45 Orléans Montargis|46 Cahors Figeac|47 Agen Villeneuve-sur-Lot Marmande|48 Mende|49 Angers Cholet Saumur|50 Saint-Lô Cherbourg-en-Cotentin Cherbourg Avranches Granville|51 Châlons-en-Champagne Reims Épernay|52 Chaumont Saint-Dizier|53 Laval Mayenne|54 Nancy Lunéville Vandœuvre-lès-Nancy|55 Bar-le-Duc Verdun|56 Vannes Lorient Pontivy|57 Metz Thionville Forbach Sarreguemines|58 Nevers|59 Lille Roubaix Tourcoing Dunkerque Valenciennes Villeneuve-d'Ascq Douai Cambrai Maubeuge|60 Beauvais Compiègne Creil|61 Alençon Flers Argentan|62 Arras Calais Boulogne-sur-Mer Lens Béthune Liévin|63 Clermont-Ferrand Riom Issoire|64 Pau Bayonne Anglet Biarritz|65 Tarbes Lourdes|66 Perpignan|67 Strasbourg Haguenau Sélestat Schiltigheim|68 Colmar Mulhouse|69 Lyon Villeurbanne Vénissieux Villefranche-sur-Saône Bron Vaulx-en-Velin Saint-Priest|70 Vesoul|71 Mâcon Chalon-sur-Saône Le_Creusot|72 Le_Mans|73 Chambéry Albertville Aix-les-Bains|74 Annecy Annemasse Cluses|75 Paris|76 Rouen Le_Havre Dieppe|77 Melun Meaux Chelles Fontainebleau Torcy|78 Versailles Sartrouville Mantes-la-Jolie Poissy Rambouillet|79 Niort Bressuire|80 Amiens Abbeville|81 Albi Castres|82 Montauban|83 Toulon Fréjus Draguignan Hyères La_Seyne-sur-Mer|84 Avignon Orange Carpentras Cavaillon|85 La_Roche-sur-Yon Les_Sables-d'Olonne Challans|86 Poitiers Châtellerault|87 Limoges|88 Épinal|89 Auxerre Sens|90 Belfort|91 Évry-Courcouronnes Évry Massy Corbeil-Essonnes Palaiseau Savigny-sur-Orge|92 Nanterre Boulogne-Billancourt Colombes Courbevoie Asnières-sur-Seine Rueil-Malmaison Levallois-Perret Antony Clichy Issy-les-Moulineaux Neuilly-sur-Seine|93 Bobigny Saint-Denis Montreuil Aubervilliers Aulnay-sous-Bois Drancy Noisy-le-Grand Pantin Bondy|94 Créteil Vitry-sur-Seine Champigny-sur-Marne Ivry-sur-Seine Villejuif Maisons-Alfort|95 Cergy Argenteuil Sarcelles Pontoise|971 Pointe-à-Pitre Basse-Terre Les_Abymes|972 Fort-de-France Le_Lamentin|973 Cayenne Saint-Laurent-du-Maroni Kourou|974 Le_Tampon Saint-Pierre_(Réunion)|976 Mamoudzou";
const decouper = (l) => l.split(",").map((x) => { const i = x.indexOf(" "); return [x.slice(0, i), x.slice(i + 1)]; });
const NOMS = new Map(decouper(DEPARTEMENTS)), PAR_NOM = new Map([...NOMS].map(([c, n]) => [pli(n), c])), PAR_REGION = new Map(decouper(REGIONS).map(([c, n]) => [pli(n), [c, n]]));
[["ile de france", "11"], ["paca", "93"], ["idf", "11"], ["rhone alpes", "84"], ["alsace", "44"], ["region parisienne", "11"]].forEach(([mot, c]) => PAR_REGION.set(mot, [c, decouper(REGIONS).find((r) => r[0] === c)[1]]));
PAR_NOM.set("reunion", "974");
const PAR_VILLE = new Map(VILLES.split("|").flatMap((g) => { const [c, ...v] = g.split(" "); return v.map((n) => [pli(n), [c, n.replace(/_/g, " ").replace(/ \(.*/, "")]]); }));
// Les lieux de travail qui ne sont pas des communes, ou que l'on nomme autrement.
[["la defense", "92", "La Défense"], ["sophia antipolis", "06", "Sophia Antipolis"], ["marne la vallee", "77", "Marne-la-Vallée"], ["roissy", "95", "Roissy-en-France"], ["roissy cdg", "95", "Roissy-en-France"]].forEach(([mot, c, n]) => PAR_VILLE.set(mot, [c, n]));
export const nomDepartement = (code) => NOMS.get(code) || "";
// Territoires qui ont un code postal mais pas de numéro de département : leur nom se cherche, leur numéro ne filtre pas.
const HORS = new Map([["975", "Saint-Pierre-et-Miquelon"], ["977", "Saint-Barthélemy"], ["978", "Saint-Martin"], ["986", "Wallis-et-Futuna"], ["987", "Polynésie française"], ["988", "Nouvelle-Calédonie"]]);
const sansNumero = (l) => (HORS.has(l.dep) ? { ...l, dep: "", insee: "", cp: "", autres: [] } : l);
/** Le département d'un code postal ou d'un numéro : « 69003 » → 69, « 20200 » → 2B, « 97410 » → 974. */
function codeDe(n) {
  const c = String(n).toUpperCase();
  if (/^\d{5}$/.test(c)) return codeDe(/^9[78]/.test(c) ? c.slice(0, 3) : c.startsWith("20") ? (+c < 20200 ? "2A" : "2B") : c.slice(0, 2));
  return NOMS.has(c) || HORS.has(c) ? c : NOMS.has("0" + c) ? "0" + c : "";
}

/** Une annonce située « 69 - Lyon 03 », département 69, est-elle dans le lieu compris par lireLieu ? `large` : une ville vaut tout son département. */
export function dansLieu(l, lieu, dep, large = false) {
  if (!l.texte) return true;
  const d = String(dep || "").toUpperCase().padStart(2, "0");
  if (l.region) return !!DE_REGION.get(l.region)?.includes(d);
  if (l.dep && (large || !l.ville)) return d === l.dep;
  return (!l.dep || !dep || d === l.dep) && (" " + pli(lieu) + " ").includes(" " + pli(l.ville) + " ");
}

/* ---------- les communes ---------- */
// nom plié → [{ nom, dep, insee, taille, cp }], de la plus peuplée à la moins peuplée. Vide tant que rien n'est chargé.
const COMMUNES = new Map(), PAR_CP = new Map(); let recues = 0;
/** Retient une liste de communes : « 69;123Lyon6 69001,259Vénissieux4 69200 », un département par ligne. */
export function apprendre(liste) {
  for (const ligne of String(liste).split("\n")) {
    const i = ligne.indexOf(";"); if (i < 0) continue;
    const dep = ligne.slice(0, i);
    for (const c of ligne.slice(i + 1).split(",")) {
      const m = /^(\d{2,3})([^\d]+?)(\d?)(?: (\d{5}))?$/.exec(c); if (!m) continue;
      const v = { nom: m[2], dep, insee: dep + m[1], taille: +m[3] || 0, cp: m[4] || "" }, cle = pli(v.nom), memes = COMMUNES.get(cle);
      if (memes?.some((x) => x.insee === v.insee)) continue;
      if (memes) { memes.push(v); memes.sort((a, b) => b.taille - a.taille); } else COMMUNES.set(cle, [v]);
      if (v.cp) { const p = PAR_CP.get(v.cp); if (!p || p.taille < v.taille) PAR_CP.set(v.cp, v); }
      recues++;
    }
  }
  return recues;
}
const demandes = {};
/** Va chercher les communes, une seule fois, sur le site lui-même. Sans réseau, les grandes villes restent connues. */
export function chargerCommunes(toutes = false) {
  const lire = (nom) => (demandes[nom] ??= fetch(new URL(`./communes/${nom}.txt?v=1`, import.meta.url)).then((r) => (r.ok ? r.text() : Promise.reject())).then(apprendre).catch(() => { delete demandes[nom]; return 0; }));
  return toutes ? lire("grandes").then(() => lire("petites")) : lire("grandes");
}
const deNom = (cle) => COMMUNES.get(cle) || COMMUNES.get(cle.replace(/^st /, "saint ").replace(/^ste /, "sainte ")) || COMMUNES.get(cle.replace(/^(?:la|le|les|l) /, "")) || ["le ", "la ", "les ", "l "].map((a) => COMMUNES.get(a + cle)).find(Boolean) || [];
/** « Aulnay » → Aulnay-sous-Bois, « Saint-Ouen » → Saint-Ouen-sur-Seine : la seule grande commune dont le nom continue ce qui est écrit, si elle dépasse nettement `mieux`. */
function deDebut(cle, mieux = -1, dep = "") {
  if (cle.length < 4 || /^(saint|sainte|les|villa|ville|mont|pont)$/.test(cle)) return null;
  let a = null, b = null; for (const [k, v] of COMMUNES) if (k.startsWith(cle + " ") && (!dep || v[0].dep === dep)) { if (!a || v[0].taille > a.taille) { b = a; a = v[0]; } else if (!b || v[0].taille > b.taille) b = v[0]; }
  return a && a.taille >= (dep ? 0 : Math.max(3, mieux + 2)) && a.taille > (b?.taille ?? -1) ? a : null;
}
const ARRONDISSEMENTS = [[/^75\d{3}$/, "paris"], [/^6900[1-9]$/, "lyon"], [/^130(?:0[1-9]|1[0-6])$/, "marseille"]];
/** Huit lieux au plus qui commencent par ce qui est écrit, les plus peuplés d'abord. */
export function suggerer(debut) {
  const cle = pli(debut); if (cle.length < 2 || /\d/.test(cle)) return [];
  const l = []; for (const [k, v] of COMMUNES) if (k.startsWith(cle)) l.push(...v);
  l.sort((a, b) => b.taille - a.taille || a.nom.localeCompare(b.nom, "fr"));
  const zones = [...NOMS].filter(([, n]) => pli(n).startsWith(cle)).map(([, n]) => n).concat(decouper(REGIONS).filter(([, n]) => pli(n).startsWith(cle)).map(([, n]) => n));
  return [...new Set([...zones.slice(0, 3), ...l.slice(0, 8).map((v) => `${v.nom} (${v.dep})`)])].slice(0, 8);
}

/**
 * Ce que la personne a écrit dans « Où ? », compris une fois pour tous les sites.
 * @returns {{ texte, dep, region, ville, insee, autres, distance, doute }}  dep : numéro du département ; region : code de région ; insee, cp : code de la commune et son premier code postal, s'ils sont connus ;
 *   autres : départements où une autre commune porte ce nom ; compris : ce qui était écrit, quand le nom a été complété ; doute : ville dont on ne connaît pas le département
 */
export const lireLieu = (saisie) => sansNumero(lire(saisie));
function lire(saisie) {
  const t = String(saisie || "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80), vide = { texte: "", dep: "", region: "", ville: "", insee: "", cp: "", autres: [], compris: "", distance: false, doute: false };
  if (!t || /^(france|partout|toute la france|france entiere)$/.test(pli(t))) return vide;
  if (/^(teletravail|a distance|remote|full remote|100 teletravail)$/.test(pli(t))) return { ...vide, distance: true };
  // « 59000 Lille » se lit comme « Lille 59000 » ; « Paris 15 » ou « Lyon 3e » est un arrondissement, pas un département.
  const quartier = /^(paris|lyon|marseille)\s+(?:\d{1,2}|75\d{3}|69\d{3}|13\d{3})\s*(?:e|er|eme|ème)?$/i.exec(t); if (quartier) return lire(quartier[1]);
  // « 69 - Lyon 03 » : la façon d'écrire de France Travail.
  const officiel = /^(\d{2,3}|2[AB])\s*-\s*(\D.*)$/i.exec(t); if (officiel && NOMS.has(officiel[1].toUpperCase())) return lire(`${officiel[2].replace(/\s+\d{1,2}\s*(?:er?|[eè]me)?(?:\s+arrondissement)?$/i, "")} (${officiel[1]})`);
  const devant = /^(\d{5})\s+(\D.*)$/.exec(t); if (devant) return lire(`${devant[2]} ${devant[1]}`);
  const num = /^(.*?)[\s,(-]*\b(\d{5}|97\d|98[678]|2[abAB]|\d{1,2})\)?$/.exec(t), dep = num ? codeDe(num[2]) : "";
  const nom = (dep ? num[1] : t).replace(/[\s,(-]+$/, "").trim(), cle = pli(nom);
  if (dep && !nom) {
    // Un code postal seul désigne une ville : la plus peuplée de celles qui le partagent.
    const grande = ARRONDISSEMENTS.find(([r]) => r.test(num[2]))?.[1]; if (grande) return lire(grande);
    const c = PAR_CP.get(num[2]); if (c) return { ...vide, texte: c.nom, dep: c.dep, ville: c.nom, insee: c.insee, cp: c.cp };
    return { ...vide, texte: NOMS.get(dep) || HORS.get(dep), dep };
  }
  if (!dep) {
    // « Paris » est une ville et un département ; « Corse », « Mayenne » ou « Vienne » : la ville n'est prise que si le département ne porte pas ce nom.
    const d = PAR_NOM.get(cle); if (d && d !== "75") return { ...vide, texte: NOMS.get(d), dep: d, autres: deNom(cle).filter((x) => x.dep !== d && x.taille > 2).map((x) => x.dep) };
    const r = PAR_REGION.get(cle); if (r) return { ...vide, texte: r[1], region: r[0] };
    const v = PAR_VILLE.get(cle) || PAR_VILLE.get(cle.replace(/^st /, "saint ").replace(/^ste /, "sainte ")), memes = deNom(cle);
    // La ville la plus cherchée d'abord, sinon la plus peuplée. Plusieurs villages du même nom et de même taille : on ne choisit pas à la place de la personne.
    const seule = memes[0]?.taille > (memes[1]?.taille ?? -1) ? memes[0] : null, longue = v ? null : deDebut(cle, memes[0]?.taille);
    const c = v ? memes.find((x) => x.dep === v[0]) || deDebut(cle, -1, v[0]) : longue || seule;
    const autres = [...new Set(memes.filter((x) => x !== c && (!c || (x.taille > 0 && x.taille >= c.taille - 2)) && x.dep !== c?.dep).map((x) => x.dep))].sort();
    if (v) return { ...vide, texte: v[1], dep: v[0], ville: v[1], insee: c?.insee || "", cp: c?.cp || "", autres };
    if (c) return { ...vide, texte: c.nom, dep: c.dep, ville: c.nom, insee: c.insee, cp: c.cp, autres: longue ? memes.map((x) => x.dep) : autres, compris: longue ? memes[0]?.nom || nom : "" };
    return { ...vide, texte: nom, ville: nom, autres, doute: true };
  }
  if (PAR_NOM.get(cle) === dep && dep !== "75") return { ...vide, texte: NOMS.get(dep), dep };
  const c = deNom(cle).find((x) => x.dep === dep) || deDebut(cle, -1, dep);
  return { ...vide, texte: c?.nom || nom, dep, ville: c?.nom || nom, insee: c?.insee || "", cp: c?.cp || "" };
}
