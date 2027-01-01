// Prochaines fêtes, calculées avec le calendrier musulman (Umm al-Qura) : jamais de date écrite à la main, valable chaque année.
// À un jour près : c'est la lune qui décide, d'où « vers le ».
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const NOMS = { '9-1': 'Début du Ramadan', '10-1': 'Aïd el-Fitr', '12-10': 'Aïd el-Adha' };
const RESTE = { '9-1': 27, '10-1': 3, '12-10': 4 };   // jours pendant lesquels la fête reste affichée

export function prochainesFetes(now = new Date(), combien = 3) {
  const f = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', day: 'numeric', timeZone: 'UTC' }), out = [];
  const jour0 = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  for (let i = -27; i < 760 && out.length < combien; i++) {
    const d = new Date(jour0 + i * 86400000), p = f.formatToParts(d), v = (t) => p.find((x) => x.type === t)?.value, k = `${v('month')}-${v('day')}`;
    if (!NOMS[k] || i < -RESTE[k]) continue;
    const j = d.getUTCDate();
    out.push({ annee: d.getUTCFullYear(), cle: k, jour: j, mois: d.getUTCMonth(), dans: i, texte: `${NOMS[k]} ${d.getUTCFullYear()} : vers le ${j === 1 ? '1er' : j} ${MOIS[d.getUTCMonth()]}` });
  }
  return out;
}

// Traductions de ces phrases pour tous les mois : [français, arabe, anglais, espagnol]
const M = {
  ar: ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
};
const T = [['Début du Ramadan', 'بداية رمضان', 'Start of Ramadan', 'Inicio del Ramadán'], ['Aïd el-Fitr', 'عيد الفطر', 'Eid al-Fitr', 'Eid al-Fitr'], ['Aïd el-Adha', 'عيد الأضحى', 'Eid al-Adha', 'Eid al-Adha']];
const lignes = T.flatMap(([fr, ar, en, es]) => MOIS.flatMap((m, i) => [['1er', '1'], ['{1}', '{1}']].map(([a, b]) =>
  [`${fr} {0} : vers le ${a} ${m}`, `${ar} {0}: حوالي ${b} ${M.ar[i]}`, `${en} {0}: around ${b} ${M.en[i]}`, `${es} {0}: hacia el ${b} de ${M.es[i]}`])));
export const FETES_AR_EN = lignes.map(([fr, ar, en]) => [fr, ar, en]);
export const FETES_ES = lignes.map(([fr, , , es]) => [fr, es]);

/** Bandeau de l'accueil (01/01/2027) : la prochaine fête, seulement dans les 75 jours avant (jamais après : `dans` > 0). */
export function feteProche(now = new Date()) {
  const f = prochainesFetes(now, 3).find((x) => x.dans > 0);
  return f && f.dans <= 75 ? { cle: f.cle, jour: f.jour, mois: f.mois, annee: f.annee } : null;
}
export function feteTexte(f, lang) {
  const i = Object.keys(NOMS).sort((a, b) => parseInt(a) - parseInt(b)).indexOf(f.cle), k = ['fr', 'ar', 'en', 'es'].indexOf(lang), m = { fr: MOIS, ...M }[lang]?.[f.mois], j = f.jour;
  return { fr: `${NOMS[f.cle]} : vers le ${j === 1 ? '1er' : j} ${m}`, ar: `${T[i][1]}: حوالي ${j} ${m}`, en: `${T[i][2]}: around ${j} ${m}`, es: `${T[i][3]}: hacia el ${j} de ${m}` }[k < 0 ? 'fr' : lang];
}
