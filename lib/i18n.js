import { DEFAULT_RULES, cleanRules, ruleText } from './rules';
import { es, loadEs } from './es';
import { altsFor } from './langPages';
import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase } from './db';

// ── Dictionnaire FR / AR ──────────────────────────────────────────
const DICT = {
  fr: {
    // Nav
    'nav.home': 'Accueil',
    'nav.rental': 'Location',
    'nav.sale': 'Vente auto',
    'nav.order': 'Commande',
    'nav.immo': 'Immobilier',
    'nav.reviews': 'Avis',
    'nav.contact': 'Contact', 'nav.faq': 'FAQ', 'nav.blog': 'Blog', 'nav.conditions': 'Conditions',
    'cookie.text': 'Nous utilisons des cookies pour améliorer votre expérience et mesurer l\'audience.', 'cookie.accept': 'J\'accepte', 'cookie.refuse': 'Refuser', 'cookie.privacy': 'En savoir plus',
    'nav.book': 'Réserver',
    'nav.book_now': 'Réserver maintenant',
    // Hero
    'hero.line1': 'Tout Oran,',
    'hero.line2': 'Sous Une Clé',
    'hero.subtitle': "Votre conciergerie premium à Oran. On s'occupe de tout : voiture, immobilier, importation, séjour.",
    'hero.tags': 'Location · Vente · Import · Immobilier · Packs séjour',
    'hero.fleet': 'La flotte',
    'hero.scroll': 'Défiler',
    // 3 pôles
    'poles.badge': 'Notre métier',
    'poles.title1': 'Une conciergerie',
    'poles.title2': 'complète',
    'poles.subtitle': "Fik Conciergerie, c'est bien plus que la location : voiture, immobilier, importation, séjour clé en main — une seule équipe à Oran s'occupe de tout pour vous.",
    'poles.rental.title': 'Location de voiture',
    'poles.rental.desc': 'Citadines, SUV, utilitaires, premium. Kilométrage illimité, assurance incluse, sans caution.',
    'poles.rental.cta': 'Voir la flotte',
    'poles.immo.title': 'Immobilier',
    'poles.immo.desc': 'Appartements, villas et locaux à louer ou à vendre à Oran. Propriétaire ? Confiez-nous votre bien.',
    'poles.immo.cta': 'Voir les biens',
    'poles.sale.title': 'Vente de véhicules',
    'poles.sale.desc': "Voitures d'occasion vérifiées. Vous vendez ? On gère l'annonce, les photos et les contacts.",
    'poles.sale.cta': 'Voir les occasions',
    'poles.import.title': 'Importation véhicule',
    'poles.import.desc': "On recherche votre véhicule en Europe et on vous accompagne jusqu'à Oran. Suivi de A à Z.",
    'poles.import.cta': 'Commander',
    'poles.packs.title': 'Packs séjour',
    'poles.packs.desc': 'Voiture, logement et extras réunis en un pack clé en main pour votre séjour à Oran.',
    'poles.packs.cta': 'Voir les packs',
    'poles.conciergerie.title': 'Conciergerie sur-mesure',
    'poles.conciergerie.desc': 'Une demande particulière ? On organise tout sur place — accueil, transferts, services. Vous demandez, on gère.',
    'poles.conciergerie.cta': 'Nous contacter',
    // Footer
    'footer.tagline': 'Conciergerie premium à Oran, Algérie — location & vente de voitures, immobilier. Sans caution. 7j/7.',
    'footer.nav': 'Navigation',
    'footer.info': 'Informations',
    'footer.contact': 'Contact',
    'footer.rights': 'Tous droits réservés',
    // Common
    'common.book': 'Réserver',
    'common.contact_wa': 'Nous contacter sur WhatsApp',
    'common.details': 'Détails',
    'common.search': 'Rechercher...',
    'common.price_min': 'Prix min', 'common.price_max': 'Prix max', 'common.sort_recent': 'Plus récents', 'common.sort_price_asc': 'Prix croissant', 'common.sort_price_desc': 'Prix décroissant', 'common.all_cities': '📍 Toutes villes', 'common.reset_short': '✕ Réinit.', 'common.all': 'Tous', 'common.sort_year': 'Année récente',
    'common.reset': 'Réinitialiser',
    'common.day': 'jour',
    'common.month': 'mois',
    'common.available': 'Disponible',
    'common.all': 'Tous',
    'common.whatsapp': 'WhatsApp',
    // Page Location
    'cars.badge': 'Notre flotte',
    'cars.title1': 'Tous nos',
    'cars.title2': 'véhicules',
    'cars.tags': 'Kilométrage illimité · Assurance incluse · Disponible 7j/7',
    'cars.search': 'Rechercher un véhicule...',
    'cars.none': 'Aucun véhicule ne correspond à vos critères.',
    'cars.help_title': 'Vous ne trouvez pas votre véhicule ?',
    'cars.help_desc': 'Contactez-nous, nous avons peut-être ce qu\'il vous faut.',
    // Page Vente auto
    'sale.badge': 'Occasions',
    'sale.title1': 'Véhicules',
    'sale.title2': 'à vendre',
    'sale.subtitle': 'Voitures d\'occasion vérifiées à Oran. Vous vendez ? Proposez votre véhicule via nous.',
    'sale.sell_title': 'Vous voulez vendre votre voiture ?',
    'sale.sell_desc': 'Confiez-nous la vente. Photos, annonce et contacts gérés pour vous.',
    'sale.sell_cta': 'Proposer mon véhicule',
    'sale.soon_title': 'Bientôt disponible',
    'sale.soon_desc': 'Nos premiers véhicules d\'occasion arrivent prochainement. Contactez-nous dès maintenant.',
    // Page Immobilier
    'immo.badge': 'Immobilier',
    'immo.title1': 'Location &',
    'immo.title2': 'vente',
    'immo.subtitle': 'Appartements, villas, locaux à Oran. Propriétaire ou locataire, tout passe par WhatsApp.',
    'immo.rent': 'À louer',
    'immo.sale': 'À vendre',
    'immo.owners_badge': 'Propriétaires',
    'immo.owners_title1': 'Vous avez un bien à',
    'immo.owners_title2': 'louer ou vendre ?',
    'immo.owners_desc': 'Confiez-nous votre bien. On s\'occupe de tout : mise en ligne, visibilité, contacts clients.',
    'immo.estimate_title': 'Estimez votre bien gratuitement',
    'immo.estimate_desc': 'Contactez-nous sur WhatsApp pour savoir combien vous pouvez louer ou vendre votre bien.',
    'immo.propose': 'Proposer mon bien',
    'immo.estimate': 'Estimation gratuite',
    // Page Commande
    'order.badge': 'Sur mesure · Importation',
    'order.title1': 'Commandez le véhicule',
    'order.title2': 'de vos rêves',
    'order.subtitle': "Vous cherchez une voiture précise, en Algérie ou à l'étranger ? On la trouve et on organise l'achat, le transport et les démarches.",
    'order.how': 'Comment ça fonctionne',
    'order.send': 'Envoyer ma demande sur WhatsApp',
    'order.conditions': 'Conditions importantes',
    // Contact
    'contact.badge': 'Contactez-nous',
    'contact.title1': 'Parlons de votre',
    'contact.title2': 'projet',
    'contact.follow': 'Suivez-nous',
    'contact.community': 'Rejoignez la communauté',
    'ct.mail_d': 'Devis écrits, entreprises, documents — réponse par email.', 'ct.write': 'Écrire un email',
    'ct.sub': 'Notre équipe est disponible 24h/24 pour répondre à toutes vos demandes. Location, vente, immobilier, devis — on répond vite.',
    'ct.s1v': '150+', 'ct.s1': 'Clients satisfaits',
    'ct.s2v': '15+',  'ct.s2': 'Véhicules & biens',
    'ct.s3v': '4.9',  'ct.s3': 'Note moyenne',
    'ct.s4v': '3 ans','ct.s4': "D'expérience à Oran",
    'wu1t': 'Sans caution', 'wu1d': "Sur la location, aucun argent bloqué sur votre compte. Zéro dépôt requis.",
    'wu2t': 'Confirmation rapide', 'wu2d': "Votre demande est confirmée par WhatsApp en moins d'1 heure. Pas d'attente.",
    'wu3t': '7j/7 · 24h/24', 'wu3d': "Disponibles à toute heure, tous les jours, jours fériés inclus.",
    'wu4t': 'Service sur mesure', 'wu4d': "Location, achat, immobilier, mariage, transferts aéroport — on adapte l'offre à vos besoins.",
    'wu5t': 'On gère tout', 'wu5d': "Voiture, bien à vendre ou à louer — on s'occupe de la mise en ligne, des photos et des contacts.",
    'wu6t': 'Confiance locale', 'wu6d': "Conciergerie oranaise locale. Vous parlez directement avec le gérant, pas un call center.",
    'ct.diff': 'Notre différence', 'ct.why1': 'Pourquoi choisir', 'ct.why2': 'Fik Conciergerie',
    'ct.why_sub': "Nous ne sommes pas une agence de location comme les autres : une vraie conciergerie qui gère voitures et immobilier. Voici pourquoi nos clients reviennent.",
    'ct.join': 'Nous joindre', 'ct.contact': 'Contactez-nous',
    'ct.wa_d': 'Réponse rapide · Message direct avec le gérant', 'ct.open_wa': 'Ouvrir WhatsApp',
    'ct.loc': 'Localisation', 'ct.loc_v': 'Oran, Algérie', 'ct.loc_d': "Agence Hay Badr ou aéroport d'Oran", 'ct.see_maps': 'Voir sur Maps', 'ct.more_wa': 'Autres contacts :',
    'ct.dispo': 'Disponibilité', 'ct.dispo_v': '24h/24 · 7j/7', 'ct.dispo_d': 'Y compris jours fériés · Réponse garantie',
    'ct.h1': 'Agence, tous les jours : 07h00 – 23h00', 'ct.h2': 'WhatsApp : 24h/24',
    'ct.zone': 'Notre zone de service', 'ct.open_gps': 'Ouvrir GPS',
    'ct.ready': 'Prêt à nous contacter ?', 'ct.ready_d': "Un message WhatsApp suffit. On s'occupe du reste.",
    'ct.contact_us': 'Nous contacter', 'ct.book_online': 'Réserver en ligne',
    // Cartes / badges communs
    'b.available': 'Disponible',
    'b.rented': 'Loué',
    'b.sold': 'Vendu',
    'b.reserved': 'Réservé',
    'b.soon': 'Bientôt',
    'b.forrent': 'À LOUER',
    'b.forsale': 'À VENDRE',
    'b.featured': 'EN AVANT',
    'b.unavailable': 'Indisponible',
    'b.places': 'places',
    'b.per_month': '/mois',
    'b.per_day': '/ jour',
    'b.from': 'À partir de',
    'b.price_request': 'Prix sur demande',
    'b.found': 'trouvé(s)',
    'b.reset': 'Réinitialiser',
    'b.details': 'Détails',
    'b.modify': 'Modifier',
    'b.check': 'Vérifier la dispo',
    'cars.proprio': 'Proprio',
    'cars.margin': 'Marge',
    'cars.indispo': 'Indispo.',
    // Filtres immo
    'immo.f_all': 'Tous',
    'immo.f_rent': 'À louer',
    'immo.f_sale': 'À vendre',
    'immo.none': 'Aucun bien ne correspond.',
    'immo.cs_t': 'Biens bientôt disponibles', 'immo.cs_d': 'Nos premiers biens immobiliers arrivent prochainement. Vous cherchez à louer/acheter, ou vous êtes propriétaire ? Contactez-nous.', 'immo.cs_wa': 'Bonjour, je suis intéressé(e) par vos biens immobiliers.', 'immo.contact': 'Nous contacter',
    'immo.count': 'bien(s)',
    'immo.o1_t': 'Mise en ligne', 'immo.o1_d': 'Votre bien publié sur notre site, visible par tous nos visiteurs.',
    'immo.o2_t': 'Mise en avant', 'immo.o2_d': 'Votre bien apparaît en premier, plus visible, plus de contacts.',
    'immo.o3_t': 'Gestion complète', 'immo.o3_d': "On gère tout : annonce, photos, visites et contacts clients.",
    'immo.o4_t': 'Estimation gratuite', 'immo.o4_d': 'On estime combien vous pouvez louer ou vendre votre bien.',
    // Vente filtres
    'sale.count': 'véhicule(s)',
    'sale.none': 'Aucun véhicule ne correspond.',
    // Footer
    'foot.tagline': 'Conciergerie premium à Oran, Algérie — location & vente de voitures, immobilier. Sans caution. 7j/7.',
    'foot.premium': 'Conciergerie Premium', 'foot.addr': 'Rue Derbouz Draoua Houari, Hay Badr, Oran 31300, Algérie', 'home.scroll': 'Défiler',
    'foot.nav': 'Navigation',
    'foot.info': 'Informations',
    'foot.contact': 'Contact',
    'foot.f_home': 'Accueil', 'foot.f_rental': 'Location voiture', 'foot.f_sale': 'Véhicules à vendre',
    'foot.f_book': 'Réserver', 'foot.f_reviews': 'Avis clients', 'foot.f_contact': 'Contact',
    'foot.f_order': 'Commande sur mesure', 'foot.f_cond': 'Conditions de location', 'foot.f_immo': 'Immobilier',
    'foot.hours': '7j/7 · 24h/24',
    'foot.rights': 'Tous droits réservés',
    'foot.perks': 'Kilométrage illimité · Assurance incluse · Sans caution',
    // Sections homepage
    'home.adv': 'Avantages',
    'home.why1': 'Pourquoi', 'home.why2': 'nous choisir',
    'home.fleet_badge': 'Notre flotte',
    'home.fleet_t1': 'Choisissez votre', 'home.fleet_t2': 'véhicule',
    'home.fleet_all': 'Tous les véhicules',
    'home.steps_badge': 'Simple & rapide',
    'home.steps_t1': 'Réservez en', 'home.steps_t2': 'trois étapes',
    'home.steps_sub': 'De la sélection à la remise des clés, tout est pensé pour votre confort.',
    'home.stats_badge': 'Fik Conciergerie en chiffres',
    'home.stats_t1': 'Confiance &', 'home.stats_t2': 'Excellence',
    'home.rev_badge': 'Témoignages',
    'home.rev_t1': 'Ils nous font', 'home.rev_t2': 'confiance',
    'home.rev_all': 'Voir tous les avis',
    'home.cta_t1': 'Une demande ?', 'home.cta_t2': "On s'occupe de tout",
    'home.cta_sub': 'Voiture, immobilier, séjour, importation — une seule adresse de confiance à Oran. On vous accompagne de A à Z.',
    // Carousels vente + immo homepage
    'home.sale_badge': 'À vendre', 'home.sale_t1': 'Véhicules', 'home.sale_t2': 'à vendre', 'home.sale_all': 'Toutes les occasions',
    'home.sale_soon_t': 'Véhicules à vendre — bientôt', 'home.sale_soon_d': 'Nos premières voitures d\'occasion arrivent. Vous vendez la vôtre ? Confiez-la-nous.',
    'home.immo_badge': 'Immobilier', 'home.immo_t1': 'Biens', 'home.immo_t2': 'immobiliers', 'home.immo_all': 'Tous les biens',
    'home.immo_soon_t': 'Immobilier — bientôt', 'home.immo_soon_d': 'Nos premiers biens à louer et à vendre arrivent. Propriétaire ? Confiez-nous votre bien.',
    'home.view': 'Voir', 'home.buy': 'Acheter',
    // Stats
    'st.veh': 'Véhicules', 'st.veh_d': 'dans notre flotte',
    'st.cli': 'Clients satisfaits', 'st.cli_d': 'depuis l\'ouverture',
    'st.cau': 'Caution', 'st.cau_d': 'confiance totale',
    'st.sat': 'Satisfaction', 'st.sat_d': 'avis clients',
    'rv.word': 'avis', 'rv.outof': '/5',
    // 3 étapes
    'stp1t': 'Choisissez', 'stp1d': 'Parcourez notre flotte et sélectionnez le véhicule qui vous correspond.', 'stp1c': 'Voir les véhicules',
    'stp2t': 'Réservez', 'stp2d': 'Remplissez le formulaire rapide en 2 minutes. Acompte de 3 jours pour confirmer.',
    'stp3t': 'Récupérez', 'stp3d': 'Confirmation WhatsApp sous 1h. Récupérez votre véhicule à notre agence de Hay Badr (rue Derbouz Draoua Houari) ou directement à l\'aéroport d\'Oran.',
    // Carousel location
    'cc.from': 'À partir de', 'cc.perday': '/jour', 'cc.swipe': 'Glissez ou touchez pour naviguer',
    // Branding conciergerie
    'home.concierge_sub': 'Conciergerie premium à Oran : location de voitures, véhicules à vendre et immobilier.',
    // Avantages conciergerie
    'ben1t': 'Tout au même endroit', 'ben1d': 'Location, achat de voiture, immobilier — une seule conciergerie de confiance à Oran.',
    'ben2t': 'Sans caution', 'ben2d': 'Sur la location, aucun dépôt. On vous fait confiance dès le premier jour.',
    'ben3t': 'Tout via WhatsApp', 'ben3d': 'Réserver, acheter, proposer votre bien ou véhicule — un simple message suffit.',
    'ben4t': 'On gère pour vous', 'ben4d': 'Vous nous confiez votre voiture ou bien, on s\'occupe de la mise en ligne et des contacts.',
    'ben5t': 'Service 7j/7', 'ben5d': 'Notre équipe vous répond tous les jours, jours fériés inclus, à Oran.',
    'ben6t': 'Sérieux & confiance', 'ben6d': 'Plus de 3 ans à Oran. Chaque demande étudiée avec soin, sans fausse promesse.',
    // Messages WhatsApp
    'wa.interested_property': 'Bonjour, je suis intéressé(e) par le bien :',
    'wa.interested_vehicle': 'Bonjour, je suis intéressé(e) par le véhicule à vendre :',
    'wa.more_info': 'Pouvez-vous me donner plus d\'informations ?',
    'wa.still_available': 'Est-il toujours disponible ?',
    // Commande — étapes
    'os.badge': 'Le déroulement',
    'os.dq_badge': 'Votre demande',
    'os.dq_t1': 'Décrivez le', 'os.dq_t2': 'véhicule recherché',
    'os.dq_sub': 'Plus c\'est précis, mieux on vous oriente. Pas de compte requis.',
    'os.coords': 'Vos coordonnées',
    'os.vehicle': 'Le véhicule',
    'os.budget': 'Budget & logistique',
    'os.submit_note': 'Votre demande s\'ouvre dans WhatsApp, pré-remplie. Aucun compte requis.',
    'os.cond_sub': 'À lire avant toute demande',
    's1t': 'Vous remplissez votre demande', 's1d': 'Indiquez le véhicule recherché et vos critères.',
    's2t': 'Nous étudions la faisabilité', 's2d': 'Chaque dossier est analysé individuellement.',
    's3t': 'Estimation claire', 's3d': 'Nous proposons un prix et des conditions transparentes.',
    's4t': 'Accord + acompte', 's4d': 'Si vous acceptez, un acompte sécurise la recherche.',
    's5t': 'Recherche du véhicule', 's5d': 'Nous trouvons le véhicule selon vos critères.',
    's6t': 'Achat & acheminement', 's6d': 'Nous gérons l\'achat, les démarches et le transport.',
    's7t': 'Livraison & solde', 's7d': 'Vous réglez le solde selon les conditions convenues.',
    // Champs commande
    'f.nom': 'Nom *', 'f.prenom': 'Prénom *', 'f.wa': 'Numéro WhatsApp *', 'f.ville': 'Ville / Pays',
    'f.type': 'Type de véhicule', 'f.marque': 'Marque souhaitée', 'f.modele': 'Modèle souhaité', 'f.etat': 'État',
    'f.annee': 'Année minimum', 'f.km': 'Kilométrage maximum', 'f.carburant': 'Carburant', 'f.boite': 'Boîte',
    'f.couleur': 'Couleur souhaitée', 'f.options': 'Options importantes', 'f.budget': 'Budget maximum', 'f.devise': 'Devise',
    'f.origine': 'Pays d\'origine souhaité', 'f.delai': 'Délai souhaité', 'f.liens': 'Liens d\'exemples (annonces, photos)',
    'f.message': 'Message libre',
    'f.etat_occ': 'Occasion', 'f.etat_neuf': 'Neuf', 'f.etat_ind': 'Indifférent',
    'f.indifferent': '— Indifférent —',
    'f.checkbox': 'J\'ai lu et j\'accepte que ma demande soit étudiée par Fik Conciergerie et que la commande ne soit validée qu\'après confirmation écrite et accord sur les conditions.',
    // Conditions commande
    'c1': 'La demande ne confirme PAS automatiquement une commande.',
    'c2': 'Toute commande validée nécessite un accord écrit entre le client et Fik Conciergerie.',
    'c3': 'Un acompte peut être demandé (par exemple 50% du prix estimé ou du montant convenu).',
    'c4': 'L\'acompte sert à sécuriser la recherche, la réservation ou l\'achat du véhicule.',
    'c5': 'Le solde devra être réglé selon les conditions définies avant la livraison ou remise du véhicule.',
    'c6': 'Les frais supplémentaires éventuels (transport, démarches, taxes, douane, documents, frais de service) sont indiqués clairement AVANT validation.',
    'c7': 'Les délais varient selon le pays, la disponibilité, le transport et les démarches administratives.',
    'c8': 'Le client doit fournir des informations exactes.',
    'c9': 'Fik Conciergerie s\'engage à informer le client clairement à chaque étape.',
    'c10': 'Chaque dossier est étudié individuellement — aucune fausse promesse.',
    'c11': 'Les conditions finales seront confirmées PAR ÉCRIT avant tout paiement.',
    // Réservation steps
    'r.step1': 'Véhicule & dates', 'r.step2': 'Vos informations', 'r.continue': 'Continuer',
    'res.s1t': 'Véhicule & disponibilités', 'res.s1d': 'Sélectionnez un véhicule pour voir son calendrier de disponibilités.',
    'res.vehicle': 'Véhicule *', 'res.select': '— Sélectionnez un véhicule —',
    'res.dates': 'Choisir vos dates *', 'res.selected': 'Sélectionné', 'res.indispo': 'Indisponible', 'res.dispo': 'Disponible',
    'res.depart': 'Départ', 'res.retour': 'Retour', 'res.duree': 'Durée', 'res.total': 'Total',
    'res.days': 'jour(s)', 'res.select_see': 'Sélectionnez un véhicule pour afficher son calendrier de disponibilités.',
    'res.s2t': 'Vos informations', 'res.fullname': 'Nom complet *', 'res.phone': 'Téléphone WhatsApp *', 'res.age': 'Âge *',
    'res.agemin': 'Âge minimum requis : 35 ans', 'res.agemin_d': 'Merci pour votre compréhension.',
    'res.email': 'Email (optionnel)', 'res.passport': 'N° Passeport / CIN', 'res.notes': 'Notes / Demandes spéciales',
    'res.recap': 'Récapitulatif', 'res.summary': 'Résumé', 'res.client': 'Client', 'res.tel': 'Tél', 'res.back': 'Retour',
    'res.send_wa': 'Envoyer via WhatsApp', 'res.sent': 'Demande envoyée !',
    'res.continue': 'Continuer', 'res.badge': 'Location', 'res.title': 'Réservation', 'res.subtitle': 'Choisissez votre véhicule et vos dates disponibles',
    'res.step1': 'Véhicule & dates', 'res.step2': 'Vos infos', 'res.loading': 'Chargement...', 'res.perday': '/jour',
    'res.conflict': "Ce véhicule est déjà réservé sur une partie de ces dates. Veuillez choisir d'autres dates.",
    'res.required': 'Champs * obligatoires', 'res.sending': 'Envoi...',
    'res.age_expl': "En raison de nos contrats d'assurance, nous ne sommes pas autorisés à louer nos véhicules aux personnes de moins de 35 ans. Cette règle nous permet de protéger nos clients et notre société en cas de contrôle, d'accident ou de litige avec les assurances.",
    'res.wa_auto': "WhatsApp s'ouvrira automatiquement avec toutes vos informations.",
    'res.wa_open': 'WhatsApp s\'est ouvert automatiquement.', 'res.wa_not': 'Si ce n\'est pas le cas, cliquez sur le bouton vert ci-dessous.',
    'res.open_wa': 'Ouvrir WhatsApp', 'res.home': 'Accueil', 'res.leave': 'Laisser un avis',
    'res.team': 'Notre équipe vous répond par WhatsApp sous 1 h pour confirmer votre réservation.',
    'res.ph_name': 'Ex: Ahmed Benali', 'res.ph_phone': '+33 6… ou +213 6…', 'res.ph_age': '35+',
    'res.ph_passport': 'Numéro de document', 'res.ph_notes': 'Numéro de vol, demandes particulières...', 'res.ph_email': 'votre@email.com',
    // Détail voiture/bien
    'd.back_cars': 'Retour aux véhicules', 'd.back_immo': "Retour à l'immobilier", 'd.back_sale': 'Retour aux véhicules à vendre',
    'd.specs': 'Caractéristiques', 'd.about': 'À propos', 'd.description': 'Description', 'd.conditions': 'Conditions',
    'd.fuel': 'Carburant', 'd.transmission': 'Transmission', 'd.seats': 'Places', 'd.clim': 'Climatisation', 'd.category': 'Catégorie',
    'd.year': 'Année', 'd.mileage': 'Kilométrage', 'd.city': 'Ville', 'd.condition': 'État', 'd.surface': 'Surface',
    'd.rooms': 'Pièces', 'd.bedrooms': 'Chambres', 'd.bathrooms': 'Salles de bain', 'd.floor': 'Étage', 'd.type': 'Type',
    'd.deposit': 'Caution', 'd.duration': 'Durée min.', 'd.charges': 'Charges', 'd.charges_inc': 'Incluses', 'd.charges_no': 'Non incluses',
    'd.book_this': 'Réserver ce véhicule', 'd.contact_this': 'Contacter pour ce bien', 'd.contact': 'Contacter sur WhatsApp',
    'd.all_cars': 'Voir tous les véhicules', 'd.all_immo': 'Voir tous les biens',
    'd.location': 'Emplacement', 'd.open_maps': 'Ouvrir dans Google Maps',
    'd.notfound': 'Introuvable', 'd.perks_note': 'Sans caution · Confirmation rapide · 7j/7 à Oran',
    'd.on_demand': 'Sur demande', 'd.perday': '/jour',
    'd.included': 'Incluse', 'd.rdc': 'RDC',
    'd.perk1': 'Sans caution requise', 'd.perk2': 'Véhicule nettoyé & vérifié', 'd.perk3': 'Confirmation WhatsApp', 'd.perk4': 'Service 7j/7 à Oran',
    'd.photo_soon': 'Photo à venir', 'd.photos_soon': 'Photos bientôt disponibles',
    'd.sale_price': 'Prix de vente', 'd.rent_price': 'Loyer', 'd.contact_short': 'Contacter',
    // Reviews
    'rv.badge': 'Témoignages', 'rv.t1': 'Avis de nos', 'rv.t2': 'clients',
    'rv.leave': 'Laisser un avis', 'rv.share': 'Partagez votre expérience avec Fik Conciergerie',
    'rv.name': 'Votre nom *', 'rv.note': 'Note *', 'rv.comment': 'Votre avis *', 'rv.name_ph': 'Ex : Mohammed B.',
    'rv.comment_ph': 'Partagez votre expérience de location...', 'rv.submit': 'Envoyer mon avis',
    'rv.thanks': 'Merci pour votre avis !', 'rv.none': 'Aucun avis pour le moment.',
    // Conditions
    'faq.meta_title': 'FAQ — Questions fréquentes — Fik Conciergerie', 'faq.meta_desc': 'Réponses aux questions sur la location, vente, immobilier à Oran. Caution, kilométrage, réservation, livraison.',
    'faq.badge': 'Aide', 'faq.t1': 'Questions', 'faq.t2': 'fréquentes', 'faq.sub': 'Tout ce qu\'il faut savoir avant de réserver. Une autre question ? Écrivez-nous sur WhatsApp.',
    'faq.cta': 'Vous ne trouvez pas votre réponse ?', 'faq.ask': 'Poser ma question',
    'blog.meta_title': 'Blog — Location, vente et immobilier à Oran | Fik', 'blog.meta_desc': 'Conseils et actualités : louer une voiture à Oran, acheter un véhicule, immobilier, import. Guides pratiques Fik Conciergerie.',
    'blog.badge': 'Le blog', 'blog.t1': 'Conseils &', 'blog.t2': 'actualités', 'blog.sub': 'Guides pratiques sur la location, la vente, l\'immobilier et l\'import à Oran.',
    'blog.empty': 'Les premiers articles arrivent bientôt.', 'blog.read': 'Lire', 'blog.back': 'Retour au blog', 'blog.notfound': 'Article introuvable',
    'blog.cta': 'Une question sur nos services ?', 'blog.cta_btn': 'Nous contacter sur WhatsApp',
    'cd.badge': 'Transparence', 'cd.t1': 'Conditions de', 'cd.t2': 'location',
    'cd.sub': 'Pour garantir un service sérieux, sécurisé et confortable pour tous, voici nos conditions générales de location.',
    'cd.c1t': 'Âge minimum : 35 ans', 'cd.c1d': 'Nous demandons un âge minimum de 35 ans afin d\'assurer une conduite responsable, conformément aux exigences de nos assurances.',
    'cd.c2t': 'Aucune caution exigée', 'cd.c2d': 'Contrairement à la plupart des agences, nous ne demandons aucune caution. La confiance est au cœur de notre service.',
    'cd.c3t': 'Passeport conservé', 'cd.c3d': 'Votre passeport sera conservé pendant toute la durée de la location et vous sera restitué à la remise du véhicule.',
    'cd.c4t': 'Acompte requis', 'cd.c4d': 'Un acompte équivalent à 3 jours de location est demandé pour confirmer et bloquer votre véhicule. Ce montant est déduit du prix total lors de la remise des clés.',
    'cd.important': 'Important',
    'cd.important_d': 'Toute réservation effectuée par une personne de moins de 35 ans sera automatiquement refusée. En cas de fausse déclaration d\'âge, la réservation sera annulée sans remboursement de l\'acompte.',
    'cd.cta_q': 'Vous avez pris connaissance de nos conditions ?',
    // Conditions — intro WhatsApp + sections services
    'cd.intro_t': 'Tout passe par WhatsApp',
    'cd.intro_d': 'Que vous souhaitiez louer, acheter, ou mettre votre voiture, votre bien ou autre sur notre site — tout passe par notre WhatsApp. Vous nous contactez, puis c\'est nous qui nous occupons de la mise en ligne, des photos, de l\'annonce et de la mise en relation avec les clients. Aucune création de compte requise.',
    'cd.sec_rental': 'Location de voiture',
    'cd.sec_sale': 'Vente de véhicules',
    'cd.sec_immo': 'Immobilier (location & vente)',
    'cd.sec_owner': 'Propriétaires & vendeurs',
    'cd.sale1': 'Les véhicules à vendre sont publiés après vérification des informations fournies.',
    'cd.sale2': 'Le prix, l\'état et les documents sont confirmés avec le vendeur avant publication.',
    'cd.sale3': 'L\'achat se conclut directement entre les parties ; nous facilitons la mise en relation.',
    'cd.sale4': 'Un acompte peut être demandé pour réserver un véhicule, selon accord.',
    'cd.immo1': 'Les biens (location ou vente) sont publiés après accord avec le propriétaire.',
    'cd.immo2': 'Caution, charges, durée et conditions sont indiquées sur chaque annonce.',
    'cd.immo3': 'Pour la location longue durée, un contrat écrit est établi entre les parties.',
    'cd.immo4': 'Pour la vente, les démarches et frais éventuels sont précisés avant tout engagement.',
    'cd.owner1': 'Pour mettre votre voiture ou votre bien en ligne, contactez-nous sur WhatsApp.',
    'cd.owner2': 'Nous nous occupons de la mise en ligne, des photos et de la mise en avant.',
    'cd.owner3': 'Vous pouvez demander une estimation gratuite avant publication.',
    'cd.owner4': 'Les conditions finales (commission, mise en avant, gestion) sont confirmées par écrit.',
  },
};

// ── Localisation des VALEURS de fiches (carburant, boîte, catégorie, état) ──────
// Vocabulaire fixe → traduction instantanée (pas d'appel API). Insensible à la casse.
const VALUE_MAP = {
  // carburant
  essence:    { ar: 'بنزين',   en: 'Petrol', es: 'Gasolina' },
  diesel:     { ar: 'ديزل',    en: 'Diesel', es: 'Diésel' },
  hybride:    { ar: 'هجين',    en: 'Hybrid', es: 'Híbrido' },
  hybrid:     { ar: 'هجين',    en: 'Hybrid', es: 'Híbrido' },
  electrique: { ar: 'كهربائية', en: 'Electric', es: 'Eléctrico' },
  'électrique': { ar: 'كهربائية', en: 'Electric', es: 'Eléctrico' },
  gpl:        { ar: 'غاز',     en: 'LPG', es: 'GLP' },
  // boîte
  automatique:{ ar: 'أوتوماتيك', en: 'Automatic', es: 'Automático' },
  manuelle:   { ar: 'يدوية',   en: 'Manual', es: 'Manual' },
  manuel:     { ar: 'يدوي',    en: 'Manual', es: 'Manual' },
  // catégorie
  citadine:   { ar: 'مدينة',   en: 'City car', es: 'Utilitario' },
  berline:    { ar: 'سيدان',   en: 'Sedan', es: 'Berlina' },
  suv:        { ar: 'دفع رباعي', en: 'SUV', es: 'SUV' },
  utilitaire: { ar: 'نفعية',   en: 'Van', es: 'Furgoneta' },
  premium:    { ar: 'بريميوم', en: 'Premium', es: 'Premium' },
  luxe:       { ar: 'فخامة',   en: 'Luxury', es: 'Lujo' },
  buggy:      { ar: 'باغي', en: 'Buggy', es: 'Buggy' },
  quad:       { ar: 'كواد', en: 'Quad bike', es: 'Quad' },
  moto:       { ar: 'دراجة نارية', en: 'Motorbike', es: 'Moto' },
  scooter:    { ar: 'سكوتر', en: 'Scooter', es: 'Scooter' },
  'jet-ski':  { ar: 'جت سكي', en: 'Jet ski', es: 'Moto de agua' },
  bateau:     { ar: 'قارب', en: 'Boat', es: 'Barco' },
  autre:      { ar: 'مركبة أخرى', en: 'Other vehicle', es: 'Otro vehículo' },
  familiale:  { ar: 'عائلية', en: 'Family', es: 'Familiar' },
  monospace:  { ar: 'مونوسباس', en: 'Minivan', es: 'Monovolumen' },
  '4x4':      { ar: 'دفع رباعي', en: '4x4', es: '4x4' },
  cabriolet:  { ar: 'مكشوفة',  en: 'Convertible', es: 'Descapotable' },
  coupe:      { ar: 'كوبيه',   en: 'Coupe', es: 'Cupé' },
  // état (vente)
  occasion:   { ar: 'مستعملة', en: 'Used', es: 'Usado' },
  neuf:       { ar: 'جديدة',   en: 'New', es: 'Nuevo' },
  'très bon': { ar: 'حالة ممتازة', en: 'Very good', es: 'Muy bueno' },
  bon:        { ar: 'حالة جيدة', en: 'Good', es: 'Bueno' },
  'bon état': { ar: 'حالة جيدة', en: 'Good condition', es: 'Buen estado' },
  'très bon état': { ar: 'حالة جيدة جداً', en: 'Very good condition', es: 'Muy buen estado' },
  'excellent état': { ar: 'حالة ممتازة', en: 'Excellent condition', es: 'Excelente estado' },
  excellent:  { ar: 'حالة ممتازة', en: 'Excellent', es: 'Excelente' },
  'comme neuf': { ar: 'كالجديدة', en: 'Like new', es: 'Como nuevo' },
  'comme neuve': { ar: 'كالجديدة', en: 'Like new', es: 'Como nuevo' },
  'à réviser': { ar: 'تحتاج مراجعة', en: 'Needs servicing', es: 'Necesita revisión' },
  'hybride rechargeable': { ar: 'هجين قابل للشحن', en: 'Plug-in hybrid', es: 'Híbrido enchufable' },
};

// Textes français par défaut — l'admin « Textes du site » y ajoute dict-ar et dict-en pour afficher les originaux.
export const FR_TEXTS = DICT.fr;

/** Page écrite dans cette langue : ses textes sont déjà là, sur le serveur comme dans le navigateur. */
export const addDict = (l, d) => { DICT[l] = d; };

/** Télécharge les textes d'une langue avant de l'afficher (le français est toujours là). Échec réseau = exception, on garde la langue actuelle. */
export async function loadLang(l) {
  if (l === 'es') await loadEs();
  else if (l === 'ar' && !DICT.ar) DICT.ar = (await import('./dict-ar')).default;
  else if (l === 'en' && !DICT.en) DICT.en = (await import('./dict-en')).default;
}

// Remplacements saisis dans l'admin : site_settings.content.i18n = { 'nav.home': { fr, ar, en } }.
// Gardés en localStorage pour éviter que l'ancien texte clignote au chargement.
const OV_CACHE = 'i18n_overrides';

// « 1 véhicule », « 16 véhicules » : jamais « véhicule(s) »
export const plural = (n, word) => String(word || '').replace(/\(e?s\)/g, (m) => (n > 1 ? m.slice(1, -1) : ''));

export function localizeValue(value, lang) {
  if (!value) return '';
  if (lang === 'fr') { const s = String(value); return s.charAt(0).toUpperCase() + s.slice(1); }
  const k = String(value).trim().toLowerCase();
  const hit = VALUE_MAP[k];
  return (hit && hit[lang]) ? hit[lang] : value;
}

function applyDir(l) {
  if (typeof document === 'undefined') return;
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = l;
}

// Espagnol : proposé dans le menu dès qu'une agence est ouverte en Espagne (avant : seulement avec ?lang=es dans l'adresse).
const LANGS = ['fr', 'ar', 'en', 'es'];
// L'espagnol n'existe pas pour les visiteurs tant qu'aucune ville d'Espagne n'est ouverte
const hasEs = (rules) => !!rules?.agencies?.list.some((a) => a.country === 'ES');
export const menuLangs = (rules, lang) => [['fr', 'FR'], ['ar', 'ع'], ['en', 'EN'], ...(hasEs(rules) ? [['es', 'ES']] : [])];
const LangCtx = createContext({ lang: 'fr', setLang: () => {}, t: (k) => k, rules: DEFAULT_RULES, agency: null, setAgency: () => {}, setCar: () => {}, P: (s) => s });

export function LangProvider({ children, initialRules, agencyId, pageLang, carId }) {
  const [lang, setLangState] = useState(pageLang || 'fr');
  const [rules, setRules] = useState(initialRules || DEFAULT_RULES);
  const [ov, setOv] = useState(() => (typeof window === 'undefined' ? globalThis.__FIK_I18N : window.__FIK_I18N) || {}), [wantEs, setWantEs] = useState(false);
  // Ville de la page (fiche voiture, page ville) ou de la voiture choisie (réservation) ; null = Oran
  const [chosen, setAgency] = useState(null);
  const agency = rules.agencies?.list.find((a) => a.id === (chosen || agencyId)) || null;
  // 29/12 : la page parle d'UNE voiture → ses propres conditions partout (la caution d'un partenaire n'est pas la nôtre)
  const [car, setCar] = useState(null), about = car || carId || null;

  useEffect(() => {
    try { const c = window.__FIK_I18N !== undefined ? null : JSON.parse(localStorage.getItem(OV_CACHE) || 'null'); if (c && typeof c === 'object') setOv(c); } catch {}
    if (!supabase) return;
    supabase.from('site_settings').select('content, address, email, whatsapp, maps_url').eq('id', 1).single()
      .then(({ data }) => {
        if (!data) return;   // réglages illisibles : on garde ce qui est affiché
        const o = (data?.content?.i18n && typeof data.content.i18n === 'object') ? data.content.i18n : {};
        setOv(o);
        setRules(cleanRules(data?.content?.rules, data?.content?.agencies, data?.content?.partner_rules, data));
        try { localStorage.setItem(OV_CACHE, JSON.stringify(o)); } catch {}
      }, () => {});
  }, []);

  // ?lang=en|ar|fr dans l'adresse (liens des mails de démarchage, lien partagé) prime sur le choix mémorisé.
  useEffect(() => {
    if (pageLang) return;   // page écrite dans une langue : elle décide (effet plus bas)
    let saved = null;
    try { saved = new URLSearchParams(window.location.search).get('lang'); } catch {}
    if (!LANGS.includes(saved)) { try { saved = localStorage.getItem('lang'); } catch {} }
    else { try { localStorage.setItem('lang', saved); } catch {} }
    if (saved === 'es') setWantEs(true);
    else if (saved && saved !== 'fr' && LANGS.includes(saved)) loadLang(saved).then(() => { if (!picked.current) { setLangState(saved); applyDir(saved); } }, () => {});
  }, []);

  useEffect(() => {
    if (wantEs && hasEs(rules)) { setWantEs(false); loadEs().then(() => { setLangState('es'); applyDir('es'); }, () => {}); }
    else if (lang === 'es' && !hasEs(rules)) { setLangState('fr'); applyDir('fr'); }
  }, [wantEs, rules, lang]);

  // Page écrite en arabe ou en anglais : tout suit, et les pages suivantes restent dans cette langue
  useEffect(() => {
    if (!pageLang) return;
    picked.current = pageLang;
    try { localStorage.setItem('lang', pageLang); } catch {}
    loadLang(pageLang).then(() => { if (picked.current === pageLang) { setLangState(pageLang); applyDir(pageLang); } }, () => {});
  }, [pageLang]);

  const picked = useRef(null);   // dernier choix du visiteur : une langue plus lente à charger ne l'écrase pas
  const setLang = async (l) => {
    // La page existe vraiment dans cette langue (ou on quitte une page écrite en arabe / anglais) : on y va
    const alts = altsFor(window.location.pathname), to = l !== (pageLang || 'fr') && alts && (alts[l] || (pageLang && `${alts.fr}?lang=${l}`));
    if (to) { try { localStorage.setItem('lang', l); } catch {} window.location.assign(to); return; }
    setWantEs(false); picked.current = l;
    try { await loadLang(l); } catch { return; }   // dictionnaire pas chargé (réseau) : on garde la langue actuelle
    if (picked.current !== l) return;
    setLangState(l);
    try { localStorage.setItem('lang', l); } catch {}
    applyDir(l);
    // L'adresse suit la langue choisie : le lien copié ouvre la même version.
    try {
      const u = new URL(window.location.href);
      if (l === 'fr') u.searchParams.delete('lang'); else u.searchParams.set('lang', l);
      window.history.replaceState(window.history.state, '', u.pathname + u.search + u.hash);
    } catch {}
  };

  // t() : texte de l'admin s'il existe, sinon la traduction, fallback FR puis la clé — ne casse jamais
  const t = (key) => {
    const o = ov[key];
    const v = o && typeof o === 'object' && typeof o[lang] === 'string' ? o[lang].trim() : '';
    return ruleText(v || (DICT[lang] && DICT[lang][key]) || es(lang, DICT.fr[key]) || key, rules, about, agency);
  };

  return <LangCtx.Provider value={{ lang, setLang, t, rules, agency, setAgency, setCar, P: (x) => ruleText(x, rules, about, agency) }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);
