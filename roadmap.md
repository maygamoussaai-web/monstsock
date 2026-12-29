# Lisibilité de MonStock

- [x] Relever les petites tailles de texte sur toutes les pages et les formulaires.
- [x] Élargir le cadrage sur ordinateur en conservant la palette et les polices.
- [x] Rétablir le guide financier qui bloquait la compilation.
- [x] Vérifier les pages publiques et l’inscription à 375, 1280 et 1536 px ; compilation sans erreur.
- [ ] Pages de gestion : contrôle visuel avec un compte réel, indisponible sans session autorisée.

## Vérifications antérieures restant ouvertes
- Stocks, fournées, ventes et finances : parcours complets non vérifiés.
- Scénarios d’accès avec un compte réel : vérification non terminée.

## Préparation Cloudflare
- [x] Configurer Nitro et les commandes Wrangler sans déployer.
- [x] Utiliser monstockapp.com et ajouter l’image de partage.
- [x] Compilations Lovable/externe, Worker local, 20 tests et bundle dry-run vérifiés.
- [ ] ESLint global : 2 603 erreurs et 12 avertissements existants, hors du lot déploiement.
- [ ] Mise en production : attend validation, compte Cloudflare, DNS et URL OAuth autorisées.

- [ ] Dépôt externe : retrait de .env du suivi et ajout à .gitignore bloqués ici par Lovable ; à effectuer après configuration des variables au build externe.
