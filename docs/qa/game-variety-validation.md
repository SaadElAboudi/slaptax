# Validation de la diversité des parties

## Périmètre

SPOT, TRACK et FLASH passent en génération version 2 pour les nouvelles parties. Les scénarios version 1 sont conservés. SPOT tire une paire de chaque catégorie et mélange les cinq manches ; TRACK varie disposition, orientation, échanges et rythmes ; FLASH varie séquences et ordre de réponse. Les signatures des 128 dernières parties commencées sont conservées localement pour écarter un nouveau tirage identique.

Les jeux historiques ont des formes ou des conditions de départ variables. CHROMA possédait déjà ses cibles RGB aléatoires. Le rythme de Tour de Trop est conservé dans chaque défi partagé ; le repli historique reste 0,65 pour les liens existants. Les départs de la table restent symétriques face aux tirages horizontaux. Les bots de Tarte ta Face visent les trajectoires effectivement utilisées.

## Vérifications locales

- 359 tests serveur réussis, dont variété des conditions, accord mutuel avant une nouvelle configuration, trajectoires des bots, persistance du rythme partagé et compatibilité des anciens liens.
- 63 tests unitaires web réussis. Échantillons : 1 000 parties SPOT, 300 TRACK et 500 FLASH sans doublon de partie dans ces échantillons ; 30 paires et cinq catégories SPOT couvertes ; continuité et bornes des trajectoires ; deux ordres FLASH ; mémoire locale bornée, manches des dix dernières parties évitées et refus du stockage ; collisions répétées du générateur aléatoire.
- Les contenus version 1 sont comparés à une fixture extraite de la version publiée précédente. Une empreinte fixe protège les contenus version 2 représentatifs contre une modification accidentelle sans changement de version.
- Parcours navigateur ciblés sur desktop et mobile : 56 réussites et 6 anciens scénarios TRACE ignorés par la suite existante.
- Vérification finale du bundle et de la répartition des catégories : six parties complètes version 2 sur desktop/mobile, partage exact de la version, nouveau défi distinct et conservation de l’historique après rechargement.
- `npm run build:all` et contrôle de parité du bundle embarqué Android/iOS réussis. Captures SPOT et FLASH inspectées sur mobile ; la consigne d’ordre reste visible pendant la réponse.

## Limites

Unicité récente locale pour les trois jeux instantanés, pas unicité universelle à vie. Les liens et le rejeu explicite reproduisent volontairement un scénario. Les arènes gardent leurs cartes. Les tests ne prouvent ni plaisir durable ni rétention : cela nécessite des parties humaines répétées. Les binaires natifs sont compilés en CI ; la publication en store reste distincte.
