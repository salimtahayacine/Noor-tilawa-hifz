# Noor — tilawa & hifz en cercle

Application web (Next.js 16) pour suivre sa lecture (tilawa) et sa mémorisation (hifz) du Coran avec ses amies :
journal, points, classement du cercle, marque-pages, lecteur du Coran.

**Stack :** Next.js 16 (App Router) · Supabase (Auth + Postgres) · Drizzle ORM · Vercel.

## Comment ça marche (en 30 secondes)

- Chaque personne a **son compte** (Supabase Auth : e-mail + mot de passe).
- Le **propriétaire** (l'e-mail indiqué dans `OWNER_EMAIL`) crée le cercle, règle les objectifs et la notation,
  puis partage un **code d'invitation**. Les autres créent un compte et entrent ce code.
- Le serveur décide **qui est qui** à partir de la session : le navigateur ne choisit plus jamais « en tant que qui » on agit.
- Les **points sont toujours recalculés côté serveur** avec les règles du cercle.

| Qui | Peut faire |
| --- | --- |
| Visiteur sans compte | Voir la page de connexion. Rien d'autre (401 sur toute l'API). |
| Compte sans cercle | Entrer le code d'invitation. Rien d'autre (403). |
| Membre | Lire tout le cercle ; créer/supprimer **ses** sessions ; gérer **ses** repères et sa reprise de lecture ; modifier **son** profil ; exporter le CSV. |
| Propriétaire | Tout ce que fait un membre + régler le cercle, voir/régénérer le code, supprimer n'importe quelle session, retirer un membre, effacer les sessions d'exemple. |

---

## 1. Lancer en local

> Faites d'abord l'**étape A** de la section 2 (créer le projet Supabase) pour obtenir les valeurs de `.env.local`.

```bash
npm install
cp .env.example .env.local     # puis remplissez les valeurs (voir ci-dessous)
npm run db:migrate             # crée les tables dans Supabase
npm run dev                    # http://localhost:3000
```

Commandes utiles : `npm test` · `npm run typecheck` · `npm run lint` · `npm run build`.

> `npm run lint` signale 5 erreurs `react-hooks/set-state-in-effect` dans `quran-reader.tsx` et `circle-settings.tsx` :
> elles existaient déjà avant la migration (règle plus stricte de React 19) et ne bloquent pas le build.

---

## 2. Mise en ligne : Supabase puis Vercel

### Étape A — Créer le projet Supabase

1. <https://supabase.com/dashboard> → **New project**. Choisissez une **région proche de vos utilisatrices** (ex. *West EU – Paris*) et notez-la. Définissez un **mot de passe de base de données** (gardez-le dans un gestionnaire de mots de passe).
2. **Authentication → Sign In / Providers → Email** : laissez l'e-mail activé et **« Confirm email » activé** (c'est ce qui empêche quelqu'un de s'inscrire avec l'adresse du propriétaire sans la posséder).
3. **Authentication → URL Configuration** :
   - **Site URL** : l'adresse de production (ex. `https://noor-xxxx.vercel.app`, à compléter après l'étape C).
   - **Redirect URLs** : ajoutez `http://localhost:3000/auth/**`, `https://VOTRE-SITE/auth/**` (couvre `/auth/callback` et `/auth/recovery`), et si vous utilisez les déploiements de prévisualisation Vercel : `https://*-<votre-compte-ou-équipe>.vercel.app/auth/**`.
4. **E-mails** : le service e-mail intégré de Supabase est très limité en nombre d'envois par heure et sert surtout à tester. Pour un vrai cercle, configurez un SMTP (Authentication → Emails → SMTP Settings), sinon les confirmations peuvent tarder ou être refusées.
5. Récupérez les valeurs (bouton **Connect** en haut du tableau de bord) :
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (`sb_publishable_…`) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - **Transaction pooler** (port **6543**) → `DATABASE_URL` (remplacez `[YOUR-PASSWORD]` ; encodez les caractères spéciaux)
   - **Session pooler** (port **5432**) → `DATABASE_URL_MIGRATE` (pour les migrations depuis votre ordinateur, compatible IPv4)

6. Les clés de signature JWT asymétriques (défaut des nouveaux projets) permettent de vérifier la session localement, sans appel réseau à chaque requête. Avec l'ancien secret partagé (HS256), l'application fonctionne mais est plus lente.

> ⚠️ N'utilisez **jamais** la clé *secret* / *service_role* dans cette application : elle n'en a pas besoin et elle contourne toute la sécurité.

### Étape B — Créer les tables (migrations)

Depuis votre ordinateur, avec `.env.local` rempli :

```bash
npm run db:migrate
```

Cela applique `drizzle/0000_init.sql` (tables) puis `drizzle/0001_rls_et_droits.sql` (**Row Level Security** activé, accès fermé à la clé publique).
> **Base qui contient déjà les tables de l'ancienne version ?** `0000_init.sql` ne les écrase pas et échouera (« relation already exists »). Utilisez un projet Supabase neuf, ou supprimez d'abord les anciennes tables si vous n'avez pas besoin de leurs données. Les anciens membres n'avaient pas de compte et ne sont pas rattachés automatiquement.

Vérification : **Table Editor** → les 5 tables (`members`, `settings`, `sessions`, `bookmarks`, `reading_progress`) portent le badge « RLS enabled » ; **Security Advisor** ne signale aucune table *sans* RLS. Il peut afficher 5 messages **INFO « RLS enabled, no policy »** : c'est voulu (accès fermé à l'API publique, l'application passe par Drizzle).

### Étape C — Déployer sur Vercel

1. <https://vercel.com/new> → importez le dépôt GitHub. Framework détecté : **Next.js** (rien à changer).
2. **Environment Variables** (Production, et Preview si besoin) :

   | Nom | Valeur | Secrète ? |
   | --- | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | URL du projet | non (publique) |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | clé `sb_publishable_…` | non (publique) |
   | `DATABASE_URL` | Transaction pooler (6543) | **oui** |
   | `OWNER_EMAIL` | e-mail du propriétaire | **oui** (marquer *Sensitive*) |
   | `DATABASE_SSL_CA` | certificat racine Supabase (optionnel, recommandé) | oui |

   `DATABASE_URL_MIGRATE` n'est **pas** nécessaire sur Vercel.
3. **Settings → Functions → Function Region** : choisissez la région **la plus proche de celle de Supabase** (ex. Paris `cdg1` si Supabase est à Paris). Par défaut Vercel est aux États-Unis : sans ce réglage chaque requête traverse l'Atlantique.
4. **Deploy**. Puis revenez dans Supabase compléter **Site URL** et **Redirect URLs** avec l'adresse définitive.

> Les déploiements de prévisualisation Vercel utilisent les variables « Preview ». Évitez de les pointer sur la base de production : créez un second projet Supabase pour les tests, ou limitez les variables à « Production ».

### Étape D — Premier démarrage (dans cet ordre)

1. Ouvrez le site → **Créer un compte** avec l'e-mail égal à `OWNER_EMAIL` → confirmez l'e-mail → **Créer le cercle** (vous êtes propriétaire). **Faites-le avant d'inviter qui que ce soit**, et gardez « Confirm email » activé dans Supabase : c'est lui qui garantit que personne ne peut se faire passer pour le propriétaire.
2. Page **Cercle** → *Inviter des amies* → **Afficher le code** → *Partager l'invitation*.
3. Vos amies créent un compte, confirment leur e-mail, puis entrent le code.

### Vérifications après déploiement

```bash
curl https://VOTRE-SITE/api/health                 # {"ok":true}
curl -i https://VOTRE-SITE/api/dashboard           # 401 « Connexion requise. »
# L'API publique de Supabase ne doit rien laisser passer :
curl "https://VOTRE-PROJET.supabase.co/rest/v1/members?select=*" \
  -H "apikey: VOTRE_CLE_PUBLISHABLE" -H "Authorization: Bearer VOTRE_CLE_PUBLISHABLE"
# → erreur « permission denied » (ou liste vide) : jamais de données
```

---

## 3. Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| `DATABASE_URL est invalide` | mot de passe avec `@ : / ? # %` | l'encoder (`encodeURIComponent`) |
| Requêtes qui bloquent / `CONNECT_TIMEOUT` | URL en port 5432 ou connexion directe depuis Vercel | utiliser le **Transaction pooler 6543** |
| `prepared statement … does not exist` | idem, via le pooler en mode transaction | ne pas utiliser `.prepare()` de Drizzle |
| `self-signed certificate in certificate chain` | `sslmode=verify-full` ou CA manquante | laissez le code gérer SSL (il retire `sslmode`) ou fournissez `DATABASE_SSL_CA` |
| Boucle de redirection vers `/login` | cookies bloqués, ou URL du site différente du *Site URL* | vérifier les URLs Supabase |
| Le lien de confirmation renvoie « invalide ou expiré » | ouvert sur un autre appareil/navigateur | l'ouvrir sur celui de l'inscription, ou se connecter (le compte est confirmé) |
| « Ce cercle n'est pas encore ouvert » | `OWNER_EMAIL` absent/différent, ou e-mail non confirmé | corriger la variable, redéployer |
| E-mails de confirmation qui n'arrivent pas | limite du service e-mail de Supabase | configurer un SMTP |

---

## 4. Sécurité : ce qui est en place, ce qui reste à faire

**En place**
- Authentification Supabase ; identité vérifiée côté serveur (`getClaims()`), jamais lue dans le corps des requêtes.
- Autorisations en code serveur (`src/lib/auth/policy.ts`) + test qui échoue si une route API n'a pas de garde (`tests/surface.test.ts`).
- RLS activé sans policy sur toutes les tables + privilèges retirés à `anon` / `authenticated` (l'API Data de Supabase ne donne accès à rien).
- Points, durée, dates et plages de versets validés côté serveur ; quota de 50 sessions / 24 h / membre.
- Contrôle d'origine (anti-CSRF) sur toutes les écritures, cookies `SameSite=Lax`, en-têtes de sécurité.
- Export CSV protégé contre l'injection de formules.
- Code d'invitation comparé en temps constant, régénérable.

**Limites connues / pour aller plus loin**
- « Mot de passe oublié » est implémenté (`/login/reset` → e-mail → `/auth/recovery` → `/reset/nouveau`) mais, comme tout le flux e-mail, il n'a pas pu être testé contre un vrai projet Supabase : essayez-le une fois après le déploiement.
- Retirer un membre supprime ses données mais pas son compte Supabase : il peut revenir avec le même code. **Régénérez le code d'invitation après un retrait.** Son e-mail reste dans Supabase → Authentication → Users (supprimez-le là si besoin).
- N'importe qui peut créer un compte Supabase (il n'aura accès à rien sans le code) ; en cas d'abus, le quota d'e-mails peut saturer : configurez un SMTP dédié, ou activez un captcha (Authentication → Attack Protection).
- Le plafond « 8 membres » et « un seul propriétaire » repose sur un verrou de base (`pg_advisory_xact_lock`) et un index unique ; le verrou n'a pas pu être testé sous vraie concurrence (PGlite exécute les transactions l'une après l'autre).
- Un membre peut gonfler ses points avec des sessions invraisemblables (jusqu'à 50 par jour, 1000 versets chacune, 0 minute) : le serveur recalcule les points mais ne juge pas la plausibilité. Le propriétaire peut supprimer ces sessions.
- Pas de limite de tentatives sur le code d'invitation (10 caractères ≈ 5×10¹⁴ combinaisons : infaisable à la main, mais un *rate limiting* — p. ex. Vercel Firewall — serait un plus).
- Les cookies de session sont lisibles par le JavaScript de la page (choix standard de `@supabase/ssr`) : une faille XSS les exposerait. Une *Content-Security-Policy* stricte avec nonces est la prochaine étape.
- Les semaines et séries (« streaks ») sont calculées en **UTC** sur Vercel : une session faite juste après minuit (heure locale) peut compter la veille/le lendemain.
- Le tableau de bord recharge toutes les sessions toutes les 15 s : à paginer si le cercle accumule des milliers de sessions.
- Les anciennes données créées avant l'authentification (membres sans compte) ne sont pas rattachées à un utilisateur ; le propriétaire peut les retirer.
- Si plus tard vous interrogez les tables avec `supabase-js` depuis le navigateur, il faudra écrire de vraies *policies* RLS (`auth.uid()`), chaque nouvelle table devant aussi retirer les privilèges à `anon`/`authenticated`.

## 5. Structure du code

```
src/proxy.ts                    # rafraîchit la session Supabase, redirige les visiteurs vers /login
src/lib/supabase/               # clients navigateur / serveur / proxy
src/lib/auth/                   # session vérifiée, garde (requireActor/requireOwner), politique de droits, anti-CSRF
src/lib/circle.ts               # inscription dans le cercle (propriétaire, code, limite de 8)
src/db/                         # schéma Drizzle, connexion adaptée au serverless
drizzle/                        # migrations SQL (tables + RLS)
src/app/(app)/                  # pages réservées aux membres
src/app/login, /rejoindre, /auth/callback
src/app/api/                    # routes API (toutes gardées)
tests/                          # personas (propriétaire, amie, membre malveillant, visiteur) + RLS + surface API
```
