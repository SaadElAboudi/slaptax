# Slap / Zone — laboratoire de combat

Accès : `/?tab=combat`, ou « Jouer au combat » sur l’accueil.

Ce mode remplace les épreuves 3D comme entrée principale. C’est un prototype local
jouable, pas du multijoueur en ligne ni un mode classé. Il n’attribue aucun jeton,
XP ou résultat au compte. Les parties existantes restent accessibles.

Une équipe de trois (joueur + deux robots) affronte trois robots pour une zone
centrale. Occupation exclusive : progression jusqu’à 100 %. À 90 secondes, le
plus grand score gagne ; un score égal donne une égalité. KO : retour en 3 secondes.

Trois combattants : Volt (tir soutenu), Brick (dispersion courte portée, davantage
de vie), Echo (longue portée, cadence lente). Déplacement analogique à gauche,
visée et tir maintenu à droite, esquive avec récupération, super chargé par les
dégâts infligés. Le tir ordinaire a une cadence propre au combattant, sans munitions.
Les couvertures bloquent déplacements et projectiles. Les robots contournent les
obstacles, recherchent le centre et esquivent les projectiles proches.

Clavier : ZQSD/WASD ou flèches, Espace pour tirer, Maj pour esquiver, E pour le
super. La perte de focus ou la mise en arrière-plan met la simulation en pause.
Les gestes annulés ne laissent aucune commande active.

Sur téléphone, le combat utilise la vue de session commune web/Android/iOS :
la navigation reste hors du terrain, les commandes respectent les zones sûres
et le plateau s’adapte au portrait comme au paysage. La visée et le déplacement
ont une zone neutre de 6 pixels. Une direction au stick droit déclenche le tir ;
revenir au centre ou relâcher l’arrête. Esquive et super répondent dès l’appui,
et leur commande attend le prochain pas de simulation même sur un écran 144 Hz.
Un repère indique la direction du centre lorsqu’il est hors champ.
La pause évite les dessins et les mises à jour d’interface répétés.

Le rendu Canvas 2D avec caméra mobile évite de charger le moteur des anciennes
scènes 3D. La simulation utilise un pas fixe de 120 Hz et le dessin suit l’écran ;
ce choix ne prouve pas une fréquence de 60 images/s sur tous les appareils.
Les préférences existantes de son, vibrations et mouvements réduits sont respectées.

Validation du 4 décembre 2026 : 48 tests unitaires web passent. Les 14 parcours
Chromium mobile couvrent le combat, le multitouch, la pause/reprise, la rotation,
la sortie, l’accueil, la reconnexion et les défis CHROMA. Trois parcours WebKit
avec un profil iPhone couvrent les commandes, les orientations et l’aide en pause.
`npm run build:all` et `npm run mobile:check` passent. Les bundles Android/iOS
sont synchronisés ; aucun nouveau binaire natif n’est compilé ici (SDK Android
et Xcode absents). Une validation sur appareils physiques reste nécessaire pour
mesurer la fréquence d’images et la consommation réelle.

Avant d’étendre ce mode : évaluer le plaisir et la lecture sur de vrais téléphones,
équilibrer les kits avec des joueurs, puis raccorder un serveur autoritaire et une
prédiction client. Le moteur local ne doit jamais devenir une source de résultats
classés ou de récompenses acceptée sans validation serveur.
