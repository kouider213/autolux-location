// Aperçu de partage 1200 × 630 d'une voiture (?car=id) ou d'une page (?p=/cars). Textes lus en base ou dans lib/ogPages.js,
// jamais dans l'adresse : personne ne peut fabriquer une image FIK avec son propre texte. Jamais « disponible ».
import { isWater } from '../../lib/vehicleKinds';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createElement as h } from 'react';
import { supabase } from '../../lib/supabase';
import { getRules, ruleText } from '../../lib/rules';
import { visibleCars } from '../../lib/agencies';
import { PUBLIC_CAR } from '../../lib/publicCar';
import { OG_PAGES } from '../../lib/ogPages';

const file = (...p) => readFile(join(process.cwd(), ...p));
let kit;
const loadKit = () => (kit ||= Promise.all([file('assets', 'share', 'BodoniModa-700.ttf'), file('assets', 'share', 'Jost-400.ttf'), file('assets', 'share', 'Jost-600.ttf'), file('public', 'logo.png')])
  .then(([b, j, j6, logo]) => ({ logo: `data:image/png;base64,${logo.toString('base64')}`, fonts: [{ name: 'Bodoni', data: b, weight: 700 }, { name: 'Jost', data: j, weight: 400 }, { name: 'Jost', data: j6, weight: 600 }] }))
  .catch((e) => { kit = null; throw e; }));

const GOLD = '#e2b614', W = 1200, H = 630;
const box = (style, ...kids) => h('div', { style: { display: 'flex', ...style } }, ...kids);

function draw({ kicker, title, sub, price, chips, photo, logo }) {
  const size = title.length > 34 ? 52 : title.length > 22 ? 58 : title.length > 14 ? 74 : 86;
  return box({ width: W, height: H, background: '#0b0b0b', position: 'relative', fontFamily: 'Jost', color: '#fff' },
    h('img', { src: photo, width: 760, height: H, style: { position: 'absolute', right: 0, top: 0, width: 760, height: H } }),
    box({ position: 'absolute', left: 0, top: 0, width: W, height: H, background: 'linear-gradient(90deg, #0b0b0b 37%, rgba(11,11,11,0.82) 48%, rgba(11,11,11,0) 68%)' }),
    box({ position: 'absolute', left: 0, bottom: 0, width: W, height: 8, background: GOLD }),
    box({ position: 'absolute', left: 64, top: 48, bottom: 52, width: 600, flexDirection: 'column', justifyContent: 'space-between' },
      box({ alignItems: 'center' }, h('img', { src: logo, width: 45, height: 90, style: { width: 45, height: 90 } }), box({ marginLeft: 18, fontSize: 32, fontFamily: 'Bodoni' }, 'Fik Conciergerie')),
      box({ flexDirection: 'column' },
        box({ fontSize: 27, fontWeight: 600, color: GOLD }, kicker),
        box({ fontFamily: 'Bodoni', fontSize: size, lineHeight: 1.08, marginTop: 8, width: price ? 540 : 520 }, title),
        price ? box({ alignItems: 'flex-end', marginTop: 18 }, box({ fontSize: price[1] ? 66 : 44, fontWeight: 600, color: GOLD }, price[0]), price[1] ? box({ fontSize: 32, marginLeft: 12, marginBottom: 13, color: 'rgba(255,255,255,0.8)' }, price[1]) : null)
          : box({ fontSize: 30, lineHeight: 1.35, marginTop: 18, width: 500, color: 'rgba(255,255,255,0.82)' }, sub)),
      box({ fontSize: 26, color: 'rgba(255,255,255,0.82)' }, chips)));
}

export default async function handler(req, res) {
  try {
    const { ImageResponse } = await import('next/og'), sharp = (await import('sharp')).default, k = await loadKit();
    const rules = await getRules(supabase);
    let card, src;
    if (req.query.car) {
      const id = String(req.query.car);
      if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(404).end();
      const { data } = await supabase.from('cars').select(PUBLIC_CAR).eq('id', id).single();
      const car = data ? visibleCars([data], rules)[0] : null;
      if (!car) return res.redirect(302, '/api/og');
      const P = (s) => ruleText(s, rules, car.id), n = Number(car.resale_price);
      card = { kicker: P('Location à Oran'), title: car.name.replace(/\s+[—–-]\s+/g, ' '), price: n ? [`${n.toLocaleString('fr-FR').replace(/\s/g, ' ')} ${car.currency === 'EUR' ? '€' : 'DA'}`, 'par jour'] : ['Prix sur demande'],
        chips: [P('Sans caution'), !isWater(car) && P('Kilométrage illimité')].filter(Boolean).join('  ·  ') };
      if (car.image_url?.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/`)) { const r = await fetch(car.image_url, { signal: AbortSignal.timeout(8000) }); if (r.ok) src = Buffer.from(await r.arrayBuffer()); }
    } else {
      const p = OG_PAGES[String(req.query.p || '')];
      if (!p) return res.redirect(302, '/api/og');
      const en = String(req.query.p).startsWith('/en/');
      card = { kicker: p[0], title: p[1], sub: p[2], chips: en ? 'fikconciergerie.com' : `${ruleText('Sans caution', rules)}  ·  fikconciergerie.com` };
      if (!/^\/(cars|reservation|location|faq|conditions)/.test(String(req.query.p))) card.chips = 'fikconciergerie.com';   // « sans caution » = location de voiture seulement
    }
    const photo = await sharp(src || await file('public', 'hero-home.jpg')).rotate().resize(760, H, { fit: 'cover', position: src ? 'centre' : 'southeast' }).jpeg({ quality: 86 }).toBuffer();
    const png = Buffer.from(await new ImageResponse(draw({ ...card, logo: k.logo, photo: `data:image/jpeg;base64,${photo.toString('base64')}` }), { width: W, height: H, fonts: k.fonts }).arrayBuffer());
    const out = await sharp(png).jpeg({ quality: 82, mozjpeg: true }).toBuffer();   // WhatsApp n'affiche pas les images trop lourdes
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400');
    return res.status(200).send(out);
  } catch (e) {
    console.error('[share]', e.message);
    res.setHeader('Cache-Control', 'public, max-age=60');
    return res.redirect(302, '/api/og');
  }
}
