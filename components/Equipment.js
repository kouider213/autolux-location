// 29/12 : options cochées dans Dzaryx (app ou message), rangées dans site_settings.content.equip = { id: [clés] }. Rien de coché = rien d'affiché.
import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useSettings } from '../lib/settings';

const TITLE = { fr: 'Options', en: 'Features', es: 'Equipamiento', ar: 'المميزات' };
const MORE = { fr: (n) => `Voir les ${n} options`, en: (n) => `See all ${n} features`, es: (n) => `Ver las ${n} opciones`, ar: (n) => `عرض كل المميزات (${n})` };
export default function Equipment({ id, lang }) {
  const raw = useSettings().content?.equip?.[id], keys = Array.isArray(raw) ? raw : [];
  const [list, setList] = useState(null), [all, setAll] = useState(false), has = keys.length > 0;
  useEffect(() => { if (has) import('../lib/equipList').then((m) => setList(m.EQUIP), () => {}); }, [has]);   // la liste n'est chargée que si elle sert
  if (!has || !list) return null;
  const i = { en: 1, es: 2, ar: 3 }[lang] || 0, l = keys.map((k) => [k, list[k]?.[i]]).filter((x) => x[1]), L = TITLE[lang] ? lang : 'fr';
  if (!l.length) return null;
  return (
    <section data-equip="" className="bg-[#141414] border border-white/[0.06] rounded-xl p-5">
      <h2 className="text-gold-500 font-semibold text-sm mb-3 font-body tracking-wide uppercase">{TITLE[L]}</h2>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5">
        {(all ? l : l.slice(0, 10)).map(([k, t]) => (
          <li key={k} className="flex items-start gap-2.5 text-white/70 text-sm font-body leading-snug"><Check size={15} className="text-gold-500 flex-shrink-0 mt-0.5" aria-hidden="true" /><span>{t}</span></li>
        ))}
      </ul>
      {l.length > 10 && !all && <button type="button" onClick={() => setAll(true)} className="mt-3 min-h-[44px] text-gold-400 hover:text-gold-300 text-sm font-semibold font-body">{MORE[L](l.length)}</button>}
    </section>
  );
}
