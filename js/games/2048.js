(() => {
  const gridEl = document.getElementById('grid');
  const scoreEl = document.getElementById('scoreVal');
  const highEl = document.getElementById('highVal');
  const startBtn = document.getElementById('start2048');

  const SIZE = 4;
  let board = [];
  let score = 0;
  let high = Number(localStorage.getItem('2048High') || 0);

  function emptyBoard() {
    board = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  }

  function spawnTile() {
    const empties = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (board[r][c] === 0) empties.push({ r, c });
      }
    }
    if (!empties.length) return;
    const pick = empties[Math.floor(Math.random() * empties.length)];
    board[pick.r][pick.c] = Math.random() < 0.9 ? 2 : 4;
  }

  function render() {
    gridEl.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const val = board[r][c];
        const cell = document.createElement('div');
        cell.className = 'cell c' + (val || 0);
        cell.textContent = val || '';
        gridEl.appendChild(cell);
      }
    }
    scoreEl.textContent = score;
    highEl.textContent = high;
  }

  function compress(line) {
    const filtered = line.filter(v => v !== 0);
    const res = [];
    let skip = false;
    for (let i = 0; i < filtered.length; i++) {
      if (skip) { skip = false; continue; }
      if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
        const merged = filtered[i] * 2;
        score += merged;
        res.push(merged);
        skip = true;
      } else {
        res.push(filtered[i]);
      }
    }
    while (res.length < SIZE) res.push(0);
    return res;
  }

  function move(dir) {
    // dir: 'left','right','up','down'
    let changed = false;

    if (dir === 'left') {
      for (let r = 0; r < SIZE; r++) {
        const before = board[r].slice();
        const after = compress(before);
        board[r] = after;
        if (!arraysEqual(before, after)) changed = true;
      }
    } else if (dir === 'right') {
      for (let r = 0; r < SIZE; r++) {
        const before = board[r].slice().reverse();
        const after = compress(before).reverse();
        const prior = board[r].slice();
        board[r] = after;
        if (!arraysEqual(prior, after)) changed = true;
      }
    } else if (dir === 'up') {
      for (let c = 0; c < SIZE; c++) {
        const col = [];
        for (let r = 0; r < SIZE; r++) col.push(board[r][c]);
        const before = col.slice();
        const after = compress(before);
        for (let r = 0; r < SIZE; r++) board[r][c] = after[r];
        if (!arraysEqual(before, after)) changed = true;
      }
    } else if (dir === 'down') {
      for (let c = 0; c < SIZE; c++) {
        const col = [];
        for (let r = 0; r < SIZE; r++) col.push(board[r][c]);
        const before = col.slice().reverse();
        const after = compress(before).reverse();
        const prior = col.slice();
        for (let r = 0; r < SIZE; r++) board[r][c] = after[r];
        if (!arraysEqual(prior, after)) changed = true;
      }
    }

    if (changed) {
      spawnTile();
      if (score > high) {
        high = score;
        localStorage.setItem('2048High', String(high));
      }
    }
    render();
    if (isGameOver()) showGameOver();
  }

  function arraysEqual(a, b) {
    return a.length === b.length && a.every((v, i) => v === b[i]);
  }

  function isGameOver() {
    // Any empty?
    for (let r = 0; r < SIZE; r++)
      for (let c = 0; c < SIZE; c++)
        if (board[r][c] === 0) return false;

    // Any merge possible horizontally?
    for (let r = 0; r < SIZE; r++)
      for (let c = 0; c < SIZE - 1; c++)
        if (board[r][c] === board[r][c + 1]) return false;

    // vertically?
    for (let c = 0; c < SIZE; c++)
      for (let r = 0; r < SIZE - 1; r++)
        if (board[r][c] === board[r + 1][c]) return false;

    return true;
  }

  function showGameOver() {
    // subtle pulse on board
    gridEl.style.opacity = '0.7';
    setTimeout(() => { gridEl.style.opacity = '1'; }, 300);
  }

  function reset() {
    score = 0;
    emptyBoard();
    spawnTile();
    spawnTile();
    gridEl.style.opacity = '1';
    render();
  }

  window.addEventListener('keydown', (e) => {
    switch (e.key) {
      case 'ArrowLeft': move('left'); break;
      case 'ArrowRight': move('right'); break;
      case 'ArrowUp': move('up'); break;
      case 'ArrowDown': move('down'); break;
      case 'r':
      case 'R': reset(); break;
    }
  });

  startBtn && startBtn.addEventListener('click', (e) => {
    e.preventDefault();
    reset();
  });

  // init
  reset();
})();