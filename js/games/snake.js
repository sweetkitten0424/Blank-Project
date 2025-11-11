(() => {
  const canvas = document.getElementById('snakeCanvas');
  const ctx = canvas.getContext('2d');

  const CELL = 20; // grid size
  const cols = Math.floor(canvas.width / CELL);
  const rows = Math.floor(canvas.height / CELL);

  const scoreEl = document.getElementById('scoreVal');
  const highEl = document.getElementById('highVal');
  const startBtn = document.getElementById('startBtn');

  let snake;
  let dir;
  let nextDir;
  let apple;
  let score;
  let high = Number(localStorage.getItem('snakeHigh') || 0);
  let paused = false;
  let gameOver = false;
  let tickMs = 120;
  let lastFrameTime = 0;

  highEl.textContent = high;

  function reset() {
    snake = [{ x: Math.floor(cols/2), y: Math.floor(rows/2) }];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    score = 0;
    tickMs = 120;
    gameOver = false;
    paused = false;
    spawnApple();
    scoreEl.textContent = score;
  }

  function spawnApple() {
    while (true) {
      const ax = Math.floor(Math.random() * cols);
      const ay = Math.floor(Math.random() * rows);
      if (!snake.some(s => s.x === ax && s.y === ay)) {
        apple = { x: ax, y: ay };
        return;
      }
    }
  }

  function step() {
    if (paused || gameOver) return;

    // move dir update
    dir = nextDir;

    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

    // wall collision
    if (head.x < 0 || head.y < 0 || head.x >= cols || head.y >= rows) {
      endGame();
      return;
    }

    // self collision
    if (snake.some(s => s.x === head.x && s.y === head.y)) {
      endGame();
      return;
    }

    snake.unshift(head);

    // apple eat
    if (head.x === apple.x && head.y === apple.y) {
      score += 10;
      scoreEl.textContent = score;
      // speed up slightly
      tickMs = Math.max(60, tickMs - 2);
      spawnApple();
    } else {
      snake.pop();
    }
  }

  function drawCell(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * CELL, y * CELL, CELL - 1, CELL - 1);
  }

  function render() {
    // background
    ctx.fillStyle = '#06101a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // grid soft lines
    ctx.strokeStyle = '#0d2236';
    ctx.globalAlpha = 0.2;
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * CELL, 0);
      ctx.lineTo(c * CELL, canvas.height);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * CELL);
      ctx.lineTo(canvas.width, r * CELL);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // apple
    drawCell(apple.x, apple.y, '#ffcc00');

    // snake
    snake.forEach((seg, i) => {
      const color = i === 0 ? '#33bdf2' : '#00e676';
      drawCell(seg.x, seg.y, color);
    });

    // paused / game over overlay
    if (paused || gameOver) {
      ctx.fillStyle = 'rgba(8,18,29,0.75)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#e7f2ff';
      ctx.font = 'bold 28px Nunito, Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(gameOver ? 'Game Over' : 'Paused', canvas.width / 2, canvas.height / 2 - 14);
      ctx.font = '16px Nunito, Trebuchet MS, sans-serif';
      ctx.fillStyle = '#a8c3da';
      ctx.fillText('Space — restart • P — pause', canvas.width / 2, canvas.height / 2 + 18);
    }
  }

  function endGame() {
    gameOver = true;
    if (score > high) {
      high = score;
      localStorage.setItem('snakeHigh', String(high));
      highEl.textContent = high;
    }
  }

  function loop(ts) {
    if (!lastFrameTime) lastFrameTime = ts;
    const diff = ts - lastFrameTime;

    if (diff >= tickMs) {
      step();
      lastFrameTime = ts;
    }
    render();
    requestAnimationFrame(loop);
  }

  // Input
  window.addEventListener('keydown', (e) => {
    switch (e.key) {
      case 'ArrowUp':
        if (dir.y !== 1) nextDir = { x: 0, y: -1 };
        break;
      case 'ArrowDown':
        if (dir.y !== -1) nextDir = { x: 0, y: 1 };
        break;
      case 'ArrowLeft':
        if (dir.x !== 1) nextDir = { x: -1, y: 0 };
        break;
      case 'ArrowRight':
        if (dir.x !== -1) nextDir = { x: 1, y: 0 };
        break;
      case 'p':
      case 'P':
        paused = !paused;
        break;
      case ' ':
        reset();
        break;
    }
  });

  startBtn.addEventListener('click', (e) => {
    e.preventDefault();
    reset();
  });

  // Initialize
  reset();
  requestAnimationFrame(loop);
})();