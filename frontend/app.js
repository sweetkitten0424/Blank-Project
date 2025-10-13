const API = {
  register: (payload) => fetch("/api/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }).then(r => r.json()),
  login: (payload) => fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }).then(r => r.json()),
  courses: () => fetch("/api/courses").then(r => r.json()),
  course: (id) => fetch(`/api/courses/${id}`).then(r => r.json()),
  lesson: (id) => fetch(`/api/lessons/${id}`).then(r => r.json()),
  lessonExercises: (id) => fetch(`/api/lessons/${id}/exercises`).then(r => r.json()),
  submitExercise: (id, choice_id, token) => fetch(`/api/exercises/${id}/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
    body: JSON.stringify({ choice_id })
  }).then(r => r.json()),
  myProgress: (token) => fetch("/api/me/progress", { headers: { "Authorization": `Bearer ${token}` } }).then(r => r.json())
};

let state = {
  user: null,
  token: null,
  view: "courses", // courses | course | lesson | progress
  courses: [],
  currentCourse: null,
  currentLesson: null,
  exercises: [],
};

function setUserInfo() {
  const el = document.getElementById("user-info");
  if (state.user) {
    el.textContent = `Signed in as ${state.user.name}`;
  } else {
    el.textContent = "Guest";
  }
}

function render() {
  setUserInfo();
  const app = document.getElementById("app");
  app.innerHTML = "";

  if (!state.user) {
    const authCard = document.createElement("div");
    authCard.className = "card";
    authCard.innerHTML = `
      <h2>Welcome</h2>
      <p>Sign up or sign in to track your progress.</p>
      <div class="input-row">
        <input id="name" type="text" placeholder="Your name">
        <input id="email" type="email" placeholder="Email">
        <input id="password" type="password" placeholder="Password">
      </div>
      <div class="input-row">
        <button class="primary" id="btn-register">Create account</button>
        <button id="btn-login">Sign in</button>
      </div>
    `;
    app.appendChild(authCard);

    authCard.querySelector("#btn-register").addEventListener("click", async () => {
      const name = authCard.querySelector("#name").value.trim();
      const email = authCard.querySelector("#email").value.trim();
      const password = authCard.querySelector("#password").value;
      const res = await API.register({ name, email, password });
      if (res.error) return alert(res.error);
      state.user = res.user;
      state.token = res.access_token;
      render();
    });
    authCard.querySelector("#btn-login").addEventListener("click", async () => {
      const email = authCard.querySelector("#email").value.trim();
      const password = authCard.querySelector("#password").value;
      const res = await API.login({ email, password });
      if (res.error) return alert(res.error);
      state.user = res.user;
      state.token = res.access_token;
      render();
    });
  }

  if (state.view === "courses") {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `<h2>Courses</h2><div id="courses"></div>`;
    app.appendChild(card);

    const list = card.querySelector("#courses");
    state.courses.forEach(c => {
      const row = document.createElement("div");
      row.className = "course";
      row.innerHTML = `
        <div>
          <h3>${c.title}</h3>
          <div class="status">${c.description}</div>
        </div>
        <div><button class="primary" data-id="${c.id}">View</button></div>
      `;
      list.appendChild(row);
      row.querySelector("button").addEventListener("click", async (e) => {
        const id = e.target.getAttribute("data-id");
        state.currentCourse = await API.course(id);
        state.view = "course";
        render();
      });
    });
  }

  if (state.view === "course" && state.currentCourse) {
    const c = state.currentCourse;
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <h2>${c.title}</h2>
      <p>${c.description}</p>
      <h3>Lessons</h3>
      <ul class="lesson-list">
        ${c.lessons.map(l => `
          <li>
            <span>${l.title}</span>
            <button class="primary" data-id="${l.id}">Open</button>
          </li>
        `).join("")}
      </ul>
      <button id="back-courses">Back to courses</button>
    `;
    app.appendChild(card);
    card.querySelector("#back-courses").addEventListener("click", () => { state.view = "courses"; render(); });
    [...card.querySelectorAll("button.primary")].forEach(btn => {
      btn.addEventListener("click", async (e) => {
        const id = e.target.getAttribute("data-id");
        state.currentLesson = await API.lesson(id);
        state.exercises = await API.lessonExercises(id);
        state.view = "lesson";
        render();
      });
    });
  }

  if (state.view === "lesson" && state.currentLesson) {
    const l = state.currentLesson;
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <h2>${l.title}</h2>
      ${l.video_url ? `<div style="position:relative;padding-top:56.25%">
        <iframe src="${l.video_url}" style="position:absolute;top:0;left:0;width:100%;height:100%" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
      </div>` : ""}
      <p>${l.content}</p>
      <h3>Exercises</h3>
      <div id="exercises"></div>
      <button id="back-course">Back to course</button>
    `;
    app.appendChild(card);
    card.querySelector("#back-course").addEventListener("click", () => { state.view = "course"; render(); });

    const exContainer = card.querySelector("#exercises");
    state.exercises.forEach(ex => {
      const exEl = document.createElement("div");
      exEl.className = "card";
      exEl.innerHTML = `
        <div><strong>Q:</strong> ${ex.prompt}</div>
        <div class="choices">
          ${ex.choices.map(ch => `<label class="choice">
            <input type="radio" name="ex-${ex.id}" value="${ch.id}" style="margin-right:8px">${ch.text}
          </label>`).join("")}
        </div>
        <button class="primary" data-id="${ex.id}">Submit answer</button>
        <div class="status" id="status-${ex.id}"></div>
      `;
      exContainer.appendChild(exEl);
      exEl.querySelector("button").addEventListener("click", async (e) => {
        const id = e.target.getAttribute("data-id");
        const checked = exEl.querySelector(`input[name="ex-${ex.id}"]:checked`);
        if (!checked) return alert("Select an answer");
        if (!state.token) return alert("Sign in to submit answers");
        const res = await API.submitExercise(id, checked.value, state.token);
        const status = exEl.querySelector(`#status-${ex.id}`);
        status.textContent = res.correct ? "Correct! ✅" : "Not quite. Try again.";
      });
    });
  }

  if (state.view === "progress") {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `<h2>My Progress</h2><div id="progress"></div>`;
    app.appendChild(card);

    const container = card.querySelector("#progress");
    if (!state.token) {
      container.textContent = "Sign in to view your progress.";
    } else {
      API.myProgress(state.token).then(items => {
        if (!items.length) {
          container.textContent = "No completed lessons yet.";
        } else {
          items.forEach(p => {
            const el = document.createElement("div");
            el.className = "status";
            el.textContent = `Lesson ${p.lesson_id}: ${p.completed ? "Completed" : "Incomplete"}`;
            container.appendChild(el);
          });
        }
      });
    }
  }
}

document.getElementById("nav-courses").addEventListener("click", () => { state.view = "courses"; render(); });
document.getElementById("nav-progress").addEventListener("click", () => { state.view = "progress"; render(); });

async function init() {
  state.courses = await API.courses();
  render();
}

init();