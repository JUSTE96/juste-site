// Lire un CV déposé (PDF, Word, texte) sans l'envoyer : le texte sort dans le navigateur.
// En cas d'échec, lève une Error dont le message se montre tel quel.
import { joinPdfItems } from "./pdf-text.mjs";

export const ACCEPTE = ".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";
const MAX = 15 * 1024 * 1024, vendor = (f) => new URL(`../vendor/${f}`, import.meta.url).href;
export const nbMots = (t) => (String(t).match(/\S+/g) || []).length;

export async function lireFichierCv(f) {
  if (f.size > MAX) throw new Error("Ce fichier dépasse 15 Mo.");
  let texte;
  try {
    if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") {
      const pdfjs = await import("../vendor/pdf.min.mjs");
      pdfjs.GlobalWorkerOptions.workerSrc = vendor("pdf.worker.min.mjs");
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise, pages = [];
      for (let i = 1; i <= doc.numPages; i++) pages.push(joinPdfItems((await (await doc.getPage(i)).getTextContent()).items));
      texte = pages.join("\n");
    } else if (/\.docx$/i.test(f.name)) {
      if (!window.mammoth) await new Promise((ok, ko) => { const s = document.createElement("script"); s.src = vendor("mammoth.browser.min.js"); s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
      texte = (await window.mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value;
    } else if (/\.txt$/i.test(f.name) || f.type.startsWith("text/")) texte = await f.text();
  } catch { throw new Error("Ce fichier n'a pas pu être lu. Collez le texte de votre CV à la main."); }
  if (texte === undefined) throw new Error("Format non pris en charge. Utilisez un PDF, un fichier Word (.docx) ou du texte.");
  if (nbMots(texte) < 20) throw new Error("Presque aucun texte lu : ce CV est sans doute une image. Les logiciels de tri des recruteurs le liront mal aussi. Collez son texte à la main.");
  return texte.trim();
}
