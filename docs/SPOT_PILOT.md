# SPOT : pilote de défis entre amis

Accès : `/spot`, aussi proposé sur l’accueil. Aucun compte ni appel API requis.
Lien reproductible : `/spot?seed=42&score=3500`. La graine détermine les cinq grilles, le score est une déclaration du créateur du lien.

## Règles

Cinq manches, cinq secondes par manche, une tentative. Grilles de 4×4 à 6×6. Mauvaise réponse ou expiration : zéro. Bonne réponse : 700 + bonus de rapidité de 0 à 300. Quitter l’onglet pendant une manche la termine. Le temps est mesuré depuis l’affichage de la manche avec une horloge monotone. Le résultat permet de partager, recommencer le même scénario ou générer un nouveau défi.

## Périmètre

Pilote amical distinct des jeux classés : pas de matchmaking, récompenses, tournois ni classement. Le serveur ne certifie pas ces scores. Les liens ne constituent pas une preuve de performance. Les revanches se font par échange de liens ; aucune notification automatique de résultat. Rejouer les grilles permet de mémoriser les réponses.

## Validation produit à poursuivre

Créer quelques vidéos manuellement et mesurer les visites, débuts, fins, nouvelles parties, partages et défis ouverts. Ce pilote ne collecte pas encore ces mesures dans un service central et ne démontre ni acquisition ni rétention. Aucun générateur vidéo ou publication TikTok automatique.

Le parcours de SPOT est maintenant partagé avec TRACK et FLASH. Voir [les trois jeux](INSTANT_GAMES.md).
