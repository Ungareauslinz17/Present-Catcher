const game = document.getElementById("game");
const player = document.getElementById("player");

let playerX = window.innerWidth / 2;

game.addEventListener("touchmove", (event) => {
    // Position der Berührung (des Fingers)
    playerX = event.touches[0].clientX;

    // Mittige Positionerung
    const maxX = game.offsetWidth - player.offsetWidth;
    let x = playerX - player.offsetWidth / 2;

    // Grenzen-Check
    if (x < 0) x = 0;
    if (x > maxX) x = maxX;

    // Aktualisiere Spieler-Position
    player.style.left = x + "px";
});

function spawnItem() {
    const item = document.createElement("div");
    item.classList.add("item");
    item.style.left = Math.random() * (game.offsetWidth - 50) + "px";
    item.style.top = "-50px";
    game.appendChild(item);
    moveItem(item);
}

function moveItem(item) {
    let y = -50;

    const interval = setInterval(() => {
        y += 5;
        item.style.top = y + "px";

        const itemRect = item.getBoundingClientRect();
        const playerRect = player.getBoundingClientRect();

        if (
            itemRect.left < playerRect.right &&
            itemRect.right > playerRect.left &&
            itemRect.top < playerRect.bottom &&
            itemRect.bottom > playerRect.top
        ) {
            item.remove();
            clearInterval(interval);
        }

        if (y > game.offsetHeight) {
            item.remove();
            clearInterval(interval);
        }
    }, 20);
}

setInterval(spawnItem, 1000);