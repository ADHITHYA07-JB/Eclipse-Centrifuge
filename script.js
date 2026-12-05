
// ==========================================
// ECLIPSE CENTRIFUGE - MAIN GAME
// ==========================================

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreText = document.getElementById("score");
const levelText = document.getElementById("level");
const bestText = document.getElementById("best");
const message = document.getElementById("message");
const startBtn = document.getElementById("startBtn");

const centerX = 250;
const centerY = 250;
const orbitRadius = 175;

// ==========================================
// GAME VARIABLES
// ==========================================
let playerPulse = 0;
let playerAngle = -Math.PI / 2;

let asteroids = [];

let score = 0;
let level = 1;

let running = false;
let gameOver = false;

let animationId = null;
let spawnTimer = 0;
let lastTime = 0;

let moveDirection = 0;

let isPaused = false;

let best = Number(localStorage.getItem("eclipseBest")) || 0;

bestText.textContent = best;

// ==========================================
// PLAYER SETTINGS
// ==========================================

const player = {
    radius: 12,
    speed: 3.5
};
// ==========================================
// BACKGROUND
// ==========================================

const stars = Array.from({ length: 80 }, () => ({
    x: Math.random() * 500,
    y: Math.random() * 500,
    size: Math.random() * 2 + 0.5,
    alpha: Math.random()
}));

function drawStars() {
    stars.forEach(star => {
        star.alpha += 0.015;

        if (star.alpha > 1) {
            star.alpha = 0.2;
        }

        ctx.globalAlpha = star.alpha;
        ctx.fillStyle = "#ffffff";

        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.globalAlpha = 1;
}

function drawBackground() {

    ctx.fillStyle = "#080d1c";
    ctx.fillRect(0, 0, 500, 500);

    for (let i = 0; i < 65; i++) {

        let x = (i * 73) % 500;
        let y = (i * 137) % 500;

        ctx.fillStyle = "#ffffff66";
        ctx.fillRect(x, y, 2, 2);
    }
}

// ==========================================
// DRAW ECLIPSE
// ==========================================


function drawEclipse() {
    ctx.save();

    const glow = ctx.createRadialGradient(
        centerX, centerY, 35,
        centerX, centerY, 100
    );

    glow.addColorStop(0, "#050510");
    glow.addColorStop(0.65, "#170c36");
    glow.addColorStop(1, "#7c3cff");

    ctx.beginPath();
    ctx.arc(centerX, centerY, 85, 0, Math.PI * 2);

    ctx.fillStyle = glow;
    ctx.shadowColor = "#9b55ff";
    ctx.shadowBlur = 30;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(centerX, centerY, 95, 0, Math.PI * 2);

    ctx.strokeStyle = "#54dcff";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
}


// ==========================================
// DRAW ORBIT
// ==========================================

function drawOrbit() {

    ctx.beginPath();

    ctx.arc(
        centerX,
        centerY,
        orbitRadius,
        0,
        Math.PI * 2
    );

    ctx.strokeStyle = "#2f5f94";
    ctx.lineWidth = 2;

    ctx.stroke();
}

// ==========================================
// DRAW PLAYER
// ==========================================

function drawPlayer() {

    let x =
        centerX + Math.cos(playerAngle) * orbitRadius;

    let y =
        centerY + Math.sin(playerAngle) * orbitRadius;

    ctx.save();

    ctx.translate(x, y);
    ctx.rotate(playerAngle + Math.PI / 2);

    ctx.fillStyle = "#64f7ff";

    ctx.shadowColor = "#00d9ff";
    ctx.shadowBlur = 20;

    ctx.beginPath();

    ctx.moveTo(0, -16);
    ctx.lineTo(11, 12);
    ctx.lineTo(0, 7);
    ctx.lineTo(-11, 12);

    ctx.closePath();
    ctx.fill();
    playerPulse += 0.08;

ctx.beginPath();
ctx.arc(
    0,
    0,
    19 + Math.sin(playerPulse) * 2,
    0,
    Math.PI * 2
);

ctx.strokeStyle = "#64f7ff88";
ctx.lineWidth = 2;
ctx.stroke();

    ctx.restore();
}

// ==========================================
// CREATE ASTEROIDS
// ==========================================

function createAsteroid() {

    let angle = Math.random() * Math.PI * 2;

    asteroids.push({

        angle: angle,

        radius: 0,

        size: 9 + Math.random() * 7,

        speed: level === 1 ? 65 : 115

    });
    rotation: 0,
rotationSpeed: Math.random() * 3 + 1,
}

// ==========================================
// UPDATE ASTEROIDS
// ==========================================

function updateAsteroids(deltaTime) {

    for (let i = asteroids.length - 1; i >= 0; i--) {

        let a = asteroids[i];

        a.radius += a.speed * deltaTime;

        let x =
            centerX + Math.cos(a.angle) * a.radius;

        let y =
            centerY + Math.sin(a.angle) * a.radius;

        let playerX =
            centerX + Math.cos(playerAngle) * orbitRadius;

        let playerY =
            centerY + Math.sin(playerAngle) * orbitRadius;

        let distance = Math.hypot(
            playerX - x,
            playerY - y
        );

        // Collision detection

        if (distance < a.size + player.radius) {

            endGame();
            return;
        }

        // Remove asteroids outside the arena

        if (a.radius > 270) {

            asteroids.splice(i, 1);

        }
    }
}


function drawAsteroidShape(x, y, size) {
    ctx.save();

    ctx.translate(x, y);
    ctx.rotate(Date.now() / 1000);

    ctx.beginPath();

    for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8;
        const radius = size * (i % 2 === 0 ? 1 : 0.75);

        const px = Math.cos(angle) * radius;
        const py = Math.sin(angle) * radius;

        if (i === 0) {
            ctx.moveTo(px, py);
        } else {
            ctx.lineTo(px, py);
        }
    }

    ctx.closePath();
    ctx.fillStyle = "#ff815b";
    ctx.shadowColor = "#ff4d35";
    ctx.shadowBlur = 12;
    ctx.fill();

    ctx.restore();
}


// ==========================================
// DRAW ASTEROIDS
// ==========================================

function drawAsteroids() {

    asteroids.forEach(function(a) {

        let x =
            centerX + Math.cos(a.angle) * a.radius;

        let y =
            centerY + Math.sin(a.angle) * a.radius;

        ctx.beginPath();

        ctx.arc(
            x,
            y,
            a.size,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#ff815b";

        ctx.shadowColor = "#ff4d35";
        ctx.shadowBlur = 12;

        ctx.fill();

        ctx.shadowBlur = 0;

    });
}

// ==========================================
// DRAW COMPLETE GAME
// ==========================================

function drawGame() {

    drawBackground();

    drawOrbit();

    drawEclipse();

    drawAsteroids();

    drawPlayer();
}

// ==========================================
// LEVEL PROGRESSION
// ==========================================


function updateLevel() {
    if (score >= 15 && level === 1) {
        level = 2;

        levelText.textContent = "2";

        message.textContent =
            "LEVEL 2 UNLOCKED! SURVIVE THE COSMOS!";
    }
}


// ==========================================
// UPDATE SCORE
// ==========================================

function updateScore(deltaTime) {

    score += deltaTime * 2;

   updateScoreDisplay();
    updateLevel();

    // Mission completion

    if (score >= 35) {

        winGame();

    }
    
function updateScoreDisplay() {
    scoreText.textContent = Math.floor(score);

    scoreText.style.textShadow =
        "0 0 12px #00d9ff";
}

}

// ==========================================
// SAVE BEST SCORE
// ==========================================


function saveBestScore() {
    const finalScore = Math.floor(score);

    if (finalScore > best) {
        best = finalScore;

        localStorage.setItem(
            "eclipseBest",
            String(best)
        );

        bestText.textContent = best;
        message.textContent = "NEW HIGH SCORE!";
    }
}


// ==========================================
// GAME OVER
// ==========================================

function endGame() {

    if (!running) return;

    running = false;
    gameOver = true;

    if (animationId !== null) {

        cancelAnimationFrame(animationId);

        animationId = null;

    }

    saveBestScore();

    message.textContent =
    "MISSION FAILED! Final Score: " +
    Math.floor(score) +
    " | Try Again!";

    drawGame();
}

// ==========================================
// LEVEL 2 COMPLETION
// ==========================================

function winGame() {

    if (!running) return;

    running = false;
    gameOver = false;

    if (animationId !== null) {

        cancelAnimationFrame(animationId);

        animationId = null;

    }

    saveBestScore();

    message.textContent =
    "MISSION COMPLETED! YOU CONQUERED THE ECLIPSE!";

    startBtn.textContent = "PLAY AGAIN";

    drawGame();
}
const pauseBtn = document.getElementById("pauseBtn");

pauseBtn.addEventListener("click", () => {
    isPaused = !isPaused;

    pauseBtn.textContent = isPaused
        ? "▶ Resume"
        : "⏸ Pause";

    document.getElementById("statusText").textContent =
        isPaused ? "Game Paused" : "Collect the cores!";
});
// ==========================================
// MAIN GAME LOOP
// ==========================================

function gameLoop(timestamp) {

    if (!running) return;

    let deltaTime = Math.min(
        (timestamp - lastTime) / 1000,
        0.05
    );

    lastTime = timestamp;

    // Player movement

    if (moveDirection !== 0) {

        playerAngle +=
            moveDirection * player.speed * deltaTime;

    }

    // Asteroid generation

    spawnTimer += deltaTime;

    let spawnInterval =
    level === 1 ? 1.2 : 0.5;
    if (spawnTimer >= spawnInterval) {

        createAsteroid();

        spawnTimer = 0;

    }

    // Update game

    updateScore(deltaTime);

    if (!running) return;

    updateAsteroids(deltaTime);

    if (!running) return;

    drawGame();

    animationId = requestAnimationFrame(gameLoop);
}

// ==========================================
// START / RESTART GAME
// ==========================================

function startGame() {

    if (animationId !== null) {

        cancelAnimationFrame(animationId);

        animationId = null;

    }

    score = 0;

    level = 1;

    playerAngle = -Math.PI / 2;

    asteroids = [];

    spawnTimer = 0;

    lastTime = 0;

    moveDirection = 0;

    running = true;

    gameOver = false;

    scoreText.textContent = "0";

    levelText.textContent = "1";

    message.textContent =
        "Survive the cosmic rotation!";

    startBtn.textContent = "RESTART GAME";

    drawGame();

    animationId = requestAnimationFrame(gameLoop);
}

// ==========================================
// KEYBOARD CONTROLS - DESKTOP
// ==========================================

document.addEventListener("keydown", function(event) {

    if (
        ["ArrowLeft", "ArrowRight", " "].includes(event.key)
    ) {

        event.preventDefault();

    }

    if (
        event.key === "ArrowLeft" ||
        event.key.toLowerCase() === "a"
    ) {

        moveDirection = -1;

    }

    if (
        event.key === "ArrowRight" ||
        event.key.toLowerCase() === "d"
    ) {

        moveDirection = 1;

    }

});

// Stop movement when key is released

document.addEventListener("keyup", function(event) {

    if (
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight" ||
        event.key.toLowerCase() === "a" ||
        event.key.toLowerCase() === "d"
    ) {

        moveDirection = 0;

    }

});

// Stop movement if browser loses focus

window.addEventListener("blur", function() {

    moveDirection = 0;

});

// ==========================================
// MOBILE TOUCH CONTROLS
// ==========================================


function setupTouchButton(id, direction) {
    const button = document.getElementById(id);

    button.addEventListener("pointerdown", function(event) {
        event.preventDefault();

        button.setPointerCapture(event.pointerId);
        moveDirection = direction;
    });

    function stopMovement() {
        if (moveDirection === direction) {
            moveDirection = 0;
        }
    }

    button.addEventListener("pointerup", stopMovement);
    button.addEventListener("pointercancel", stopMovement);
    button.addEventListener("lostpointercapture", stopMovement);
}

    button.addEventListener("pointerup", function() {

        if (moveDirection === direction) {

            moveDirection = 0;

        }

    });

    button.addEventListener("pointerleave", function() {

        if (moveDirection === direction) {

            moveDirection = 0;

        }

    });

    button.addEventListener("pointercancel", function() {

        if (moveDirection === direction) {

            moveDirection = 0;

        }

    });

}

setupTouchButton("leftBtn", -1);

setupTouchButton("rightBtn", 1);

// ==========================================
// START BUTTON
// ==========================================

startBtn.addEventListener("click", startGame);

// ==========================================
// INITIAL GAME SCREEN
// ==========================================

drawGame();


/* Mobile gameplay optimization */

@media screen and (max-width: 600px) {
    body {
        padding: 8px;
        min-height: 100svh;
    }

    .game-container {
        width: 100%;
        padding: 5px;
    }

    canvas {
        width: min(92vw, 500px);
        height: auto;
    }

    .game-info {
        gap: 8px;
        font-size: 12px;
    }

    .controls button {
        min-width: 75px;
        min-height: 50px;
    }

    #startBtn {
        min-height: 48px;
    }
}


