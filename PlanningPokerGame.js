const Mode = Object.freeze({
  UNANIMITY: 0,
  AVERAGE: 1
});

class PlanningPokerGame {
  constructor(tasks, mode = Mode.UNANIMITY) {
    this.setBacklog(tasks);
    this.setMode(mode);

    this.players = new Set();
    this.currentVotes = new Map();

    this.firstTurn = true;
    this.lastResolution = null;
  }

  setBacklog(tasks) {
    this.tasks = Array.isArray(tasks) ? tasks : [];
    this.currentTaskId = null;
  }

  setMode(mode) {
    this.mode = mode;
  }

  setCurrentTaskById(taskId) {
    this.currentTaskId = taskId;

    // on ne force pas l'unanimité au premier tour du mode average
    this.firstTurn = (this.mode === Mode.UNANIMITY);
    
    this.currentVotes.clear();
  }

  getCurrentTask() {
    if (!this.currentTaskId) return null;
    return this.tasks.find(t => t.id === this.currentTaskId) || null;
  }


  // ========== PLAYERS ==========
  addPlayer(playerId) {
    this.players.add(playerId);
  }

  removePlayer(playerId) {
    this.players.delete(playerId);
    this.currentVotes.delete(playerId);
  }

  // ========== VOTE ==========
  vote(playerId, card) {
    this.currentVotes.set(playerId, String(card));
  }

  everyoneVoted() {
    return this.players.size > 0 && this.currentVotes.size === this.players.size;
  }

  clearVotes() {
    this.currentVotes.clear();
  }

  getVotesObject() {
    return Object.fromEntries(this.currentVotes.entries());
  }

  // ========== HELPERS ==========
  static isCoffee(card) {
    return card === "coffee";
  }

  static isQuestion(card) {
    return card === "?";
  }

  static toNumeric(card) {
    if (card === "0/5") return 0.5;
    const n = Number(card);
    return Number.isFinite(n) ? n : null;
  }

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
   * 
   * @returns {Object} result
   * @returns {"WAIT"|"COFFEE"|"RETRY"|"RESULT"|"NO_TASK"} result.type
   * @returns {string} [result.value]
   * 
   * 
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

module.exports = { PlanningPokerGame, Mode };
