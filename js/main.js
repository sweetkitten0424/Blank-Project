(function () {
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');
  const search = document.getElementById('search');
  const gameGrid = document.getElementById('gameGrid');
  const themeToggle = document.getElementById('themeToggle');

  // Mobile nav
  if (navToggle) {
    navToggle.addEventListener('click', () => {
      navLinks.classList.toggle('show');
    });
  }

  // Search filter
  if (search && gameGrid) {
    const cards = Array.from(gameGrid.querySelectorAll('.game-card'));
    search.addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      cards.forEach(card => {
        const title = (card.dataset.title || '').toLowerCase();
        card.style.display = title.includes(q) ? '' : 'none';
      });
    });
  }

  // Theme toggle (retro dark/light)
  const root = document.documentElement;
  const DARK = {
    '--bg': '#0b1b2b',
    '--bg-2': '#0e2238',
    '--text': '#e7f2ff',
    '--muted': '#a8c3da',
    '--card': '#12263f',
    '--border': '#1d3a5b'
  };
  const LIGHT = {
    '--bg': '#f3f8ff',
    '--bg-2': '#ffffff',
    '--text': '#0d2236',
    '--muted': '#4a6275',
    '--card': '#eaf2fb',
    '--border': '#c9d8e6'
  };

  function setVars(vars) {
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  }

  // Persist theme
  const saved = localStorage.getItem('retroTheme') || 'dark';
  if (saved === 'light') {
    setVars(LIGHT);
    themeToggle.textContent = 'Light';
  } else {
    setVars(DARK);
    themeToggle.textContent = 'Dark';
  }

  themeToggle.addEventListener('click', () => {
    const isLight = themeToggle.textContent === 'Light';
    if (isLight) {
      setVars(DARK);
      themeToggle.textContent = 'Dark';
      localStorage.setItem('retroTheme', 'dark');
    } else {
      setVars(LIGHT);
      themeToggle.textContent = 'Light';
      localStorage.setItem('retroTheme', 'light');
    }
  });

  // Ruffle (Flash) polyfill loader
  // Loads the Ruffle player so any <object>/<embed> or <ruffle-player> can run SWF files.
  (function loadRuffle() {
    const existing = document.querySelector('script[data-ruffle]');
    if (existing) return;
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/@ruffle-rs/ruffle';
    s.async = true;
    s.dataset.ruffle = 'true';
    s.onload = () => {
      // Optionally, set some defaults
      try {
        window.RufflePlayer = window.RufflePlayer || {};
        const ruffle = window.RufflePlayer.newest();
        // You can set global config here if needed:
        // ruffle.config = { warnOnUnsupportedContent: true };
      } catch {}
    };
    document.head.appendChild(s);
  })();
})();