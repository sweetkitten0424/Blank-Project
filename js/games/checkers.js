(() => {
  const gridEl = document.getElementById('grid');
  const turnEl = document.getElementById('turnText');
  const startBtn = document.getElementById('startCheckers');

  const SIZE = 8;
  // Board holds: null or {color:'red'|'black', king:boolean}
  let board = [];
  let turn = 'red';
  let selected = null;
  let legalMoves = []; // array of {to:[r,c], capture:[r,c]|null}

  function reset() {
    board = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
    // place pieces: red at top 3 rows on dark squares, black bottom 3 rows
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const isDark = (r + c) % 2 === 1;
        if (!isDark) continue;
        if (r < 3) board[r][c] = { color: 'red', king: false };
        else if (r > 4) board[r][c] = { color: 'black', king: false };
      }
    }
    turn = 'red';
    selected = null;
    buildGrid();
    updateTurn();
  }

  function buildGrid() {
    gridEl.innerHTML = '';
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const sq = document.createElement('div');
        sq.className = 'sq ' + (((r + c) % 2 === 1) ? 'dark' : 'light');
        sq.dataset.r = String(r);
        sq.dataset.c = String(c);
        sq.addEventListener('click', onSquareClick);
        const piece = board[r][c];
        if (piece) {
          const p = document.createElement('div');
          p.className = `piece ${piece.color}` + (piece.king ? ' king' : '');
          p.textContent = piece.king ? 'K' : '';
          sq.appendChild(p);
        }
        gridEl.appendChild(sq);
      }
    }
  }

  function onSquareClick(e) {
    const r = Number(e.currentTarget.dataset.r);
    const c = Number(e.currentTarget.dataset.c);
    const piece = board[r][c];

    // If clicking own piece, select it
    if (piece && piece.color === turn) {
      selected = [r, c];
      computeLegalMoves(r, c);
      highlightMoves();
      return;
    }

    // If clicking a legal destination, perform move
    if (selected) {
      const move = legalMoves.find(m => m.to[0] === r && m.to[1] === c);
      if (move) {
        performMove(selected[0], selected[1], r, c, move.capture);
        selected = null;
        legalMoves = [];
        // After capture, check for multi-capture from new position
        if (move.capture) {
          const more = computeCapturesOnly(r, c);
          if (more.length) {
            selected = [r, c];
            legalMoves = more;
            highlightMoves();
            return;
          }
        }
        // switch turn
        turn = turn === 'red' ? 'black' : 'red';
        updateTurn();
        buildGrid();
        return;
      }
    }

    // Otherwise, clear selection
    selected = null;
    legalMoves = [];
    highlightMoves();
  }

  function updateTurn() {
    turnEl.textContent = turn[0].toUpperCase() + turn.slice(1);
    turnEl.style.color = turn === 'red' ? '#ff4081' : '#33bdf2';
  }

  function highlightMoves() {
    // clear
    for (const sq of gridEl.children) sq.classList.remove('highlight');
    if (!selected) return;
    const selIdx = selected[0] * SIZE + selected[1];
    gridEl.children[selIdx].classList.add('highlight');
    for (const m of legalMoves) {
      const idx = m.to[0] * SIZE + m.to[1];
      gridEl.children[idx].classList.add('highlight');
    }
  }

  function performMove(sr, sc, tr, tc, capture) {
    const piece = board[sr][sc];
    board[sr][sc] = null;
    board[tr][tc] = piece;
    // crown if reaches last row
    if ((piece.color === 'red' && tr === SIZE - 1) || (piece.color === 'black' && tr === 0)) {
      piece.king = true;
    }
    if (capture) {
      const cr = capture[0];
      const cc = capture[1];
      board[cr][cc] = null;
    }
  }

  function computeLegalMoves(r, c) {
    const mustCaptures = computeCaptures(turn);
    if (mustCaptures.length) {
      // filter for selected piece only
      legalMoves = mustCaptures.filter(m => m.from[0] === r && m.from[1] === c)
        .map(m => ({ to: m.to, capture: m.capture }));
      return;
    }
    // normal moves
    const piece = board[r][c];
    const dirs = directionsFor(piece);
    const res = [];
    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc) && !board[nr][nc] && ((nr + nc) % 2 === 1)) {
        res.push({ to: [nr, nc], capture: null });
      }
    }
    legalMoves = res;
  }

  function computeCaptures(color) {
    const res = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const p = board[r][c];
        if (!p || p.color !== color) continue;
        const dirs = directionsFor(p);
        for (const [dr, dc] of dirs) {
          const mr = r + dr, mc = c + dc; // middle
          const tr = r + 2 * dr, tc = c + 2 * dc; // target
          if (inBounds(tr, tc) && ((tr + tc) % 2 === 1) &&
              board[mr][mc] && board[mr][mc].color !== color &&
              !board[tr][tc]) {
            res.push({ from: [r, c], to: [tr, tc], capture: [mr, mc] });
          }
        }
      }
    }
    return res;
  }

  function computeCapturesOnly(r, c) {
    const p = board[r][c];
    const dirs = directionsFor(p);
    const res = [];
    for (const [dr, dc] of dirs) {
      const mr = r + dr, mc = c + dc;
      const tr = r + 2 * dr, tc = c + 2 * dc;
      if (inBounds(tr, tc) && ((tr + tc) % 2 === 1) &&
          board[mr][mc] && board[mr][mc].color !== p.color &&
          !board[tr][tc]) {
        res.push({ to: [tr, tc], capture: [mr, mc] });
      }
    }
    return res;
  }

  function directionsFor(p) {
    if (p.king) return [[1, -1], [1, 1], [-1, -1], [-1, 1]];
    return p.color === 'red' ? [[1, -1], [1, 1]] : [[-1, -1], [-1, 1]];
  }

  function inBounds(r, c) { return r >= 0 && r < SIZE && c >= 0 && c < SIZE; }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') { reset(); }
  });

  startBtn && startBtn.addEventListener('click', (e) => { e.preventDefault(); reset(); });

  // init
  reset();
})();