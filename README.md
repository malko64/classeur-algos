# Classeur d'algos

Application web mobile pour ranger ses algorithmes de speedcubing sous forme de captures d'écran, classées par épreuve officielle WCA et par sous-catégorie, avec un glossaire par épreuve.

**Adresse :** https://malko64.github.io/classeur-algos/

- Fonctionne dans n'importe quel navigateur (iPhone, Android, ordinateur), sans installation.
- « Ajouter à l'écran d'accueil » pour l'utiliser comme une app, même hors connexion.
- Sans compte, les captures restent sur l'appareil. Avec un compte (e-mail ou WCA), elles sont sauvegardées en ligne et synchronisées entre appareils.

---

## Activer les comptes (à faire une seule fois)

Les comptes utilisent **Supabase** (gratuit : 1 Go d'images, soit plusieurs milliers de captures). Tant que ce n'est pas fait, l'application marche normalement, sans compte.

### 1. Créer le projet Supabase
1. Allez sur https://supabase.com, cliquez sur **Start your project** et connectez-vous (le bouton « Continue with GitHub » marche).
2. **New project** : nom `classeur-algos`, choisissez un mot de passe de base de données (gardez-le), région **Europe (Paris ou Frankfurt)**. Créez.

### 2. Créer la base de données
1. Menu de gauche : **SQL Editor** → **New query**.
2. Collez tout le contenu du fichier [`supabase/setup.sql`](supabase/setup.sql), puis **Run**. Le message « Success » doit s'afficher.

### 3. Régler les adresses de connexion
**Authentication** → **URL Configuration** :
- **Site URL** : `https://malko64.github.io/classeur-algos/`
- **Redirect URLs** → Add URL : `https://malko64.github.io/classeur-algos/`

### 4. Brancher l'application
**Project Settings** → **API Keys** (ou **API**) : copiez
- l'**URL du projet** (`https://xxxx.supabase.co`, aussi dans **Data API**) ;
- la clé **publishable** (ou **anon public**).

Ces deux valeurs sont publiques par conception (la sécurité vient des règles de la base). Collez-les dans `index.html`, dans `window.CLASSEUR_CFG` (`supabaseUrl` et `supabaseKey`), ou envoyez-les à Claude. **Ne partagez jamais la clé « secret » / « service_role ».**

À partir de là, la connexion par e-mail fonctionne.

### 5. (Optionnel) Connexion avec la WCA
1. Sur https://www.worldcubeassociation.org/oauth/applications (connecté à votre compte WCA) → **New Application** :
   - Name : `Classeur d'algos`
   - Redirect URI : `https://malko64.github.io/classeur-algos/`
   - Scopes : `public`
   Notez l'**Application ID (UID)** et le **Secret**.
2. Dans Supabase : **Edge Functions** → **Deploy a new function** → **Via Editor**. Nom : `wca-login`. Remplacez le code par celui de [`supabase/functions/wca-login/index.ts`](supabase/functions/wca-login/index.ts), puis **Deploy**.
3. Dans les réglages de la fonction `wca-login`, **désactivez « Verify JWT »** (la fonction vérifie elle-même le code WCA).
4. **Edge Functions** → **Secrets** : ajoutez `WCA_CLIENT_ID` (l'UID) et `WCA_CLIENT_SECRET` (le Secret).
5. Mettez l'UID dans `wcaClientId` de `window.CLASSEUR_CFG` (ou envoyez-le à Claude). Le Secret, lui, reste uniquement dans Supabase.

### Bon à savoir
- Sur l'offre gratuite, un projet Supabase sans aucune visite pendant 7 jours est mis en pause ; un clic sur **Restore** dans le tableau de bord le relance. Les captures restent toujours aussi sur les téléphones.
- Les e-mails de confirmation envoyés par Supabase sont limités à quelques-uns par heure. Pour beaucoup d'utilisateurs, branchez un service d'envoi (Authentication → Emails → SMTP).
- Les modèles d'e-mails peuvent être traduits en français dans Authentication → Emails.
