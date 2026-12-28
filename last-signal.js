const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const radarCanvas = document.getElementById("radarCanvas");
const radarCtx = radarCanvas.getContext("2d");

const TILE = 40;
const COLS = 24;
const ROWS = 15;

// # = 壁、. = 通路
const map = [
  "########################",
  "#......#...............#",
  "#......#..######..###..#",
  "#......#...........#...#",
  "###.####.########..#...#",
  "#........#......#..#...#",
  "#.########......#..#####",
  "#...............#......#",
  "#..######.###########..#",
  "#........#.............#",
  "######...#.##########..#",
  "#........#.............#",
  "#..###############.....#",
  "#......................#",
  "########################"
];

const player = { x: 2.5 * TILE, y: 2.5 * TILE, radius: 11, speed: 155 };
const enemies = [
  { x: 18.5 * TILE, y: 3.5 * TILE, speed: 47, phase: 0, radius: 10 },
  { x: 19.5 * TILE, y: 11.5 * TILE, speed: 39, phase: 2.2, radius: 10 }
];
const keys = {};
let battery = 100;
let health = 100;
let scanUntil = 0;
let lastTime = 0;
let gameOver = false;
// 音の発生状態
let noiseLevel = 0;
let noiseUntil = 0;
let noiseX = 0;
let noiseY = 0;
let noiseType = "";

// 足音を発生させる間隔
let nextFootstepTime = 0;

// 壁にぶつかった音の連続発生を防ぐ
let lastBumpNoiseTime = -1000;

// 音の優先順位
const noisePriority = {
  footstep: 1,
  collision: 2,
  radar: 3
};

// 音を発生させる
function emitNoise(level, duration, type) {
  const now = performance.now();

  // 優先順位の低い音で上書きしない
  if (
    now < noiseUntil &&
    noisePriority[type] < (noisePriority[noiseType] || 0)
  ) {
    return;
  }

  noiseLevel = level;
  noiseUntil = now + duration;
  noiseX = player.x;
  noiseY = player.y;
  noiseType = type;
}


const healthEl = document.getElementById("health");
const batteryEl = document.getElementById("battery");
const messageEl = document.getElementById("message");
const radarStatus = document.getElementById("radarStatus");

function isWallAt(x, y) {
  const col = Math.floor(x / TILE);
  const row = Math.floor(y / TILE);
  return row < 0 || row >= ROWS || col < 0 || col >= COLS || map[row][col] === "#";
}

function canMoveTo(x, y) {
  const r = player.radius;
  return !isWallAt(x - r, y - r) && !isWallAt(x + r, y - r) &&
         !isWallAt(x - r, y + r) && !isWallAt(x + r, y + r);
}

function movePlayer(dx, dy, dt, running) {
  const length = Math.hypot(dx, dy);
  if (!length) return;

  dx /= length;
  dy /= length;

  const speed = running ? 235 : player.speed;

  const nx = player.x + dx * speed * dt;
  const ny = player.y + dy * speed * dt;

  const canX = canMoveTo(nx, player.y);
  const canY = canMoveTo(player.x, ny);

  if (canX) player.x = nx;
  if (canY) player.y = ny;

  // 壁にぶつかったときの音
  if ((!canX || !canY) &&
      performance.now() - lastBumpNoiseTime > 700) {

   emitNoise(300, 900, "collision");
    lastBumpNoiseTime = performance.now();
  }
}
// 敵が指定位置に移動できるか判定
function canEnemyMoveTo(enemy, x, y) {
  const r = enemy.radius;

  return !isWallAt(x - r, y - r) &&
         !isWallAt(x + r, y - r) &&
         !isWallAt(x - r, y + r) &&
         !isWallAt(x + r, y + r);
}

// 敵の移動処理
function moveEnemy(enemy, dx, dy, dt) {
  const nx = enemy.x + dx * enemy.speed * dt;
  const ny = enemy.y + dy * enemy.speed * dt;

  let moved = false;

  if (canEnemyMoveTo(enemy, nx, enemy.y)) {
    enemy.x = nx;
    moved = true;
  }

  if (canEnemyMoveTo(enemy, enemy.x, ny)) {
    enemy.y = ny;
    moved = true;
  }

  return moved;
}

// 敵からプレイヤーが見えるか判定
function hasLineOfSight(enemy) {
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const distance = Math.hypot(dx, dy);

  const steps = Math.ceil(distance / 10);

  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = enemy.x + dx * t;
    const y = enemy.y + dy * t;

    if (isWallAt(x, y)) {
      return false;
    }
  }

  return true;
}
function startScan() {
  if (gameOver) return;
  if (battery < 12) {
    messageEl.textContent = "バッテリー不足。スキャンできない。";
    radarStatus.textContent = "LOW BATTERY";
    return;
  }
  battery -= 12;
emitNoise(420, 1800, "radar");
  scanUntil = performance.now() + 2200;
  messageEl.textContent = "レーダーに反応あり。赤い点の位置を確認しろ。";
  radarStatus.textContent = "SIGNAL DETECTED";
  updateStatus();
}

function updateStatus() {
  healthEl.textContent = `${Math.max(0, Math.round(health))}%`;
  batteryEl.textContent = `${Math.max(0, Math.round(battery))}%`;
}

function drawMap() {
  ctx.fillStyle = "#080e0a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * TILE, y = r * TILE;
      if (map[r][c] === "#") {
        ctx.fillStyle = "#26382a";
        ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = "#344b36";
        ctx.fillRect(x + 2, y + 2, TILE - 4, 4);
        ctx.fillStyle = "#17251a";
        ctx.fillRect(x + 3, y + 8, TILE - 6, TILE - 11);
      } else {
        ctx.fillStyle = (r + c) % 2 ? "#101b13" : "#0e1811";
        ctx.fillRect(x, y, TILE, TILE);
        ctx.strokeStyle = "#17281a";
        ctx.strokeRect(x, y, TILE, TILE);
      }
    }
  }
}

function drawPlayer() {
  // 小さなドット絵風の調査員
  ctx.fillStyle = "#050805";
  ctx.fillRect(player.x - 9, player.y - 8, 18, 20);
  ctx.fillStyle = "#d4c69a";
  ctx.fillRect(player.x - 6, player.y - 10, 12, 8);
  ctx.fillStyle = "#668c69";
  ctx.fillRect(player.x - 8, player.y - 2, 16, 13);
  ctx.fillStyle = "#b7f58e";
  ctx.fillRect(player.x - 3, player.y - 7, 3, 2);
}

function updateEnemies(dt, time) {
  for (const enemy of enemies) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy);

    // プレイヤーを直接発見したか
    const seesPlayer =
      distance < 185 && hasLineOfSight(enemy);

    // 音を感知できる距離にいるか
    const soundDistance = Math.hypot(
      noiseX - enemy.x,
      noiseY - enemy.y
    );

    const hearsNoise =
      time < noiseUntil &&
      soundDistance < noiseLevel;

    if (seesPlayer) {
      // プレイヤーを追跡
      const dirX = dx / Math.max(distance, 1);
      const dirY = dy / Math.max(distance, 1);

      moveEnemy(enemy, dirX, dirY, dt);

    } else if (hearsNoise) {
      // 音が発生した場所を調査
      const soundX = noiseX - enemy.x;
      const soundY = noiseY - enemy.y;
      const soundLength = Math.hypot(soundX, soundY);

      if (soundLength > 10) {
        moveEnemy(
          enemy,
          soundX / soundLength,
          soundY / soundLength,
          dt
        );
      }

    } else {
      // 通常巡回
      const moveX =
        Math.cos(time * 0.00035 + enemy.phase);

      const moveY =
        Math.sin(time * 0.00028 + enemy.phase);

      const moved = moveEnemy(
        enemy,
        moveX * 0.25,
        moveY * 0.25,
        dt
      );

      if (!moved) {
        enemy.phase += 1.5;
      }
    }

    // 接触判定
    const contactDistance = Math.hypot(
      player.x - enemy.x,
      player.y - enemy.y
    );

    if (contactDistance < 24) {
      health -= 18 * dt;
      messageEl.textContent =
        "警告：何かがすぐ近くにいる！";

      if (health <= 0) {
        health = 0;
        gameOver = true;
        messageEl.textContent =
          "生命反応が停止した。ミッション失敗。RESTARTで再挑戦。";
      }
    }
  }
}
function drawRadar(time) {
  const w = radarCanvas.width, h = radarCanvas.height;
  radarCtx.fillStyle = "#061009";
  radarCtx.fillRect(0, 0, w, h);
  radarCtx.strokeStyle = "#23472b";
  radarCtx.lineWidth = 1;
  for (let i = 1; i <= 3; i++) {
    radarCtx.beginPath();
    radarCtx.arc(w / 2, h / 2, i * 31, 0, Math.PI * 2);
    radarCtx.stroke();
  }
  radarCtx.beginPath();
  radarCtx.moveTo(w / 2, 8); radarCtx.lineTo(w / 2, h - 8);
  radarCtx.moveTo(8, h / 2); radarCtx.lineTo(w - 8, h / 2);
  radarCtx.stroke();

  radarCtx.fillStyle = "#a7f58b";
  radarCtx.fillRect(w / 2 - 3, h / 2 - 3, 6, 6);

  if (time < scanUntil) {
    const scale = 0.42;
    for (const enemy of enemies) {
      const ex = w / 2 + (enemy.x - player.x) * scale;
      const ey = h / 2 + (enemy.y - player.y) * scale;
      if (ex >= 5 && ex <= w - 5 && ey >= 5 && ey <= h - 5) {
        radarCtx.fillStyle = "#ff5555";
        radarCtx.beginPath();
        radarCtx.arc(ex, ey, 5, 0, Math.PI * 2);
        radarCtx.fill();
        radarCtx.fillStyle = "#ff555588";
        radarCtx.beginPath();
        radarCtx.arc(ex, ey, 10, 0, Math.PI * 2);
        radarCtx.fill();
      }
    }
    radarStatus.textContent = `SCAN ACTIVE ${Math.max(0, (scanUntil - time) / 1000).toFixed(1)}s`;
  } else {
    radarStatus.textContent = "E KEY : SCAN AREA";
  }
}
function drawNoiseEffect(time) {
  if (time >= noiseUntil) return;

  const strength = noiseLevel / 420;

  // 赤い画面演出
  const gradient = ctx.createRadialGradient(
    canvas.width / 2,
    canvas.height / 2,
    80,
    canvas.width / 2,
    canvas.height / 2,
    canvas.width * 0.7
  );

  gradient.addColorStop(0, "rgba(150, 0, 0, 0)");
  gradient.addColorStop(
    1,
    `rgba(180, 0, 0, ${0.25 * strength})`
  );

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}
function draw(time) {
  // 音による画面揺れ
  ctx.save();

  if (time < noiseUntil) {
    const strength = noiseLevel / 420;
    const shake = 2 + strength * 5;

    const offsetX = Math.sin(time * 0.045) * shake;
    const offsetY = Math.cos(time * 0.055) * shake;

    ctx.translate(offsetX, offsetY);
  }

  drawMap();
  drawPlayer();

  ctx.restore();

  // 赤い画面演出
  drawNoiseEffect(time);

  drawRadar(time);

  if (gameOver) {
    ctx.fillStyle = "#000b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ff6868";
    ctx.textAlign = "center";
    ctx.font = "30px monospace";
    ctx.fillText(
      "SIGNAL LOST",
      canvas.width / 2,
      canvas.height / 2
    );

    ctx.font = "15px monospace";
    ctx.fillStyle = "#c6d5c1";
    ctx.fillText(
      "PRESS RESTART MISSION",
      canvas.width / 2,
      canvas.height / 2 + 35
    );
  }
}

function loop(time) {
  const dt = Math.min((time - lastTime) / 1000 || 0, 0.04);
  lastTime = time;
  if (!gameOver) {
    let dx = 0, dy = 0;
    if (keys.w || keys.arrowup) dy -= 1;
    if (keys.s || keys.arrowdown) dy += 1;
    if (keys.a || keys.arrowleft) dx -= 1;
    if (keys.d || keys.arrowright) dx += 1;
    const running = keys.shift;

// 走っている間、一定間隔で足音を発生させる
if (running && (dx !== 0 || dy !== 0)) {

  if (time >= nextFootstepTime) {
    emitNoise(230, 500, "footstep");

    // 約0.42秒ごとに足音を発生
    nextFootstepTime = time + 420;
  }

} else {
  // 走るのをやめたら次の足音をリセット
  nextFootstepTime = time;
}

movePlayer(dx, dy, dt, running);
    updateEnemies(dt, time);
    updateStatus();
  }
  draw(time);
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  keys[key] = true;
  if (key === "e" && !event.repeat) startScan();
});
window.addEventListener("keyup", (event) => { keys[event.key.toLowerCase()] = false; });
window.addEventListener("blur", () => { for (const key in keys) keys[key] = false; });

document.getElementById("restartButton").addEventListener("click", () => {
  player.x = 2.5 * TILE; player.y = 2.5 * TILE;
  battery = 100; health = 100; scanUntil = 0; gameOver = false;
 noiseLevel = 0;
noiseUntil = 0;
noiseType = "";
nextFootstepTime = 0;
lastBumpNoiseTime = -1000;
  enemies[0].x = 18.5 * TILE;
enemies[0].y = 3.5 * TILE;
enemies[0].phase = 0;

enemies[1].x = 19.5 * TILE;
enemies[1].y = 11.5 * TILE;
enemies[1].phase = 2.2;
  messageEl.textContent = "通信が途絶えた施設に到着した。周囲を調査しよう。";
  updateStatus();
});

updateStatus();
requestAnimationFrame(loop);
