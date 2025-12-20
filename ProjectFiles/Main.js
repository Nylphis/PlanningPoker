/**
 * Client web du Planning Poker
 */

const socket = io("http://localhost:3001");

// Constante salon / joueurs
/** @type {string|null} */
let roomId = null;

/** @type {string|null} */
let username = null;

/** @type {boolean} */
let isHost = false;

/** @type {string|null} */
let hostId = null;

/** @type {Array<Object>} */
let tasks = [];

/** @type {Object} */
let taskVotes = {};

/** @type {Object|null} */
let currentTask = null;

// Ref DOM
const home = document.getElementById("home");
const game = document.getElementById("game");

const createBtn = document.getElementById("createRoomBtn");
const joinBtn = document.getElementById("joinRoomBtn");

const hostTools = document.getElementById("host-tools");
const modeSelect = document.getElementById("modeSelect");
const csvInput = document.getElementById("csvInput");
const downloadCsvBtn = document.getElementById("downloadCsvBtn");

if (downloadCsvBtn) {
    downloadCsvBtn.addEventListener("click", () => {
        if (!isHost) return;
        socket.emit("downloadCSV", { roomId });
    });
}

// Bouton de création de salon
createBtn.addEventListener("click", () => {
    username = prompt("Votre nom ?");
    if (!username) return;

    roomId = Math.random().toString(36).substring(2, 7).toUpperCase();
    start();
});


// Bouton rejoindre un salon
joinBtn.addEventListener("click", () => {
    username = prompt("Votre nom ?");
    if (!username) return;

    roomId = prompt("ID du salon ?");
    if (!roomId) return;

    roomId = roomId.trim().toUpperCase();
    start();
});


//Gestion différences hôte ou joueurs
socket.on("roomInfo", ({hostId: serverHostId}) => {
    hostId = serverHostId;
    isHost = socket.id === hostId;

    console.log(isHost ? "Statut : Hôte" : "Statut : Joueur", "(hostId = ", hostId, ")");

    if(isHost){
        hostTools.classList.remove("hidden");
    }
    else{
        hostTools.classList.add("hidden");
    }

    console.log("DEBUG isHost =", isHost);
})

// Gère la transition entre fenêtre d'acceuil (home) et fenêtre de jeu (game) et 
function start() {
    home.classList.add("hidden");
    game.classList.remove("hidden");

    document.getElementById("roomLabel").innerText = `Salon : ${roomId}`;
    document.getElementById("userLabel").innerText = username;

    socket.emit("joinRoom", { roomId, username });

    //Lance la possibilité de charger un csv
    setupCSVImport();
}

// Gestion des joueurs
let socketPlayers = {};

socket.on("playersUpdate", (players) => {
    socketPlayers = {};

    const playersPanel = document.querySelector(".players-panel");
    playersPanel.innerHTML = `<div class="title">Players</div>`;

    Object.entries(players).forEach(([id, name]) => {
        socketPlayers[id] = name;

        const playerDiv = document.createElement("div");
        playerDiv.className = "player";
        playerDiv.innerHTML = 
        `<img src="Ressources/playerImage.png" alt="player">
        <span class="player-name">${name}</span>`;

        playersPanel.appendChild(playerDiv);
    });
});

// Setup l'import du csv et lance son découpage
function setupCSVImport() {
    const csvInput = document.getElementById("csvInput");
    if(!csvInput){
        console.error("csvInput introuvable dans le DOM");
        return;
    }

    // Import du CSV
    csvInput.addEventListener("change", (event) => {
        console.log("fichier sélectionné");
        
        if(!csvInput.files.length || !isHost) {
            console.warn("Pas de fichier ou pas d'hôte");
            return;
        }

        const file = event.target.files[0];
        const reader = new FileReader();

        reader.onload = (e) => {
            console.log("Lecture du fichier ok");
            parseCSV(e.target.result);
        };

        reader.readAsText(file, "UTF-8");
        // console.log("CSV choisit :", file.name);
        console.log("DEBUG change event, isHost = ", isHost);
    });

}

// Lecture du CSV

/**
 * @param {string} csvText
 */
function parseCSV(csvText){
    const lines = csvText.split("\n").map(line => line.trim()).filter(Boolean);

    // Suppression de l'entête
    lines.shift();

    tasks = lines.map(line => {
        const parts = line.split(",").map(s => s.trim());
        const id = parts[0] ?? "";
        const name = parts[1] ?? "";
        const score = parts[2] ?? "";

        return {
            id,
            name,
            score
        };
    });

    console.log("Tâches séparées :", tasks);
    renderTasks();

    const selectMode = modeSelect ? modeSelect.value : "UNANIMITY";

    // Comme seul l'hôte parse, seul l'hôte émet les tasks
    socket.emit("importTasks", {
        roomId,
        tasks,
        mode: selectMode
    });
}

// Affiche les tâches du CSV
/**
 * @param {Object} task
 */
function renderTasks(){
    if(currentTask) return;
    
    const panel = document.getElementById("tasks-panel");
    if(!panel) return;

    panel.innerHTML = "";
    panel.classList.remove("hidden");

    tasks.forEach(task => {
        const div = document.createElement("div");
        div.className = "task";
        div.dataset.taskId = task.id;
        div.innerText = task.score ? `${task.name} (score: ${task.score})`: task.name;

        div.addEventListener("click", () => {
            socket.emit("voteTask", {
                roomId,
                taskId: task.id
            });
        });

        panel.appendChild(div);
    });

    updateTaskVotesUI();
}

// Maj des données des tasks
socket.on("tasksUpdate", (serverTasks) => {
    tasks = serverTasks;
    console.log("Tâches reçues du serveur :", tasks);
    renderTasks();
});

// Maj de l'affichage des taches
socket.on("taskVotesUpdate", (serverVotes) => {
    console.log("taskUpdate up, isHost = ", isHost);
    taskVotes = serverVotes;
    updateTaskVotesUI();
});

socket.on("taskSelected", (task) => {
    currentTask = task;

    console.log("Tâche sélectionnée : ", task);

    showCurrentTask(task);

    const panel = document.getElementById("tasks-panel");
    if(panel){
        panel.classList.add("hidden");
    }
});

/**
 * Refresh les tâches affichées
 * @param {Object} task
 */
function updateTaskVotesUI() {
    const counts = {};

    // Comptage des votes par tâche
    Object.values(taskVotes).forEach(taskId => {
        counts[taskId] = (counts[taskId] || 0) + 1;
    });

    document.querySelectorAll(".task").forEach(taskE1 => {
        const taskId = taskE1.dataset.taskId;
        const votes = counts[taskId] || 0;

        if(taskVotes[socket.id] === taskId){
            taskE1.classList.add("voted");
        }
        else{
            taskE1.classList.remove("voted");
        }

        taskE1.innerText = `${tasks.find(t => t.id === taskId)?.name} (${votes})`;
    });

}

/**
 * Affiche la tâche courante
 * @param {Object} task
 */
function showCurrentTask(task) {
    const div = document.getElementById("current-task");
    if(!div || !task) return;

    div.innerText = `Tâche en cours : ${task.name}`;
    div.classList.remove("hidden");
}

// Gestion des votes
document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("click", () => {
        if (!currentTask) return; // pas de vote avant d'avoir une tâche active
        socket.emit("voteCard", { roomId, card: card.dataset.value });
    });
});

let votes = {};
socket.on("votesUpdate", (serverVotes) => {
    votes = serverVotes;
});

socket.on("cardResult", ({task, value}) => {
    alert(`Score final pour "${task.name}" : ${value}`);

    currentTask = null;

    const div = document.getElementById("current-task");
    if(div) div.classList.add("hidden");

    const panel = document.getElementById("tasks-panel");
    if(panel) panel.classList.remove("hidden");

    renderTasks();
});

socket.on("taskCleared", () => {
    currentTask = null;
    const div = document.getElementById("current-task");
    if(div) div.classList.add("hidden");

    const panel = document.getElementById("tasks-panel");
    if(panel) panel.classList.remove("hidden");
});

// Gestion du reveal des cartes
document.querySelector(".reveal-btn").addEventListener("click", () => {
    if (!isHost) {
        alert("Seul l'hôte peut révéler les votes.");
        return;
    }

    socket.emit("reveal", {roomId});
});

socket.on("allVoted", () =>{
    if(isHost){
        alert("Tous les joueurs ont voté, vous pouvez révéler.");
    }
});

socket.on("roundRetry", () => {
    alert("Votes différents, nouveau tour requis.");
});

socket.on("coffeeBreak", () => {
    alert("Pause café !");
});

// Sélection du mode
socket.on("modeSelected", ({ mode }) => {
    console.log("Mode de jeu sélectionné : ", mode);
    alert(`Mode de jeu : ${mode === "AVERAGE" ? "Moyenne" : "Unanimité"}`);
});

// Téléchargement du CSV
socket.on("csvReady", ({ csv }) => {
    const blob = new Blob([csv], {type: "text/csv;charset=utf-8;"});
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `planning_poker_${roomId}.csv`;
    document.body.appendChild(a);
    a.click();

    document.body.removeChild(a);
    URL.revokeObjectURL(url);
});