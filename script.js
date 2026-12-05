
// ==========================================
// ECLIPSE ESCAPE - COMPLETE GAME
// ==========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// HTML ELEMENTS
const levelText = document.getElementById("levelText");
const scoreText = document.getElementById("scoreText");
const coreText = document.getElementById("coreText");
const livesText = document.getElementById("livesText");
const timeText = document.getElementById("timeText");

const levelName = document.getElementById("levelName");
const objectiveText = document.getElementById("objectiveText");
const statusText = document.getElementById("statusText");

const overlay = document.getElementById("overlay");
const popupIcon = document.getElementById("popupIcon");
const popupTitle = document.getElementById("popupTitle");
const popupMessage = document.getElementById("popupMessage");

const nextBtn = document.getElementById("nextBtn");
const restartBtn = document.getElementById("restartBtn");
const soundBtn = document.getElementById("soundBtn");

// GAME SETTINGS
const WIDTH = canvas.width;
const HEIGHT = canvas.height;

let level = 1;
let score = 0;
let coresCollected = 0;
let lives = 3;
let timeLeft = 45;

let running = false;
let paused = false;
let gameEnded = false;

let animationId = null;
let lastTime = 0;
let spawnTimer = 0;
let invulnerableTime = 0;

let soundEnabled = true;
let audioContext = null;

// PLAYER
const player = {
    x: 75,
    y: HEIGHT / 2,
    width: 28,
    height: 28,
    speed: 240
};

// PORTAL
const portal = {
    x: WIDTH - 75,
    y: HEIGHT / 2,
    radius: 35
};

// CORES
let cores = [];

// ENEMIES
let enemies = [];

// KEYBOARD AND MOBILE CONTROLS
const keys = {
    up: false,
    down: false,
    left: false,
    right: false
};

// BACKGROUND STARS
const stars = Array.from({ length: 100 }, () => ({
    x: Math.random() * WIDTH,
    y: Math.random() * HEIGHT,
    size: Math.random() * 2 + 0.5,
    alpha: Math.random()
}));

// ==========================================
// SOUND
// ==========================================

function playSound(frequency = 440, duration = 0.12) {
    if (!soundEnabled) return;

    try {
        audioContext ??= new (
            window.AudioContext || window.webkitAudioContext
        )();

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.frequency.value = frequency;
        oscillator.type = "sine";

        gain.gain.setValueAtTime(0.08, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    } catch (error) {
        console.log("Sound is unavailable.");
    }
}

soundBtn.addEventListener("click", () => {
    soundEnabled = !soundEnabled;

    soundBtn.textContent = soundEnabled
        ? "🔊 Sound ON"
        : "🔇 Sound OFF";

    if (soundEnabled) playSound(600);
});

// ==========================================
// CREATE ENERGY CORES
// ==========================================

function createCores() {
    cores = [
        { x: 280, y: 100, collected: false },
        { x: 470, y: 390, collected: false },
        { x: 650, y: 150, collected: false }
    ];
}

// ==========================================
// BACKGROUND
// ==========================================

function drawBackground() {
    const gradient = ctx.createLinearGradient(
        0, 0, WIDTH, HEIGHT
    );

    gradient.addColorStop(0, "#080d25");
    gradient.addColorStop(1, "#160d35");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    stars.forEach(star => {
        star.alpha += 0.01;

        if (star.alpha > 1) star.alpha = 0.2;

        ctx.globalAlpha = star.alpha;
        ctx.fillStyle = "#ffffff";

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.globalAlpha = 1;
}

// ==========================================
// DRAW PLAYER
// ==========================================

function drawPlayer() {
    if (
        invulnerableTime > 0 &&
        Math.floor(invulnerableTime * 10) % 2 === 0
    ) {
        return;
    }

    ctx.save();

    ctx.translate(player.x, player.y);

    ctx.shadowColor = "#00eaff";
    ctx.shadowBlur = 20;

    ctx.fillStyle = "#64f7ff";

    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -12);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 12);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

// ==========================================
// DRAW ENERGY CORES
// ==========================================

function drawCores() {
    cores.forEach(core => {
        if (core.collected) return;

        ctx.save();

        ctx.shadowColor = "#00ffcc";
        ctx.shadowBlur = 20;

        ctx.fillStyle = "#00ffcc";

        ctx.beginPath();
        ctx.arc(core.x, core.y, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(core.x, core.y, 4, 0, Math.PI * 2);
        ctx.fill();
    });
}

// ==========================================
// DRAW PORTAL
// ==========================================

function drawPortal() {
    const unlocked = coresCollected >= 3;

    ctx.save();

    ctx.shadowColor = unlocked ? "#00ffcc" : "#9b55ff";
    ctx.shadowBlur = 25;

    ctx.strokeStyle = unlocked ? "#00ffcc" : "#9b55ff";
    ctx.lineWidth = 5;

    ctx.beginPath();
    ctx.arc(
        portal.x,
        portal.y,
        portal.radius,
        0,
        Math.PI * 2
    );
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(
        portal.x,
        portal.y,
        portal.radius - 10,
        0,
        Math.PI * 2
    );
    ctx.stroke();

    ctx.restore();

    ctx.fillStyle = "#ffffff";
    ctx.font = "12px Arial";
    ctx.textAlign = "center";
    ctx.fillText(
        unlocked ? "ENTER" : "LOCKED",
        portal.x,
        portal.y + 5
    );
}

// ==========================================
// CREATE ENEMIES
// ==========================================

function createEnemy() {
    const fromTop = Math.random() < 0.5;

    enemies.push({
        x: Math.random() * WIDTH,
        y: fromTop ? -20 : HEIGHT + 20,
        radius: 13,
        speed: level === 1 ? 110 : 165
    });
}

// ==========================================
// DRAW ENEMIES
// ==========================================

function drawEnemies() {
    enemies.forEach(enemy => {
        ctx.save();

        ctx.fillStyle = "#ff5364";
        ctx.shadowColor = "#ff294b";
        ctx.shadowBlur = 18;

        ctx.beginPath();
        ctx.arc(
            enemy.x,
            enemy.y,
            enemy.radius,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.restore();
    });
}

// ==========================================
// UPDATE PLAYER
// ==========================================

function updatePlayer(deltaTime) {
    let dx = 0;
    let dy = 0;

    if (keys.left) dx--;
    if (keys.right) dx++;
    if (keys.up) dy--;
    if (keys.down) dy++;

    const length = Math.hypot(dx, dy);

    if (length > 0) {
        dx /= length;
        dy /= length;
    }

    player.x += dx * player.speed * deltaTime;
    player.y += dy * player.speed * deltaTime;

    // Keep player inside the canvas
    player.x = Math.max(
        player.width / 2,
        Math.min(WIDTH - player.width / 2, player.x)
    );

    player.y = Math.max(
        player.height / 2,
        Math.min(HEIGHT - player.height / 2, player.y)
    );
}

// ==========================================
// COLLECT CORES
// ==========================================

function collectCores() {
    cores.forEach(core => {
        if (core.collected) return;

        const distance = Math.hypot(
            player.x - core.x,
            player.y - core.y
        );

        if (distance < 28) {
            core.collected = true;
            coresCollected++;
            score += 100;

            playSound(800);

            statusText.textContent = "Energy core collected!";

            updateHUD();

            if (coresCollected === 3) {
                statusText.textContent =
                    "All cores collected! Reach the portal!";
            }
        }
    });
}

// ==========================================
// UPDATE ENEMIES
// ==========================================

function updateEnemies(deltaTime) {
    enemies.forEach(enemy => {
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;

        const distance = Math.hypot(dx, dy) || 1;

        enemy.x += (dx / distance) * enemy.speed * deltaTime;
        enemy.y += (dy / distance) * enemy.speed * deltaTime;
    });

    if (invulnerableTime > 0) {
        invulnerableTime -= deltaTime;
    }

    if (invulnerableTime <= 0) {
        for (const enemy of enemies) {
            const distance = Math.hypot(
                player.x - enemy.x,
                player.y - enemy.y
            );

            if (distance < enemy.radius + 12) {
                lives--;
                invulnerableTime = 1.5;

                playSound(180);
                updateHUD();

                statusText.textContent = "You were hit!";

                if (lives <= 0) {
                    endGame(false);
                    return;
                }

                player.x = 75;
                player.y = HEIGHT / 2;

                break;
            }
        }
    }
}

// ==========================================
// CHECK PORTAL
// ==========================================

function checkPortal() {
    const distance = Math.hypot(
        player.x - portal.x,
        player.y - portal.y
    );

    if (distance < portal.radius + 15) {
        if (coresCollected === 3) {
            completeLevel();
        } else {
            statusText.textContent =
                "Collect all 3 energy cores first!";
        }
    }
}

// ==========================================
// UPDATE HUD
// ==========================================

function updateHUD() {
    levelText.textContent = level;
    scoreText.textContent = score;
    coreText.textContent = coresCollected + " / 3";
    livesText.textContent = lives;
    timeText.textContent = Math.ceil(timeLeft);
}

// ==========================================
// DRAW GAME
// ==========================================

function drawGame() {
    drawBackground();
    drawPortal();
    drawCores();
    drawEnemies();
    drawPlayer();
}

// ==========================================
// GAME OVER
// ==========================================

function endGame(won) {
    running = false;
    gameEnded = true;

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }

    if (won) {
        popupIcon.textContent = "🎉";
        popupTitle.textContent = "Mission Complete!";
        popupMessage.textContent =
            "Congratulations! You completed both levels!";
        nextBtn.style.display = "none";
    } else {
        popupIcon.textContent = "💥";
        popupTitle.textContent = "Game Over!";
        popupMessage.textContent =
            "Your mission has failed. Try again!";
        nextBtn.style.display = "none";
    }

    overlay.classList.remove("hidden");
}

// ==========================================
// COMPLETE LEVEL
// ==========================================

function completeLevel() {
    if (!running) return;

    running = false;
    gameEnded = true;

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }

    playSound(950);

    overlay.classList.remove("hidden");

    popupIcon.textContent = "🌟";
    popupTitle.textContent = "Level " + level + " Complete!";

    if (level === 1) {
        popupMessage.textContent =
            "Great job! Get ready for Level 2.";

        nextBtn.textContent = "Next Level →";
        nextBtn.style.display = "inline-block";
    } else {
        popupMessage.textContent =
            "Amazing! You escaped the Eclipse!";

        nextBtn.textContent = "Finish Game";
        nextBtn.style.display = "inline-block";
    }
}

// ==========================================
// NEXT LEVEL
// ==========================================

nextBtn.addEventListener("click", () => {
    if (level === 1 && gameEnded) {
        level = 2;
        startLevel();
    } else if (level === 2 && gameEnded) {
        endGame(true);
    }
});

// ==========================================
// START LEVEL
// ==========================================

function startLevel() {
    player.x = 75;
    player.y = HEIGHT / 2;

    coresCollected = 0;
    timeLeft = 45;

    enemies = [];
    spawnTimer = 0;
    invulnerableTime = 0;

    createCores();

    levelName.textContent =
        level === 1 ? "Eclipse Training" : "Cosmic Survival";

    objectiveText.textContent =
        "Collect all 3 energy cores and reach the portal.";

    overlay.classList.add("hidden");

    statusText.textContent =
        level === 1 ? "Collect the cores!" : "Level 2 - Be careful!";

    levelText.textContent = level;

    running = true;
    paused = false;
    gameEnded = false;

    if (typeof pauseBtn !== "undefined" && pauseBtn) {
        pauseBtn.textContent = "⏸ Pause";
    }

    updateHUD();
    drawGame();

    lastTime = 0;
    animationId = requestAnimationFrame(gameLoop);
}

// ==========================================
// RESTART GAME
// ==========================================

function restartGame() {
    level = 1;
    score = 0;
    lives = 3;

    startLevel();
}

restartBtn.addEventListener("click", restartGame);

// ==========================================
// GAME LOOP
// ==========================================

function gameLoop(timestamp) {
    if (!running || paused) return;

    let deltaTime = lastTime
        ? Math.min((timestamp - lastTime) / 1000, 0.05)
        : 0;

    lastTime = timestamp;

    updatePlayer(deltaTime);
    collectCores();

    spawnTimer += deltaTime;

    const spawnInterval = level === 1 ? 1.7 : 1.0;

    if (spawnTimer >= spawnInterval) {
        createEnemy();
        spawnTimer = 0;
    }

    updateEnemies(deltaTime);

    if (!running) return;

    timeLeft -= deltaTime;

    if (timeLeft <= 0) {
        timeLeft = 0;
        updateHUD();
        endGame(false);
        return;
    }

    checkPortal();

    if (!running) return;

    updateHUD();
    drawGame();

    animationId = requestAnimationFrame(gameLoop);
}

// ==========================================
// PAUSE AND RESUME
// ==========================================

const pauseBtn = document.getElementById("pauseBtn");

if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
        if (!running) return;

        paused = !paused;

        pauseBtn.textContent = paused
            ? "▶ Resume"
            : "⏸ Pause";

        statusText.textContent = paused
            ? "Game Paused"
            : "Collect the cores!";

        if (!paused) {
            lastTime = 0;
            animationId = requestAnimationFrame(gameLoop);
        }
    });
}

// ==========================================
// KEYBOARD CONTROLS
// ==========================================

document.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();

    if (
        ["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)
    ) {
        event.preventDefault();
    }

    if (key === "w" || key === "arrowup") keys.up = true;
    if (key === "s" || key === "arrowdown") keys.down = true;
    if (key === "a" || key === "arrowleft") keys.left = true;
    if (key === "d" || key === "arrowright") keys.right = true;
});

document.addEventListener("keyup", event => {
    const key = event.key.toLowerCase();

    if (key === "w" || key === "arrowup") keys.up = false;
    if (key === "s" || key === "arrowdown") keys.down = false;
    if (key === "a" || key === "arrowleft") keys.left = false;
    if (key === "d" || key === "arrowright") keys.right = false;
});

window.addEventListener("blur", () => {
    keys.up = false;
    keys.down = false;
    keys.left = false;
    keys.right = false;
});

// ==========================================
// MOBILE TOUCH CONTROLS
// ==========================================

function setupTouchButton(id, direction) {
    const button = document.getElementById(id);

    if (!button) return;

    button.addEventListener("pointerdown", event => {
        event.preventDefault();
        keys[direction] = true;
        button.setPointerCapture(event.pointerId);
    });

    function stopMovement() {
        keys[direction] = false;
    }

    button.addEventListener("pointerup", stopMovement);
    button.addEventListener("pointercancel", stopMovement);
    button.addEventListener("lostpointercapture", stopMovement);
}

setupTouchButton("upBtn", "up");
setupTouchButton("downBtn", "down");
setupTouchButton("leftBtn", "left");
setupTouchButton("rightBtn", "right");

// ==========================================
// START THE GAME
// ==========================================

function initializeGame() {
    createCores();
    updateHUD();
    drawGame();

    startLevel();
}

initializeGame();
