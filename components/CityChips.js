import { MapPin } from 'lucide-react';
import { cityName, countryName } from '../lib/agencies';

// Choix de la ville. Rien ne s'affiche tant qu'une seule ville est ouverte.
export default function CityChips({ cities, value, onChange, lang, all, count, className = '' }) {
  if (cities.length < 2) return null;
  const multi = new Set(cities.map((c) => c.country)).size > 1;
  return (
    <div className={`flex gap-2 ${cities.length > 5 ? 'overflow-x-auto no-scrollbar' : 'flex-wrap'} ${className}`} role="group" aria-label="Ville">
      {[...(all ? [{ id: '' }] : []), ...cities].map((c) => (
        <button key={c.id || 'all'} type="button" onClick={() => onChange(c.id)} aria-pressed={value === c.id}
          className={`flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold transition-colors ${
            value === c.id ? 'bg-gold-500 text-noir-950' : 'bg-white/[0.04] border border-white/[0.1] text-white/65 hover:text-white hover:border-gold-500/30'}`}>
          <MapPin size={13} />{c.id ? cityName(c, lang) : all}
          {multi && c.id && <span className={`text-xs font-medium ${value === c.id ? 'text-noir-950/60' : 'text-white/35'}`}>{countryName(c, lang)}</span>}
          {count && <span className={`text-xs tabular-nums ${value === c.id ? 'text-noir-950/60' : 'text-white/35'}`}>{count(c.id)}</span>}
        </button>
      ))}
    </div>
  );
}
