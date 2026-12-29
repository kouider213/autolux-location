import Doc, { Html, Head, Main, NextScript } from 'next/document';
import { getSettings, phoneInfo } from '../lib/settings';
import { cleanRules, ruleText, streetOf } from '../lib/rules';
import { applyTx, pairsOf } from '../lib/tx';
import { FR_TEXTS } from '../lib/i18n';
import { hoursOf } from '../lib/hours';

const BASE = { tel: '+32466311469', email: 'contact@fikconciergerie.com', rules: null };
const ORIGINE = JSON.stringify(cleanRules());
let org = BASE, at = 0, busy = null;
async function read() {
  const s = await getSettings();
  if (!s.id) return org;   // réglages illisibles : on garde les derniers connus
  const wa = String(s.whatsapp || '').replace(/\D/g, ''), local = phoneInfo(s)?.tel, rules = cleanRules(s.content?.rules, s.content?.agencies, s.content?.partner_rules, s);
  org = { tel: local ? [local, `+${wa}`] : wa ? `+${wa}` : BASE.tel, email: s.email || BASE.email, rules: JSON.stringify(rules) === ORIGINE ? null : rules };
  globalThis.__FIK_RULES = org.rules || undefined;
  // 29/12 : textes et photos choisis depuis Dzaryx, connus dès le serveur (Google les lit, rien ne clignote)
  org.tx = pairsOf(s.content?.tx, org.rules ? (x) => ruleText(x, org.rules) : null); org.i18n = s.content?.i18n && Object.keys(s.content.i18n).length ? s.content.i18n : null;
  org.social = [s.instagram, s.facebook, s.tiktok].filter((u) => /^https?:\/\//.test(u || ''));
  globalThis.__FIK_TX = org.tx || undefined; globalThis.__FIK_I18N = org.i18n || undefined;
  at = Date.now();
  return org;
}
// 29/12 : une page refaite après un réglage changé relit TOUJOURS la base (la mémoire de 30 s lui redonnait l'ancien numéro, gardé ensuite 5 minutes).
// La mémoire ne sert qu'aux pages servies à chaque visite (fiche voiture…).
const loadOrg = (fresh) => (!fresh && Date.now() - at < 30_000 ? org : (busy ||= read().catch(() => org).finally(() => { busy = null; })));

export default function Document({ org: o = BASE, __NEXT_DATA__: nd }) {
  const lang = nd?.props?.pageProps?.pageLang || 'fr';
  return (
    <Html lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <Head>
        {o.rules && <script dangerouslySetInnerHTML={{ __html: `window.__FIK_RULES=${JSON.stringify(o.rules).replace(/</g, '\\u003c')}` }} />}
        {(o.tx || o.i18n) && <script dangerouslySetInnerHTML={{ __html: `window.__FIK_TX=${JSON.stringify(o.tx || null).replace(/</g, '\\u003c')};window.__FIK_I18N=${JSON.stringify(o.i18n || null).replace(/</g, '\\u003c')}` }} />}
        {/* Microsoft Clarity : chargé uniquement APRÈS consentement cookies (RGPD + perf) — voir components/CookieBanner.js */}
        {/* JSON-LD entreprise locale — identité Google + rich snippets */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': ['AutoRental', 'RealEstateAgent', 'LocalBusiness'],
          '@id': 'https://fikconciergerie.com/#organization',
          name: 'Fik Conciergerie',
          alternateName: ['FK Location', 'FK Location Oran', 'Fikconciergerie', 'Fik Conciergerie Oran'],
          description: applyTx(ruleText('Conciergerie premium à Oran : location et vente de véhicules, immobilier, packs séjour, importation de véhicules. Sans caution, 7j/7.', o.rules), o.tx),
          slogan: 'Conciergerie Premium à Oran',
          url: 'https://fikconciergerie.com',
          logo: 'https://fikconciergerie.com/logo.png',
          image: 'https://fikconciergerie.com/logo.png',
          telephone: o.tel,
          email: o.email,
          areaServed: [
            { '@type': 'City', name: 'Oran' },
            { '@type': 'Country', name: 'Algérie' },
          ],
          address: { '@type': 'PostalAddress', streetAddress: streetOf(o.rules), addressLocality: 'Oran', postalCode: '31300', addressRegion: 'Oran', addressCountry: 'DZ' },
          ...(o.rules?.home?.address ? {} : { geo: { '@type': 'GeoCoordinates', latitude: 35.6976, longitude: -0.6369 } }),
          knowsLanguage: ['fr', 'ar', 'en'],
          priceRange: '€€',
          openingHoursSpecification: {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
            ...hoursOf(o.i18n?.['ct.h1']?.fr || FR_TEXTS['ct.h1']),   // les mêmes heures que la page Contact
          },
          makesOffer: [
            { '@type': 'Offer', name: 'Location de voiture à Oran' },
            { '@type': 'Offer', name: 'Vente de voiture à Oran' },
            { '@type': 'Offer', name: 'Importation de véhicule' },
            { '@type': 'Offer', name: 'Immobilier à Oran (location & vente)' },
            { '@type': 'Offer', name: 'Packs séjour à Oran' },
          ],
          sameAs: [
            ...(o.social?.length ? o.social : ['https://www.instagram.com/fik_conciergerie', 'https://www.facebook.com/share/1KLWrMo7GW/', 'https://www.tiktok.com/@fik_conciergerie']),
            ...(o.rules?.home?.address ? [] : ['https://maps.app.goo.gl/RGrRY3mUDy8MfQNv5']),
          ],
        }) }} />
      </Head>
      <body>
        {/* Bandeau cookies : caché tout de suite si le choix est fait, et ses boutons répondent avant même la fin du chargement */}
        <script dangerouslySetInnerHTML={{ __html: "(function(d){function h(){d.documentElement.classList.add('ck')}try{if(/^(accepted|declined)$/.test(localStorage.getItem('cookie_consent')))h()}catch(e){}d.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-ck]');if(!b)return;try{localStorage.setItem('cookie_consent',b.getAttribute('data-ck'));localStorage.setItem('cookie_ok','1')}catch(x){}h()})})(document)" }} />
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}

Document.getInitialProps = async (ctx) => { const o = await loadOrg(!ctx.req || ctx.req.headers?.['x-prerender-revalidate']); return { ...(await Doc.getInitialProps(ctx)), org: o }; };
