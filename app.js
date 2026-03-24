// State Management
const STORAGE_KEY = 'sleep_monitor_state';

let state = {
    players: [
        { name: 'Игрок 1', history: [], today: null },
        { name: 'Игрок 2', history: [], today: null }
    ],
    lastUpdate: new Date().toDateString(),
    celebratedThisMonth: false
};

// Initialize App
function init() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        state = JSON.parse(saved);
    }
    
    // Check for daily reset
    const todayStr = new Date().toDateString();
    if (state.lastUpdate !== todayStr) {
        state.players.forEach(p => {
            if (p.today) p.history.push(p.today);
            p.today = null;
        });
        state.lastUpdate = todayStr;
        save();
    }
    
    // Check for monthly reset
    checkEndOfMonth();
    
    render();
}

function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// UI Controllers
let activePlayerIndex = null;

function markSuccess(partnerIndex) {
    const playerIndex = partnerIndex === 0 ? 0 : 1; // Partner marks for player
    state.players[playerIndex].today = {
        type: 'success',
        time: 'В норме',
        excuse: ''
    };
    save();
    render();
}

function openTimeModal(partnerIndex) {
    activePlayerIndex = partnerIndex;
    document.getElementById('time-modal').style.display = 'flex';
}

function submitTime() {
    const timeVal = document.getElementById('time-input').value;
    if (!timeVal) return;
    
    const [hours, minutes] = timeVal.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes;
    
    // Range: 22:00 (1320 min) to 00:00 (0 min / 1440 min)
    // After 00:00 is failure, Before 22:00 is failure
    // Success is ONLY between 22:00 and 00:00 (marked via green btn)
    // Red btn is for anything else.
    
    state.players[activePlayerIndex].today = {
        type: 'failure',
        time: timeVal,
        excuse: ''
    };
    
    closeModal('time-modal');
    save();
    render();
}

function openExcuseModal(playerIndex) {
    activePlayerIndex = playerIndex;
    const player = state.players[playerIndex];
    if (player.today && player.today.type === 'failure') {
        document.getElementById('excuse-input').value = player.today.excuse || '';
        document.getElementById('excuse-modal').style.display = 'flex';
    }
}

function submitExcuse() {
    const excuse = document.getElementById('excuse-input').value;
    state.players[activePlayerIndex].today.excuse = excuse;
    closeModal('excuse-modal');
    save();
    render();
}

function closeModal(id) {
    document.getElementById(id).style.display = 'none';
}

// Rendering
function render() {
    state.players.forEach((p, i) => {
        const idPrefix = i === 0 ? 'p1' : 'p2';
        const card = document.getElementById(`${idPrefix}-status`);
        const progress = document.getElementById(`${idPrefix}-progress`);
        
        // Update Name
        document.getElementById(`${idPrefix}-name-display`).innerText = p.name;
        
        // Update Card
        if (p.today) {
            card.innerHTML = `
                <div class="status-display" onclick="openExcuseModal(${i})">
                    <div class="status-icon">${p.today.type === 'success' ? '🟢' : '🔴'}</div>
                    <div class="status-time">${p.today.time}</div>
                    ${p.today.excuse ? `<div class="excuse-text">"${p.today.excuse}"</div>` : ''}
                </div>
            `;
            card.style.borderColor = p.today.type === 'success' ? 'var(--success-color)' : 'var(--failure-color)';
            card.style.background = p.today.type === 'success' ? 'rgba(0, 255, 136, 0.05)' : 'rgba(255, 77, 77, 0.05)';
        } else {
            card.innerHTML = `<div class="status-placeholder">Ожидание проверки...</div>`;
            card.style.borderColor = 'var(--glass-border)';
            card.style.background = 'var(--glass-bg)';
        }
        
        // Update Progress Tracker
        progress.innerHTML = '';
        p.history.slice(-30).forEach(entry => {
            const dot = document.createElement('div');
            dot.className = `dot ${entry.type}`;
            progress.appendChild(dot);
        });
        if (p.today) {
            const dot = document.createElement('div');
            dot.className = `dot ${p.today.type}`;
            progress.appendChild(dot);
        }
    });
}

// Celebration Logic
function checkEndOfMonth() {
    const now = new Date();
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    
    // Check if it's the last day and we haven't celebrated yet this month
    if (now.getDate() === lastDay && !state.celebratedThisMonth) {
        announceWinner();
        state.celebratedThisMonth = true;
        save();
    } else if (now.getDate() === 1) {
        state.celebratedThisMonth = false;
        // Optionally reset history for new month
        // state.players.forEach(p => p.history = []);
        save();
    }
}

function announceWinner() {
    const scores = state.players.map(p => {
        const historyCount = p.history.filter(h => h.type === 'success').length;
        const todayCount = (p.today && p.today.type === 'success') ? 1 : 0;
        return historyCount + todayCount;
    });
    
    let winnerName = "Дружба";
    if (scores[0] > scores[1]) winnerName = state.players[0].name;
    else if (scores[1] > scores[0]) winnerName = state.players[1].name;
    
    document.getElementById('winner-text').innerText = `Король режима — ${winnerName}!`;
    document.getElementById('celebration').style.display = 'block';
    startFireworks();
}

function hideCelebration() {
    document.getElementById('celebration').style.display = 'none';
}

// Fireworks System
function startFireworks() {
    const canvas = document.getElementById('fireworks-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    const particles = [];
    class Particle {
        constructor(x, y, color) {
            this.x = x;
            this.y = y;
            this.color = color;
            this.velocity = {
                x: (Math.random() - 0.5) * 8,
                y: (Math.random() - 0.5) * 8
            };
            this.alpha = 1;
            this.friction = 0.95;
        }
        draw() {
            ctx.globalAlpha = this.alpha;
            ctx.beginPath();
            ctx.arc(this.x, this.y, 2, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.fill();
        }
        update() {
            this.velocity.x *= this.friction;
            this.velocity.y *= this.friction;
            this.x += this.velocity.x;
            this.y += this.velocity.y;
            this.alpha -= 0.01;
        }
    }
    
    function createFirework() {
        const x = Math.random() * canvas.width;
        const y = Math.random() * (canvas.height / 2);
        const color = `hsl(${Math.random() * 360}, 100%, 50%)`;
        for (let i = 0; i < 50; i++) {
            particles.push(new Particle(x, y, color));
        }
    }
    
    let animationId;
    function animate() {
        animationId = requestAnimationFrame(animate);
        ctx.fillStyle = 'rgba(10, 11, 30, 0.1)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        if (Math.random() < 0.05) createFirework();
        
        particles.forEach((p, i) => {
            if (p.alpha <= 0) {
                particles.splice(i, 1);
            } else {
                p.update();
                p.draw();
            }
        });
        
        if (document.getElementById('celebration').style.display === 'none') {
            cancelAnimationFrame(animationId);
        }
    }
    animate();
}

// Run init
function editName(index) {
    const newName = prompt('Введите имя игрока:', state.players[index].name);
    if (newName) {
        state.players[index].name = newName;
        save();
        render();
    }
}

// Add event listeners for names
document.getElementById('p1-name-display').onclick = () => editName(0);
document.getElementById('p2-name-display').onclick = () => editName(1);

window.onload = init;
