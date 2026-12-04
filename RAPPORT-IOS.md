# Konekte — Rapport de correction iOS

## Statut
Correctif candidat, non déployé. La cause de la panne réelle n'est pas confirmée : DNS inaccessible depuis l'environnement, aucune base de production fournie, aucun appareil iOS disponible. Les tests locaux utilisent une boutique fictive portant le slug jhonley-iphone.

## Changements
- compat.js chargé avant les scripts : stockage local/session protégé avec repli mémoire, diagnostic global limité à des codes fixes sans URL ni contenu utilisateur. Endpoint POST limité par adresse réseau (20 par fenêtre existante).
- app.js : validation JSON, en-têtes Fetch, délai de 30 secondes pour GET uniquement, notes bornées, détection iPadOS et inscription SW facultative.
- entreprise.html : slug avec slash final ou paramètre, état de chargement et rechargement, distinction 404/erreur, modules secondaires isolés, filtrage selon métier, médias produits/logo/bannière par URL sur demande.
- server.js : slug avec slash final, cookies malformés ignorés, route diagnostic, option media=url rétrocompatible, galerie publique de produits disponibles, protection des fichiers statiques contre les répertoires.
- sw.js : nouvelle version, nettoyage des anciens caches Konekte seulement, cache limité aux ressources statiques autorisées, pas d'interception des API, HTML ou médias dynamiques. Notifications conservées. Les pages hors ligne ne sont plus mises en cache (choix de sécurité et fraîcheur).
- Aucun changement de schéma ou fichier de données de production. Aucun module métier supprimé. Aucun polyfill de syntaxe ajouté sans preuve de nécessité. Le code utilise les primitives modernes prises en charge par iOS 16 ; vérification WebKit encore requise.

## Validation locale
- 46 contrôles syntaxiques Node (JS et scripts inline) réussis avant les derniers ajustements, scripts inline et serveur revérifiés après.
- Stockage indisponible simulé sous Node : lecture/écriture/suppression de repli réussies.
- HTTP 200 : accueil, slug avec et sans slash, page entreprise avec paramètre, API publique avec et sans slash, compat.js, sw.js, image galerie, diagnostic valide. HTTP 404 : slug inconnu. Cookie malformé : 200 après correction.
- Chromium : navigation bloquée par politique de l'environnement. WebKit et Firefox : exécutables absents. Aucun test visuel, panier réel, paiement ou PWA sur appareil validé.
- Aucun HTTP explicite trouvé dans les fichiers HTML/JS publics. API de même origine, pas de CORS permissif ajouté. CSP existante conservée. SSL, chaîne TLS, redirections publiques, cookies réellement émis par proxy : non vérifiés.

## Déploiement prudent
1. Sauvegarder le disque persistant DATA_DIR et la configuration Render, y compris les clés et secrets, sans les publier. Conserver le commit précédent.
2. Déployer d'abord sur un environnement de préproduction avec copie anonymisée des données. Ne pas remplacer le disque ni modifier DATA_DIR. Vérifier URL_PUBLIQUE=https://bizniskonekte.tech en production.
3. Vérifier DNS A/AAAA, TLS et chaîne (openssl s_client -connect bizniskonekte.tech:443 -servername bizniskonekte.tech -showcerts), redirections (curl -IL), API publique, CSP et cookies.
4. Tester Safari iOS 16+, Chrome iOS, Facebook et WhatsApp iOS, iPad Safari, Chrome Android, Safari macOS, Chrome et Firefox desktop. Pour chacun : ouverture sans installation/connexion, produits et images, prix, panier, lien partagé, stockage bloqué, réseau lent, mise à jour depuis ancien SW. Tester paiement uniquement en environnement de test. Vérifier installation PWA et notifications séparément.
5. Sur iPhone connecté à un Mac, utiliser Web Inspector Safari et relever erreurs console/réseau, taille JSON, statut API, éventuel crash mémoire. Les logs Render [CLIENT] donnent une catégorie d'erreur, pas une stack trace. Comparer avant/après pour établir la cause initiale.
6. Déployer en production seulement après validation. En cas de régression, revenir au commit précédent ; prévoir un SW de rollback avec nouvelle version pour éviter les anciens caches.
