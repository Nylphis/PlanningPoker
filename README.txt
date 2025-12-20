## Planning Poker – Application collaborative en temps réel sur navigateur

Application web de Planning Poker permettant à une équipe d’estimer des tâches à partir d’un fichier CSV 
avec import des tâches, gestion des votes, modes de jeu et export des résultats.

Le projet repose sur Node.js et Socket.IO et fonctionne en local (multi-onglets ou multi-navigateurs), 
Node.js est donc nécessaire pour faire fonctionner le projet.

---

## Fonctionnalités principales

- Création de salons multi-joueurs
- Rôle hôte (créateur du salon)
- Import d’un backlog depuis un fichier CSV
- Sélection du mode de jeu :
  - Unanimité -> tout le monde doit voter la même chose à chaque tour
  - Moyenne -> fait la moyenne des votes s'il n'y a pas eut ananimité à partir du tour 2
- Vote des joueurs via cartes Planning Poker
- Révélation des votes contrôlée par l’hôte
- Gestion des tours (retry, pause café)
- Attribution automatique d’un score à chaque tâche en fonction des votes
- Export du CSV final avec les scores et l'id du salon

---

## Comment jouer

1. L’hôte lance le serveur (commande "npm start" dans un terminal sur le projet, script de lancement visible dans le fichier "jsdoc.json")
2. L’hôte ouvre l’application dans son navigateur
3. Les joueurs rejoignent le salon (autres onglets ou navigateurs)
4. L’hôte choisit le mode de jeu
5. L’hôte importe un fichier CSV de tâches
6. Une tâche est sélectionnée
7. Chaque joueur vote avec une carte
8. L’hôte révèle les votes
9. Le score est attribué à la tâche
10. À la fin, l’hôte télécharge le CSV final avec les scores

---

## Format du fichier CSV

Le fichier CSV importé doit respecter le format suivant :

id,name,score
1,nomTache1,
2,nomTache2,
3,nomTache3,
...

Un fichier CSV de test est fournit avec le projet à cet emplacement : "./PlanningPoker/ProjectFiles/Ressources/TestTaches.csv"

---

## Téléchargement du CSV final

Attention, toutes les fenêtres d'alertes doivent être fermées par tous les joueurs avant de télécharger le CSV final,
il risque sinon de n'être que partiellement à jour.


---

## Architecture du projet (faite sur https://tree.nathanfriend.com, plutôt pratique)

.
└── ./PlanningPoker/
    ├── ./PlanningPoker/.git
    ├── ./PlanningPoker/.github                                 # Configuration GitHub
    ├── ./PlanningPoker/node_modules
    ├── ./PlanningPoker/ProjectFiles/
    │   ├── ./PlanningPoker/ProjectFiles/Ressources             # Images et assets (dont CSV tests)
    │   ├── ./PlanningPoker/ProjectFiles/Main.js                # Logique client (UI + Socket.IO)
    │   ├── ./PlanningPoker/ProjectFiles/PlanningPoker.css      # Visuel de la page
    │   └── ./PlanningPoker/ProjectFiles/PlanningPoket.html     # Interface principale
    ├── ./PlanningPoker/.gitattributes
    ├── ./PlanningPoker/.php-preview-router.php
    ├── ./PlanningPoker/babel.config.js
    ├── ./PlanningPoker/index.js
    ├── ./PlanningPoker/index.test.js
    ├── ./PlanningPoker/jsdoc.json
    ├── ./PlanningPoker/package.json                            # Dépendances et scripts
    ├── ./PlanningPoker/package-lock.json
    ├── ./PlanningPoker/PlanningPokerGame.js                    # Moteur de jeu (votes, modes, calculs)
    └── ./PlanningPoker/server.js                               # Serveur Node.js + Socket.IO