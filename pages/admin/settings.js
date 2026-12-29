import Head from 'next/head';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Settings as SettingsIcon, MessageCircle, Mail, Phone, MapPin, Instagram, Music2, Facebook, Percent, Save, Megaphone, ImageIcon, Loader2, CarFront } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { supabase } from '../../lib/supabase';
import { DEFAULT_SETTINGS } from '../../lib/settings';
import { getExtras } from '../../lib/extras';
import { adminFetch } from '../../lib/adminFetch';

const inputCls = "w-full bg-white/[0.04] border border-white/[0.07] focus:border-gold-500/40 rounded-xl px-4 py-3 text-white text-sm placeholder-white/25 outline-none transition-colors";

// Field défini hors du composant : sinon il est recréé à chaque frappe
// → React remonte l'input → le focus (et le clavier mobile) se ferme.
function Field({ label, icon: Icon, children, hint }) {
  return (
    <div>
      <label className="flex items-center gap-1.5 text-white/40 text-xs font-semibold mb-1.5">{Icon && <Icon size={12} className="text-gold-500/70" />}{label}</label>
      {children}
      {hint && <p className="text-white/20 text-[11px] mt-1">{hint}</p>}
    </div>
  );
}

export default function AdminSettingsPage() {
  const [form, setForm]     = useState(DEFAULT_SETTINGS);
  const [loading, setLoad]  = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [isSuper, setIsSuper] = useState(false);   // seul l'admin suprême change le n° WhatsApp

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data?.user) return;
      const { data: p } = await supabase.from('profiles').select('is_super, role').eq('id', data.user.id).single();
      setIsSuper(!!p?.is_super || p?.role === 'kouider');
    });
  }, []);

  const onLogoFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const base64 = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result).split(',')[1]);
        r.onerror = rej;
        r.readAsDataURL(file);
      });
      const resp = await adminFetch('/api/upload-car-image', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base64, fileName: file.name, mimeType: file.type }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Upload échoué');
      setForm(s => ({ ...s, logo_url: json.url }));
      toast.success('Logo téléversé — clique Enregistrer');
    } catch (err) {
      toast.error('Erreur logo: ' + err.message);
    } finally {
      setUploadingLogo(false);
    }
  };

  const onHeroFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    try {
      let url;
      if (file.type.startsWith('video/')) {
        if (file.size > 80 * 1024 * 1024) throw new Error('Vidéo trop lourde (max 80MB)');
        const ext = (file.name.split('.').pop() || 'mp4').toLowerCase();
        const path = `hero/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await supabase.storage.from('videos').upload(path, file, { contentType: file.type || 'video/mp4', upsert: false });
        if (error) throw error;
        url = supabase.storage.from('videos').getPublicUrl(path).data.publicUrl;
      } else {
        const base64 = await new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result).split(',')[1]);
          r.onerror = rej; r.readAsDataURL(file);
        });
        const resp = await adminFetch('/api/upload-car-image', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ base64, fileName: file.name, mimeType: file.type }),
        });
        const json = await resp.json();
        if (!resp.ok) throw new Error(json.error || 'Upload échoué');
        url = json.url;
      }
      setForm(s => ({ ...s, hero_media_url: url }));
      // Sauvegarde isolée (ne casse pas les autres réglages si la colonne manque)
      const { error: upErr } = await supabase.from('site_settings').update({ hero_media_url: url }).eq('id', 1);
      if (upErr) throw new Error(upErr.message + ' — lance la migration 0015_hero_media.sql');
      toast.success('Hero mis à jour ✓');
    } catch (err) {
      toast.error('Erreur hero: ' + err.message);
    } finally {
      setUploadingHero(false);
    }
  };

  const toggleAvailMode = async () => {
    const next = !(form.availability_mode !== false);
    setForm(s => ({ ...s, availability_mode: next }));
    try {
      const { error } = await supabase.from('site_settings').update({ availability_mode: next }).eq('id', 1);
      if (error) throw new Error(error.message + ' — lance la migration 0017_availability_mode.sql');
      toast.success(next ? 'Mode "à confirmer" activé' : 'Dispos réelles activées');
    } catch (err) {
      setForm(s => ({ ...s, availability_mode: !next })); // rollback visuel
      toast.error('Erreur: ' + err.message);
    }
  };

  const resetHero = async () => {
    setForm(s => ({ ...s, hero_media_url: '' }));
    try {
      const { error } = await supabase.from('site_settings').update({ hero_media_url: '' }).eq('id', 1);
      if (error) throw error;
      toast.success('Hero réinitialisé (photo auto)');
    } catch (err) { toast.error('Erreur: ' + err.message); }
  };

  useEffect(() => {
    supabase.from('site_settings').select('*').eq('id', 1).single()
      .then(({ data, error }) => {
        if (error) { toast.error('Réglages illisibles pour le moment : recharge la page avant de modifier.'); return; }   // sinon « Enregistrer » les remettrait à zéro
        if (data) setForm({ ...DEFAULT_SETTINGS, ...data, email2: typeof data.content?.email2 === 'string' ? data.content.email2 : DEFAULT_SETTINGS.email2, rc: data.content?.rc || '', nif: data.content?.nif || '', extras: getExtras(data) });
        setLoad(false);
      })
      .catch(() => setLoad(false));
  }, []);

  const up = (f) => (e) => setForm(s => ({ ...s, [f]: e.target.value }));
  const upEx = (f) => (e) => setForm(s => ({ ...s, extras: { ...getExtras(s), ...(s.extras || {}), [f]: e.target.value.replace(/[^\d.]/g, '') } }));
  const ex = form.extras || getExtras(form);

  // Nettoie un lien collé : enlève < >, espaces, et force https:// si absent
  const cleanUrl = (v) => {
    let s = (v || '').trim().replace(/^[<\s]+|[>\s]+$/g, '');
    if (!s) return '';
    if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
    return s;
  };
  // Nettoie un numéro WhatsApp : chiffres uniquement
  const cleanWa = (v) => (v || '').replace(/\D/g, '');

  const save = async () => {
    setSaving(true);
    // 2e email : stocké dans content.email2 → on relit content pour ne pas écraser les textes de « Contenu du site »
    const { data: cur, error: e0 } = await supabase.from('site_settings').select('content, address, maps_url').eq('id', 1).single();
    if (e0) { setSaving(false); toast.error('Pas enregistré, rien n\'est changé : ' + e0.message); return; }   // sans cette lecture, villes, conditions et textes seraient effacés
    // 29/12 : adresse changée mais lien Google Maps laissé tel quel → le plan suit la nouvelle adresse
    const addr = (form.address || '').trim(), moved = addr && addr !== (cur?.address || '').trim() && cleanUrl(form.maps_url) === cleanUrl(cur?.maps_url);
    const maps = moved ? `https://maps.google.com/maps?q=${encodeURIComponent(addr)}` : cleanUrl(form.maps_url);
    const payload = {
      id: 1,
      content: { ...(cur?.content || {}), email2: (form.email2 || '').trim(), rc: (form.rc || '').trim(), nif: (form.nif || '').trim(),
        // 06/12 : la fiche « Ma société » de Dzaryx reste la même source (sinon l'ancienne valeur gagnait)
        company: { ...((cur?.content || {}).company || {}), rc: (form.rc || '').trim() || undefined, nif: (form.nif || '').trim() || undefined }, extras: { ...getExtras(cur), ...(form.extras || {}) } },
      // Numéros WhatsApp : modifiables uniquement par l'admin suprême (sinon non inclus → valeurs gardées)
      ...(isSuper ? { whatsapp: cleanWa(form.whatsapp), whatsapp2: cleanWa(form.whatsapp2), whatsapp3: cleanWa(form.whatsapp3) } : {}),
      logo_url: form.logo_url || '',
      email: (form.email || '').trim(), phone: (form.phone || '').trim(), address: (form.address || '').trim(),
      maps_url: maps, instagram: cleanUrl(form.instagram), tiktok: cleanUrl(form.tiktok), facebook: cleanUrl(form.facebook),
      acompte_pct: form.acompte_pct ? Number(form.acompte_pct) : 50,
      stat_clients: (form.stat_clients || '').toString().replace(/\D/g, ''), stat_satisfaction: (form.stat_satisfaction || '').toString().replace(/\D/g, ''),
      hero_title: (form.hero_title || '').trim(), hero_subtitle: (form.hero_subtitle || '').trim(), announcement: (form.announcement || '').trim(),
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase.from('site_settings').upsert(payload, { onConflict: 'id' });
    setSaving(false);
    if (error) { toast.error('Erreur: ' + error.message); return; }
    if (moved) setForm(f => ({ ...f, maps_url: maps }));
    toast.success(moved ? 'Enregistré : la carte suit la nouvelle adresse' : 'Paramètres enregistrés');
  };

  return (
    <>
      <Head><title>Paramètres — Fik Admin</title></Head>
      <AdminLayout title="Paramètres du site">
        {loading ? (
          <div className="flex justify-center py-16"><div className="w-7 h-7 border-2 border-gold-500 border-t-transparent rounded-full animate-spin" /></div>
        ) : (
          <div className="max-w-2xl space-y-6">

            {/* Marque / Logo */}
            <section className="bg-[#141414] border border-white/[0.07] rounded-2xl p-6">
              <h2 className="text-white font-bold text-sm mb-5 flex items-center gap-2"><ImageIcon size={15} className="text-gold-400" /> Logo</h2>
              <div className="flex items-center gap-5">
                <div className="w-20 h-20 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center overflow-hidden flex-shrink-0">
                  <img src={form.logo_url || '/logo.png'} alt="Logo" className="w-full h-full object-contain p-2" />
                </div>
                <div className="flex-1">
                  <label className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-all ${uploadingLogo ? 'bg-white/[0.04] text-white/40' : 'bg-gold-500/10 border border-gold-500/30 text-gold-400 hover:bg-gold-500/20'}`}>
                    {uploadingLogo ? <><Loader2 size={14} className="animate-spin" /> Téléversement...</> : <><ImageIcon size={14} /> Changer le logo</>}
                    <input type="file" accept="image/*" onChange={onLogoFile} disabled={uploadingLogo} className="hidden" />
                  </label>
                  <p className="text-white/20 text-[11px] mt-2">PNG transparent recommandé. Apparaît dans le menu, le pied de page et l'admin.</p>
                  {form.logo_url && <button onClick={() => setForm(s => ({ ...s, logo_url: '' }))} className="text-red-400/60 hover:text-red-400 text-[11px] mt-1 block">Réinitialiser au logo par défaut</button>}
                </div>
              </div>
            </section>

            {/* Contact */}
            <section className="bg-[#141414] border border-white/[0.07] rounded-2xl p-6">
              <h2 className="text-white font-bold text-sm mb-5 flex items-center gap-2"><MessageCircle size={15} className="text-gold-400" /> Contact</h2>
              {!isSuper && (
                <p className="text-amber-400/70 text-[11px] mb-3 flex items-center gap-1.5">🔒 Seul l'administrateur suprême (Kouider) peut modifier les numéros WhatsApp.</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="WhatsApp principal (sans +, sans espaces)" icon={MessageCircle} hint="Numéro utilisé PARTOUT sur le site (boutons, emails). Le changer ici le remplace partout. Ex: 213699112233"><input value={form.whatsapp} onChange={up('whatsapp')} disabled={!isSuper} inputMode="numeric" className={`${inputCls} disabled:opacity-50`} /></Field>
                <Field label="Numéro algérien (+213)" icon={Phone} hint="Affiché partout : pied de page, Contact, À propos, mentions légales, e-mails, Google, assistant du site. Vide = masqué."><input value={form.phone || ''} onChange={up('phone')} placeholder="+213 5XX XX XX XX" inputMode="tel" className={inputCls} /></Field>
                <Field label="WhatsApp associé 1 (optionnel)" icon={MessageCircle} hint="2e numéro — affiché sur Contact. Vide = masqué."><input value={form.whatsapp2 || ''} onChange={up('whatsapp2')} disabled={!isSuper} inputMode="numeric" placeholder="213..." className={`${inputCls} disabled:opacity-50`} /></Field>
                <Field label="WhatsApp associé 2 (optionnel)" icon={MessageCircle} hint="3e numéro — affiché sur Contact. Vide = masqué."><input value={form.whatsapp3 || ''} onChange={up('whatsapp3')} disabled={!isSuper} inputMode="numeric" placeholder="213..." className={`${inputCls} disabled:opacity-50`} /></Field>
                <Field label="Email principal" icon={Mail}><input value={form.email || ''} onChange={up('email')} placeholder="contact@..." className={inputCls} /></Field>
                <Field label="Email 2 (optionnel)" icon={Mail} hint="Affiché à côté de l'email principal (pied de page, Contact, À propos). Vide = masqué."><input value={form.email2 || ''} onChange={up('email2')} placeholder="...@gmail.com" className={inputCls} /></Field>
                <Field label="Adresse de l'agence" icon={MapPin} hint="Lieu de remise des clés — repris sur l'accueil, À propos et mentions légales"><input value={form.address || ''} onChange={up('address')} className={inputCls} /></Field>
                <Field label="RC — registre de commerce" icon={SettingsIcon} hint="Affiché dans le pied de page, les mentions légales, les CGV et les e-mails. Vide = « communiqué sur demande »."><input value={form.rc || ''} onChange={up('rc')} placeholder="ex. 31/00-1234567 B 24" className={inputCls} /></Field>
                <Field label="NIF — identifiant fiscal" icon={SettingsIcon} hint="Affiché avec le RC. Vide = masqué."><input value={form.nif || ''} onChange={up('nif')} placeholder="ex. 0012 3456 7890 123" className={inputCls} /></Field>
                <div className="sm:col-span-2"><Field label="Lien Google Maps" icon={MapPin} hint="Colle le lien de partage Google Maps de ton agence"><input value={form.maps_url || ''} onChange={up('maps_url')} className={inputCls} /></Field></div>
              </div>
            </section>

            {/* Réseaux sociaux */}
            <section className="bg-[#141414] border border-white/[0.07] rounded-2xl p-6">
              <h2 className="text-white font-bold text-sm mb-5 flex items-center gap-2"><Instagram size={15} className="text-gold-400" /> Réseaux sociaux</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Instagram (lien)" icon={Instagram}><input value={form.instagram || ''} onChange={up('instagram')} placeholder="https://instagram.com/..." className={inputCls} /></Field>
                <Field label="TikTok (lien)" icon={Music2}><input value={form.tiktok || ''} onChange={up('tiktok')} placeholder="https://tiktok.com/@..." className={inputCls} /></Field>
                <Field label="Facebook (lien)" icon={Facebook}><input value={form.facebook || ''} onChange={up('facebook')} placeholder="https://facebook.com/..." className={inputCls} /></Field>
              </div>
            </section>

            {/* Textes & commande */}
            <section className="bg-[#141414] border border-white/[0.07] rounded-2xl p-6">
              <h2 className="text-white font-bold text-sm mb-5 flex items-center gap-2"><Megaphone size={15} className="text-gold-400" /> Textes &amp; commande</h2>
              <div className="space-y-4">
                <div className="sm:col-span-2">
                  <Field label="Disponibilité des voitures" icon={Megaphone} hint={`Mode « à confirmer » : les cartes affichent « Sur demande » et le bouton devient « Vérifier la disponibilité » (WhatsApp). Active-le tant que tu n'as pas les vraies dispos. Coupe-le quand tu gères les dispos réelles.`}>
                    <button type="button" onClick={toggleAvailMode}
                      className={`flex items-center justify-between w-full px-4 py-3 rounded-xl border text-sm transition-all ${form.availability_mode !== false ? 'bg-gold-500/10 border-gold-500/30 text-gold-400' : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'}`}>
                      <span>{form.availability_mode !== false ? '🟡 Mode « à confirmer » (sur demande)' : '🟢 Dispos réelles (Réserver direct)'}</span>
                      <span className="text-xs opacity-60">{form.availability_mode !== false ? 'Cliquer pour passer en réel' : 'Cliquer pour repasser en à confirmer'}</span>
                    </button>
                  </Field>
                </div>
                <div className="sm:col-span-2">
                  <Field label="Média du hero (photo OU vidéo pub)" icon={Megaphone} hint="Remplace la grande image d'accueil. Image (.jpg/.png) ou vidéo (.mp4) en fond. Vide = photo auto de la voiture en avant.">
                    <div className="flex items-center gap-3">
                      <div className="w-28 h-16 rounded-lg overflow-hidden bg-black/40 border border-white/10 flex items-center justify-center flex-shrink-0">
                        {form.hero_media_url
                          ? (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(form.hero_media_url)
                              ? <video src={form.hero_media_url} muted className="w-full h-full object-cover" />
                              : <img src={form.hero_media_url} alt="hero" className="w-full h-full object-cover" />)
                          : <span className="text-white/25 text-[10px] text-center px-1">photo auto</span>}
                      </div>
                      <div>
                        <label className="btn-gold text-xs px-3 py-2 cursor-pointer inline-block">
                          {uploadingHero ? 'Upload…' : 'Choisir photo/vidéo'}
                          <input type="file" accept="image/*,video/*" onChange={onHeroFile} disabled={uploadingHero} className="hidden" />
                        </label>
                        {form.hero_media_url && <button onClick={resetHero} className="text-red-400/60 hover:text-red-400 text-[11px] mt-1 block">Réinitialiser (photo auto)</button>}
                      </div>
                    </div>
                  </Field>
                </div>
                <Field label="Titre accueil (1ère ligne — optionnel)" icon={Megaphone} hint="Remplace le grand titre de l'accueil. Vide = titre par défaut."><input value={form.hero_title || ''} onChange={up('hero_title')} placeholder="Ex: Tout Oran, Sous Une Clé" className={inputCls} /></Field>
                <Field label="Sous-titre accueil (optionnel)" icon={Megaphone} hint="Phrase sous le titre. Vide = texte par défaut."><input value={form.hero_subtitle || ''} onChange={up('hero_subtitle')} placeholder="Ex: Location, vente & immobilier premium à Oran." className={inputCls} /></Field>
                <Field label="Bandeau d'annonce (optionnel)" icon={Megaphone} hint="Affiché en haut du site. Laisse vide pour masquer."><input value={form.announcement || ''} onChange={up('announcement')} placeholder="Ex: -10% sur les locations longue durée ce mois !" className={inputCls} /></Field>
                <Field label="Acompte commande véhicule (%)" icon={Percent} hint="Affiché sur la page commande sur mesure"><input type="number" value={form.acompte_pct} onChange={up('acompte_pct')} className={inputCls} /></Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Clients satisfaits (accueil)" icon={Percent} hint="Nombre affiché (ex: 500). Vrai nombre seulement. Vide = « 7/7 »."><input type="number" inputMode="numeric" value={form.stat_clients || ''} onChange={up('stat_clients')} placeholder="500" className={inputCls} /></Field>
                  <Field label="Satisfaction % (accueil)" icon={Percent} hint="Ex: 98. Vrai chiffre seulement. Vide = « 1 h »."><input type="number" inputMode="numeric" value={form.stat_satisfaction || ''} onChange={up('stat_satisfaction')} placeholder="98" className={inputCls} /></Field>
                </div>
              </div>
            </section>

            {/* Options de réservation */}
            <section className="bg-[#141414] border border-white/[0.07] rounded-2xl p-6">
              <h2 className="text-white font-bold text-sm mb-1 flex items-center gap-2"><CarFront size={15} className="text-gold-400" /> Options de réservation</h2>
              <p className="text-white/30 text-[11px] mb-5">Prix en € affichés sur la page Réserver et ajoutés au total. Vide = « sur demande » (pas ajouté au total), 0 = offert. Le siège bébé est toujours offert. (2e conducteur, Wi-Fi, carte SIM et plein au retour ne sont plus proposés depuis le 13/11.)</p>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Aéroport (€ / trajet)" hint="prise OU retour à l'aéroport"><input inputMode="decimal" value={ex.delivery_airport} onChange={upEx('delivery_airport')} placeholder="sur demande" className={inputCls} /></Field>
              </div>
              <p className="text-white/40 text-xs font-semibold mt-6 mb-3">👶 Stock de sièges bébé (vide = illimité)</p>
              <div className="grid grid-cols-3 gap-4">
                <Field label="Coques (0–1 an)"><input inputMode="numeric" value={ex.stock_coque} onChange={upEx('stock_coque')} placeholder="∞" className={inputCls} /></Field>
                <Field label="Sièges (1–3 ans)"><input inputMode="numeric" value={ex.stock_siege} onChange={upEx('stock_siege')} placeholder="∞" className={inputCls} /></Field>
                <Field label="Rehausseurs (4 ans +)"><input inputMode="numeric" value={ex.stock_rehausseur} onChange={upEx('stock_rehausseur')} placeholder="∞" className={inputCls} /></Field>
              </div>
              <p className="text-white/20 text-[11px] mt-2">Si un type est épuisé sur les dates choisies, le client voit « nous vous recontactons » (la résa n'est pas bloquée).</p>
            </section>

            <button onClick={save} disabled={saving} className="btn-gold w-full py-3.5 text-sm font-bold disabled:opacity-40 flex items-center justify-center gap-2">
              <Save size={16} /> {saving ? 'Enregistrement...' : 'Enregistrer les paramètres'}
            </button>

            {/* 13/11 : boutons ✅ Accepter / ❌ Refuser sous les notifs du bot Telegram « Fik Conciergerie Notifs » */}
            <section className="bg-[#141414] border border-white/[0.08] rounded-2xl p-5">
              <h3 className="text-white font-semibold text-sm mb-1">🤖 Bot Telegram des notifications</h3>
              <p className="text-white/40 text-xs mb-3">Active les boutons sous chaque notification : ✅ Accepter / ❌ Refuser une réservation (email + agenda + Dzaryx prévenu), ✅ Publier / 🗑️ Supprimer un avis, 💬 WhatsApp du client.</p>
              <button onClick={async () => { try { const r = await adminFetch('/api/telegram-notif-setup', { method: 'POST' }); const d = await r.json(); if (r.ok && d.set) toast.success('Boutons du bot activés ✅'); else toast.error('Pas activé : ' + (d.description || d.error || r.status)); } catch (e) { toast.error('Erreur : ' + e.message); } }}
                className="w-full py-3 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-300 text-sm font-bold">Activer les boutons du bot</button>
            </section>
          </div>
        )}
      </AdminLayout>
    </>
  );
}
