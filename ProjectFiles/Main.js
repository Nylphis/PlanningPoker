const socket = io("http://localhost:3001");

// ================= STATE =================
let roomId = null;
let username = null;

// ================= DOM =================
const home = document.getElementById("home");
const game = document.getElementById("game");

// ================= HOME ACTIONS =================
document.getElementById("createRoomBtn").addEventListener("click", () => {
    username = prompt("Votre nom ?");
    roomId = Math.random().toString(36).substring(2, 7).toUpperCase();
    start();
});

document.getElementById("joinRoomBtn").addEventListener("click", () => {
    username = prompt("Votre nom ?");
    roomId = prompt("ID du salon ?");
    start();
});


// ================= LANCEMENT PARTIE =================
function start() {
    if (!username || !roomId) return;

    home.classList.add("hidden");
    game.classList.remove("hidden");

    document.getElementById("roomLabel").innerText = `Salon : ${roomId}`;
    document.getElementById("userLabel").innerText = username;

    socket.emit("joinRoom", { roomId, username });
}


// ================= PLAYERS =================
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


// ================= VOTES =================
document.querySelectorAll(".card").forEach(card => {
    card.addEventListener("click", () => {
        socket.emit("vote", { roomId, value: card.dataset.value });
    });
});

let votes = {};
socket.on("votesUpdate", (serverVotes) => {
    votes = serverVotes;
});


// ================= REVEAL =================
document.querySelector(".reveal-btn").addEventListener("click", () => {
    const votesByName = {};
    for (const socketId in votes) {
        votesByName[socketPlayers[socketId]] = votes[socketId];
    }
    alert(JSON.stringify(votesByName, null, 2));
});
