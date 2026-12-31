// Carte « C'est pour un proche ? » sous la simulation de réservation : envoie le lien de lib/shareSim.js.
import { useState } from 'react';
import { Check, Link2, MessageCircle, Share2, Users } from 'lucide-react';
import { simLink } from '../lib/shareSim';
import { daysTxt } from '../lib/agencies';
import { niceDate } from '../lib/date';

const TXT = {
  fr: { h: 'C\'est pour un proche ?', p: 'Envoyez-lui cette simulation. Il pourra changer la voiture ou les dates, ajouter ses options et envoyer la demande lui-même.', wa: 'Envoyer sur WhatsApp', copy: 'Copier le lien', ok: 'Lien copié', more: 'Partager autrement',
    msg: (c, a, b, d, t) => `J'ai préparé une location de voiture chez Fik Conciergerie :\n${c}\n${a} → ${b} (${d})\nTotal estimé : ${t}\n\nLes dates, la voiture et les options peuvent être changées ici, puis il suffit d'envoyer la demande :` },
  en: { h: 'Is it for someone else?', p: 'Send them this simulation. They can change the car or the dates, add their options and send the request themselves.', wa: 'Send on WhatsApp', copy: 'Copy link', ok: 'Link copied', more: 'Share another way',
    msg: (c, a, b, d, t) => `I prepared a car rental with Fik Conciergerie:\n${c}\n${a} → ${b} (${d})\nEstimated total: ${t}\n\nThe dates, the car and the options can be changed here, then just send the request:` },
  es: { h: '¿Es para otra persona?', p: 'Envíele esta simulación. Podrá cambiar el coche o las fechas, añadir sus opciones y enviar la solicitud.', wa: 'Enviar por WhatsApp', copy: 'Copiar el enlace', ok: 'Enlace copiado', more: 'Compartir de otra forma',
    msg: (c, a, b, d, t) => `He preparado un alquiler de coche con Fik Conciergerie:\n${c}\n${a} → ${b} (${d})\nTotal estimado: ${t}\n\nLas fechas, el coche y las opciones se pueden cambiar aquí; después basta con enviar la solicitud:` },
  ar: { h: 'الحجز لأحد الأقارب؟', p: 'أرسلوا له هذه المحاكاة. يمكنه تغيير السيارة أو التواريخ، وإضافة خياراته، ثم إرسال الطلب بنفسه.', wa: 'إرسال عبر واتساب', copy: 'نسخ الرابط', ok: 'تم نسخ الرابط', more: 'مشاركة بطريقة أخرى',
    msg: (c, a, b, d, t) => `حضّرت كراء سيارة لدى Fik Conciergerie:\n${c}\n${a} ← ${b} (${d})\nالمجموع التقديري: ${t}\n\nيمكن تغيير التواريخ والسيارة والخيارات هنا، ثم إرسال الطلب:` },
};

export default function ShareSim({ form, car, days, total, lang }) {
  const x = TXT[lang] || TXT.fr, l = TXT[lang] ? lang : 'fr', [copied, setCopied] = useState(false);
  const url = simLink(form, l), text = x.msg(car.name, niceDate(form.startDate, l), niceDate(form.endDate, l), daysTxt(days, l), total);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt(x.copy, url); }
  };
  const more = async () => { try { await navigator.share({ text, url }); } catch { /* fermé sans partager */ } };
  const btn = 'flex items-center justify-center gap-2 rounded-xl py-3 px-3 text-sm font-semibold transition-colors';
  return (
    <section className="rounded-2xl border border-gold-500/25 bg-gold-500/[0.05] p-5" aria-label={x.h}>
      <h2 className="flex items-center gap-2 text-white font-semibold text-base font-body"><Users size={17} className="text-gold-400" />{x.h}</h2>
      <p className="text-white/60 text-sm leading-relaxed mt-1.5 mb-4">{x.p}</p>
      <a href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${text}\n${url}`)}`} target="_blank" rel="noopener noreferrer" className={`${btn} bg-[#25D366] hover:bg-[#1ebe5a] text-[#062a14]`}><MessageCircle size={16} />{x.wa}</a>
      <div className="flex flex-wrap gap-2 mt-2">
        <button type="button" onClick={copy} aria-live="polite" className={`${btn} flex-1 border border-white/15 text-white/80 hover:border-gold-500/40`}>{copied ? <Check size={15} className="text-emerald-400" /> : <Link2 size={15} />}{copied ? x.ok : x.copy}</button>
        {typeof navigator !== 'undefined' && navigator.share && <button type="button" onClick={more} className={`${btn} flex-1 border border-white/15 text-white/80 hover:border-gold-500/40`}><Share2 size={15} />{x.more}</button>}
      </div>
    </section>
  );
}
