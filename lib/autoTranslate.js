// Traduction automatique du contenu dynamique (descriptions, FAQ, conditions, annonces).
// Appelle le moteur backend /api/translate (Gemini + cache Redis). Cache aussi en
// localStorage côté navigateur → instantané au 2e affichage. Ne casse jamais : en cas
// d'échec, renvoie le texte original.
import { useState, useEffect } from 'react';
import { useLang } from './i18n';
import { currentTx } from './tx';

// Endpoint de traduction hébergé sur le site (autonome Groq → repli Railway).
const TRANSLATE_API = '/api/translate';

const mem = {}; // cache session
const AR_RE = /[\u0600-\u06FF]/;
const LS = 'tr2:';   // 27/12 : « tr: » contenait des phrases restées en français (traduction saturée) → jetées

function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { /* quota */ } }
let cleaned = false;
function dropOld() {
  if (cleaned) return; cleaned = true;
  try { for (const k of Object.keys(localStorage)) if (/^tr:(ar|en|es):/.test(k)) localStorage.removeItem(k); } catch { /* mémoire du navigateur fermée */ }
}

// ── 1. Traductions écrites à la main (auto-dict.js), chargées seulement si la page en a besoin ──
const plain = (s) => String(s).replace(/\u2019/g, "'").replace(/\s+/g, ' ').trim();
const dicts = {}, loading = {};   // 'arEn' : arabe et anglais ; 'es' : espagnol
const bookOf = (target) => target === 'es' ? 'es' : target === 'ar' || target === 'en' ? 'arEn' : null;
// long = la page a un texte de plusieurs lignes (page légale, description) : on ajoute long-dict.js à l'arabe et à l'anglais
async function loadDict(target, long) {
  await loadBook(target);
  const d = dicts.arEn;
  if (!long || bookOf(target) !== 'arEn' || !d || d.long) return;
  try {
    const m = await import('./long-dict');
    if (d.long) return;
    for (const [fr, ar, en] of m.default) {
      if (/\{\d\}/.test(fr)) d.pats.push([patOf(fr), { ar, en }, fr.length]);
      else { const old = d.exact.get(fr) || {}; d.exact.set(fr, { ar: old.ar || ar, en: old.en || en }); }
    }
    d.pats.sort((a, b) => b[2] - a[2]); d.long = true;
  } catch { /* réseau coupé : traduction automatique */ }
}
const patOf = (fr) => new RegExp(`^${fr.split(/\{\d\}/).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)')}$`);
function loadBook(target) {
  const b = bookOf(target);
  if (!b || dicts[b]) return Promise.resolve();
  loading[b] = loading[b] || (b === 'es' ? import('./es-auto') : import('./auto-dict')).then((m) => {
    const exact = new Map(), pats = [];
    for (const [fr, x, en] of m.default) {
      const v = b === 'es' ? { es: x } : { ar: x, en };
      if (/\{\d\}/.test(fr)) pats.push([patOf(fr), v, fr.length]);
      else exact.set(fr, v);
    }
    pats.sort((a, b2) => b2[2] - a[2]);
    dicts[b] = { exact, pats };
  }).catch(() => { loading[b] = null; });   // réseau coupé : traduction automatique, nouvel essai plus tard
  return loading[b];
}
// Noms de villes écrits en français dans les textes → dans la langue du visiteur
const CITY = {
  es: { Barcelone: 'Barcelona', Valence: 'Valencia', Malaga: 'Málaga', 'Séville': 'Sevilla', Murcie: 'Murcia', Grenade: 'Granada', 'Palma de Majorque': 'Palma de Mallorca', Saragosse: 'Zaragoza', Oran: 'Orán', Alger: 'Argel', Constantine: 'Constantina', Tlemcen: 'Tremecén' },
  en: { Barcelone: 'Barcelona', Valence: 'Valencia', 'Séville': 'Seville', Murcie: 'Murcia', Grenade: 'Granada', 'Palma de Majorque': 'Palma de Mallorca', Saragosse: 'Zaragoza', Alger: 'Algiers' },
  ar: { Alicante: 'أليكانتي', Barcelone: 'برشلونة', Madrid: 'مدريد', Valence: 'فالنسيا', Malaga: 'مالقة', 'Málaga': 'مالقة', 'Séville': 'إشبيلية', Murcie: 'مرسية', Grenade: 'غرناطة', 'Almería': 'ألمرية', Almeria: 'ألمرية', Oran: 'وهران', Alger: 'الجزائر العاصمة', Constantine: 'قسنطينة', Tlemcen: 'تلمسان', Mostaganem: 'مستغانم', Annaba: 'عنابة' },
};
// Mots français restés dans une adresse ou un contact
const WORDS = { es: ['teléfono', 'Argelia', 'teléfono en Argelia'], en: ['phone', 'Algeria', 'phone in Algeria'], ar: ['الهاتف', 'الجزائر', 'الهاتف في الجزائر'] };
function byHand(s, target) {
  const own = currentTx()?.tr?.[String(s).trim()]?.[target]; if (own) return own;
  const dict = dicts[bookOf(target)];
  if (!dict) return null;
  const k = plain(s), hit = dict.exact.get(k);
  if (hit?.[target]) return hit[target];
  for (const [re, v] of dict.pats) { const m = v[target] && re.exec(k); if (m) return v[target].replace(/\{(\d)\}/g, (_x, i) => { const w = m[Number(i) + 1] ?? ''; return CITY[target]?.[w] ?? w; }); }
  // Page légale : ligne par ligne, seulement si TOUTES les lignes sont connues (jamais une page à moitié traduite)
  if (s.includes('\n')) {
    const w = WORDS[target], own = (l) => (w ? (target === 'ar' ? l.replace(/\+\d[\d ]{7,}\d/g, '\u2066$&\u2069') : l).replace('téléphone en Algérie', w[2]).replace('téléphone', w[0]).replace(/Algérie/g, w[1]) : l);
    const out = s.split('\n').map((l) => { const [, p, x] = /^(\s*(?:#+|[-•])?\s*)(.*)$/.exec(l); if (!x || /^WhatsApp \+|^Fik Conciergerie — RC/.test(x)) return own(l); const t = byHand(x, target); return t == null ? null : p + own(t); });
    if (!out.includes(null)) return out.join('\n');
  }
  return null;
}

// ── 2. Le reste : traduction automatique, regroupée (une page = une ou deux demandes, plus quarante) ──
const queue = {};   // target → Map(texte → { p, done })
const MAX_TEXTS = 12, MAX_CHARS = 3000;
async function ask(list, target) {
  const r = await fetch(TRANSLATE_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texts: list, target }) });
  const d = await r.json();
  return Array.isArray(d.translations) && d.translations.length === list.length ? d.translations.map(String) : list;
}
async function flush(target) {
  const q = queue[target]; delete queue[target];
  const chunks = []; let cur = [], n = 0;
  for (const s of q.keys()) {
    if (cur.length && (cur.length >= MAX_TEXTS || n + s.length > MAX_CHARS)) { chunks.push(cur); cur = []; n = 0; }
    cur.push(s); n += s.length;
  }
  if (cur.length) chunks.push(cur);
  for (const list of chunks) {
    let out = list;
    try {
      out = await ask(list, target);
      // Service saturé = textes rendus tels quels : un seul nouvel essai, un peu plus tard
      if (list.length > 1 && out.every((x, i) => x === list[i])) { await new Promise((r) => setTimeout(r, 3000)); out = await ask(list, target); }
    } catch { /* hors ligne : on garde le français */ }
    list.forEach((s, i) => {
      // Jamais gardé si rien n'a été traduit : la page suivante réessaiera
      if (out[i] !== s) { mem[target + s] = out[i]; lsSet(LS + target + ':' + s, out[i]); }
      q.get(s).done(out[i]);
    });
  }
}
function queued(s, target) {
  if (!queue[target]) { queue[target] = new Map(); setTimeout(() => flush(target), 40); }
  const q = queue[target];
  if (!q.has(s)) { let done; const p = new Promise((r) => { done = r; }); q.set(s, { p, done }); }
  return q.get(s).p;
}

export async function translateMany(texts, target) {
  if (target === 'fr' || !Array.isArray(texts) || texts.length === 0) return texts;
  dropOld();
  await loadDict(target, texts.some((t) => String(t ?? '').includes('\n')));
  return Promise.all(texts.map((t) => {
    const s = String(t ?? '');
    if (!s.trim()) return t;
    if (target === 'ar' && AR_RE.test(s)) return s;   // déjà en arabe
    return byHand(s, target) ?? mem[target + s] ?? lsGet(LS + target + ':' + s) ?? queued(s, target);
  }));
}

// Traduit un texte VERS le français (pour l'admin : comprendre un message client en ar/en).
export async function translateToFR(text) {
  const s = String(text ?? '').trim();
  if (!s) return s;
  const ck = 'tr:fr:' + s;
  const cached = mem['fr' + s] ?? lsGet(ck);
  if (cached != null) return cached;
  try {
    const r = await fetch(TRANSLATE_API, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: [s], target: 'fr' }),
    });
    const d = await r.json();
    const out = Array.isArray(d.translations) && d.translations[0] ? d.translations[0] : s;
    mem['fr' + s] = out; lsSet(ck, out);
    return out;
  } catch { return s; }
}

// Composant : <T>texte français</T> → auto-traduit vers la langue courante.
// Pour tout texte d'interface écrit en dur. fr = inchangé. Mise en cache.
export function T({ children }) {
  const txt = typeof children === 'string' ? children : Array.isArray(children) ? children.join('') : '';
  const out = useTranslated(txt);
  return out;
}

T.fikText = true;   // ses enfants suivent les textes choisis depuis Dzaryx, puis sont traduits

// Hook : traduit une chaîne ou un tableau vers la langue courante (fr = inchangé).
export function useTranslated(input) {
  const { lang } = useLang();
  const isArr = Array.isArray(input);
  // Dictionnaire déjà chargé : la bonne langue tout de suite, sans passer par le français
  const now = lang !== 'fr' && typeof input === 'string' ? byHand(input, lang) : null;
  const [out, setOut] = useState(input);

  useEffect(() => {
    let alive = true;
    if (lang === 'fr' || input == null) { setOut(input); return; }
    const texts = isArr ? input : [input];
    translateMany(texts, lang).then(res => { if (alive) setOut(isArr ? res : res[0]); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, isArr ? input.join('') : input]);

  return now ?? out;
}
