// 29/12 (Kouider : « que rien ne soit écrit en dur, que je gère chaque chose via Dzaryx »).
// Remplace N'IMPORTE QUEL texte ou photo du site par celui choisi depuis Dzaryx ou l'admin, même s'il est écrit dans une page.
// Rangé dans site_settings.content.tx = { clé: { from:{fr,ar,en}, to:{fr,ar,en,es}, img?:true } }. Appliqué au moment d'afficher
// (jsx/jsx-runtime.js), sur le serveur comme dans le navigateur. Rien de saisi = aucun effet.
const plain = (s) => String(s).replace(/\u2019/g, "'");
/** content.tx → paires [avant, après]. extra(fr) : la même phrase quand les conditions l'ont changée. */
export function pairsOf(tx, extra) {
  const out = [], img = {}, tr = {};
  for (const r of Object.values(tx && typeof tx === 'object' ? tx : {})) {
    if (!r?.from?.fr || !r?.to?.fr) continue;
    if (r.img) { img[r.from.fr] = r.to.fr; continue; }
    tr[r.to.fr] = r.to;   // le texte choisi a déjà ses traductions : pas de traduction automatique
    for (const l of ['fr', 'ar', 'en']) {
      const a = r.from[l], b = r.to[l]; if (!a || !b || a === b) continue;
      out.push([a, b]); const x = extra?.(a); if (x && x !== a) out.push([x, b]);
    }
  }
  out.sort((x, y) => y[0].length - x[0].length);   // la phrase la plus longue d'abord
  return out.length || Object.keys(img).length ? { t: out, img, tr } : null;
}
let on = true;
/** L'admin montre toujours les textes d'origine. */
export const setTxOn = (v) => { on = v; };
export const currentTx = () => (on ? (typeof window === 'undefined' ? globalThis.__FIK_TX : window.__FIK_TX) || null : null);
export function applyTx(s, tx = currentTx()) {
  if (!tx || typeof s !== 'string' || s.length < 2) return s;
  const p = plain(s), whole = p.trim();
  for (const [a, b] of tx.t) {
    const from = plain(a);
    if (whole === from.trim()) return s.replace(/^(\s*)[\s\S]*?(\s*)$/, (_m, x, y) => x + b + y);
    // un mot court (« Voir ») ne se remplace que s'il est seul : jamais au milieu d'une autre phrase
    if (from.length >= 12 && p.includes(from) && !p.includes(plain(b))) return p.split(from).join(b);
  }
  return s;
}
export const applyImg = (s, tx = currentTx()) => (tx && typeof s === 'string' && tx.img[s]) || s;
const TEXT_PROPS = ['title', 'alt', 'placeholder', 'aria-label', 'content', 'label'];
/** Une balise (ou <T>) : ses textes et sa photo. Sans rien à changer, l'objet reçu est rendu tel quel. */
export function txProps(type, props) {
  const tx = currentTx();
  if (!tx || !props || (typeof type !== 'string' && !type?.fikText)) return props;
  let p = props; const set = (k, v) => { if (v !== props[k]) { if (p === props) p = { ...props }; p[k] = v; } };
  const c = props.children;
  if (type !== 'script' && type !== 'style') {
    if (typeof c === 'string') set('children', applyTx(c, tx));
    else if (Array.isArray(c) && c.some((x) => typeof x === 'string')) { const n = c.map((x) => (typeof x === 'string' ? applyTx(x, tx) : x)); if (n.some((x, i) => x !== c[i])) set('children', n); }
  }
  if (typeof type === 'string') {
    for (const k of TEXT_PROPS) if (typeof props[k] === 'string') set(k, applyTx(props[k], tx));
    if (typeof props.src === 'string') set('src', applyImg(props.src, tx));
  }
  return p;
}
