// Envoi d'emails transactionnels via Resend (HTTP, gratuit ~3000/mois).
// Sans clé configurée → ne fait rien (jamais d'erreur bloquante).
// Config (Vercel env) : RESEND_API_KEY + RESEND_FROM="Fik Conciergerie <contact@tondomaine.com>"
// Tous les emails client sont TRILINGUES (fr/ar/en) selon la langue du client.
const KEY  = process.env.RESEND_API_KEY;
const FROM = process.env.RESEND_FROM || 'Fik Conciergerie <onboarding@resend.dev>';

// ── Identité de marque ─────────────
import { createHmac } from 'node:crypto';
import { applyTx, pairsOf } from './tx';
import { niceDate, rentalDays } from './date';
import { lengthTxt } from './stay';
import { googleUrl, icsUrl, spaceLink } from './clientSpace';
import { supabaseAdmin } from './supabase';
import { phoneInfo, legalIds, fixAddress } from './settings';
import { agencyFor, cityName, daysTxt, phoneShow } from './agencies';
import { getRules, ruleText } from './rules';
import ES from './email-es';

const SITE    = 'https://fikconciergerie.com';
const LOGO    = `${SITE}/logo.png`;
const REVIEW  = 'https://g.page/r/CSluTI58e1CwEBM/review';

// Source unique : ces valeurs viennent des Paramètres du site (table site_settings)
// et sont rafraîchies automatiquement → changer le numéro/adresse dans l'admin
// met à jour TOUS les emails. Valeurs par défaut tant que la DB n'a pas répondu.
let WA_NUM  = '32466311469';
let WA_DISP = '+32 466 31 14 69';
let ADDRESS = 'Rue Derbouz Draoua Houari, Hay Badr, Oran 31300, Algérie';
let MAPS    = 'https://share.google/N4itFBIAR9Z1JX8Aw';
let PHONE   = null;   // { display, tel } — « Numéro algérien » de l'admin
let LEGAL   = '';     // « RC … · NIF … »

async function refreshBrand() {
  try {
    const a = supabaseAdmin();
    if (!a) return;
    const { data } = await a.from('site_settings').select('whatsapp, address, maps_url, phone, content').eq('id', 1).single();
    if (data?.whatsapp) { WA_NUM = String(data.whatsapp).replace(/\D/g, ''); WA_DISP = '+' + WA_NUM; }
    if (data?.address)  ADDRESS = fixAddress({ address: data.address }).address;
    if (data?.maps_url) MAPS = fixAddress({ address: data.address, maps_url: data.maps_url }).maps_url;
    PHONE = phoneInfo(data);
    const co = (data?.content?.company && typeof data.content.company === 'object') ? data.content.company : {};
    LEGAL = legalIds({ company: co, rc: (co.rc || data?.content?.rc || '').trim(), nif: (co.nif || data?.content?.nif || '').trim() });
  } catch { /* garde les valeurs par défaut */ }
}
refreshBrand();                       // au démarrage
setInterval(refreshBrand, 600000);    // toutes les 10 min

/** Ce qu'un client a tapé (nom, sujet…) n'est jamais du code dans un e-mail : pas de faux lien ni d'image glissés dedans. */
const plain = (v) => (typeof v === 'string' ? v.replace(/[\r\n]+/g, ' ').slice(0, 300).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') : v);
const clean = (b) => Object.fromEntries(Object.entries(b || {}).map(([k, v]) => [k, plain(v)]));

// Helper langue
const LG = (lang) => (['ar', 'en', 'es'].includes(lang) ? lang : 'fr');
const T = (lang, o) => (lang === 'es' ? o.es || ES[o.fr] || o.en : o[LG(lang)]) || o.fr;

// Chrome traduit
const CHROME = {
  question: { fr: 'Une question ? Notre équipe répond 7j/7.', ar: 'هل لديك سؤال؟ فريقنا متاح 7 أيام/7.', en: 'A question? Our team replies 7/7.' },
  site:     { fr: '🌐 Notre site', ar: '🌐 موقعنا', en: '🌐 Our site' },
  review:   { fr: '⭐ Laisser un avis Google', ar: '⭐ اترك تقييماً على Google', en: '⭐ Leave a Google review' },
};

// wrap(title, body, opts?) — opts: { preheader, footNote, lang }
const wrap = (title, body, opts = {}) => {
  const { preheader = '', footNote = '', lang = 'fr' } = opts;
  const ar = LG(lang) === 'ar';
  const dir = ar ? 'rtl' : 'ltr';
  const align = ar ? 'right' : 'left';
  return `<!doctype html><html dir="${dir}" lang="${LG(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f4f4f5;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif" dir="${dir}">
  ${preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>` : ''}
  <div style="max-width:600px;margin:0 auto;padding:24px 16px">

    <div style="background:#0d0d0d;border-radius:16px 16px 0 0;padding:26px 24px;text-align:center">
      <img src="${LOGO}" alt="Fik Conciergerie" width="54" height="54" style="display:inline-block;object-fit:contain;border:0" />
      <div style="color:#e9b949;font-weight:800;font-size:20px;letter-spacing:1.5px;margin-top:8px">FIK CONCIERGERIE</div>
      <div style="color:#8a8a8a;font-size:10px;letter-spacing:2px;text-transform:uppercase;margin-top:2px">Conciergerie Premium · Oran</div>
    </div>

    <div style="background:#ffffff;border:1px solid #ececec;border-top:0;padding:28px 24px;text-align:${align}">
      <h1 style="font-size:19px;color:#111;margin:0 0 16px;line-height:1.3">${title}</h1>
      ${body}
    </div>

    <div style="background:#161616;padding:22px 24px;text-align:center">
      <p style="color:#cfcfcf;font-size:13px;margin:0 0 14px">${T(lang, CHROME.question)}</p>
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr>
        <td style="padding:0 5px"><a href="https://wa.me/${WA_NUM}" style="background:#25D366;color:#fff;text-decoration:none;font-weight:700;font-size:13px;padding:11px 18px;border-radius:9px;display:inline-block">💬 WhatsApp</a></td>
        <td style="padding:0 5px"><a href="${SITE}" style="background:#e9b949;color:#1a1500;text-decoration:none;font-weight:700;font-size:13px;padding:11px 18px;border-radius:9px;display:inline-block">${T(lang, CHROME.site)}</a></td>
      </tr></table>
    </div>

    <div style="background:#0d0d0d;border-radius:0 0 16px 16px;padding:20px 24px;text-align:center">
      <p dir="ltr" style="margin:0 0 6px;font-size:13px"><a href="https://wa.me/${WA_NUM}" style="color:#e9b949;text-decoration:none;font-weight:600">${WA_DISP}</a></p>
      ${PHONE ? `<p dir="ltr" style="margin:0 0 6px;font-size:12px"><a href="tel:${PHONE.tel}" style="color:#e9b949;text-decoration:none">📞 ${PHONE.display}</a></p>` : ''}
      <p style="margin:0 0 6px;font-size:12px;color:#9a9a9a"><a href="${MAPS}" style="color:#9a9a9a;text-decoration:none">📍 ${ADDRESS}</a></p>
      <p style="margin:0 0 12px;font-size:12px"><a href="${REVIEW}" style="color:#9a9a9a;text-decoration:none">${T(lang, CHROME.review)}</a></p>
      <p style="margin:0;font-size:11px;color:#5a5a5a">© ${new Date().getFullYear()} Fik Conciergerie — Oran, Algérie.${LEGAL ? ` · ${LEGAL}` : ''}${footNote ? ` · ${footNote}` : ''}</p>
    </div>

  </div></body></html>`;
};

/** E-mail d'une réservation : adresse, plan, WhatsApp et ville de l'agence de la voiture. Oran (ou lecture impossible) = inchangé. */
export async function forAgency(mail, carId) {
  let a = null, rules = null; try { rules = await getRules(supabaseAdmin()); a = agencyFor(rules, carId); } catch {}
  // conditions de la voiture, texte par texte (jamais les balises)
  const own = (h) => (rules ? h.replace(/>([^<>]+)</g, (_m, t) => `>${ruleText(t, rules, carId)}<`) : h);
  if (!a) return { ...mail, html: own(mail.html) };
  const map = a.maps_url || `https://maps.google.com/maps?q=${encodeURIComponent(a.address)}`;
  let h = mail.html.split(`href="${MAPS}"`).join(`href="${map}"`).split(ADDRESS).join(a.address).replace(/(Conciergerie Premium · )Oran/, `$1${cityName(a, 'fr')}`);
  if (a.whatsapp) h = h.split(`wa.me/${WA_NUM}`).join(`wa.me/${a.whatsapp}`).split(WA_DISP).join(phoneShow(a.whatsapp));
  // le téléphone d'Oran ne sert pas dans une autre ville : le sien, ou rien
  h = a.phone ? h.replace(/<a href="tel:[^"]*"([^>]*)>[^<]*<\/a>/, `<a href="tel:+${a.phone}"$1>📞 ${phoneShow(a.phone)}</a>`) : h.replace(/<p[^>]*><a href="tel:[^<]*<\/a><\/p>/, '');
  if (a.email) h = h.split('contact@fikconciergerie.com').join(a.email);
  return { ...mail, html: own(h) };
}

/** Textes d'e-mail changés depuis Dzaryx (texte par texte, jamais les balises). Lecture ratée = mail d'origine. */
async function ownTexts(subject, html) {
  try {
    const { data } = await supabaseAdmin().from('site_settings').select('content').eq('id', 1).single(), tx = pairsOf(data?.content?.tx);
    return tx ? [applyTx(subject, tx), html.replace(/>([^<>]+)</g, (_m, t) => `>${applyTx(t, tx)}<`)] : [subject, html];
  } catch { return [subject, html]; }
}
/** Lien de désinscription signé : personne ne peut désinscrire quelqu'un d'autre. */
export const unsubSign = (email) => createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY || 'local').update(`unsub|${String(email).trim().toLowerCase()}`).digest('hex').slice(0, 24);
export const unsubUrl = (email) => `${SITE}/api/newsletter-unsubscribe?email=${encodeURIComponent(email)}&k=${unsubSign(email)}`;
export async function sendEmail(to, subject, html, { unsubscribe } = {}) {
  if (!KEY) return { skipped: true, reason: 'RESEND_API_KEY manquante' };
  if (!to || !/@/.test(to)) return { skipped: true, reason: 'email invalide' };
  [subject, html] = await ownTexts(subject, html);
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM, to, subject, html, ...(unsubscribe ? { headers: { 'List-Unsubscribe': `<${unsubUrl(to)}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } } : {}) }),
    });
    const txt = await r.text().catch(() => '');
    if (!r.ok) { console.error('[email] resend', r.status, txt); return { error: true, status: r.status, detail: txt.slice(0, 300) }; }
    return { ok: true };
  } catch (e) { console.error('[email]', e.message); return { error: true, detail: e.message }; }
}

const money = (n, c) => `${Number(n || 0).toLocaleString('fr-FR')} ${c === 'DZD' || c === 'DA' ? 'DA' : '€'}`;
const row = (l, v) => `<tr><td style="padding:6px 0;color:#777;font-size:14px">${l}</td><td style="padding:6px 0;font-weight:600;color:#111;font-size:14px">${v}</td></tr>`;
const btn = (href, label) => `<p style="margin-top:16px"><a href="${href}" style="background:#e9b949;color:#1a1500;text-decoration:none;padding:11px 20px;border-radius:8px;font-weight:700;font-size:14px;display:inline-block">${label}</a></p>`;

// Ajouter la location à son agenda (réservation confirmée seulement)
const calLinks = (b, lang) => (b.booking_id && b.start_date && b.end_date ? `<p style="margin-top:14px;color:#555;font-size:14px">📅 ${T(lang, { fr: 'Ajouter à mon agenda', ar: 'أضف إلى تقويمي', en: 'Add to my calendar', es: 'Añadir a mi calendario' })} : <a href="${googleUrl({ id: b.booking_id, car: b.car_name, start_date: b.start_date, end_date: b.end_date }, lang).replace(/&/g, '&amp;')}" style="color:#7a5c00;font-weight:700">Google</a> · <a href="${icsUrl(b.booking_id, lang).replace(/&/g, '&amp;')}" style="color:#7a5c00;font-weight:700">iPhone / Outlook</a></p>` : '');

// Libellés communs (lignes de tableau)
const LBL = {
  hello:   { fr: 'Bonjour', ar: 'مرحباً', en: 'Hello' },
  vehicle: { fr: 'Véhicule', ar: 'السيارة', en: 'Vehicle' },
  from:    { fr: 'Du', ar: 'من', en: 'From' },
  to:      { fr: 'Au', ar: 'إلى', en: 'To' },
  dur:     { fr: 'Durée', ar: 'المدة', en: 'Duration', es: 'Duración' },
  space:   { fr: 'Mon espace réservation', ar: 'صفحة حجزي', en: 'My booking space', es: 'Mi espacio de reserva' },
  total:   { fr: 'Total', ar: 'المجموع', en: 'Total' },
  totalEst:{ fr: 'Total estimé', ar: 'المجموع التقديري', en: 'Estimated total' },
  track:   { fr: 'Suivre ma réservation', ar: 'تتبّع حجزي', en: 'Track my booking' },
  status:  { fr: 'Statut', ar: 'الحالة', en: 'Status' },
};

// ── Réservation : statuts (trilingue) ──────────────────────────────
const BOOKING_STATUS = {
  PENDING: {
    label: { fr: 'En attente de confirmation', ar: 'في انتظار التأكيد', en: 'Awaiting confirmation' },
    line: {
      fr: "Nous vous remercions pour votre demande de réservation. Notre équipe l'étudie avec la plus grande attention et reviendra vers vous sous 1 h.",
      ar: 'نشكرك على طلب الحجز. يدرس فريقنا طلبك بكل عناية وسيعود إليك في أقرب وقت ممكن.',
      en: 'Thank you for your booking request. Our team is reviewing it carefully and will get back to you very soon.',
    },
  },
  ACCEPTED: {
    label: { fr: 'Confirmée ✅', ar: 'مؤكَّدة ✅', en: 'Confirmed ✅' },
    line: {
      fr: "Nous avons le plaisir de vous confirmer votre réservation. Toute l'équipe Fik Conciergerie se réjouit de vous accueillir et reste à votre entière disposition.",
      ar: 'يسعدنا أن نؤكد لك حجزك. يتشرف فريق Fik Conciergerie باستقبالك ويبقى رهن إشارتك.',
      en: 'We are pleased to confirm your booking. The whole Fik Conciergerie team looks forward to welcoming you and remains at your full disposal.',
    },
  },
  // 02/01/2027 : acceptée, voiture pas encore bloquée (acompte attendu)
  DEPOSIT: {
    label: { fr: 'Acceptée, acompte attendu', ar: 'مقبول، في انتظار العربون', en: 'Accepted, deposit awaited', es: 'Aceptada, anticipo pendiente' },
    line: {
      fr: "Bonne nouvelle : nous pouvons prendre votre réservation. Le véhicule n'est pas encore bloqué : il sera réservé à votre nom dès réception de l'acompte, déduit du total. Écrivez-nous sur WhatsApp pour recevoir nos coordonnées bancaires.",
      ar: 'خبر سار: يمكننا قبول حجزك. السيارة غير محجوزة بعد: ستُحجز باسمك فور استلام العربون، ويُخصم من المجموع. راسلنا عبر واتساب لنرسل لك معلوماتنا البنكية.',
      en: 'Good news: we can take your booking. The vehicle is not held yet: it will be reserved in your name as soon as we receive the deposit, which is deducted from the total. Message us on WhatsApp to get our bank details.',
      es: 'Buenas noticias: podemos tomar su reserva. El vehículo aún no está bloqueado: quedará reservado a su nombre en cuanto recibamos el anticipo, descontado del total. Escríbanos por WhatsApp para recibir nuestros datos bancarios.',
    },
  },
  ACTIVE: {
    label: { fr: 'En cours 🚗', ar: 'جارية 🚗', en: 'Ongoing 🚗' },
    line: {
      fr: "Votre location est désormais en cours. Nous vous souhaitons une excellente route et restons à votre disposition pour toute question.",
      ar: 'إيجارك جارٍ الآن. نتمنى لك رحلة ممتعة ونبقى رهن إشارتك لأي استفسار.',
      en: 'Your rental is now ongoing. We wish you a great trip and remain available for any question.',
    },
  },
  COMPLETED: {
    label: { fr: 'Terminée', ar: 'منتهية', en: 'Completed' },
    line: {
      fr: "Votre location est à présent terminée. Nous vous remercions chaleureusement de votre confiance — ce fut un réel plaisir de vous accompagner.",
      ar: 'انتهى إيجارك الآن. نشكرك جزيل الشكر على ثقتك — كان من دواعي سرورنا خدمتك.',
      en: 'Your rental is now complete. We warmly thank you for your trust — it was a real pleasure to assist you.',
    },
  },
  REJECTED: {
    label: { fr: 'Indisponible à ces dates', ar: 'غير متوفّر في هذه التواريخ', en: 'Unavailable on these dates' },
    line: {
      fr: "Nous sommes sincèrement navrés : nous ne sommes malheureusement pas disponibles sur ces dates. Notre équipe serait toutefois ravie de vous proposer d'autres options qui vous conviennent — n'hésitez pas à nous contacter.",
      ar: 'نأسف بصدق: لسنا متاحين للأسف في هذه التواريخ. لكن يسعد فريقنا أن يقترح عليك تواريخ أخرى تناسبك — لا تتردد في التواصل معنا.',
      en: "We are sincerely sorry: we are unfortunately not available on these dates. Our team would be glad to suggest other options that suit you — feel free to contact us.",
    },
  },
  CANCELLED: {
    label: { fr: 'Annulée', ar: 'ملغاة', en: 'Cancelled' },
    line: {
      fr: "Votre réservation a bien été annulée. Pour toute question, ou si vous souhaitez réserver à nouveau, notre équipe reste à votre entière disposition.",
      ar: 'تم إلغاء حجزك. لأي استفسار أو إذا رغبت في الحجز مجدداً، يبقى فريقنا رهن إشارتك.',
      en: 'Your booking has been cancelled. For any question, or to book again, our team remains at your full disposal.',
    },
  },
};
BOOKING_STATUS.CONFIRMED = BOOKING_STATUS.ACCEPTED;

const detailsTable = (b, lang) => `
    <table style="width:100%;border-collapse:collapse;margin-top:6px">
      ${b.car_name ? row(T(lang, LBL.vehicle), b.car_name) : ''}
      ${b.start_date ? row(T(lang, LBL.from), niceDate(b.start_date, lang)) : ''}${b.end_date ? row(T(lang, LBL.to), niceDate(b.end_date, lang)) : ''}
      ${b.start_date && b.end_date ? row(T(lang, LBL.dur), daysTxt(rentalDays(b.start_date, b.end_date), lang)) : ''}
      ${b.total ? row(T(lang, LBL.total), money(b.total, b.currency)) : ''}
    </table>`;

// ── Templates ──────────────────────────────────────────────────
export function bookingReceivedEmail(raw) {
  const b = clean(raw);
  const lang = LG(b.lang);
  const title = T(lang, { fr: 'Votre demande de réservation est bien reçue', ar: 'تم استلام طلب حجزك', en: 'Your booking request has been received' });
  const line = T(lang, {
    fr: 'Nous vous remercions pour votre confiance. Votre demande de réservation a bien été reçue : notre équipe vérifie la disponibilité et reviendra vers vous sous 1 h, par WhatsApp ou par email.',
    ar: 'نشكرك على ثقتك. تم استلام طلب حجزك: يتحقق فريقنا من التوفّر وسيعود إليك خلال ساعة عبر واتساب أو البريد الإلكتروني.',
    en: 'Thank you for your trust. Your booking request has been received: our team is checking availability and will get back to you within 1 hour, by WhatsApp or email.',
  });
  const html = wrap(title, `
    <p style="color:#555;font-size:14px;line-height:1.6">${T(lang, LBL.hello)} ${b.client_name},<br/>${line}</p>
    <table style="width:100%;border-collapse:collapse;margin-top:12px">
      ${row(T(lang, LBL.vehicle), b.car_name || '—')}
      ${row(T(lang, LBL.from), niceDate(b.start_date, lang))}${row(T(lang, LBL.to), niceDate(b.end_date, lang))}
      ${b.start_date && b.end_date ? row(T(lang, LBL.dur), daysTxt(rentalDays(b.start_date, b.end_date), lang)) : ''}
      ${b.total ? row(T(lang, LBL.totalEst), money(b.total, b.currency)) : ''}
    </table>
    ${b.booking_id ? btn(spaceLink(b.booking_id, lang), T(lang, LBL.track)) : ''}
  `, { lang, preheader: title });
  return { subject: T(lang, { fr: 'Demande de réservation reçue — Fik Conciergerie', ar: 'تم استلام طلب الحجز — Fik Conciergerie', en: 'Booking request received — Fik Conciergerie' }), html };
}

export function bookingConfirmedEmail(b) { return bookingStatusEmail({ ...b, status: 'ACCEPTED' }); }

export function bookingStatusEmail(raw) {
  const b = clean(raw);
  const lang = LG(b.lang);
  const st = BOOKING_STATUS[b.status] || BOOKING_STATUS.PENDING;
  const label = T(lang, st.label);
  const ok = st === BOOKING_STATUS.ACCEPTED;
  const title = ok ? T(lang, { fr: 'Votre réservation est confirmée', ar: 'تم تأكيد حجزك', en: 'Your booking is confirmed', es: 'Su reserva está confirmada' }) : T(lang, { fr: 'Mise à jour de votre réservation', ar: 'تحديث بخصوص حجزك', en: 'Update on your booking' });
  const html = wrap(title, `
    <p style="color:#555;font-size:14px;line-height:1.6">${T(lang, LBL.hello)} ${b.client_name || ''},<br/>${T(lang, st.line)}</p>
    <div style="margin:16px 0;padding:14px 18px;background:#faf6e8;border:1px solid #e9b94944;border-radius:10px;text-align:center">
      <span style="color:#7a5c00;font-size:12px;text-transform:uppercase;letter-spacing:1px">${T(lang, LBL.status)}</span><br/>
      <span style="color:#111;font-size:20px;font-weight:800">${label}</span>
    </div>
    ${detailsTable(b, lang)}
    ${b.booking_id ? btn(spaceLink(b.booking_id, lang), T(lang, ok ? LBL.space : LBL.track)) : ''}
    ${ok && b.booking_id ? `<p style="margin-top:10px;color:#555;font-size:13px">${T(lang, { fr: 'Bon de réservation, agenda, itinéraire et numéro de vol : tout est au même endroit.', ar: 'وصل الحجز والتقويم والطريق ورقم الرحلة: كل شيء في مكان واحد.', en: 'Voucher, calendar, directions and flight number: everything in one place.', es: 'Bono, calendario, ruta y número de vuelo: todo en un solo lugar.' })}</p>` : ''}
    ${ok ? calLinks(b, lang) : ''}
  `, { lang, preheader: `${T(lang, LBL.status)} : ${label}` });
  const low = label.charAt(0).toLowerCase() + label.slice(1);
  if (ok) return { subject: `${title}${raw.car_name ? ` · ${raw.car_name}` : ''} — Fik Conciergerie`, html };
  return { subject: T(lang, { fr: `Votre réservation : ${low} — Fik Conciergerie`, ar: `حجزك: ${label} — Fik Conciergerie`, en: `Your booking: ${low} — Fik Conciergerie`, es: `Su reserva: ${low} — Fik Conciergerie` }), html };
}

/** Logement (bien à louer) : demande reçue, accord, refus, annulation. */
export function stayEmail(b, kind, href) {
  const lang = LG(b.lang), t = (o) => T(lang, o);
  const title = t({
    received: { fr: 'Votre demande de logement est bien reçue', ar: 'تم استلام طلب السكن', en: 'Your stay request has been received', es: 'Hemos recibido su solicitud de alojamiento' },
    accept: { fr: 'Votre logement est réservé', ar: 'تم تأكيد حجز السكن', en: 'Your stay is booked', es: 'Su alojamiento está reservado' },
    refuse: { fr: 'Ce logement n’est pas libre à ces dates', ar: 'هذا السكن غير متاح في هذه التواريخ', en: 'This place is not free on these dates', es: 'Este alojamiento no está libre en esas fechas' },
    cancel: { fr: 'Votre réservation de logement est annulée', ar: 'تم إلغاء حجز السكن', en: 'Your stay has been cancelled', es: 'Su reserva de alojamiento está cancelada' },
  }[kind]);
  const line = t({
    received: { fr: 'Merci pour votre confiance. Nous vérifions et nous vous répondons sous 1 h, par WhatsApp ou par email.', ar: 'شكراً على ثقتكم. نتحقق ونجيبكم خلال ساعة عبر واتساب أو البريد الإلكتروني.', en: 'Thank you for your trust. We check and get back to you within 1 hour, by WhatsApp or email.', es: 'Gracias por su confianza. Lo comprobamos y le respondemos en 1 hora, por WhatsApp o correo.' },
    accept: { fr: 'C’est confirmé, ces dates sont à vous. Dites-nous sur WhatsApp à quelle heure vous arrivez.', ar: 'تم التأكيد، هذه التواريخ لكم. أخبرونا عبر واتساب بساعة وصولكم.', en: 'It is confirmed, these dates are yours. Tell us on WhatsApp what time you arrive.', es: 'Está confirmado, esas fechas son suyas. Díganos por WhatsApp a qué hora llega.' },
    refuse: { fr: 'Nous en sommes désolés. Écrivez-nous : nous pouvons vous proposer un autre logement ou d’autres dates.', ar: 'نعتذر منكم. راسلونا: يمكننا أن نقترح عليكم سكناً آخر أو تواريخ أخرى.', en: 'We are sorry. Write to us: we can offer you another place or other dates.', es: 'Lo sentimos. Escríbanos: podemos proponerle otro alojamiento u otras fechas.' },
    cancel: { fr: 'Une question ? Écrivez-nous sur WhatsApp, nous vous répondons.', ar: 'لديكم سؤال؟ راسلونا عبر واتساب.', en: 'Any question? Message us on WhatsApp.', es: '¿Alguna pregunta? Escríbanos por WhatsApp.' },
  }[kind]);
  const safe = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const html = wrap(title, `
    <p style="color:#555;font-size:14px;line-height:1.6">${T(lang, LBL.hello)} ${safe(b.name)},<br/>${line}</p>
    <table style="width:100%;border-collapse:collapse;margin-top:12px">
      ${row(t({ fr: 'Logement', ar: 'السكن', en: 'Place', es: 'Alojamiento' }), safe(b.title))}
      ${row(t({ fr: 'Arrivée', ar: 'الوصول', en: 'Arrival', es: 'Llegada' }), niceDate(b.from, lang))}${row(t({ fr: 'Départ', ar: 'المغادرة', en: 'Departure', es: 'Salida' }), niceDate(b.to, lang))}
      ${row(T(lang, LBL.dur), lengthTxt(b.n, b.unit, lang))}
      ${b.total ? row(T(lang, kind === 'accept' ? LBL.total : LBL.totalEst), money(b.total, b.currency)) : ''}
    </table>
    ${btn(href, T(lang, LBL.track))}
  `, { lang, preheader: title });
  return { subject: `${title} — Fik Conciergerie`, html };
}

// Rappel J-1
export function bookingReminderEmail(raw) {
  const b = clean(raw);
  const lang = LG(b.lang);
  const title = T(lang, { fr: 'Votre location commence demain 🚗', ar: 'إيجارك يبدأ غداً 🚗', en: 'Your rental starts tomorrow 🚗' });
  const line = T(lang, {
    fr: 'Petit rappel : votre location démarre <b>demain</b>. Toute l\'équipe a hâte de vous accueillir !',
    ar: 'تذكير بسيط: يبدأ إيجارك <b>غداً</b>. يتشوّق فريقنا لاستقبالك!',
    en: 'A quick reminder: your rental starts <b>tomorrow</b>. The whole team looks forward to welcoming you!',
  });
  const note = T(lang, {
    fr: 'À prévoir : <b>passeport + permis valides</b>. Aucune caution.',
    ar: 'المطلوب: <b>جواز سفر + رخصة سياقة ساريان</b>. بدون أي كفالة.',
    en: 'Please bring: <b>valid passport + driving licence</b>. No deposit required.',
  });
  const html = wrap(title, `
    <p style="color:#555;font-size:14px;line-height:1.6">${T(lang, LBL.hello)} ${b.client_name},<br/>${line}</p>
    ${detailsTable({ ...b, total: b.total }, lang)}
    <p style="color:#777;font-size:13px;margin-top:14px">${note}</p>
    ${b.booking_id ? btn(spaceLink(b.booking_id, lang), T(lang, LBL.track)) : ''}
    ${calLinks(b, lang)}
  `, { lang });
  return { subject: T(lang, { fr: 'Rappel — votre location commence demain', ar: 'تذكير — إيجارك يبدأ غداً', en: 'Reminder — your rental starts tomorrow' }), html };
}

// Bienvenue newsletter (trilingue)
export function newsletterWelcomeEmail(lang = 'fr') {
  const L = LG(lang);
  const title = T(L, { fr: 'Bienvenue chez Fik Conciergerie 🎉', ar: 'مرحباً بك في Fik Conciergerie 🎉', en: 'Welcome to Fik Conciergerie 🎉' });
  const line = T(L, {
    fr: 'Merci de votre inscription ! Vous recevrez nos meilleures offres location, vente de véhicules, immobilier et packs séjour à Oran — en avant-première.',
    ar: 'شكراً لاشتراكك! ستصلك أفضل عروضنا في الإيجار وبيع السيارات والعقارات وباقات الإقامة في وهران — حصرياً وقبل الجميع.',
    en: 'Thank you for subscribing! You will receive our best car rental, vehicle sales, real estate and stay packages offers in Oran — first.',
  });
  const cta = T(L, { fr: 'Découvrir nos véhicules', ar: 'اكتشف سياراتنا', en: 'Discover our vehicles' });
  const html = wrap(title, `
    <p style="color:#555;font-size:14px;line-height:1.6">${line}</p>
    ${btn(`${SITE}/cars`, cta)}
  `, { lang: L, preheader: line.slice(0, 90) });
  return { subject: title, html };
}

// Campagne newsletter (contenu libre admin)
export function newsletterCampaignEmail(title, bodyHtml, email) {
  const unsub = email ? unsubUrl(email) : SITE;
  const rendered = String(bodyHtml || '').replace(/\r\n|\r|\n/g, '<br/>');
  const html = wrap(title, `<div style="color:#444;font-size:14px;line-height:1.7">${rendered}</div>`,
    { preheader: title, footNote: `<a href="${unsub}" style="color:#5a5a5a;text-decoration:underline">Se désinscrire</a>` });
  return { subject: title, html };
}

// ── Importation : statuts (trilingue) ──────────────────────────────
const IMPORT_LABELS = {
  REQUESTED: { fr: 'Demande reçue',     ar: 'تم استلام الطلب',      en: 'Request received' },
  SEARCHING: { fr: 'Recherche en cours', ar: 'جاري البحث',          en: 'Searching' },
  FOUND:     { fr: 'Véhicule trouvé',   ar: 'تم العثور على السيارة', en: 'Vehicle found' },
  PURCHASED: { fr: 'Acheté',            ar: 'تم الشراء',            en: 'Purchased' },
  SHIPPING:  { fr: 'En transport',      ar: 'في النقل',            en: 'In transit' },
  CUSTOMS:   { fr: 'Dédouanement',      ar: 'التخليص الجمركي',     en: 'Customs clearance' },
  READY:     { fr: 'Prêt à récupérer',  ar: 'جاهزة للاستلام',      en: 'Ready for pick-up' },
  DELIVERED: { fr: 'Livré',             ar: 'تم التسليم',          en: 'Delivered' },
  CANCELLED: { fr: 'Annulé',            ar: 'ملغى',                en: 'Cancelled' },
};

export function importStatusEmail(raw) {
  const { client_name, ref, status, lang = 'fr' } = clean(raw);
  const L = LG(lang);
  const label = T(L, IMPORT_LABELS[status] || IMPORT_LABELS.REQUESTED);
  const title = T(L, { fr: 'Suivi de votre importation 🚗', ar: 'متابعة استيراد سيارتك 🚗', en: 'Your import tracking 🚗' });
  const intro = T(L, {
    fr: `Votre commande d'importation <b>${ref}</b> a une nouvelle étape :`,
    ar: `طلب استيرادك <b>${ref}</b> وصل إلى مرحلة جديدة:`,
    en: `Your import order <b>${ref}</b> has a new step:`, es: `Su importación <b>${ref}</b> tiene una nueva etapa:`,
  });
  const cur = T(L, { fr: 'Statut actuel', ar: 'الحالة الحالية', en: 'Current status' });
  const cta = T(L, { fr: 'Suivre mon importation', ar: 'تتبّع استيرادي', en: 'Track my import' });
  const foot = T(L, {
    fr: 'Une question ? Répondez-nous sur WhatsApp. Merci de votre confiance 🙏',
    ar: 'هل لديك سؤال؟ راسلنا عبر واتساب. شكراً لثقتك 🙏',
    en: 'A question? Reply to us on WhatsApp. Thank you for your trust 🙏',
  });
  const html = wrap(title, `
    <p style="color:#555;font-size:14px;line-height:1.6">${T(L, LBL.hello)} ${client_name || ''},<br/>${intro}</p>
    <div style="margin:16px 0;padding:14px 18px;background:#faf6e8;border:1px solid #e9b94944;border-radius:10px;text-align:center">
      <span style="color:#7a5c00;font-size:12px;text-transform:uppercase;letter-spacing:1px">${cur}</span><br/>
      <span style="color:#111;font-size:20px;font-weight:800">${label}</span>
    </div>
    ${btn(`${SITE}/suivi-import/${ref}`, cta)}
    <p style="color:#777;font-size:13px;margin-top:14px">${foot}</p>
  `, { lang: L, preheader: `${cur} : ${label}` });
  return { subject: T(L, { fr: `Importation ${ref} — ${label}`, ar: `استيراد ${ref} — ${label}`, en: `Import ${ref} — ${label}`, es: `Importación ${ref} — ${label}` }), html };
}

// ── Suivi de dossier (achat véhicule / immobilier) — trilingue ─────
const DOSSIER_LABELS = {
  voiture: {
    REQUESTED: { fr: 'Demande reçue', ar: 'تم استلام الطلب', en: 'Request received' },
    RESERVED:  { fr: 'Véhicule réservé', ar: 'تم حجز السيارة', en: 'Vehicle reserved' },
    DOCUMENTS: { fr: 'Dossier & documents', ar: 'الملف والوثائق', en: 'Documents' },
    PAYMENT:   { fr: 'Paiement', ar: 'الدفع', en: 'Payment' },
    READY:     { fr: 'Prêt à récupérer', ar: 'جاهزة للاستلام', en: 'Ready for pick-up' },
    DELIVERED: { fr: 'Livré', ar: 'تم التسليم', en: 'Delivered' },
  },
  immo: {
    REQUESTED: { fr: 'Demande reçue', ar: 'تم استلام الطلب', en: 'Request received' },
    VISIT:     { fr: 'Visite programmée', ar: 'تمت برمجة الزيارة', en: 'Visit scheduled' },
    REVIEW:    { fr: 'Dossier en cours', ar: 'الملف قيد الدراسة', en: 'Under review' },
    CONTRACT:  { fr: 'Contrat', ar: 'العقد', en: 'Contract' },
    FINALIZED: { fr: 'Finalisé', ar: 'تم الإنهاء', en: 'Finalized' },
  },
  pack: {
    REQUESTED: { fr: 'Demande reçue', ar: 'تم استلام الطلب', en: 'Request received' },
    CONFIRMED: { fr: 'Pack confirmé', ar: 'تم تأكيد الباقة', en: 'Pack confirmed' },
    DEPOSIT:   { fr: 'Acompte versé', ar: 'تم دفع العربون', en: 'Deposit paid' },
    PREPARED:  { fr: 'Séjour préparé', ar: 'تم تحضير الإقامة', en: 'Stay prepared' },
    ONGOING:   { fr: 'Séjour en cours', ar: 'الإقامة جارية', en: 'Stay ongoing' },
    COMPLETED: { fr: 'Terminé', ar: 'منتهي', en: 'Completed' },
  },
  CANCELLED: { fr: 'Annulé', ar: 'ملغى', en: 'Cancelled' },
};

export function dossierStatusEmail(raw) {
  const { client_name, ref, kind = 'voiture', status, subject, lang = 'fr' } = clean(raw);
  const L = LG(lang);
  const set = DOSSIER_LABELS[kind] || DOSSIER_LABELS.voiture;
  const label = T(L, status === 'CANCELLED' ? DOSSIER_LABELS.CANCELLED : (set[status] || set.REQUESTED));
  const title = T(L, { fr: 'Mise à jour de votre dossier', ar: 'تحديث بخصوص ملفك', en: 'Update on your file' });
  const intro = T(L, {
    fr: `Votre dossier <b>${ref}</b>${subject ? ` (${subject})` : ''} a évolué :`,
    ar: `ملفك <b>${ref}</b>${subject ? ` (${subject})` : ''} تطوّر:`,
    en: `Your file <b>${ref}</b>${subject ? ` (${subject})` : ''} has progressed:`, es: `Su expediente <b>${ref}</b>${subject ? ` (${subject})` : ''} ha avanzado:`,
  });
  const cur = T(L, { fr: 'Statut actuel', ar: 'الحالة الحالية', en: 'Current status' });
  const cta = T(L, { fr: 'Suivre mon dossier', ar: 'تتبّع ملفي', en: 'Track my file' });
  const foot = T(L, {
    fr: 'Une question ? Répondez-nous sur WhatsApp. Merci de votre confiance 🙏',
    ar: 'هل لديك سؤال؟ راسلنا عبر واتساب. شكراً لثقتك 🙏',
    en: 'A question? Reply on WhatsApp. Thank you for your trust 🙏',
  });
  const html = wrap(title, `
    <p style="color:#555;font-size:14px;line-height:1.6">${T(L, LBL.hello)} ${client_name || ''},<br/>${intro}</p>
    <div style="margin:16px 0;padding:14px 18px;background:#faf6e8;border:1px solid #e9b94944;border-radius:10px;text-align:center">
      <span style="color:#7a5c00;font-size:12px;text-transform:uppercase;letter-spacing:1px">${cur}</span><br/>
      <span style="color:#111;font-size:20px;font-weight:800">${label}</span>
    </div>
    ${btn(`${SITE}/suivi-dossier/${ref}`, cta)}
    <p style="color:#777;font-size:13px;margin-top:14px">${foot}</p>
  `, { lang: L, preheader: `${cur} : ${label}` });
  return { subject: T(L, { fr: `Dossier ${ref} — ${label}`, ar: `ملف ${ref} — ${label}`, en: `File ${ref} — ${label}`, es: `Expediente ${ref} — ${label}` }), html };
}

// Relance automatique d'un lead (client intéressé qui n'a pas donné suite) — trilingue
export function leadFollowUpEmail(raw) {
  const { client_name, subject, lang = 'fr' } = clean(raw);
  const L = LG(lang);
  const title = T(L, { fr: 'Toujours intéressé ? 😊', ar: 'هل ما زلت مهتماً؟ 😊', en: 'Still interested? 😊' });
  const what = subject ? `<b>${subject}</b>` : T(L, { fr: 'ce qui vous intéressait', ar: 'ما كنت مهتماً به', en: 'what you were interested in' });
  const line = T(L, {
    fr: `Bonjour ${client_name || ''},<br/>Nous revenons vers vous au sujet de ${what}. Votre projet est-il toujours d'actualité ? Dites-nous vos dates ou vos questions : nous vérifions et nous vous répondons, sans engagement.`,
    ar: `مرحباً ${client_name || ''}،<br/>نعود إليك بخصوص ${what}. هل ما زال مشروعك قائماً؟ أخبرنا بالتواريخ أو بأسئلتك: نتحقق ونجيبك، دون أي التزام.`,
    en: `Hello ${client_name || ''},<br/>We're following up about ${what}. Is it still on your mind? Tell us your dates or questions: we'll check and reply, no commitment.`,
    es: `Hola ${client_name || ''}:<br/>Le escribimos de nuevo sobre ${what}. ¿Sigue adelante con su proyecto? Díganos sus fechas o sus preguntas: lo comprobamos y le respondemos, sin compromiso.`,
  });
  const cta = T(L, { fr: 'Nous contacter sur WhatsApp', ar: 'تواصل معنا عبر واتساب', en: 'Contact us on WhatsApp' });
  const html = wrap(title, `
    <p style="color:#555;font-size:14px;line-height:1.6">${line}</p>
    <p style="margin-top:16px"><a href="https://wa.me/${WA_NUM}" style="background:#25D366;color:#fff;text-decoration:none;padding:11px 20px;border-radius:8px;font-weight:700;font-size:14px;display:inline-block">💬 ${cta}</a></p>
  `, { lang: L, preheader: title });
  return { subject: T(L, { fr: 'Toujours intéressé ? — Fik Conciergerie', ar: 'هل ما زلت مهتماً؟ — Fik Conciergerie', en: 'Still interested? — Fik Conciergerie' }), html };
}

export function reviewRequestEmail(raw) {
  const b = clean(raw);
  const lang = LG(b.lang);
  const title = T(lang, { fr: "Comment s'est passée votre location ?", ar: 'كيف كانت تجربة إيجارك؟', en: 'How was your rental?' });
  const line = T(lang, {
    fr: "Merci d'avoir choisi Fik Conciergerie ! Un avis Google nous aide énormément — il prend 30 secondes.",
    ar: 'شكراً لاختيارك Fik Conciergerie! تقييمك على Google يساعدنا كثيراً — لا يستغرق سوى 30 ثانية.',
    en: 'Thank you for choosing Fik Conciergerie! A Google review helps us a lot — it takes 30 seconds.',
  });
  const cta = T(lang, { fr: '⭐ Laisser un avis Google', ar: '⭐ اترك تقييماً على Google', en: '⭐ Leave a Google review' });
  const html = wrap(title, `
    <p style="color:#555;font-size:14px;line-height:1.6">${T(lang, LBL.hello)} ${b.client_name},<br/>${line}</p>
    ${btn(REVIEW, cta)}
    <p style="margin-top:14px;font-size:12px;color:#999"><a href="${SITE}/avis/${b.booking_id}" style="color:#999">${SITE}/avis/${b.booking_id}</a></p>
  `, { lang });
  return { subject: T(lang, { fr: 'Votre avis compte — Fik Conciergerie', ar: 'رأيك يهمّنا — Fik Conciergerie', en: 'Your review matters — Fik Conciergerie' }), html };
}

/** E-mails du compte admin : lien de secours, code, changement fait. Renvoie [objet, html]. */
export function accountEmail(kind, { name, url, code, what, when, login } = {}) {
  const e = (x) => String(x ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const P = (t) => `<p style="color:#444;font-size:14px;line-height:1.6;margin:0 0 12px">${t}</p>`, hi = P(`Bonjour${name ? ` ${e(name)}` : ''},`);
  const not = `<p style="color:#888;font-size:12px;line-height:1.5;margin:18px 0 0">Vous n'avez rien demandé ? Ignorez cet e-mail : rien ne change sans vous.</p>`;
  if (kind === 'reset') return ['Votre lien pour changer de mot de passe', wrap('Choisir un nouveau mot de passe', `${hi}${P('Appuyez sur le bouton pour choisir un nouveau mot de passe pour l\'administration du site.')}${login ? P(`Votre nom d'utilisateur : <b>${e(login)}</b>`) : ''}${btn(e(url), 'Choisir un nouveau mot de passe')}${P('Ce lien marche une seule fois, pendant 1 heure environ.')}${not}`)];
  if (kind === 'code') return [`${code} : votre code de confirmation`, wrap('Confirmer cette adresse', `${hi}${P('Tapez ce code dans « Mon compte », sur l\'administration du site :')}<p style="font-size:32px;font-weight:800;letter-spacing:8px;color:#111;margin:6px 0 14px">${e(code)}</p>${P('Il est valable 20 minutes.')}${not}`)];
  if (kind === 'test') return ['Essai réussi : les e-mails du site arrivent', wrap('Tout fonctionne', P(`Cet e-mail vient de l'administration du site, le ${e(when)}. Le lien « Mot de passe oublié » arrivera de la même façon.`))];
  return ['Changement sur votre compte admin', wrap('Votre compte a changé', `${hi}${P(`${e(what)}<br>Le ${e(when)}.`)}${P(`Si ce n'est pas vous, changez votre mot de passe tout de suite : <a href="${SITE}/login">${SITE}/login</a>, puis « Mot de passe oublié ».`)}`)];
}
