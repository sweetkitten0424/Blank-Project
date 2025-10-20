(() => {
  const desktop = document.getElementById('desktop');
  const startBtn = document.getElementById('start-button');
  const startMenu = document.getElementById('start-menu');
  const pins = document.getElementById('taskbar-pins');
  const themeToggle = document.getElementById('theme-toggle');
  const clock = document.getElementById('clock');
  const searchInput = document.getElementById('taskbar-search-input');

  const state = {
    z: 10,
    windows: new Map(), // id -> {el, appId, minimized, maximized}
    nextId: 1,
    theme: 'dark',
    pinned: ['explorer', 'notes', 'browser'],
    appMeta: {
      explorer: { label: 'Explorer', color: '#fbbf24', icon: iconFolder },
      notes: { label: 'Notes', color: '#22d3ee', icon: iconNote },
      browser: { label: 'Browser', color: '#60a5fa', icon: iconBrowser },
    }
  };

  function iconFolder() {
    return `<svg viewBox="0 0 24 24"><path d="M3 7a2 2 0 0 1 2-2h5l1-1h2l1 1h5a2 2 0 0 1 2 2v3H3V7Zm0 5h18v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Z" fill="currentColor"/></svg>`;
  }
  function iconNote() {
    return `<svg viewBox="0 0 24 24"><path d="M6 3h9l5 5v13a1 1 0 0 1-1 1H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm9 1v5h5" fill="currentColor"/></svg>`;
  }
  function iconBrowser() {
    return `<svg viewBox="0 0 24 24"><path d="M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3H3V5Zm0 5h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9Z" fill="currentColor"/></svg>`;
  }

  // Clock
  function updateClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    clock.textContent = `${hh}:${mm}`;
  }
  updateClock();
  setInterval(updateClock, 30_000);

  // Theme
  function applyTheme() {
    if (state.theme === 'light') {
      document.body.classList.add('light');
    } else {
      document.body.classList.remove('light');
    }
  }
  themeToggle.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
  });
  applyTheme();

  // Start menu
  startBtn.addEventListener('click', () => {
    startMenu.classList.toggle('hidden');
  });
  document.addEventListener('click', (e) => {
    if (!startMenu.classList.contains('hidden')) {
      const within = startMenu.contains(e.target) || startBtn.contains(e.target);
      if (!within) startMenu.classList.add('hidden');
    }
  });

  // Desktop icons
  desktop.addEventListener('dblclick', (e) => {
    const target = e.target.closest('.desktop-icon');
    if (target) {
      openApp(target.dataset.app);
    }
  });

  // Start pinned grid
  const startPinnedEl = document.getElementById('start-pinned');
  function renderStartPinned() {
    startPinnedEl.innerHTML = '';
    state.pinned.forEach(appId => {
      const meta = state.appMeta[appId];
      const btn = document.createElement('button');
      btn.className = 'pin-app';
      btn.dataset.app = appId;
      btn.innerHTML = `
        <span class="icon-svg" style="color:${meta.color}">${meta.icon()}</span>
        <span class="label">${meta.label}</span>
      `;
      btn.addEventListener('click', () => {
        openApp(appId);
        startMenu.classList.add('hidden');
      });
      startPinnedEl.appendChild(btn);
    });
  }
  renderStartPinned();

  // Taskbar pins
  function renderPins() {
    pins.innerHTML = '';
    state.pinned.forEach(appId => {
      const meta = state.appMeta[appId];
      const btn = document.createElement('button');
      btn.className = 'pin';
      btn.title = meta.label;
      btn.innerHTML = `<span class="icon-svg" style="width:20px;height:20px;color:${meta.color}">${meta.icon()}</span>`;
      btn.addEventListener('click', () => {
        focusOrOpen(appId);
      });
      pins.appendChild(btn);
    });
  }
  renderPins();

  // Apps
  function openApp(appId) {
    const id = state.nextId++;
    const meta = state.appMeta[appId];
    const win = createWindow({ title: meta.label, icon: meta.icon(), appId });

    // Content per app
    if (appId === 'explorer') {
      mountExplorer(win.querySelector('.win-content'));
    } else if (appId === 'notes') {
      mountNotes(win.querySelector('.win-content'));
    } else if (appId === 'browser') {
      mountBrowser(win.querySelector('.win-content'));
    }

    state.windows.set(id, { el: win, appId, minimized: false, maximized: false, id });
    win.dataset.winId = id;
    focusWindow(win);
    return id;
  }

  function focusOrOpen(appId) {
    for (const w of state.windows.values()) {
      if (w.appId === appId && !w.minimized) {
        focusWindow(w.el);
        return;
      }
    }
    openApp(appId);
  }

  // Window factory
  function createWindow({ title, icon, appId }) {
    const tpl = document.getElementById('window-template');
    const node = tpl.content.firstElementChild.cloneNode(true);
    desktop.appendChild(node);
    node.style.zIndex = ++state.z;

    // Randomize initial position slightly
    const dx = Math.floor(Math.random() * 80);
    const dy = Math.floor(Math.random() * 60);
    node.style.left = (160 + dx) + 'px';
    node.style.top = (120 + dy) + 'px';

    node.querySelector('.win-title').textContent = title;
    node.querySelector('.win-icon').innerHTML = icon;
    mountWindowControls(node);
    mountDragMove(node);
    mountResize(node);
    return node;
  }

  function mountWindowControls(winEl) {
    const closeBtn = winEl.querySelector('[data-action="close"]');
    const minBtn = winEl.querySelector('[data-action="min"]');
    const maxBtn = winEl.querySelector('[data-action="max"]');

    closeBtn.addEventListener('click', () => {
      const id = Number(winEl.dataset.winId);
      state.windows.delete(id);
      winEl.remove();
    });
    minBtn.addEventListener('click', () => {
      winEl.style.display = 'none';
      const w = state.windows.get(Number(winEl.dataset.winId));
      if (w) w.minimized = true;
    });
    maxBtn.addEventListener('click', () => toggleMaximize(winEl));

    winEl.addEventListener('mousedown', () => focusWindow(winEl));
    winEl.addEventListener('dblclick', (e) => {
      if (e.target.closest('.titlebar')) toggleMaximize(winEl);
    });
  }

  function toggleMaximize(winEl) {
    const maximized = winEl.classList.toggle('maximized');
    const w = state.windows.get(Number(winEl.dataset.winId));
    if (w) w.maximized = maximized;

    if (!maximized) {
      // restore to reasonable size if it lost inline styles
      if (!winEl.style.width) winEl.style.width = '720px';
      if (!winEl.style.height) winEl.style.height = '440px';
    } else {
      // fill container
      Object.assign(winEl.style, { left: '12px', top: '12px', right: '', bottom: '' });
    }
  }

  function focusWindow(winEl) {
    winEl.style.display = '';
    winEl.style.zIndex = ++state.z;
    const w = state.windows.get(Number(winEl.dataset.winId));
    if (w) w.minimized = false;
  }

  // Dragging
  function mountDragMove(winEl) {
    const handle = winEl.querySelector('[data-drag-handle]');
    let startX = 0, startY = 0, startLeft = 0, startTop = 0;
    let dragging = false;

    function onDown(e) {
      if (e.button !== 0) return;
      const target = e.target;
      if (!target.closest('.titlebar')) return;
      dragging = true;
      const rect = winEl.getBoundingClientRect();
      startLeft = rect.left;
      startTop = rect.top;
      startX = e.clientX;
      startY = e.clientY;
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    }
    function onMove(e) {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      winEl.classList.remove('maximized');
      winEl.style.left = Math.max(6, startLeft + dx) + 'px';
      winEl.style.top = Math.max(6, startTop + dy) + 'px';
    }
    function onUp() {
      dragging = false;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }
    handle.addEventListener('mousedown', onDown);
  }

  // Resize
  function mountResize(winEl) {
    const handles = winEl.querySelectorAll('.resize-handle');
    const minW = 380, minH = 220;
    let startX, startY, startW, startH, startL, startT, dir, resizing;

    function onDown(e) {
      e.preventDefault();
      resizing = true;
      dir = e.currentTarget.dataset.resize;
      const rect = winEl.getBoundingClientRect();
      startX = e.clientX; startY = e.clientY;
      startW = rect.width; startH = rect.height;
      startL = rect.left; startT = rect.top;
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    }
    function onMove(e) {
      if (!resizing) return;
      let w = startW, h = startH, l = startL, t = startT;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (dir.includes('e')) w = Math.max(minW, startW + dx);
      if (dir.includes('s')) h = Math.max(minH, startH + dy);
      if (dir.includes('w')) { w = Math.max(minW, startW - dx); l = startL + dx; }
      if (dir.includes('n')) { h = Math.max(minH, startH - dy); t = startT + dy; }

      Object.assign(winEl.style, {
        width: w + 'px', height: h + 'px', left: Math.max(6, l) + 'px', top: Math.max(6, t) + 'px'
      });
    }
    function onUp() {
      resizing = false;
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }
    handles.forEach(h => h.addEventListener('mousedown', onDown));
  }

  // Apps content
  function mountExplorer(container) {
    const root = document.createElement('div');
    root.className = 'app-explorer';
    root.innerHTML = `
      <div class="sidebar">
        <div class="item active">Home</div>
        <div class="item">Documents</div>
        <div class="item">Downloads</div>
        <div class="item">Pictures</div>
        <div class="item">Music</div>
      </div>
      <div class="file-grid">
        ${['Readme.md','Design.fig','Resume.pdf','Notes.txt','Photo.png','App.js','Styles.css','Data.csv'].map(name => `
          <div class="file">
            <div class="icon-svg"><svg viewBox="0 0 24 24"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z" fill="currentColor"/></svg></div>
            <div class="name">${name}</div>
          </div>
        `).join('')}
      </div>
    `;
    container.appendChild(root);
  }

  function mountNotes(container) {
    const root = document.createElement('div');
    root.className = 'app-notes';
    root.innerHTML = `
      <div class="toolbar">
        <button class="ghost" data-note="bold">Bold</button>
        <button class="ghost" data-note="italic">Italic</button>
        <button class="ghost" data-note="clear">Clear</button>
        <div style="margin-left:auto"></div>
        <button class="ghost" data-note="save">Save</button>
      </div>
      <div class="note-editor" contenteditable="true" spellcheck="false">Write something inspiring...</div>
    `;
    container.appendChild(root);
    const editor = root.querySelector('.note-editor');
    root.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-note]');
      if (!btn) return;
      const action = btn.dataset.note;
      if (action === 'bold') document.execCommand('bold');
      if (action === 'italic') document.execCommand('italic');
      if (action === 'clear') editor.innerHTML = '';
      if (action === 'save') {
        localStorage.setItem('genie_note', editor.innerHTML);
        btn.textContent = 'Saved';
        setTimeout(() => (btn.textContent = 'Save'), 1000);
      }
    });
    const saved = localStorage.getItem('genie_note');
    if (saved) editor.innerHTML = saved;
  }

  function mountBrowser(container) {
    const root = document.createElement('div');
    root.className = 'app-browser';
    const bar = document.createElement('div');
    bar.className = 'toolbar';
    bar.innerHTML = `
      <button class="ghost" data-nav="home">Home</button>
      <input class="url" placeholder="Enter URL and press Enter" style="flex:1; padding:6px 10px; border-radius:8px; border:1px solid rgba(255,255,255,0.12); background: var(--surface); color: var(--fg);" />
    `;
    const frame = document.createElement('iframe');
    frame.sandbox = 'allow-scripts allow-same-origin allow-forms';
    function navigate(url) {
      try {
        if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
        frame.src = url;
        input.value = url;
      } catch {}
    }
    const input = bar.querySelector('.url');
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') navigate(input.value.trim());
    });
    bar.addEventListener('click', (e) => {
      if (e.target.closest('[data-nav="home"]')) {
        frame.srcdoc = `
          <style>body{font-family:Inter,system-ui,sans-serif;padding:20px;margin:0}</style>
          <h2>Welcome</h2>
          <p>This is a minimal browser inside Genie OS.</p>
          <ul>
            <li>Try loading example.com</li>
            <li>Or docs.github.com</li>
          </ul>
        `;
      }
    });
    root.appendChild(bar);
    root.appendChild(frame);
    container.appendChild(root);
    // default home
    bar.querySelector('[data-nav="home"]').click();
  }

  // Search
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const q = searchInput.value.toLowerCase();
      const found = Object.entries(state.appMeta).find(([id, meta]) => meta.label.toLowerCase().includes(q));
      if (found) openApp(found[0]);
      searchInput.blur();
    }
  });

})();