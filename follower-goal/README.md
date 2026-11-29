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
| `control.html` | Panneau : générateur de lien + contrôle manuel (+1 / −1) |
| `serveur-local.ps1`, `demarrer-serveur.bat` | Petit serveur local (juste pour le mode manuel ou le plan B) |
| `apercu.png`, `apercu-objectif-atteint.png` | Captures du rendu |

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
3. **Avec TikFinity :** ouvre TikFinity, connecte-le à ton live, pis ajoute `&debug=1` au lien. Le badge doit afficher **« TikFinity: connecté ✓ »**. Enlève `&debug=1` après.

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
