const game = document.getElementById("game");
const player = document.getElementById("player");
const scoreText = document.getElementById("score");
const livesBox = document.getElementById("lives");
const boostText = document.getElementById("boost");
const musicBtn = document.getElementById("music-btn");
const startScreen = document.getElementById("start");
const overScreen = document.getElementById("over");
const finalScore = document.getElementById("final-score");
const bestText = document.getElementById("best");

const items = [
    { name: "kugel", img: "img/kugel.png", points: 1, chance: 15 },
    { name: "lebkuchen", img: "img/lebkuchen.png", points: 1, chance: 15 },
    { name: "zuckerstange", img: "img/zuckerstange.png", points: 1, chance: 15 },
    { name: "geschenk", img: "img/geschenk.png", points: 1, chance: 15 },
    { name: "szaloncukor", img: "img/szaloncukor.png", points: 3, chance: 10 },
    { name: "stern", img: "img/stern.png", points: 0, chance: 4 },
    { name: "kohle", img: "img/kohle.png", points: 0, chance: 13, bad: true },
    { name: "stiefel", img: "img/stiefel.png", points: 0, chance: 13, bad: true }
];

let playerX = 0;
let score = 0;
let lives = 3;
let running = false;
let spawnTimer = null;
let boostTimer = null;
let boostActive = false;
let speed = 4;
let spawnDelay = 1000;
let intervals = [];

let best = 0;
let musicOn = true;
let background = "nacht";

try {
    best = Number(localStorage.getItem("pc-best")) || 0;
    musicOn = localStorage.getItem("pc-music") !== "off";
    background = localStorage.getItem("pc-bg") || "nacht";
} catch (e) {}

function save(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (e) {}
}

function movePlayer(clientX) {
    const gameLeft = game.getBoundingClientRect().left;
    playerX = clientX - gameLeft;

    const maxX = game.offsetWidth - player.offsetWidth;
    let x = playerX - player.offsetWidth / 2;

    if (x < 0) x = 0;
    if (x > maxX) x = maxX;

    player.style.left = x + "px";
}

game.addEventListener("touchmove", (event) => {
    if (!running) return;
    event.preventDefault();
    movePlayer(event.touches[0].clientX);
}, { passive: false });

game.addEventListener("touchstart", (event) => {
    if (!running) return;
    movePlayer(event.touches[0].clientX);
}, { passive: true });

game.addEventListener("mousemove", (event) => {
    if (!running) return;
    movePlayer(event.clientX);
});

function centerPlayer() {
    player.style.left = (game.offsetWidth - player.offsetWidth) / 2 + "px";
}

function pickItem() {
    let list = items.map((it) => {
        if (it.bad) return { ...it, chance: it.chance + Math.min(score / 4, 14) };
        return it;
    });

    let total = 0;
    list.forEach((it) => total += it.chance);

    let r = Math.random() * total;
    for (let it of list) {
        r -= it.chance;
        if (r <= 0) return it;
    }
    return list[0];
}

function spawnItem() {
    const type = pickItem();
    const item = document.createElement("div");
    item.classList.add("item");
    if (type.bad) item.classList.add("bad");
    if (type.name === "stern") item.classList.add("stern");

    item.style.backgroundImage = `url("${type.img}")`;
    item.style.left = Math.random() * (game.offsetWidth - 50) + "px";
    item.style.top = "-50px";
    item.style.animationDuration = (2 + Math.random() * 3) + "s";
    if (Math.random() < 0.5) item.style.animationDirection = "reverse";

    game.appendChild(item);
    moveItem(item, type);
}

function spawnLoop() {
    if (!running) return;
    spawnItem();
    spawnTimer = setTimeout(spawnLoop, spawnDelay);
}

function moveItem(item, type) {
    let y = -50;
    const mySpeed = speed + Math.random() * 1.5;

    const interval = setInterval(() => {
        y += mySpeed;
        item.style.top = y + "px";

        const itemRect = item.getBoundingClientRect();
        const playerRect = player.getBoundingClientRect();

        if (
            itemRect.left < playerRect.right - 14 &&
            itemRect.right > playerRect.left + 14 &&
            itemRect.bottom > playerRect.top + 15 &&
            itemRect.top < playerRect.top + playerRect.height * 0.55
        ) {
            stop();
            catchItem(item, type, itemRect);
            return;
        }

        if (y > game.offsetHeight) {
            stop();
            item.remove();
            if (!type.bad && type.name !== "stern") loseLife();
        }
    }, 20);

    function stop() {
        clearInterval(interval);
        intervals = intervals.filter((i) => i !== interval);
    }

    intervals.push(interval);
}

function catchItem(item, type, rect) {
    item.classList.add("caught");
    setTimeout(() => item.remove(), 250);

    const gameRect = game.getBoundingClientRect();
    const x = rect.left - gameRect.left + rect.width / 2;
    const y = rect.top - gameRect.top;

    if (type.bad) {
        player.classList.remove("hit");
        void player.offsetWidth;
        player.classList.add("hit");
        showText("-1", x, y, true);
        flash();
        playSound("kohle");
        loseLife();
        return;
    }

    player.classList.remove("got");
    void player.offsetWidth;
    player.classList.add("got");
    snowBurst(x, y + 20);

    if (type.name === "stern") {
        startBoost();
        showText("x2!", x, y);
        playSound("stern");
        return;
    }

    let points = type.points;
    if (boostActive) points *= 2;
    addPoints(points);
    showText("+" + points, x, y);

    if (type.points > 1) playSound("bonus");
    else playSound("fangen");
}

function addPoints(p) {
    score += p;
    scoreText.textContent = score;
    scoreText.classList.remove("pop");
    void scoreText.offsetWidth;
    scoreText.classList.add("pop");

    spawnDelay = Math.max(420, 1000 - score * 12);
    speed = Math.min(9, 4 + score * 0.06);
}

function startBoost() {
    boostActive = true;
    boostText.classList.add("on");
    clearTimeout(boostTimer);
    boostTimer = setTimeout(() => {
        boostActive = false;
        boostText.classList.remove("on");
    }, 5000);
}

function loseLife() {
    if (!running) return;
    lives--;
    drawLives();
    if (lives > 0) playSound("verpasst");
    if (lives <= 0) gameOver();
}

function drawLives() {
    livesBox.innerHTML = "";
    for (let i = 0; i < 3; i++) {
        const heart = document.createElement("div");
        heart.classList.add("heart");
        if (i >= lives) heart.classList.add("lost");
        livesBox.appendChild(heart);
    }
}

function showText(text, x, y, minus) {
    const el = document.createElement("div");
    el.classList.add("plus");
    if (minus) el.classList.add("minus");
    el.textContent = text;
    el.style.left = x + "px";
    el.style.top = y + "px";
    game.appendChild(el);
    setTimeout(() => el.remove(), 800);
}

function snowBurst(x, y) {
    for (let i = 0; i < 8; i++) {
        const f = document.createElement("div");
        f.classList.add("flake");
        const angle = (Math.PI * 2 / 8) * i + Math.random() * 0.5;
        const dist = 30 + Math.random() * 25;
        f.style.left = x + "px";
        f.style.top = y + "px";
        f.style.setProperty("--dx", Math.cos(angle) * dist + "px");
        f.style.setProperty("--dy", Math.sin(angle) * dist + "px");
        game.appendChild(f);
        setTimeout(() => f.remove(), 600);
    }
}

function flash() {
    const f = document.createElement("div");
    f.classList.add("flash");
    game.appendChild(f);
    setTimeout(() => f.remove(), 350);
}

function clearItems() {
    intervals.forEach((i) => clearInterval(i));
    intervals = [];
    document.querySelectorAll(".item, .plus, .flake").forEach((el) => el.remove());
}

function startGame() {
    unlockAudio();
    clearItems();
    score = 0;
    lives = 3;
    speed = 4;
    spawnDelay = 1000;
    boostActive = false;
    clearTimeout(boostTimer);
    boostText.classList.remove("on");
    scoreText.textContent = "0";
    drawLives();
    centerPlayer();

    startScreen.classList.remove("show");
    overScreen.classList.remove("show");

    running = true;
    playSound("start");
    music.currentTime = 0;
    if (musicOn) playMusic();
    setTimeout(spawnLoop, 600);
}

function gameOver() {
    running = false;
    clearTimeout(spawnTimer);
    clearTimeout(boostTimer);
    boostActive = false;
    boostText.classList.remove("on");
    stopMusic();
    playSound("gameover");

    setTimeout(() => {
        clearItems();
        finalScore.textContent = score;

        if (score > best) {
            best = score;
            save("pc-best", best);
            bestText.textContent = "Neuer Rekord!";
            bestText.classList.add("new");
        } else {
            bestText.textContent = "Dein Rekord: " + best;
            bestText.classList.remove("new");
        }

        overScreen.classList.add("show");
    }, 700);
}

function setBackground(name) {
    background = name;
    game.classList.remove("bg-nacht", "bg-stube", "bg-nordlicht");
    game.classList.add("bg-" + name);
    document.querySelectorAll(".bg-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.bg === name);
    });
    save("pc-bg", name);
}

document.querySelectorAll(".bg-btn").forEach((b) => {
    b.addEventListener("click", () => {
        setBackground(b.dataset.bg);
        playSound("klick");
    });
});

function updateMusicBtn() {
    musicBtn.classList.toggle("off", !musicOn);
}

musicBtn.addEventListener("click", () => {
    musicOn = !musicOn;
    save("pc-music", musicOn ? "on" : "off");
    updateMusicBtn();
    unlockAudio();
    if (musicOn && running) playMusic();
    else stopMusic();
});

document.getElementById("start-btn").addEventListener("click", startGame);
document.getElementById("restart-btn").addEventListener("click", startGame);
document.getElementById("menu-btn").addEventListener("click", () => {
    overScreen.classList.remove("show");
    startScreen.classList.add("show");
});

const sounds = {};
["fangen", "bonus", "stern", "kohle", "verpasst", "start", "gameover", "klick"].forEach((name) => {
    sounds[name] = [];
    for (let i = 0; i < 3; i++) {
        const a = new Audio("audio/" + name + ".mp3");
        a.preload = "auto";
        sounds[name].push(a);
    }
});

const music = new Audio("audio/musik.mp3");
music.loop = true;
music.volume = 0.45;

let unlocked = false;

function unlockAudio() {
    if (unlocked) return;
    unlocked = true;
    Object.values(sounds).forEach((list) => {
        list.forEach((a) => {
            a.muted = true;
            a.play().then(() => {
                if (!a.muted) return;
                a.pause();
                a.currentTime = 0;
                a.muted = false;
            }).catch(() => {
                a.muted = false;
            });
        });
    });
}

function playSound(name) {
    const list = sounds[name];
    let a = list.find((x) => x.paused || x.ended);
    if (!a) a = list[0];
    a.muted = false;
    a.currentTime = 0;
    a.play().catch(() => {});
}

function playMusic() {
    music.play().catch(() => {});
}

function stopMusic() {
    music.pause();
}

document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopMusic();
    else if (running && musicOn) playMusic();
});

setBackground(background);
updateMusicBtn();
drawLives();
centerPlayer();
