// 29/12 : la fiche Google disait « 24h/24 » alors que la page Contact dit « 07h00 – 23h00 ». Une seule source : le texte affiché.
/** « Agence, tous les jours : 07h00 – 23h00 » → { opens: '07:00', closes: '23:00' }. Illisible = toute la journée, comme avant. */
export function hoursOf(text) {
  const t = String(text || ''), h = [...t.matchAll(/(\d{1,2})\s*[h:]\s*(\d{2})?/gi)].map((m) => [Number(m[1]), Number(m[2] || 0)]);
  if (/24\s*h?\s*[/\\]\s*(24|7)/i.test(t) || h.length < 2 || h.slice(0, 2).some(([a, b]) => a > 24 || b > 59)) return { opens: '00:00', closes: '23:59' };
  const f = ([a, b]) => (a === 24 ? '23:59' : `${String(a).padStart(2, '0')}:${String(b).padStart(2, '0')}`);
  return { opens: f(h[0]), closes: f(h[1]) };
}
