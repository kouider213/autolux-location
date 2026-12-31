import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { useSettings, waLink } from '../lib/settings';

// Bouton WhatsApp flottant, présent sur toutes les pages (coin bas-droit).
export default function FloatingWhatsApp() {
  const settings = useSettings();
  // Téléphone : la bulle s'efface pendant qu'on descend (elle cachait le texte) et revient dès qu'on remonte ou qu'on s'arrête
  const [away, setAway] = useState(false);
  useEffect(() => {
    let y = window.scrollY, idle;
    const on = () => {
      const n = window.scrollY;
      if (Math.abs(n - y) < 12) return;
      setAway(n > y && n > 300 && window.innerWidth < 768); y = n;
      clearTimeout(idle); idle = setTimeout(() => setAway(false), 900);
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => { window.removeEventListener('scroll', on); clearTimeout(idle); };
  }, []);
  // Fiche voiture, bien, vente ou pack : barre « Réserver » collée en bas sur téléphone → on remonte le bouton au-dessus
  const path = useRouter().asPath || '';
  // Packs : barre « Votre pack » fixe sur téléphone (composeur)
  const lift = /^\/(cars|immo|vente-voitures|packs)\/[^/?]+/.test(path) || /^\/packs\/?(\?|#|$)/.test(path);
  // Réservation : barre d'action fixe jusqu'à 1024 px
  const liftRes = /^\/reservation/.test(path);
  const href = waLink(settings, 'Bonjour Fik Conciergerie, je vous contacte depuis votre site.');

  if (/^\/suivi(-sejour)?\//.test(path)) return null;   // la page a déjà son gros bouton WhatsApp, la bulle cachait les dates

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp"
      className={`fab-wa fixed z-[60] ${liftRes ? 'bottom-24 lg:bottom-6' : lift ? 'bottom-24 md:bottom-6' : 'bottom-5 md:bottom-6'} right-4 md:right-6 w-12 h-12 md:w-14 md:h-14 rounded-full bg-[#25D366] text-[#062a14] flex items-center justify-center shadow-[0_6px_24px_rgba(37,211,102,0.45)] hover:scale-105 active:scale-95 transition-all duration-300 ${away ? 'opacity-0 translate-y-6 pointer-events-none' : ''}`}
      style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}   // sous l'icône, la marge de l'iPhone déformait le rond
    >
      <span className="absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-40 animate-ping" style={{ animationIterationCount: 3 }} />
      <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" className="relative">
        <path d="M.057 24l1.687-6.163a11.867 11.867 0 0 1-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 0 1 8.413 3.488 11.82 11.82 0 0 1 3.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 0 1-5.688-1.448L.057 24zM6.597 20.13c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 0 0 1.51 5.26l-.999 3.648 3.978-1.715zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
      </svg>
    </a>
  );
}
