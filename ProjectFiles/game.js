/*
- Affichage et choix des cartes
- Vote sur les cartes
- Mise en commun des résultats
- Validation des choix des joueurs
- Gestion des tours de jeu
- Chronomètres

- Comptage des votes et comparaisons des cartes
- Cas mode strict
- Cas autre mode (à définir)
*/

/**
 * Enum for the game modes
 * @enum {number}
 */
const Mode = Object.freeze({
    UNANIMITY: 0,
    TMP: 1
});

/**
 * Enum for the planning poker cards
 * @enum {number}
 */
const Card = Object.freeze({
    ZERO: 0,
    HALF: 0.5,
    ONE: 1,
    TWO: 2,
    THREE: 3,
    FIVE: 5,
    EIGHT: 8,
    THIRTEEN: 13,
    TWENTY: 20,
    FORTY: 40,
    HUNDRED: 100,
    UNKNOWN: -1,
    COFEE: -2
});

/**
 * @return it just return 0 to test the unit testing (+ to test the documentation)
 */
class Player {
    /**
     * Create a player object
     * @param {string} id - The id of the player
     * @param {string} [name=Anonymous] - The name of the player
     */
    constructor(id, name) {
        this.id = id;
        this.name = name;
    }

    /**
     * Change the name of the player
     * @param {string} name - The new name of the player
     */
    changeName(name) {
        this.name = name;
    }

    /**
     * Let the player get a reference to the game
     * @param {PlanningPokerGame} game - The planning poker game
     */
    obtainGame(game) {
        this.game = game;
    }
}

/**
 * The main class of the game
 */
class PlanningPokerGame {
    /**
     * Create the game object
     * @param {string} backlogs - The json file including the full backlogs
     * @param {Mode} mode - The game mode chosen (default = UNANIMITY)
     */
    constructor(backlogs, mode = Mode.UNANIMITY) {
        this.backlogs = backlogs;
        this.gamemode = mode;
        this.players = new Array();
        this.currentProgress = 0;
        this.currentVotes = new Map();
        // this.chrono = 0;

        players.forEach(player => {
            player.obtainGame(this);
        });
    }
    
    /**
     * Add a player to this planning poker game
     */
    addPlayer(player) {
        this.players.push(player);
    }

    /**
     * Vote for the current feature
     */
    calculateResult() {
        // TODO
    }
    
    /**
     * Vote for the current feature
     */
    vote(player, card) {
        this.currentVotes[this.players.indexOf(player)] = card;

        // Need to check if every player has voted, if so then call "calculateResult()"
    }
}

console.log("hey");

/*

cartes : 0 0.5 1 2 3 5 8 13 20 40 100 ? cofee

> chaque backlog
- affiche backlog
- chaque joueur vote (dans le temps imparti, aucun vote = "?")
- mise en commun -> résultat du mode
    > succès, on pass au prochain backlog
    > échec, recommence le tour
*/