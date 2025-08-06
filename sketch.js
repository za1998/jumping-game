// ================= GLOBAL =================
let playerImg, coinImg;
let player, platforms = [], coins = [], particles = [], boosters = [], meteors = [];
let cameraY = 0, score = 0, gameOver = false;
let movingLeft = false, movingRight = false;
let isDarkMode = true;
let falling = false;
let stars = [];
let ufo = { x: -100, y: 200, speed: 2 };
let level = 1;

// ================= SETUP =================
function preload() {
  playerImg = loadImage('assets/karakter.png');
  coinImg = loadImage('assets/coin.png');
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  player = new Player();
  let firstPlatX = width / 2 - 40;
  let firstPlatY = height / 2;
  platforms.push(new Platform(firstPlatX, firstPlatY));
  player.x = firstPlatX + 40 - player.w / 2;
  player.y = firstPlatY - player.h;

  for (let i = 1; i < 200; i++) {
    let px = random(width - 80);
    let py = firstPlatY - i * 40;

    if (random() < 0.6) {
      platforms.push(new Platform(px, py));
      platforms.push(new Platform(px + 90, py));
    } else {
      platforms.push(new Platform(px, py));
    }

    if (random() < 0.7) coins.push(new Coin(px + 20, py - 50));
    if (random() < 0.1) boosters.push(new Booster(px + 30, py - 60));
  }

  for (let i = 0; i < 300; i++) {
    stars.push({x: random(width), y: random(height * 3), r: random(1, 3)});
  }

  cameraY = -player.y + height / 2;
}

// ================= DRAW =================
function draw() {
  drawGradientBackground();
  drawStars();
  drawUFO();
  drawMeteors();

  if (gameOver) return drawGameOver();

  if (score >= level * 10) level++;

  player.targetVX = movingLeft ? -5 : movingRight ? 5 : 0;
  translate(0, cameraY);

  platforms.forEach(p => p.show());
  coins.forEach(c => {
    c.update();
    c.show();
    if (c.collect(player)) {
      score++;
      spawnParticles(c.x, c.y);
    }
  });

  boosters.forEach(b => {
    b.show();
    b.collect(player);
  });

  player.update();
  player.show();
  cameraY = lerp(cameraY, -player.y + height / 2, 0.1);

  if (player.y - cameraY > height + 200) gameOver = true;

  platforms.forEach(plat => {
    if (plat.y - cameraY > height) {
      plat.reset(-random(height));
      if (random() < 0.7) coins.push(new Coin(plat.x + 20, plat.y - 40));
    }
  });

  coins = coins.filter(c => !c.collected || c.alpha > 0);
  particles.forEach(p => p.update());
  particles = particles.filter(p => p.alpha > 0);
  particles.forEach(p => p.show());

  resetMatrix();
  drawHUD();
}

// ================= CLASS: Player =================
class Player {
  constructor() {
    this.x = width / 2;
    this.y = 0;
    this.w = 50;
    this.h = 70;
    this.vx = 0;
    this.vy = 0;
    this.targetVX = 0;
    this.gravity = 0.4;
    this.jumpForce = -12;
    this.onPlatform = false;
    this.angle = 0;
    this.spinSpeed = 0;
  }

  update() {
    if (falling) {
      this.angle += this.spinSpeed;
      this.vy += this.gravity * 1.5;
    } else {
      this.vy += this.gravity;
    }
    this.y += this.vy;
    this.vx = lerp(this.vx, this.targetVX, 0.2);
    this.x += this.vx;

    this.onPlatform = false;
    for (let plat of platforms) {
      if (!falling && this.vy >= 0 &&
          this.y + this.h >= plat.y && this.y + this.h <= plat.y + this.vy &&
          this.x + this.w > plat.x && this.x < plat.x + plat.w) {
        this.y = plat.y - this.h;
        this.vy = 0;
        this.onPlatform = true;
        plat.active = true;
        if (plat.hasTrap) {
          plat.tilted = true;
          falling = true;
          this.spinSpeed = 0.2;
        }
      }
    }

    if (this.x < -this.w) this.x = width;
    if (this.x > width) this.x = -this.w;
  }

  show() {
    push();
    translate(this.x + this.w / 2, this.y + this.h / 2);
    rotate(this.angle);
    imageMode(CENTER);
    drawingContext.shadowBlur = 5;
    drawingContext.shadowColor = "#00ffff";
    image(playerImg, 0, 0, this.w, this.h);
    pop();
  }

  jump() {
    if (this.onPlatform && !falling) this.vy = this.jumpForce;
  }
}

// ================= CLASS: Platform =================
class Platform {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 80;
    this.h = 20;
    this.active = false;
    this.hasTrap = random() < 0.2;
    this.tilted = false;
    this.moving = random() < 0.3;
    this.dir = random() < 0.5 ? -1 : 1;
    this.timer = 0;
    this.explodes = random() < 0.2;
  }

  update() {
    if (this.moving) {
      this.x += this.dir * 1.5;
      if (this.x < 0 || this.x + this.w > width) this.dir *= -1;
    }
  }

  show() {
    this.update();
    push();
    translate(this.x + this.w / 2, this.y + this.h / 2);
    if (this.tilted) rotate(radians(20));
    strokeWeight(0);
    fill(this.hasTrap ? "#ff4444" : this.active ? "#44ff88" : this.explodes ? "#ffaa00" : "#444");
    rectMode(CENTER);
    rect(0, 0, this.w, this.h, 12);
    pop();
  }

  reset(newY) {
    this.y = newY;
    this.x = random(width - this.w);
    this.active = false;
    this.hasTrap = random() < 0.2;
    this.tilted = false;
    this.explodes = random() < 0.2;
  }
}

// ================= CLASS: Coin =================
class Coin {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.r = 25;
    this.angle = 0;
    this.collected = false;
    this.alpha = 255;
    this.scale = 1;
  }

  update() {
    this.angle += 0.1;
    if (this.collected) {
      this.alpha -= 10;
      this.scale -= 0.05;
    }
  }

  show() {
    if (this.alpha <= 0) return;
    push();
    translate(this.x + this.r / 2, this.y + this.r / 2);
    rotate(this.angle);
    scale(this.scale);
    tint(255, this.alpha);
    imageMode(CENTER);
    image(coinImg, 0, 0, this.r, this.r);
    pop();
  }

  collect(player) {
    let d = dist(this.x + this.r / 2, this.y + this.r / 2, player.x + player.w / 2, player.y + player.h / 2);
    if (d < this.r && !this.collected) {
      this.collected = true;
      return true;
    }
    return false;
  }
}

// ================= CLASS: Booster =================
class Booster {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 30;
    this.h = 30;
    this.collected = false;
  }

  show() {
    if (this.collected) return;
    push();
    fill("#00ffff");
    ellipse(this.x, this.y, this.w, this.h);
    pop();
  }

  collect(player) {
    if (!this.collected &&
        player.x + player.w > this.x &&
        player.x < this.x + this.w &&
        player.y + player.h > this.y &&
        player.y < this.y + this.h) {
      this.collected = true;
      player.vy = -25;
    }
  }
}

// ================= PARTICLE =================
class Particle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = random(-1, 1);
    this.vy = random(-2, 0);
    this.alpha = 255;
    this.r = random(4, 8);
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= 5;
  }

  show() {
    noStroke();
    fill(255, 215, 0, this.alpha);
    ellipse(this.x, this.y, this.r);
  }
}

// ================= UFO =================
function drawUFO() {
  ufo.x += ufo.speed;
  if (ufo.x > width + 100) {
    ufo.x = -100;
    ufo.y = random(-cameraY + 100, -cameraY + height - 200);
  }

  push();
  translate(ufo.x, ufo.y);
  noStroke();
  fill(120, 255, 200);
  ellipse(0, 0, 60, 20);
  fill(80, 150, 255);
  ellipse(0, -5, 40, 20);
  fill(255, 255, 100, 100);
  triangle(-10, 10, 10, 10, 0, 40);
  pop();
}

// ================= STARS & METEORS =================
function drawStars() {
  push();
  noStroke();
  fill(255);
  for (let s of stars) {
    let starY = s.y + cameraY * 0.2;
    ellipse(s.x, starY % height, s.r);
  }
  pop();
}

function drawMeteors() {
  // Placeholder untuk efek meteor (bisa ditambahkan nanti)
}

// ================= MISC =================
function spawnParticles(x, y) {
  for (let i = 0; i < 5; i++) particles.push(new Particle(x + 12, y + 12));
}

function keyPressed() {
  if (key === 'a' || keyCode === LEFT_ARROW) movingLeft = true;
  if (key === 'd' || keyCode === RIGHT_ARROW) movingRight = true;
  if (key === 'w' || keyCode === 32) player.jump();
}

function keyReleased() {
  if (key === 'a' || keyCode === LEFT_ARROW) movingLeft = false;
  if (key === 'd' || keyCode === RIGHT_ARROW) movingRight = false;
}

function touchStarted() {
  if (player.onPlatform) player.jump();
  return false;
}

function drawGameOver() {
  resetMatrix();
  fill(255);
  textSize(42);
  textAlign(CENTER, CENTER);
  text("Game Over", width / 2, height / 2 - 40);
  textSize(24);
  text("Score: " + score, width / 2, height / 2);
}

function drawHUD() {
  fill(255);
  textSize(22);
  textAlign(LEFT, TOP);
  text(`Score: ${score}  Level: ${level}`, 15, 10);
}

function drawGradientBackground() {
  for (let y = 0; y < height; y++) {
    let inter = map(y, 0, height, 0, 1);
    let c = lerpColor(color(20, 20, 40), color(0, 0, 0), inter);
    stroke(c);
    line(0, y, width, y);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
