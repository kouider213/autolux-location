// 26/12 : départ et retour d'une réservation CONFIRMÉE à ajouter à l'agenda du téléphone.
// Même lien impossible à deviner que la page de suivi ; aucun nom, numéro ou prix dans le fichier.
import { supabaseAdmin } from '../../lib/supabase';
import { CAL, CONFIRMED, placesOf, spaceLink, ymd } from '../../lib/clientSpace';
import { agencyFor } from '../../lib/agencies';
import { getRules } from '../../lib/rules';
import { awaitsDeposit } from '../../lib/hold';


const esc = (s) => String(s).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');

export function buildIcs(b, lang) {
  const t = CAL[lang] || CAL.fr, pl = placesOf(b.notes), stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const ev = (k, label, iso, place) => ['BEGIN:VEVENT', `UID:${b.id}-${k}@fikconciergerie.com`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd(iso)}`, `DTEND;VALUE=DATE:${ymd(iso, 1)}`,
    `SUMMARY:${esc(`${label} · ${b.cars?.name || 'Fik Conciergerie'}`)}`, `DESCRIPTION:${esc(`${k === 'start' ? `${t.note}\n` : ''}${spaceLink(b.id, lang)}`)}`, ...(place === 'airport' && !b.city ? [`LOCATION:${esc(t.air)}`] : []),
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(label)}`, 'TRIGGER:-PT12H', 'END:VALARM', 'END:VEVENT'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fik Conciergerie//Reservation//FR', ...ev('start', t.out, b.start_date, pl.pickup), ...ev('end', t.back, b.end_date, pl.dropoff), 'END:VCALENDAR', ''].join('\r\n');
}

export default async function handler(req, res) {
  const id = String(req.query.id || '');
  if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id)) return res.status(404).end();
  const admin = supabaseAdmin();
  if (!admin) return res.status(500).end();
  const { data, error } = await admin.from('bookings').select('id, car_id, start_date, end_date, status, notes, final_price, paid_amount, payment_status, rented_by, cars(name)').eq('id', id).maybeSingle();
  if (error) return res.status(503).end();
  if (!data || !CONFIRMED.includes(data.status) || !data.start_date || !data.end_date || awaitsDeposit(data, await getRules(admin))) return res.status(404).end();
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'inline; filename="reservation-fik.ics"');
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(buildIcs({ ...data, city: agencyFor(await getRules(admin), data.car_id)?.id }, String(req.query.lang || 'fr')));
}
