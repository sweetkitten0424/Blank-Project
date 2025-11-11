(() => {
  const gridEl = document.getElementById('grid');
  const startBtn = document.getElementById('startSudoku');

  // A simple valid puzzle and solution (0 means empty)
  const puzzle =
    '530070000' +
    '600195000' +
    '098000060' +
    '800060003' +
    '400803001' +
    '700020006' +
    '060000280' +
    '000419005' +
    '000080079';

  const solution =
    '534678912' +
    '672195348' +
    '198342567' +
    '859761423' +
    '426853791' +
    '713924856' +
    '961537284' +
    '287419635' +
    '345286179';

  let cells = []; // {prefilled:boolean, value:number}

  function buildGrid() {
    gridEl.innerHTML = '';
    cells = [];
    for (let i = 0; i < 81; i++) {
      const val = Number(puzzle[i]);
      const prefilled = val !== 0;
      const cellEl = document.createElement('div');
      cellEl.className = 'cell' + (prefilled ? ' prefilled' : '');
      cellEl.dataset.idx = String(i);
      cellEl.textContent = prefilled ? String(val) : '';
      if (!prefilled) {
        cellEl.addEventListener('click', () => selectCell(i));
      }
      gridEl.appendChild(cellEl);
      cells.push({ prefilled, value: val });
    }
  }

  let selectedIdx = -1;

  function selectCell(i) {
    selectedIdx = i;
    for (const el of gridEl.children) el.classList.remove('selected');
    gridEl.children[i].classList.add('selected');
  }

  function setValue(n) {
    if (selectedIdx < 0) return;
    const c = cells[selectedIdx];
    if (c.prefilled) return;
    c.value = n;
    const el = gridEl.children[selectedIdx];
    el.textContent = n ? String(n) : '';
    validate();
    checkWin();
  }

  function validate() {
    // Simple visual feedback: wrong entries tinted pink
    for (let i = 0; i < 81; i++) {
      const el = gridEl.children[i];
      const c = cells[i];
      if (!c.prefilled && c.value && c.value !== Number(solution[i])) {
        el.style.background = '#2a0f16';
        el.style.borderColor = '#5b1d3a';
        el.style.color = '#ff4081';
      } else {
        el.style.background = '#0a1726';
        el.style.borderColor = '#1d3a5b';
        el.style.color = '#e7f2ff';
      }
    }
  }

  function checkWin() {
    for (let i = 0; i < 81; i++) {
      const c = cells[i];
      const target = Number(solution[i]);
      if ((c.prefilled ? c.value : c.value || 0) !== target) return;
    }
    pulseWin();
  }

  function pulseWin() {
    gridEl.style.opacity = '0.85';
    setTimeout(() => { gridEl.style.opacity = '1'; }, 300);
  }

  function reset() {
    buildGrid();
    selectedIdx = -1;
  }

  // Keyboard
  window.addEventListener('keydown', (e) => {
    if (e.key === 'r' || e.key === 'R') { reset(); return; }
    if (selectedIdx >= 0) {
      const n = Number(e.key);
      if (n >= 0 && n <= 9) setValue(n);
      if (e.key === 'Backspace' || e.key === 'Delete') setValue(0);
      // Arrow movement
      const row = Math.floor(selectedIdx / 9);
      const col = selectedIdx % 9;
      if (e.key === 'ArrowLeft' && col > 0) selectCell(selectedIdx - 1);
      if (e.key === 'ArrowRight' && col < 8) selectCell(selectedIdx + 1);
      if (e.key === 'ArrowUp' && row > 0) selectCell(selectedIdx - 9);
      if (e.key === 'ArrowDown' && row < 8) selectCell(selectedIdx + 9);
    }
  });

  // Number buttons
  document.querySelectorAll('.num-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      setValue(Number(btn.dataset.n));
    });
  });

  startBtn && startBtn.addEventListener('click', (e) => { e.preventDefault(); reset(); });

  // init
  reset();
})();