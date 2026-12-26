// 26/12 : départ et retour d'une réservation CONFIRMÉE à ajouter à l'agenda du téléphone.
// Même lien impossible à deviner que la page de suivi ; aucun nom, numéro ou prix dans le fichier.
import { supabaseAdmin } from '../../lib/supabase';

const T = {
  fr: ['Départ', 'Retour', 'Passeport et permis de conduire à prendre avec vous. L\'heure exacte se fixe sur WhatsApp.'],
  en: ['Pick-up', 'Return', 'Bring your passport and driving licence. The exact time is agreed on WhatsApp.'],
  ar: ['استلام السيارة', 'إرجاع السيارة', 'أحضر جواز السفر ورخصة السياقة. يُحدَّد الوقت بالضبط عبر واتساب.'],
  es: ['Recogida', 'Devolución', 'Traiga su pasaporte y su carné de conducir. La hora exacta se acuerda por WhatsApp.'],
};
const esc = (s) => String(s).replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
const day = (iso, plus = 0) => new Date(Date.parse(`${iso}T12:00:00Z`) + plus * 86400000).toISOString().slice(0, 10).replace(/-/g, '');

export function buildIcs(b, lang) {
  const [out, back, note] = T[lang] || T.fr, stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const ev = (k, label, iso) => ['BEGIN:VEVENT', `UID:${b.id}-${k}@fikconciergerie.com`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day(iso)}`, `DTEND;VALUE=DATE:${day(iso, 1)}`,
    `SUMMARY:${esc(`${label} · ${b.cars?.name || 'Fik Conciergerie'}`)}`, `DESCRIPTION:${esc(k === 'start' ? note : `https://fikconciergerie.com/suivi/${b.id}`)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(label)}`, 'TRIGGER:-PT12H', 'END:VALARM', 'END:VEVENT'];
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fik Conciergerie//Reservation//FR', ...ev('start', out, b.start_date), ...ev('end', back, b.end_date), 'END:VCALENDAR', ''].join('\r\n');
}

export default async function handler(req, res) {
  const id = String(req.query.id || '');
  if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id)) return res.status(404).end();
  const admin = supabaseAdmin();
  if (!admin) return res.status(500).end();
  const { data, error } = await admin.from('bookings').select('id, start_date, end_date, status, cars(name)').eq('id', id).maybeSingle();
  if (error) return res.status(503).end();
  if (!data || !['ACCEPTED', 'CONFIRMED', 'ACTIVE'].includes(data.status) || !data.start_date || !data.end_date) return res.status(404).end();
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'inline; filename="reservation-fik.ics"');
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(buildIcs(data, String(req.query.lang || 'fr')));
}
