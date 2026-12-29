# MonStock — Cloudflare et visibilité Google

## Architecture publique

- `https://monstockapp.com` sert le site public et reste l’unique origine canonique.
- `https://www.monstockapp.com` redirige définitivement vers le domaine racine.
- `https://app.monstockapp.com` ouvre l’écran de connexion et n’est pas indexable.
- Cloudflare Workers sert l’application et ses fichiers statiques. Les guides publics sont listés dans `public/sitemap.xml`.

Le Worker conserve l’unique plugin Nitro intégré au wrapper Lovable. Les scripts Cloudflare lisent la configuration générée par Nitro pour supporter les sorties Lovable et hors Lovable. Lors d’un déploiement, Wrangler attache les trois domaines ci-dessus au Worker `monstock`.

## Développement et déploiement

```sh
npm run build
npm run check:cloudflare
npm run preview:cloudflare
npm run deploy:cloudflare
```

`check:cloudflare` effectue un dry-run sans publication. `deploy:cloudflare` publie le Worker et associe les trois domaines. La taille gzip annoncée par Wrangler donne une indication de quota; elle ne remplace pas le contrôle de l’usage réel.

## Authentification Supabase

Dans **Supabase → Authentication → URL Configuration**, conserver l’URL du site `https://monstockapp.com` et autoriser les retours depuis :

- `https://monstockapp.com/**`
- `https://www.monstockapp.com/**`
- `https://app.monstockapp.com/**`

Conserver les URL Lovable nécessaires au développement. Le callback du fournisseur Google reste celui du projet Supabase existant.

## Référencement

- Les pages publiques utilisent le domaine canonique fixe `monstockapp.com`.
- `public/robots.txt` référence `https://monstockapp.com/sitemap.xml` et exclut les routes applicatives privées.
- Le sitemap contient l’accueil et les trois guides publics; l’authentification et les écrans de l’application n’y figurent pas.
- Les pages de connexion, d’inscription, d’invitation et d’application portent `noindex`; les guides et l’accueil restent indexables.
- Les métadonnées Open Graph et Twitter, l’image de partage, et les données structurées Organization, WebSite et SoftwareApplication sont définies dans les routes.
- Le fichier `public/googleb3ccdc7173bacc24.html` confirme la propriété Google Search Console. Ne pas le supprimer.

Le sitemap a été envoyé à Google Search Console pour la propriété `https://monstockapp.com`. Une nouvelle propriété peut mettre du temps à fournir des rapports ou à indexer les pages. La présence dans le sitemap ne garantit ni l’indexation ni une position donnée.

## DNS et e-mail LWS

Le domaine utilise les serveurs DNS Cloudflare. Garder les enregistrements MX, SPF, DKIM et DMARC fournis par LWS pour la messagerie. Ne pas activer le proxy Cloudflare sur les hôtes mail/IMAP/POP/SMTP.

Le compte LWS consulté ne contient que le service « domaine » pour `monstockapp.com`. Le panneau affiche les boîtes mail incluses dans une formule d’hébergement payante. Aucun achat ou changement d’offre n’est nécessaire pour servir l’application; ne pas choisir cette offre si le budget doit rester nul. Les deux adresses de messagerie ne sont pas actives dans ce compte à ce jour.

## Variables et sécurité

Configurer au build `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` à partir du projet existant. `VITE_SITE_URL=https://monstockapp.com` est l’origine publique. Ne jamais exposer de clé `service_role` dans le navigateur, dans une variable `VITE_*` ou dans le dépôt.
