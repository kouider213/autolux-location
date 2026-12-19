// Espagnol (19/12) : les textes du site sont écrits en français, on lit leur traduction dans es-dict.js.
// Le dictionnaire n'est téléchargé que si le visiteur choisit l'espagnol. Texte inconnu = français (jamais de trou ni d'erreur).
let dict = null, pats = null;
export async function loadEs() {
  if (!dict) {
    const d = (await import('./es-dict')).default;
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    pats = Object.entries(d).filter(([k]) => /\{\d\}/.test(k))
      .map(([k, v]) => [new RegExp(`^${k.split(/\{\d\}/).map(esc).join('([\\s\\S]*?)')}$`), v]).sort((a, b) => b[0].source.length - a[0].source.length);
    dict = d;
  }
  return true;
}
const one = (s) => {
  if (Object.prototype.hasOwnProperty.call(dict, s)) return dict[s];
  for (const [re, v] of pats) { const m = re.exec(s); if (m) return v.replace(/\{(\d)\}/g, (_x, i) => { const g = m[Number(i) + 1] ?? ''; return Object.prototype.hasOwnProperty.call(dict, g) ? dict[g] : g; }); }
  return s;
};
/** es(lang, texte français) : le même texte, traduit si le visiteur lit en espagnol. Accepte aussi un objet de textes. */
export function es(lang, v) {
  if (lang !== 'es' || !dict || v == null) return v;
  if (typeof v === 'string') return one(v);
  if (Array.isArray(v)) return v.map((x) => es(lang, x));
  if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, es(lang, x)]));
  return v;
}
