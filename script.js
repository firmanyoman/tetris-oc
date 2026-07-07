const COLS = 10;
const ROWS = 20;
const SIZE = 30;
const PREVIEW_SIZE = 24;
const COLORS = {
  I: '#38bdf8',
  O: '#facc15',
  T: '#c084fc',
  S: '#4ade80',
  Z: '#f87171',
  J: '#60a5fa',
  L: '#fb923c',
};
const SHAPES = {
  I: [[1, 1, 1, 1]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  Z: [[1, 1, 0], [0, 1, 1]],
  J: [[1, 0, 0], [1, 1, 1]],
  L: [[0, 0, 1], [1, 1, 1]],
};

const boardCanvas = document.getElementById('board');
const nextCanvas = document.getElementById('next');
const scoreEl = document.getElementById('score');
const overlay = document.getElementById('overlay');
const restartBtn = document.getElementById('restart');
const ctx = boardCanvas.getContext('2d');
const nextCtx = nextCanvas.getContext('2d');

let board;
let current;
let next;
let score;
let gameOver;
let dropCounter;
let lastTime;
let animationId;

function makeBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(''));
}

function clone(shape) {
  return shape.map((row) => [...row]);
}

function randomPiece() {
  const types = Object.keys(SHAPES);
  const type = types[Math.floor(Math.random() * types.length)];
  return {
    type,
    shape: clone(SHAPES[type]),
    x: Math.floor(COLS / 2) - Math.ceil(SHAPES[type][0].length / 2),
    y: 0,
  };
}

function rotate(shape) {
  return shape[0].map((_, x) => shape.map((row) => row[x]).reverse());
}

function collides(piece, moveX = 0, moveY = 0, shape = piece.shape) {
  return shape.some((row, y) =>
    row.some((value, x) => {
      if (!value) return false;
      const newX = piece.x + x + moveX;
      const newY = piece.y + y + moveY;
      return newX < 0 || newX >= COLS || newY >= ROWS || (newY >= 0 && board[newY][newX]);
    })
  );
}

function merge(piece) {
  piece.shape.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) board[piece.y + y][piece.x + x] = piece.type;
    });
  });
}

function clearLines() {
  let cleared = 0;
  board = board.filter((row) => {
    const full = row.every(Boolean);
    if (full) cleared += 1;
    return !full;
  });
  while (board.length < ROWS) board.unshift(Array(COLS).fill(''));
  if (cleared) score += [0, 100, 300, 500, 800][cleared];
}

function spawn() {
  current = next;
  current.x = Math.floor(COLS / 2) - Math.ceil(current.shape[0].length / 2);
  current.y = 0;
  next = randomPiece();
  if (collides(current)) endGame();
}

function endGame() {
  gameOver = true;
  overlay.classList.remove('hidden');
}

function reset() {
  if (animationId) cancelAnimationFrame(animationId);
  board = makeBoard();
  score = 0;
  gameOver = false;
  dropCounter = 0;
  lastTime = 0;
  next = randomPiece();
  overlay.classList.add('hidden');
  spawn();
  draw();
  animationId = requestAnimationFrame(update);
}

function lockPiece() {
  merge(current);
  clearLines();
  spawn();
}

function move(dir) {
  if (!gameOver && !collides(current, dir, 0)) current.x += dir;
}

function softDrop() {
  if (gameOver) return;
  if (!collides(current, 0, 1)) {
    current.y += 1;
  } else {
    lockPiece();
  }
  dropCounter = 0;
}

function hardDrop() {
  if (gameOver) return;
  while (!collides(current, 0, 1)) current.y += 1;
  lockPiece();
  dropCounter = 0;
}

function tryRotate() {
  if (gameOver) return;
  const rotated = rotate(current.shape);
  if (!collides(current, 0, 0, rotated)) {
    current.shape = rotated;
    return;
  }
  for (const offset of [-1, 1, -2, 2]) {
    if (!collides(current, offset, 0, rotated)) {
      current.x += offset;
      current.shape = rotated;
      return;
    }
  }
}

function drawCell(context, x, y, color, size) {
  context.fillStyle = color;
  context.fillRect(x * size, y * size, size - 1, size - 1);
}

function drawMatrix(context, matrix, offsetX, offsetY, color, size) {
  matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value) drawCell(context, offsetX + x, offsetY + y, color, size);
    });
  });
}

function draw() {
  ctx.clearRect(0, 0, boardCanvas.width, boardCanvas.height);
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);

  board.forEach((row, y) => {
    row.forEach((type, x) => {
      if (type) drawCell(ctx, x, y, COLORS[type], SIZE);
    });
  });

  drawMatrix(ctx, current.shape, current.x, current.y, COLORS[current.type], SIZE);

  const preview = next.shape;
  const offsetX = Math.floor((4 - preview[0].length) / 2);
  const offsetY = Math.floor((4 - preview.length) / 2);
  drawMatrix(nextCtx, preview, offsetX, offsetY, COLORS[next.type], PREVIEW_SIZE);

  scoreEl.textContent = String(score);
}

function update(time = 0) {
  if (gameOver) {
    draw();
    animationId = undefined;
    return;
  }
  const delta = time - lastTime;
  lastTime = time;
  dropCounter += delta;
  if (dropCounter > 600) softDrop();
  draw();
  animationId = requestAnimationFrame(update);
}

document.addEventListener('keydown', (event) => {
  if (gameOver) return;
  if (event.key === 'ArrowLeft') move(-1);
  else if (event.key === 'ArrowRight') move(1);
  else if (event.key === 'ArrowDown') softDrop();
  else if (event.key === 'ArrowUp') tryRotate();
  else if (event.key === ' ') {
    event.preventDefault();
    hardDrop();
  }
  draw();
});

restartBtn.addEventListener('click', reset);

reset();
