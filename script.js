/* =========================================================
   ECLIPSE ESCAPE
   ========================================================= */


/* =========================
   CANVAS
========================= */

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;


/* =========================
   HUD
========================= */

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


/* =========================
   GAME VARIABLES
========================= */

let level = 1;
let score = 0;
let lives = 3;

let timeLeft = 45;

let gameRunning = true;

let lastTime = 0;

let particles = [];

let keys = {};

let soundEnabled = true;


/* =========================
   PLAYER
========================= */

const player = {

    x: 80,

    y: H / 2,

    radius: 13,

    speed: 3.2,

    dx: 0,

    dy: 0

};


/*
   IMPORTANT:

   Collector/enemy balls are intentionally
   MUCH SLOWER than before.

   Previous fast movement could make the
   game difficult and annoying.

   This value controls their maximum speed.
*/

const COLLECTOR_SPEED = 1.25;


/* =========================
   LEVEL DATA
========================= */

const levels = {

    1: {

        name: "Eclipse Training",

        cores: 3,

        time: 45,

        objective:
            "Collect all energy cores and reach the portal.",

        color: "#65d6ff"

    },

    2: {

        name: "Meteor Field",

        cores: 4,

        time: 50,

        objective:
            "Collect the cores while avoiding slow meteors.",

        color: "#ffca5c"

    },

    3: {

        name: "Laser Corridor",

        cores: 5,

        time: 55,

        objective:
            "Cross the laser zone and collect every core.",

        color: "#ff6f91"

    },

    4: {

        name: "Gravity Maze",

        cores: 6,

        time: 60,

        objective:
            "Navigate the maze and collect every energy core.",

        color: "#b18cff"

    },

    5: {

        name: "Final Eclipse",

        cores: 7,

        time: 65,

        objective:
            "Collect all cores and escape the final eclipse.",

        color: "#69f0ae"

    }

};


/* =========================
   OBJECT ARRAYS
========================= */

let cores = [];

let hazards = [];

let walls = [];

let portal = {

    x: 835,

    y: H / 2,

    radius: 30

};


/* =========================
   INPUT
========================= */

window.addEventListener("keydown", function (e) {

    keys[e.key.toLowerCase()] = true;

});

window.addEventListener("keyup", function (e) {

    keys[e.key.toLowerCase()] = false;

});


/* =========================
   MOBILE BUTTONS
========================= */

function setupButton(buttonId, key) {

    const button = document.getElementById(buttonId);

    button.addEventListener("pointerdown", function (e) {

        e.preventDefault();

        keys[key] = true;

    });

    button.addEventListener("pointerup", function (e) {

        e.preventDefault();

        keys[key] = false;

    });

    button.addEventListener("pointerleave", function () {

        keys[key] = false;

    });

    button.addEventListener("pointercancel", function () {

        keys[key] = false;

    });
}


setupButton("upBtn", "arrowup");
setupButton("downBtn", "arrowdown");
setupButton("leftBtn", "arrowleft");
setupButton("rightBtn", "arrowright");


/* =========================
   SOUND
========================= */

soundBtn.addEventListener("click", function () {

    soundEnabled = !soundEnabled;

    if (soundEnabled) {

        soundBtn.textContent = "🔊 Sound ON";

    } else {

        soundBtn.textContent = "🔇 Sound OFF";

    }

});


/* =========================
   SIMPLE SOUND
========================= */

function playBeep(frequency = 500, duration = 0.08) {

    if (!soundEnabled) return;

    try {

        const audioContext =
            new (
                window.AudioContext ||
                window.webkitAudioContext
            )();

        const oscillator =
            audioContext.createOscillator();

        const gain =
            audioContext.createGain();

        oscillator.frequency.value = frequency;

        oscillator.connect(gain);

        gain.connect(audioContext.destination);

        gain.gain.value = 0.05;

        oscillator.start();

        oscillator.stop(
            audioContext.currentTime + duration
        );

    } catch (error) {

        // Sound is optional.

    }

}


/* =========================
   RANDOM NUMBER
========================= */

function random(min, max) {

    return Math.random() * (max - min) + min;

}


/* =========================
   DISTANCE
========================= */

function distance(x1, y1, x2, y2) {

    return Math.sqrt(

        Math.pow(x2 - x1, 2) +
        Math.pow(y2 - y1, 2)

    );

}


/* =========================
   PARTICLES
========================= */

function createParticles(x, y, amount = 12) {

    for (let i = 0; i < amount; i++) {

        particles.push({

            x: x,

            y: y,

            dx: random(-2, 2),

            dy: random(-2, 2),

            life: 1,

            size: random(2, 5)

        });

    }

}


function updateParticles() {

    for (let i = particles.length - 1; i >= 0; i--) {

        const p = particles[i];

        p.x += p.dx;

        p.y += p.dy;

        p.life -= 0.025;

        if (p.life <= 0) {

            particles.splice(i, 1);

        }

    }

}


function drawParticles() {

    particles.forEach(p => {

        ctx.globalAlpha = p.life;

        ctx.beginPath();

        ctx.arc(
            p.x,
            p.y,
            p.size,
            0,
            Math.PI * 2
        );

        ctx.fillStyle = "#ffffff";

        ctx.fill();

    });

    ctx.globalAlpha = 1;

}


/* =========================
   CREATE CORE
========================= */

function createCore() {

    let x;
    let y;

    let safe = false;

    let attempts = 0;

    while (!safe && attempts < 100) {

        x = random(150, 760);

        y = random(60, H - 60);

        safe = true;

        if (
            distance(
                x,
                y,
                player.x,
                player.y
            ) < 120
        ) {

            safe = false;

        }

        if (
            distance(
                x,
                y,
                portal.x,
                portal.y
            ) < 100
        ) {

            safe = false;

        }

        attempts++;

    }

    cores.push({

        x: x,

        y: y,

        radius: 10,

        collected: false,

        pulse: random(0, Math.PI * 2)

    });

}


/* =========================
   CREATE HAZARD
========================= */

function createHazard() {

    hazards.push({

        x: random(300, 700),

        y: random(60, H - 60),

        radius: random(12, 18),

        dx:
            random(
                -COLLECTOR_SPEED,
                COLLECTOR_SPEED
            ),

        dy:
            random(
                -COLLECTOR_SPEED,
                COLLECTOR_SPEED
            )

    });

}


/* =========================
   CREATE WALLS
========================= */

function createWalls() {

    walls = [];

    if (level === 4) {

        walls.push(

            {
                x: 230,
                y: 60,
                width: 25,
                height: 250
            },

            {
                x: 230,
                y: 370,
                width: 25,
                height: 100
            },

            {
                x: 430,
                y: 0,
                width: 25,
                height: 180
            },

            {
                x: 430,
                y: 240,
                width: 25,
                height: 280
            },

            {
                x: 620,
                y: 70,
                width: 25,
                height: 250
            },

            {
                x: 620,
                y: 380,
                width: 25,
                height: 90
            }

        );

    }


    if (level === 5) {

        walls.push(

            {
                x: 200,
                y: 0,
                width: 25,
                height: 190
            },

            {
                x: 200,
                y: 290,
                width: 25,
                height: 230
            },

            {
                x: 400,
                y: 60,
                width: 25,
                height: 250
            },

            {
                x: 400,
                y: 390,
                width: 25,
                height: 130
            },

            {
                x: 600,
                y: 0,
                width: 25,
                height: 200
            },

            {
                x: 600,
                y: 300,
                width: 25,
                height: 220
            }

        );

    }

}


/* =========================
   START LEVEL
========================= */

function startLevel() {

    gameRunning = true;

    const data = levels[level];

    timeLeft = data.time;

    player.x = 80;

    player.y = H / 2;

    player.dx = 0;

    player.dy = 0;

    cores = [];

    hazards = [];

    walls = [];

    particles = [];

    portal.x = 835;

    portal.y = H / 2;

    for (let i = 0; i < data.cores; i++) {

        createCore();

    }


    /* LEVEL 2 */

    if (level >= 2) {

        const hazardCount =
            level === 2 ? 2 :
            level === 3 ? 3 :
            level === 4 ? 3 :
            4;

        for (
            let i = 0;
            i < hazardCount;
            i++
        ) {

            createHazard();

        }

    }


    createWalls();

    updateHUD();

    hideOverlay();

}


/* =========================
   UPDATE HUD
========================= */

function updateHUD() {

    const data = levels[level];

    levelText.textContent = level;

    scoreText.textContent = score;

    const collected =
        data.cores - cores.filter(
            c => !c.collected
        ).length;

    coreText.textContent =
        `${collected} / ${data.cores}`;

    livesText.textContent = lives;

    timeText.textContent =
        Math.ceil(timeLeft);

    levelName.textContent =
        data.name;

    objectiveText.textContent =
        data.objective;


    if (
        collected === data.cores
    ) {

        statusText.textContent =
            "🚪 Portal unlocked!";

        statusText.style.color =
            "#69f0ae";

    } else {

        statusText.textContent =
            "⚡ Collect the cores!";

        statusText.style.color =
            "#69f0ae";

    }

}


/* =========================
   PLAYER MOVEMENT
========================= */

function updatePlayer() {

    let dx = 0;
    let dy = 0;

    if (
        keys["w"] ||
        keys["arrowup"]
    ) {

        dy -= 1;

    }

    if (
        keys["s"] ||
        keys["arrowdown"]
    ) {

        dy += 1;

    }

    if (
        keys["a"] ||
        keys["arrowleft"]
    ) {

        dx -= 1;

    }

    if (
        keys["d"] ||
        keys["arrowright"]
    ) {

        dx += 1;

    }


    if (dx !== 0 || dy !== 0) {

        const magnitude =
            Math.sqrt(
                dx * dx +
                dy * dy
            );

        dx /= magnitude;

        dy /= magnitude;

    }


    player.dx = dx;

    player.dy = dy;

    const newX =
        player.x +
        player.dx *
        player.speed;

    const newY =
        player.y +
        player.dy *
        player.speed;


    if (
        newX > player.radius &&
        newX < W - player.radius
    ) {

        if (!collidesWithWalls(
            newX,
            player.y,
            player.radius
        )) {

            player.x = newX;

        }

    }


    if (
        newY > player.radius &&
        newY < H - player.radius
    ) {

        if (!collidesWithWalls(
            player.x,
            newY,
            player.radius
        )) {

            player.y = newY;

        }

    }

}


/* =========================
   WALL COLLISION
========================= */

function collidesWithWalls(
    x,
    y,
    radius
) {

    for (const wall of walls) {

        const closestX =
            Math.max(
                wall.x,
                Math.min(
                    x,
                    wall.x +
                    wall.width
                )
            );

        const closestY =
            Math.max(
                wall.y,
                Math.min(
                    y,
                    wall.y +
                    wall.height
                )
            );

        const dist =
            distance(
                x,
                y,
                closestX,
                closestY
            );

        if (dist < radius) {

            return true;

        }

    }

    return false;

}


/* =========================
   UPDATE HAZARDS
========================= */

function updateHazards() {

    hazards.forEach(hazard => {

        hazard.x += hazard.dx;

        hazard.y += hazard.dy;


        if (
            hazard.x <
            hazard.radius
        ) {

            hazard.x =
                hazard.radius;

            hazard.dx =
                Math.abs(hazard.dx);

        }


        if (
            hazard.x >
            W -
            hazard.radius
        ) {

            hazard.x =
                W -
                hazard.radius;

            hazard.dx =
                -Math.abs(hazard.dx);

        }


        if (
            hazard.y <
            hazard.radius
        ) {

            hazard.y =
                hazard.radius;

            hazard.dy =
                Math.abs(hazard.dy);

        }


        if (
            hazard.y >
            H -
            hazard.radius
        ) {

            hazard.y =
                H -
                hazard.radius;

            hazard.dy =
                -Math.abs(hazard.dy);

        }

    });

}


/* =========================
   CORE COLLECTION
========================= */

function checkCoreCollection() {

    for (const core of cores) {

        if (core.collected) {

            continue;

        }

        core.pulse += 0.05;

        const d =
            distance(
                player.x,
                player.y,
                core.x,
                core.y
            );

        if (
            d <
            player.radius +
            core.radius +
            4
        ) {

            core.collected = true;

            score += 100;

            createParticles(
                core.x,
                core.y,
                18
            );

            playBeep(
                700,
                0.1
            );

            updateHUD();

        }

    }

}


/* =========================
   HAZARD COLLISION
========================= */

function checkHazardCollision() {

    for (const hazard of hazards) {

        const d =
            distance(
                player.x,
                player.y,
                hazard.x,
                hazard.y
            );

        if (
            d <
            player.radius +
            hazard.radius
        ) {

            loseLife();

            return;

        }

    }

}


/* =========================
   LOSE LIFE
========================= */

function loseLife() {

    lives--;

    createParticles(
        player.x,
        player.y,
        25
    );

    playBeep(
        180,
        0.2
    );

    player.x = 80;

    player.y = H / 2;

    updateHUD();


    if (lives <= 0) {

        gameOver();

    }

}


/* =========================
   PORTAL CHECK
========================= */

function checkPortal() {

    const allCollected =
        cores.every(
            core => core.collected
        );

    if (!allCollected) {

        return;

    }


    const d =
        distance(
            player.x,
            player.y,
            portal.x,
            portal.y
        );


    if (
        d <
        player.radius +
        portal.radius
    ) {

        completeLevel();

    }

}


/* =========================
   COMPLETE LEVEL
========================= */

function completeLevel() {

    gameRunning = false;

    score +=
        Math.ceil(timeLeft) * 10;

    createParticles(
        portal.x,
        portal.y,
        40
    );

    playBeep(
        900,
        0.2
    );


    if (level >= 5) {

        popupIcon.textContent =
            "🏆";

        popupTitle.textContent =
            "Eclipse Escaped!";

        popupMessage.textContent =
            `Amazing! You completed all 5 levels with ${score} points.`;

        nextBtn.style.display =
            "none";

    } else {

        popupIcon.textContent =
            "🎉";

        popupTitle.textContent =
            `Level ${level} Complete!`;

        popupMessage.textContent =
            `Great job! You earned bonus points.`;

        nextBtn.style.display =
            "block";

    }

    overlay.classList.remove(
        "hidden"
    );

}


/* =========================
   GAME OVER
========================= */

function gameOver() {

    gameRunning = false;

    popupIcon.textContent =
        "💥";

    popupTitle.textContent =
        "Game Over";

    popupMessage.textContent =
        `You ran out of lives. Final score: ${score}`;

    nextBtn.style.display =
        "none";

    overlay.classList.remove(
        "hidden"
    );

}


/* =========================
   NEXT LEVEL
========================= */

nextBtn.addEventListener(
    "click",
    function () {

        if (level < 5) {

            level++;

            startLevel();

        }

    }
);


/* =========================
   RESTART
========================= */

restartBtn.addEventListener(
    "click",
    function () {

        level = 1;

        score = 0;

        lives = 3;

        startLevel();

    }
);


/* =========================
   HIDE OVERLAY
========================= */

function hideOverlay() {

    overlay.classList.add(
        "hidden"
    );

}


/* =========================
   DRAW BACKGROUND
========================= */

function drawBackground() {

    const gradient =
        ctx.createRadialGradient(
            W / 2,
            H / 2,
            20,
            W / 2,
            H / 2,
            500
        );

    gradient.addColorStop(
        0,
        "#111a4d"
    );

    gradient.addColorStop(
        1,
        "#02040d"
    );

    ctx.fillStyle =
        gradient;

    ctx.fillRect(
        0,
        0,
        W,
        H
    );


    /* STARS */

    for (
        let i = 0;
        i < 70;
        i++
    ) {

        const x =
            (i * 137) %
            W;

        const y =
            (i * 79) %
            H;

        const size =
            (i % 3) + 1;

        ctx.fillStyle =
            "rgba(255,255,255,0.5)";

        ctx.beginPath();

        ctx.arc(
            x,
            y,
            size / 2,
            0,
            Math.PI * 2
        );

        ctx.fill();

    }


    /* ECLIPSE */

    ctx.beginPath();

    ctx.arc(
        W / 2,
        H / 2,
        95,
        0,
        Math.PI * 2
    );

    ctx.fillStyle =
        "#03040b";

    ctx.fill();

    ctx.beginPath();

    ctx.arc(
        W / 2,
        H / 2,
        105,
        0,
        Math.PI * 2
    );

    ctx.strokeStyle =
        "rgba(110,140,255,0.22)";

    ctx.lineWidth = 4;

    ctx.stroke();

}


/* =========================
   DRAW WALLS
========================= */

function drawWalls() {

    walls.forEach(wall => {

        ctx.fillStyle =
            "#242d63";

        ctx.fillRect(
            wall.x,
            wall.y,
            wall.width,
            wall.height
        );

        ctx.strokeStyle =
            "#5969c7";

        ctx.lineWidth = 2;

        ctx.strokeRect(
            wall.x,
            wall.y,
            wall.width,
            wall.height
        );

    });

}


/* =========================
   DRAW CORES
========================= */

function drawCores() {

    cores.forEach(core => {

        if (core.collected) {

            return;

        }

        const pulse =
            Math.sin(core.pulse) * 2;

        ctx.beginPath();

        ctx.arc(
            core.x,
            core.y,
            core.radius +
            pulse,
            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            "#62eaff";

        ctx.shadowBlur = 18;

        ctx.shadowColor =
            "#62eaff";

        ctx.fill();

        ctx.shadowBlur = 0;


        ctx.beginPath();

        ctx.arc(
            core.x,
            core.y,
            4,
            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            "white";

        ctx.fill();

    });

}


/* =========================
   DRAW HAZARDS
========================= */

function drawHazards() {

    hazards.forEach(hazard => {

        ctx.beginPath();

        ctx.arc(
            hazard.x,
            hazard.y,
            hazard.radius,
            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            "#ff4f70";

        ctx.shadowBlur = 15;

        ctx.shadowColor =
            "#ff4f70";

        ctx.fill();

        ctx.shadowBlur = 0;


        /* INNER */

        ctx.beginPath();

        ctx.arc(
            hazard.x,
            hazard.y,
            hazard.radius * 0.4,
            0,
            Math.PI * 2
        );

        ctx.fillStyle =
            "#ffd5dd";

        ctx.fill();

    });

}


/* =========================
   DRAW PORTAL
========================= */

function drawPortal() {

    const allCollected =
        cores.every(
            core => core.collected
        );

    const pulse =
        Math.sin(
            Date.now() * 0.005
        ) * 3;


    ctx.beginPath();

    ctx.arc(
        portal.x,
        portal.y,
        portal.radius +
        pulse,
        0,
        Math.PI * 2
    );

    ctx.strokeStyle =
        allCollected
            ? "#69f0ae"
            : "#555b78";

    ctx.lineWidth = 6;

    ctx.shadowBlur =
        allCollected ? 25 : 5;

    ctx.shadowColor =
        allCollected
            ? "#69f0ae"
            : "#555b78";

    ctx.stroke();

    ctx.shadowBlur = 0;


    ctx.beginPath();

    ctx.arc(
        portal.x,
        portal.y,
        17,
        0,
        Math.PI * 2
    );

    ctx.fillStyle =
        allCollected
            ? "rgba(105,240,174,0.35)"
            : "rgba(100,100,120,0.2)";

    ctx.fill();


    if (allCollected) {

        ctx.fillStyle =
            "#69f0ae";

        ctx.font =
            "bold 12px Arial";

        ctx.textAlign =
            "center";

        ctx.fillText(
            "EXIT",
            portal.x,
            portal.y + 4
        );

    }

}


/* =========================
   DRAW PLAYER
========================= */

function drawPlayer() {

    ctx.beginPath();

    ctx.arc(
        player.x,
        player.y,
        player.radius,
        0,
        Math.PI * 2
    );

    ctx.fillStyle =
        "#ffffff";

    ctx.shadowBlur = 20;

    ctx.shadowColor =
        "#7be7ff";

    ctx.fill();

    ctx.shadowBlur = 0;


    /* CORE */

    ctx.beginPath();

    ctx.arc(
        player.x,
        player.y,
        6,
        0,
        Math.PI * 2
    );

    ctx.fillStyle =
        "#65d6ff";

    ctx.fill();

}


/* =========================
   DRAW
========================= */

function draw() {

    drawBackground();

    drawWalls();

    drawPortal();

    drawCores();

    drawHazards();

    drawPlayer();

    drawParticles();

}


/* =========================
   UPDATE
========================= */

function update() {

    if (!gameRunning) {

        updateParticles();

        return;

    }

    updatePlayer();

    updateHazards();

    checkCoreCollection();

    checkHazardCollision();

    checkPortal();

    updateParticles();

    updateHUD();

}


/* =========================
   TIMER
========================= */

setInterval(
    function () {

        if (!gameRunning) {

            return;

        }

        timeLeft -= 1;

        if (timeLeft <= 0) {

            timeLeft = 0;

            updateHUD();

            gameOver();

            return;

        }

        updateHUD();

    },
    1000
);


/* =========================
   GAME LOOP
========================= */

function gameLoop(timestamp) {

    update();

    draw();

    requestAnimationFrame(
        gameLoop
    );

}


/* =========================
   START
========================= */

startLevel();

requestAnimationFrame(
    gameLoop
);