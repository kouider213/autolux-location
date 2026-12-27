// Suivi d'une réservation de logement : le lien (impossible à deviner) ouvre CETTE réservation, sans téléphone, e-mail ni note.
import { supabaseAdmin } from '../../lib/supabase';
import { getStay } from '../../lib/stayStore';
import { coverOf } from '../../lib/listing';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const admin = supabaseAdmin();
  if (!admin) return res.status(503).json({ error: 'config' });
  try {
    const b = await getStay(admin, req.query.id);
    if (!b || b.status === 'BLOCKED') return res.status(404).json({ error: 'introuvable' });
    const { data: p } = await admin.from('properties').select('id, title, type, city, district, address, image_url, deposit, currency, conditions, property_photos(url, position)').eq('id', b.property_id).maybeSingle();
    const { id, status, from, to, unit, n, total, currency, guests, name } = b;
    return res.status(200).json({ id, status, from, to, unit, n, total, currency, guests, name, title: p?.title || b.title,
      property: p ? { id: p.id, type: p.type, city: p.city, district: p.district, address: p.address, deposit: p.deposit, currency: p.currency, conditions: p.conditions, cover: coverOf(p.property_photos, p.image_url) } : null });
  } catch { return res.status(503).json({ error: 'base' }); }
}
