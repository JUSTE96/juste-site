// Le CV ou la lettre en fichier Word, écrit dans le navigateur, sans bibliothèque ni envoi.
// Une seule colonne, les vrais styles de Word (titres, listes, tabulations) : facile à reprendre, et lisible par les logiciels de tri.
// Le décor, la photo et les colonnes du modèle restent dans le PDF ; la couleur et le genre de police sont repris.
import { SECTIONS, BLANC, teintes } from "./modeles-cv.mjs";

const x = (s) => String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const bon = (s) => !!s && !!String(s).trim() && !BLANC.test(s);
/** Polices présentes sur les ordinateurs : le fichier s'ouvre pareil partout. */
const FAMILLES = { lora: "Georgia", georgia: "Georgia", fraunces: "Georgia", playfair: "Georgia", cormorant: "Garamond", young: "Georgia", mono: "Consolas", arial: "Arial", schibsted: "Arial" };
const LARGEUR = 11906 - 2 * 1077;   // une page A4, moins deux marges de 19 mm, en vingtièmes de point

/* ---------- paragraphes ---------- */
const run = (t, p = "") => (t === "\t" ? "<w:r><w:tab/></w:r>" : `<w:r>${p ? `<w:rPr>${p}</w:rPr>` : ""}<w:t xml:space="preserve">${x(t)}</w:t></w:r>`);
const para = (style, ...runs) => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ""}${runs.map((r) => (typeof r === "string" && r.startsWith("<w:r>") ? r : run(r))).join("")}</w:p>`;
const tete = (cv) => [bon(cv.nom) && para("Title", cv.nom), bon(cv.titre) && para("Subtitle", cv.titre), String(cv.contact || "").split(" · ").some(bon) && para("Contact", cv.contact.split(" · ").filter(bon).join(" · "))];

function corpsCv({ cv, ordre, caches = [], titres = {} }) {
  const titre = (id) => para("Heading1", titres[id] || SECTIONS[id]), puce = (t) => para("ListBullet", t);
  const de = {
    profil: () => bon(cv.profil) && [para("", cv.profil)],
    experiences: () => { const l = cv.experiences.filter((e) => bon(e.poste) || bon(e.lieu) || e.details.some(bon)); return l.length && l.flatMap((e) => [para("Heading2", run(bon(e.poste) ? e.poste : ""), ...(bon(e.lieu) ? [run(`${bon(e.poste) ? ", " : ""}${e.lieu}`, "<w:b w:val=\"0\"/>")] : []), ...(bon(e.dates) ? ["\t", run(e.dates, "<w:b w:val=\"0\"/>")] : [])), ...e.details.filter(bon).map(puce)]); },
  };
  for (const id of ["formation", "divers"]) de[id] = () => cv[id].some(bon) && cv[id].filter(bon).map(puce);
  for (const id of ["competences", "qualites", "langues"]) de[id] = () => cv[id].some(bon) && [para("", cv[id].filter(bon).join(" · "))];
  return [...tete(cv), ...ordre.filter((id) => !caches.includes(id)).flatMap((id) => { const c = de[id]?.(); return c ? [titre(id), ...c] : []; })];
}
function tableau(pairs) {
  const l = [Math.round(LARGEUR * .42), LARGEUR - Math.round(LARGEUR * .42)], cel = (i, t, tete) => `<w:tc><w:tcPr><w:tcW w:w="${l[i]}" w:type="dxa"/></w:tcPr>${para("Case", run(t, tete || i === 0 ? "<w:b/>" : ""))}</w:tc>`;
  return `<w:tbl><w:tblPr><w:tblW w:w="${LARGEUR}" w:type="dxa"/><w:tblBorders><w:bottom w:val="single" w:sz="4" w:space="0" w:color="BFBFC7"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="BFBFC7"/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="140" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${l.map((n) => `<w:gridCol w:w="${n}"/>`).join("")}</w:tblGrid>`
    + `<w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>${cel(0, "Vous demandez", true)}${cel(1, "Dans mon parcours", true)}</w:tr>${pairs.map((p) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cel(0, p[0])}${cel(1, p[1])}</w:tr>`).join("")}</w:tbl>${para("Espace", "")}`;
}
function corpsLettre({ cv }, l, face) {
  const p = (cle) => l[cle].filter(bon).map((t) => para("", t)), pairs = l.pairs.filter((q) => q.every(bon));
  return [...tete(cv), ...l.a.filter(bon).map((t) => para("Destinataire", t)), bon(l.date) && para("Date", l.date), bon(l.objet) && para("Heading1", l.objet), bon(l.salut) && para("", l.salut),
    ...p("debut"), ...(face && pairs.length ? [tableau(pairs)] : p("preuves")), ...p("suite"), bon(l.fin) && para("", l.fin), bon(cv.nom) && para("Signature", cv.nom)];
}

/* ---------- styles ---------- */
function styles(m, r = {}) {
  const c = teintes(r.accent || (m.sombre ? "#1c2040" : m.accent)).texte.slice(1).toUpperCase(), police = (p) => FAMILLES[p] || "Calibri", t = police(r.police || m.titre), n = police(r.police || m.texte);
  const f = (p) => `<w:rFonts w:ascii="${p}" w:hAnsi="${p}" w:eastAsia="${p}" w:cs="${p}"/>`, taille = (pt) => `<w:sz w:val="${Math.round(pt * 2)}"/><w:szCs w:val="${Math.round(pt * 2)}"/>`;
  const style = (id, nom, base, ppr, rpr, extra = "") => `<w:style w:type="paragraph" ${/^(Contact|Destinataire|Case|Espace)$/.test(id) ? 'w:customStyle="1" ' : ""}w:styleId="${id}"><w:name w:val="${nom}"/>${base ? `<w:basedOn w:val="${base}"/><w:next w:val="Normal"/>` : ""}${extra}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  return `<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr>${f(n)}<w:color w:val="1C2040"/>${taille(10.5)}<w:lang w:val="fr-FR" w:eastAsia="fr-FR" w:bidi="ar-SA"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="100" w:line="271" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>`
    + style("Title", "Title", "Normal", '<w:keepNext/><w:spacing w:before="0" w:after="20" w:line="240" w:lineRule="auto"/>', `${f(t)}<w:b/><w:color w:val="${c}"/>${taille(26)}`)
    + style("Subtitle", "Subtitle", "Normal", '<w:keepNext/><w:spacing w:before="0" w:after="40"/>', `${f(t)}${taille(13)}`)
    + style("Contact", "Contact", "Normal", '<w:spacing w:before="0" w:after="200"/>', `<w:color w:val="535A78"/>${taille(10)}`)
    + style("Heading1", "heading 1", "Normal", `<w:keepNext/><w:keepLines/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="3" w:color="${c}"/></w:pBdr><w:spacing w:before="240" w:after="110" w:line="240" w:lineRule="auto"/><w:outlineLvl w:val="0"/>`, `${f(t)}<w:b/><w:color w:val="${c}"/>${taille(12.5)}`)
    + style("Heading2", "heading 2", "Normal", `<w:keepNext/><w:keepLines/><w:tabs><w:tab w:val="right" w:pos="${LARGEUR}"/></w:tabs><w:spacing w:before="120" w:after="40"/><w:outlineLvl w:val="1"/>`, `<w:b/>${taille(10.5)}`)
    + style("ListBullet", "List Bullet", "Normal", '<w:numPr><w:numId w:val="1"/></w:numPr><w:spacing w:before="0" w:after="30"/><w:contextualSpacing/>', "")
    + style("Destinataire", "Destinataire", "Normal", `<w:spacing w:before="0" w:after="0"/><w:ind w:left="${Math.round(LARGEUR * .6)}"/>`, "")
    + style("Date", "Date", "Normal", '<w:spacing w:before="200" w:after="60"/>', '<w:color w:val="535A78"/>')
    + style("Case", "Case", "Normal", '<w:spacing w:before="50" w:after="50" w:line="252" w:lineRule="auto"/>', "")
    + style("Espace", "Espace", "Normal", '<w:spacing w:before="0" w:after="0" w:line="160" w:lineRule="exact"/>', "")
    + style("Signature", "Signature", "Normal", '<w:keepLines/><w:spacing w:before="560" w:after="0"/>', `${f(t)}<w:b/><w:color w:val="${c}"/>${taille(13)}`) + "</w:styles>";
}

/* ---------- le fichier : un zip sans compression ---------- */
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"', DEBUT = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (o) => { let c = 0xffffffff; for (const b of o) c = TABLE[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(fichiers) {
  const enc = new TextEncoder(), morceaux = [], index = []; let pos = 0, taille = 0;
  const bloc = (champs) => { const o = new Uint8Array(champs.reduce((n, [l]) => n + l, 0)), v = new DataView(o.buffer); let i = 0; for (const [l, n] of champs) { l === 2 ? v.setUint16(i, n, true) : v.setUint32(i, n, true); i += l; } return o; };
  for (const [nom, texte] of fichiers) {
    const n = enc.encode(nom), d = enc.encode(texte), communs = [[2, 20], [2, 0x0800], [2, 0], [2, 0], [2, 0x21], [4, crc(d)], [4, d.length], [4, d.length], [2, n.length], [2, 0]];
    const local = bloc([[4, 0x04034b50], ...communs]); morceaux.push(local, n, d);
    const c = bloc([[4, 0x02014b50], [2, 20], ...communs, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]); index.push(c, n); taille += c.length + n.length; pos += local.length + n.length + d.length;
  }
  const tout = [...morceaux, ...index, bloc([[4, 0x06054b50], [2, 0], [2, 0], [2, fichiers.length], [2, fichiers.length], [4, taille], [4, pos], [2, 0]])], r = new Uint8Array(tout.reduce((s, o) => s + o.length, 0));
  let i = 0; for (const o of tout) { r.set(o, i); i += o.length; } return r;
}

/**
 * @param {object} m      le modèle choisi (couleur et polices)
 * @param {object} etat   l'état de l'éditeur : cv, ordre, caches, titres, reglages
 * @param {object} lettre la lettre à écrire ; sans elle, le fichier contient le CV. face : exigences et preuves en tableau
 * @returns {Uint8Array} le fichier .docx
 */
export function fichierWord(m, etat, lettre = null, face = false, titre = "") {
  const corps = (lettre ? corpsLettre(etat, lettre, face) : corpsCv(etat)).filter(Boolean).join("");
  const rel = (id, type, cible, base = "officeDocument/2006/relationships") => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/${base}/${type}" Target="${cible}"/>`, rels = (...l) => `${DEBUT}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${l.join("")}</Relationships>`;
  const W = "application/vnd.openxmlformats-officedocument.wordprocessingml";
  return zip([
    ["[Content_Types].xml", `${DEBUT}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${W}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${W}.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="${W}.numbering+xml"/><Override PartName="/word/settings.xml" ContentType="${W}.settings+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`],
    ["_rels/.rels", rels(rel("rId1", "officeDocument", "word/document.xml"), rel("rId2", "metadata/core-properties", "docProps/core.xml", "package/2006/relationships"))],
    ["docProps/core.xml", `${DEBUT}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${x(titre)}</dc:title><dc:creator>${x(bon(etat.cv.nom) ? etat.cv.nom : "")}</dc:creator><dc:language>fr-FR</dc:language></cp:coreProperties>`],
    ["word/_rels/document.xml.rels", rels(rel("rId1", "styles", "styles.xml"), rel("rId2", "numbering", "numbering.xml"), rel("rId3", "settings", "settings.xml"))],
    ["word/document.xml", `${DEBUT}<w:document ${NS}><w:body>${corps}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="964" w:right="1077" w:bottom="964" w:left="1077" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ["word/styles.xml", DEBUT + styles(m, etat.reglages)],
    ["word/numbering.xml", `${DEBUT}<w:numbering ${NS}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="284" w:hanging="227"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`],
    ["word/settings.xml", `${DEBUT}<w:settings ${NS}><w:zoom w:percent="100"/><w:defaultTabStop w:val="709"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`],
  ]);
}
