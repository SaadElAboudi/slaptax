# Accueil et direction artistique unifiés

Les neuf jeux sont visibles dans une seule grille sur l’accueil. Les trois jeux instantanés ont des cartes illustrées construites avec le composant commun GamePreview, les mêmes actions et les mêmes styles de carte. L’ancien écran de sélection `/play` est supprimé ; cette adresse est normalisée vers `/#games`.

Les écrans SPOT, TRACK et FLASH réutilisent le logo Brand, extrait de TopBar et partagé avec l’accueil, son en-tête, les variables communes bleu/jaune, la typographie, les bordures et les boutons. Un retour explicite rejoint le catalogue principal. Les liens directs, graines et versions restent compatibles. L’entrée directe dans les jeux ne crée pas de compte et n’appelle pas l’API ; l’accueil conserve son fonctionnement existant.

## Validation locale

- 54 scénarios navigateur ciblés réussis sur desktop et mobile Chromium : catalogue de neuf cartes, ouverture et retour depuis chaque nouveau jeu, ancienne adresse `/play`, absence de débordement à 320 px, liens, parties complètes, partage et parcours historiques de défi.
- 55 tests unitaires web réussis.
- `npm run build:all` et contrôle de parité web embarqué/Android/iOS réussis.
- Inspection visuelle des captures de l’accueil et des nouveaux jeux sur ordinateur et mobile.
- Tests existants adaptés à l’affichage direct des neuf jeux, sans bouton pour révéler les anciens jeux.

Les règles et les moteurs ne changent pas. Les scores des trois pilotes restent déclaratifs, sans classement ni mises. Les compilations natives et contrôles complets sont exécutés par la CI ; aucune publication en store n’est annoncée.
