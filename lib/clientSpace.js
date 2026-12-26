// Espace du client (/suivi/<id>) : lien dans sa langue, lieu de remise, agenda Google. Utilisé par la page, les mails, le message WhatsApp et le fichier agenda.
export const SITE = 'https://fikconciergerie.com';
export const CONFIRMED = ['ACCEPTED', 'CONFIRMED', 'ACTIVE'];
export const spaceLink = (id, lang) => `${SITE}/suivi/${id}${lang && lang !== 'fr' ? `?lang=${lang}` : ''}`;

export const CAL = {
  fr: { out: 'Départ', back: 'Retour', rental: 'Location', air: "Aéroport d'Oran", note: "Passeport et permis de conduire à prendre avec vous. L'heure exacte se fixe sur WhatsApp." },
  en: { out: 'Pick-up', back: 'Return', rental: 'Car rental', air: 'Oran airport', note: 'Bring your passport and driving licence. The exact time is agreed on WhatsApp.' },
  ar: { out: 'استلام السيارة', back: 'إرجاع السيارة', rental: 'كراء سيارة', air: 'مطار وهران', note: 'أحضر جواز السفر ورخصة السياقة. يُحدَّد الوقت بالضبط عبر واتساب.' },
  es: { out: 'Recogida', back: 'Devolución', rental: 'Alquiler', air: 'Aeropuerto de Orán', note: 'Traiga su pasaporte y su carné de conducir. La hora exacta se acuerda por WhatsApp.' },
};
export const ymd = (iso, plus = 0) => new Date(Date.parse(`${String(iso).slice(0, 10)}T12:00:00Z`) + plus * 86400000).toISOString().slice(0, 10).replace(/-/g, '');

/** Lignes « 📍 Prise : … » / « 📍 Retour : … » écrites par le formulaire (extras.js). Rien d'écrit = null : on n'invente pas un lieu. */
export function placesOf(notes) {
  const l = String(notes || '').split('\n').filter((x) => x.trim().startsWith('📍'));
  const kind = (s) => (!s ? null : /a[ée]roport|airport|aeropuerto|مطار/i.test(s) ? 'airport' : 'agency');
  const out = l.find((x) => /Prise|Pick-?up|Recogida|الاستلام/i.test(x)), back = l.find((x) => /Retour|Return|Devoluci|الإرجاع/i.test(x));
  return { pickup: kind(out), dropoff: kind(back), flight: /(?:vol|flight|vuelo|رحلة)\s+([A-Z0-9][A-Z0-9 ]{1,7}\d)/.exec(out || '')?.[1]?.trim() || null };
}
/** Google Agenda, un seul événement du départ au retour (journées entières : la fin est le lendemain du retour). */
export function googleUrl(b, lang, location = '') {
  const t = CAL[lang] || CAL.fr;
  const p = new URLSearchParams({ action: 'TEMPLATE', text: `${t.rental} ${b.car || ''} · Fik Conciergerie`.replace(/\s+/g, ' '), dates: `${ymd(b.start_date)}/${ymd(b.end_date, 1)}`, details: `${t.note}\n${spaceLink(b.id, lang)}` });
  if (location) p.set('location', location);
  return `https://calendar.google.com/calendar/render?${p}`;
}
export const icsUrl = (id, lang) => `${SITE}/api/ics?id=${id}&lang=${lang || 'fr'}`;
