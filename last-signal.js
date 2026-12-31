
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const radarCanvas = document.getElementById("radarCanvas");
const radarCtx = radarCanvas.getContext("2d");

const TILE = 40;
const COLS = 29;
const ROWS = 23;

canvas.width = COLS * TILE;
canvas.height = ROWS * TILE;

// =====================================
// マップ作成
// =====================================

function createFacilityMap() {
  const grid = Array.from(
    { length: ROWS },
    () => Array(COLS).fill("#")
  );

  const rooms = [
    { x1: 1, x2: 8, y1: 1, y2: 6 },
    { x1: 10, x2: 18, y1: 1, y2: 6 },
    { x1: 20, x2: 27, y1: 1, y2: 6 },

    { x1: 1, x2: 8, y1: 8, y2: 14 },
    { x1: 10, x2: 18, y1: 8, y2: 14 },
    { x1: 20, x2: 27, y1: 8, y2: 14 },

    { x1: 1, x2: 8, y1: 16, y2: 21 },
    { x1: 10, x2: 18, y1: 16, y2: 21 },
    { x1: 20, x2: 27, y1: 16, y2: 21 }
  ];

  for (const room of rooms) {
    for (let y = room.y1; y <= room.y2; y++) {
      for (let x = room.x1; x <= room.x2; x++) {
        grid[y][x] = ".";
      }
    }
  }

  return grid.map(row => row.join(""));
}

function createSecondFloorMap() {
  const grid = Array.from(
    { length: ROWS },
    () => Array(COLS).fill("#")
  );

  for (let y = 6; y <= 16; y++) {
    for (let x = 9; x <= 19; x++) {
      grid[y][x] = ".";
    }
  }

  return grid.map(row => row.join(""));
}

const map = createFacilityMap();
const secondFloorMap = createSecondFloorMap();

// =====================================
// 部屋・カメラ管理
// =====================================

let currentRoomId = 1;

const roomAreas = [
  { id: 1, x1: 1, x2: 8, y1: 1, y2: 6 },
  { id: 2, x1: 10, x2: 18, y1: 1, y2: 6 },
  { id: 3, x1: 20, x2: 27, y1: 1, y2: 6 },

  { id: 4, x1: 1, x2: 8, y1: 8, y2: 14 },
  { id: 5, x1: 10, x2: 18, y1: 8, y2: 14 },
  { id: 6, x1: 20, x2: 27, y1: 8, y2: 14 },

  { id: 7, x1: 1, x2: 8, y1: 16, y2: 21 },
  { id: 8, x1: 10, x2: 18, y1: 16, y2: 21 },
  { id: 9, x1: 20, x2: 27, y1: 16, y2: 21 }
];

function updateCurrentRoom() {
  if (onSecondFloor) return;

  const col = Math.floor(player.x / TILE);
  const row = Math.floor(player.y / TILE);

  const room = roomAreas.find(area =>
    col >= area.x1 &&
    col <= area.x2 &&
    row >= area.y1 &&
    row <= area.y2
  );

  // ドアの通路にいる間は前の部屋を維持
  if (room) {
    currentRoomId = room.id;
  }
}

function getCameraView() {
  if (onSecondFloor) {
    return {
      x: 9,
      y: 6,
      width: 11,
      height: 11
    };
  }

  const column = (currentRoomId - 1) % 3;
  const row = Math.floor((currentRoomId - 1) / 3);

  return {
    x: column * 9,
    y: row * 7,
    width: 11,
    height: 9
  };
}

// =====================================
// 自動ドア
// =====================================

const doors = [];

for (const y of [4, 11, 18]) {
  doors.push(
    { x: 9, y, direction: "vertical", open: false },
    { x: 19, y, direction: "vertical", open: false }
  );
}

for (const x of [4, 14, 24]) {
  doors.push(
    { x, y: 7, direction: "horizontal", open: false },
    { x, y: 15, direction: "horizontal", open: false }
  );
}

const DOOR_SENSOR_RANGE = 155;

function getDoorAt(col, row) {
  return doors.find(door =>
    door.x === col && door.y === row
  );
}

function updateDoors() {
  if (onSecondFloor) return;

  for (const door of doors) {
    const doorX = (door.x + 0.5) * TILE;
    const doorY = (door.y + 0.5) * TILE;

    let someoneNearby =
      Math.hypot(
        player.x - doorX,
        player.y - doorY
      ) < DOOR_SENSOR_RANGE;

    if (!someoneNearby) {
      someoneNearby = enemies.some(enemy =>
        Math.hypot(
          enemy.x - doorX,
          enemy.y - doorY
        ) < DOOR_SENSOR_RANGE
      );
    }

    door.open = someoneNearby;
  }
}

function drawDoors() {
  for (const door of doors) {
    const x = door.x * TILE;
    const y = door.y * TILE;

    ctx.save();

    if (door.open) {
      ctx.fillStyle = "#0e1811";
      ctx.fillRect(x, y, TILE, TILE);

      ctx.strokeStyle = "#a7f58b";
      ctx.lineWidth = 2;

      if (door.direction === "vertical") {
        ctx.beginPath();
        ctx.moveTo(x + 5, y + 3);
        ctx.lineTo(x + 5, y + TILE - 3);
        ctx.moveTo(x + TILE - 5, y + 3);
        ctx.lineTo(x + TILE - 5, y + TILE - 3);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(x + 3, y + 5);
        ctx.lineTo(x + TILE - 3, y + 5);
        ctx.moveTo(x + 3, y + TILE - 5);
        ctx.lineTo(x + TILE - 3, y + TILE - 5);
        ctx.stroke();
      }

      ctx.fillStyle = "#a7f58b";
      ctx.font = "8px monospace";
      ctx.textAlign = "center";
      ctx.fillText("OPEN", x + TILE / 2, y + TILE / 2 + 3);
    } else {
      ctx.fillStyle = "#526653";
      ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);

      ctx.fillStyle = "#263b2b";
      ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 12);

      ctx.strokeStyle = "#a7f58b";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 5, y + 5, TILE - 10, TILE - 10);

      ctx.fillStyle = "#a7f58b";

      if (door.direction === "vertical") {
        ctx.fillRect(x + 18, y + 13, 4, 14);
      } else {
        ctx.fillRect(x + 13, y + 18, 14, 4);
      }
    }

    ctx.restore();
  }
}

// =====================================
// プレイヤー・敵
// =====================================

const player = {
  x: 2.5 * TILE,
  y: 2.5 * TILE,
  radius: 11,
  speed: 155
};

const enemies = [
  {
    x: 22.5 * TILE,
    y: 4.5 * TILE,
    speed: 88,
    phase: 0,
    radius: 10,
    lastKnownX: 0,
    lastKnownY: 0,
    alertUntil: 0
  },
  {
    x: 22.5 * TILE,
    y: 19.5 * TILE,
    speed: 78,
    phase: 2.2,
    radius: 10,
    lastKnownX: 0,
    lastKnownY: 0,
    alertUntil: 0
  }
];

const keys = {};

let battery = 100;
let health = 100;
let scanUntil = 0;
let lastTime = 0;
let gameOver = false;
let gameClear = false;
let onSecondFloor = false;

// =====================================
// スイッチ
// =====================================

const switches = [
  { room: 1, x: 6.5 * TILE, y: 4.5 * TILE, lit: false },
  { room: 2, x: 14.5 * TILE, y: 3.5 * TILE, lit: false },
  { room: 3, x: 24.5 * TILE, y: 3.5 * TILE, lit: false },
  { room: 4, x: 4.5 * TILE, y: 11.5 * TILE, lit: false },
  { room: 6, x: 24.5 * TILE, y: 11.5 * TILE, lit: false },
  { room: 7, x: 4.5 * TILE, y: 18.5 * TILE, lit: false },
  { room: 8, x: 14.5 * TILE, y: 18.5 * TILE, lit: false },
  { room: 9, x: 24.5 * TILE, y: 18.5 * TILE, lit: false }
];


// =====================================
// 部屋ごとのギミック
// =====================================


const roomGimmicks = [
  {
    room: 1,
    name: "MEMORY SWITCH",
    instruction: "番号の位置を記憶して、正しい順番で押せ。",
    steps: [
      {x:2.5,y:3.5},
      {x:3.5,y:3.5},
      {x:4.5,y:3.5},
      {x:5.5,y:3.5},
      {x:6.5,y:3.5}
    ],
    phase: "memorize",
    progress: 0,
    swapStartedAt: 0,
    complete: false
  },
  {
    room: 2,
    name: "PRESSURE PLATES",
    instruction: "正しい床タイルを順番に踏め。",
    progress: 0,
    route: [42, 35, 28, 29, 30, 23, 16],
    lastCell: null,
    complete: false
  },
{
  room: 3,
  name: "SECURITY TERMINAL",
  instruction: "端末の前でFキーを長押しして認証を解除しろ。",
  steps: [
    {x:24.5,y:2.5}
  ],
  progress: 0,
  holdProgress: 0,
  holdDuration: 3,
  complete: false
},
  {
    room: 4,
    name: "VALVES",
    instruction: "3つのバルブを順番に回せ。",
    steps: [
      {x:2.5,y:10},
      {x:4.5,y:9.5},
      {x:6.5,y:10}
    ],
    progress: 0,
    complete: false
  },
  {
    room: 6,
    name: "CARGO LOCK",
    instruction: "封鎖装置を順番に解除しろ。",
    steps: [
      {x:22.5,y:9.5},
      {x:24.5,y:9.5},
      {x:26,y:9.5}
    ],
    progress: 0,
    complete: false
  },
  {
    room: 7,
    name: "KEYPAD",
    instruction: "端末の暗証番号を入力しろ。",
    steps: [
      {x:2.5,y:17},
      {x:4.5,y:17},
      {x:6.5,y:17}
    ],
    progress: 0,
    complete: false
  },
  {
    room: 8,
    name: "LIGHT SEQUENCE",
    instruction: "ランプを決められた順番で点灯させろ。",
    steps: [
      {x:12.5,y:17},
      {x:14.5,y:17},
      {x:16.5,y:17}
    ],
    progress: 0,
    complete: false
  },
  {
    room: 9,
    name: "MAIN CONTROL",
    instruction: "最終制御装置を4段階で起動しろ。",
    steps: [
      {x:22,y:17},
      {x:23.5,y:17},
      {x:25,y:17},
      {x:26,y:18.5}
    ],
    progress: 0,
    complete: false
  }
];

// =====================================
// 部屋2：7×7床タイル
// =====================================

const ROOM2_GRID = {
  x: 430,
  y: 50,
  tileSize: 30,
  size: 7
};

function drawRoomTwoPuzzle(gimmick) {
  const grid = ROOM2_GRID;
  const visited = gimmick.route.slice(0, gimmick.progress);

  ctx.save();

  for (let row = 0; row < grid.size; row++) {
    for (let col = 0; col < grid.size; col++) {
      const index = row * grid.size + col;
      const x = grid.x + col * grid.tileSize;
      const y = grid.y + row * grid.tileSize;
      const activated = visited.includes(index);

      ctx.fillStyle = activated ? "#347d50" : "#18251b";
      ctx.fillRect(
        x + 1,
        y + 1,
        grid.tileSize - 2,
        grid.tileSize - 2
      );

      ctx.strokeStyle = activated ? "#a7f58b" : "#405344";
      ctx.lineWidth = 1;
      ctx.strokeRect(
        x + 1,
        y + 1,
        grid.tileSize - 2,
        grid.tileSize - 2
      );

      if (activated) {
        ctx.fillStyle = "#d8ffd0";
        ctx.beginPath();
        ctx.arc(
          x + grid.tileSize / 2,
          y + grid.tileSize / 2,
          4,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
  }

  ctx.font = "11px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = gimmick.complete ? "#a7f58b" : "#d7b65b";

  const label = gimmick.complete
    ? "PRESSURE PLATES : UNLOCKED"
    : `PRESSURE PLATES : ${gimmick.progress}/7`;

  ctx.fillText(
    label,
    grid.x + grid.tileSize * 3.5,
    grid.y - 12
  );

  ctx.restore();
}

// =====================================
// 部屋2：床タイルの判定
// =====================================

function updateRoomTwoPuzzle() {
  const gimmick = getRoomGimmick(2);

  if (!gimmick || gimmick.complete) return;
  if (currentRoomId !== 2) return;

  const grid = ROOM2_GRID;

  const col = Math.floor(
    (player.x - grid.x) / grid.tileSize
  );

  const row = Math.floor(
    (player.y - grid.y) / grid.tileSize
  );

  const inside =
    col >= 0 &&
    col < grid.size &&
    row >= 0 &&
    row < grid.size;

  if (!inside) {
    if (gimmick.progress > 0) {
      gimmick.progress = 0;
      messageEl.textContent =
        "床から外れた。すべてのタイルがリセットされた。";
    }

    gimmick.lastCell = null;
    return;
  }

  const cellIndex = row * grid.size + col;

  if (gimmick.lastCell === cellIndex) return;

  gimmick.lastCell = cellIndex;

  const expected = gimmick.route[gimmick.progress];

  if (cellIndex === expected) {
    gimmick.progress++;

    emitNoise(100, 250, "switch");

    if (gimmick.progress >= gimmick.route.length) {
      gimmick.complete = true;

      messageEl.textContent =
        "床の認証に成功。部屋2のスイッチが解除された。";
    } else {
      messageEl.textContent =
        `正解。床が点灯した。 (${gimmick.progress}/7)`;
    }
  } else {
    gimmick.progress = 0;

    messageEl.textContent =
      "不正解！床の色がすべて消えた。最初からやり直せ。";
  }
}
// =====================================
// 部屋3：端末の長押し認証
// =====================================

function updateRoomThreeHold(dt) {
  const gimmick = getRoomGimmick(3);

  if (!gimmick || gimmick.complete) return;

  const terminal = getGimmickStepPosition(gimmick, 0);
  const nearTerminal = distanceTo(terminal) < 58;

  // Fキーを押していない、または端末から離れた場合
  if (!keys.f || currentRoomId !== 3 || !nearTerminal) {
    if (gimmick.holdProgress > 0) {
      gimmick.holdProgress = 0;
    }
    return;
  }

  // 長押し時間を加算
  gimmick.holdProgress += dt;

  if (gimmick.holdProgress >= gimmick.holdDuration) {
    gimmick.holdProgress = gimmick.holdDuration;
    gimmick.complete = true;
    gimmick.progress = 1;

    emitNoise(180, 500, "switch");

    messageEl.textContent =
      "認証成功。部屋3のセキュリティが解除された。スイッチを操作できる。";

    updateStatus();
  }
}


function getRoomGimmick(roomId) {
  return roomGimmicks.find(item => item.room === roomId);
}

function getGimmickStepPosition(gimmick, index) {
  const step = gimmick.steps[index];
  return { x: step.x * TILE, y: step.y * TILE };
}

function drawRoomOneMemoryGimmick(gimmick) {
  const baseX = 2.5;
  const rowY = 3.5;
  const slotXs = [0, 1, 2, 3, 4].map(i => (baseX + i) * TILE);
  const swappedXs = [1, 0, 2, 4, 3].map(i => slotXs[i]);
  const now = Date.now();

  let animation = 1;

  if (gimmick.phase === "swapping") {
    animation = Math.min(
      1,
      (now - gimmick.swapStartedAt) / 750
    );

    if (animation >= 1) {
      gimmick.phase = "answer";
    }
  }

  // スイッチの表示
  for (let i = 0; i < 5; i++) {
    let x = slotXs[i];
    let y = rowY * TILE;

    if (gimmick.phase === "swapping") {
      const destination = swappedXs[i];
      const t = animation;

      x = slotXs[i] + (destination - slotXs[i]) * t;

      const direction = destination > slotXs[i] ? -1 : 1;

      if (destination !== slotXs[i]) {
        y += Math.sin(Math.PI * t) * 17 * direction;
      }
    } else if (gimmick.phase === "answer") {
      x = swappedXs[i];
    }

    ctx.save();

    ctx.fillStyle = gimmick.complete
      ? "#a7f58b"
      : (gimmick.phase === "memorize" ? "#d7b65b" : "#53675a");

    ctx.strokeStyle = "#b8c9ba";
    ctx.lineWidth = 2;

    ctx.fillRect(x - 14, y - 14, 28, 28);
    ctx.strokeRect(x - 14, y - 14, 28, 28);

    if (gimmick.phase === "memorize") {
      ctx.fillStyle = "#101710";
      ctx.font = "bold 15px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), x, y + 1);
    } else {
      ctx.fillStyle = "#a7f58b";
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // プレイヤーの現在位置に操作対象を表示
  if (
    currentRoomId === 1 &&
    !gimmick.complete &&
    gimmick.phase !== "swapping"
  ) {
    const targetX = player.x;
    const targetY = player.y;

    ctx.save();

    ctx.strokeStyle = "#a7f58b";
    ctx.lineWidth = 2;
    ctx.strokeRect(
      targetX - 13,
      targetY - 13,
      26,
      26
    );

    ctx.fillStyle = "#a7f58b";
    ctx.font = "11px monospace";
    ctx.textAlign = "center";

    if (gimmick.phase === "memorize") {
      ctx.fillText("F : START", targetX, targetY - 22);
    } else {
      ctx.fillText("F : SELECT", targetX, targetY - 22);
    }

    ctx.restore();
  }

  // 説明表示
  if (gimmick.phase === "memorize") {
    drawPrompt("3 : START", slotXs[2], rowY * TILE - 32);
  } else if (gimmick.phase === "swapping") {
    drawPrompt("ROTATING...", slotXs[2], rowY * TILE - 32);
  } else if (!gimmick.complete) {
    drawPrompt(
      `MEMORY ${gimmick.progress}/4`,
      slotXs[2],
      rowY * TILE - 32
    );
  } else {
    drawPrompt("UNLOCKED", slotXs[2], rowY * TILE - 32);
  }
}

function drawGimmicks() {
  for (const gimmick of roomGimmicks) {

    // 部屋1：記憶スイッチ
    if (gimmick.room === 1) {
      drawRoomOneMemoryGimmick(gimmick);
      continue;
    }

    // 部屋2：7×7床タイル
    if (gimmick.room === 2) {
      drawRoomTwoPuzzle(gimmick);
      continue;
    }
// 部屋3：長押し認証端末
if (gimmick.room === 3) {
  const step = gimmick.steps[0];
  const x = step.x * TILE;
  const y = step.y * TILE;

  const ratio = Math.min(
    1,
    gimmick.holdProgress / gimmick.holdDuration
  );

  ctx.save();

  // 端末本体
  ctx.fillStyle = gimmick.complete ? "#a7f58b" : "#263b30";
  ctx.fillRect(x - 16, y - 16, 32, 32);

  ctx.strokeStyle = gimmick.complete ? "#d8ffd0" : "#a7f58b";
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 16, y - 16, 32, 32);

  // 端末の画面
  ctx.fillStyle = gimmick.complete ? "#17301b" : "#0b1510";
  ctx.fillRect(x - 10, y - 10, 20, 20);

  ctx.fillStyle = gimmick.complete ? "#a7f58b" : "#d7b65b";
  ctx.font = "bold 11px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillText(
    gimmick.complete ? "OK" : "SEC",
    x,
    y
  );

  // 解除ゲージ
  if (!gimmick.complete && distanceTo({x, y}) < 58) {
    const barWidth = 90;
    const barHeight = 9;
    const barX = x - barWidth / 2;
    const barY = y - 35;

    ctx.fillStyle = "#101710";
    ctx.fillRect(barX, barY, barWidth, barHeight);

    ctx.fillStyle = "#a7f58b";
    ctx.fillRect(
      barX,
      barY,
      barWidth * ratio,
      barHeight
    );

    ctx.strokeStyle = "#a7f58b";
    ctx.strokeRect(barX, barY, barWidth, barHeight);

    drawPrompt(
      `HOLD F : ${Math.floor(ratio * 100)}%`,
      x,
      y - 51
    );
  }

  if (gimmick.complete) {
    drawPrompt("AUTHENTICATED", x, y - 29);
  }

  ctx.restore();
  continue;
}
    // その他の部屋
    gimmick.steps.forEach((step, index) => {
      const x = step.x * TILE;
      const y = step.y * TILE;

      const activated =
        gimmick.complete || index < gimmick.progress;

      const current =
        !gimmick.complete && index === gimmick.progress;

      ctx.save();

      ctx.fillStyle = activated
        ? "#a7f58b"
        : (current ? "#d7b65b" : "#35463a");

      ctx.strokeStyle = activated
        ? "#d8ffd0"
        : (current ? "#e8d18b" : "#718174");

      ctx.lineWidth = 2;

      if (gimmick.room === 4) {
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x - 7, y);
        ctx.lineTo(x + 7, y);
        ctx.moveTo(x, y - 7);
        ctx.lineTo(x, y + 7);
        ctx.stroke();

      } else if (gimmick.room === 7) {
        ctx.fillRect(x - 9, y - 11, 18, 22);
        ctx.strokeRect(x - 9, y - 11, 18, 22);

        ctx.fillStyle = activated ? "#102014" : "#a7f58b";
        ctx.fillRect(x - 5, y - 5, 10, 4);

      } else {
        ctx.fillRect(x - 10, y - 10, 20, 20);
        ctx.strokeRect(x - 10, y - 10, 20, 20);

        ctx.fillStyle = activated ? "#17301b" : "#a7f58b";
        ctx.fillRect(x - 4, y - 4, 8, 8);
      }

      if (current && distanceTo({x, y}) < 58) {
        drawPrompt(
          `F : ${index + 1}/${gimmick.steps.length}`,
          x,
          y - 24
        );
      }

      ctx.restore();
    });

    if (
      gimmick.room === currentRoomId &&
      !gimmick.complete
    ) {
      ctx.save();
      ctx.font = "9px monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "#d7b65b";

      const first = getGimmickStepPosition(gimmick, 0);

      ctx.fillText(
        gimmick.name,
        first.x,
        first.y - 27
      );

      ctx.restore();
    }
  }
}


const stairs = {
  x: 14.5 * TILE,
  y: 11.5 * TILE
};

const upstairsExit = {
  x: 14.5 * TILE,
  y: 7.5 * TILE
};

// =====================================
// 音の発生状態
// =====================================

let noiseLevel = 0;
let noiseUntil = 0;
let noiseX = 0;
let noiseY = 0;
let noiseType = "";
let nextFootstepTime = 0;
let lastBumpNoiseTime = -1000;

// 敵の接近を知らせる演出・音
let threatAudioContext = null;
let lastThreatSoundTime = 0;
let lastThreatLevel = 0;
let hitShakeUntil = 0;
let lastDamageShakeTime = -1000;

const noisePriority = {
  footstep: 1,
  collision: 2,
  switch: 2,
  radar: 3
};

// =====================================
// HTML要素
// =====================================

const healthEl = document.getElementById("health");
const batteryEl = document.getElementById("battery");
const messageEl = document.getElementById("message");
const radarStatus = document.getElementById("radarStatus");
const switchStatusEl = document.getElementById("switchStatus");

// =====================================
// 共通処理
// =====================================

function currentMap() {
  return onSecondFloor ? secondFloorMap : map;
}

function isWallAt(x, y) {
  const col = Math.floor(x / TILE);
  const row = Math.floor(y / TILE);
  const activeMap = currentMap();

  if (
    row < 0 || row >= ROWS ||
    col < 0 || col >= COLS
  ) {
    return true;
  }

  if (!onSecondFloor) {
    const door = getDoorAt(col, row);

    if (door) {
      return !door.open;
    }
  }

  return activeMap[row][col] === "#";
}

function canMoveTo(x, y) {
  const r = player.radius;

  return (
    !isWallAt(x - r, y - r) &&
    !isWallAt(x + r, y - r) &&
    !isWallAt(x - r, y + r) &&
    !isWallAt(x + r, y + r)
  );
}

function canEnemyMoveTo(enemy, x, y) {
  const r = enemy.radius;

  return (
    !isWallAt(x - r, y - r) &&
    !isWallAt(x + r, y - r) &&
    !isWallAt(x - r, y + r) &&
    !isWallAt(x + r, y + r)
  );
}

function emitNoise(level, duration, type) {
  const now = performance.now();

  if (
    now < noiseUntil &&
    (noisePriority[type] || 0) <
    (noisePriority[noiseType] || 0)
  ) {
    return;
  }

  noiseLevel = level;
  noiseUntil = now + duration;
  noiseX = player.x;
  noiseY = player.y;
  noiseType = type;
}

function distanceTo(target) {
  return Math.hypot(
    player.x - target.x,
    player.y - target.y
  );
}

function allSwitchesLit() {
  return switches.every(item => item.lit);
}

// =====================================
// プレイヤー移動
// =====================================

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

  if (
    (!canX || !canY) &&
    performance.now() - lastBumpNoiseTime > 700
  ) {
    emitNoise(300, 900, "collision");
    lastBumpNoiseTime = performance.now();
  }
}

// =====================================
// 敵移動・索敵
// =====================================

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

function hasLineOfSight(enemy) {
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const distance = Math.hypot(dx, dy);
  const steps = Math.ceil(distance / 10);

  for (let i = 1; i < steps; i++) {
    const t = i / steps;

    if (
      isWallAt(
        enemy.x + dx * t,
        enemy.y + dy * t
      )
    ) {
      return false;
    }
  }

  return true;
}

function updateEnemies(dt, time) {
  for (const enemy of enemies) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy);

    // 視界を広げ、プレイヤーを見つけたら追跡を開始
    const seesPlayer =
      distance < 400 && hasLineOfSight(enemy);

    const soundDistance = Math.hypot(
      noiseX - enemy.x,
      noiseY - enemy.y
    );

    const hearsNoise =
      time < noiseUntil &&
      soundDistance < Math.max(noiseLevel, 700);

    if (seesPlayer) {
      enemy.lastKnownX = player.x;
      enemy.lastKnownY = player.y;
      enemy.alertUntil = time + 5500;
    } else if (hearsNoise) {
      enemy.lastKnownX = noiseX;
      enemy.lastKnownY = noiseY;
      enemy.alertUntil = time + 4500;
    }

    // 一度気づくと、最後に確認した場所まで追いかける
    if (time < enemy.alertUntil) {
      const targetX = enemy.lastKnownX;
      const targetY = enemy.lastKnownY;
      const targetDX = targetX - enemy.x;
      const targetDY = targetY - enemy.y;
      const targetLength = Math.hypot(targetDX, targetDY);

      if (targetLength > 12) {
        moveEnemy(
          enemy,
          targetDX / targetLength,
          targetDY / targetLength,
          dt
        );
      }
    } else {
      // 未発見時も部屋の中を巡回する
      const moveX = Math.cos(
        time * 0.00035 + enemy.phase
      );

      const moveY = Math.sin(
        time * 0.00028 + enemy.phase
      );

      const moved = moveEnemy(
        enemy,
        moveX * 0.25,
        moveY * 0.25,
        dt
      );

      if (!moved) enemy.phase += 1.5;
    }

    const contactDistance = Math.hypot(
      player.x - enemy.x,
      player.y - enemy.y
    );

    if (contactDistance < 28) {
      health -= 35 * dt;
      messageEl.textContent =
        "警告：敵がすぐ近くにいる！離れろ！";

      // ダメージを受けた瞬間だけ短く画面を揺らす
      if (time - lastDamageShakeTime >= 500) {
        hitShakeUntil = time + 180;
        lastDamageShakeTime = time;
      }

      if (health <= 0) {
        health = 0;
        gameOver = true;
        messageEl.textContent =
          "生命反応が停止した。ミッション失敗。RESTARTで再挑戦。";
      }
    }
  }
}

// =====================================
// 敵の接近警告・効果音
// =====================================

function getNearestEnemyDistance() {
  if (onSecondFloor || enemies.length === 0) {
    return Infinity;
  }

  return Math.min(
    ...enemies.map(enemy =>
      Math.hypot(player.x - enemy.x, player.y - enemy.y)
    )
  );
}

function unlockThreatAudio() {
  const AudioContextClass =
    window.AudioContext || window.webkitAudioContext;

  if (!AudioContextClass || threatAudioContext) return;

  try {
    threatAudioContext = new AudioContextClass();
  } catch (error) {
    threatAudioContext = null;
  }
}

function playThreatSound(distance, time) {
  if (!threatAudioContext || distance > 330) return;
  if (time - lastThreatSoundTime < 850) return;

  lastThreatSoundTime = time;

  if (threatAudioContext.state === "suspended") {
    threatAudioContext.resume();
  }

  const oscillator = threatAudioContext.createOscillator();
  const gain = threatAudioContext.createGain();

  const danger = Math.max(0, 1 - distance / 330);
  oscillator.type = "sawtooth";
  oscillator.frequency.value = 75 + danger * 95;

  gain.gain.setValueAtTime(0.0001, threatAudioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.035 + danger * 0.045,
    threatAudioContext.currentTime + 0.035
  );
  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    threatAudioContext.currentTime + 0.22
  );

  oscillator.connect(gain);
  gain.connect(threatAudioContext.destination);
  oscillator.start();
  oscillator.stop(threatAudioContext.currentTime + 0.23);
}

function updateThreatFeedback(time) {
  const distance = getNearestEnemyDistance();
  let level = 0;

  if (distance < 105) {
    level = 3;
  } else if (distance < 220) {
    level = 2;
  } else if (distance < 360) {
    level = 1;
  }

  if (level !== lastThreatLevel) {
    lastThreatLevel = level;

    if (level === 3) {
      messageEl.textContent = "警告：敵が至近距離にいる！逃げろ！";
    } else if (level === 2) {
      messageEl.textContent = "警告：未確認反応が接近中。";
    } else if (level === 1) {
      messageEl.textContent = "未確認反応を検知。周囲を警戒しろ。";
    }
  }

  if (level > 0) {
    playThreatSound(distance, time);
  }
}

function drawThreatEffect(time, distance) {
  if (distance > 360 || onSecondFloor) return;

  const danger = Math.max(0, 1 - distance / 360);
  const pulse = 0.75 + Math.sin(time * 0.012) * 0.25;
  const alpha = danger * 0.34 * pulse;

  const gradient = ctx.createRadialGradient(
    canvas.width / 2,
    canvas.height / 2,
    canvas.height * 0.12,
    canvas.width / 2,
    canvas.height / 2,
    canvas.width * 0.72
  );

  gradient.addColorStop(0, "rgba(120,0,0,0)");
  gradient.addColorStop(1, `rgba(190,0,0,${alpha})`);

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

}

// =====================================
// レーダー
// =====================================

function startScan() {
  if (gameOver || gameClear || onSecondFloor) return;

  if (battery < 12) {
    messageEl.textContent =
      "バッテリー不足。スキャンできない。";

    radarStatus.textContent = "LOW BATTERY";
    return;
  }

  battery -= 12;

  emitNoise(420, 1800, "radar");

  scanUntil = performance.now() + 2200;

  messageEl.textContent =
    "レーダーに反応あり。赤い点の位置を確認しろ。";

  radarStatus.textContent = "SIGNAL DETECTED";

  updateStatus();
}

function getRoomIdAtPosition(x, y) {
  const col = Math.floor(x / TILE);
  const row = Math.floor(y / TILE);
  const room = roomAreas.find(area =>
    col >= area.x1 && col <= area.x2 &&
    row >= area.y1 && row <= area.y2
  );
  return room ? room.id : null;
}

function getRadarRoomPoint(roomId, worldX, worldY) {
  const margin = 18;
  const gap = 5;
  const cellW = (radarCanvas.width - margin * 2 - gap * 2) / 3;
  const cellH = (radarCanvas.height - margin * 2 - gap * 2) / 3;
  const col = (roomId - 1) % 3;
  const row = Math.floor((roomId - 1) / 3);
  const area = roomAreas[roomId - 1];

  const left = margin + col * (cellW + gap);
  const top = margin + row * (cellH + gap);
  const nx = Math.max(0.12, Math.min(0.88,
    (worldX / TILE - area.x1) / Math.max(1, area.x2 - area.x1)));
  const ny = Math.max(0.12, Math.min(0.88,
    (worldY / TILE - area.y1) / Math.max(1, area.y2 - area.y1)));

  return {
    x: left + nx * cellW,
    y: top + ny * cellH,
    left, top, cellW, cellH
  };
}

function drawRadar(time) {
  const w = radarCanvas.width;
  const h = radarCanvas.height;
  radarCtx.clearRect(0, 0, w, h);
  radarCtx.fillStyle = "#061009";
  radarCtx.fillRect(0, 0, w, h);

  radarCtx.font = "9px monospace";
  radarCtx.textAlign = "center";

  // 3×3の施設レイアウト
  for (const area of roomAreas) {
    const col = (area.id - 1) % 3;
    const row = Math.floor((area.id - 1) / 3);
    const margin = 18;
    const gap = 5;
    const cellW = (w - margin * 2 - gap * 2) / 3;
    const cellH = (h - margin * 2 - gap * 2) / 3;
    const x = margin + col * (cellW + gap);
    const y = margin + row * (cellH + gap);
    const isCurrent = !onSecondFloor && area.id === currentRoomId;
    const puzzle = getRoomGimmick(area.id);
    const roomSwitch = switches.find(item => item.room === area.id);

    radarCtx.fillStyle = isCurrent ? "#244b30" : "#122219";
    radarCtx.fillRect(x, y, cellW, cellH);
    radarCtx.strokeStyle = isCurrent ? "#a7f58b" : "#42634a";
    radarCtx.lineWidth = isCurrent ? 2 : 1;
    radarCtx.strokeRect(x, y, cellW, cellH);

    radarCtx.fillStyle = isCurrent ? "#d8ffd0" : "#9ab49b";
    radarCtx.fillText(String(area.id), x + 9, y + 12);

    if (roomSwitch && roomSwitch.lit) {
      radarCtx.fillStyle = "#a7f58b";
      radarCtx.fillText("ON", x + cellW - 12, y + 12);
    } else if (puzzle && puzzle.complete) {
      radarCtx.fillStyle = "#d7b65b";
      radarCtx.fillText("READY", x + cellW / 2, y + cellH - 5);
    }

    if (area.id === 5) {
      radarCtx.fillStyle = "#d7b65b";
      radarCtx.fillText("STAIR", x + cellW / 2, y + cellH - 5);
    }
  }

  // 部屋間の扉を表示
  radarCtx.strokeStyle = "#78917b";
  radarCtx.lineWidth = 3;
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      const x1 = 18 + col * ((w - 36 - 10) / 3 + 5) + (w - 36 - 10) / 3;
      const y = 18 + row * ((h - 36 - 10) / 3 + 5) + (h - 36 - 10) / 6;
      radarCtx.beginPath();
      radarCtx.moveTo(x1, y);
      radarCtx.lineTo(x1 + 5, y);
      radarCtx.stroke();
    }
  }
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const x = 18 + col * ((w - 36 - 10) / 3 + 5) + (w - 36 - 10) / 6;
      const y1 = 18 + row * ((h - 36 - 10) / 3 + 5) + (h - 36 - 10) / 3;
      radarCtx.beginPath();
      radarCtx.moveTo(x, y1);
      radarCtx.lineTo(x, y1 + 5);
      radarCtx.stroke();
    }
  }

  // プレイヤー位置
  if (!onSecondFloor) {
    const playerRoom = getRoomIdAtPosition(player.x, player.y);
    if (playerRoom) {
      const pos = getRadarRoomPoint(playerRoom, player.x, player.y);
      radarCtx.fillStyle = "#a7f58b";
      radarCtx.beginPath();
      radarCtx.arc(pos.x, pos.y, 4, 0, Math.PI * 2);
      radarCtx.fill();
      radarCtx.strokeStyle = "#e2ffdc";
      radarCtx.lineWidth = 1;
      radarCtx.stroke();
    }
  } else {
    radarCtx.fillStyle = "#a7f58b";
    radarCtx.fillText("2F", w / 2, h / 2);
  }

  // スキャン中は敵のいる部屋と部屋内のおおよその位置を表示
  if (!onSecondFloor && time < scanUntil) {
    for (const enemy of enemies) {
      const enemyRoom = getRoomIdAtPosition(enemy.x, enemy.y);
      if (!enemyRoom) continue;
      const pos = getRadarRoomPoint(enemyRoom, enemy.x, enemy.y);
      const pulse = 0.55 + Math.sin(time * 0.018) * 0.45;

      radarCtx.globalAlpha = pulse;
      radarCtx.fillStyle = "#ff3333";
      radarCtx.beginPath();
      radarCtx.arc(pos.x, pos.y, 5, 0, Math.PI * 2);
      radarCtx.fill();

      radarCtx.strokeStyle = "#ff7777";
      radarCtx.lineWidth = 1.5;
      radarCtx.beginPath();
      radarCtx.arc(pos.x, pos.y, 8 + (1 - pulse) * 4, 0, Math.PI * 2);
      radarCtx.stroke();
      radarCtx.globalAlpha = 1;
    }
    radarStatus.textContent =
      `SCAN ACTIVE ${Math.max(0, (scanUntil - time) / 1000).toFixed(1)}s`;
  } else {
    radarStatus.textContent =
      onSecondFloor ? "SECOND FLOOR" : "E KEY : SCAN AREA";
  }
}

// =====================================
// ステータス・操作
// =====================================

function updateStatus() {
  healthEl.textContent =
    `${Math.max(0, Math.round(health))}%`;

  batteryEl.textContent =
    `${Math.max(0, Math.round(battery))}%`;

  if (switchStatusEl) {
    const litCount =
      switches.filter(item => item.lit).length;

    switchStatusEl.textContent =
      `${litCount} / 8`;
  }
}

function interact() {
  if (gameOver || gameClear) return;

  // 2階では出口を操作
  if (onSecondFloor) {
    if (distanceTo(upstairsExit) < 52) {
      gameClear = true;
      messageEl.textContent =
        "施設からの脱出に成功した。MISSION COMPLETE。";
    } else {
      messageEl.textContent = "出口の近くでFキーを押せ。";
    }
    return;
  }

  // 部屋1：番号を記憶して左右のペアを入れ替えるギミック
 // 部屋1：現在立っている位置でスイッチを操作
const gimmick = getRoomGimmick(currentRoomId);

if (gimmick && gimmick.room === 1 && !gimmick.complete) {

  if (gimmick.phase === "swapping") {
    messageEl.textContent = "スイッチが回転している……";
    return;
  }

  // 最初は中央の3番を押す
  if (gimmick.phase === "memorize") {
    gimmick.phase = "swapping";
    gimmick.swapStartedAt = Date.now();

    emitNoise(180, 500, "switch");

    messageEl.textContent =
      "起動した。左右のスイッチが回転する！";

    return;
  }

  // 回転後は正しい順番で操作
  if (gimmick.phase === "answer") {
    const answerOrder = [1, 0, 4, 3];

    const pressedIndex = gimmick.progress;

    gimmick.progress++;

    emitNoise(120, 350, "switch");

    if (gimmick.progress >= answerOrder.length) {
      gimmick.complete = true;

      messageEl.textContent =
        "記憶スイッチ解除。部屋1のスイッチを操作できる。";
    } else {
      messageEl.textContent =
        `操作を記録した。 (${gimmick.progress}/4)`;
    }

    updateStatus();
    return;
  }
}

  // 現在の部屋の通常ギミックを先に操作する
  
  // 部屋2：床タイルのギミック
  if (gimmick && gimmick.room === 2 && !gimmick.complete) {
    messageEl.textContent =
      "Fキーは不要だ。正しい床タイルを順番に踏め。";
    return;
  }

  if (gimmick && !gimmick.complete) {
    const step = gimmick.steps[gimmick.progress];
    const target = { x: step.x * TILE, y: step.y * TILE };

    if (distanceTo(target) < 58) {
      gimmick.progress++;
      emitNoise(180, 500, "switch");

      if (gimmick.progress >= gimmick.steps.length) {
        gimmick.complete = true;
        messageEl.textContent =
          `部屋${gimmick.room}の${gimmick.name}を解除した。スイッチを操作できる。`;
      } else {
        messageEl.textContent =
          `${gimmick.instruction} (${gimmick.progress}/${gimmick.steps.length})`;
      }
      updateStatus();
      return;
    }

    // ギミック未解除中はスイッチを押せない
    const lockedSwitch = switches.find(
      item => item.room === currentRoomId && !item.lit && distanceTo(item) < 55
    );
    if (lockedSwitch) {
      messageEl.textContent = "スイッチはロックされている。先に部屋のギミックを解除しろ。";
      return;
    }
  }

  // ギミック解除済みのスイッチ
  const nearbySwitch = switches.find(
    item => !item.lit && distanceTo(item) < 48
  );

  if (nearbySwitch) {
    const roomPuzzle = getRoomGimmick(nearbySwitch.room);
    if (roomPuzzle && !roomPuzzle.complete) {
      messageEl.textContent = "スイッチはロックされている。先にギミックを解除しろ。";
      return;
    }

    nearbySwitch.lit = true;
    emitNoise(180, 500, "switch");
    messageEl.textContent =
      `部屋${nearbySwitch.room}のスイッチが点灯した。`;

    if (allSwitchesLit()) {
      messageEl.textContent =
        "全スイッチ点灯。部屋5の階段が起動した。";
    }
    updateStatus();
    return;
  }

  // 部屋5の階段
  if (distanceTo(stairs) < 55) {
    if (!allSwitchesLit()) {
      const remaining =
        8 - switches.filter(item => item.lit).length;
      messageEl.textContent =
        `階段は停止している。残り${remaining}個のスイッチを点灯させろ。`;
      return;
    }

    onSecondFloor = true;
    player.x = 14.5 * TILE;
    player.y = 14.5 * TILE;
    scanUntil = 0;
    messageEl.textContent = "2階に到着した。出口を探せ。";
    return;
  }

  messageEl.textContent = "操作できるものが近くにない。";
}

// =====================================
// マップ描画
// =====================================

function drawMap() {
  const activeMap = currentMap();

  ctx.fillStyle = "#080e0a";
  ctx.fillRect(
    0,
    0,
    canvas.width,
    canvas.height
  );

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * TILE;
      const y = r * TILE;

      if (activeMap[r][c] === "#") {
        ctx.fillStyle = "#26382a";
        ctx.fillRect(x, y, TILE, TILE);

        ctx.fillStyle = "#344b36";
        ctx.fillRect(
          x + 2,
          y + 2,
          TILE - 4,
          4
        );

        ctx.fillStyle = "#17251a";
        ctx.fillRect(
          x + 3,
          y + 8,
          TILE - 6,
          TILE - 11
        );
      } else {
        ctx.fillStyle =
          (r + c) % 2
            ? "#101b13"
            : "#0e1811";

        ctx.fillRect(x, y, TILE, TILE);

        ctx.strokeStyle = "#17281a";
        ctx.strokeRect(x, y, TILE, TILE);
      }
    }
  }

  if (!onSecondFloor) {
    drawRoomLabels();
    drawGimmicks();
    drawSwitches();
    drawStairs();
    drawDoors();
  } else {
    drawUpstairsExit();
  }
}

function drawRoomLabels() {
  const labels = [
    { n: "ROOM 1", x: 4.5, y: 1.65 },
    { n: "ROOM 2", x: 14.5, y: 1.65 },
    { n: "ROOM 3", x: 24.5, y: 1.65 },

    { n: "ROOM 4", x: 4.5, y: 8.65 },
    { n: "ROOM 5", x: 14.5, y: 8.65 },
    { n: "ROOM 6", x: 24.5, y: 8.65 },

    { n: "ROOM 7", x: 4.5, y: 16.65 },
    { n: "ROOM 8", x: 14.5, y: 16.65 },
    { n: "ROOM 9", x: 24.5, y: 16.65 }
  ];

  ctx.save();
  ctx.font = "10px monospace";
  ctx.textAlign = "center";
  ctx.fillStyle = "#536d57";

  for (const label of labels) {
    ctx.fillText(
      label.n,
      label.x * TILE,
      label.y * TILE
    );
  }

  ctx.restore();
}

// =====================================
// スイッチ描画
// =====================================

function drawSwitches() {
  for (const item of switches) {
    const x = item.x;
    const y = item.y;

    const puzzle = getRoomGimmick(item.room);
    const unlocked = !puzzle || puzzle.complete;
    ctx.fillStyle =
      item.lit ? "#a7f58b" : (unlocked ? "#4b2929" : "#252b27");

    ctx.fillRect(
      x - 9,
      y - 9,
      18,
      18
    );

    ctx.strokeStyle =
      item.lit ? "#d5ffc4" : (unlocked ? "#a65353" : "#68746a");

    ctx.lineWidth = 2;

    ctx.strokeRect(
      x - 9,
      y - 9,
      18,
      18
    );

    ctx.fillStyle =
      item.lit ? "#eaffdf" : (unlocked ? "#ff6868" : "#778078");

    ctx.fillRect(
      x - 3,
      y - 3,
      6,
      6
    );

    if (distanceTo(item) < 48 && !item.lit) {
      drawPrompt(
        unlocked ? `F : SWITCH ${item.room}` : "LOCKED",
        x,
        y - 25
      );
    }
  }
}

// =====================================
// 階段・出口
// =====================================

function drawStairs() {
  const unlocked = allSwitchesLit();
  const x = stairs.x;
  const y = stairs.y;

  ctx.fillStyle =
    unlocked ? "#263d25" : "#292b22";

  ctx.fillRect(
    x - 25,
    y - 22,
    50,
    44
  );

  ctx.strokeStyle =
    unlocked ? "#a7f58b" : "#687064";

  ctx.lineWidth = 2;

  ctx.strokeRect(
    x - 25,
    y - 22,
    50,
    44
  );

  for (let i = 0; i < 4; i++) {
    ctx.fillStyle =
      unlocked ? "#a7f58b" : "#687064";

    ctx.fillRect(
      x - 16 + i * 9,
      y - 12 + i * 7,
      25 - i * 3,
      4
    );
  }

  ctx.fillStyle =
    unlocked ? "#d9ffd0" : "#aab2a6";

  ctx.font = "11px monospace";
  ctx.textAlign = "center";

  ctx.fillText(
    "STAIRS",
    x,
    y - 31
  );

  if (distanceTo(stairs) < 55) {
    drawPrompt(
      unlocked
        ? "F : GO UPSTAIRS"
        : "STAIRS LOCKED",
      x,
      y + 42
    );
  }
}

function drawUpstairsExit() {
  const x = upstairsExit.x;
  const y = upstairsExit.y;

  ctx.fillStyle = "#16251a";

  ctx.fillRect(
    x - 24,
    y - 20,
    48,
    40
  );

  ctx.strokeStyle = "#a7f58b";
  ctx.lineWidth = 2;

  ctx.strokeRect(
    x - 24,
    y - 20,
    48,
    40
  );

  ctx.fillStyle = "#a7f58b";

  ctx.fillRect(
    x - 3,
    y - 4,
    6,
    8
  );

  ctx.textAlign = "center";
  ctx.font = "12px monospace";

  ctx.fillText(
    "EXIT",
    x,
    y - 30
  );

  if (distanceTo(upstairsExit) < 52) {
    drawPrompt(
      "F : ESCAPE",
      x,
      y + 42
    );
  }
}

// =====================================
// 操作案内
// =====================================

function drawPrompt(text, x, y) {
  ctx.save();

  ctx.font = "12px monospace";
  ctx.textAlign = "center";

  const width =
    ctx.measureText(text).width + 16;

  ctx.fillStyle = "#020603dd";

  ctx.fillRect(
    x - width / 2,
    y - 14,
    width,
    22
  );

  ctx.fillStyle = "#a7f58b";

  ctx.fillText(
    text,
    x,
    y + 1
  );

  ctx.restore();
}

// =====================================
// プレイヤー描画
// =====================================

function drawPlayer() {
  ctx.fillStyle = "#050805";

  ctx.fillRect(
    player.x - 9,
    player.y - 8,
    18,
    20
  );

  ctx.fillStyle = "#d4c69a";

  ctx.fillRect(
    player.x - 6,
    player.y - 10,
    12,
    8
  );

  ctx.fillStyle = "#668c69";

  ctx.fillRect(
    player.x - 8,
    player.y - 2,
    16,
    13
  );

  ctx.fillStyle = "#b7f58e";

  ctx.fillRect(
    player.x - 3,
    player.y - 7,
    3,
    2
  );
}

// =====================================
// 画面効果
// =====================================

function drawNoiseEffect(time) {
  if (time >= noiseUntil) return;

  const strength = noiseLevel / 420;

  const gradient = ctx.createRadialGradient(
    canvas.width / 2,
    canvas.height / 2,
    80,
    canvas.width / 2,
    canvas.height / 2,
    canvas.width * 0.7
  );

  gradient.addColorStop(
    0,
    "rgba(150, 0, 0, 0)"
  );

  gradient.addColorStop(
    1,
    `rgba(180, 0, 0, ${0.25 * strength})`
  );

  ctx.fillStyle = gradient;

  ctx.fillRect(
    0,
    0,
    canvas.width,
    canvas.height
  );
}

function drawOverlay(title, subtitle, color) {
  ctx.fillStyle = "#000c";

  ctx.fillRect(
    0,
    0,
    canvas.width,
    canvas.height
  );

  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.font = "34px monospace";

  ctx.fillText(
    title,
    canvas.width / 2,
    canvas.height / 2
  );

  ctx.fillStyle = "#c6d5c1";
  ctx.font = "15px monospace";

  ctx.fillText(
    subtitle,
    canvas.width / 2,
    canvas.height / 2 + 38
  );
}

// =====================================
// メイン描画
// =====================================

function draw(time) {
  const view = getCameraView();
  const threatDistance = getNearestEnemyDistance();

  ctx.fillStyle = "#080e0a";
  ctx.fillRect(
    0,
    0,
    canvas.width,
    canvas.height
  );

  ctx.save();

  // 現在の部屋を画面いっぱいに表示
  const scaleX =
    canvas.width / (view.width * TILE);

  const scaleY =
    canvas.height / (view.height * TILE);

  ctx.scale(scaleX, scaleY);

  // カメラ位置を変更
  ctx.translate(
    -view.x * TILE,
    -view.y * TILE
  );

  // 画面が揺れるのは敵からダメージを受けた直後だけ
  if (time < hitShakeUntil) {
    const shake = 7;
    ctx.translate(
      Math.sin(time * 0.09) * shake,
      Math.cos(time * 0.11) * shake
    );
  }

  drawMap();
  drawPlayer();

  ctx.restore();

  drawNoiseEffect(time);
  drawThreatEffect(time, threatDistance);
  drawRadar(time);

  if (gameOver) {
    drawOverlay(
      "SIGNAL LOST",
      "PRESS RESTART MISSION",
      "#ff6868"
    );
  } else if (gameClear) {
    drawOverlay(
      "MISSION COMPLETE",
      "YOU ESCAPED THE FACILITY",
      "#a7f58b"
    );
  }
}

// =====================================
// ゲームループ
// =====================================

function loop(time) {
  const dt = Math.min(
    (time - lastTime) / 1000 || 0,
    0.04
  );

  lastTime = time;

  if (!gameOver && !gameClear) {
    let dx = 0;
    let dy = 0;

    if (keys.w || keys.arrowup) dy -= 1;
    if (keys.s || keys.arrowdown) dy += 1;
    if (keys.a || keys.arrowleft) dx -= 1;
    if (keys.d || keys.arrowright) dx += 1;

    const running = keys.shift;

    updateDoors();

    if (!onSecondFloor) {
      if (running && (dx !== 0 || dy !== 0)) {
        if (time >= nextFootstepTime) {
          emitNoise(230, 500, "footstep");
          nextFootstepTime = time + 420;
        }
      } else {
        nextFootstepTime = time;
      }
    }

    movePlayer(dx, dy, dt, running);

    // プレイヤーが移動した後に表示する部屋を更新
   updateCurrentRoom();
updateRoomTwoPuzzle();
updateRoomThreeHold(dt);
    if (!onSecondFloor) {
      updateEnemies(dt, time);
      updateDoors();
      updateThreatFeedback(time);
    } else {
      lastThreatLevel = 0;
    }

    updateStatus();
  }

  draw(time);
  requestAnimationFrame(loop);
}

// =====================================
// キー操作
// =====================================


// =====================================
// キー操作
// =====================================

window.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();

  if (
    [
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright",
      " "
    ].includes(key)
  ) {
    event.preventDefault();
  }

  keys[key] = true;
  unlockThreatAudio();

  if (key === "e" && !event.repeat) {
    startScan();
  }

  if (key === "f" && !event.repeat) {
    const room3 = getRoomGimmick(3);

    if (
      currentRoomId === 3 &&
      room3 &&
      !room3.complete &&
      distanceTo(getGimmickStepPosition(room3, 0)) < 58
    ) {
      messageEl.textContent =
        "認証中……Fキーを離さずに押し続けろ。";
    } else {
      interact();
    }
  }
});

// Fキーを離したとき
window.addEventListener("keyup", event => {
  const key = event.key.toLowerCase();
  keys[key] = false;

  if (key === "f") {
    const gimmick = getRoomGimmick(3);

    if (gimmick && !gimmick.complete) {
      gimmick.holdProgress = 0;
    }
  }
});

// ウィンドウからフォーカスが外れたとき
window.addEventListener("blur", () => {
  for (const key in keys) {
    keys[key] = false;
  }
});

window.addEventListener("blur", () => {
  for (const key in keys) {
    keys[key] = false;
  }
});

// =====================================
// リスタート
// =====================================

// =====================================
// リスタート
// =====================================

document
  .getElementById("restartButton")
  .addEventListener("click", () => {
    player.x = 2.5 * TILE;
    player.y = 2.5 * TILE;
    currentRoomId = 1;

    battery = 100;
    health = 100;
    scanUntil = 0;

    gameOver = false;
    gameClear = false;
    onSecondFloor = false;

    // スイッチを初期状態に戻す
    for (const item of switches) {
      item.lit = false;
    }

    // 各部屋のギミックを初期状態に戻す
    for (const gimmick of roomGimmicks) {
      gimmick.progress = 0;
      gimmick.complete = false;

      // 部屋1：記憶スイッチ
      if (gimmick.room === 1) {
        gimmick.phase = "memorize";
        gimmick.swapStartedAt = 0;
      }

      // 部屋2：床タイル
      if (gimmick.room === 2) {
        gimmick.lastCell = null;
      }
      // 部屋3：長押し認証
if (gimmick.room === 3) {
  gimmick.holdProgress = 0;
}
    }

    // ドアを閉じる
    for (const door of doors) {
      door.open = false;
    }

    // 音の状態をリセット
    noiseLevel = 0;
    noiseUntil = 0;
    noiseX = 0;
    noiseY = 0;
    noiseType = "";

    nextFootstepTime = 0;
    lastBumpNoiseTime = -1000;

    // 敵の警告演出をリセット
    lastThreatSoundTime = 0;
    lastThreatLevel = 0;
    hitShakeUntil = 0;
    lastDamageShakeTime = -1000;

    // 敵1を初期位置に戻す
    enemies[0].x = 22.5 * TILE;
    enemies[0].y = 4.5 * TILE;
    enemies[0].phase = 0;
    enemies[0].lastKnownX = 0;
    enemies[0].lastKnownY = 0;
    enemies[0].alertUntil = 0;

    // 敵2を初期位置に戻す
    enemies[1].x = 22.5 * TILE;
    enemies[1].y = 19.5 * TILE;
    enemies[1].phase = 2.2;
    enemies[1].lastKnownX = 0;
    enemies[1].lastKnownY = 0;
    enemies[1].alertUntil = 0;

    messageEl.textContent =
      "各部屋のギミックを解除してスイッチを点灯させろ。Eキーでレーダーを確認しろ。";

    radarStatus.textContent = "UNKNOWN SIGNAL";

    updateStatus();
  });

// =====================================
// ゲーム開始
// =====================================

messageEl.textContent =
  "各部屋のギミックを解除してスイッチを点灯させろ。Eキーでレーダーを確認しろ。";
radarStatus.textContent = "UNKNOWN SIGNAL";

updateStatus();
requestAnimationFrame(loop);
