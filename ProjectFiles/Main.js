// Main.js

const socket = io("http://localhost:3001"); // connexion au serveur

// Nom du salon et du joueur (peut être demandé dynamiquement)
let roomId = "TEAM1";
let username = prompt("Entrez votre nom :") || "Guest";

// Rejoindre le salon
socket.emit("joinRoom", { roomId, username });

// Stocker le lien user id -> username
let socketPlayers = {};

// Mettre à jour la liste des joueurs
socket.on("playersUpdate", (players) => {
    socketPlayers = {};
    const playersPanel = document.querySelector(".players-panel");
    playersPanel.innerHTML = '<div class="title">Players</div>'; // reset

    Object.entries(players).forEach(([id, name]) => {
        socketPlayers[id] = name
        const playerDiv = document.createElement("div");
        playerDiv.classList.add("player");
        playerDiv.innerHTML = `
            <img src="Ressources/playerImage.png" alt="playerImage" />
            <span>${name}</span>
            <div class="actions">
                <button>⟳</button>
                <button>⋮</button>
            </div>
        `;
        playersPanel.appendChild(playerDiv);
    });
});

// Envoyer un vote quand une carte est cliquée
document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("click", () => {
        const value = card.innerText;
        socket.emit("vote", { roomId, value });
    });
});

// Réception des votes
let votes = {};
socket.on("votesUpdate", (serverVotes) => {
    votes = serverVotes;
    console.log("Votes actuels:", votes);
});


// Affichage des votes sur appui du bouton reveal
document.querySelector(".reveal-btn").addEventListener("click", () => {
    const votesByName = {};
    for (const socketId in votes) {
        const playerName = socketPlayers[socketId] || socketId;
        votesByName[playerName] = votes[socketId];
    }

    console.log("Votes révélés :", votesByName);
    alert(JSON.stringify(votesByName, null, 2));
});