// 26/12 : fiche contact FIK à enregistrer dans le téléphone du client (iPhone et Android ouvrent « Ajouter le contact »).
import { DEFAULT_SETTINGS, getSettings } from '../../lib/settings';

const esc = (s) => String(s || '').replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, ' ');
export function buildVcard(s) {
  const wa = String(s.whatsapp || DEFAULT_SETTINGS.whatsapp).replace(/\D/g, '');
  return ['BEGIN:VCARD', 'VERSION:3.0', 'N:;Fik Conciergerie;;;', 'FN:Fik Conciergerie', 'ORG:Fik Conciergerie', `TEL;TYPE=CELL;waid=${wa}:+${wa}`,
    ...(s.email ? [`EMAIL:${esc(s.email)}`] : []), 'URL:https://fikconciergerie.com', 'NOTE:Location de voitures à Oran. WhatsApp 7j/7.', 'END:VCARD', ''].join('\r\n');
}
export default async function handler(req, res) {
  res.setHeader('Content-Type', 'text/vcard; charset=utf-8');
  res.setHeader('Content-Disposition', 'inline; filename="fik-conciergerie.vcf"');
  res.setHeader('Cache-Control', 'public, max-age=300');
  return res.status(200).send(buildVcard(await getSettings()));
}
