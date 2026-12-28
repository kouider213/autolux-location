// ============================================================
// HELPERS DATES — source unique de vérité
// Règle stricte : la DB stocke des chaînes 'YYYY-MM-DD' (type DATE),
// jamais d'objet Date sérialisé via toISOString().
// ============================================================

// Date -> 'YYYY-MM-DD' en heure locale (jamais UTC)
export const toYMD = (d) => {
  if (!d) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

// 'YYYY-MM-DD' -> Date (midi local pour éviter toute dérive UTC ±1 jour)
export const fromYMD = (ymd) => {
  if (!ymd) return null;
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
};

// Nombre de jours entre deux dates (accepte string YMD ou Date)
export const daysBetween = (start, end) => {
  if (!start || !end) return 0;
  const a = typeof start === 'string' ? fromYMD(start) : start;
  const b = typeof end === 'string' ? fromYMD(end) : end;
  const diff = Math.round((b - a) / 86400000);
  return diff > 0 ? diff : 0;
};

// Jours de location = blocs de 24 h (3→7 nov = 4 jours), minimum 1 (aller-retour le même jour).
// Même règle que Dzaryx (rentalDays côté backend) : plus jamais de « jours inclus » +1.
export const rentalDays = (start, end) => (start && end ? Math.max(1, daysBetween(start, end)) : 0);

// 'YYYY-MM-DD' -> « mardi 9 février 2027 » dans la langue du client (page, e-mail, WhatsApp, bon PDF)
export const niceDate = (ymd, lang = 'fr', weekday = 'long') => {
  const d = fromYMD(String(ymd || '').slice(0, 10));
  if (!d || isNaN(d)) return '';
  return d.toLocaleDateString({ ar: 'ar-DZ', en: 'en-GB', es: 'es-ES' }[lang] || 'fr-FR', { ...(weekday ? { weekday } : {}), day: 'numeric', month: 'long', year: 'numeric' }).replace(lang === 'fr' ? /(^|\s)1 (?=\p{L})/u : /$^/, '$11er ');
};

// Admin : « 31 déc. → 9 janv. 2027 » (l'année une seule fois quand c'est la même)
export const niceRange = (a, b) => {
  const x = fromYMD(String(a || '').slice(0, 10)), y = fromYMD(String(b || '').slice(0, 10));
  if (!x || !y || isNaN(x) || isNaN(y)) return [a, b].filter(Boolean).join(' → ');
  const o = { day: 'numeric', month: 'short' }, f = (d, yr) => d.toLocaleDateString('fr-FR', yr ? { ...o, year: 'numeric' } : o);
  return `${f(x, x.getFullYear() !== y.getFullYear())} → ${f(y, true)}`;
};
