import { OG_PAGES, pageShare } from '../lib/ogPages';
import { ruleText, siteRules } from '../lib/rules';
import '../styles/fonts.css';
import '../styles/globals.css';
import 'react-datepicker/dist/react-datepicker.css';
import dynamic from 'next/dynamic';
import Head from 'next/head';
import { useEffect } from 'react';
import { useRouter } from 'next/router';
import { trackPageView, trackEvent } from '../lib/tracker';
import { altsFor } from '../lib/langPages';
import { LangProvider, useLang } from '../lib/i18n';
import { es } from '../lib/es';
import { setTxOn } from '../lib/tx';
import AnnouncementBanner from '../components/AnnouncementBanner';
import CookieBanner from '../components/CookieBanner';
import FloatingWhatsApp from '../components/FloatingWhatsApp';
import Analytics from '../components/Analytics';

// Pages privées / sans intérêt pour Google : noindex (espace client, admin, suivis, 404)
const PRIVATE = /^\/(admin|login|reset-password|favoris|comparer|mes-reservations|suivi|suivi-sejour|suivi-dossier|suivi-import|partage|avis|sign|404)(\/|$)/;

// Re-réservation : nom, téléphone… sont dans l'adresse → jamais enregistrés dans les statistiques
const noPersonal = (url) => {
  const [p, q] = String(url).split('#')[0].split('?');
  if (!q) return p;
  const s = new URLSearchParams(q);
  ['name', 'phone', 'email', 'age', 'birth', 'passport'].forEach((k) => s.delete(k));
  return s.toString() ? `${p}?${s}` : p;
};

const Toaster = dynamic(() => import('react-hot-toast').then(mod => mod.Toaster), { ssr: false });

// Lien d'accès rapide au clavier, dans la langue du visiteur
function SkipText() {
  const { lang } = useLang();
  return lang === 'ar' ? 'انتقل إلى المحتوى' : lang === 'en' ? 'Skip to content' : es(lang, 'Aller au contenu');
}

export default function App({ Component, pageProps }) {
  const router = useRouter();
  setTxOn(!router.pathname.startsWith('/admin'));   // l'admin montre les textes d'origine
  const path = router.asPath.split(/[?#]/)[0].replace(/^\/(index)?$/, '');   // accueil : Next écrit « /index » à la construction
  const pageUrl = `https://fikconciergerie.com${path}`;
  // Voiture, pack ou véhicule qui n'existe plus : ne pas le laisser dans Google
  const noindex = PRIVATE.test(router.pathname) || ['car', 'pack', 'vehicle'].some((k) => pageProps[k] === null);
  const ag = pageProps.agencyId ? pageProps.rules?.agencies?.list.find((a) => a.id === pageProps.agencyId) : null;   // page d'une autre ville

  const alts = altsFor(path);   // la même page en arabe / anglais

  useEffect(() => {
    // Track initial page — chemin + paramètres (ex. /entreprises?ref=… des mails de démarchage Dzaryx)
    trackPageView(noPersonal(window.location.pathname + window.location.search));
    // Track on route change
    const handleRouteChange = (url) => trackPageView(noPersonal(url));
    router.events.on('routeChangeComplete', handleRouteChange);
    // Clic vers WhatsApp / téléphone = un client qui nous contacte : compté dans le parcours (rapport de 21h)
    const onClick = (e) => {
      const a = e.target && e.target.closest && e.target.closest('a[href]');
      const href = a ? a.getAttribute('href') || '' : '';
      if (/wa\.me|whatsapp\.com/i.test(href)) trackEvent('whatsapp_click', { page: window.location.pathname });
      else if (/^tel:/i.test(href)) trackEvent('phone_click', { page: window.location.pathname });
    };
    document.addEventListener('click', onClick, true);
    // Vrai humain : a fait défiler, touché ou tapé (les robots qui chargent la page ne le font pas) → 1 signal par visite
    let engaged = false;
    const onEngage = () => {
      if (engaged) return;
      engaged = true;
      trackEvent('engaged');
      ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(ev => window.removeEventListener(ev, onEngage, true));
    };
    ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, onEngage, { capture: true, passive: true }));
    return () => {
      ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(ev => window.removeEventListener(ev, onEngage, true));
      router.events.off('routeChangeComplete', handleRouteChange);
      document.removeEventListener('click', onClick, true);
    };
  }, []);

  // Chatbot retiré : le site présente déjà toutes les infos (location, vente,
  // immo, conditions, FAQ, contact WhatsApp). Plus de bulle d'assistance.
  // Si on veut le réactiver un jour : recharger le script du widget ici.
  useEffect(() => {
    // Filet de sécurité : tue tout résidu du vieux widget chatbot servi par un
    // HTML en cache (service worker). Retire TOUS les éléments + scripts "ibr-*".
    const kill = () => {
      document.querySelectorAll('[id^="ibr-"]').forEach((el) => el.remove());
      document.querySelectorAll('script[src*="widget.js"]').forEach((el) => el.remove());
    };
    kill();
    // Re-tente après hydratation au cas où un script async l'aurait ré-injecté.
    const t = setTimeout(kill, 800);
    return () => clearTimeout(t);
  }, [router.pathname]);

  const sharePath = (router.asPath || '/').split(/[?#]/)[0], share = ag ? null : pageShare(sharePath);   // 27/12 : chaque page a son propre aperçu quand on la partage
  const rules = siteRules(pageProps.rules?.cars ? pageProps.rules : undefined),   // pages importation : « rules » = règles de douane, pas les conditions de location
     G = (x) => (rules ? ruleText(x, rules, router.pathname === '/cars/[id]' ? pageProps.car?.id : null, ag) : x);   // conditions changées ou autre ville → les résumés Google suivent
    return (
          <>
            <Head>
              <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
              <meta name="theme-color" content="#080808" />
              <link rel="manifest" href="/manifest.json" />
              {/* Perf : pré-connexion aux hôtes d'images/API pour accélérer le LCP */}
              {process.env.NEXT_PUBLIC_SUPABASE_URL && <link rel="preconnect" href={process.env.NEXT_PUBLIC_SUPABASE_URL} crossOrigin="anonymous" />}
              <link rel="dns-prefetch" href="https://res.cloudinary.com" />
              {/* Favicon carré (Google exige carré) — logo Fik sur fond sombre */}
              <link rel="icon" href="/favicon.ico" sizes="48x48" />
              <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
              <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png" />
              <link rel="icon" type="image/png" sizes="256x256" href="/favicon.png" />
              <link rel="shortcut icon" href="/favicon.ico" />
              <link rel="apple-touch-icon" href="/icons/icon-192.png" />
              <meta name="apple-mobile-web-app-capable" content="yes" />
              <meta name="apple-mobile-web-app-status-bar-style" content="default" />
              {/* SEO de base */}
              <meta name="description" content={G("Conciergerie à Oran : location de voiture sans caution, vente de voitures, immobilier, importation et packs séjour. Une seule équipe, 7j/7.")} />
              <meta name="keywords" content="conciergerie Oran, conciergerie Algérie, location voiture Oran, vente voiture Oran, immobilier Oran, importation voiture Algérie, packs séjour Oran, conciergerie diaspora, Fik Conciergerie, services sur-mesure Oran" />
              <meta name="author" content="Fik Conciergerie" />
              <meta name="robots" content={noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'} key="robots" />
              <meta name="google-site-verification" content="L2kJSkOT3PzBoRuGg8ZnP0iLPZf1Qa-lxPMR2aiEMrk" />
              <link rel="canonical" href={pageUrl} key="canonical" />
              {/* hreflang : seulement les pages qui existent vraiment dans une autre langue (lib/langPages.js) */}
              {alts && Object.entries(alts).map(([l, h]) => <link key={l} rel="alternate" hrefLang={l} href={`https://fikconciergerie.com${h}`} />)}
              {alts && <link rel="alternate" hrefLang="x-default" href={`https://fikconciergerie.com${alts.fr}`} />}
              {/* Géolocalisation Oran (SEO local) */}
              <meta name="geo.region" content={ag ? ag.country : 'DZ-31'} />
              <meta name="geo.placename" content={ag ? ag.city : 'Oran'} />
              {!ag && <meta name="geo.position" content="35.6976;-0.6369" />}
              {!ag && <meta name="ICBM" content="35.6976, -0.6369" />}
              {/* Open Graph — partage WhatsApp/Facebook/Instagram */}
              <meta property="og:type"        content="website" />
              <meta property="og:site_name"   content="Fik Conciergerie" />
              <meta property="og:title" key="og-title" content={share ? `${OG_PAGES[sharePath][1]} | Fik Conciergerie` : 'Fik Conciergerie Oran — Voiture, Immobilier, Import & Séjour clé en main'} />
              <meta property="og:description" key="og-desc" content={share ? `${OG_PAGES[sharePath][2]}.` : G("Votre conciergerie premium à Oran : location & vente de voitures, immobilier, importation de véhicules, packs séjour et services sur-mesure. Sans caution, 7j/7.")} />
              <meta property="og:url"         content={pageUrl || 'https://fikconciergerie.com'} key="og-url" />
              <meta property="og:image"       content={share || 'https://fikconciergerie.com/api/og'} key="og-image" />
              <meta property="og:image:width"  content="1200" />
              <meta property="og:image:height" content="630" />
              <meta property="og:locale"      content={{ ar: 'ar_DZ', en: 'en_GB' }[pageProps.pageLang] || 'fr_FR'} />
              {/* Twitter Card */}
              <meta name="twitter:card"        content="summary_large_image" />
              <meta name="twitter:image"       content={share || 'https://fikconciergerie.com/api/og'} key="tw-image" />
              {/* JSON-LD entreprise : un SEUL bloc, dans _document.js (@id #organization) */}
              <title>Fik Conciergerie Oran — Voiture, Immobilier, Import & Séjour clé en main</title>
      </Head>
        <Analytics />
        <LangProvider pageLang={pageProps.pageLang} initialRules={rules} agencyId={pageProps.agencyId} carId={router.pathname === '/cars/[id]' ? pageProps.car?.id : undefined}>
          {!router.pathname.startsWith('/admin') && <AnnouncementBanner />}
          {router.pathname.startsWith('/admin') ? <Component {...pageProps} /> : <>
            <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[999] focus:bg-gold-500 focus:text-black focus:font-bold focus:rounded-xl focus:px-5 focus:py-3"><SkipText /></a>
            <main id="contenu"><Component {...pageProps} /></main>
          </>}
          {!/^\/(admin|login|reset-password)/.test(router.pathname) && <CookieBanner />}
          {!/^\/(admin|login|reset-password)/.test(router.pathname) && <FloatingWhatsApp />}
        </LangProvider>
        <Toaster
          position="top-right"
          toastOptions={{
                      style: {
                                    background: '#1e1e1e',
                                    color: '#f0f0f0',
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    fontFamily: 'DM Sans, sans-serif',
                      },
                      success: { iconTheme: { primary: '#e2b614', secondary: '#141414' } },
                      error: { iconTheme: { primary: '#ef4444', secondary: '#141414' } },
          }}
      />
  </>
  );
}