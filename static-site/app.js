// Plex API helpers
function plexApiUrl(path) {
  const base = `http://${CONFIG.PLEX_HOST}:${CONFIG.PLEX_PORT}`;
  return `${base}${path}${path.includes('?') ? '&' : '?'}X-Plex-Token=${CONFIG.PLEX_TOKEN}`;
}

async function fetchSections() {
  const url = plexApiUrl('/library/sections');
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch library sections");
  const xml = await res.text();
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, "application/xml");
  return Array.from(doc.querySelectorAll("Directory")).map(dir => ({
    key: dir.getAttribute("key"),
    title: dir.getAttribute("title"),
    type: dir.getAttribute("type"),
  }));
}

async function fetchItemsInSection(sectionKey) {
  const url = plexApiUrl(`/library/sections/${sectionKey}/all`);
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch section items");
  const xml = await res.text();
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, "application/xml");
  const nodes = Array.from(doc.querySelectorAll("Video, Directory"));
  return nodes.map(item => ({
    ratingKey: item.getAttribute("ratingKey"),
    title: item.getAttribute("title"),
    summary: item.getAttribute("summary") || "",
    thumb: item.getAttribute("thumb"),
    art: item.getAttribute("art"),
    backdrop: item.getAttribute("art"),
    duration: item.getAttribute("duration"),
    type: item.getAttribute("type"),
  }));
}

async function fetchMetadata(ratingKey) {
  const url = plexApiUrl(`/library/metadata/${ratingKey}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch metadata");
  const xml = await res.text();
  const parser = new DOMParser();
  const doc = parser.parseFromString(xml, "application/xml");
  const md = doc.querySelector("Video, Directory");
  if (!md) throw new Error("No metadata found");
  return {
    ratingKey: md.getAttribute("ratingKey"),
    title: md.getAttribute("title"),
    summary: md.getAttribute("summary") || "",
    thumb: md.getAttribute("thumb"),
    art: md.getAttribute("art"),
    backdrop: md.getAttribute("art"),
    duration: md.getAttribute("duration"),
    type: md.getAttribute("type"),
  };
}

function getPosterUrl(thumb) {
  if (!thumb) return "assets/fallback.jpg";
  return `http://${CONFIG.PLEX_HOST}:${CONFIG.PLEX_PORT}${thumb}?X-Plex-Token=${CONFIG.PLEX_TOKEN}`;
}

function getStreamUrl(ratingKey, callback) {
  // Fetch metadata, find the first Media/Part, build direct stream URL
  fetchMetadata(ratingKey).then(async meta => {
    const url = plexApiUrl(`/library/metadata/${ratingKey}`);
    const res = await fetch(url);
    const xml = await res.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(xml, "application/xml");
    const part = doc.querySelector("Part");
    if (!part) return callback(null);
    const partKey = part.getAttribute("key");
    callback(`http://${CONFIG.PLEX_HOST}:${CONFIG.PLEX_PORT}${partKey}?X-Plex-Token=${CONFIG.PLEX_TOKEN}`);
  });
}

// UI helpers
function createHero(item) {
  const hero = document.getElementById('hero');
  hero.innerHTML = "";
  if (!item) return;
  // bg
  const bg = document.createElement("img");
  bg.className = "hero-bg";
  bg.src = getPosterUrl(item.art || item.thumb);
  hero.appendChild(bg);
  // content
  const heroCont = document.createElement("div");
  heroCont.className = "hero-content";
  heroCont.innerHTML = `
    <div class="hero-title">${item.title}</div>
    <div class="hero-summary">${item.summary}</div>
    <button class="hero-play-btn">▶ Play</button>
  `;
  hero.appendChild(heroCont);
  hero.querySelector(".hero-play-btn").onclick = () => {
    window.location.href = `watch.html?ratingKey=${item.ratingKey}`;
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
      window.location.href = `watch.html?ratingKey=${item.ratingKey}`;
    };
    // Poster
    const img = document.createElement("img");
    img.src = getPosterUrl(item.thumb);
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

async function main() {
  document.getElementById('loading').style.display = "block";
  try {
    const sections = await fetchSections();
    const rowsDiv = document.getElementById("rows");
    rowsDiv.innerHTML = "";
    let heroItem = null;
    for (const section of sections) {
      const items = await fetchItemsInSection(section.key);
      if (!heroItem && items.length > 0) heroItem = items[0];
      createRow(section.title, items.slice(0, 18));
    }
    createHero(heroItem);
    document.getElementById('loading').style.display = "none";
  } catch (e) {
    document.getElementById('loading').style.display = "none";
    document.getElementById("hero").innerHTML = "<div style='color:#e50914;font-size:1.3rem'>Failed to load Plex data.<br>" + e + "</div>";
  }
}

main();