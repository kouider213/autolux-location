// Bon de réservation PDF du client (/suivi/<id>). Français, anglais ou espagnol : la police du PDF n'a pas l'arabe → anglais dans ce cas.
import { rentalDays } from './date';
const X = {
  fr: { title: 'BON DE RÉSERVATION', ref: 'Référence', client: 'Client', car: 'Véhicule', out: 'Départ', back: 'Retour', days: 'Durée', day: 'jour(s)', pick: 'Prise', drop: 'Retour du véhicule', airport: 'Aéroport', agency: 'Agence', total: 'Total', paid: 'Déjà payé', due: 'Reste à payer', bring: 'À prendre avec vous : passeport et permis de conduire de chaque conducteur.', link: 'Suivi de votre réservation', ok: 'Réservation confirmée' },
  en: { title: 'BOOKING VOUCHER', ref: 'Reference', client: 'Client', car: 'Vehicle', out: 'Pick-up', back: 'Return', days: 'Duration', day: 'day(s)', pick: 'Pick-up place', drop: 'Return place', airport: 'Airport', agency: 'Agency', total: 'Total', paid: 'Already paid', due: 'Balance due', bring: 'Please bring: passport and driving licence of every driver.', link: 'Track your booking', ok: 'Booking confirmed' },
  es: { title: 'BONO DE RESERVA', ref: 'Referencia', client: 'Cliente', car: 'Vehículo', out: 'Recogida', back: 'Devolución', days: 'Duración', day: 'día(s)', pick: 'Lugar de recogida', drop: 'Lugar de devolución', airport: 'Aeropuerto', agency: 'Agencia', total: 'Total', paid: 'Ya pagado', due: 'Pendiente de pago', bring: 'Traiga: pasaporte y carné de conducir de cada conductor.', link: 'Siga su reserva', ok: 'Reserva confirmada' },
};
const dmy = (s) => String(s || '').slice(0, 10).split('-').reverse().join('/');
const latin = (s) => /^[\x20-\u024f’€]*$/.test(String(s || ''));
const amount = (n, cur) => `${Math.round(Number(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} ${cur === 'DZD' || cur === 'DA' ? 'DA' : 'EUR'}`;

export async function voucherPdf(b, payment, lang, link) {
  const { jsPDF } = await import('jspdf'), { default: autoTable } = await import('jspdf-autotable');
  const t = X[lang] || (lang === 'ar' ? X.en : X.fr), doc = new jsPDF(), w = doc.internal.pageSize.getWidth(), place = (k) => (k === 'airport' ? t.airport : t.agency);
  doc.setFillColor(14, 14, 14); doc.rect(0, 0, w, 44, 'F');
  doc.setTextColor(226, 182, 20); doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.text('FIK CONCIERGERIE', 14, 20);
  doc.setTextColor(255, 255, 255); doc.setFontSize(12); doc.text(t.title, 14, 32);
  doc.setFontSize(10); doc.setFont('helvetica', 'normal'); doc.text(`${t.ref} ${b.id.slice(0, 8).toUpperCase()}`, w - 14, 32, { align: 'right' });
  doc.setTextColor(22, 130, 80); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(t.ok, 14, 58);
  autoTable(doc, {
    startY: 64, theme: 'plain', styles: { fontSize: 11, cellPadding: 4, textColor: 25 }, columnStyles: { 0: { fontStyle: 'bold', cellWidth: 55, textColor: 110 } }, alternateRowStyles: { fillColor: [247, 245, 238] },
    body: [
      latin(b.client_name) && b.client_name && [t.client, b.client_name], b.cars?.name && [t.car, b.cars.name],
      [t.out, dmy(b.start_date)], [t.back, dmy(b.end_date)], [t.days, `${Number(b.nb_days) || rentalDays(b.start_date, b.end_date)} ${t.day}`],
      b.pickup && [t.pick, place(b.pickup)], b.dropoff && [t.drop, place(b.dropoff)],
      b.final_price > 0 && [t.total, amount(b.final_price, b.currency)],
      payment?.totalPaid > 0 && [t.paid, amount(payment.totalPaid, b.currency)], payment?.remaining > 0 && [t.due, amount(payment.remaining, b.currency)],
    ].filter(Boolean),
  });
  let y = doc.lastAutoTable.finalY + 14;
  doc.setTextColor(40, 40, 40); doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.text(doc.splitTextToSize(t.bring, w - 28), 14, y); y += 12;
  doc.setTextColor(150, 110, 0); doc.textWithLink(t.link, 14, y, { url: link });
  doc.setTextColor(120, 120, 120); doc.setFontSize(9); doc.text('fikconciergerie.com', w / 2, 285, { align: 'center' });
  return doc;
}
