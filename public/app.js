// Simple SPA router toggling sections by path
const views = {
  home: document.getElementById('view-home'),
  course: document.getElementById('view-course'),
  lesson: document.getElementById('view-lesson'),
  login: document.getElementById('view-login'),
  register: document.getElementById('view-register'),
  dashboard: document.getElementById('view-dashboard'),
  admin: document.getElementById('view-admin')
};

const coursesGrid = document.getElementById('courses-grid');
const courseDetail = document.getElementById('course-detail');
const lessonsList = document.getElementById('lessons-list');
const lessonDetail = document.getElementById('lesson-detail');
const lessonVideo = document.getElementById('lesson-video');
const exercisesEl = document.getElementById('exercises');
const progressList = document.getElementById('progress-list');
const statsEl = document.getElementById('stats');
const badgesEl = document.getElementById('badges');

const navLogin = document.getElementById('nav-login');
const navDashboard = document.getElementById('nav-dashboard');
const navAdmin = document.getElementById('nav-admin');
const btnLogout = document.getElementById('btn-logout');

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

const formCourse = document.getElementById('form-course');
const formLesson = document.getElementById('form-lesson');
const formExercise = document.getElementById('form-exercise');

let quill;

let currentUser = null;

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    ...options
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || res.statusText);
  return res.json();
}

function show(name) {
  Object.values(views).forEach((v) => v.classList.add('hidden'));
  views[name].classList.remove('hidden');
  window.scrollTo(0, 0);
}

function setNav(user) {
  currentUser = user;
  if (user) {
    navLogin.classList.add('hidden');
    navDashboard.classList.remove('hidden');
    btnLogout.classList.remove('hidden');
    if (user.role === 'admin') navAdmin.classList.remove('hidden');
    else navAdmin.classList.add('hidden');
  } else {
    navLogin.classList.remove('hidden');
    navDashboard.classList.add('hidden');
    btnLogout.classList.add('hidden');
    navAdmin.classList.add('hidden');
  }
}

async function loadMe() {
  try {
    const { user } = await api('/api/auth/me');
    setNav(user);
  } catch {
    setNav(null);
  }
}

function navigate(path) {
  history.pushState({}, '', path);
  route();
}

function linkify(el) {
  el.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (a && a.origin === location.origin) {
      e.preventDefault();
      navigate(a.pathname + a.search);
    }
  });
}

async function renderHome() {
  show('home');
  coursesGrid.innerHTML = '<p>Loading courses...</p>';
  try {
    const { courses } = await api('/api/courses');
    coursesGrid.innerHTML = courses
      .map(
        (c) => `
        <div class="card">
          <h3>${escapeHtml(c.title)}</h3>
          <p>${escapeHtml(c.description || '')}</p>
          <p><small>${c.lessons_count} lessons</small></p>
          <button class="btn" data-course="${c.id}">View course</button>
        </div>`
      )
      .join('');
    coursesGrid.querySelectorAll('button[data-course]').forEach((btn) =>
      btn.addEventListener('click', () => navigate(`/course?id=${btn.dataset.course}`))
    );
  } catch (e) {
    coursesGrid.innerHTML = `<p style="color:#ff6d83">Failed to load: ${e.message}</p>`;
  }
}

async function renderCourse(id) {
  show('course');
  courseDetail.innerHTML = '';
  lessonsList.innerHTML = '<li class="card">Loading...</li>';
  try {
    const { course, lessons } = await api(`/api/courses/${id}`);
    courseDetail.innerHTML = `
      <div class="card">
        <h2>${escapeHtml(course.title)}</h2>
        <p>${escapeHtml(course.description || '')}</p>
      </div>
    `;
    lessonsList.innerHTML = lessons
      .map(
        (l) => `
        <li class="card">
          <strong>${escapeHtml(l.title)}</strong>
          <div><button class="btn" data-lesson="${l.id}">Open lesson</button></div>
        </li>`
      )
      .join('');
    lessonsList.querySelectorAll('button[data-lesson]').forEach((btn) =>
      btn.addEventListener('click', () => navigate(`/lesson?id=${btn.dataset.lesson}`))
    );
  } catch (e) {
    lessonsList.innerHTML = `<li class="card" style="color:#ff6d83">${e.message}</li>`;
  }
}

async function renderLesson(id) {
  show('lesson');
  lessonDetail.innerHTML = '<div class="card">Loading lesson...</div>';
  exercisesEl.innerHTML = '';
  lessonVideo.innerHTML = '';
  try {
    const { lesson, exercises } = await api(`/api/lessons/${id}`);
    lessonDetail.innerHTML = `
      <div class="card">
        <h2>${escapeHtml(lesson.title)}</h2>
        <div>${lesson.content || ''}</div>
      </div>
    `;
    if (lesson.video_url) {
      lessonVideo.innerHTML = `
        <div class="card">
          <div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:12px;">
            <iframe src="${escapeAttr(lesson.video_url)}" frameborder="0" allowfullscreen style="position:absolute;top:0;left:0;width:100%;height:100%"></iframe>
          </div>
        </div>
      `;
    }
    if (!exercises.length) {
      exercisesEl.innerHTML = '<p>No exercises for this lesson yet.</p>';
      return;
    }
    exercisesEl.innerHTML = exercises.map(renderExercise).join('');
    bindExerciseHandlers();
  } catch (e) {
    lessonDetail.innerHTML = `<div class="card" style="color:#ff6d83">${e.message}</div>`;
  }
}

function renderExercise(ex) {
  let content = '';
  if (ex.type === 'multiple_choice') {
    const choices = JSON.parse(ex.choices || '[]');
    content = `
      <div class="choices">
        ${choices
          .map((ch, idx) => `<button class="choice" data-id="${ex.id}" data-answer="${escapeAttr(ch)}">${escapeHtml(ch)}</button>`)
          .join('')}
      </div>
    `;
  } else {
    content = `
      <div style="display:flex; gap:8px">
        <input class="short-input" data-id="${ex.id}" placeholder="Your answer">
        <button class="btn" data-submit="${ex.id}">Submit</button>
      </div>
    `;
  }
  return `
    <div class="exercise" id="ex-${ex.id}">
      <h4>${escapeHtml(ex.prompt)}</h4>
      ${content}
      <div class="result" id="res-${ex.id}"></div>
    </div>
  `;
}

function bindExerciseHandlers() {
  document.querySelectorAll('button.choice[data-id]').forEach((btn) => {
    btn.addEventListener('click', () => submitAnswer(btn.dataset.id, btn.dataset.answer));
  });
  document.querySelectorAll('button[data-submit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.querySelector(`input[data-id="${btn.dataset.submit}"]`);
      submitAnswer(btn.dataset.submit, input ? input.value : '');
    });
  });
}

async function submitAnswer(exerciseId, answer) {
  try {
    const { correct } = await api(`/api/exercises/${exerciseId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answer })
    });
    const res = document.getElementById(`res-${exerciseId}`);
    res.textContent = correct ? 'Correct! ✅' : 'Try again.';
    res.style.color = correct ? '#9fffc7' : '#ffb2bd';
  } catch (e) {
    alert(e.message || 'Please log in to submit answers.');
    if (/Unauthorized|Forbidden/.test(e.message)) navigate('/login');
  }
}

async function renderLogin() {
  show('login');
}

async function renderRegister() {
  show('register');
}

async function renderDashboard() {
  if (!currentUser) {
    navigate('/login');
    return;
  }
  show('dashboard');
  statsEl.innerHTML = 'Loading stats...';
  progressList.innerHTML = '<li class="card">Loading progress...</li>';
  try {
    const [{ progress }, { stats, badges }] = await Promise.all([
      api('/api/me/progress'),
      api('/api/me/stats')
    ]);

    statsEl.innerHTML = `
      <div><strong>Points:</strong> ${stats.points} &nbsp; <strong>Streak:</strong> ${stats.streak_count} day(s)</div>
      <div><small>Last active: ${stats.last_active_date || '—'}</small></div>
    `;

    if (!progress.length) {
      progressList.innerHTML = '<li class="card">No completed lessons yet. Keep going!</li>';
    } else {
      progressList.innerHTML = progress
        .map(
          (p) => `
          <li class="card">
            <div><strong>${escapeHtml(p.lesson_title)}</strong></div>
            <div class="muted">${escapeHtml(p.course_title)}</div>
            <div><small>${p.status} at ${new Date(p.completed_at).toLocaleString()}</small></div>
          </li>`
        )
        .join('');
    }

    badgesEl.innerHTML = (badges || [])
      .map(
        (b) => `
        <div class="card">
          <strong>${escapeHtml(b.badge)}</strong>
          <div><small>${new Date(b.awarded_at).toLocaleDateString()}</small></div>
        </div>
      `
      )
      .join('');
  } catch (e) {
    progressList.innerHTML = `<li class="card" style="color:#ff6d83">${e.message}</li>`;
  }
}

async function renderAdmin() {
  if (!currentUser || currentUser.role !== 'admin') {
    navigate('/login');
    return;
  }
  show('admin');
  if (!quill) {
    quill = new Quill('#editor', { theme: 'snow' });
  }
}

function escapeHtml(s) {
  return String(s || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
function escapeAttr(s) {
  return String(s || '').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}

// Forms
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(loginForm));
    try {
      await api('/api/auth/login', { method: 'POST', body: JSON.stringify(data) });
      await loadMe();
      navigate('/dashboard');
    } catch (err) {
      alert(err.message);
    }
  });
}

if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(registerForm));
    try {
      await api('/api/auth/register', { method: 'POST', body: JSON.stringify(data) });
      await loadMe();
      navigate('/dashboard');
    } catch (err) {
      alert(err.message);
    }
  });
}

document.getElementById('link-register')?.addEventListener('click', (e) => {
  e.preventDefault();
  navigate('/register');
});

btnLogout?.addEventListener('click', async () => {
  try {
    await api('/api/auth/logout', { method: 'POST' });
    await loadMe();
    navigate('/');
  } catch (e) {
    console.error(e);
  }
});

// Admin forms
if (formCourse) {
  formCourse.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(formCourse));
    try {
      const payload = { ...data };
      await api('/api/admin/courses', { method: 'POST', body: JSON.stringify(payload) });
      alert('Course created');
      formCourse.reset();
    } catch (err) {
      alert(err.message);
    }
  });
}

if (formLesson) {
  formLesson.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(formLesson));
    try {
      const payload = {
        ...data,
        position: Number(data.position || 1),
        content: quill ? quill.root.innerHTML : data.content
      };
      await api('/api/admin/lessons', { method: 'POST', body: JSON.stringify(payload) });
      alert('Lesson created');
      formLesson.reset();
      quill && (quill.root.innerHTML = '');
    } catch (err) {
      alert(err.message);
    }
  });
}

if (formExercise) {
  formExercise.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(formExercise));
    try {
      const payload = {
        lesson_id: data.lesson_id,
        prompt: data.prompt,
        type: data.type,
        choices: data.type === 'multiple_choice' ? (data.choices ? data.choices.split(',').map((s) => s.trim()) : []) : null,
        correct_answer: data.correct_answer
      };
      await api('/api/admin/exercises', { method: 'POST', body: JSON.stringify(payload) });
      alert('Exercise created');
      formExercise.reset();
    } catch (err) {
      alert(err.message);
    }
  });
}

// Router
function route() {
  const url = new URL(location.href);
  const path = url.pathname;
  if (path === '/' || path === '/courses') return renderHome();
  if (path === '/course') return renderCourse(url.searchParams.get('id'));
  if (path === '/lesson') return renderLesson(url.searchParams.get('id'));
  if (path === '/login') return renderLogin();
  if (path === '/register') return renderRegister();
  if (path === '/dashboard') return renderDashboard();
  if (path === '/admin') return renderAdmin();
  return renderHome();
}

window.addEventListener('popstate', route);
linkify(document.body);

loadMe().then(route);