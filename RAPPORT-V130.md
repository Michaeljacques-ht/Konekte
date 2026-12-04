# V130 — Audit ciblé et consolidation
Base : archive V129. Aucun accès à la production.
## Corrections
- Mutations API agents : JSON obligatoire, refus des origines navigateur étrangères et de Sec-Fetch-Site cross-site, contrôle de la forme du corps. Les clients sans Origin restent autorisés sous réserve des permissions existantes.
- Demande de retrait : validation du numéro mobile, écriture synchrone avant réponse positive et annulation en mémoire si l'écriture échoue.
- Base JSON : fichier temporaire et fichier final avec permissions 0600 sur Linux.
- Renouvellement du cache PWA.
## Vérifications
Contrôles syntaxiques des scripts JS serveur, lib et public ; huit scripts de tests exécutés avec succès. Voir TESTS-V130.txt.
## Risques résiduels
Base JSON mono-instance : écritures synchrones et parcours répétés des paiements ; pas de mesure de charge représentative. Les anciens versements manuels et ajustements utilisent encore une sauvegarde différée. Pas de clôture automatique PlopPlop sans documentation officielle des statuts et des remboursements. Pas de test de paiement réel. Contrat à valider juridiquement, vérification d'identité non obligatoire, politique de conservation à définir. Pas de pentest indépendant ni test navigateur réel. Les clés et données doivent rester sur Render, hors archive et dépôt Git.
## Déploiement
Préproduction isolée, sauvegarde du disque DATA_DIR et des clés, une seule instance, vérifier URL_PUBLIQUE, AGENT_DOC_KEY, PLOP_CLIENT_ID, PLOP_CLIENT_SECRET, PLOP_HOTE, VAPID_PUBLIQUE et VAPID_PRIVEE. Ne pas activer les retraits réels avant validation du fournisseur et tests de bout en bout. Vérifier la restauration de la sauvegarde et conserver V129 pour retour arrière compatible avec les données.
