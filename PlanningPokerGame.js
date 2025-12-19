const Mode = Object.freeze({
  UNANIMITY: 0,
  AVERAGE: 1
});

class PlanningPokerGame {
  constructor(tasks, mode = Mode.UNANIMITY) {
    this.tasks = tasks;           // backlog (depuis le CSV)
    this.currentTaskId = null;

    this.mode = mode;
    this.players = new Set();     // socket.id
    this.currentVotes = new Map(); // socket.id -> card
  }

  addPlayer(playerId) {
    this.players.add(playerId);
  }

  removePlayer(playerId) {
    this.players.delete(playerId);
    this.currentVotes.delete(playerId);
  }

  setCurrentTaskById(taskId) {
    this.currentTaskId = taskId;
  }

  clearVotes() {
    this.currentVotes.clear();
  }

  getVotesObject() {
    return Object.fromEntries(this.currentVotes.entries());
  }

  vote(playerId, card) {
    this.currentVotes.set(playerId, card);
  }

  everyoneVoted() {
    return this.players.size > 0 && this.currentVotes.size === this.players.size;
  }

  calculateResult() {
    if (!this.everyoneVoted()) return null;

    const counts = {};
    for (const card of this.currentVotes.values()) {
      counts[card] = (counts[card] || 0) + 1;
    }

    let selected = null;
    let max = -1;

    for (const [card, count] of Object.entries(counts)) {
      if (count > max) {
        max = count;
        selected = card;
      }
    }

    this.currentVotes.clear();
    return selected;
  }

  getCurrentTask() {
    if(!this.currentTaskId) return null;
    return this.tasks.find(t => t.id === this.currentTaskId) || null;
  }
}

module.exports = { PlanningPokerGame, Mode };
