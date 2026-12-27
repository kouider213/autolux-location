// 27/12 : une annonce ajoutée, changée ou vendue (app, Telegram, admin) → les pages concernées sont refaites tout de suite,
// au lieu d'attendre 30 secondes ET une première visite. Réservé à l'admin et à Dzaryx.
import { requireAdmin } from '../../lib/adminAuth';

const PAGES = { sale: ['/vente-voitures', '/'], property: ['/immo', '/'], pack: ['/packs', '/'], car: ['/cars', '/'] };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST' });
  if (!(await requireAdmin(req, res))) return undefined;
  const pages = PAGES[req.body?.kind];
  if (!pages) return res.status(400).json({ error: 'kind' });
  const done = await Promise.all(pages.map((p) => res.revalidate(p).then(() => p).catch(() => null)));
  return res.status(200).json({ ok: done.every(Boolean), pages: done.filter(Boolean) });
}
