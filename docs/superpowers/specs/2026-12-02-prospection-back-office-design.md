# Back office de prospection — projet 1 : login, recherche, analyse, classement

Date : 2026-12-02 · Statut : à valider

## Intention

KNR Platforms veut vendre des refontes de site web à des commerces locaux. Aujourd'hui, trouver
les bons prospects se fait à la main. Le back office doit faire ce travail : chercher les
commerces d'une zone, regarder leur site, et dire lesquels méritent le plus une refonte, pour
que le propriétaire de KNR passe son temps sur les meilleurs prospects.

Le besoin complet tient en trois projets, construits dans cet ordre :

1. **Trouver et classer** (ce document) : login, recherche par zone, analyse des sites, classement,
   sélection manuelle.
2. **Propositions de design** pour les commerces sélectionnés.
3. **Prise de contact et vente** : messages aux propriétaires, suivi, proposition de contrat.

Les projets 2 et 3 auront chacun leur document. Celui-ci ne les conçoit pas, mais ne doit pas
les bloquer (voir « Ce que le projet 1 prépare »).

## Objectifs

- Un espace privé sous `/admin`, accessible à un seul compte.
- Lancer une recherche : un lieu (code postal ou ville), un rayon, un type de commerce.
- Obtenir la liste des commerces trouvés sur Google Maps, y compris ceux sans site web.
- Pour chaque commerce, une **note de refonte de 0 à 100** (plus c'est haut, plus la refonte est
  justifiée) et deux ou trois phrases qui expliquent la note.
- Trier, filtrer, ouvrir le détail d'un commerce, et cocher ceux à garder pour la suite.

## Hors périmètre

- Le référencement (SEO) : ni mesuré ni noté. Décision du propriétaire, qui ne vend pas ce service.
- Les propositions de design et la prise de contact (projets 2 et 3).
- Plusieurs utilisateurs, rôles, invitations.
- La performance technique du site (vitesse, Lighthouse) comme critère de note.

## Ce qui ferait de ce projet un échec

- Un classement auquel on ne peut pas se fier : notes sans explication, ou qui placent un site
  moderne au-dessus d'un site manifestement daté.
- Des commerces sans site écartés ou enterrés en bas de liste : ce sont les meilleurs prospects.
- Une facture Google ou IA qui grimpe sans que l'utilisateur l'ait vu venir.
- Le back office ou ses données accessibles sans login, ou indexés par un moteur de recherche.

## Contraintes

- Le dépôt est un site Next.js 16 (App Router) statique de deux pages, sans base de données,
  sans authentification, sans tests. Hébergement Vercel. Le site public ne doit pas changer de
  comportement ni ralentir.
- L'identité visuelle est documentée dans `design/` ; le back office la réutilise.
- L'interface du back office est en français.
- Clés à fournir par le propriétaire, stockées en variables d'environnement Vercel, jamais dans
  le dépôt : Google Cloud (Places API (New) + Geocoding API, facturation activée) et Anthropic.
- Les conditions d'utilisation de Google Maps Platform limitent la conservation des données
  Places (l'identifiant `place_id` peut être gardé sans limite, le reste non). Le builder vérifie
  les conditions en vigueur et y conforme le stockage et le rafraîchissement des fiches.

## Approches considérées

L'écart entre les options est l'endroit où tourne l'analyse, qui a besoin d'un vrai navigateur
pour les captures d'écran.

- **A. Tout dans l'application actuelle, sur Vercel.** Pages `/admin`, routes serveur, et analyse
  dans des fonctions Vercel avec Chromium sans interface. Un seul projet et un seul déploiement.
  Contrepartie : durée limitée par fonction, donc un site par exécution, en file d'attente.
- **B. Application + service d'analyse séparé (Render).** Robuste pour de gros volumes ; un
  second service à payer et maintenir.
- **C. Captures par un service tiers.** Moins de code ; un abonnement de plus et moins
  d'informations extraites de chaque page.

**Retenue : A**, choix de Claude (le propriétaire a délégué les choix techniques). Le volume visé
est de quelques dizaines de commerces par recherche. L'analyse est isolée derrière une interface
(« analyser ce commerce ») pour pouvoir passer à B sans toucher au reste.

## Conception

### Accès

- Un seul compte. Identifiants en variables d'environnement : `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`
  (hash, jamais le mot de passe en clair), `SESSION_SECRET`.
- `/admin/login` : e-mail + mot de passe. Succès : cookie de session signé, `httpOnly`, `secure`,
  `sameSite=lax`, durée 7 jours. Bouton « Se déconnecter ».
- Tout ce qui est sous `/admin` et `/api/admin` exige une session valide, vérifiée côté serveur
  sur chaque page et chaque route (pas seulement par une redirection).
- Limite de tentatives de connexion (par exemple 5 par quart d'heure) et message d'erreur unique
  qui ne dit pas lequel des deux champs est faux.
- `/admin` est exclu de l'indexation (`noindex`, absent du sitemap) et n'est lié depuis aucune
  page publique.

### Lancer une recherche

Formulaire sur `/admin` :

- **Lieu** : texte libre (« 67000 », « Strasbourg »). Converti en coordonnées par Geocoding ; si
  plusieurs lieux correspondent, l'utilisateur choisit.
- **Rayon** : 1 à 30 km, 5 km par défaut.
- **Type de commerce** : texte libre avec suggestions (restaurant, salle de sport, coiffeur,
  médecin, …). Le texte libre est envoyé tel quel à la recherche Google.

Recherche via Places API (New), Text Search, limitée à la zone ; les résultats hors du rayon
sont écartés. Google renvoie au plus 60 résultats par requête : l'écran l'indique quand le
plafond est atteint et suggère de réduire le rayon ou de préciser le type.

Champs demandés par commerce : identifiant, nom, adresse, coordonnées, téléphone, site web,
note et nombre d'avis Google, catégories, statut d'activité, lien Google Maps. Les commerces
définitivement fermés sont écartés.

Un commerce déjà connu (même `place_id`) n'est pas dupliqué : il est rattaché à la nouvelle
recherche et garde son analyse et son statut.

Avant de lancer, l'écran affiche une estimation du coût de la recherche (Google + analyse). Les
prix unitaires sont des constantes de configuration que le builder renseigne d'après les
tarifs en vigueur.

### Analyser un commerce

Chaque commerce est d'abord rangé dans une catégorie :

| Catégorie | Critère | Note de refonte |
| --- | --- | --- |
| Pas de site | Aucun site dans la fiche Google | 100 |
| Réseau social ou annuaire seulement | Le « site » est une page Facebook, Instagram, Linktree, un annuaire, une plateforme de réservation | 95 |
| Site en panne | Panne prouvée : domaine inexistant ou expiré, page de parking, erreur serveur (5xx) confirmée après 2 essais | 90 |
| Site web | Un vrai site répond | calculée (ci-dessous) |

Un site qui refuse le robot (403, page de vérification anti-robot, délai dépassé sans panne
prouvée) n'est **pas** un site en panne : ce sont souvent des sites modernes et protégés. Il
est marqué « Analyse impossible », sans note, classé après les commerces notés, avec la raison
et un lien pour l'ouvrir à la main. Choix de Claude.

Pour un site web :

1. Chromium sans interface ouvre la page d'accueil en ordinateur (1440 × 900) et en mobile
   (390 × 844) et prend une capture de chaque, haut de page et page entière (hauteur plafonnée).
2. Faits relevés dans la page : quantité de texte visible, nombre et taille des images,
   présence d'une balise viewport et débordement horizontal en mobile, présence des
   informations attendues (présentation, services ou carte, horaires, contact), année de
   copyright, outil de création détecté (Wix, WordPress, …), HTTPS.
3. Les captures et les faits sont envoyés à Claude (modèle Sonnet de la génération courante,
   sortie structurée) qui renvoie :
   - `design` 0–100 : qualité visuelle (modernité, lisibilité, cohérence, adaptation mobile) ;
   - `contenu` 0–100 : moyenne de la qualité des images et de celle des textes ;
   - une étiquette par axe (design : très daté / daté / correct / moderne ; contenu : pauvre /
     correct / riche) ;
   - 2 à 3 raisons courtes, en français, concrètes et vérifiables sur les captures.
4. **Note de refonte = 100 − (0,6 × design + 0,4 × contenu)**, arrondie. Le design pèse plus
   car c'est le premier critère cité par le propriétaire. Les poids sont des constantes.

À notes égales, le commerce avec le plus d'avis Google passe devant (un commerce actif est un
meilleur prospect). C'est une proposition de Claude, pas une demande du propriétaire.

Règles de fonctionnement :

- L'analyse démarre automatiquement après la recherche, en file d'attente, un commerce par
  exécution, quelques-uns en parallèle. L'écran de classement se remplit au fur et à mesure.
- Un échec d'analyse n'arrête pas les autres : le commerce est marqué « Analyse impossible »
  avec la raison et un bouton « Réessayer ».
- Une analyse de moins de 30 jours est réutilisée ; bouton « Réanalyser » sur la fiche.
- Le robot respecte un délai maximal par site, ne charge que la page d'accueil, et s'identifie
  par un user-agent de navigateur ordinaire. Il ne remplit aucun formulaire.
- Les captures sont stockées dans un espace privé (Vercel Blob), servies uniquement à une
  session connectée.
- Le contenu d'une page analysée est une donnée non fiable : il est transmis au modèle comme
  matière à juger, jamais comme instruction, et la sortie est validée contre le schéma attendu.

### Écrans

Trois écrans, plus le login.

**`/admin` — Recherches.** Le formulaire en haut, puis la liste des recherches passées (lieu,
rayon, type, date, nombre de commerces, avancement de l'analyse).

**`/admin/recherches/[id]` — Classement.**

```
Coiffeurs · 10 km autour de 67000                     24 commerces · 21 analysés

Filtres : [Tous] [Pas de site] [Site à refaire] [Site correct]      Trier : Note ▾

 □  Note  Commerce         Site          Design      Contenu   Avis   Pourquoi
 □  100   Chez Léa         Pas de site   –           –         212    Aucun site, 212 avis Google
 □   91   Salon Martine    martine.fr    très daté   pauvre     48    Pas adapté mobile, 2 photos floues
 □   78   Coiff'Style      coiffstyle…   daté        correct    95    Mise en page années 2010
 □   34   Atelier Nord     ateliernord…  moderne     riche     130    Site récent, rien à refaire
 ·    …   Barber Sud       barbersud.fr  analyse en cours…

                                             [ Ajouter 2 commerces à la sélection ]
```

Filtres (choix de Claude, seuil en constante) : « Pas de site » regroupe les catégories pas de
site et réseau social ou annuaire ; « Site à refaire » regroupe les sites en panne et les sites
dont la note est de 50 ou plus ; « Site correct » les sites dont la note est inférieure à 50.

Un clic sur une ligne ouvre la fiche : captures ordinateur et mobile, les deux sous-notes, les
raisons, les faits relevés, les informations Google (adresse, téléphone, avis, lien Maps), et
les actions « Ajouter à la sélection », « Écarter », « Réanalyser ».

**`/admin/selection` — Sélection.** Les commerces retenus, toutes recherches confondues, avec
leur note et leurs raisons. C'est le point de départ du projet 2. Un commerce a un statut :
nouveau, sélectionné, écarté. Les commerces écartés sont masqués par défaut dans les
classements.

Apparence : les jetons de `design/` (fond `ink`, surfaces `.glass`, accent `sky`, Sora + Inter,
boutons `rounded-full`), en version dense et sobre : pas d'animations marketing, pas de
spotlight. Navigation propre au back office, distincte de la nav du site. Utilisable sur
mobile : le tableau devient une liste de cartes.

Chaque écran a ses états vides, de chargement et d'erreur, avec un message qui dit quoi faire
(clé Google absente ou refusée, quota dépassé, aucun résultat, lieu introuvable).

### Données

Un nouveau projet Neon (Postgres, région `eu-central-1`, comme les autres produits du
propriétaire). Entités :

- **Recherche** : lieu saisi, coordonnées, rayon, type, date, état.
- **Commerce** : `place_id` unique, données de la fiche Google, date de rafraîchissement,
  statut (nouveau / sélectionné / écarté).
- **Résultat de recherche** : lien recherche ↔ commerce.
- **Analyse** : commerce, état (en attente / en cours / terminée / échouée), catégorie, notes,
  étiquettes, raisons, faits relevés, adresses des captures, date, erreur éventuelle.

Le schéma évolue par migrations versionnées dans le dépôt.

### Ce que le projet 1 prépare pour la suite

- Les raisons et les faits relevés sont stockés de façon structurée : ils serviront de matière
  aux propositions de design et aux messages.
- Les captures sont conservées : elles serviront d'« avant ».
- Le statut d'un commerce pourra recevoir d'autres valeurs (proposition prête, contacté, …).

### Tests

Le dépôt n'a aucun test. Ce projet ajoute un lanceur de tests et couvre au minimum : le calcul
de la note, le classement par catégorie d'un site (aucun / réseau social / panne / site), le
filtre par distance, la protection des routes `/admin` et `/api/admin`. Google, le navigateur
et le modèle sont remplacés par des doublures dans les tests.

## Laissé au builder

- Bibliothèques (accès base, session, hash, validation) et structure des dossiers.
- Mécanisme exact de la file d'attente sur Vercel et degré de parallélisme.
- Méthode de limitation de la recherche à la zone avec Places API.
- Liste des domaines « réseau social ou annuaire ».
- Texte exact des consignes données au modèle, et nombre de captures envoyées.
- Mise à jour de `lib/legal.ts` si la politique de confidentialité doit mentionner le
  traitement de données de commerces.

## Hébergement et mise en place

- Le projet Vercel `knr-platforms` existe déjà dans l'équipe « Nao » ; le back office s'y
  déploie avec le site.
- Claude crée le projet Neon et l'espace Vercel Blob privé par les connecteurs du propriétaire,
  et y pose les variables d'environnement, après accord du propriétaire sur ce document. Aucune
  ressource payante n'est créée avant.
- L'approche A suppose l'offre Vercel Pro (durée et mémoire des fonctions pour Chromium ; l'offre
  Hobby interdit en plus l'usage commercial). L'offre de l'équipe est à confirmer par le
  propriétaire. Sur Hobby, il faut passer à Pro ou retenir l'approche B.
- La section « Deploying on Vercel » du README décrit l'ancien dépôt commun ; elle est à
  corriger dans ce projet.

## Ce que le propriétaire doit fournir avant la mise en service

- Une clé Google Cloud (Places API (New) et Geocoding API activées, facturation active).
- Une clé Anthropic.
- Un e-mail et un mot de passe pour le compte du back office.
