const fs = require('fs');

/**
 * Enum for the game modes
 * @readonly
 * @enum {number}
 */
const Mode = Object.freeze({
    UNANIMITY: 0,
    AVERAGE: 1
});

/**
 * The main class of the game
 */
class PlanningPokerGame {
    /**
     * Create the game object
     * @param {string} backlogFileName - The name of the backlog file to read
     * @param {Mode} [mode=Mode.UNANIMITY] - The game mode chosen (default = UNANIMITY)
     */
    constructor(backlogFileName, mode = Mode.UNANIMITY) {
        this.backlogFileName = backlogFileName;
        this.backlog = JSON.parse(fs.readFileSync(backlogFileName));
        this.votedDifficulties = new Array();
        this.gamemode = mode;
        this.players = new Array();
        this.currentVotes = new Map();
        this.firstTurn = true;

        this.checkProgress();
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
        let playerIndex = this.players.indexOf(player);
        if (playerIndex != -1) {
            this.players.splice(playerIndex, 1);
            if (this.currentVotes.has(player)) {
                this.currentVotes.delete(player);
            }
        }
    }

    /**
     * Calculate which is the nearest card based on the average obtained of the votes
     * @returns {string} The card
     */
    getNearestCardToAverage(avg) {
        if (avg < 0.25) { return "0"; } else
        if (avg < 0.75) { return "0/5"; } else
        if (avg < 1.5) { return "1"; } else
        if (avg < 2.5) { return "2"; } else
        if (avg < 4.0) { return "3"; } else
        if (avg < 6.5) { return "5"; } else
        if (avg < 10.5) { return "8"; } else
        if (avg < 16.5) { return "13"; } else
        if (avg < 30.0) { return "20"; } else
        if (avg < 70.0) { return "40"; }
        else { return "100"; }
    }

    /**
     * Calculate the result of the votes, depending on the gamemode chosen
     * Also check if every player has voted or not before proceeding further to calculate
     * Will either return the voted card, or nothing depending on the success
     * In either case, the votes will be reset and players will need to vote again
     * @returns {string} The card that has been voted if successful, if not return an empty string, and undefined if not all players have voted
     */
    calculateResult() {
        // Check if every players has voted
        let missingVote = false;
        this.players.forEach(player => {
            if (missingVote) {
                return;
            }
            if (!this.currentVotes.has(player)) {
                console.log("Not every player has finished voting.");
                missingVote = true;
            }
        });
        if (missingVote) {
            return;
        }
        
        if (this.isFinished()) {
            console.log("No more calculating votes ! The planking poker game has ended");
            return;
        }

        let votes = new Map();
        this.currentVotes.forEach(vote => {
            if (!votes.has(vote)) {
                votes.set(vote, 0);
            }
            votes.set(vote, votes.get(vote)+1);
        });

        // If all has voted the cofee break
        if (votes.size == 1 && votes.has("Café")) {
            this.currentVotes.clear();
            this.firstTurn = true;
            return "Café";
        }

        if (this.firstTurn) {
            // If all votes are unanimous, difficulty has been voted
            if (votes.size == 1) {
                let result = votes.keys().next().value;
                this.votedDifficulties.push(result);
                return result;
            }
            // If not, reset and gotta retry
            else if (votes.size > 1) {
                this.currentVotes.clear();
                this.firstTurn = false;
                return "";
            }
        }

        switch (this.gamemode) {
            case Mode.UNANIMITY:
                // If all votes are unanimous, difficulty has been voted
                if (votes.size == 1) {
                    let result = votes.keys().next().value;
                    this.votedDifficulties.push(result);
                    return result;
                }
                // If not, reset and gotta retry
                else if (votes.size > 1) {
                    this.currentVotes.clear();
                    return "";
                }
                break;
            case Mode.AVERAGE:
                let total = 0;
                let count = 0;
                for (const [key, value] of votes.entries()) {
                    if (key == "?" || key == "Café") {
                        continue;
                    }
                    else if (key == "0/5") {
                        total += 0.5;
                        count += value;
                        continue;
                    }
                    else {
                        total += key * value;
                        count += value;
                    }
                }
                let result = this.getNearestCardToAverage(total / count);
                this.votedDifficulties.push(result);
                return result;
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
        if (this.isFinished()) {
            return "The entirety of the backlog has been evaluated.";
        }
        let currentProgress = this.votedDifficulties.length;
        return this.backlog[currentProgress].text;
    }
    
    /**
     * Vote for the current feature
     * @param {string} player - The player who is voting (his id)
     * @param {string} card - The card he choosed
     */
    vote(player, card) {
        if (this.isFinished()) {
            console.log("No more vote ! The planking poker game has ended");
            return;
        }
        this.currentVotes.set(player, card);
    }

    /**
     * Write a new json backlog file where the progress with the difficulties voted, has been saved
     * @param {string} [saveFileName=""] - The name of the save file (default = "")
     */
    saveProgress(saveFileName = "") {
        let savedBacklog = JSON.parse(JSON.stringify(this.backlog));
        let name = saveFileName ? saveFileName : "save-" + this.backlogFileName;
        for (const [i, diff] of this.votedDifficulties.entries()) {
            savedBacklog[i].difficulty = diff;
        }
        fs.writeFile(name, JSON.stringify(savedBacklog), 'utf8', (err) => {
            if (err) {
                console.log("Error: Writing progress to json file failed");
            }
            else {
                console.log("Progress saved to '" + name + "'.");
            }
        });
    
    }
    /**
     * Check and return a boolean if all the backlog's task has been evaluated or not
     * @returns {boolean} The boolean response
     */
    isFinished() {
        let currentProgress = this.votedDifficulties.length;
        return currentProgress >= this.backlog.length ? true : false;
    }
}