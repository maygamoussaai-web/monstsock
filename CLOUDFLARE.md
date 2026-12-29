# MonStock — préparation Cloudflare Workers

## Configuration retenue

Le domaine officiel est **https://monstockapp.com**. La configuration Vite conserve le wrapper Lovable et un seul plugin Nitro, avec le preset `cloudflare-module`. `nodejs_compat` est conservé car Nitro l’active pour ses modules serveur. La date de compatibilité est le 29 décembre 2026.

`wrangler.jsonc` définit uniquement les paramètres stables. Nitro génère les chemins de l’entrée et des assets : `.output/server/wrangler.json` hors Lovable et `dist/server/wrangler.json` dans Lovable. Les scripts lisent `.wrangler/deploy/config.json` pour utiliser le bon fichier, sans hypothèse sur ces chemins.

## Commandes

```sh
bun install --frozen-lockfile
npm run build
npm run check:cloudflare
npm run preview:cloudflare
```

Le contrôle effectue uniquement un `deploy --dry-run` : aucun Worker n’est publié. L’aperçu fonctionne localement sur `http://localhost:8787`.

Après validation explicite, depuis un poste connecté au compte Cloudflare :

```sh
npm run deploy:cloudflare
```

Ne pas utiliser `wrangler dev` ou `wrangler deploy` directement avec le fichier racine : il ne contient volontairement pas les chemins générés.

## Variables et secrets

Configurer au **build** `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`, avec les valeurs publiques du projet existant. `VITE_SITE_URL=https://monstockapp.com` figure dans `.env.production`. Les URL canoniques ont également un domaine fixe afin que l’aperçu ne soit jamais indexé comme site officiel.

Le fichier `.env` reste suivi : Lovable refuse sa désindexation et protège `.gitignore`, car sa publication en dépend. Pour le dépôt destiné au déploiement externe, effectuer séparément le retrait du suivi sans supprimer le fichier local, après avoir configuré les variables publiques au build. Ne pas retirer ce fichier de la branche Lovable sans valider ce remplacement. Ajouter dans le dépôt externe :

```gitignore
.env
.dev.vars.*
```

Conserver `!.env.example`. `.env.production` ne contient qu’une URL publique et peut être versionné explicitement.

Ne jamais préfixer une clé service-role par `VITE_`, l’insérer dans `wrangler.jsonc` ou l’envoyer au navigateur. Aucune nouvelle opération privilégiée n’est ajoutée et aucune clé service-role n’est nécessaire pour les parcours clients actuels. Si une future opération serveur en exige une, la définir uniquement comme secret runtime Cloudflare, avec `SUPABASE_URL`, et vérifier son contrôle d’accès avant activation.

## Google OAuth et Supabase

Aucune table, donnée, politique, RPC ou configuration Auth n’est modifiée par ce lot. Avant le passage en production, dans **Supabase → Authentication → URL Configuration**, ajouter :

- `https://monstockapp.com/auth`
- `https://monstockapp.com/auth/setup`
- `https://monstockapp.com/join/**`

Ne pas retirer les URL Lovable tant qu’elles servent au développement. Passer la Site URL à `https://monstockapp.com` au basculement validé. Le callback du provider Google reste celui du projet Supabase existant ; ne pas le remplacer par une URL Cloudflare.

## Domaine LWS

Aucun DNS n’est changé. Après validation, ajouter la zone `monstockapp.com` au compte Cloudflare, examiner les enregistrements importés (notamment MX et TXT de messagerie), puis effectuer séparément le changement des serveurs DNS chez LWS. Quand la zone est active, associer `monstockapp.com` comme Custom Domain au Worker dans Cloudflare. Décider séparément du comportement de `www` et des redirections des anciennes adresses.

L’image publique `/og-image.png` est disponible en 1200 × 630 pixels. Les balises de partage et le référencement ne changeront sur le site en ligne qu’après sa prochaine publication.

## Avant toute publication

Vérifier les quotas de l’offre gratuite dans Cloudflare, notamment la taille compressée totale donnée par Wrangler et le temps CPU SSR ; une compilation réussie ne garantit pas que la charge réelle reste dans ces limites. Tester Google avec un vrai compte, les invitations, le changement de mot de passe et les parcours hors ligne sur le nouveau domaine. Les sessions et le cache local de l’ancien domaine ne sont pas transférés automatiquement.

Le lint ciblé des nouveaux scripts et de la configuration passe sans erreur.

Une branche dédiée doit être créée sur GitHub ou votre poste pour intégrer ce lot : les changements de branche sont gérés par la plateforme dans l’environnement Lovable.
## Résultats vérifiés le 29 décembre 2026

- `npm run build` : succès dans Lovable (`dist/server` / `dist/client`).
- Même compilation hors variables de détection Lovable : succès (`.output/server` / `.output/public`).
- Wrangler `deploy --dry-run` : succès, **4 645,59 KiB non compressés / 960,90 KiB gzip**, 69 modules et 85 assets ; aucun déploiement.
- Chromium sur le Worker local : accueil, trois guides, connexion et finalisation Google accessibles ; six pages métier redirigent correctement vers la connexion sans session. Image et sitemap accessibles.
- Tests existants : **20 succès, 0 échec** (accès, orientation après authentification, enregistrement PWA).
- Vérification TypeScript Lovable : `build OK`. Une erreur préexistante de typage d’un groupe Three.js a été corrigée sans modifier l’animation.
- ESLint global exécuté : **2 603 erreurs / 12 avertissements**, principalement formatage et problèmes existants hors du lot ; le lint global n’est pas validé. Aucun nettoyage global ni changement métier n’a été entrepris.
- Non vérifiés : vrai échange OAuth Google sur le domaine futur, sessions authentifiées et opérations métier sur le Worker, fonctionnement hors ligne après migration de domaine, CPU sous charge, DNS et production.

La taille dry-run ne garantit pas à elle seule le respect de tous les quotas gratuits. La mise en ligne reste bloquée volontairement sur votre validation et vos réglages Cloudflare/DNS/OAuth.
