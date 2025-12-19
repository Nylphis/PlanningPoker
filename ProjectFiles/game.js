/**
 * Enum for the game modes
 * @readonly
 * @enum {number}
 */
const Mode = Object.freeze({
    UNANIMITY: 0,
    TMP: 1
});

/**
 * Enum for the planning poker cards
 * @readonly
 * @enum {number}
 */
const Card = Object.freeze({
    ZERO: "0",
    HALF: "0/5",
    ONE: "1",
    TWO: "2",
    THREE: "3",
    FIVE: "5",
    EIGHT: "8",
    THIRTEEN: "13",
    TWENTY: "20",
    FORTY: "40",
    HUNDRED: "100",
    UNKNOWN: "?",
    COFEE: "Café"
});


/**
 * The class of the Player
 */
class Player {
    /**
     * Create a player object
     * @param {string} id - The id of the player
     * @param {string} [name=Anonymous] - The name of the player
     */
    constructor(id, name = "Anonymous") {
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
     * @param {string} backlog - The json file including the full backlog
     * @param {Mode} mode - The game mode chosen (default = UNANIMITY)
     */
    constructor(backlog, mode = Mode.UNANIMITY) {
        this.backlog = JSON.parse(backlog);
        this.votedDifficulties = new Array();
        this.gamemode = mode;
        this.players = new Array();
        this.currentVotes = new Map();
        // this.chrono = 0;

        this.players.forEach(player => {
            player.obtainGame(this);
        });
    }
    
    /**
     * Check if there are already progress saved on the backlog
     */
    checkProgress() {
        this.backlog.forEach(item => {
            if (item.hasOwnProperty("difficulty")) {
                this.votedDifficulties.push(item.difficulty);
            }
            else {
                return;
            }
        });
    }
    
    /**
     * Add a player to this planning poker game
     * @param {string} player - The player to add (his id)
     */
    addPlayer(player) {
        this.players.push(player);
    }

    /**
     * Remove a player to this planning poker game
     * @param {string} player - The player to remove (his id)
     */
    removePlayer(player) {
        playerIndex = this.players.indexOf(player);
        if (playerIndex != -1) {
            this.players.splice(playerIndex, 1);
        }
    }

    /**
     * Calculate the result of the votes, depending on the gamemode chosen.
     * Also checks if every players has voted or not before calculating
     */
    calculateResult() {
        // Check if every players has voted
        this.players.forEach(player => {
            if (!this.currentVotes.has(player)) {
                console.log("Not every player has finished voting.")
                return;
            }
        });
        switch (this.gamemode) {
            case Mode.UNANIMITY:
                let votes = new Map();
                this.currentVotes.forEach(vote => {
                    if (!votes.has(vote)) {
                        votes.set(vote, 0);
                    }
                    votes.set(vote, votes.get(vote)+1);
                });
                // If unanimous, difficulty has been voted
                if (votes.length == 1) {
                    let result = votes.keys().next().value;
                    this.votedDifficulties.push(result);
                }
                // If not, reset and gotta retry
                else if (votes.length > 1) {
                    this.currentVotes.clear();
                }
                break;
            default:
                break;
        }
    }

    /**
     * Get and return the current task to evaluate of the backlog
     * @returns {string} The text of the task
     */
    getCurrentTask() {
        let currentProgress = this.votedDifficulties.length;
        return this.backlog[currentProgress].text;
    }
    
    /**
     * Vote for the current feature
     * @param {string} player - The player to remove (his id)
     * @param {string} card - The player to remove (his id)
     */
    vote(player, card) {
        this.currentVotes[this.players.indexOf(player)] = card;
    }

    /**
     * 
     */
    saveProgress() {
        // TODO
    }

    /**
     * Check and return a boolean if all the backlog's task has been evaluated or not
     * @returns {boolean} The boolean response
     */
    isFinished() {
        let currentProgress = this.votedDifficulties.length;
        return currentProgress == this.backlog.length ? true : false;
    }
}