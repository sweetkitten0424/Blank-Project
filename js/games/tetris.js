(() => {
  const canvas = document.getElementById('tetrisCanvas');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('scoreVal');
  const linesEl = document.getElementById('linesVal');
  const startBtn = document.getElementById('startTetris');

  const COLS = 10;
  const ROWS = 20;
  const CELL = 30; // 10 * 30 = 300 width
  const colors = {
    I: '#33bdf2',
    O: '#ffcc00',
    T: '#ff4081',
    S: '#00e676',
    Z: '#ffa000',
    J: '#cfd8dc',
    L: '#90caf9'
  };

  const SHAPES = {
    I: [[1,1,1,1]],
    O: [[1,1],[1,1]],
    T: [[1,1,1],[0,1,0]],
    S: [[0,1,1],[1,1,0]],
    Z: [[1,1,0],[0,1,1]],
    J: [[1,0,0],[1,1,1]],
    L: [[0,0,1],[1,1,1]]
  };
  const TYPES = Object.keys(SHAPES);

  let board, piece, score, lines, dropMs, lastTime, gameOver;

  function reset() {
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    piece = spawnPiece();
    score = 0;
    lines = 0;
    dropMs = 700;
    lastTime = 0;
    gameOver = false;
    updateStats();
    render();
  }

  function spawnPiece() {
    const type = TYPES[Math.floor(Math.random() * TYPES.length)];
    const shape = SHAPES[type].map(row => row.slice());
    return { type, shape, r: 0, c: Math.floor((COLS - shape[0].length) / 2) };
  }

  function rotate(shape) {
    const rows = shape.length, cols = shape[0].length;
    const res = Array.from({ length: cols }, () => Array(rows).fill(0));
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        res[c][rows - 1 - r] = shape[r][c];
    return res;
  }

  function collides(p, rOff = 0, cOff = 0, testShape = null) {
    const sh = testShape || p.shape;
    for (let r = 0; r < sh.length; r++) {
      for (let c = 0; c < sh[r].length; c++) {
        if (!sh[r][c]) continue;
        const nr = p.r + r + rOff;
        const nc = p.c + c + cOff;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) return true;
        if (board[nr][nc]) return true;
      }
    }
    return false;
  }

  function lockPiece(p) {
    for (let r = 0; r < p.shape.length; r++) {
      for (let c = 0; c < p.shape[r].length; c++) {
        if (p.shape[r][c]) {
          if (p.r + r < 0) { gameOver = true; return; }
          board[p.r + r][p.c + c] = p.type;
        }
      }
    }
    clearLines();
    piece = spawnPiece();
    if (collides(piece)) gameOver = true;
  }

  function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every(Boolean)) {
        board.splice(r, 1);
        board.unshift(Array(COLS).fill(null));
        cleared++;
        r++; // recheck same row index after splice
      }
    }
    if (cleared) {
      lines += cleared;
      score += cleared === 1 ? 100 : cleared === 2 ? 300 : cleared === 3 ? 500 : 800;
      dropMs = Math.max(120, dropMs - cleared * 30);
      updateStats();
    }
  }

  function updateStats() {
    scoreEl.textContent = score;
    linesEl.textContent = lines;
  }

  function moveLeft() { if (!collides(piece, 0, -1)) piece.c--; }
  function moveRight() { if (!collides(piece, 0, 1)) piece.c++; }
  function softDrop() {
    if (!collides(piece, 1, 0)) {
      piece.r++;
    } else {
      lockPiece(piece);
    }
  }
  function hardDrop() {
    while (!collides(piece, 1, 0)) piece.r++;
    lockPiece(piece);
  }
  function rotatePiece() {
    const rot = rotate(piece.shape);
    // simple wall kick attempts
    const kicks = [0, -1, 1, -2, 2];
    for (const k of kicks) {
      if (!collides(piece, 0, k, rot)) {
        piece.shape = rot;
        piece.c += k;
        return;
      }
    }
  }

  function drawCell(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, CELL - 1, CELL - 1);
  }

  function render() {
    ctx.fillStyle = '#06101a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // draw board
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const t = board[r][c];
        if (t) drawCell(c * CELL, r * CELL, colors[t]);
      }
    }

    // draw piece
    for (let r = 0; r < piece.shape.length; r++) {
      for (let c = 0; c < piece.shape[r].length; c++) {
        if (piece.shape[r][c]) {
          drawCell((piece.c + c) * CELL, (piece.r + r) * CELL, colors[piece.type]);
        }
      }
    }

    if (gameOver) {
      ctx.fillStyle = 'rgba(8,18,29,0.75)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#e7f2ff';
      ctx.font = 'bold 28px Nunito, Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Game Over', canvas.width / 2, canvas.height / 2 - 14);
      ctx.font = '16px Nunito, Trebuchet MS, sans-serif';
      ctx.fillStyle = '#a8c3da';
      ctx.fillText('R — restart • Space — drop', canvas.width / 2, canvas.height / 2 + 18);
    }
  }

  function loop(ts) {
    if (gameOver) { render(); return; }
    if (!lastTime) lastTime = ts;
    const diff = ts - lastTime;
    if (diff >= dropMs) {
      softDrop();
      lastTime = ts;
    }
    render();
    requestAnimationFrame(loop);
  }

  window.addEventListener('keydown', (e) => {
    if (gameOver && (e.key === 'r' || e.key === 'R')) { reset(); return; }
    switch (e.key) {
      case 'ArrowLeft': moveLeft(); break;
      case 'ArrowRight': moveRight(); break;
      case 'ArrowUp': rotatePiece(); break;
      case 'ArrowDown': softDrop(); break;
      case ' ': hardDrop(); break;
      case 'r':
      case 'R': reset(); break;
    }
  });

  startBtn && startBtn.addEventListener('click', (e) => { e.preventDefault(); reset(); });

  // init
  reset();
  requestAnimationFrame(loop);
})();