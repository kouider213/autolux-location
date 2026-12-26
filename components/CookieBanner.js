import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cookie } from 'lucide-react';
import { useLang } from '../lib/i18n';

const CLARITY_ID = 'wzu6j89axc';

// Charge Microsoft Clarity (heatmaps/audience) — seulement après consentement (RGPD).
function loadClarity() {
  if (typeof window === 'undefined' || window.clarity || document.getElementById('clarity-tag')) return;
  (function (c, l, a, r, i) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
    const t = l.createElement(r); t.async = 1; t.id = 'clarity-tag'; t.src = 'https://www.clarity.ms/tag/' + i;
    const y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
  })(window, document, 'clarity', 'script', CLARITY_ID);
}

// Bandeau cookies RGPD : Accepter / Refuser + lien confidentialité. Analytics chargé uniquement si accepté.
export default function CookieBanner() {
  const { t, lang } = useLang();
  const ar = lang === 'ar';
  const [show, setShow] = useState(true);   // déjà dans la page reçue ; _document.js le cache (classe ck) si le choix est fait

  useEffect(() => {
    try {
      const choice = localStorage.getItem('cookie_consent');
      if (choice === 'accepted') loadClarity();      // déjà accepté → recharge l'analytics
      if (choice === 'accepted' || choice === 'declined') setShow(false);
    } catch {}
  }, []);

  const decide = (accepted) => {
    try { localStorage.setItem('cookie_consent', accepted ? 'accepted' : 'declined'); localStorage.setItem('cookie_ok', '1'); } catch {}
    if (accepted) loadClarity();
    setShow(false);
  };

  if (!show) return null;

  return (
    <div className={`ck-banner fixed z-[70] bottom-2 inset-x-2 sm:inset-x-auto sm:bottom-5 ${ar ? 'sm:right-5' : 'sm:left-5'} sm:max-w-[360px]`} dir={ar ? 'rtl' : 'ltr'}>
      <div className="bg-[#141414]/95 backdrop-blur-md border border-white/[0.1] rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.6)] px-3.5 py-3 sm:p-4">
        <p className="text-white/55 text-[11px] sm:text-xs leading-snug mb-2.5 flex gap-2">
          <Cookie size={14} className="text-gold-400 flex-shrink-0 mt-px" />
          <span>{t('cookie.text')}{' '}<Link href="/confidentialite" className="text-gold-400 underline hover:text-gold-300">{t('cookie.privacy')}</Link></span>
        </p>
        <div className="flex items-center gap-2">
          <button data-ck="declined" onClick={() => decide(false)} className="flex-1 border border-white/12 text-white/60 hover:text-white rounded-lg px-3 py-2.5 min-h-[40px] text-xs whitespace-nowrap">{t('cookie.refuse')}</button>
          <button data-ck="accepted" onClick={() => decide(true)} className="btn-gold flex-1 px-3 py-2 text-xs whitespace-nowrap justify-center rounded-lg">{t('cookie.accept')}</button>
        </div>
      </div>
    </div>
  );
}
