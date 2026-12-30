import { convert } from '../../lib/priceBoth';
import { readPriceBoth } from '../../lib/priceBothServer';
import { homeText, condIsOrigin, condLines, condOf, cleanRules, exceptionLines, ruleText } from '../../lib/rules';
import { supabase, supabaseAdmin } from '../../lib/supabase';
import { daysTxt, money, agencyFor, countryName, visibleCars } from '../../lib/agencies';
import { DEFAULT_SETTINGS, fixAddress, cleanPhones, phoneLabel } from '../../lib/settings';
import { DEFAULT_FAQ } from '../../lib/faq';

// Contexte LIVE pour le chatbot "Fik".
// Le backend du chatbot appelle cette URL pour avoir toutes les infos à jour
// (voitures, prix, vente, immo, conditions, FAQ, contact) sans copier-coller.
// GET /api/assistant-context            -> texte prêt pour le prompt (défaut)
// GET /api/assistant-context?format=json -> données structurées

const cur = (c) => (c === 'EUR' ? '€' : 'DA');

export default async function handler(req, res) {
  // CORS : le chatbot est sur un autre domaine (Railway)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'public, max-age=120'); // 2 min de cache
  if (req.method === 'OPTIONS') return res.status(200).end();

  const both = await Promise.resolve().then(() => { const a = supabaseAdmin(); return a && readPriceBoth(a); }).catch(() => null);   // annonces affichées aussi dans l'autre monnaie
  const alt = (id, n, c) => { const x = both?.rate && both.ids.includes(String(id)) ? convert(n, c, both.rate) : null; return x ? ` (affiché aussi environ ${x.n.toLocaleString('fr-FR')} ${cur(x.cur)})` : ''; };
  let settings = DEFAULT_SETTINGS, cars = [], sale = [], immo = [], conditions = null, faq = DEFAULT_FAQ;

  try {
    if (supabase) {
      const [s, c, v, p, cond, f] = await Promise.all([
        supabase.from('site_settings').select('*').eq('id', 1).single(),
        supabase.from('cars').select('id, name, resale_price, currency, category, seats, fuel, transmission, available').eq('available', true),
        supabase.from('vehicles_for_sale').select('id, brand, model, year, price, currency, fuel, mileage, status').neq('status', 'vendu'),
        supabase.from('properties').select('id, title, city, district, transaction, price, price_type, currency, bedrooms, surface, status').neq('status', 'vendu').neq('status', 'loue'),
        supabase.from('site_conditions').select('*').order('position', { ascending: true }),
        supabase.from('site_faq').select('*').order('position', { ascending: true }),
      ]);
      if (s.data) settings = fixAddress({ ...DEFAULT_SETTINGS, ...s.data });
      cars = c.data || [];
      sale = v.data || [];
      immo = p.data || [];
      if (cond.data && cond.data.length) {
        conditions = cond.data;
      }
      if (f.data && f.data.length) faq = f.data;
    }
  } catch { /* fallback defaults */ }

  const rules = cleanRules(settings.content?.rules, settings.content?.agencies, settings.content?.partner_rules, settings);
  cars = visibleCars(cars, rules).map(({ id, city_slug: _c, ...c }) => ({ ...c, ...(rules.agencies ? { ville: agencyFor(rules, id)?.city || 'Oran' } : {}) }));
  if (conditions) conditions = conditions.map(c => ({ ...c, text_fr: ruleText(c.text_fr, rules), text_ar: ruleText(c.text_ar, rules) }));
  const own = condOf(rules);
  const wa = (settings.whatsapp || '').replace(/\D/g, '');

  // ---- format JSON ----
  if (req.query.format === 'json') {
    return res.status(200).json({
      business: 'Fik Conciergerie', city: 'Oran, Algérie',
      whatsapp: wa, address: settings.address, maps: settings.maps_url,
      rental_rules: {
        caution: own.deposit ? money(own.deposit, own.cur) : false, acompte: own.advance ? daysTxt(own.advance) : 'aucun', km: own.km_day ? `${own.km_day} km par jour` : 'illimité (toute l\'Algérie)',
        assurance: own.insurance !== 'none', clim: true, age_min: rules.min_age, passeport_conserve: rules.passport, exceptions: exceptionLines(rules),
        livraison: ruleText('aéroport d\'Oran offerte ou retrait à l\'agence de Hay Badr', rules), ...(condIsOrigin(own) ? {} : { toutes: condLines(own) }),
      },
      cars, vehicles_for_sale: sale, properties: immo, conditions, faq,
    });
  }

  // ---- format texte (défaut, prêt pour le prompt LLM) ----
  const L = [];
  L.push('# CONTEXTE LIVE — FIK CONCIERGERIE (Oran, Algérie)');
  L.push('Source à jour. Ne jamais inventer de prix : si absent, dire "je confirme sur WhatsApp".');
  L.push('');
  L.push('## CONTACT');
  L.push(`- WhatsApp : ${wa || '(non défini)'} (tout passe par WhatsApp, pas de compte obligatoire)`);
  if (settings.address) L.push(`- Adresse : ${settings.address}`);
  if (settings.phone) L.push(`- Téléphone : ${settings.phone}`);
  cleanPhones(settings).forEach((p) => L.push(`- ${phoneLabel(p, 'fr')} : +${p.number}${p.wa ? ' (WhatsApp)' : ' (appel)'}`));
  L.push('');
  L.push('## LOCATION DE VOITURE — RÈGLES');
  if (exceptionLines(rules).length) L.push('- ATTENTION : certains véhicules ont leurs propres conditions (voir « Exception »). Pour ceux-là, donne LES LEURS, jamais les générales.');
  if (condIsOrigin(own)) {
    L.push('- Sans caution (aucun dépôt bloqué).');
    L.push('- Acompte de 3 jours pour bloquer un véhicule.');
    L.push('- Kilométrage illimité sur toute l\'Algérie.');
    L.push('- Assurance incluse, climatisation et chauffage inclus.');
  } else condLines(own).forEach(x => L.push(`- ${x}`));
  L.push(`- Âge minimum : ${rules.min_age} ans (exigence assurance, non négociable). Passeport ${rules.passport ? 'conservé pendant la location' : 'vérifié puis rendu'}.`);
  exceptionLines(rules).forEach(x => L.push(`- Exception : ${x}`));
  if (own.advance) L.push('- Annulation par le client : acompte remboursé s\'il annule au moins 3 jours avant le départ, non remboursé ensuite.');
  L.push('- Permis algérien : accepté, en cours de validité.');
  L.push('- Vente de la voiture d\'un client : la commission dépend de la voiture ; le montant exact est donné avant de commencer (ne jamais donner de chiffre).');
  L.push('- Prise et retour : agence de Hay Badr, rue Derbouz Draoua Houari (Oran), ou aéroport d\'Oran (le client donne son n° de vol : on suit le vol, en cas de retard on l\'attend). PAS de livraison à une adresse (hôtel, domicile) : le client vient à l\'agence ou choisit l\'aéroport.');
  (rules.agencies?.list || []).forEach(a => L.push(`- Autre ville : ${a.city} (${countryName(a, 'fr')}) — agence : ${a.address} ; aéroport : ${a.airport}. Une voiture se prend et se rend dans SA ville. Conditions : âge minimum ${a.min_age ?? rules.min_age} ans, passeport ${(a.passport ?? rules.passport) ? 'conservé' : 'vérifié puis rendu'}. ${condLines(condOf(rules, a)).join(' ')}`));
  L.push('- Option à cocher à l\'étape 2 de la réservation : siège bébé / enfant GRATUIT (âge de l\'enfant → coque, siège ou rehausseur, jusqu\'à 3). Prise/retour à l\'agence ou à l\'aéroport. On ne propose PAS de 2e conducteur, de Wi-Fi, de carte SIM ni de « rendre sans faire le plein » : si le client demande, réponds que ce n\'est pas proposé.');
  L.push('');

  if (cars.length) {
    L.push('## VÉHICULES EN LOCATION (le genre est écrit pour chacun)');
    cars.forEach(c => L.push(`- ${c.name}${c.ville ? ` (${c.ville})` : ''} — ${c.resale_price ? c.resale_price + ' ' + cur(c.currency) + '/jour' + alt(c.id, c.resale_price, c.currency) : 'prix sur demande'} · ${c.category || ''} ${c.seats ? c.seats + ' places' : ''} ${c.fuel || ''} ${c.transmission || ''}`.replace(/\s+/g, ' ').trim()));
    L.push('');
  }
  if (sale.length) {
    L.push('## VOITURES À VENDRE');
    sale.forEach(v => L.push(`- ${v.brand} ${v.model}${v.year ? ' (' + v.year + ')' : ''} — ${v.price ? v.price.toLocaleString('fr-FR') + ' ' + cur(v.currency) + alt(v.id, v.price, v.currency) : 'prix sur demande'} · ${v.fuel || ''} ${v.mileage != null ? v.mileage + ' km' : ''}`.replace(/\s+/g, ' ').trim()));
    L.push('');
  }
  if (immo.length) {
    L.push('## BIENS IMMOBILIERS');
    immo.forEach(p => L.push(`- ${p.title} — ${(p.transaction === 'vente' ? 'À vendre' : 'À louer')} ${p.price ? p.price.toLocaleString('fr-FR') + ' ' + cur(p.currency) + (p.transaction === 'vente' ? '' : p.price_type === 'jour' ? '/jour' : '/mois') + alt(p.id, p.price, p.currency) : 'prix sur demande'} · ${[p.district, p.city].filter(Boolean).join(', ')} ${p.bedrooms ? p.bedrooms + ' ch' : ''} ${p.surface ? p.surface + ' m²' : ''}`.replace(/\s+/g, ' ').trim()));
    L.push('');
  }

  L.push('## AUTRES SERVICES');
  L.push('- Commande/import de véhicule sur mesure (le client décrit, on trouve et on accompagne). Repères à confirmer au cas par cas : une voiture de moins de 3 ans s\'importe par un particulier résidant en Algérie, à SON nom, une fois tous les 3 ans ; essence, hybride ou électrique (pas diesel) ; 3 ans comptés jusqu\'à la déclaration en douane. Ne jamais annoncer un montant de douane ni une date : on fait un chiffrage écrit.');
  L.push('- Espace propriétaires : confier sa voiture/son bien, via WhatsApp.');
  L.push('');

  if (conditions) {
    const pick = (it) => it.text_fr || it.text_ar || '';
    const bySec = {};
    conditions.forEach(it => { (bySec[it.section] = bySec[it.section] || []).push(pick(it)); });
    const names = { intro: 'Général', rental: 'Location', sale: 'Vente', immo: 'Immobilier', owner: 'Propriétaires' };
    L.push('## CONDITIONS');
    Object.entries(bySec).forEach(([sec, items]) => {
      L.push(`### ${names[sec] || sec}`);
      items.filter(Boolean).forEach(t => L.push(`- ${t}`));
    });
    L.push('');
  }

  if (faq.length) {
    L.push('## FAQ');
    faq.forEach(f => {
      const q = f.question_fr || f.question_ar; const a = f.answer_fr || f.answer_ar;
      if (q) L.push(`Q: ${q}\nR: ${a || ''}`);
    });
  }

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  return res.status(200).send(homeText(L.join('\n'), rules.home));
}
