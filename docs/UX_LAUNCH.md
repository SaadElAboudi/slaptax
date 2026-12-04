# SlapTax — cohérence de l’expérience de lancement

## Identité commune

L’accueil, les salons, les défis, les résultats, le classement, le profil,
les jetons, l’aide et le support partagent l’identité bleu/jaune, les contours
foncés, les boutons arrondis et les mêmes styles de texte. Les décors et les
couleurs d’équipe des jeux restent distincts : l’identité commune encadre les
parties sans changer leurs règles.

Les jetons visuels sont définis dans `web/src/styles/cartoon.css` et
`web/src/styles/experience.css`. Les modules utilisent ces variables pour les
surfaces, les actions principales et secondaires, les champs et les états.
`ExperienceState` distingue chargement, erreur avec nouvel essai et absence de
résultats. Les états vides conduisent vers une action de jeu pertinente.

Les libellés français des entrées en jeu et des défis sont accentués. La même
promesse reste visible : « Joue. Défie un ami. Prends ta revanche. » Les détails
internes du calcul des scores sont remplacés par des explications utiles au
joueur. Le combat est clairement présenté comme solo contre des robots, sans
classement ni récompense.

## Comportements corrigés

- Les réglages utilisent une fenêtre modale, gardent le focus au clavier,
  bloquent le défilement de la page et rendent le focus à leur fermeture.
- Un pseudo est confirmé et conservé localement après réponse du serveur.
  Un échec de sauvegarde reste visible et permet de réessayer.
- Le classement ne présente pas une erreur réseau comme un classement vide.
- Historique et défis disposent de chargements, d’états vides et de reprises
  après erreur cohérents. Les dates suivent la langue choisie.
- Le cadre des sessions de jeu reprend les mêmes boutons et couleurs de marque.
- L’icône du navigateur, l’icône d’accueil iOS et l’aperçu social reprennent la
  marque. Le navigateur utilise la même couleur de barre que l’application.

## Vérification

`web/e2e/experience-consistency.spec.ts` couvre les écrans à 320 px, les réglages,
la reprise après erreur de classement et la sauvegarde du pseudo après panne.
La configuration `playwright.release.config.ts` inclut ces contrôles dans la
suite de publication mobile et ordinateur.

Commandes de validation :

```sh
npm test
npm --prefix web run test:unit
npm --prefix web run test:build-tools
npm run build:all
npm run mobile:check
cd web
npm run qa:release
```

Régénération des images de marque : `node web/scripts/brand-assets.mjs` depuis la
racine, avec les dépendances web installées. Les SVG sont les sources.

La synchronisation des bundles natifs ne constitue pas une publication store.
Le site web est vérifié sur Render après publication ; les compilations,
signatures et soumissions Android/iOS restent distinctes.

## Résultat des contrôles du 4 décembre 2026

- 346 tests serveur passent après mise à jour de `ws` en 8.23.1.
- 48 tests unitaires web et 6 tests des outils de build passent.
- L’exécution complète des 162 scénarios de publication donne 150 succès,
  11 exclusions de plateforme et un défaut de reprise du classement. Ce défaut
  est corrigé : les 14 parcours ciblés d’interface et de reconnexion repassent
  sur les builds définitifs, sur Chromium mobile et ordinateur.
- Sept parcours WebKit avec profil iPhone passent après correction du parcours
  clavier des réglages. Le cas du classement est rejoué avec succès sur WebKit
  après sa dernière correction.
- `npm run build:all` et `npm run mobile:check` passent. La provenance partagée
  des bundles Android/iOS est `e818b0a5fc6d`.
- L’audit npm des dépendances de production du serveur et du web ne signale
  aucune vulnérabilité après la correction WebSocket.

La dépendance WebSocket est mise à jour pour corriger
[GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr).
Aucun binaire Android/iOS signé ni aucune soumission store n’est produit ici.
Les tests de navigateur ne remplacent pas une validation sur téléphones physiques.
