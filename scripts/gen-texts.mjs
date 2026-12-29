// Liste de TOUS les textes et photos écrits dans les pages du site → lib/textIndex.json (lu par pages/api/site-texts.js).
// Relancé à chaque mise en ligne (npm run build) : un nouveau texte est modifiable sans rien faire.
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
const { parse } = createRequire(import.meta.url)('next/dist/compiled/babel/parser');
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith('.js') ? [`${d}/${e.name}`] : []));
const files = [...walk('pages'), ...walk('components'), ...['importPages', 'carTypes', 'ogPages', 'email', 'clientSpace', 'voucher', 'equipList', 'vehicleKinds', 'carDescribe'].map((f) => `lib/${f}.js`)]
  .filter((f) => existsSync(f) && !/pages\/(admin|api)\/|Admin|login|reset-password/.test(f)).concat('pages/api/og.js');
const NOPROP = /^(className|style|d|href|src|id|key|name|type|rel|as|sizes|viewBox|fill|stroke|points|transform|target|role|property|charSet|media|mode|data-.*|on[A-Z].*)$/;
const css = /(?:^|\s)-?(?:[a-z]+:)*(?:text|bg|px|py|pt|pb|ps|pe|mt|mb|ms|me|w|h|flex|grid|gap|rounded|border|absolute|relative|fixed|inset|top|z|opacity|from|to|via|max|min|items|justify|font|leading|tracking|space|shadow|transition|duration|hover|col|row)-[\w[\]/.%#-]+/;
const code = /^[\w./:#?&=%@+,-]*$|^\s*[<{[]|=>|\bfunction\b|https?:\/\/\S+$|\bvar\(|rgba?\(|gradient|\d+px|^M\d|\(max-width|minmax/;
const human = (s) => s.length > 1 && s.length < 1500 && /[A-Za-zÀ-ÿ\u0600-\u06ff]{2}/.test(s) && !css.test(s);
const IMG = /^(?:\/|https:\/\/)[^\s"']+\.(?:jpe?g|png|webp|avif)(?:\?[^\s]*)?$|^https:\/\/images\.unsplash\.com\/\S+$/;
const out = new Map(); let page = '';
const add = (fr, ar, en, sure) => {
  fr = String(fr || '').replace(/\s*\n\s*/g, ' ').trim(); if (!fr) return;
  if (IMG.test(fr)) { put(`img|${fr}`, { fr, img: true }); return; }
  const l = /^(ar|en)\//.exec(page)?.[1];   // page écrite en arabe ou en anglais : son texte est à elle (l), pas une phrase française
  if (!human(fr) || (!sure && (code.test(fr) || !/\s|[À-ÿ]/.test(fr))) || (l !== 'ar' && /[\u0600-\u06ff]/.test(fr))) return;
  if (l) { if (l === 'ar' ? /[\u0600-\u06ff]/.test(fr) : !out.has(fr)) put(fr, { fr, l }); return; }
  put(fr, { fr, ...(ar && human(ar) ? { ar } : {}), ...(en && human(en) ? { en } : {}) });
};
const put = (k, v) => { const o = out.get(k) || { ...v, p: [] }; Object.assign(o, v); if (!o.p.includes(page)) o.p.push(page); out.set(k, o); };
const str = (n) => (n?.type === 'StringLiteral' ? n.value : n?.type === 'TemplateLiteral' && !n.expressions.length ? n.quasis[0].value.cooked : null);
const langs = (o) => { const r = {}; if (o?.type === 'ObjectExpression') for (const x of o.properties) { const k = x.key?.name || x.key?.value; if (['fr', 'ar', 'en', 'es'].includes(k)) r[k] = str(x.value); } return r; };
const order = (fn) => (fn.params || []).map((p) => (/^es/.test(p.name || '') ? 'es' : { e: 'en', a: 'ar' }[p.name?.[0]] || 'fr'));
for (const f of files) {
  page = f.replace(/^(pages|components|lib)\//, '').replace(/\.js$/, '');
  const ast = parse(readFileSync(f, 'utf8'), { sourceType: 'module', plugins: ['jsx'] }), L = {}, used = new Set();
  const visit = (n, fn, parent, prop) => { if (!n || typeof n.type !== 'string') return; if (fn(n, parent, prop) === false) return; for (const k of Object.keys(n)) { if (/^(loc|start|end|extra|leadingComments|trailingComments|innerComments|errors)$/.test(k)) continue; const v = n[k]; if (Array.isArray(v)) v.forEach((x) => visit(x, fn, n, k)); else if (v && typeof v === 'object') visit(v, fn, n, k); } };
  visit(ast.program, (n) => { if (n.type === 'VariableDeclarator' && /FunctionExpression/.test(n.init?.type || '')) { const o = order(n.init); if (o[0] === 'fr' && o.includes('en') && o.includes('ar')) L[n.id.name] = o; } });
  visit(ast.program, (n, parent, prop) => {
    if (n.type === 'ImportDeclaration') return false;
    if (n.type === 'JSXAttribute' && NOPROP.test(n.name.name || '') && !/^src$/.test(n.name.name || '')) return false;
    if (n.type === 'ObjectProperty' && prop === 'properties' && NOPROP.test(n.key?.name || '') && !/^(src|title|name)$/.test(n.key?.name || '')) return false;
    if (n.type === 'CallExpression' && L[n.callee?.name]) { const r = {}; L[n.callee.name].forEach((l, i) => { const v = str(n.arguments[i]); if (v != null) { r[l] = v; used.add(n.arguments[i]); } }); if (r.fr) add(r.fr, r.ar, r.en, true); }
    if (n.type === 'LogicalExpression' && n.right?.type === 'CallExpression' && n.right.callee.name === 'es' && n.left?.type === 'MemberExpression') { const r = langs(n.left.object), fr = str(n.right.arguments[1]); if (fr) { add(fr, r.ar, r.en, true); used.add(n.right.arguments[1]); } }
    if (n.type === 'ObjectExpression') { const r = langs(n); if (r.fr && (r.ar || r.en)) { add(r.fr, r.ar, r.en, true); n.properties.forEach((x) => used.add(x.value)); } else if (!r.fr && r.ar && r.en) n.properties.forEach((x) => used.add(x.value)); }
    // [français, arabe, anglais, espagnol] : une seule phrase, pas quatre
    if (n.type === 'ArrayExpression' && !/^(ar|en)\//.test(page)) { const v = n.elements.map(str), i = v.findIndex((x) => x && /[\u0600-\u06ff]/.test(x)); if (i > 0 && v[i - 1]) { add(v[i - 1], v[i], v[i + 1], true); n.elements.slice(i - 1).forEach((x) => used.add(x)); } }
    if (n.type === 'JSXText') add(n.value.replace(/&apos;|&#39;/g, "'").replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&'), null, null, true);
    if (n.type === 'StringLiteral' && !used.has(n) && !(parent.type === 'ObjectProperty' && prop === 'key') && !/^(Binary|Switch)/.test(parent.type)) add(n.value, null, null, parent.type === 'JSXAttribute');
    // fiche lue par les IA : une ligne = un texte (les liens restent au code)
    if (page === 'llms.txt' && n.type === 'TemplateLiteral' && !n.expressions.length) { n.quasis[0].value.cooked.split('\n').map((l) => l.replace(/^(?:- |> |#+ )/, '')).filter((l) => l.length > 11 && !/\]\(/.test(l)).forEach((l) => add(l, null, null, true)); return undefined; }
    if (n.type === 'TemplateLiteral' && !used.has(n)) { if (!n.expressions.length) add(n.quasis[0].value.cooked); else for (const q of n.quasis) { const s = (q.value.cooked || '').trim(); if (s.length >= 12) add(s); } }
    return undefined;
  });
}
// La même phrase déjà traduite à la main : ses versions arabe et anglaise suivent sur les pages /ar et /en (mots courts exclus)
const books = [];
const triple = (n) => { if (Array.isArray(n)) { n.forEach(triple); return; } if (!n || typeof n.type !== 'string') return; if (n.type === 'ArrayExpression') { const v = n.elements.map(str); if (v.length === 3 && v[0] && /[\u0600-\u06ff]/.test(v[1] || '')) books.push(v); } for (const k of Object.keys(n)) if (k !== 'loc') triple(n[k]); };
for (const d of ['auto-dict', 'long-dict', 'fetes']) triple(parse(readFileSync(`lib/${d}.js`, 'utf8'), { sourceType: 'module' }).program);
for (const [fr, ar, en] of books) {
  const x = out.get(fr); if (!x || x.img || /\{\d\}/.test(fr)) continue;
  if (!x.ar && ar?.length >= 8) x.ar = ar;
  if (!x.en && en?.length >= 12) x.en = en;
}
const list = [...out.values()].sort((a, b) => a.fr.localeCompare(b.fr));
writeFileSync('lib/textIndex.json', `[\n${list.map((x) => JSON.stringify(x)).join(',\n')}\n]\n`);
console.log(`textes modifiables : ${list.filter((x) => !x.img).length}, photos : ${list.filter((x) => x.img).length}`);
