import { Heart } from 'lucide-react';
import { useFavorites } from '../lib/favorites';
import { useLang } from '../lib/i18n';
import { es } from '../lib/es';

/** Cœur « favori » des fiches (voiture, vente, bien, pack) : même liste que les cartes, visible dans /favoris. */
export default function FavButton({ id, type }) {
  const { lang } = useLang(), { isFav, toggle } = useFavorites(), on = isFav(id, type);
  const L = (fr, ar, en) => (lang === 'ar' ? ar : lang === 'en' ? en : es(lang, fr));
  return (
    <button type="button" onClick={() => toggle(id, type)} aria-pressed={on}
      className={`h-9 px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-semibold border transition-all ${on ? 'bg-red-500/15 border-red-400/50 text-red-300' : 'bg-white/[0.05] border-white/10 text-white/70 hover:text-white hover:bg-white/10'}`}>
      <Heart size={15} className={on ? 'fill-current' : ''} />{on ? L('Dans vos favoris', 'في المفضلة', 'Saved') : L('Ajouter aux favoris', 'أضف إلى المفضلة', 'Save')}
    </button>
  );
}
