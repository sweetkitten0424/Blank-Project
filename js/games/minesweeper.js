(() => {
  const gridEl = document.getElementById('grid');
  const mineCountEl = document.getElementById('mineCount');
  const flagCountEl = document.getElementById('flagCount');
  const startBtn = document.getElementById('startMines');

  const SIZE = 10;
  const MINES = 15;

  let board = []; // {mine:boolean, revealed:boolean, flag:boolean, count:number}
  let flags = 0;
  let revealed = 0;
  let gameOver = false;
  let firstClick = true;

  function inBounds(r, c) {
    return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
  }

  function neighbors(r, c) {
    const res = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (inBounds(nr, nc)) res.push({ r: nr, c: nc });
      }
    }
    return res;
  }

  function placeMines(safeR, safeC) {
    let placed = 0;
    while (placed < MINES) {
      const r = Math.floor(Math.random() * SIZE);
      const c = Math.floor(Math.random() * SIZE);
      if (board[r][c].mine) continue;
      // avoid first click and neighbors on first placement
      if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
      board[r][c].mine = true;
      placed++;
    }
  }

  function computeCounts() {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c].mine) {
          board[r][c].count = -1;
        } else {
          board[r][c].count = neighbors(r, c).filter(n => board[n.r][n.c].mine).length;
        }
      }
    }
  }

  function buildGrid() {
    gridEl.innerHTML = '';
    gridEl.style.gridTemplateColumns = `repeat(${SIZE}, 34px)`;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cellEl = document.createElement('div');
        cellEl.className = 'cell';
        cellEl.dataset.r = String(r);
        cellEl.dataset.c = String(c);
        cellEl.oncontextmenu = (e) => { e.preventDefault(); };
        cellEl.addEventListener('click', onLeftClick);
        cellEl.addEventListener('contextmenu', onRightClick);
        gridEl.appendChild(cellEl);
      }
    }
    updateUI();
  }

  function onLeftClick(e) {
    if (gameOver) return;
    const r = Number(e.currentTarget.dataset.r);
    const c = Number(e.currentTarget.dataset.c);
    const cell = board[r][c];

    if (firstClick) {
      placeMines(r, c);
      computeCounts();
      firstClick = false;
    }

    if (cell.revealed || cell.flag) return;

    if (cell.mine) {
      revealAllMines();
      gameOver = true;
      pulseLoss();
      return;
    }

    floodReveal(r, c);
    checkWin();
    updateUI();
  }

  function onRightClick(e) {
    if (gameOver) return;
    const r = Number(e.currentTarget.dataset.r);
    const c = Number(e.currentTarget.dataset.c);
    const cell = board[r][c];
    if (cell.revealed) return;
    cell.flag = !cell.flag;
    flags += cell.flag ? 1 : -1;
    updateUI();
  }

  function floodReveal(sr, sc) {
    const stack = [{ r: sr, c: sc }];
    while (stack.length) {
      const { r, c } = stack.pop();
      const cell = board[r][c];
      if (cell.revealed || cell.flag) continue;
      cell.revealed = true;
      revealed++;

      if (cell.count === 0) {
        neighbors(r, c).forEach(n => {
          const nCell = board[n.r][n.c];
          if (!nCell.revealed && !nCell.flag && !nCell.mine) {
            stack.push({ r: n.r, c: n.c });
          }
        });
      }
    }
  }

  function revealAllMines() {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = board[r][c];
        if (cell.mine) {
          cell.revealed = true;
        }
      }
    }
    updateUI();
  }

  function checkWin() {
    const safeCells = SIZE * SIZE - MINES;
    if (revealed >= safeCells) {
      gameOver = true;
      pulseWin();
    }
  }

  function updateUI() {
    mineCountEl.textContent = MINES;
    flagCountEl.textContent = flags;
    const children = gridEl.children;
    let idx = 0;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const cell = board[r][c];
        const el = children[idx++];
        el.className = 'cell';
        if (cell.revealed) {
          el.classList.add('revealed');
          if (cell.mine) {
            el.textContent = '💣';
            el.style.color = '#ff4081';
          } else {
            el.textContent = cell.count ? String(cell.count) : '';
            el.style.color = countColor(cell.count);
          }
        } else {
          el.textContent = cell.flag ? '⚑' : '';
          el.classList.toggle('flag', cell.flag);
          el.style.color = cell.flag ? '#ffcc00' : '#e7f2ff';
        }
      }
    }
  }

  function countColor(count) {
    switch (count) {
      case 1: return '#33bdf2';
      case 2: return '#00e676';
      case 3: return '#ffcc00';
      case 4: return '#ffa000';
      case 5: return '#ff4081';
      case 6: return '#cfd8dc';
      case 7: return '#90caf9';
      case 8: return '#a5d6a7';
      default: return '#a8c3da';
    }
  }

  function pulseWin() {
    gridEl.style.opacity = '0.8';
    setTimeout(() => { gridEl.style.opacity = '1'; }, 300);
  }
  function pulseLoss() {
    gridEl.style.transform = 'scale(0.98)';
    setTimeout(() => { gridEl.style.transform = 'scale(1)'; }, 120);
  }

  function reset() {
    board = Array.from({ length: SIZE }, () =>
      Array.from({ length: SIZE }, () => ({ mine: false, revealed: false, flag: false, count: 0 }))
    );
    flags = 0;
    revealed = 0;
    gameOver = false;
    firstClick = true;
    buildGrid();
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') reset();
  });

  startBtn && startBtn.addEventListener('click', (e) => {
    e.preventDefault();
    reset();
  });

  // init
  reset();
})();