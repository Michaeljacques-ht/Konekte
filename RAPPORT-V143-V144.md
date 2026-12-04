# V143-V144 — les espaces professionnels rejoignent la plateforme

V143 a repris les écrans de support ; V144 applique le même traitement
à l'espace agent, avec la feuille de style désormais commune aux deux.

## V143 — le support

Les écrans de support nés entre V137 et V142 fonctionnaient, mais ils
étaient nés en dehors du système de design : palette différente
(`#102c50`, `#125a9c` au lieu du marine et du bleu Konekte), pas de logo,
pas de typographie de marque, pas de pied de page, trois feuilles de style
concurrentes et une page sans aucun habillage. Un commerçant bloqué qui y
arrivait depuis son tableau de bord avait l'impression d'avoir quitté
Konekte — au moment précis où il faut le rassurer.

Les rapports V137 à V142 le disaient chaque fois : « pas de test
navigateur ». Cette version-ci a été faite dans un navigateur.

## Ce qui change à l'écran

**Une coquille commune.** `public/support-ui.css` prolonge `style.css` au
lieu de le concurrencer : barre de marque avec le logo et le nom de
l'écran, colonne de lecture sous 72 caractères, pied de page, et la même
bande de sécurité orange partout — même forme, même place, pour qu'elle
devienne un repère plutôt qu'un paragraphe qu'on saute. Les neuf pages la
portent.

**Deux ambiances, un seul système.** Les écrans client gardent le fond
clair de la plateforme ; la file, l'espace technicien et les rapports
prennent un fond ardoise. On sait d'un coup d'œil de quel côté du guichet
on se trouve.

**Le portail dit où aller.** Chaque porte est une tuile qui annonce ce
qu'elle fait, quand s'en servir, et si un compte est nécessaire. Les
pictogrammes sont dessinés au trait et teintés par la feuille de style :
un emoji change d'aspect d'un téléphone à l'autre et la grille perdait son
unité. Le groupe « équipe Konekte » n'apparaît qu'au personnel.

**Les états se lisent.** Statut, priorité, catégorie et référence sont des
pastilles colorées *et* nommées — la couleur seule ne dit rien à qui ne la
distingue pas. Les dates ISO (`2026-12-03T18:23:06.776Z`) sont écrites en
clair. La référence est abrégée à huit caractères, la version complète
reste en infobulle.

**Les écrans vides disent quoi faire.** « Accès refusé » devient « Cette
page demande un compte connecté » suivi des deux liens qui débloquent.
Une file vide invite à décrire le problème. Une recherche sans résultat
propose d'autres mots. Les panneaux de rapport restent cachés tant qu'il
n'y a rien à montrer, au lieu d'afficher trois cadres vides.

**Les mots viennent du lecteur, pas de la base.** « entreprise » devient
« Vous » ou le nom du commerçant selon qui lit ; « Message entreprise »
devient « Le commerçant attend une réponse » ; le bouton dit « Envoyer ma
réponse » au commerçant et « Enregistrer » au technicien. Les indicateurs
d'équipe (satisfaction, résolution moyenne) ne s'affichent plus à un
commerçant, pour qui ils ne veulent rien dire.

**Le tableau des rapports tient à l'écran.** Douze colonnes en casse
normale au lieu de capitales, première colonne figée au défilement.

## Ce qui change dans le code

| Fichier | Nature |
|---|---|
| `public/support-ui.css` | nouveau — la coquille, les tuiles, les pastilles, les pictogrammes |
| 9 pages `public/*.html` | réécrites ; tous les identifiants attendus par le JavaScript sont conservés |
| `public/support-pro.js` | réécrit — affiche les portes ouvertes, masque le groupe vide |
| `public/support.js` | pastilles, dates lisibles, bandeau de file, erreurs utiles |
| `public/support-analytics.js` | dates en clair, panneaux masqués à vide, intitulés sans coupure |
| `public/support-public.js`, `technicien.js`, `remote-support.js`, `help-center.js`, `ai-support.js` | pastilles et écrans vides |
| `lib/support.js` | le portail renvoie `tech` en plus de `ticket` et `admin` |
| `lib/support-alertes.js` | libellés d'alerte rédigés pour le lecteur |
| `lib/ai-support.js` | message « aucun résultat » qui propose la suite |
| `tests/support-consolidation.js` | mis à jour, 9 → 11 assertions |

Un seul changement de contrat : `GET /api/support/portail` renvoie un
champ `tech` supplémentaire. L'autorisation reste l'affaire de chaque API ;
le portail cesse seulement de proposer des portes fermées.

## Vérification

- Les 18 scripts de `tests/` passent, dont 11 assertions sur le portail.
- Les 9 pages ouvertes dans un vrai navigateur à 320, 390, 768, 1200 et
  1600 px : aucun débordement horizontal, aucune erreur JavaScript.
- Parcours exercés pour de vrai : inscription d'une entreprise, ouverture
  de deux demandes, vue commerçant, vue administrateur, question à
  l'assistant, rapports sur 30 jours.
- Cibles tactiles d'au moins 40 px, focus clavier visible, `prefers-reduced-motion` respecté, règles d'impression.

Non vérifié : Safari iPhone et Chrome Android réels (seul Chromium a servi),
l'IA externe, le partage d'écran, le push. Les limites SLA et les
statistiques restent celles de V141.

---

# V144 — l'espace agent

Même diagnostic que pour le support, en pire : chaque page agent portait
son propre bloc `<style>` avec sa propre palette (`#eef3f8`, `#102c50`,
`#1266b0`), en plus de `agent-ui.css`. Les en-têtes étaient du texte brut
(« KONEKTE · Vérification privée »), sans logo. Deux pages gardaient leur
script en ligne, donc impossible à mettre en cache.

## Ce qui change à l'écran

**Une seule feuille pour les deux espaces.** `support-ui.css` devient
`espace-ui.css`, partagé par les neuf écrans de support et les onze écrans
agent : même barre de marque, mêmes panneaux, mêmes pastilles, mêmes
tuiles. `support-ui.css` et `agent-ui.css` restent en place, réduits à un
`@import`, pour les pages encore en cache chez un utilisateur.

**Les onze pages agent reprennent la coquille.** Plus un seul bloc
`<style>` en ligne, plus une seule palette parallèle. Les modules
(objectifs, classement, territoires, finance) sont présentés en tuiles qui
disent à quoi ils servent, au lieu d'un « Ouvrir le module » répété
quatre fois.

**La carte professionnelle et le certificat sont traités comme des
objets.** Ce sont les deux seules choses qu'un agent montre à un
commerçant pour se présenter. La carte garde son format carte de visite à
l'impression (85,6 × 54 mm) et son liseré doré — la seule couleur hors
palette de tout le système, réservée à ce qu'elle distingue. Le certificat
reçoit une barre dégradée, un filet doré et une hiérarchie de diplôme.
L'un et l'autre restent masqués tant que la certification n'est pas
vérifiée, au lieu d'afficher un cadre vide sous un message d'erreur.

**L'étiquette « ESPACE PROFESSIONNEL · KONEKTE » disparaît.** Elle était
posée en capitales espacées au-dessus de chaque titre et ne disait rien
que le titre ne dise déjà.

## Ce qui change dans le code

| Fichier | Nature |
|---|---|
| `public/espace-ui.css` | la feuille commune, avec une section « Espace agent » |
| `public/support-ui.css`, `public/agent-ui.css` | réduits à un `@import` de compatibilité |
| 11 pages `public/agent*.html` | réécrites ; tous les identifiants attendus sont conservés |
| `public/agents-espace.js`, `public/agents-admin.js` | scripts extraits des pages, repris tels quels |
| `public/agent-certificat.js` | extrait de la page, date écrite en clair, certificat masqué tant qu'il n'est pas vérifié |
| `public/sw.js` | `espace-ui.css` entre dans le cache statique |

Aucun changement de contrat d'API en V144.

## Vérification V144

- 10 contrôles au navigateur sur les 11 pages : coquille, logo, feuille
  commune, absence de style en ligne, cibles tactiles, pas de débordement
  de 320 à 1600 px, aucune erreur JavaScript.
- Les identifiants attendus par chaque script (`#contenu`, `#msg`,
  `#retour`, `#carte`, `#qr`, `#historique`…) sont vérifiés page par page :
  le JavaScript d'origine n'a pas été réécrit, il devait continuer à
  trouver son DOM.
- Les 18 scripts de `tests/` passent toujours.

Non vérifié : Safari iPhone et Chrome Android réels ; l'impression de la
carte sur une imprimante physique (le format est posé en millimètres et
contrôlé à l'écran, pas sur papier) ; les parcours qui demandent un agent
certifié en base — la carte et le certificat ont été jugés sur une mise en
page remplie à la main dans le navigateur.

## Avant production

Les cinq points du rapport V142 restent valables : sauvegarde de `db.json`
hors serveur, `DATA_DIR` vers le disque persistant monté, préproduction
d'abord, redémarrage et contrôle de la persistance, retour arrière possible.
Ajouter un point : vider le cache du navigateur ou forcer le rechargement
après déploiement, la version du cache statique passant à
`konekte-v144-espaces`.
