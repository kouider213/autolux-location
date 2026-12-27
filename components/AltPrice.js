// Le deuxième prix (euros ou dinars), sous le vrai. N'affiche rien si Kouider ne l'a pas demandé pour cette annonce.
import { usePriceBoth } from '../lib/priceBoth';

export default function AltPrice({ id, amount, currency, suffix, className = 'block text-white/65 text-sm font-medium mt-1.5' }) {
  const txt = usePriceBoth()(id, amount, currency);
  return txt ? <span className={`font-body tabular-nums whitespace-nowrap ${className}`}><bdi dir="ltr">{txt}</bdi>{suffix ? ` ${suffix}` : ''}</span> : null;
}
