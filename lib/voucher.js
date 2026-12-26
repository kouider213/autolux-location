// Bon de réservation PDF du client (/suivi/<id>). Français, anglais ou espagnol : la police du PDF n'a pas l'arabe → anglais dans ce cas.
import { niceDate, rentalDays } from './date';
import { phoneShow } from './agencies';
const X = {
  fr: { title: 'BON DE RÉSERVATION', ref: 'Référence', client: 'Client', car: 'Véhicule', out: 'Départ', back: 'Retour', days: 'Durée', day: ['jour', 'jours'], pick: 'Prise', drop: 'Retour du véhicule', airport: 'Aéroport', agency: 'Agence', total: 'Total', paid: 'Déjà payé', due: 'Reste à payer', bring: 'À prendre avec vous : passeport et permis de conduire de chaque conducteur.', link: 'Suivi de votre réservation', ok: 'Réservation confirmée', trip: 'Votre location', pay: 'Paiement', terms: 'Conditions', help: 'Nous contacter', keep: ' Le passeport est gardé pendant la location.' },
  en: { title: 'BOOKING VOUCHER', ref: 'Reference', client: 'Client', car: 'Vehicle', out: 'Pick-up', back: 'Return', days: 'Duration', day: ['day', 'days'], pick: 'Pick-up place', drop: 'Return place', airport: 'Airport', agency: 'Agency', total: 'Total', paid: 'Already paid', due: 'Balance due', bring: 'Please bring: passport and driving licence of every driver.', link: 'Track your booking', ok: 'Booking confirmed', trip: 'Your rental', pay: 'Payment', terms: 'Terms', help: 'Contact us', keep: ' The passport is kept during the rental.' },
  es: { title: 'BONO DE RESERVA', ref: 'Referencia', client: 'Cliente', car: 'Vehículo', out: 'Recogida', back: 'Devolución', days: 'Duración', day: ['día', 'días'], pick: 'Lugar de recogida', drop: 'Lugar de devolución', airport: 'Aeropuerto', agency: 'Agencia', total: 'Total', paid: 'Ya pagado', due: 'Pendiente de pago', bring: 'Traiga: pasaporte y carné de conducir de cada conductor.', link: 'Siga su reserva', ok: 'Reserva confirmada', trip: 'Su alquiler', pay: 'Pago', terms: 'Condiciones', help: 'Contacto', keep: ' El pasaporte se conserva durante el alquiler.' },
};
const latin = (s) => /^[\x20-\u024f’€]*$/.test(String(s || ''));
const amount = (n, cur) => `${Math.round(Number(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${cur === 'DZD' || cur === 'DA' ? 'DA' : 'EUR'}`;

// La police du PDF n'a ni « € » ni les espaces fines
const clean = (s) => String(s || '').replace(/€/g, 'EUR').replace(/[\u202f\u00a0]/g, ' ').replace(/’/g, "'");
const logoData = () => fetch('/logo.png').then((r) => (r.ok ? r.blob() : null)).then((b) => b && new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => ok(null); f.readAsDataURL(b); })).catch(() => null);

export async function voucherPdf(b, payment, lang, link, { settings = {}, whatsapp = '', terms = [], keeps = false } = {}) {
  const [{ jsPDF }, { default: autoTable }, logo] = await Promise.all([import('jspdf'), import('jspdf-autotable'), logoData()]);
  const L = X[lang] ? lang : lang === 'ar' ? 'en' : 'fr', t = X[L], doc = new jsPDF(), w = doc.internal.pageSize.getWidth(), M = 16;
  const place = (k) => (k === 'airport' ? t.airport : t.agency), n = Number(b.nb_days) || rentalDays(b.start_date, b.end_date), up = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  doc.setProperties({ title: `${t.title} ${b.id.slice(0, 8).toUpperCase()}`, author: 'Fik Conciergerie' });
  // En-tête
  doc.setFillColor(14, 14, 14); doc.rect(0, 0, w, 40, 'F'); doc.setFillColor(226, 182, 20); doc.rect(0, 40, w, 1.2, 'F');
  if (logo) { try { doc.addImage(logo, 'PNG', M, 7, 13, 26); } catch { /* le bon reste valable sans logo */ } }
  const x = logo ? M + 19 : M;
  doc.setTextColor(226, 182, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(18); doc.text('FIK CONCIERGERIE', x, 19);
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text(t.title, x, 27);
  doc.setTextColor(190, 190, 190); doc.setFontSize(9); doc.text(t.ref, w - M, 17, { align: 'right' });
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text(b.id.slice(0, 8).toUpperCase(), w - M, 25, { align: 'right' });
  // Statut + voiture
  let y = 54;
  doc.setTextColor(22, 130, 80); doc.setFontSize(10); doc.text(t.ok, M, y); y += 8;
  doc.setTextColor(20, 20, 20); doc.setFontSize(18); doc.text(clean(b.cars?.name || t.trip), M, y); y += 6;
  const block = (title, body) => {
    if (!body.length) return;
    y += 6; doc.setTextColor(150, 110, 0); doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text(title.toUpperCase(), M, y);
    autoTable(doc, { startY: y + 2, margin: { left: M, right: M }, theme: 'plain', body: body.map(([k, v]) => [k, clean(v)]),
      styles: { fontSize: 10.5, cellPadding: { top: 2.6, bottom: 2.6, left: 0, right: 0 }, textColor: 25, lineColor: [228, 224, 212], lineWidth: { bottom: 0.2 } }, columnStyles: { 0: { cellWidth: 58, textColor: 105 }, 1: { fontStyle: 'bold' } } });
    y = doc.lastAutoTable.finalY + 4;
  };
  block(t.trip, [
    b.client_name && latin(b.client_name) && [t.client, b.client_name],
    [t.out, up(niceDate(b.start_date, L))], [t.back, up(niceDate(b.end_date, L))], [t.days, `${n} ${t.day[n > 1 ? 1 : 0]}`],
    b.pickup && [t.pick, place(b.pickup)], b.dropoff && [t.drop, place(b.dropoff)],
  ].filter(Boolean));
  block(t.pay, [
    b.final_price > 0 && [t.total, amount(b.final_price, b.currency)],
    payment?.totalPaid > 0 && [t.paid, amount(payment.totalPaid, b.currency)], payment?.totalPaid > 0 && payment?.remaining > 0 && [t.due, amount(payment.remaining, b.currency)],
  ].filter(Boolean));
  const list = (title, items) => {
    if (!items.length) return;
    y += 6; doc.setTextColor(150, 110, 0); doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.text(title.toUpperCase(), M, y); y += 6;
    doc.setTextColor(55, 55, 55); doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
    for (const it of items) { const l = doc.splitTextToSize(clean(it), w - 2 * M); doc.text(l, M, y); y += l.length * 4.6 + 0.8; }
  };
  list(t.terms, [...terms.filter((s) => s && latin(clean(s))), t.bring + (keeps ? t.keep : '')]);
  // Pied de page : comment nous joindre
  const H = doc.internal.pageSize.getHeight(); if (y > H - 38) doc.addPage();
  doc.setFillColor(247, 245, 238); doc.rect(0, H - 30, w, 30, 'F');
  doc.setTextColor(20, 20, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); doc.text(t.help, M, H - 21);
  doc.setFont('helvetica', 'normal'); doc.setTextColor(70, 70, 70);
  doc.text([whatsapp && `WhatsApp ${clean(phoneShow(String(whatsapp)))}`, settings.email].filter(Boolean).join('   |   '), M, H - 15);
  if (settings.address && latin(clean(settings.address))) doc.text(clean(settings.address), M, H - 9);
  doc.setTextColor(150, 110, 0); doc.setFont('helvetica', 'bold'); doc.textWithLink(t.link, w - M - doc.getTextWidth(t.link), H - 21, { url: link });
  return doc;
}
