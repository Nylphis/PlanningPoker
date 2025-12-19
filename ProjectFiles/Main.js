const socket = io("http://localhost:3001");

// État
let roomId = null;
let username = null;

// DOM
const home = document.getElementById("home");
const game = document.getElementById("game");

const createBtn = document.getElementById("createRoomBtn");
const joinBtn = document.getElementById("joinRoomBtn");

createBtn.addEventListener("click", () => {
    username = prompt("Votre nom ?");
    if (!username) return;

    roomId = Math.random().toString(36).substring(2, 7).toUpperCase();
    start();
});

joinBtn.addEventListener("click", () => {
    username = prompt("Votre nom ?");
    if (!username) return;

    roomId = prompt("ID du salon ?");
    if (!roomId) return;

    roomId = roomId.trim().toUpperCase();
    start();
});

function start() {
    home.classList.add("hidden");
    game.classList.remove("hidden");

    document.getElementById("roomLabel").innerText = `Salon : ${roomId}`;
    document.getElementById("userLabel").innerText = username;

    socket.emit("joinRoom", { roomId, username });
}

// ===== Players =====
let socketPlayers = {};

socket.on("playersUpdate", (players) => {
    socketPlayers = {};

    const playersPanel = document.querySelector(".players-panel");
    playersPanel.innerHTML = `<div class="title">Players</div>`;

    Object.entries(players).forEach(([id, name]) => {
        socketPlayers[id] = name;

        const playerDiv = document.createElement("div");
        playerDiv.className = "player";
        playerDiv.innerHTML = `
      <img src="Ressources/playerImage.png" alt="player">
      <span class="player-name">${name}</span>
    `;

        playersPanel.appendChild(playerDiv);
    });
});

// ===== Votes =====
document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("click", () => {
        if (!roomId) return; // pas de vote avant d'avoir rejoint
        socket.emit("vote", { roomId, value: card.dataset.value });
    });
});

let votes = {};
socket.on("votesUpdate", (serverVotes) => {
    votes = serverVotes;
});

// ===== Reveal =====
document.querySelector(".reveal-btn").addEventListener("click", () => {
    const votesByName = {};
    for (const socketId in votes) {
        const name = socketPlayers[socketId] || socketId;
        votesByName[name] = votes[socketId];
    }
    alert(JSON.stringify(votesByName, null, 2));
});
