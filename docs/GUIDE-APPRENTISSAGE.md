# Guide d'apprentissage — passer Noor d'« app locale ouverte à tous » à « app en ligne, privée et sécurisée »

> Public : toi, Salim, qui veux **comprendre** ce qui a été fait, pas seulement l'utiliser.
> Chaque partie suit le même fil : **Quoi → Pourquoi → Comment → Méthode → Commandes → Vérification → À retenir.**

---

## 0. Le problème de départ en une phrase

Avant, Noor faisait confiance au **navigateur** pour dire « je suis Yasmine ». N'importe qui pouvait envoyer
`{"memberId": 2}` à l'API et écrire, modifier ou supprimer au nom d'un autre. Et la base PostgreSQL vivait sur ton
ordinateur : rien n'était vraiment « en ligne ».

**Règle d'or de toute la migration : le serveur ne croit jamais ce que dit le client sur son identité ou ses droits.**

---

## 1. La carte du système

```
Navigateur ──(cookie de session Supabase)──▶ Vercel (Next.js)
                                               │  1. proxy.ts : rafraîchit la session, renvoie les visiteurs vers /login
                                               │  2. route API : requireActor() → « qui es-tu ? » (JWT vérifié)
                                               │  3. policy.ts : « as-tu le droit ? »
                                               │  4. Drizzle ──(Transaction pooler :6543)──▶ Postgres Supabase
Supabase Auth ◀── connexion / inscription / e-mail de confirmation
Supabase API Data (REST public) ──✖ fermée : RLS activé, aucun privilège pour anon/authenticated
```

Trois couches de protection, chacune suffisante pour arrêter un type d'attaque :

| Couche | Où | Arrête quoi |
| --- | --- | --- |
| Authentification | `src/proxy.ts`, `src/lib/auth/session.ts` | les visiteurs sans compte |
| Autorisation | `src/lib/auth/actor.ts`, `policy.ts`, clauses `WHERE member_id = …` | un membre qui veut agir sur un autre |
| Base de données | RLS + privilèges + contraintes CHECK (`drizzle/*.sql`) | quelqu'un qui contournerait l'app (API REST de Supabase) ou une donnée absurde |

---

## 2. Connexion à la base en serverless (Vercel + pooler Supabase)

**Quoi.** `src/db/connection.ts` + `src/db/index.ts`.

**Pourquoi.** Sur un serveur classique, une app garde ~10 connexions ouvertes vers Postgres. Sur Vercel, chaque
« instance » de fonction a son propre pool, et il peut y avoir des dizaines d'instances qui naissent et meurent :
10 connexions × 30 instances = base saturée (Postgres n'accepte que quelques dizaines de connexions).
Supabase fournit un **pooler** (Supavisor) : un répartiteur qui partage quelques vraies connexions entre des milliers de clients.

**Comment.**
- On utilise l'URL du **Transaction pooler** (port **6543**) pour l'application.
- `max: 1` connexion par instance : le pooler fait déjà le travail de partage.
- En mode transaction, le pooler ne supporte pas les **requêtes préparées nommées** : Drizzle + `pg` n'en créent pas, sauf si on appelle `.prepare()` — on s'interdit de le faire.
- **SSL** : `pg` interprète `sslmode=require` comme « vérifier le certificat » et échoue avec Supabase. On retire `sslmode` de l'URL et on fixe `ssl` nous-mêmes : chiffré (et vérifié si tu fournis `DATABASE_SSL_CA`).
- `attachDatabasePool` (paquet `@vercel/functions`) ferme proprement les connexions inactives avant que Vercel « gèle » l'instance.
- Le client est créé **à la première requête** (Proxy) et non à l'import : `next build` n'a pas besoin de la base.
- Les migrations utilisent une autre URL (`DATABASE_URL_MIGRATE`, **Session pooler** 5432) car elles font des opérations qui aiment une vraie session.

**Méthode.** Lire la doc officielle « Connecting to Postgres » de Supabase (section serverless) et traduire chaque
recommandation en une ligne de config testable (`src/db/connection.test.ts`).

**Commandes / vérification.** `npx vitest run src/db/connection.test.ts` · en prod : `curl https://TON-SITE/api/health` → `{"ok":true}`.

**À retenir.** *Serverless = beaucoup de petites instances = il faut un pooler en face, 1 connexion par instance, pas de prepared statements.*

---

## 3. Les migrations Drizzle

**Quoi.** Le dossier `drizzle/` : `0000_init.sql` (tables) et `0001_rls_et_droits.sql` (sécurité).

**Pourquoi.** Une migration est un **journal versionné** des changements de la base : n'importe qui (toi, un ami
développeur, la CI) peut reconstruire la même base à l'identique. Avant, il n'y avait pas de dossier de migrations :
la base d'un ordinateur n'était pas reproductible.

**Comment.**
1. On décrit les tables en TypeScript (`src/db/schema.ts`).
2. `drizzle-kit generate` compare au dernier état et écrit le SQL.
3. `drizzle-kit migrate` applique les fichiers pas encore appliqués (et note lesquels dans la base).
4. Pour ce qui n'est pas du « schéma » (RLS, droits), on écrit un fichier SQL à la main avec `generate --custom`.

Nouveautés du schéma : `members.user_id` (lien vers `auth.users`, suppression en cascade), `members.role`
(`owner`/`member`), `settings.invite_code`, un **index unique partiel** (un seul propriétaire, garanti par la base),
et des contraintes `CHECK` (durée, maîtrise 1–5, type de session…).

**Commandes.**
```bash
npm run db:generate   # après avoir modifié schema.ts (crée un nouveau fichier drizzle/000X_….sql)
npm run db:migrate    # applique sur la base pointée par DATABASE_URL_MIGRATE
```
**Vérification.** Supabase → Table Editor : 5 tables ; table `drizzle.__drizzle_migrations` : 2 lignes. `npx vitest run tests/rls.test.ts` rejoue ces migrations sur une vraie base en mémoire.

**À retenir.** *Ne modifie jamais une migration déjà appliquée : écris-en une nouvelle.* Les migrations sont du code, on les relit.

**Piège réel rencontré :** un `git checkout` sur un dossier a ressuscité un fichier supprimé (l'ancienne route ouverte d'ajout de participant). D'où le test `tests/surface.test.ts`, qui vérifie qu'elle n'existe plus.

---

## 4. L'authentification avec Supabase Auth

**Quoi.** `src/proxy.ts`, `src/lib/supabase/*`, pages `/login`, `/rejoindre`, route `/auth/callback`.

**Pourquoi.** Pour que l'identité vienne d'une **preuve** (un jeton signé par Supabase) et non d'une déclaration.

**Comment.**
- L'utilisateur s'inscrit/se connecte (e-mail + mot de passe) avec le client navigateur. Supabase stocke la session dans des **cookies**.
- À chaque requête, **`proxy.ts`** (Next.js 16 : le nouveau nom de `middleware.ts`) rafraîchit le jeton si besoin. Sans lui, les sessions expireraient et les gens seraient déconnectés « au hasard ».
- Côté serveur on appelle **`getClaims()`**, qui **vérifie la signature** du jeton. On n'utilise **jamais** `getSession()` côté serveur : il lit le cookie sans le vérifier (un cookie peut être falsifié).
- E-mail de confirmation : le lien ramène sur `/auth/callback`, qui échange le code contre une session (flux **PKCE**), puis redirige vers un chemin **vérifié** (`safeNextPath`, contre les redirections ouvertes).
- **Authentifié ≠ membre.** Créer un compte Supabase est possible pour n'importe qui (c'est l'API publique de Supabase). Ce qui donne accès au cercle, c'est une ligne dans `members` obtenue avec le **code d'invitation**. D'où la page `/rejoindre`.
- **Le propriétaire** : le compte dont l'e-mail **confirmé** vaut `OWNER_EMAIL` crée le cercle (une seule fois, sous verrou). Sans cette variable, personne ne peut ouvrir le cercle.

**Méthode.** Partir de l'exemple officiel Supabase pour Next.js (`examples/auth/nextjs` dans leur dépôt), puis ajouter ce qui manque pour ton cas : le concept de « cercle » et de « propriétaire ».

**Vérification.** `npx vitest run tests/personas.test.ts` (scénarios « Sara », « Intruse »). En réel : suis l'étape D du README.

**À retenir.** *Authentification = prouver qui tu es. Autorisation = ce que tu as le droit de faire. Deux questions, deux mécanismes.*

---

## 5. Les droits côté serveur (le cœur de la sécurité)

**Quoi.** `src/lib/auth/actor.ts` (`requireActor`, `requireOwner`), `policy.ts`, et chaque route de `src/app/api`.

**Pourquoi.** Cacher un bouton dans l'interface n'est **pas** de la sécurité : l'API reste appelable avec `curl`.
Toute règle doit être appliquée **dans la route**, là où se trouvent les données.

**Comment.** Toutes les routes suivent le même moule :
```ts
const guard = await requireActor(request);          // 401 si pas connecté, 403 si pas membre, 403 si autre origine (CSRF)
if (!guard.ok) return guard.response;
// … on utilise guard.actor.id, JAMAIS body.memberId
```
- **Écrire pour soi seulement** : `memberId: guard.actor.id`. Ce que le client envoie comme `memberId`, `points`, `origin`… est ignoré.
- **Accès aux objets d'autrui** : `WHERE id = ? AND member_id = acteur` (marque-pages) → l'objet d'un autre répond **404**, comme s'il n'existait pas (on ne confirme même pas son existence).
- **Propriétaire** : `requireOwner` pour réglages, invitation, effacement des exemples ; `canDeleteSession` (auteur **ou** propriétaire) ; `canRemoveMember` (propriétaire, jamais lui-même).
- **Points recalculés** : le client n'envoie que les repères de lecture ; `buildSessionValues` calcule versets et points avec les règles du cercle lues en base.
- **Validation stricte** : `asInteger` refuse `""`, `"12abc"`, `1.5` (piège : `Number("") === 0`) ; dates ni dans le futur ni vieilles de plus d'un an ; ≤ 1000 versets ; 50 sessions / 24 h.
- **Défense en profondeur** : `layout (app)` revérifie l'utilisateur avant même de charger les données ; `tests/surface.test.ts` échoue si une route API n'appelle aucune garde.

**Commandes / vérification.**
```bash
npm test                              # tout
npx vitest run tests/personas.test.ts # les scénarios de personnes
```
Essai à la main (après déploiement), sans être connecté : `curl -i https://TON-SITE/api/sessions -X POST -d '{}' -H 'content-type: application/json'` → **401**.

**À retenir.** *Ne fais jamais confiance au client. L'identité vient de la session, les droits d'une fonction pure testée, et chaque requête SQL est bornée par l'acteur.*

---

## 6. RLS : pourquoi activer la sécurité de ligne alors qu'on n'utilise pas l'API de Supabase ?

**Quoi.** `drizzle/0001_rls_et_droits.sql`.

**Pourquoi.** Supabase expose **automatiquement** toutes les tables du schéma `public` par une API REST
(`https://<projet>.supabase.co/rest/v1/…`), joignable avec la clé **publique** (qui est dans le JavaScript du site). Si
RLS est désactivé, **n'importe qui peut lire et modifier tes tables avec `curl`**, en contournant tout ton code. C'est
l'erreur de sécurité n°1 des projets Supabase.

**Comment.** `ENABLE ROW LEVEL SECURITY` **sans aucune policy** = « tout est interdit » pour les rôles `anon` et
`authenticated`. En plus, on retire leurs privilèges (`REVOKE ALL`). Ton application, elle, se connecte avec le rôle
`postgres` (via `DATABASE_URL`), qui **contourne** RLS : elle n'est pas gênée, et c'est elle qui applique les droits dans le code.

**Si un jour tu utilises `supabase-js` pour lire des données depuis le navigateur**, il faudra écrire de vraies *policies*, par exemple :
`create policy "membres lisent leur cercle" on sessions for select to authenticated using (exists (select 1 from members m where m.user_id = (select auth.uid())));`
(et accorder `GRANT SELECT` à `authenticated`).

**Vérification.** `npx vitest run tests/rls.test.ts` (rôle `anon` → « permission denied ») ; en réel : la commande `curl …/rest/v1/members` du README.

**À retenir.** *Une table du schéma `public` sans RLS est une table publique.*

---

## 7. Méthode de test : 4 niveaux

| Niveau | Fichiers | Ce que ça protège |
| --- | --- | --- |
| Unitaires purs | `src/**/*.test.ts` | calcul de points, validation de plage de versets, redirections sûres, CSV, config de connexion, politique de droits |
| Personas (intégration) | `tests/personas.test.ts` | des **personnes** jouent des scénarios sur une vraie base Postgres (PGlite) avec les vraies migrations et les vrais handlers |
| Base de données | `tests/rls.test.ts` | RLS, privilèges, contraintes CHECK |
| Surface | `tests/surface.test.ts` | aucune route sans garde ; plus de route ouverte à l'ancienne |

**Personas** (voir aussi `docs/PERSONAS.md`) : **Sara** (propriétaire), **Amina** (amie), **Mal** (membre malveillant),
**Visiteur** (sans compte), **Intruse** (compte sans code).

**Méthode « pense comme l'attaquant »** : pour chaque route, demande-toi « que se passe-t-il si… »
1. je ne suis pas connecté ? 2. je suis connecté mais pas membre ? 3. j'envoie l'id de quelqu'un d'autre ? 4. j'envoie des valeurs absurdes ? 5. je répète 1000 fois ? 6. je le fais depuis un autre site ?
Puis écris le test **avant** de corriger. Exemple trouvé par la relecture indépendante : `/.//evil.com` passait le filtre de redirection parce que `new URL()` le normalise en `//evil.com` *après* le contrôle. Leçon : **valide la valeur finale, pas la valeur d'entrée.** On a vérifié que les tests détectent vraiment les failles en cassant volontairement le code (ex. lire `memberId` dans le corps) : 4 tests passent alors au rouge.

**Limites honnêtes.** Le verrou anti-concurrence (`pg_advisory_xact_lock`) n'est pas prouvé par un test (PGlite sérialise tout). L'authentification Supabase y est simulée (on décide qui est connecté). Les vrais cookies, e-mails et JWT ne peuvent se tester qu'en vrai : suis la checklist manuelle de `docs/PERSONAS.md` après le déploiement.

**Commandes.**
```bash
npm test                 # tout (≈ 6 s)
npm run test:watch       # relance à chaque modification
npm run typecheck && npm run lint && npm run build
```

---

## 8. Déployer : le chemin pas à pas

Suis le **README** (étapes A → D). Résumé des pièges évités :
1. **Région** : Vercel (fonctions) et Supabase dans la même zone géographique.
2. **Bonne URL** : Transaction pooler 6543 sur Vercel ; Session pooler 5432 pour migrer.
3. **Confirm email** activé dans Supabase, sinon n'importe qui peut s'inscrire avec ton adresse `OWNER_EMAIL` avant toi.
4. **Redirect URLs** Supabase : sans elles, le lien de confirmation est refusé.
5. **Premier inscrit = toi**, avant d'envoyer le code à qui que ce soit.
6. **Secrets** : seules les variables `NEXT_PUBLIC_*` sont publiques. Ne mets jamais la clé *secret/service_role* ni le mot de passe de la base dans le dépôt Git (le `.gitignore` bloque `.env*`).

---

## 9. Pour aller plus loin (par ordre de valeur)

1. Tester en vrai le flux « mot de passe oublié » (écrit mais non testé contre un vrai Supabase).
2. Limiter les tentatives sur `/api/join` (Vercel Firewall ou une table de tentatives).
3. Content-Security-Policy stricte avec nonces.
4. Stocker le fuseau horaire de chaque membre (semaines et séries en heure locale, pas UTC).
5. Paginer sessions/journal quand le volume grandit.
6. Sauvegardes : activer les sauvegardes Supabase (plan payant) ou exporter le CSV régulièrement.

---

## 10. Fiche mémo — les 10 choses à retenir

1. Le client ment (ou est piraté) : **le serveur décide**.
2. Identité = session vérifiée (`getClaims`), jamais `getSession`, jamais `body.memberId`.
3. Authentifié ≠ autorisé ≠ membre : trois questions différentes.
4. Chaque requête SQL sur des données personnelles est bornée par l'acteur.
5. Renvoie **404** pour ce qu'on n'a pas le droit de voir (pas de fuite d'existence).
6. Les calculs importants (points) se font côté serveur.
7. Serverless → pooler 6543, 1 connexion par instance, pas de requêtes préparées.
8. Table `public` sans RLS = table publique.
9. Une migration appliquée ne se modifie plus : on en ajoute une.
10. Un test de sécurité n'a de valeur que s'il **échoue** quand on casse la sécurité : vérifie-le.
