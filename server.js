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

    if (!rooms[roomId]) {
      rooms[roomId] = { players: {}, votes: {} };
    }

    rooms[roomId].players[socket.id] = username;

    io.to(roomId).emit("playersUpdate", rooms[roomId].players);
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

