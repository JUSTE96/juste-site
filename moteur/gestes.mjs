// Les gestes du travail : comment une offre et un CV disent la même tâche avec d'autres mots.
// Ne sert qu'aux missions (hors score). « Repérer les faux billets » et « détection des billets douteux » : le même geste.
// Une ligne par geste. Les mots sont en minuscules, sans accent ni apostrophe ; \w* couvre les formes du verbe.
import { preparer, possible, debutsDuTexte } from "./mots.mjs";
const G = (t) => t.trim().split("\n").map((l) => { const i = l.indexOf(":"); return [l.slice(0, i).trim(), new RegExp(`\\b(?:${l.slice(i + 1).trim()})\\b`, "g")]; });
export const GESTES = G(String.raw`
accueil: accueil\w*|recevoir|recevez|bonjour|(?:au|du|de) comptoir|guichet|standard|reception (?:des |de |du )?(?:clients?|public|visiteurs?|patients?|proprietaires|familles)|hotes(?:se)?s? d accueil|orient\w* (?:les |des |vers )\w+|recois|recoit|recevais|indiqu\w* (?:leur |le |son )?chemin|accueillante?
conseil: conseil\w*|renseign\w*(?! (?:la|le|les|l|une?|des|du) (?:main|fiches?|dossiers?|documents?|registres?|logiciel|gmao|tableaux?|bons?|formulaires?|suivi))|orientation (?:des )?clients?|argument\w*
vente: vente\w*|vendre|vendez|vendeu\w*|commercialis\w*|panier moyen|ventes? additionnelles?
fidelisation: fidelis\w*|carte de fidelite|suivi (?:de la )?clientele|portefeuille (?:de |d une? )?(?:\d+ )?clients?|parc (?:de )?(?:\d+ )?clients?|reengag\w*|suivi (?:des )?clients?|clients? fideles?
prospection: prospect\w*|phoning|demarch\w*|appels? sortants?|porte a porte|rendez vous commerciaux|portes? pouss\w*|appels? a froid|nouveaux clients|chasse|nouveaux contrats
negociation: negoci\w*|marges?|negos?|remises? (?:commerciales?|maxi\w*)
encaissement: encaiss\w*|(?:tenir|tenue de|tenez|tiens) (?:une |la |sa |votre )?caisse|caisse|paiements?|especes|cheques?(?! (?:emploi|cadeaux?|vacances))|titres? restaurants?|tpe|addition|rendu de monnaie|regie|reglement des consultations|tiers payant
fonddecaisse: fonds? de caisse|(?:comptage|compter|compte|ouverture|cloture|controle) (?:du |de |de la |la |le )?(?:tiroir|caisse)|feuille de recette|remises? en banque|ecarts? de caisse|la compter le soir|recettes? du jour
fauxbillets: faux billets?|billets? douteux|fausse monnaie|billets? au stylo
caisseauto: (?:caisses?|bornes?) (?:automatiques?|libre service|rapides?)|libre service : deblocage|self ?scan\w*
servirclients: servir(?! (?:d|de)\b)|servez|service (?:au|des) (?:comptoir|clients?|portions)|service des clients
rayon: mises? en rayon|reassort\w*|reapprovisionn\w*|remplissage (?:des |du )?(?:rayons?|lineaires?)|facing|achaland\w*|rayons?|lineaires?
vitrine: vitrines?|etalages?|presentoirs?|merchandising|mise en place des (?:croissants|viennoiseries|gateaux|patisseries|produits|fleurs)|implantations?|etiquettes de prix|garni\w*|devantures?
dates: dates? (?:limites?|de peremption|courtes?)|dlc|dluo|rotation des (?:produits|stocks)|fifo|peremptions?
inventaire: inventaires?|gestion (?:des |de )?stocks?|stocks?|reserve
ruptures: ruptures?|manquants?|manquait|reliquats?|produits? de remplacement|un remplacement
comptage: quantites?|comptage|compter|pointage|verifi\w* (?:le |du )?(?:contenu|nombre)|bons? de (?:commande|livraison)|bl|bordereaux?|recomptage
picking: picking|commande vocale|au vocal|prelev\w*|colis h|ramass\w* (?:les |des )?courses|drive|prepa\w* (?:et \w+ )?(?:de |des |les |d |vos |les )?commandes?
palette: palettes?|palettis\w*
filmage: film(?:er|age|euse|ez)|sangl\w*|cerclage
chariot: transpalettes?|autoportes?|gerbeurs?|chariots? elevateurs?|chariots?|caces|cariste|conducteur porte
reception: reception (?:des |de |d )?(?:marchandises?|cartons?|palettes?|colis|livraisons?|produits?|commandes?)|receptionn\w*|dechargement|decharger|dechargez|quai|reception (?:de |des )?(?:la |les )?(?:marchandises?|commandes?)|range\w* (?:les |des )?livraisons?|(?:grossistes?|repartiteurs?)|automate|rangement (?:chambre|en reserve|des livraisons)|arrivages?|deball\w*|(?:recois|recoit|recevoir) (?:le |les |la )?(?:camion|livraisons?|marchandises?|colis|commandes?)
expedition: expedi\w*|chargement|charger|chargez|affret\w*
emballage: emball\w*|conditionn\w*|mise en cartons?|colisage|etiquetage|barquettes?|mises? en (?:barquettes?|etuis?|sachets?|colis|sacs?|bouteilles?)|etuis?|sachets?|empaquet\w*
port: port de charges?|manutention\w*(?! des (?:patients|personnes|residents))|(?:montee|monter|montez) (?:en |a l )etages?|sangle|porter (?:des |les )?(?:charges|cartons|meubles)
livraison: livr(?:er|ez|aison|aisons|e|ais|eur|euse)|tournees?|points par jour|distribution (?:de |des )?colis|messagerie|express
signature: signer(?: le bon de livraison)?|signature|emarge\w*|avis de passage|code de remise|preuve de livraison
installation: install\w*|mettez? en service|mise en service|branche(?:ment|r|z)|raccord\w*
reprise: repren\w* l ancien|repris\w* (?:de |des |du |d )?(?:l |les |anciens?|vieux|usages?)\w*|d3e|deee|dechetterie
niveaux: niveaux?(?: d huile)?|huile|lave glace|pression des pneus|plein(?: de carburant)?|liquides
lavagevehicule: (?:lavage|nettoyage|proprete|entretien|laver|nettoyer) (?:du |des |de la |le |la |les )?(?:camion|vehicules?|voitures?|scooter|cabine)|(?:lavage|nettoyage|proprete|entretien|laver|nettoyer|balayage|balayer)(?: et \w+)?(?: interieur| exterieur)? (?:du |des |de la |de l |le |la |les |l |d un )?(?:autocars?|cars?|bus|remorques?|habitacles?|carrosseries?|ambulances?|taxis?|vehicules?)
conduite: conduite|autoportes?|cariste|conduire|conduisez|permis|gps|au volant|chauffeur
rondes: rondes?|je passe dans les|tourner dans les couloirs|tour de garde|toutes les (?:deux|trois|\d) ?(?:h|heures)|(?:le |un |mon |je fais le )?tour (?:du |de la |des |de l )(?:magasin|site|batiments?|locaux|etablissement|fermeture|entrepot)|tour de fermeture|ferme(?:r|ture)? (?:les |des )(?:portes|acces|issues)
securitepersonnes: veiller a la securite|securite des (?:residents|personnes|enfants|patients|biens)|barrieres|gardiennage|surveillance (?:nocturne|generale|de sites?|d entrepots?|des locaux)
acces: controles? (?:des |d |de l |aux )?(?:acces|entrees?)|filtrage|badges?|portail|entree du personnel|carnets a l entree|(?:controles?|controler|controlez|surveill\w*|filtr\w*|ger\w*) (?:les |des |l |aux )?entrees?(?: et (?:les |des |aux )?sorties?)?(?: (?:a la grille|du personnel|des eleves|des visiteurs|des vehicules))?|(?:controle|verifie|fouille) (?:les |des )?sacs|grille|autorises au portail
video: videos?(?:surveillance|protection)?|cameras?|ecrans? (?:de controle|video)|telesurveillance
incendie: incendies?|ssi|evacuations?(?! (?:des (?:dechets|gravats|eaux|fontes)|dasri|pvc))|levees? de doute|pompiers|desenfumage|extincteurs?|baes|issues de secours|degagements|permis (?:de )?feu|points? feu|rondier
maincourante: main courante|rapports? d (?:incident|intervention|evenement)|consignes et evenements|compte rendu d intervention|cahier de consignes|mce|comptes rendus d (?:incident|intervention|evenement)s?|rapports? d evenements?
secours: secours|secour\w*|defibrillateur|malaises?|blesses?|sst|psc1|pls|assistance (?:aux|a la) (?:personnes?|victimes?)|dae|reanimation|premiers secours
interpellation: interpell\w*|antivol|vols?|demarque
toilette: toilettes?|soins? d hygiene|aide a l habillage|habill\w*|douche|nursing|se laver|a se lever|(?:aide|aider|aidais) (?:au |a (?:se )?)(?:lever|coucher|laver)|(?:choisir|mettre) (?:ses|leurs) vetements|coucher
repasaide: aides? (?:aux |au |a la prise des )repas|repas (?:des |aux )(?:residents|patients|enfants)|prise des repas|(?:fait|faire|fais|faisais|donne\w*|aid\w*) (?:a )?(?:manger|boire)
transfert: transferts?|leve (?:malade|personne)|drap de glisse|verticalisateur|(?:lever|passage) (?:du |au )?(?:lit|fauteuil)|aide au lever|mobilis\w*
escarres: escarres?|changements? de position|retourne\w* les personnes|matelas a air|effleurages?
constantes: constantes?|tension|temperature|glycemies?|saturation|etat (?:clinique|general|de sante)|appel (?:de |du )?(?:l )?(?:interne|medecin)|degradation|pouls|alerter le medecin|surveillance (?:clinique|des patients|inr|post operatoire)|parametres vitaux
soinsinfirmiers: pansements?|injections?|perfusions?|prises? de sang|prelevements?|soins infirmiers|perfs?|transfusions?|sondages?|vvp|vac|catheters?|ponctions?|soins techniques|ecg|aerosols?
sonnettes: sonnettes?|appels? (?:des )?malades?|ca sonne
rassurer: rassur\w*|apais\w*|reconfort\w*|redescendre la pression|desamorc\w*|calmer|ecoute active
desorientation: desorient\w*|perdus?|alzheimer|troubles? cognitifs?|unite protegee|demences?
transmissions: dossier (?:de soins |patient )informatise|transmissions?|observations?|cahier de liaison|dossier de soins?|logiciel de soins?|netsoins|titan|soins relationnels|transmissions ciblees|dxcare|osiris|dossier (?:de soins |patient )?informatise|dpi|cahier de transmissions?|(?:carnet|cahier|classeur) (?:de |pour |des )?(?:l )?(?:liaison|infirmiere?|transmissions?|suivi|la famille)|(?:ecris|note|noter|ecrire) .{0,20}(?:carnet|cahier)|cahier de consignes|je note (?:tout|ce)|note\w* (?:les |vos |mes )?(?:observations|interventions|passages)
dossierpatient: dossiers? (?:des )?(?:patients?|medica\w+)|ouverture des dossiers?|numeris\w*|fiches des (?:patients|animaux)
teletransmission: teletransmission|feuilles? de soins?|cotation|ngap|ccam|sesam|rejets?|tiers payant
agenda: agendas?|rendez vous|doctolib|plannings?|convocations?|calendriers?
frappe: frappe|transcri\w*|dict\w*|mots par minute|comptes? rendus?|dactylo\w*
courrier: courriers?|mails?|e mails?|correspondances?|lettres?|publipostage|(?:distribution|tri|enregistrement|ventilation|affranchissement|distribu\w*) (?:et \w+ )*(?:du |le |de )?courriers?|plis
telephone: telephon\w*|appels? entrants?|standard|repond\w* aux appels
devis: devis|chiffr\w*|metres?|metreurs?|estimations?
factures: factur\w*|cotation
reglements: suivre les reglements|suivi des (?:reglements|paiements)|pointage des paiements|encaissements|lettrage|rapprochements?(?: bancaires?)?
relances: relanc\w*|sans reponse|retardataires|retard de paiement|impayes?|recouvrement|rappel des clients|rappeler les
comptabilite: comptab\w*|saisie (?:des )?(?:ecritures|factures|pieces)|ecritures|grand livre|clotures? (?:mensuelles?|annuelles?)|saisi\w* (?:de |des |les |la )?(?:ecritures|factures|pieces|banques?|achats)|lettr(?:e|er|ez|age)|rapproch\w* (?:les |des )?(?:banques?|bancaires?|comptes)|expert comptable|dossiers? (?:tpe|clients? comptables?)
paie: paies?|bulletins?|dsn|variables de paie|soldes? de tout compte|silae|(?:elements?|donnees) variables|(?:heures|primes)(?:,| et) (?:les )?(?:heures|primes|absences)(?: et (?:les )?absences)?|preparation des salaires|salaires|virements? des salaires|edition des bulletins|charges sociales|declaration sociale nominative
recrutement: recrut\w*|candidatures?|entretiens? d embauche|entretiens telephoniques|cvtheques?|sourcing|annonces? d emploi
personnel: dossiers? du personnel|contrats? de travail|dpae|embauches?|visites medicales|conges|absences|administration du personnel|registre (?:unique )?du personnel|mutuelle|gestion (?:des )?temps|pointages? des heures|(?:suivi|gestion) (?:des )?(?:absences|conges|visites medicales)|medecine du travail|accidents? du travail|cdd|avenants?
formation: form(?:er|ation|ations|ez) (?:des |les |a |du )?(?:nouveaux|salaries|equipes?|utilisateurs?|collegues|apprentis|prise en main)|tutorat|tuteur|accompagn\w* (?:des |les )?(?:nouveaux|apprentis|stagiaires)
encadrement: encadr\w*|management|manag(?:er|ez)|chefs? d equipe|anim\w* (?:une |l |d |votre )?equipes?|responsable d equipe|equipes? de \d+|\d+ (?:personnes|salaries|agents) (?:encadre\w*|sous)|referent\w*|coordonn\w* (?:le travail|l equipe|une equipe|(?:de )?\w+ (?:agents|auxiliaires|personnes|salaries|techniciens))|brigade de \d+
planningequipe: plannings? (?:des |d |de )?(?:\d+ )?(?:equipes?|poseurs|salaries|chantiers?|personnel)|roulements? (?:d|des|du|de) (?:equipes?|personnel|agents)
achatsfournitures: command\w* (?:de |des |les |d )?(?:petites? )?(?:fournitures?|consommables|materiels?|epi|vegetaux|materiaux|pieces?)|(?:commandes?|relations?|suivi|negociation) (?:des |aux |avec les |les )?fournisseurs?|achats? de|approvisionn\w*|command\w* (?:aux |chez les |les )?(?:fournisseurs|imprimeurs)|commandes? aux|commandes? de (?:produits|marchandises|matieres|ingredients)|(?:passe|passer|passez|gere|gestion) (?:les |des )?commandes
marches: appels? d offres?|marches? publics?|dc1|dc2|memoires? techniques?
decouverts: decouverts?|debiteurs?|apurement
blanchiment: blanchiment|lcb|tracfin|operations? atypiques?|connaissance client|kyc|conformite
epargne: epargne|livrets?(?! (?:d accueil|de famille|scolaires?|d apprentissage|de suivi))|assurances? vie|placements?
credit: credits?|prets?(?! (?:pour|a|des|avant)\b)|financements?
assurance: assurances?|sinistres?|contrats? d assurance
rendezvousclient: rendez vous (?:clients?|en agence)|entretiens? (?:en face|clients?|conseil)|face a face|visio|en rendez vous|(?:mes|tes|vos|des) rendez vous|demos? chez|chez (?:le |les |un )?(?:client|prospect)s?|visites? (?:de |des )?clients?
commandetable: (?:prendre|prenez|prends|prise) (?:de |des |les |la )?commandes?|commandes? (?:au|sur|a la) (?:pda|tablette|table)|prise de commande
serviceplat: port\w* (?:les |des |a |de |d )?(?:assiettes|plateaux?|trois assiettes)|trois assiettes|service (?:en |a )?(?:salle|table|terrasse|l assiette)|couverts?|runner|service des portions
misenplace: mises? en place|dress(?:er|ez|es|age) (?:la |les |des |de )?(?:salle|tables?)|nappage|redressage|remets en place
debarrassage: debarrass\w*
vins: vins?|sommell\w*|accords? mets
bar: bar|cocktails?|expressos?|cafes?|pressions?|barman
cuisson: cuissons?|cuire|cuisin\w*|plats? chauds?|marmites?|sauces?|fonds de sauce|mijot\w*|poele\w*|envoi des plats|poissons et viandes|four a (?:bois|gaz|sole)|four electrique|enfourn\w*|a la pelle
preparationfroide: entrees froides?|epluch\w*|taill\w* (?:de |des |les )?legumes|mises? en place cuisine|legumerie|desserts?|patisseries?
sandwich: sandwich\w*|paninis?|salades?|snacking|burgers?|tacos|wraps?|kebabs?|hot dogs?
pain: pains?|viennoiseries?|pizzas?|fournil
pate: petriss\w*|faconn\w*|patons?|boulage|bouler|laminoir|tourage|divis\w* la pate|pate a (?:pizza|pain)|(?:faire|fais|faites|prepare\w*|preparation de|fabriqu\w*|fabrication de) (?:la |les |ta |sa |votre |nos )?pates?(?! (?:a tartiner|fraiches))|pousse (?:longue|lente|\d+ ?h)|etalage a la main|etal\w* (?:la |les )?pates?
trancher: tranch\w*|decoup\w*|coup\w* (?:le |du |de )?(?:pain|jambon|fromage)
hygiene: hygiene|haccp|releves? des temperatures|tracabilite|desinfect\w*|bionettoyage
nettoyage: nett(?:oy|oi)\w*(?: (?:la |les |le |l |des |du |de la )?(?:cuisines?|salles?|locaux|materiel|ustensiles|magasin|atelier)(?: et (?:la |les |le |l )?(?:cuisine|salle|materiel|sols?|abords|vestiaires))?)?|menage|balay\w*|coup de balai|plonge|lavage des (?:tables|sols?)|entretien des (?:locaux|chambres|bureaux)|bon etat de proprete|proprete|(?:rendre|laisser|garder|tenir|poste|chantier|atelier|salle|rayon) .{0,20}propres?|propre et range|remise en etat|depouss\w*|essuy\w*|aspirat\w*|aspirer|lavage (?:a plat|manuel|mecanise)|laver les sols|serpilliere|balai|poussieres?|entre(?:tenir|tenez|tiens|tien|tient) (?:le |du |leur |son |la |les |de la )?(?:logement|domicile|maison|locaux|cadre de vie|salle|batiments?)
linge: linge(?: de (?:toilette|maison|lit))?|repassage|repasser|(?<!\d )lits?|blanchisserie|pressing|draps?|refection|literie|nappes?|couettes?|lessives?|machine (?:a laver|et le fer|et le repassage)|le fer|etendre|plier le linge|lanc\w* une machine|entretien du linge|entre(?:tenir|tenez) .{0,20}linge
dechets: dechets?|poubelles?|tri selectif|containers?|conteneurs?|corbeilles?|ordures|dasri|tri (?:papier|carton)|sacs? poubelles?|encombrants
murs: (?:mont\w*|elev\w*|repren\w*|construi\w*|construction) (?:de |des |les |d |l )?(?:murs?|agglo\w*|parpaings?|cloisons?|briques?)|murs? (?:en|de) \w+|maconnerie
beton: coul(?:er|ez|e|age) \w*|beton\w*|dalles? (?:beton|en beton)|dallages?|chapes?|planchers? hourdis|coffrages?|ferraill\w*|fondations?
enduits: enduits?|enduire|crepis?|platr\w*|ravalement
linteaux: linteaux?|appuis? de fenetres?|seuils?|ouvertures dans les murs
carrelage: carrel\w*|faience|joints?
peinture: peint\w*|laqu\w*|papiers? peints?|lessivage
cloison: cloisons?|placo\w*|plaques? de platre|doublages?|rails
menuiserie: menuiseries?|fenetres?|portes?(?! (?:pouss\w*|coupe|ouvertes?|a porte|de garage|a la|au|les|des))|parquets?|escaliers?|agencements?|cuisines? (?:amenagees?|sur mesure)
toiture: toitures?|tuiles?|ardoises?(?!,| (?:du jour|renouvel\w*|de saison))|charpentes?|zinguerie|couverture(?! (?:junit|de tests?|sociale|medicale|mediatique|photo|des besoins|passee))|etancheite
echafaudage: echafaudages?|nacelles?|travail en hauteur
cablage: cabl\w*|tir\w* (?:de |des |les )?cables?|chemins? de cables?|courants? (?:forts?|faibles?)|gaines?|saignees?|encastrements?|fourreaux?|cdc|tirage
tableauelec: tableaux? electriques?|armoires? electriques?|td|tgbt|tableaux? (?:de repartition|divisionnaires?)|coffrets? electriques?|armoires?(?= et| electri| de commande)|tableaux?(?= electri| et)
plomberie: plomberie|tuyaut\w*|canalisations?|robinetterie|chauffe eau|cuivre|per|multicouche|fuites?|(?:appareils?|equipements?) sanitaires|raccordements? (?:eau|en eau)|evacuations? pvc|alimentations? (?:cuivre|d eau|en eau)|plombier\w*
chauffage: chaudieres?|chauffages?|pompes? a chaleur|climatis\w*|frigorifi\w*|radiateurs?|pac|unites? (?:exterieures?|interieures?)|bi blocs?|monoblocs?|liaisons? frigo\w*|tirage au vide|plancher chauffant|chauffe eau
soudure: soud\w*|tig|mig|mag|brasage
depannage: depann\w*|repar\w*|pannes?|curatif|corrective?|tournee de depannage|sav\b
preventif: preventif|preventive|maintenances?|revisions?|vidanges?|graissage|entretien (?:des |du |de )?(?:machines|equipements|materiel|vehicules)|preventifs?|graissages?|courroies?|controles? periodiques?|gammes? de maintenance|entretien (?:courant|periodique|annuel)
diagnostic: diagnosti\w*|valise|recherche de pannes?|identifi\w* (?:la |les |des )?pannes?|(?:recherch\w*|cherche\w*) (?:de |des |les |d )?(?:pannes?|defauts?|fuites?)|localis\w* (?:les |la |des )?(?:pannes?|fuites?)|diag|codage|lecture des codes defaut|multimetre|abs
freins: freins?|pneus?|pneumatiques?|amortisseurs?|distributions?(?! (?:de|des|du|d)\b)|embrayages?|plaquettes?|disques? de frein|amortos?|distri|cardans?|embrayage
reglage: regl(?:er|ez|age|ages)|parametr\w*|calibr\w*|changements? de (?:serie|format|outils?)
machine: conduite de (?:ligne|machine|presse)|machines?(?! (?:a laver|et le fer|et le repassage|de linge))|lignes? de production|presses?|commande numerique|cnc|usinage|tournage|fraisage
controle: controles? (?:qualite|visuels?|dimensionnels?|des pieces)|autocontroles?|metrologie|pied a coulisse|conformite des (?:pieces|produits)|non conformites?|qualite|non conformes?|tris? (?:a l oeil|visuels?|des (?:pieces|produits))|defectueu\w*|rebuts?|defauts?|mal remplis|erreurs? de tri|ecart des|retir\w* les (?:produits|pieces)
assemblage: assembl\w*|montage|monter|montez|ajustage
lectureplan: plans?(?! (?:de (?:nettoyage|formation|table|communication|tresorerie|bus|travail)|d action))|schemas?|nomenclatures?|cotes
tonte: tont\w*|tondre|debroussaill\w*|gazon|pelouses?
taille: taill\w*|elag\w*|haies?|arbustes?
plantation: plant\w*|massifs?|semis|repiquage|vegetaux|arros\w*
recolte: recolt\w*|cueill\w*|vendang\w*|ramass\w* (?:de |des |les )?(?:fruits|legumes)
animaux: animaux|elevage|troupeaux?|traite|vaches?|soins aux animaux|litieres?
cours: cours|enseign\w*|lecons?|seances? (?:de cours|pedagogiques)|exercices|modules?(?! de)|supports? (?:de cours|pedagogiques?|de formation)|anim\w* (?:des |les |une |vos )?(?:formations?|sessions?|modules?)|face a face pedagogique|apprenants?|sequences?|seances?|supports|ateliers? (?:de (?:francais|calcul|lecture)|d (?:alphabetisation|initiation|ecriture))|initiation|premiers pas
correction: corrig\w* (?:les |des )?(?:copies|exercices|devoirs)|copies|evaluations?|notation|bulletins scolaires|evalu\w* (?:les |des |la )?(?:acquis|apprenants?|stagiaires|eleves|competences|progression)|jurys?|examens? blancs?
eveil: activites? (?:d eveil|manuelles?|ludiques?|educatives?)|ateliers? (?:creatifs?|manuels?|peinture)|anim(?:er|ation|ations|ez) (?:des |d |les )?(?:ateliers?|activites?|jeux)|jeux(?! (?:a gratter|de hasard|de societe|et tabac)|, tenue)|motricite|parcours moteurs?|comptines?|temps de (?:lecture|jeux?)|bacs? a (?:sable|semoule|eau)|pate a (?:sel|modeler)|sensoriel\w*|psychomot\w*|activites? (?:adaptees?|en plein air|sportives?)
petiteenfance: biberons?|changes?(?! (?:toutes|tous|de|d|en|chaque|quand)\b)|couches|siestes?|bebes?|creche|petite enfance|repas des enfants|donne les repas|puree\w*|change les enfants|soins du quotidien
groupeenfants: encadr\w* (?:les |des |d )?(?:enfants|eleves|jeunes|groupes?)|surveill\w* (?:les |des |la )?(?:enfants|recreations?|eleves)|surveillant\w*|centre de loisirs|periscolaire
devoirs: devoirs?|aide aux devoirs|soutien scolaire
social: accompagnement (?:social|des (?:familles|personnes|usagers))|usagers|acces aux droits|insertion|projets? personnalises?
code: develop\w*|cod(?:er|age)|code(?! (?:de|postal|du|des|d|barres?|alarme|promo)\b)|programm\w*|creation de sites|modules? de|java(?!nais)|javascript|typescript|php|python|spring(?: boot)?|symfony|react|angular|vue|node|\.net|c sharp|full ?stack|back ?end|front ?end
api: api(?: rest)?|web services?|interfaces? avec|services? rest|rest|endpoints?|graphql|soap
testslogiciels: tests? (?:automatis\w*|unitaires|fonctionnels?)|phpunit|behat|jest|cypress|selenium|recettes?|couverture passee|junit|pytest|testcontainers|mockito|tests? (?:d integration|e2e|de non regression)|tdd|couverture (?:junit|de tests?|de code)
revuecode: revues? de code|relire le code|code review|pull requests?|revue de code croisee|merge requests?|revues? de (?:mr|pr|merge|pull)|relecture de code
bugs: bugs?|anomalies?|correctifs?|incidents?|tickets?(?! (?:resto|restaurant|de caisse|de transport))
deploiement: deploi\w*|deploy\w*|mises? en (?:production|prod|ligne)|pipelines?|docker|ci cd|livraisons? logicielles?
basededonnees: bases? de donnees|sql|requetes?|modelis\w*
supportinfo: support (?:utilisateurs?|informatique|technique|n\d|niveau \d)|assistance (?:aux )?utilisateurs?|hotline|helpdesk
postes: postes? (?:de travail|informatiques?)|masters?|ordinateurs?|imprimantes?|parc informatique
reseau: reseaux? (?:informatiques?|locaux?)|(?:administration|gestion|installation|maintenance|supervision) (?:de |des |du )?serveurs?|serveurs? (?:windows|linux|web|virtuels?|informatiques?|physiques?)|switch\w*|firewalls?|active directory|sauvegardes?
atelierutilisateur: ateliers? (?:avec |utilisateurs?|metiers?)|recueil (?:des |du )?besoins?|reunions? de lancement|demos?|demonstrations?|demo mensuelle|specifications?
performance: performances?|optimis\w*|accelerer|temps de reponse|requetes lourdes
accessibilite: accessibilite|rgaa|contrastes?|textes? alternatifs?|opquast|wcag
reseauxsociaux: reseaux sociaux|instagram|facebook|linkedin|tiktok|publications?|community
redaction: redig\w*|redaction\w*|articles?|contenus?|newsletters?|communiques?
visuels: visuels?|affiches?|maquettes?|photoshop|illustrator|canva|indesign|mise en page|graphi\w*|affiches?|depliants?|flyers?|invitations?|programmes? des|brochures?|plaquettes? (?:de presentation|commerciales?)|maquettes?|mise en page|indesign|photoshop|illustrator|canva
evenement: evenement(?!iel)\w*|salons? professionnels?|stands?|logistique des evenements|vernissages?
reporting: reporting|tableaux? de bord|indicateurs?|statistiques?|kpi|crm|salesforce|hubspot|pipe(?:line)? (?:commercial|tenu|a jour)|rapports? d activite|comptes? rendus? (?:d activite|de visites?)|tableaux? de bord|effectifs|absenteisme|tableaux? croises? dynamiques?|tcd|indicateurs|extraction mensuelle|statistiques
projet: projets?|cahiers? des charges|jalons|coordination|coordonn(?!ees?\b)\w*|pilot\w*
reservation: reserv\w*|check ?in|check ?out|arrivees? et (?:les )?departs?|bookings?
visites: visites?|etats? des lieux|mandats?|locataires?|baux|bail|gestion locative|mise en location|quittances?|charges locatives
reclamations: reclamations?|litiges?|mecontent\w*|sav|service apres vente
caissepointage: bipe?s?|points de controle|pointage
coiffure: coupes?(?! (?:feu|vent|bordure|de bois|d arbres|du monde|circuit))|brushings?|colorations?|balayages?|meches|shampo\w*|coiff\w*|barbes?|chignons?|lissages?|permanentes?|taille de barbe|barbier|defrisage|patine|gloss
esthetique: epilations?|manucures?|massages?|soins? (?:du )?visage|maquillage
pesee: pes(?:er|ee|ees|age)|dosages?|melanges?|recettes?
machinesagricoles: tracteurs?|attel\w*|pulveris\w*|traitements? phyto\w*
chargement: charg\w* (?:des |les |de |du |le |la |d )?(?:camions?|navettes?|tournees?|vehicules?|remorques?|fourgons?|semis?|conteneurs?)|charge le camion
stockinfo: mouvements? de stocks?|entrees?(?: et| ou)? (?:les )?sorties?|sap|erp|wms|(?:gestion|suivi) informatis\w* (?:des |du )?stocks?
approvisionner: r?e?approvisionn\w*|garniture|garnir|recharg\w* (?:le |les |du |des )?(?:chariots?|distributeurs?)|produits? d accueil|consommables?|aliment(?:ation|er|ez) (?:de |en |des |du )?(?:la |les |le |l )?(?:lignes?|machines?|postes?|tapis|matieres?|chaine)|mett\w* .{0,20}sur le tapis
surveillanceligne: surveill\w* (?:le |la |les |du |de |des |bon )*(?:deroulement|fabrication|production|lignes?|machines?|parametres|process|chaine)|bon deroulement de la (?:fabrication|production)|arrets? d urgence|debourrage|bourrages?|bourrait|releves? des (?:quantites|parametres|arrets)|quantites et des arrets
fichesuivi: fiches? (?:de )?(?:suivi|production|poste|travail|lots?|controle|navettes?)|feuilles? (?:de )?(?:poste|suivi|production)|documents? de (?:suivi|production|tracabilite)|tracabilite|releves? (?:de |des )?(?:quantites|arrets|temperatures?|compteurs?|production)|cahier de (?:bord|suivi)
gmao: gmao|carl(?: source)?|coswin|dimo maint\w*
bonsintervention: bons? d interventions?|(?:rapports?|fiches?|compte rendus?|comptes rendus?) d interventions?|saisi\w* (?:des |les )?interventions?|renseign\w* (?:les |des )?interventions?
appareillage: appareillages?|prises(?! de| en| d)|interrupteurs?|luminaires?|eclairages?|spots?|points? lumineux
miseenservice: mises? (?:en service|sous tension|en route)|consuel|essais?(?! (?:routiers?|de))|tests? (?:de fonctionnement|electriques?)|(?:verification|controle) (?:des |de l |et mise en service des )?installations?
declarations: declarations? (?:de |des |d )?(?:tva|fiscales?|sociales?|revenus?|impots?)|tva|ca3|ca12|cfe|acomptes? d is|das2|urssaf|fiscal\w*
bilan: bilans? (?:comptables?|annuels?|et|de fin|jusqu)|les bilans|liasses?(?: fiscales?)?|2035|2065|clotures? (?:mensuelles?|annuelles?|des comptes)|arretes? (?:des |de )?comptes|situations? (?:mensuelles?|intermediaires?)|compte de resultat
interlocuteur: interlocut\w*|(?:appelle|appeler|rencontre\w*|visite\w*) (?:mes |les |vos |tes |des )?clients?|leur presente|contact (?:regulier|quotidien) avec|relations? (?:clients?|avec les clients)|repon\w* (?:aux |a leurs |a des )(?:questions|demandes)|interlocutrices?
factureelec: factur\w* electroniques?|dematerialis\w*|chorus
titresidentite: cartes? (?:nationales? )?d identite|passeports?|cni|titres? (?:d identite|de sejour)|empreintes|etat civil|cartes? grises?
sallesreservees: (?:reserv\w*|calendriers?|plannings?|location) (?:de reservation )?(?:de |des |les |du )?salles?
affichage: affichages?|depliants?|supports? d information|signaletique|documentation (?:du hall|municipale|en libre service)|panneaux? d information
dossiersadmin: (?:constitu\w*|creation|cree\w*|prepar\w*|instruction|instruire|mont\w*|traite\w*|verifi\w*) (?:de |des |les |d |vos )?dossiers?(?! d appels?)|dossiers? (?:d inscriptions?|d admissions?|cni|administratifs?)|inscriptions?
transportpatient: transports? (?:couches?|assis|sanitaires?|(?:de |des )(?:malades|patients?|personnes))|ambulanc\w*|vsl|dialyses?|sorties? d (?:hospi\w*|hopital)|transferts? (?:chu|hospitaliers?|inter\w*)
brancardage: brancard\w*|relevage|chaise portoir|matelas coquille|portage de (?:patients?|malades?)|fauteuils? roulants?
garde: gardes? (?:departementales?|samu|de nuit|prefectorales?|et astreintes?)|astreintes?|samu|avec le 15|permanences?
desinfection: desinf\w*|bionettoyage|decontamin\w*|sterilis\w*
chambres: chambres?(?! froides?| de (?:commerce|metiers))|recouches?|a blanc|employee? d etage
partiescommunes: salles? de bains?|sanitaires|parties communes|couloirs?|cages? d escaliers?|halls? d (?:entree|immeubles?)|ascenseurs?|bureaux et|wc|postes et du mobilier|mobilier de bureau|bureaux
signalement: signal(?:er|ez|ais|e|ement|ements)|(?:remont\w*|faire remonter) (?:les |des |toute )?(?:anomalies?|informations?|incidents?|problemes?)|objets? (?:oublies?|trouves?|perdus?)|previen\w*|prevenais|prevenir|alert(?:er|ez|e|ais)|(?:appelle|appeler|contacte|avertis) (?:tout de suite |aussitot |immediatement )?(?:les |la |le |l )?(?:enfants|famille|infirmiere|responsable|bureau|exploitation|regulation|medecin)|signal\w* .{0,25}(?:exploitation|responsable|bureau)|poste de regulation|incidents?|accrochages?|des qu il y a un (?:souci|probleme|doute)|fiches? d anomalies?|(?:appelle|appeler|contacte|avertis) (?:le |la |l |mon |ma )?(?:regulat\w*|chefs?|gouvernante|hierarchie|police|veterinaire)
petitdejeuner: petits? dejeuners?|buffets?
accueilfamilles: (?:accueil\w*|recois|recevoir|recevez|recevais) (?:de |des |les )?(?:enfants?(?: et (?:leurs|des|les) (?:familles|parents))?|parents|familles)|temps des transmissions|(?:echange|echanger|lien|compte rendu|retour) (?:avec |aux )(?:les )?(?:parents|familles)
projetpeda: projets? (?:pedagogiques?|educatifs?|d etablissement|d accueil|de vie)
reperagedifficultes: (?:reper\w*|depist\w*|observ\w*) (?:les |des |d eventuelles )?(?:difficultes|troubles|retards?|signes?)|pmi|camsp
contrats: (?:redig\w*|etabli\w*|redaction) (?:les |des |de |vos )?(?:contrats?|avenants?)|avenants?|sign\w* (?:et \w+ )?(?:les |des |de |vos )?contrats?|contrats? (?:de (?:location|vente|service) )?(?:signes?|par mois|conclus?)|closing|conclu\w* (?:les |des |vos )?ventes?|souscriptions?
traitements: (?:prepar\w*|administr\w*|distribu\w*|prise) (?:et \w+ )?(?:les |des |de |du )?(?:traitements?|medicaments?)|piluliers?|medicaments?|iv|sc|insuline|pda|blisters?|semainiers?|doses? (?:a administrer|individuelles?|unitaires?)|preparation des doses
tutorat: tut(?:eur|rice|orat|rat)\w*|esi|(?:encadr\w*|accueil\w*|suivi|form\w*|accompagn\w*|integr\w*|equipe) (?:et \w+ )?(?:de |des |les |d |du |une? |nos |vos |\d )?(?:stagiaires?|apprentis?)|etudiants? en stage|avec un apprenti|nouveaux (?:arrivants|collegues|embauches|salaries)|integration des nouveaux
sortiepatient: retours? a domicile|preparation (?:de la |des )?sorties?|had|ssiad|assistante sociale
amelioration: amelior\w*|fiabilis\w*|kaizen|5s|lean|chantiers? d amelioration|divis\w* par|propos\w* (?:des |d |de )?(?:idees|solutions|pistes)|(?:gain|gagner) (?:de |du )?temps|reduc\w* (?:des |du |de )?(?:arrets?|pertes?|delais?|temps)
piecesrechange: pieces? (?:de rechange|detachees?)|magasin (?:du garage|de pieces|pieces)|command\w* (?:les |des |de )?pieces
postechaud: friteuses?|frites|planchas?|grill\w*|plaques? (?:de cuisson|en meme temps)|poste chaud|au four|fours? (?:a pizza|mixtes?|vapeur)|bains? marie
dressageassiettes: dress\w* (?:des |les |d )?(?:assiettes?|plats?|desserts?)|(?:au|le|du) passe(?! \w+ (?:et|dans))\b|envoi
menus: (?:elabor\w*|creation|cree\w*|concev\w*|renouvel\w*|propos\w*) (?:de |des |les |la |le |du |une? )?(?:cartes?|menus?|plats?|recettes?)|menus?|carte du jour|suggestions du jour|fiches? techniques?|(?:construire|constru\w*|changer|renouveler) (?:la |ta |votre )?(?:carte|ardoise)|ardoise|idees? de plats|nouveaux plats
voyageurs: voyageurs?|passagers?|autocars?|autobus|bus|lignes? (?:regulieres?|urbaines?|scolaires?)|ramassage scolaire|cars? scolaires?|circuits? scolaires?|ramassages? (?:de |des )?(?:\d+ |deux |trois |plusieurs )?(?:colleges?|ecoles?|eleves|lycees?)|conduct\w* de cars?|sorties de classes?|navettes?
titrestransport: titres? de transport|billetterie|tickets?(?! resto| restaurant| de caisse)|vente (?:de |des )?(?:billets|titres)|validations?
siteweb: sites? (?:web|internet)|wordpress|back office|seo|referencement|mises? a jour du site|pages? web
presse: relations? presse|dossiers? de presse|communiques? de presse|journalistes?|revues? de presse|medias?
suiviapprenants: suivi (?:pedagogique|individuel|individualise|des (?:stagiaires|eleves|apprenants|parcours))|entretiens? individuels?|bilans? individuels?|parcours individualis\w*|feuilles? (?:d emargement|de presence)|emargements?|point mensuel|tete a tete|comptes rendus de progression|progression|attestations|dossiers? pour la region|financeurs?
courses: courses(?! (?:gares?|et (?:gares?|aeroports?|transferts?|transports?)|d endurance|a pied))|faire (?:les |leurs |ses )courses|(?:vais|aller|va) au marche|(?:liste|achats) (?:de |des )?courses|supermarche pour|(?:les |des |ses |leurs )commissions
repasdomicile: (?:prepar\w*|confection|cuisin\w*) (?:de |des |les |leurs |le |du |ses )?repas|(?:je )?cuisine pour|repas (?:simples|equilibres|du (?:midi|soir))|sans sel|mixes?|regimes?|(?:prepare|preparer|preparais) (?:le |les |des |leurs )?(?:repas|dejeuners?|diners?)|(?:je |tu |vous )?cuisine\w* (?:midi|le midi|le soir|tous les|chaque)|lance (?:le |les )?repas
compagnie: compagnie|promenades?|stimul\w*|lien social|jeux de societe|lecture du journal|discut\w*|sorties? (?:avec|et loisirs)|rompre l isolement|dominos?|cartes a jouer|belote|lis le journal|(?:on|nous) (?:marche|sort|joue|discute)|sorties?(?! d (?:hop|hospi))|solitude|isolement|jeux de societe|lecture|jeux(?! (?:a gratter|de hasard|video|olympiques?))|voix haute
demarches: demarches? (?:administratives?|en ligne)|papiers administratifs|accompagn\w* (?:aux |a leurs |chez )(?:rendez vous|le medecin)|rendez vous (?:medicaux|medical|exterieurs?)|(?:conduis|conduire|emmene|emmener|accompagne\w*) .{0,45}\b(?:kine|medecin|ophtalmo\w*|dentiste|hopital|coiffeur|laboratoire|cardiologue|docteur|specialiste|rendez vous|courses)
onboarding: onboarding|livrets? d accueil|integration (?:des |de )?(?:nouveaux|salaries|collaborateurs)|accueil des nouveaux|nouveaux (?:arrivants|embauches|salaries)|saisonniers|chaque embauche|parcours (?:du premier jour|d integration)|premier jour
delivrance: delivr\w*|ordonnances?|dispens\w*|parapharmacie|officine|preparations? magistrales?|pharmaci\w*|rayon parapharmacie|conseil au comptoir|comptoir
machinessol: monobrosses?|autolaveuses?|decapage|lustrage|laveuses?|cristallisation|shampooing|lavage mecanise|haute pression|aspiration moquette|injection extraction
vitres: vitres?|vitrerie|baies? vitrees?|surfaces vitrees
essaisroutiers: essais? (?:routiers?|sur route)|restitution (?:du |des )?vehicules?|controle final|(?:teste|essaie|essaye) (?:chaque |la |le |les )?(?:auto|voiture|vehicule)s?|serrage
amenagementexterieur: (?<!\ben )terrasses?|clotures?(?! (?:mensuelle|annuelle|des|de))|pavages?|bordures?|murets?|bassins?|allees?|gazon synthetique
distribution: (?:courroies? de |kits? de |remplacement de |la )?distributions?(?! (?:de|des|du|d|automatique)\b)|distri|embrayages?
entretienvehicule: vidanges?(?! des tondeuses)|filtr(?:es?|ation)|revisions?|entretien (?:courant|periodique) des vehicules
chaudieregaz: chaudieres?(?: a)?(?: gaz| condensation| fioul| murales?)|combustion|bruleurs?
depose: depos\w* (?:de |des |les |d )?(?:anciennes?|anciens?|vieilles?|vieux|existant\w*)|demont\w* (?:de |des |les |d )?(?:anciennes?|anciens?|vieilles?|vieux)|demolition|curage
fuites: fuites?|degorgement\w*|debouch\w*|chasses? d eau|(?:recherch\w*|detection|localis\w*) (?:de |des |les |la )?fuites?
bulletin: magazines?|bulletins? (?:municipal|communal|d information)|journal (?:interne|municipal|d entreprise)|gazette|lettre d information|newsletter
photo: photos?(?! d identite)|photograph\w*|reportages?|retouche
imprimeur: imprimeu\w*|imprimeries?|suivi de fabrication|impressions?|bat\b
budget: budgets?|suivi budgetaire|depenses
coupe: coupes? (?:femmes?|hommes?|enfants?|de cheveux)|(?:je |vous )?coup\w* (?:les )?(?:femmes?|hommes?|cheveux)|brushings?|wavy|lissages?|chignons?
couleur: colorations?|balayages?(?! (?:et|des|du|de))|patines?|ombres?|couleurs? racines|decolorations?|meches
diagcapillaire: diagnostic (?:capillaire|du cheveu)|cuir chevelu|observe la fibre|nature du cheveu
revente: revente|(?:conseil\w*|vente\w*|vend\w*) .{0,25}(?:soins|gamme|produits)
arrosage: arrosages?|goutte a goutte|programmateurs?|turbines?|electrovannes?|irrigation
materielentretien: affutage|graissage|vidange des tondeuses|entre(?:tien|tenez|tenir|tient) (?:du |de |le |les |votre )?(?:petit )?(?:materiel|outillage|outils)|outils? (?:propres?|ranges?)
engazonnement: engazonn\w*|gazon en (?:plaques|rouleaux)|semis de gazon
itineraire: itineraires?|fiche horaire|(?:respect\w*|tenir) .{0,20}horaires|arrets? desservis|feuille de route|circuits? scolaires?|ligne \d+
controledepart: tour du (?:car|bus|camion|vehicule|vl|pl)|avant (?:de partir|le depart|chaque depart)|(?:verif\w*|control\w*) (?:l etat )?(?:du |de |le |les |votre |son |ton |mon |l )?(?:vehicule|autocar|car|bus|camion|niveaux|pneus)|prise de service
constat: constats?|rapports? d (?:incident|accident)|declaration d accident
positionnement: positionnement|evalu\w* (?:le |les )?niveaux?|tests? de niveau|test d entree|bilans? de competences
preparatoire: preparatoire|preparations? (?:magistrales?|officinales?)|geluges|gelules|quelques preparations
tierspayant: tiers payant|rejets?|feuilles? de soins|teletransmissions?
refonte: monolith\w*|micro ?services?|refonte|refactor\w*|extraction du module|migration (?:d |de |vers )|dette technique|reecriture|(?:code|application|projet) (?:ancien\w*|existant\w*|legacy|historique)|legacy|(?:reprise|reprendre) (?:de |du )?code|decoup\w* .{0,25}(?:monolithe|services|modules)
messages: kafka|rabbitmq|files? de messages?|asynchrones?|broker
fleurs: bouquets?|compositions?(?: florales?)?|compos|piquage|spirale|fleurs?|florale?s?|deuil|gerbes?|couronnes?|art floral
examens: (?:accompagn\w*|present\w*|convocations?|conduis\w*) .{0,30}examens?|examens? (?:pratiques?|du permis|final)|passages? (?:d |de l )examens?|taux de reussite|places? d examen|(?:eleves|candidats) aux inspecteurs|inspecteurs? du permis
codelaroute: code de la route|cours de code|salle de code|epreuve theorique|seances? (?:de |du )code|code en salle
gardiennage: gardien\w*|loge|sortie des poubelles|entretien des communs|rotation des containers
viande: desoss\w*|decoup\w* (?:de |des |les |la )?(?:viandes?|carcasses?|volailles?)|parer|parage|ficel\w*|hacher|bouche\w*|charcuter\w*
poisson: ecaill\w*|fileter|filetage|levee? de filets?|poissonn\w*|maree|banc de glace|ecaillage
fromage: fromages?|coupe a la demande|affinage
dentaire: fauteuil dentaire|aspiration chirurgicale|empreintes dentaires|cabinet dentaire|chaine de sterilisation
optique: montures?|verres? (?:correcteurs?|progressifs?)|ajustage|contactologie|examen de vue|opti\w*
scolaireaide: aesh|avs|eleve en situation de handicap|accompagn\w* .{0,25}(?:eleves?|enfants?) .{0,25}(?:handicap|classe|scolaire)|prise de notes
cantine: cantines?|service du midi|self|repas des (?:enfants|eleves)|pause meridienne|temps (?:du midi|de cantine)|mise en temperature|remise en temperature|liaison (?:froide|chaude)
collecte: (?:collecte|ramassage) (?:des |de |du )?(?:dechets|ordures|poubelles|encombrants|verre)|benne|ripeur|tri sur (?:chaine|tapis)
engins: mini ?pelles?|pelleteuses?|chargeuses?|engins? de chantier|tractopelles?|nacelles?|compacteurs?|dumpers?|niveleuses?
terrassement: terrass\w*|tranchees?|canalisations?|vrd|enrobes?|bordures? de trottoir|reseaux enterres|remblai\w*
isolation: isolation|laine de (?:verre|roche)|doublages?|pare vapeur|ite|isolants?|isoler|calorifug\w*
plaques: plaques? de platre|placo\w*|rails? et montants?|ba ?13|bandes?(?: a joints?)?|jointoie\w*
usinage: usin\w*|tourn(?:age|eur|er)|frais(?:age|eur|er)|programmation cnc|centres? d usinage|commande numerique|ebavur\w*|percage
qualitedoc: procedures? qualite|audits?|iso ?\d{4,5}|non conformites?|plans? d action|amelioration continue|certification
donnees: power bi|tableau software|requetes? sql|analys\w* (?:de |des |les )?donnees|dashboards?|visualisation|indicateurs|jeux de donnees|nettoyage des donnees
planningprojet: retroplannings?|suivi (?:de |du |des )(?:projets?|chantiers?|planning)|reunions? de (?:chantier|suivi|projet)|comites? de pilotage|copil|gantt
juridique: assignations?|conclusions?(?: et pieces)?|rpva|audiences?|actes? (?:juridiques?|de procedure|notaries?)|contentieux|mises? en demeure
jeunepublic: accueils? de loisirs|centres? de loisirs|periscolaire|colonies?|colos?|sejours?|veillees?|grands jeux|bafa
salledeau: salles? de bains?|douches? (?:a l italienne|cabine)|receveurs?|baignoires?|lavabos?|mitigeurs?|eviers?
ceremonies: deuils?|obseques|funerai\w*|cercueils?|gerbes?|raquettes(?! de)|bouquets? de mariee|mariages?|baptemes?|boutonnieres?
soindesfleurs: mise en eau|recoupe des tiges|defeuill\w*|(?:prepar\w*|nettoy\w*|soins?|entretien) (?:et \w+ )?(?:de |des |les |aux )?(?:fleurs|vegetaux|feuillages|vases)|chambre froide(?= et (?:fleurs|vases))
supportsols: ragreages?|(?:prepar\w*) (?:des |les |de |du |le )?(?:supports?|sols?|murs|surfaces?)|primaires? d accrochage|gachage|calepinage
etancheitedouche: etancheite (?:sous carrelage|liquide|des douches|de douches?|des salles)\w*|spec|natte d etancheite|bandes? d angle
coupecarreaux: carrelette|disqueuse|coupes? (?:d onglet|droites|biaises)|decoupes?(?= (?:joints|et|finitions))|plinthes?|joints? (?:epoxy|ciment)
viescolaire: pronote|vie scolaire|absences? et (?:des |les )?retards?|billets? (?:de retard|d entree)|(?:pointage|appel) des (?:presents|eleves|enfants)|(?:appels?|coups? de fil) aux (?:familles|parents)|feuilles? d appel|(?:cour|cantine|permanence|recreation) (?:et|de)(?= )
arretstravail: arrets? (?:de travail|maladie)|ijss|prevoyance|subrogation|cpam|attestations? de salaire|(?:suivi|gestion) des arrets?|signalements? d arrets?
fauxplafond: faux plafonds?|plafonds? (?:suspendus?|acoustiques?)|ossatures?(?: metalliques?)?|dalles 60
desherbage: desherb\w*|mauvaises herbes|bin(?:age|er|ette)|paillage|ramassage des feuilles|feuilles mortes|souffl(?:er|age|eur\w*)
`);
// Ces gestes ne disent rien sans leur objet : « installer des transats » n'est pas « installer des machines à laver ».
const A_PRECISER = new Set("fleurs plaques pain cuisson isolation viande poisson fromage engins terrassement usinage cantine dentaire optique jeunepublic gardiennage juridique donnees examens approvisionner signalement interlocuteur dressageassiettes compagnie code supportinfo livraison installation reglage depannage vente conseil emballage assemblage controle redaction formation visites correction conduite machine projet courrier preventif taille reception expedition port lectureplan securitepersonnes conduite".split(" "));
/** Un geste qui parle de lui-même, sans son objet. */
export const seSuffit = (g) => [...g].some((k) => !A_PRECISER.has(k));
const VIDE = new Set("lundi mardi mercre jeudi vendre samedi dimanc matin semain semain colleg public client =client person tien envir enviro multi demand questi compte tenant pose poser portef quaran trenta vingta dizain cinqua centai coup main donner moment concev docume pratic pierre survei corrig agent interl tablet logici nouvea nouvel foncti applic midi soir fermet ouvert boutiq magasi restau moyen maniere regle quotid differ eventu ensemb assure effect realis etabli suivre suivi partic gerer gerez gestio appliq applic veille respec contro repere signal note noter procede faire faites charge aider bon bonne cadre equipe colleg client servic produi travai jour soir matin semain place annee avant apres selon chaque toute notre votre lors besoin ordre lien relati remont tenue tenez mise creati traite traiti opera operat person frai sec secs".split(" "));
const net = (f) => ` ${f.replace(/[^a-z0-9+#]+/g, " ")} `;
/** Le texte sans ce qu'il nie : « accueil sans rendez-vous » ne montre pas de rendez-vous. */
const dit = (f) => net(f.replace(/\b(?:sans|pas de|hors) (?:rendez[ -]vous|\w+)/g, " "));
/** Les gestes d'une ligne de CV. */
const PRETS = preparer(GESTES);
export const gestesDe = (f) => { const s = new Set(), t = dit(f), d = debutsDuTexte(t); for (const x of PRETS) { if (!possible(x, d)) continue; const [k, re] = x.e; re.lastIndex = 0; if (re.test(t)) s.add(k); } return s; };
/** Les gestes d'une mission, chaque mot compté une seule fois : « caisses automatiques » l'emporte sur « caisse ». Rend aussi les mots qui restent. */
export function lireMission(f) {
  let t = net(f); const vus = [];
  const d = debutsDuTexte(t); for (const x of PRETS) if (possible(x, d)) for (const m of t.matchAll((x.e[1].lastIndex = 0, x.e[1]))) vus.push([m.index, m.index + m[0].length, x.e[0]]);
  vus.sort((a, b) => b[1] - b[0] - (a[1] - a[0]) || a[0] - b[0]);
  const pris = [];
  for (const [a, b, k] of vus) { const x = pris.find((y) => a < y.b && b > y.a); if (!x) pris.push({ a, b, k: new Set([k]) }); else if (x.a === a && x.b === b) x.k.add(k); }
  const gestes = []; for (const x of pris) { if (!gestes.some((g) => [...x.k].some((k) => g.has(k)))) gestes.push(x.k); t = t.slice(0, x.a) + " ".repeat(x.b - x.a) + t.slice(x.b); }
  return { gestes, reste: t.replace(/\s+/g, " ").trim() };
}
export const estVide = (racine) => VIDE.has(racine);
