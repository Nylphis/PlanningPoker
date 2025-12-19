const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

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
        taskVotes: {},
        currentTask:null
      };
    }

    rooms[roomId].players[socket.id] = username;

    // Mise à jour des joueurs
    io.to(roomId).emit("playersUpdate", rooms[roomId].players);

    // Envoi des infos du salon
    io.to(roomId).emit("roomInfo", {hostId: rooms[roomId].hostId});

  });

  socket.on("importTasks", ({roomId, tasks}) => {
    if(!rooms[roomId]) return;

    // Seul l'hôte peut importer
    if (rooms[roomId].hostId !== socket.id) return;

    rooms[roomId].tasks = tasks;

    io.to(roomId).emit("tasksUpdate", tasks);
  });

  socket.on("voteTask", ({ roomId, taskId }) => {
    const room = rooms[roomId];
    if(!room) return;
 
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

  socket.on("disconnect", () => {
    for (const roomId in rooms) {
      delete rooms[roomId]?.players[socket.id];
      delete rooms[roomId]?.votes[socket.id];
      io.to(roomId).emit("playersUpdate", rooms[roomId].players);
    }
  });
});

server.listen(3001, () => {
  console.log("Serveur lancé sur http://localhost:3001");
});

