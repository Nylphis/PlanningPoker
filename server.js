const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const { PlanningPokerGame, Mode } = require("./PlanningPokerGame")

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

let rooms = {};

app.get("/", (req, res) => res.send("Planning Poker serveur OK"));

io.on("connection", (socket) => {
  console.log("Un utilisateur s'est connecté:", socket.id);

  socket.on("joinRoom", ({ roomId, username }) => {
    socket.join(roomId);

    // Création du salon si inexistant
    if (!rooms[roomId]) {
      rooms[roomId] = {
        hostId: socket.id,
        players: {},
        votes: {},
        tasks: [],
        originalTasks: [],
        completedTasks: [],
        taskVotes: {},
        currentTask:null,
        waitingReveal: false
      };
    }

    rooms[roomId].players[socket.id] = username;

    if(rooms[roomId].game){
      rooms[roomId].game.addPlayer(socket.id);
    }

    // Mise à jour des joueurs
    io.to(roomId).emit("playersUpdate", rooms[roomId].players);

    // Envoi des infos du salon
    io.to(roomId).emit("roomInfo", {hostId: rooms[roomId].hostId});

  });

  socket.on("importTasks", ({roomId, tasks, mode}) => {
    const room = rooms[roomId];
    if(!room) return;

    // Seul l'hôte peut importer
    if (room.hostId !== socket.id) return;

    // Bloque si la partie a déjà commencée
    if (room.game) return;

    room.originalTasks = JSON.parse(JSON.stringify(tasks));
    room.tasks = JSON.parse(JSON.stringify(tasks));
    room.completedTasks = [];

    const selectedMode = mode === "AVERAGE" ? Mode.AVERAGE : Mode.UNANIMITY;

    room.mode = selectedMode;

    // Création du jeu
    room.game = new PlanningPokerGame(tasks, selectedMode);

    // Sync les joueurs déjà présents
    Object.keys(room.players).forEach((playerId) => room.game.addPlayer(playerId));

    io.to(roomId).emit("modeSelected", {
      mode: room.mode === Mode.AVERAGE ? "AVERAGE" : "UNANIMITY"
    });

    io.to(roomId).emit("tasksUpdate", tasks);
  });

  socket.on("voteTask", ({ roomId, taskId }) => {
    const room = rooms[roomId];
    if(!room) return;
    if(room.currentTask) return;
 
    // Enregistre (ou remplace) le vote
    room.taskVotes[socket.id] = taskId;

    // Spread l'état des votes
    io.to(roomId).emit("taskVotesUpdate", room.taskVotes);

    const playerCount = Object.keys(room.players).length;
    const voteCount = Object.keys(room.taskVotes).length;

    // Si tout le monde a voté
    if(voteCount === playerCount) {
      // Compte les votes par tâches
      const counts = {};
      Object.values(room.taskVotes).forEach(id => {
        counts[id] = (counts[id] || 0) + 1;
      });

      // trouve la tâche gagnante
      let winningTaskId = null;
      let maxVotes = -1;

      for (const [taskId, count] of Object.entries(counts)) {
        if(count > maxVotes) {
          maxVotes = count;
          winningTaskId = taskId;
        }
      }

      room.currentTask = room.tasks.find(t => t.id === winningTaskId) || null;

      if (room.game && room.currentTask) {
        room.game.setCurrentTaskById(room.currentTask.id);
        room.game.clearVotes();
      }

      // reset les votes après la décision de la winning task
      room.taskVotes = {};

      // envoi un msg aux clients pour les prévenir
      io.to(roomId).emit("taskSelected", room.currentTask);
      io.to(roomId).emit("taskVotesUpdate", {});
    }
  });

  socket.on("vote", ({ roomId, value }) => {
    rooms[roomId].votes[socket.id] = value;
    io.to(roomId).emit("votesUpdate", rooms[roomId].votes);
  });

  socket.on("voteCard", ({ roomId, card }) => {
    const room = rooms[roomId];
    if(!room || !room.game || !room.currentTask) return;

    room.game.vote(socket.id, card);

    // transmet les votes actuels
    io.to(roomId).emit("votesUpdate", room.game.getVotesObject());

    if (room.game.everyoneVoted()){
      room.waitingReveal = true;

      io.to(roomId).emit("allVoted");
      /*
      const resolution = room.game.resolveVotes();

      if(resolution.type === "RETRY"){
        io.to(roomId).emit("votesUpdate", {});
        io.to(roomId).emit("roundRetry");
        return;
      }

      if(resolution.type === "COFFEE"){
        io.to(roomId).emit("votesUpdate", {});
        io.to(roomId).emit("coffeeBreak");
        return;
      }

      if(resolution.type === "RESULT"){
        const result = resolution.value;

        room.currentTask.difficulty = result;

        room.tasks = room.tasks.filter(t => t.id !== room.currentTask.id);

        const finishedTask = room.currentTask;
        room.currentTask = null;

        io.to(roomId).emit("cardResult", {
          task: finishedTask,
          value: result
        });

        io.to(roomId).emit("taskCleared");
        io.to(roomId).emit("votesUpdate", {});
        io.to(roomId).emit("tasksUpdate", room.tasks);
        return;
      }
      */
    }
  });

  socket.on("reveal", ({ roomId }) => {
    const room = rooms[roomId];
    if(!room || !room.game) return;

    // que l'hôte peut reveal
    if (socket.id !== room.hostId) return;

    // rien à reveal
    if (!room.waitingReveal) return;

    const resolution = room.game.resolveVotes();
    room.waitingReveal = false;

    if(resolution.type === "RETRY") {
      io.to(roomId).emit("votesUpdate", {});
      io.to(roomId).emit("roundRetry");
      return;
    }

    if(resolution.type === "COFFEE") {
      io.to(roomId).emit("votesUpdate", {});
      io.to(roomId).emit("coffeeBreak");
      return;
    }

    if(resolution.type === "RESULT") {
      const result = resolution.value;

      room.currentTask.score = result;
      room.tasks = room.tasks.filter(t => t.id !== room.currentTask.id);

      const finishedTask = room.currentTask;
      room.completedTasks.push(finishedTask);
      room.currentTask = null;

      io.to(roomId).emit("cardResult", {
        task: finishedTask,
        value: result
      });

      io.to(roomId).emit("taskCleared");
      io.to(roomId).emit("votesUpdate", {});
      io.to(roomId).emit("tasksUpdate", room.tasks);
    }
  });

  socket.on("disconnect", () => {
    for (const roomId of Object.keys(rooms)) {
      const room = rooms[roomId];

      if(room.players[socket.id]) {
        delete room.players[socket.id];

        if(room.game){
          room.game.removePlayer(socket.id);
        }

        io.to(roomId).emit("playersUpdate", room.players);
      }
    }
  });

  socket.on("downloadCSV", ({ roomId }) => {
    const room = rooms[roomId];
    if(!room) return;

    //comme pour le reste, seul l'hôte peut dl
    if(socket.id !== room.hostId) return;

    //map id -> score depuis les taches finies
    const scoreMap = {};
    room.completedTasks.forEach(task => {
      scoreMap[task.id] = task.score ?? "";
    });

    // reconstruction du CSV
    let csv = "id,name,score\n";

    room.originalTasks.forEach(task => {
      const score = scoreMap[task.id] ?? "";
      csv += `${task.id},${task.name},${task.score}\n`;
    });

    socket.emit("csvReady", { csv });
  });
  
});

server.listen(3001, () => {
  console.log("Serveur lancé sur http://localhost:3001");
});

