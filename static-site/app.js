// UI helpers
function createHero(item) {
  const hero = document.getElementById('hero');
  hero.innerHTML = "";
  if (!item) return;
  // bg
  const bg = document.createElement("img");
  bg.className = "hero-bg";
  bg.src = item.poster || "assets/fallback.jpg";
  hero.appendChild(bg);
  // content
  const heroCont = document.createElement("div");
  heroCont.className = "hero-content";
  heroCont.innerHTML = `
    <div class="hero-title">${item.title}</div>
    <button class="hero-play-btn">▶ Play</button>
  `;
  hero.appendChild(heroCont);
  hero.querySelector(".hero-play-btn").onclick = () => {
    window.location.href = `watch.html?embedUrl=${encodeURIComponent(item.embedUrl)}`;
  };
}

function createRow(title, items) {
  const rowsDiv = document.getElementById("rows");
  const section = document.createElement("section");
  section.className = "rows-section";
  const rowTitle = document.createElement("div");
  rowTitle.className = "row-title";
  rowTitle.textContent = title;
  section.appendChild(rowTitle);
  const posters = document.createElement("div");
  posters.className = "row-posters";
  items.forEach(item => {
    const card = document.createElement("div");
    card.className = "poster-card";
    card.tabIndex = 0;
    card.setAttribute("aria-label", item.title);
    card.onclick = () => {
      window.location.href = `watch.html?embedUrl=${encodeURIComponent(item.embedUrl)}`;
    };
    // Poster
    const img = document.createElement("img");
    img.src = item.poster || "assets/fallback.jpg";
    img.alt = item.title;
    img.loading = "lazy";
    card.appendChild(img);
    // Hover title
    const hover = document.createElement("div");
    hover.className = "poster-hover-title";
    hover.textContent = item.title;
    card.appendChild(hover);
    posters.appendChild(card);
  });
  section.appendChild(posters);
  rowsDiv.appendChild(section);
}

function renderMovies() {
  document.getElementById('loading').style.display = "block";
  try {
    const movies = MOVIES.filter(m => m.embedUrl && m.poster);
    if (!movies.length) throw new Error("No movies found.");
    createHero(movies[0]);
    createRow("Movies", movies);
    document.getElementById('loading').style.display = "none";
  } catch (e) {
    document.getElementById('loading').style.display = "none";
    document.getElementById("hero").innerHTML = "<div style='color:#e50914;font-size:1.3rem'>Failed to load movies.<br>" + e + "</div>";
  }
}

renderMovies();