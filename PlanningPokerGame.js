/**
 * Enum des modes de jeu
 * @readonly
 * @enum {number}
 */
const Mode = Object.freeze({
  UNANIMITY: 0,
  AVERAGE: 1
});

class PlanningPokerGame {
  /**
   * @param {Array<Object>} tasks
   * @param {Mode} [mode=Mode.UNANIMITY]
   */
  
  constructor(tasks, mode = Mode.UNANIMITY) {
    this.setBacklog(tasks);
    this.setMode(mode);

    /** @type {Set<string>} */
    this.players = new Set();

    /** @type {Map<string, string>} */
    this.currentVotes = new Map();

    /** @type {boolean} */
    this.firstTurn = true;

    /** @type {Object|null} */
    this.lastResolution = null;
  }

  /**
   * @param {Array<Object>} tasks
   */
  setBacklog(tasks) {
    this.tasks = Array.isArray(tasks) ? tasks : [];
    this.currentTaskId = null;
  }

  /**
   * @param {Mode} mode
   */
  setMode(mode) {
    this.mode = mode;
  }

  /**
   * @param {string} taskId
   */
  setCurrentTaskById(taskId) {
    this.currentTaskId = taskId;

    // on ne force pas l'unanimité au premier tour du mode average
    this.firstTurn = (this.mode === Mode.UNANIMITY);
    
    this.currentVotes.clear();
  }

  /**
   * @returns {Object|null}
   */
  getCurrentTask() {
    if (!this.currentTaskId) return null;
    return this.tasks.find(t => t.id === this.currentTaskId) || null;
  }


  // ========== PLAYERS ==========

  /**
   * @param {string} playerId
   */
  addPlayer(playerId) {
    this.players.add(playerId);
  }

  /**
   * @param {string} playerId
   */
  removePlayer(playerId) {
    this.players.delete(playerId);
    this.currentVotes.delete(playerId);
  }

  // ========== VOTE ==========

  /**
   * @param {string} playerId
   * @param {string} card
   */
  vote(playerId, card) {
    this.currentVotes.set(playerId, String(card));
  }

  /**
   * @returns {boolean}
   */
  everyoneVoted() {
    return this.players.size > 0 && this.currentVotes.size === this.players.size;
  }

  clearVotes() {
    this.currentVotes.clear();
  }

  /**
   * @returns {Object}
   */
  getVotesObject() {
    return Object.fromEntries(this.currentVotes.entries());
  }

  // ========== HELPERS ==========

  /**
   * @param {string} card
   * @returns {boolean}
   */
  static isCoffee(card) {
    return card === "coffee";
  }

  /**
   * @param {string} card
   * @returns {boolean}
   */
  static isQuestion(card) {
    return card === "?";
  }

  /**
   * @param {string} card
   * @returns {number|null}
   */
  static toNumeric(card) {
    if (card === "0/5") return 0.5;
    const n = Number(card);
    return Number.isFinite(n) ? n : null;
  }

  /**
   * @param {number} avg
   * @returns {string}
   */
  static getNearestCardToAverage(avg) {
    if (avg < 0.25) return "0";
    if (avg < 0.75) return "0/5";
    if (avg < 1.5) return "1";
    if (avg < 2.5) return "2";
    if (avg < 4.0) return "3";
    if (avg < 6.5) return "5";
    if (avg < 10.5) return "8";
    if (avg < 16.5) return "13";
    if (avg < 30.0) return "20";
    if (avg < 70.0) return "40";
    return "100";
  }
  
  /**
   * @returns {Object}
   * @returns {"WAIT"|"COFFEE"|"RETRY"|"RESULT"|"NO_TASK"}
   * @returns {string}
   */

  resolveVotes() {

    // pas de tâche active = rien à faire
    if(!this.currentTaskId){
      return {type: "NO_TASK"};
    }

    // pas encore tous les votes
    if(!this.everyoneVoted()) {
      return {type: "WAIT"};
    }

    // comptage
    const counts = new Map();
    for(const vote of this.currentVotes.values()){
      counts.set(vote, (counts.get(vote) || 0) + 1);
    }

    // pause café si tous le monde a voté pour
    if(counts.size === 1 && counts.has("coffee")) {
      this.currentVotes.clear();
      this.firstTurn = true;
      this.lastResolution = { type: "COFFEE", value: "coffee" };
      return { type:"COFFEE", value:"coffee"};
    }

    // Tour 1 : tentative d'unanimité
    if (this.firstTurn) {
      if(counts.size === 1){
        const result = counts.keys().next().value;
        this.currentVotes.clear();
        this.firstTurn = true;
        this.lastResolution = { type: "RESULT", value: result};
        return { type: "RESULT", value: result};
      }
      else {
        this.currentVotes.clear();
        this.firstTurn = false;
        this.lastResolution = { type: "RETRY"};
        return { type: "RETRY" };
      }
    }

    // Tours suivants (selon le mode)
    if (this.mode == Mode.UNANIMITY) {
      if (counts.size === 1){
        const result = counts.keys().next().value;
        this.currentVotes.clear();
        this.firstTurn = true;
        this.lastResolution = { type: "RESULT", value: result };
        return { type: "RESULT", value:result}
      }
      else{
        this.currentVotes.clear();
        this.lastResolution = { type:"RETRY" };
        return {type: "RETRY"};
      }
    }

    if (this.mode === Mode.AVERAGE) {

      // moyenne : ignore ? et café
      let total = 0;
      let count = 0;

      for ( const [card, nb] of counts.entries()) {
        if (PlanningPokerGame.isQuestion(card) || PlanningPokerGame.isCoffee(card)) {
          continue;
        }
        const val = PlanningPokerGame.toNumeric(card);
        if (val === null) continue;
        total += val* nb;
        count += nb;
      }

      if (count === 0) {
        this.currentVotes.clear();
        this.lastResolution = { type:"RETRY" };
        return { type: "RETRY" };
      }

      const avg = total / count;
      const result = PlanningPokerGame.getNearestCardToAverage(avg);

      this.currentVotes.clear();
      this.firstTurn = true;
      this.lastResolution = { type:"RESULT", value: result };
      return { type:"RESULT", value: result };
    }

    this.currentVotes.clear();
    this.lastResolution = { type: "RETRY" };
    return { type: "RETRY" };
  }
}

class UnitTestingGame {
  static getSimpleJsonText() {
    let json = '[{ "id": "1", "name": "Task 1", "score": "" },{ "id": "2", "name": "Task 2", "score": "" },{ "id": "3", "name": "Task 3", "score": "" }]';
    return JSON.parse(json);
  }

  static createGame() {
    let game = new PlanningPokerGame("");
    game.setBacklog(UnitTestingGame.getSimpleJsonText());
    return 0; // Succesfull
  }

  static addPlayers() {
    let game = new PlanningPokerGame("");
    game.setBacklog(UnitTestingGame.getSimpleJsonText());
    game.addPlayer("id_1");
    game.addPlayer("id_2");
    game.addPlayer("id_3");
    return game.players.size; // Supposed to be 3
  }

  static removePlayers() {
    let game = new PlanningPokerGame("");
    game.setBacklog(UnitTestingGame.getSimpleJsonText());
    game.addPlayer("id_1");
    game.addPlayer("id_2");
    game.addPlayer("id_3");
    game.removePlayer("id_2");
    return game.players.size; // Supposed to be 3-1 = 2
  }

  static successUnanimityVote() {
    let game = new PlanningPokerGame("");
    game.setBacklog(UnitTestingGame.getSimpleJsonText());
    game.addPlayer("id_1");
    game.addPlayer("id_2");
    game.addPlayer("id_3");
    game.setCurrentTaskById("1");
    game.vote("id_1", "2");
    game.vote("id_2", "2");
    game.vote("id_3", "2");
    return game.resolveVotes().type; // Supposed to be "RESULT"
  }

  static faillureUnanimityVote() {
    let game = new PlanningPokerGame("");
    game.setBacklog(UnitTestingGame.getSimpleJsonText());
    game.addPlayer("id_1");
    game.addPlayer("id_2");
    game.addPlayer("id_3");
    game.setCurrentTaskById("1");
    game.vote("id_1", "2");
    game.vote("id_2", "5");
    game.vote("id_3", "2");
    return game.resolveVotes().type; // Supposed to be "RETRY"
  }

  static coffeBreak() {
    let game = new PlanningPokerGame("");
    game.setBacklog(UnitTestingGame.getSimpleJsonText());
    game.addPlayer("id_1");
    game.addPlayer("id_2");
    game.addPlayer("id_3");
    game.setCurrentTaskById("1");
    game.vote("id_1", "coffee");
    game.vote("id_2", "coffee");
    game.vote("id_3", "coffee");
    return game.resolveVotes().type; // Supposed to be "COFFEE"
  }

  static successAverageVoteResult() {
    let game = new PlanningPokerGame("", Mode.AVERAGE);
    game.setBacklog(UnitTestingGame.getSimpleJsonText());
    game.addPlayer("id_1");
    game.addPlayer("id_2");
    game.addPlayer("id_3");
    game.setCurrentTaskById("1");
    game.vote("id_1", "5");
    game.vote("id_2", "5");
    game.vote("id_3", "40");
    return game.resolveVotes().value; // Supposed to be "20"
  }
}

module.exports = { PlanningPokerGame, UnitTestingGame, Mode };
