// Désinscription newsletter. Le lien du mail ouvre une page avec un bouton (les antivirus ouvrent les liens tout seuls : ils désinscrivaient les gens) ;
// le bouton « Se désabonner » de Gmail ou d'Apple Mail marche en un clic. Lien signé ; les liens des anciens mails marchent encore, au ralenti.
import { supabaseAdmin } from '../../lib/supabase';
import { unsubSign } from '../../lib/email';
import { tooMany } from '../../lib/lookup';

const page = (title, body) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0e0e0e;color:#fff;font-family:system-ui,Segoe UI,Arial,sans-serif;text-align:center;padding:24px">
<div style="max-width:420px"><h1 style="font-size:22px;margin:0 0 12px">${title}</h1>${body}<p style="margin-top:24px"><a href="https://fikconciergerie.com" style="color:#e9b949;font-size:15px">Retour au site</a></p></div></body></html>`;
const P = (t) => `<p style="color:#aaa;font-size:15px;line-height:1.6;margin:0 0 18px">${t}</p>`;

export default async function handler(req, res) {
  const email = String(req.query.email || '').trim().toLowerCase().slice(0, 160), key = String(req.query.k || '');
  res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || (key && key !== unsubSign(email))) return res.status(400).send(page('Lien incomplet', P('Ouvrez le lien « Se désinscrire » du dernier e-mail reçu, ou écrivez-nous sur WhatsApp : nous vous retirons de la liste.')));
  if (req.method === 'POST') {
    if (!key && tooMany(req, 'desinscrire', 3, 60)) return res.status(429).send(page('Réessayez plus tard', P('Trop de demandes depuis cette connexion.')));   // anciens mails, sans signature
    const admin = supabaseAdmin(), { error } = admin ? await admin.from('newsletter_subscribers').update({ status: 'unsubscribed' }).eq('email', email) : { error: true };
    if (error) return res.status(503).send(page('Réessayez dans un instant', P('La désinscription n’a pas pu être enregistrée.')));
    return res.status(200).send(page('Vous êtes désinscrit', P('Vous ne recevrez plus nos e-mails.')));
  }
  return res.status(200).send(page('Se désinscrire', `${P('Vous ne recevrez plus nos offres par e-mail.')}<form method="post"><button style="background:#e9b949;color:#1a1500;border:0;border-radius:12px;font-size:16px;font-weight:700;padding:14px 26px;cursor:pointer">Confirmer</button></form>`));
}
