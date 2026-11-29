# 🦇 Widget « Objectif d'abonnés » — gothique HIP

Un widget d'objectif d'abonnés pour tes lives TikTok, à ajouter dans **TikTok LIVE Studio** avec **Add source > Link**.

![Aperçu](apercu.png)

Quand l'objectif est atteint, une nuée de chauves-souris traverse le widget, pis l'objectif monte tout seul d'un palier :

![Objectif atteint](apercu-objectif-atteint.png)

---

## D'où viennent les abonnés en direct?

| Option | Ce qu'il faut lancer avant le live | Limites / ce qui peut briser |
|---|---|---|
| **1. TikFinity (recommandé)** | Ouvrir l'app TikFinity sur ton PC et la connecter à ton live (comme d'habitude) | TikFinity envoie les événements sur un WebSocket local (`ws://localhost:21213/`). C'est non officiel : si TikTok change de quoi, ça brise jusqu'à ce que TikFinity se mette à jour. Si TikFinity est fermé ou déconnecté, le widget ne bouge plus (il se reconnecte tout seul quand TikFinity revient). |
| 2. tiktok-live-connector | Node.js + un script qui roule dans un terminal à chaque live | Même technique non officielle que TikFinity (TikFinity est d'ailleurs fait par le même développeur), mais en plus : installation de Node, dépend d'un serveur de signature externe (Euler Stream) avec des limites de requêtes. Aucun gain par rapport à TikFinity → **pas inclus**. |
| 3. Manuel (plan de secours) | Double-cliquer `demarrer-serveur.bat` | Tout repose sur toi : tu cliques +1 / −1 dans le panneau. Rien de magique, mais ça ne brise jamais. |

**Ce que le widget compte, dans tous les cas :** il part du nombre `start` que tu mets dans l'URL, pis il ajoute les **nouveaux follows pendant le live**. TikTok ne donne pas le total d'abonnés de ton profil en direct, donc :
- avant chaque live, mets à jour `start` avec ton vrai nombre d'abonnés (affiché sur ton profil);
- les désabonnements ne sont pas détectés;
- une même personne qui se désabonne/réabonne n'est comptée qu'une fois (anti-doublon).

> 🔒 Aucun mot de passe TikTok, aucune clé, aucune info privée nulle part. Tout ce qui est dans ce dossier peut être public sans problème.

---

## Les fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `widget.css`, `widget.js` | Le widget lui-même |
| `bat.js` | Le dessin des chauves-souris (en vol, posées, suspendues), utilisé par l'objectif, les alertes et les écrans : **obligatoire** |
| `control.html` | Panneau : générateur de lien + contrôle manuel (+1 / −1) |
| `serveur-local.ps1`, `demarrer-serveur.bat` | Petit serveur local (juste pour le mode manuel ou le plan B) |
| `alerts.html`, `alerts.css`, `alerts.js` | Les alertes de follows et de cadeaux (voir la section **Alertes** plus bas) |
| `ecran.html`, `ecran.css`, `ecran.js` | Écrans « Le live commence bientôt », « Je reviens », « Fin du live » (section **Écrans** plus bas) |
| `simuler-tikfinity.ps1`, `simuler-tikfinity.bat` | Faux TikFinity (follows + cadeaux) pour tester sans être en live |
| `apercu*.png` | Captures du rendu |

---

## 1. Mettre le widget en ligne (GitHub Pages)

1. Va sur ton dépôt **llaika-hub/llaika-hub.github.io** sur github.com.
2. Clique **Add file > Upload files**.
3. Glisse le **dossier `follower-goal` au complet** dans la page (GitHub garde le nom du dossier).
4. En bas, clique **Commit changes**.
5. Attends 1-2 minutes, pis ouvre :
   **https://llaika-hub.github.io/follower-goal/?test=1&bg=1**
   Tu devrais voir le widget avec des abonnés simulés.

Le panneau est à : **https://llaika-hub.github.io/follower-goal/control.html**

---

## 2. L'ajouter dans TikTok LIVE Studio

1. Ouvre **control.html** (lien ci-haut), remplis tes réglages dans **1. Générateur de lien**, laisse « Mode test » à **Non**, pis clique **Copier le lien**.
2. Dans LIVE Studio : **Add source > Link**.
3. Colle le lien.
4. Si on te demande une taille : **Width 1080**, **Height 400**.
5. Réduis-le avec les poignées pis place-le en haut, sous ta facecam. Il reste net à n'importe quelle taille (tout est vectoriel). Garde les proportions (environ 2,7 : 1) pour ne pas l'écraser.

**Portrait (1080×1920) :** pleine largeur = 1080 × 400, ou un peu plus petit (ex. 900 × 333) pour laisser de la marge.
**Paysage (1920×1080) :** autour de 700 × 260 se lit bien sans prendre trop de place.

Le fond autour du cadre est transparent : seul le bloc prune et le cadre paraissent.

---

## 3. Changer les réglages par l'URL

Exemple :

```
https://llaika-hub.github.io/follower-goal/?title=155+complices+pour+Ivy&start=145&goal=155&step=10
```

| Paramètre | Ce que ça fait | Par défaut |
|---|---|---|
| `title` | Le titre. Écris `{goal}` pour afficher l'objectif actuel (ex. `{goal}+complices+pour+Ivy` → « 165 complices pour Ivy » après une montée de palier). Aussi : `{count}`, `{left}` (combien il en reste) | Objectif d'abonnés |
| `start` | Ton nombre d'abonnés au début du live | 0 |
| `goal` | L'objectif | 100 |
| `step` | De combien l'objectif monte quand il est atteint (`0` = il reste fixe) | 10 |
| `test` | `1` = abonnés simulés, `fast` = simulés rapides | (non) |
| `source` | `tikfinity`, `manual`, ou `tikfinity,manual` (les deux) | tikfinity |
| `done` | Le message quand l'objectif est atteint | ✦ Objectif atteint! ✦ |
| `bats` | Nombre de chauves-souris posées (0 à 3) | 3 |
| `names` | `0` = ne pas afficher le pseudo du nouvel abonné dans le « +1 » | affiché |
| `debug` | `1` = affiche l'état de connexion (TikFinity / panneau) en bas à droite | (non) |
| `reset` | `1` = repartir des chiffres de l'URL (ignore la progression gardée) | (non) |
| `bg` | `1` = fond foncé pour tester dans un navigateur (ne le mets pas dans LIVE Studio) | transparent |

**Écrire un titre dans l'URL :** remplace les espaces par `+`. Les accents marchent tels quels. Le plus simple reste le **générateur de lien** dans `control.html`, qui encode tout comme il faut.

**Progression gardée :** si LIVE Studio recharge la source pendant ton live (changement de scène, etc.), le widget reprend où il était. Après 12 h, ou si tu changes `start`/`goal`/`step`/`title`, il repart des chiffres de l'URL.

---

## 4. Tester avant d'être en live

1. **Dans ton navigateur :** ouvre
   `https://llaika-hub.github.io/follower-goal/?title={goal}+complices+pour+Ivy&start=150&goal=155&step=10&test=fast&bg=1`
   → en quelques secondes tu vois les +1, la nuée de chauves-souris, pis l'objectif qui monte à 165.
2. **Dans LIVE Studio :** ajoute le même lien sans `&bg=1`. Un badge « MODE TEST » s'affiche en bas à droite pour que tu n'oublies pas de l'enlever avant le vrai live.
3. **La connexion TikFinity, sans être en live (simulateur) :** TikFinity a besoin d'un live pour se connecter, alors le dossier contient un **faux TikFinity** qui imite son WebSocket.
   1. Ferme TikFinity (le simulateur prend le même port).
   2. Double-clique **`simuler-tikfinity.bat`**. Laisse la fenêtre ouverte.
   3. Dans LIVE Studio, mets le lien du widget avec `&debug=1` à la fin (sans `test=`).
   4. Le badge doit afficher **« TikFinity: connecté ✓ »**, pis un faux abonné « (simulé) » arrive toutes les 3 à 6 secondes.
   5. Ferme la fenêtre du simulateur, enlève `&debug=1`, pis ajoute `&reset=1` une fois pour effacer les faux abonnés (enlève-le ensuite).

   Si ça marche avec le simulateur, ça va marcher avec le vrai TikFinity : c'est exactement le même chemin (LIVE Studio → widget → `localhost:21213`).
4. **Pendant ton premier vrai live :** ajoute `&debug=1` quelques minutes pour confirmer « TikFinity: connecté ✓ », pis enlève-le.

---

## 5. Avant chaque live (checklist)

- [ ] Ouvrir **TikFinity** et le connecter à ton live.
- [ ] Mettre à jour `start=` dans le lien de la source (Properties de la source Link dans LIVE Studio) avec ton vrai nombre d'abonnés.
- [ ] Vérifier que le lien n'a **pas** `test=` ni `bg=`.
- [ ] (Mode manuel seulement) Double-cliquer `demarrer-serveur.bat` et laisser la fenêtre ouverte.

---

## 6. Mode manuel (plan de secours)

1. Télécharge le dossier `follower-goal` sur ton PC (ou garde la copie que tu as déjà).
2. Double-clique **`demarrer-serveur.bat`**. Une fenêtre noire s'ouvre (laisse-la ouverte) et le panneau s'ouvre dans ton navigateur.
   Si Windows affiche « Windows protected your PC », clique **More info > Run anyway** (c'est ton propre fichier).
3. Dans le lien du widget, mets `source=manual` (ou `source=tikfinity,manual` pour combiner les deux).
4. Dans le panneau (**2. Contrôle manuel**) : les deux pastilles doivent être vertes. Clique **+1**, **−1**, **+5**, **+10**, fixe le nombre ou l'objectif, ou **Fêter maintenant 🦇**. Raccourcis : `+` et `-` au clavier.

---

## Dépannage

**Le badge `debug` dit « TikFinity: déconnecté » alors que TikFinity est ouvert.**
Certaines versions récentes de Chromium bloquent les pages web publiques (comme github.io) qui essaient de parler à ton PC (`localhost`). Si c'est le cas dans LIVE Studio, utilise le **plan B : le widget servi par ton PC** :
1. Double-clique `demarrer-serveur.bat` (avant chaque live).
2. Dans le générateur de lien, choisis **Où est hébergé le widget : Local**, ce qui donne un lien du genre
   `http://localhost:21300/index.html?title=...&start=145&goal=155&step=10`
3. Mets ce lien-là dans la source Link. Tout reste sur ton PC, donc rien à bloquer.

**Rien ne bouge pendant le live.** Vérifie que TikFinity est bien connecté à ton live (pas juste ouvert), pis teste avec `&debug=1`.

**Le compteur est parti d'un vieux chiffre.** Ajoute `&reset=1` une fois, recharge, pis enlève-le.

**Le titre est trop long.** Il rapetisse tout seul pour rentrer dans le cadre, mais un titre court reste plus lisible.

**Le port 21213 ou 21300 est déjà pris.** `tfport=` change le port de TikFinity (si tu l'as changé dans TikFinity) et `ctrlport=` celui du serveur local (lance alors `serveur-local.ps1 -Port <numéro>`).

---

# 🦇 Alertes — follows et cadeaux

Une deuxième source, **invisible tant qu'il ne se passe rien**. Quand quelqu'un te suit ou t'envoie un cadeau, deux chauves-souris arrivent, le cadre gothique se déplie avec le pseudo (et l'avatar ou l'image du cadeau), un petit son de cloche joue, pis tout repart. Les alertes passent une à la fois (file d'attente) et accélèrent s'il y en a plusieurs qui attendent.

| Follow | Cadeau | Cadeau légendaire (+ nuée de chauves-souris) |
|---|---|---|
| ![](apercu-alerte-follow.png) | ![](apercu-alerte-gift.png) | ![](apercu-alerte-big.png) |

Dans le vrai live, le losange rose est remplacé par **l'image du cadeau** TikTok, pis la chauve-souris du follow par **l'avatar** de la personne.

## L'ajouter dans LIVE Studio

1. **Add source > Link**, avec ce lien :
   ```
   https://llaika-hub.github.io/follower-goal/alerts.html
   ```
2. Taille : **Width 1080**, **Height 400**.
3. Pour la placer, ajoute `?demo=follow` au lien : une alerte reste affichée en permanence. Place-la, pis **enlève `?demo=follow`** (sinon elle reste là pendant ton live!).
4. Mets cette source **en haut de la liste** pour qu'elle passe par-dessus le jeu et la caméra.
5. Si tu gardes aussi la source **Alert** de TikTok, masque-la ou enlève les follows/cadeaux de ses réglages, sinon tu vas avoir les alertes en double.

TikFinity doit être ouvert et connecté, comme pour l'objectif.

## Réglages par l'URL

Exemple : `alerts.html?mincoins=5&bigcoins=200&duration=7&volume=50`

| Paramètre | Ce que ça fait | Par défaut |
|---|---|---|
| `follow=0` | Pas d'alertes de follow | activées |
| `gifts=0` | Pas d'alertes de cadeaux | activées |
| `mincoins` | Valeur minimale (en coins, combo compris) pour afficher un cadeau | 1 |
| `bigcoins` | À partir de combien de coins c'est un « cadeau légendaire » (nuée + son spécial) | 100 |
| `duration` | Durée d'une alerte, en secondes | 6 |
| `sound=0` | Pas de son | son activé |
| `volume` | Volume de 0 à 100 | 70 |
| `followsound`, `giftsound`, `bigsound` | Lien vers ton propre son (.mp3) à la place de la cloche | cloche générée |
| `followtitle` | Le titre d'un follow | Nouvelle chauve-souris! |
| `followtext` | La ligne sous le pseudo | vient de rejoindre l'armée |
| `gifttitle` | Le titre d'un cadeau | Merci pour le cadeau! |
| `bigtitle` | Le titre d'un cadeau légendaire | ✦ Cadeau légendaire! ✦ |
| `avatars=0` | Ne pas afficher la photo de profil (chauve-souris à la place) | affichée |
| `demo` | `follow`, `gift` ou `big` : alerte fixe pour placer la source | — |
| `test` | `1` ou `fast` : faux follows et cadeaux en boucle | — |
| `debug=1` | Affiche « TikFinity: connecté ✓ » en bas à droite | — |

Comme pour l'objectif : `+` remplace les espaces dans le lien.

**Ton propre son :** mets le fichier `.mp3` dans le dossier `follower-goal` sur GitHub, pis ajoute par exemple `&followsound=mon-son.mp3`.

## Comment les cadeaux sont comptés

- **Combos** (ex. 30 roses d'affilée) : **une seule alerte** à la fin du combo, « Rose ×30 · 30 coins ».
- Les coins affichés = prix du cadeau × quantité.
- Chaque personne a **une seule alerte de follow** par live, même si elle se désabonne pis se réabonne.

## Tester sans être en live

- **Juste le look :** `alerts.html?test=fast&bg=1` dans ton navigateur.
- **La vraie connexion :** ferme TikFinity, double-clique `simuler-tikfinity.bat`, pis mets `alerts.html?debug=1` dans LIVE Studio. Le simulateur envoie des faux follows, des combos de roses pis des gros cadeaux (ça fait aussi monter ton objectif : ajoute `&reset=1` une fois au lien de l'objectif après le test).

**Le son :** si tu n'entends rien dans LIVE Studio, vérifie que la source Link n'est pas en sourdine (réglages audio de la source dans LIVE Studio). Si ça ne passe toujours pas, mets `sound=0` et garde les sons de TikFinity.

---

# 🌙 Écrans — début, pause, fin

Des écrans plein format pour ne jamais montrer un écran noir : le début du live, les pauses (ou les chargements de FiveM) et la fin. Le centre, c'est une **arche gothique double en néon**, violette à gauche et rose à droite, avec la pleine lune posée sur sa pointe et des nuages mauves qui dérivent autour. Tout bouge : à l'ouverture, l'arche se dessine, puis le néon respire et grésille de temps en temps. Un éclat de lumière fait le tour de l'arche, la lune brille, des braises montent et des chauves-souris passent (deux restent posées sur l'arche). Dans l'arche, il y a le titre, un compte à rebours et ton objectif d'abonnés.

| Je reviens (paysage) | Fin du live (paysage) | Début (portrait) |
|---|---|---|
| ![](apercu-ecran-pause.png) | ![](apercu-ecran-fin.png) | ![](apercu-ecran-debut-portrait.png) |

Il y a **une page pour le portrait** et **une page pour le paysage**. Chacune garde toujours son format, et le décor remplit toute la source, peu importe sa taille.

## Les liens

(`…` = `https://llaika-hub.github.io/follower-goal`)

| Écran | Portrait (1080 × 1920) | Paysage (1920 × 1080) |
|---|---|---|
| Le live commence bientôt | `…/ecran-portrait.html?type=debut` | `…/ecran-paysage.html?type=debut` |
| Je reviens | `…/ecran-portrait.html?type=pause` | `…/ecran-paysage.html?type=pause` |
| Fin du live | `…/ecran-portrait.html?type=fin` | `…/ecran-paysage.html?type=fin` |

Mets les liens **portrait** dans la liste **Portrait** de LIVE Studio, pis les liens **paysage** dans la liste **Landscape**. (L'ancienne page `ecran.html` marche encore : elle devine le format selon la taille de la source.)

## L'ajouter dans LIVE Studio

Tu as deux façons de faire :

**Une scène par écran (le plus propre)** : crée une scène « Je reviens » (et « Début », « Fin »), ajoute-y **Add source > Link** avec le lien, en **1080 × 1920** pour le portrait et **1920 × 1080** pour le paysage, en plein écran. Pendant le live, tu changes de scène.

**Une source par-dessus ta scène de jeu** : ajoute la source Link **en haut de la liste**, en plein écran, pis cache-la avec l'œil. Quand tu pars, tu la montres; quand tu reviens, tu la caches.

Garde tes alertes **au-dessus** de l'écran dans la liste, comme ça les follows et les cadeaux s'affichent même pendant une pause.

## Réglages par l'URL

Exemple : `ecran-portrait.html?type=pause&info=Suis-moi+@lliaikaill|Merci+pour+les+roses!`

L'écran « Je reviens » n'a **pas** de compte à rebours par défaut (tu ne sais jamais combien de temps tu pars). Si un jour tu en veux un, ajoute `&minutes=10`.

Sans `info=`, aucun message ne s'affiche en bas.

| Paramètre | Ce que ça fait | Par défaut |
|---|---|---|
| `type` | `debut`, `pause` ou `fin` | pause |
| `title` | Le grand titre | selon le type |
| `subtitle` | La phrase en dessous | selon le type |
| `minutes` | Compte à rebours en minutes (`0` = pas de compte à rebours) | 5 (début), 0 (pause, fin) |
| `heure` | Compte à rebours jusqu'à une heure précise, ex. `heure=21:30` | — |
| `done` | Le texte quand le compte à rebours arrive à zéro | « Ça commence! » / « J'arrive! » |
| `info` | Messages qui défilent en bas, séparés par `\|` | — |
| `goal=0` | Cacher l'objectif d'abonnés | affiché |
| `bats` | Combien de chauves-souris (0 à 12) | 6 |
| `format` | Forcer `portrait` ou `paysage` | automatique |
| `transparent=1` | Pas de ciel ni de nuages (juste l'arche, la lune et le texte, par-dessus ton jeu) | ciel de nuit |

**Le compte à rebours** repart à zéro chaque fois que l'écran réapparaît (si LIVE Studio met la source en pause quand elle est cachée), ou quand tu recharges la source. Avec `heure=21:30`, il vise toujours la même heure, peu importe quand tu l'affiches : c'est idéal pour l'écran de début.

**L'objectif d'abonnés** est lu directement dans ton widget d'objectif (même site, même navigateur). Sur l'écran de fin, il affiche aussi « +13 nouvelles chauves-souris ce soir ». Si LIVE Studio ne partage pas la mémoire entre ses sources Link, l'objectif ne s'affiche juste pas, et le reste de l'écran fonctionne pareil.

**Pour essayer le compte à rebours dans ton navigateur :** ouvre `ecran-paysage.html?type=debut&minutes=0.2`. Il dure 12 secondes, puis tu vois « Ça commence! ».
