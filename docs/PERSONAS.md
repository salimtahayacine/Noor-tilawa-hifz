# Tests personas — Noor (Supabase + Vercel)

Automatisés : `tests/personas.test.ts` (vraie base Postgres en mémoire, vraies migrations, vrais handlers ; seule l'auth Supabase est simulée).
Manuels : checklist ci-dessous, **à jouer une fois après le déploiement** (les vrais cookies, e-mails et JWT ne peuvent pas être simulés).

| Persona | Rôle | Objectif / attaque |
| --- | --- | --- |
| **Visiteur** | aucun compte | voir ou modifier des données |
| **Intruse** | compte Supabase, pas de code | entrer dans le cercle, lire des données |
| **Sara** | propriétaire (`OWNER_EMAIL`) | créer le cercle, régler, inviter, modérer |
| **Amina** | amie légitime | utiliser l'app au quotidien |
| **Mal** | membre malveillant | usurper, tricher aux points, effacer les autres, spammer, CSRF, injecter |

## Matrice des résultats attendus

| Action | Visiteur | Intruse | Amina (membre) | Mal | Sara (proprio) |
| --- | --- | --- | --- | --- | --- |
| Ouvrir une page de l'app | → /login | → /rejoindre | ✅ | ✅ | ✅ |
| `GET /api/dashboard`, `/api/export` | 401 | 403 | ✅ | ✅ | ✅ |
| Créer une session (pour soi) | 401 | 403 | ✅ points serveur | ✅ points serveur | ✅ |
| Créer une session « au nom d'un autre » (`memberId`) | 401 | 403 | écrite pour **soi** | écrite pour **soi** | écrite pour **soi** |
| Supprimer **sa** session | 401 | 403 | ✅ | ✅ | ✅ |
| Supprimer la session d'un autre | 401 | 403 | 404 | 404 | ✅ (modération) |
| Modifier/supprimer le marque-page d'un autre | 401 | 403 | 404 | 404 | 404 |
| Modifier son profil | 401 | 403 | ✅ | ✅ | ✅ |
| Modifier le profil d'un autre | 401 | 403 | 403 | 403 | 403 |
| Régler le cercle (nom, objectifs, points) | 401 | 403 | 403 | 403 | ✅ |
| Voir / régénérer le code d'invitation | 401 | 403 | 403 | 403 | ✅ |
| Retirer un membre | 401 | 403 | 403 | 403 | ✅ (pas soi-même) |
| Effacer les sessions d'exemple | 401 | 403 | 403 | 403 | ✅ |
| Rejoindre le cercle | 401 | avec bon code seulement | — | — | — |
| Écriture depuis un autre site (CSRF) | — | — | 403 | 403 | 403 |
| API REST publique Supabase (`/rest/v1/*`) | permission denied | permission denied | permission denied | permission denied | permission denied |

## Checklist manuelle (après déploiement)

**Visiteur**
- [ ] Ouvrir `/`, `/journal`, `/cercle`, `/lire` sans être connecté → redirection vers `/login` (jamais de données affichées).
- [ ] `curl -i https://SITE/api/dashboard` → 401 ; `curl -i https://SITE/api/export` → 401.
- [ ] `curl "https://PROJET.supabase.co/rest/v1/members?select=*" -H "apikey: CLE_PUBLISHABLE"` → permission denied / vide.

**Sara (propriétaire)** — *la première, avant toute invitation*
- [ ] Créer un compte avec l'e-mail de `OWNER_EMAIL`, confirmer l'e-mail, arriver sur « Créez votre cercle », valider.
- [ ] Page Cercle : badge « propriétaire », règles modifiables, bouton « Afficher le code d'invitation ».
- [ ] Régénérer le code : l'ancien ne fonctionne plus.

**Amina (amie)**
- [ ] Créer un compte, confirmer, entrer le **mauvais** code → message clair, pas d'accès.
- [ ] Entrer le bon code → tableau de bord. Enregistrer une session hifz : points = versets × taux + maîtrise × bonus.
- [ ] Page Cercle : les règles sont grisées (« Seul le propriétaire… »), pas de code d'invitation, pas de bouton « Retirer ».
- [ ] Journal : le bouton corbeille n'apparaît que sur **ses** sessions.
- [ ] Se déconnecter puis revenir sur `/journal` → `/login`.

**Mal (malveillant)** — depuis la console du navigateur d'un compte membre :
- [ ] `fetch('/api/sessions',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({memberId:1,points:99999,kind:'tilawa',startSurah:1,startAyah:1,endSurah:1,endAyah:7})})` → session créée **à son nom**, 70 points (pas 99999).
- [ ] `fetch('/api/sessions/ID_D_UNE_AUTRE_PERSONNE',{method:'DELETE'})` → 404.
- [ ] `fetch('/api/settings',{method:'PATCH',…})` → 403.
- [ ] Une note commençant par `=1+1` : l'export CSV l'affiche préfixée d'une apostrophe.
