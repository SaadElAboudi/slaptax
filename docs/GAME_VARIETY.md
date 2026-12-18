# Diversité des parties

## Ce qui varie

| Jeu | Variations |
| --- | --- |
| SPOT v2 | 30 paires de symboles, une manche de chaque famille par partie : lettres, chiffres, flèches, formes et symboles, rôle des symboles et position de l’intrus variables |
| TRACK v2 | Quatre dispositions elliptiques/circulaires, orientations, échanges dans les deux sens et durées d’échange variables |
| FLASH v2 | Séquences de trois à sept cases, même ordre ou ordre inverse annoncé avant la manche, rythme d’illumination variable |
| Chef Couic | Orientation, étirement et contour de chaque forme, pourcentage demandé ; contraintes de recette conservées |
| CHROMA | Trois nouvelles cibles RGB tirées au sort ; ce mécanisme existait déjà |
| Tour de Trop | Treize rythmes de départ, puis accélération avec la hauteur |
| Bagarre de Table | Cinq distances de départ ; symétrie du duel conservée face aux tirages de nappe |
| Tarte ta Face | Neuf phases et rythmes de déplacement |
| Braquage du Goûter | Trois positions initiales du goûter dans le couloir central, équidistantes des deux camps |

Les arènes gardent leurs cartes et leurs règles physiques. Les variations de conditions de départ ne constituent pas une génération de nouvelles cartes. Les décisions des joueurs, les échanges et les adversaires font ensuite évoluer la partie.

## Éviter les répétitions

« Nouveau défi » et une entrée sans scénario explicite génèrent une nouvelle partie SPOT, TRACK ou FLASH. Le navigateur conserve les signatures des 128 dernières parties commencées pour chaque jeu et chaque version. Le générateur rejette les contenus présents dans cet historique, même si le tirage aléatoire recolle plusieurs fois sur le même scénario. En version 2, il écarte aussi une partie contenant une manche identique à celles des dix dernières parties.

Cette protection est locale au navigateur et dépend de la disponibilité de son stockage. Elle est bornée, pas une promesse d’unicité éternelle ou de plaisir garanti. Elle ne s’applique pas aux paramètres des six jeux historiques. Un lien précis ou le bouton « Rejouer les mêmes… » reproduit volontairement le défi.

## Équité et compatibilité

Un lien contient le jeu, la graine et la version de génération. Les versions 1 et 2 restent interprétées séparément. Les liens sans version mais contenant une graine restent en version 1. Les nouvelles parties utilisent la version 2. Les meilleurs scores sont séparés par version et les anciens records restent lisibles en version 1.

Les formes de Chef Couic et les couleurs de CHROMA sont conservées dans le défi serveur. Le rythme de Tour de Trop est également conservé pour que créateur et destinataire jouent à la même vitesse, y compris après un redémarrage. Un ancien défi Tour de Trop sans ce paramètre garde sa vitesse d’origine.

Les joueurs d’une même arène partagent ses paramètres. Une revanche mutuellement acceptée après une égalité renouvelle la configuration. Les scores des trois jeux instantanés restent déclaratifs ; pas de classement officiel ajouté.
