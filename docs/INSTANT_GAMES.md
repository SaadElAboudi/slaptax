# SPOT, TRACK et FLASH : défis instantanés

Les neuf jeux sont réunis dans le catalogue de l’accueil principal. Les règles des trois jeux instantanés sont décrites dans `shared/instant-games.json` ; `/spot`, `/track` et `/flash` restent accessibles directement sans compte ni requête API. L’ancien `/play` renvoie vers l’accueil et son catalogue. Les écrans reprennent le logo partagé, les couleurs, la typographie et les illustrations communes. Le catalogue classé existant et ses jeux restent séparés : ces pilotes ne sont pas admis aux mises, tournois ou matchmaking.

## Mécaniques

- SPOT : cinq grilles, 4×4 à 6×6, une tentative et cinq secondes par grille. 700 points et jusqu’à 300 de rapidité.
- TRACK : repérage pendant 1,5 s, puis mélange de 4 s. De trois à sept billes et de quatre à douze échanges. Cinq secondes pour répondre. 1 000 points par bonne réponse ; aucun bonus de vitesse.
- FLASH : grilles 3×3 puis 4×4 ; séquences de trois à sept cases ; illuminations de 700 à 400 ms séparées par une pause de 160 ms. Huit secondes pour reproduire une séquence. Première erreur éliminatoire pour la manche. 700 points et jusqu’à 300 de rapidité pour une séquence complète.

Le score maximal de chaque partie est 5 000. Une interruption pendant l’observation ou la réponse termine la manche sans points. Les phases d’observation bloquent les réponses. Les doubles validations sont bloquées. Le son respecte la préférence commune, modifiable dans le jeu ; les vibrations respectent l’activation facultative existante.

## Défis et revanches

Un lien `/<jeu>?seed=<entier uint32>&score=<score déclaré>&v=1` reproduit le même scénario. La graine détermine grilles, séquences et trajectoires, indépendamment du téléphone. La version est contrôlée pour éviter de rejouer silencieusement une autre règle. Un changement de génération nécessite une nouvelle version.

Partager transmet son score et le scénario ; le destinataire peut comparer puis renvoyer son lien. Une égalité est acceptée. Aucun résultat serveur, classement, notification automatique ou preuve de performance n’est annoncé. Rejouer permet de mémoriser les réponses. « Nouveau défi » change la graine et retire le score de l’adversaire. Le meilleur score est sauvegardé localement, sans profil ; un refus du stockage ne bloque pas la partie.

Les pages reçoivent des métadonnées de partage propres à chaque jeu ; elles qualifient le score d’annoncé. Pas d’Universal Links/App Links natifs ajoutés : les liens HTTPS ouvrent le site mobile.

## Validation

Tests déterministes des grilles, permutations, continuité des trajectoires, séquences, pauses et scores. Scénarios navigateur desktop/mobile : cinq manches, partage, nouveau défi, mauvaises réponses, expiration, interruption et affichage 320 px. Ces tests figurent dans la suite de livraison CI.

## Limites du pilote

Aucun générateur vidéo, publication TikTok ou mesure d’acquisition/rétention centralisée. À tester avec de vrais joueurs et quelques vidéos manuelles avant d’étendre le catalogue. Le même scénario n’élimine pas les différences de vision, d’appareil ou de rafraîchissement. Les applications natives doivent être recompilées et distribuées pour mettre à jour une installation existante.

## Génération diversifiée

Les nouvelles parties utilisent désormais la version 2. Les liens version 1 restent jouables à l’identique. SPOT renouvelle ses familles d’intrus, TRACK sa disposition et ses rythmes, FLASH peut demander l’ordre inverse. Un historique local de 128 parties par jeu/version écarte les répétitions récentes lors d’un nouveau tirage. Voir [le périmètre et les limites](GAME_VARIETY.md).
