// 28/12 : tous les textes du site depuis Dzaryx (« change le titre de la page location »), même stockage que l'admin
// (« Textes du site » → content.i18n, « Contenu du site » → content.<clé>). Les autres langues sont écrites toutes seules.
import { requireAdmin } from '../../lib/adminAuth';
import { supabaseAdmin } from '../../lib/supabase';
import { FR_TEXTS } from '../../lib/i18n';
import ar from '../../lib/dict-ar';
import en from '../../lib/dict-en';
import { CONTENT_FIELDS } from '../../lib/content';
import { translateSmart } from '../../lib/groqTranslate';

const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2019]/g, "'").toLowerCase().replace(/\s+/g, ' ').trim();
const FIELDS = CONTENT_FIELDS.flatMap((g) => g.items.map((f) => ({ ...f, group: g.group })));

/** Texte actuel de chaque clé (celui que voit le visiteur), avec l'origine. */
function rows(content) {
  const ov = content?.i18n || {};
  return [
    ...Object.keys(FR_TEXTS).map((key) => ({ key, where: key.split('.')[0], fr: ov[key]?.fr || FR_TEXTS[key], ar: ov[key]?.ar || ar[key] || '', en: ov[key]?.en || en[key] || '', origin: FR_TEXTS[key], changed: !!ov[key] })),
    ...FIELDS.map((f) => { const o = content?.[f.key]; return f.type === 'image' ? { key: f.key, where: f.group, image: true, label: f.label, fr: typeof o === 'string' ? o : '', changed: !!o } : { key: f.key, where: f.group, label: f.label, fr: o?.fr || f.def || '', ar: o?.ar || '', en: o?.en || '', origin: f.def || '', changed: !!o?.fr }; }),
  ];
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST' });
  if (!(await requireAdmin(req, res))) return undefined;
  const db = supabaseAdmin();
  if (!db) return res.status(503).json({ error: 'base non configurée' });
  const read = async () => { const { data, error } = await db.from('site_settings').select('content').eq('id', 1).single(); if (error) throw new Error(error.message); return data.content || {}; };
  const b = req.body || {};
  try {
    let content = await read();
    if (b.q !== undefined) {
      const q = norm(b.q), words = q.split(' ').filter((w) => w.length > 2), all = rows(content);
      const score = (r) => { const t = norm(`${r.fr} ${r.origin || ''} ${r.label || ''} ${r.where} ${r.key} ${r.en}`) + ' ' + r.ar; return norm(r.fr) === q ? 100 : t.includes(q) ? 50 : words.length ? (words.filter((w) => t.includes(w)).length / words.length) * 20 : 0; };
      const hits = all.map((r) => [score(r), r]).filter(([s]) => s >= 10).sort((x, y) => y[0] - x[0]).slice(0, 12).map(([, r]) => r);
      return res.status(200).json({ hits, changed: all.filter((r) => r.changed).length });
    }
    const key = String(b.key || ''), field = FIELDS.find((f) => f.key === key), inDict = Object.hasOwn(FR_TEXTS, key);
    if (!field && !inDict) return res.status(404).json({ error: 'texte inconnu' });
    const before = rows(content).find((r) => r.key === key).fr;
    let value = null, missing = [];
    if (!b.reset) {
      const fr = String(b.fr || '').trim();
      if (!fr || fr.length > 3000) return res.status(400).json({ error: 'texte vide ou trop long' });
      if (field?.type === 'image') { if (!/^https:\/\//.test(fr)) return res.status(400).json({ error: 'adresse de photo attendue' }); value = fr; }
      else {
        value = { fr };
        await Promise.all(['ar', 'en', 'es'].map(async (l) => {
          const own = String(b[l] || '').trim(), out = own || String((await translateSmart([fr], l))?.[0] || '').trim();
          // Rendu tel quel = traducteur saturé (sauf un mot identique) : on ne range pas du français dans une autre langue
          if (own || (out && (out !== fr || (l !== 'ar' && !/\s/.test(fr))))) value[l] = out; else missing.push(l);
        }));
      }
    }
    content = await read();   // relu juste avant d'écrire : la traduction a pris du temps
    if (inDict) { const i18n = { ...(content.i18n || {}) }; if (value) i18n[key] = value; else delete i18n[key]; content = { ...content, i18n }; }
    else { content = { ...content }; if (value) content[key] = value; else delete content[key]; }
    const { error } = await db.from('site_settings').update({ content }).eq('id', 1);
    if (error) throw new Error(error.message);
    return res.status(200).json({ ok: true, key, before, value: value || rows(content).find((r) => r.key === key).fr, missing });
  } catch (e) { return res.status(500).json({ error: e.message }); }
}
