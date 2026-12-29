// Une seule règle pour « déjà payé » : le total noté sur la réservation (admin, app, Dzaryx). « Payée » = tout est payé.
// 29/12 : la page du client additionnait la liste des paiements, souvent vide : une location soldée affichait « reste à payer : tout ».
export function paidOf(b, payments = []) {
  const total = Number(b?.final_price) || 0;
  if (/^paid$/i.test(b?.payment_status || '') && total > 0) return total;
  if (b?.paid_amount != null) return Math.max(0, Number(b.paid_amount) || 0);
  return payments.filter((p) => p.status === 'confirmed').reduce((s, p) => s + Number(p.amount || 0), 0);
}
