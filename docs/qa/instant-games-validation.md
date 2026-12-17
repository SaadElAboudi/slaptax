# Validation des défis SPOT, TRACK et FLASH

## Périmètre

Trois jeux sans compte, catalogue dédié, scénarios déterministes, résultats et liens de défi, hub `/play`, aperçus de partage côté serveur. Les pilotes sont distincts du catalogue compétitif existant.

## Vérifications locales

Environnement temporaire Node 22.16.0 ARM64, car les exécutables récents préinstallés sont incompatibles avec ce Mac.

- `npm test` : 352 tests serveur réussis.
- `npm --prefix web run test:unit` : 55 tests réussis.
- `npm --prefix web run test:build-tools` : 6 tests réussis.
- `npm run build:all` : compilation web, bundle embarqué et synchronisation Capacitor réussies.
- `npm run mobile:check` : sources communes, bundle embarqué, Android et iOS identiques.
- Suite de livraison Playwright : 181 réussites, 11 scénarios ignorés par la suite existante, aucun échec, projets desktop et mobile Chromium. Les nouveaux tests SPOT/TRACK/FLASH sont inclus.
- Inspection visuelle de TRACK, observation et disposition des billes.

## Limites

Les scores restent déclaratifs ; pas de classement officiel ni de preuve de performance. Aucun test physique Android/iPhone, mesure de rétention ou publication TikTok. La compilation native locale est indisponible faute de Xcode complet et de chaîne Android utilisable ; les binaires Android et iOS simulateur sont confiés au workflow GitHub existant. Une synchronisation Capacitor seule ne met pas à jour une application installée. Les artefacts CI non signés ne constituent pas une publication en store.

## Stabilisation du contrôle CI existant

La première exécution GitHub a validé desktop et les trois nouveaux jeux sur mobile, mais a exposé une course dans `tower-combo.spec.ts` : l’état observé par le test pouvait encore être celui du troisième bloc alors que le DOM affichait le quatrième. Le contrôle attend maintenant explicitement le niveau 4 côté snapshot et vérifie que la largeur est positive et inférieure à celle du bloc précédent. Les modes entraînement et défi partagé passent chacun trois répétitions sur mobile (six réussites), sans modifier les règles du jeu ni désactiver le scénario.
