# V142 — consolidation Support Pro

Portail /support-pro.html : liens publics et liens privés affichés selon le rôle renvoyé par GET /api/support/portail. Les API existantes restent responsables de l'autorisation. Les liens administratifs sont masqués pour les autres rôles dans le support. En cas d'échec de chargement des tickets, l'interface efface les anciennes données. Les messages invalides ne peuvent plus être ignorés lors d'une modification de statut. Cache statique versionné.

Validation locale : 18 scripts de tests réussis, dont 9 assertions nouvelles ; syntaxe serveur et modules support vérifiée. Audit ciblé, pas un audit de sécurité exhaustif. Pas de navigateur réel ni de déploiement. Le partage d'écran, le push support, l'antivirus et les appels IA réels restent non validés ou non intégrés. Les fichiers sont toujours dans JSON. Les limites SLA et statistiques historiques restent celles de V141.

## Avant production
1. Sauvegarder db.json hors du serveur et vérifier la restauration sur une instance de test.
2. Sur Render, vérifier que DATA_DIR pointe vers le disque persistant effectivement monté (ex. /var/data). Ne pas créer une base vide à la place de la base existante. Conserver les variables et secrets existants. Une seule instance d'écriture JSON.
3. Déployer d'abord en préproduction ; tester inscription WhatsApp, connexion, tickets, pièces jointes, affectation, suspension, accès croisés, FAQ, assistance publique, consentement distant, export CSV. Tester Safari iPhone, Chrome Android et ordinateur.
4. Redémarrer et vérifier la persistance des tickets et des comptes. Contrôler les journaux et les ressources. Ne pas activer l'IA externe sans clé, consentement et budget.
5. En cas d'échec, revenir au code précédent après sauvegarde ; ne restaurer une ancienne base qu'après analyse des écritures intervenues depuis.
