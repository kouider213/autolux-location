// Le message WhatsApp qui correspond à l'étape de la réservation (admin). 28/12 : une demande EN ATTENTE partait avec un texte « Confirmation ».
import { clientLang } from './format';
import { niceDate } from './date';

const first = (n) => String(n || '').trim().split(/\s+/)[0] || '';
export function stageMsg(b) {
  const l = clientLang(b), n = first(b.client_name), car = b.cars?.name || '';
  const from = niceDate(b.start_date, l, false), to = niceDate(b.end_date, l, false);
  const T = {
    PENDING: {
      fr: `Bonjour ${n}, ici FIK Conciergerie 👋\nOn a bien reçu votre demande : ${car}, du ${from} au ${to}. On vérifie et on revient vers vous très vite.`,
      en: `Hello ${n}, this is FIK Conciergerie 👋\nWe received your request: ${car}, from ${from} to ${to}. We are checking and will get back to you shortly.`,
      es: `Hola ${n}, somos FIK Conciergerie 👋\nHemos recibido su solicitud: ${car}, del ${from} al ${to}. Lo comprobamos y le respondemos muy pronto.`,
      ar: `السلام عليكم ${n}، معك FIK Conciergerie 👋\nوصلنا طلبك: ${car}، من ${from} إلى ${to}. نتحقق ونعود إليك في أقرب وقت.`,
    },
    REJECTED: {
      fr: `Bonjour ${n}, merci pour votre demande. Malheureusement, on ne peut pas vous proposer ${car || 'cette voiture'} du ${from} au ${to}. Vos dates peuvent bouger un peu, ou un autre modèle vous irait ?`,
      en: `Hello ${n}, thank you for your request. Unfortunately we cannot offer ${car || 'this car'} from ${from} to ${to}. Are your dates flexible, or would another model suit you?`,
      es: `Hola ${n}, gracias por su solicitud. Lamentablemente no podemos ofrecerle ${car || 'este coche'} del ${from} al ${to}. ¿Sus fechas son flexibles, o le serviría otro modelo?`,
      ar: `السلام عليكم ${n}، شكراً على طلبك. للأسف لا يمكننا توفير ${car || 'هذه السيارة'} من ${from} إلى ${to}. هل يمكن تغيير التواريخ قليلاً، أو يناسبك موديل آخر؟`,
    },
    ACTIVE: {
      fr: `Bonjour ${n}, tout se passe bien avec la voiture${car ? ` (${car})` : ''} ? Le retour est prévu le ${to}. S'il vous faut quelque chose, écrivez-nous ici.`,
      en: `Hello ${n}, is everything going well with the car${car ? ` (${car})` : ''}? The return is planned on ${to}. If you need anything, write to us here.`,
      es: `Hola ${n}, ¿todo va bien con el coche${car ? ` (${car})` : ''}? La devolución está prevista el ${to}. Si necesita algo, escríbanos aquí.`,
      ar: `السلام عليكم ${n}، هل كل شيء على ما يرام مع ${car || 'السيارة'}؟ موعد الإرجاع يوم ${to}. إذا احتجت أي شيء راسلنا هنا.`,
    },
    COMPLETED: {
      fr: `Bonjour ${n}, merci d'avoir choisi FIK Conciergerie. Tout s'est bien passé ? Votre avis aide beaucoup les prochains clients : https://fikconciergerie.com/reviews`,
      en: `Hello ${n}, thank you for choosing FIK Conciergerie. Did everything go well? Your review really helps other customers: https://fikconciergerie.com/reviews`,
      es: `Hola ${n}, gracias por elegir FIK Conciergerie. ¿Todo ha ido bien? Su opinión ayuda mucho a otros clientes: https://fikconciergerie.com/reviews`,
      ar: `السلام عليكم ${n}، شكراً لاختياركم FIK Conciergerie. هل كان كل شيء جيداً؟ رأيك يساعد الزبائن القادمين: https://fikconciergerie.com/reviews`,
    },
  }[b.status];
  return T ? T[l] || T.fr : null;   // null = réservation acceptée : le message de confirmation complet (lib/confirmMsg.js)
}
