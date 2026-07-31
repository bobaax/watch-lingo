const API_KEY = 'trilogy'; // Free demo key 
const OMDB = (params) => `https://www.omdbapi.com/?apikey=${API_KEY}&${params}`;

// Books data (curated static since no free book API without key)
const BOOKS = [
  { id: 'b1', type: 'book', title: 'The Silent Patient', author: 'Alex Michaelides', year: '2019', genre: 'Thriller', lang: 'English', pages: 336, rating: '4.1', cover: 'https://covers.openlibrary.org/b/olid/OL27220736M-M.jpg', plot: 'A famous painter who has shot her husband five times, and then never spoken another word. A criminal psychotherapist obsessed with uncovering her motive.' },
  { id: 'b2', type: 'book', title: 'Norwegian Wood', author: 'Haruki Murakami', year: '1987', genre: 'Literary Fiction', lang: 'Japanese', pages: 296, rating: '4.0', cover: 'https://covers.openlibrary.org/b/olid/OL7353617M-M.jpg', plot: 'A nostalgic story of loss and sexuality. Toru Watanabe looks back on his days as a college student living in Tokyo in the late 1960s.' },
  { id: 'b3', type: 'book', title: 'The Stranger', author: 'Albert Camus', year: '1942', genre: 'Philosophy', lang: 'French', pages: 159, rating: '3.9', cover: 'https://covers.openlibrary.org/b/olid/OL36697M-M.jpg', plot: 'Through the story of an ordinary man who kills an Arab on an Algerian beach, Camus explores what he termed "the nakedness of man faced with the absurd".' },
  { id: 'b4', type: 'book', title: 'Metamorphosis', author: 'Franz Kafka', year: '1915', genre: 'Surrealism', lang: 'German', pages: 96, rating: '4.0', cover: 'https://covers.openlibrary.org/b/olid/OL7464100M-M.jpg', plot: 'Gregor Samsa wakes up one morning to find himself transformed into a giant insect and must deal with his new condition and family.' },
  { id: 'b5', type: 'book', title: 'One Hundred Years of Solitude', author: 'Gabriel García Márquez', year: '1967', genre: 'Magical Realism', lang: 'Spanish', pages: 417, rating: '4.1', cover: 'https://covers.openlibrary.org/b/olid/OL7353617M-M.jpg', plot: 'The multi-generational story of the Buendía family, whose patriarch, José Arcadio Buendía, founded the town of Macondo.' },
];
 
// ═══════════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════════
let favorites = JSON.parse(localStorage.getItem('wl_favorites') || '[]');
let currentModal = null;
let heroItem = null;
let compareA = null, compareB = null;
let currentFavFilter = 'all';
let searchDebounce = null;
let compareDebounceA = null, compareDebounceB = null;
 
// ═══════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════
async function init() {
  loadMovies();
  loadSeries();
  renderBooks();
  updateStreak();
  setupGlobalSearch();
  setupCompareSearch();
}
 
async function fetchOMDB(params) {
  try {
    const res = await fetch(OMDB(params));
    const data = await res.json();
    if (data.Response === 'False') return null;
    return data;
  } catch(e) { return null; }
}
 
// ═══════════════════════════════════════════════
// MOVIES
// ═══════════════════════════════════════════════
const MOVIE_QUERIES = ['inception', 'parasite', 'the godfather', 'interstellar', 'spirited away', 'oldboy', 'amélie'];
async function loadMovies() {
  const grid = document.getElementById('moviesGrid');
  const movies = await Promise.all(MOVIE_QUERIES.map(q => fetchOMDB(`t=${encodeURIComponent(q)}&type=movie`)));
  const valid = movies.filter(Boolean);
  if (valid.length > 0) {
    heroItem = valid[0]; setHero(valid[0]);
    grid.innerHTML = valid.map(m => makeCard(m, 'movie')).join('');
  } else {
    grid.innerHTML = '<p style="color:var(--text-muted);font-size:.85rem">Could not load movies. Please check your API key.</p>';
  }
}
 
// ═══════════════════════════════════════════════
// SERIES
// ═══════════════════════════════════════════════
const SERIES_QUERIES = ['breaking bad', 'dark', 'squid game', 'money heist', 'chernobyl', 'miniseries'];
async function loadSeries() {
  const grid = document.getElementById('seriesGrid');
  const series = await Promise.all(SERIES_QUERIES.slice(0,5).map(q => fetchOMDB(`t=${encodeURIComponent(q)}&type=series`)));
  const valid = series.filter(Boolean);
  if (valid.length > 0) {
    grid.innerHTML = valid.map(m => makeCard(m, 'series')).join('');
  } else {
    grid.innerHTML = '<p style="color:var(--text-muted);font-size:.85rem">Could not load series.</p>';
  }
}
 
// ═══════════════════════════════════════════════
// BOOKS
// ═══════════════════════════════════════════════
function renderBooks() {
  const grid = document.getElementById('booksGrid');
  grid.innerHTML = BOOKS.map(b => makeCardBook(b)).join('');
}
 
// ═══════════════════════════════════════════════
// HERO
// ═══════════════════════════════════════════════
function setHero(item) {
  document.getElementById('heroTitle').textContent = item.Title || item.title;
  document.getElementById('heroDesc').textContent = (item.Plot || item.plot || '').slice(0, 160) + '…';
  const img = document.getElementById('heroPosterImg');
  if (item.Poster && item.Poster !== 'N/A') {
    img.src = item.Poster;
    img.style.display = 'block';
  }
}
function openHeroModal() { if (heroItem) openModal(heroItem, 'movie'); }
function addHeroToFavorites() { if (heroItem) toggleFav(heroItem, 'movie'); }
 
// ═══════════════════════════════════════════════
// CARD BUILDERS
// ═══════════════════════════════════════════════
function makeCard(item, type) {
  const id = item.imdbID;
  const isFav = isFavorite(id);
  const poster = (item.Poster && item.Poster !== 'N/A')
    ? `<img class="card-poster" src="${item.Poster}" alt="${item.Title}" loading="lazy">`
    : `<div class="card-poster-placeholder"><i class="fa-solid ${type === 'movie' ? 'fa-clapperboard' : 'fa-tv'}"></i></div>`;
  const rating = item.imdbRating && item.imdbRating !== 'N/A' ? item.imdbRating : '-';
  return `<div class="card" onclick='openModal(${JSON.stringify(item).replace(/'/g,"&#39;")}, "${type}")'>
    ${poster}
    <button class="card-fav-btn ${isFav ? 'active' : ''}" onclick='event.stopPropagation(); toggleFav(${JSON.stringify(item).replace(/'/g,"&#39;")}, "${type}")'><i class="${isFav ? 'fa-solid' : 'fa-regular'} fa-heart"></i></button>
    <div class="card-body">
      <div class="card-type ${type}">${type.toUpperCase()}</div>
      <div class="card-title">${item.Title}</div>
      <div class="card-meta">${item.Year || ''} ${item.Country && item.Country !== 'N/A' ? '· ' + item.Country.split(',')[0] : ''}</div>
      <div class="card-rating"><i class="fa-solid fa-star"></i> ${rating}</div>
    </div>
  </div>`;
}
 
function makeCardBook(b) {
  const isFav = isFavorite(b.id);
  const poster = b.cover
    ? `<img class="card-poster" src="${b.cover}" alt="${b.title}" loading="lazy" onerror="this.style.display='none';this.nextSibling.style.display='flex'">`
    : '';
  return `<div class="card" onclick='openBookModal(${JSON.stringify(b).replace(/'/g,"&#39;")})'>
    ${poster}<div class="card-poster-placeholder" style="${b.cover ? 'display:none' : ''}"><i class="fa-solid fa-book-open"></i></div>
    <button class="card-fav-btn ${isFav ? 'active' : ''}" onclick='event.stopPropagation(); toggleFav(${JSON.stringify(b).replace(/'/g,"&#39;")}, "book")'><i class="${isFav ? 'fa-solid' : 'fa-regular'} fa-heart"></i></button>
    <div class="card-body">
      <div class="card-type book">BOOK</div>
      <div class="card-title">${b.title}</div>
      <div class="card-meta">${b.author} · ${b.year}</div>
      <div class="card-rating"><i class="fa-solid fa-star"></i> ${b.rating}</div>
    </div>
  </div>`;
}
 
// ═══════════════════════════════════════════════
// MODAL
// ═══════════════════════════════════════════════
function openModal(item, type) {
  currentModal = { item, type };
  const isFav = isFavorite(item.imdbID || item.id);
  document.getElementById('modalType').textContent = type.toUpperCase();
  document.getElementById('modalTitle').textContent = item.Title || item.title;
  document.getElementById('modalMeta').innerHTML = [
    item.Year || item.year, item.Runtime || '', item.Language || item.lang || ''
  ].filter(Boolean).map(x => `<span>${x}</span>`).join('');
  const score = item.imdbRating && item.imdbRating !== 'N/A' ? item.imdbRating : (item.rating || '-');
  document.getElementById('modalScore').textContent = score;
  document.getElementById('modalStars').innerHTML = ratingToStars(score);
  document.getElementById('modalPlot').textContent = item.Plot || item.plot || 'No description available.';
  document.getElementById('modalFavBtn').innerHTML = isFav ? '<i class="fa-solid fa-heart"></i> Remove from Favorites' : '<i class="fa-regular fa-heart"></i> Add to Favorites';
  document.getElementById('modalFavBtn').style.background = isFav ? '#333' : '';
 
  // Poster
  const pp = document.getElementById('modalPoster');
  if (item.Poster && item.Poster !== 'N/A') {
    pp.innerHTML = `<img src="${item.Poster}" style="width:120px;border-radius:8px;display:block" alt="">`;
  } else {
    pp.innerHTML = `<div class="modal-poster-placeholder"><i class="fa-solid ${type === 'book' ? 'fa-book-open' : type === 'series' ? 'fa-tv' : 'fa-clapperboard'}"></i></div>`;
  }
 
  // Details
  const details = [
    ['Director', item.Director], ['Cast', item.Actors],
    ['Genre', item.Genre || item.genre], ['Country', item.Country],
    ['Awards', item.Awards], ['Author', item.author],
    ['Pages', item.pages ? item.pages + ' pages' : null],
    ['Language', item.Language || item.lang],
    ['Box Office', item.BoxOffice], ['Metascore', item.Metascore && item.Metascore !== 'N/A' ? item.Metascore + '/100' : null],
  ].filter(([,v]) => v && v !== 'N/A');
 
  document.getElementById('modalDetails').innerHTML = details.map(([l,v]) =>
    `<div class="detail-item"><label>${l}</label><span>${v}</span></div>`
  ).join('');
 
  document.getElementById('modalOverlay').classList.add('open');
}
 
function openBookModal(b) { openModal(b, 'book'); }
 
function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  currentModal = null;
}
function closeModalOutside(e) { if (e.target.id === 'modalOverlay') closeModal(); }
 
function toggleFavFromModal() {
  if (!currentModal) return;
  const { item, type } = currentModal;
  toggleFav(item, type);
  const isFav = isFavorite(item.imdbID || item.id);
  document.getElementById('modalFavBtn').innerHTML = isFav ? '<i class="fa-solid fa-heart"></i> Remove from Favorites' : '<i class="fa-regular fa-heart"></i> Add to Favorites';
  document.getElementById('modalFavBtn').style.background = isFav ? '#333' : '';
}
 
function sendToCompare() {
  if (!currentModal) return;
  closeModal();
  showPage('compare');
  const { item, type } = currentModal || {};
  if (item) setCompareSlot('A', item, type);
}
 
// ═══════════════════════════════════════════════
// FAVORITES
// ═══════════════════════════════════════════════
function saveFavs() { localStorage.setItem('wl_favorites', JSON.stringify(favorites)); }
function isFavorite(id) { return favorites.some(f => (f.imdbID || f.id) === id); }
 
function toggleFav(item, type) {
  const id = item.imdbID || item.id;
  if (isFavorite(id)) {
    favorites = favorites.filter(f => (f.imdbID || f.id) !== id);
    showToast('Removed from Favorites');
  } else {
    favorites.push({ ...item, _type: type });
    showToast('Added to Favorites ❤');
  }
  saveFavs();
  updateStreak();
  refreshFavGrid();
  refreshCardButtons();
}
 
function refreshCardButtons() {
  document.querySelectorAll('.card-fav-btn').forEach(btn => {
    const card = btn.closest('.card');
    if (!card) return;
  });
}
 
function refreshFavGrid() {
  const grid = document.getElementById('favGrid');
  let items = favorites;
  if (currentFavFilter !== 'all') items = favorites.filter(f => f._type === currentFavFilter);
  if (!items.length) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <div class="empty-icon"><i class="fa-solid fa-box-open"></i></div>
      <p>No ${currentFavFilter === 'all' ? '' : currentFavFilter + ' '}favorites yet.<br>Browse and add titles you love.</p>
    </div>`;
    return;
  }
  grid.innerHTML = items.map(f => {
    if (f._type === 'book') return makeCardBook(f);
    return makeCard(f, f._type || 'movie');
  }).join('');
}
 
function favFilter(type, el) {
  currentFavFilter = type;
  document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  refreshFavGrid();
}
 
function updateStreak() {
  const count = favorites.length;
  document.getElementById('streakCount').textContent = count;
  const pct = Math.min(100, count * 10);
  document.getElementById('streakFill').style.width = pct + '%';
}
 
// ═══════════════════════════════════════════════
// COMPARE
// ═══════════════════════════════════════════════
function setupCompareSearch() {
  const inA = document.getElementById('compareSearchA');
  const inB = document.getElementById('compareSearchB');
 
  inA.addEventListener('input', () => {
    clearTimeout(compareDebounceA);
    if (!inA.value.trim()) { document.getElementById('compareDropdownA').classList.remove('open'); return; }
    compareDebounceA = setTimeout(() => omdbSearchDropdown(inA.value, 'compareDropdownA', (item) => {
      setCompareSlot('A', item, item.Type);
      inA.value = '';
      document.getElementById('compareDropdownA').classList.remove('open');
    }), 400);
  });
 
  inB.addEventListener('input', () => {
    clearTimeout(compareDebounceB);
    if (!inB.value.trim()) { document.getElementById('compareDropdownB').classList.remove('open'); return; }
    compareDebounceB = setTimeout(() => omdbSearchDropdown(inB.value, 'compareDropdownB', (item) => {
      setCompareSlot('B', item, item.Type);
      inB.value = '';
      document.getElementById('compareDropdownB').classList.remove('open');
    }), 400);
  });
}
 
async function setCompareSlot(slot, item, type) {
  if (slot === 'A') { compareA = { ...item, _type: type }; } 
  else { compareB = { ...item, _type: type }; }
 
  // Fetch full details if needed
  if (item.imdbID && !item.Plot) {
    const full = await fetchOMDB(`i=${item.imdbID}&plot=full`);
    if (full) { item = full; if (slot === 'A') compareA = { ...full, _type: type }; else compareB = { ...full, _type: type }; }
  }
 
  const titleEl = document.getElementById(`compareTitle${slot}`);
  const imgEl = document.getElementById(`compareImg${slot}`);
 
  titleEl.textContent = item.Title || item.title;
 
  if (item.Poster && item.Poster !== 'N/A') {
    imgEl.outerHTML = `<img id="compareImg${slot}" class="compare-slot-img" src="${item.Poster}" alt="">`;
  }
 
  if (compareA && compareB) renderCompareTable();
}
 
function renderCompareTable() {
  const a = compareA, b = compareB;
  const table = document.getElementById('compareTable');
  table.style.display = 'block';
  document.getElementById('cth-a').textContent = a.Title || a.title;
  document.getElementById('cth-b').textContent = b.Title || b.title;
 
  const getVal = (item, key) => item[key] && item[key] !== 'N/A' ? item[key] : '-';
  const ratingCell = (item) => {
    const r = item.imdbRating || item.rating || '-';
    return `<div class="rating-big">${r}<span>/10</span></div><div class="stars">${ratingToStars(r)}</div>`;
  };
  const genreCell = (item) => {
    const g = item.Genre || item.genre || '-';
    return g === '-' ? '-' : g.split(',').map(x => `<span class="genre-pill">${x.trim()}</span>`).join('');
  };
 
  document.getElementById('compareBody').innerHTML = [
    ['Critical Rating', ratingCell(a), ratingCell(b)],
    ['Genre & Origin', genreCell(a), genreCell(b)],
    ['Director / Author', `<span style="font-weight:500">${getVal(a,'Director')||getVal(a,'author')}</span>`, `<span style="font-weight:500">${getVal(b,'Director')||getVal(b,'author')}</span>`],
    ['Duration / Pages', getVal(a,'Runtime')||(a.pages ? a.pages+' pages' : '-'), getVal(b,'Runtime')||(b.pages ? b.pages+' pages' : '-')],
    ['Language', getVal(a,'Language')||getVal(a,'lang'), getVal(b,'Language')||getVal(b,'lang')],
    ['Year', getVal(a,'Year')||getVal(a,'year'), getVal(b,'Year')||getVal(b,'year')],
    ['Narrative Arc', `<span style="font-size:.82rem;color:var(--text-dim);line-height:1.6">${(a.Plot||a.plot||'-').slice(0,120)}…</span>`,
                      `<span style="font-size:.82rem;color:var(--text-dim);line-height:1.6">${(b.Plot||b.plot||'-').slice(0,120)}…</span>`],
  ].map(([metric, va, vb]) =>
    `<tr><td>${metric}</td><td>${va}</td><td>${vb}</td></tr>`
  ).join('');
}
 
// ═══════════════════════════════════════════════
// SEARCH
// ═══════════════════════════════════════════════
function setupGlobalSearch() {
  const input = document.getElementById('globalSearch');
  input.addEventListener('input', () => {
    clearTimeout(searchDebounce);
    const q = input.value.trim();
    if (!q) { document.getElementById('globalDropdown').classList.remove('open'); return; }
    searchDebounce = setTimeout(() => omdbSearchDropdown(q, 'globalDropdown', (item) => {
      document.getElementById('globalDropdown').classList.remove('open');
      input.value = '';
      openModal(item, item.Type || 'movie');
    }), 400);
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrapper')) {
      document.getElementById('globalDropdown').classList.remove('open');
    }
  });
}
 
async function omdbSearchDropdown(query, dropdownId, onSelect) {
  const dd = document.getElementById(dropdownId);
  dd.innerHTML = '<div style="padding:1rem;color:var(--text-muted);font-size:.82rem">Searching…</div>';
  dd.classList.add('open');
  const data = await fetchOMDB(`s=${encodeURIComponent(query)}&page=1`);
  if (!data || !data.Search) {
    dd.innerHTML = '<div style="padding:1rem;color:var(--text-muted);font-size:.82rem">No results found.</div>';
    return;
  }
  dd.innerHTML = data.Search.slice(0, 6).map(item => `
    <div class="search-result-item">
      <img src="${item.Poster !== 'N/A' ? item.Poster : ''}" alt="" onerror="this.style.background='var(--bg4)'">
      <div class="sr-info">
        <div class="sr-title">${item.Title}</div>
        <div class="sr-meta">${item.Type} · ${item.Year}</div>
      </div>
    </div>
  `).join('');
  dd.querySelectorAll('.search-result-item').forEach((el, i) => {
    el.addEventListener('click', async () => {
      const item = data.Search[i];
      const full = await fetchOMDB(`i=${item.imdbID}&plot=full`);
      onSelect(full || item);
    });
  });
}
 
// ═══════════════════════════════════════════════
// SIDEBAR FILTER
// ═══════════════════════════════════════════════
function sidebarFilter(type) {
  document.querySelectorAll('.sidebar-item').forEach(s => s.classList.remove('active'));
  document.getElementById('sb-' + type)?.classList.add('active');
  showPage('home');
  if (type === 'movies') { document.getElementById('moviesSection').scrollIntoView({behavior:'smooth'}); }
  if (type === 'series') { document.getElementById('seriesSection').scrollIntoView({behavior:'smooth'}); }
  if (type === 'books') { document.querySelector('#booksGrid').closest('.section').scrollIntoView({behavior:'smooth'}); }
}
 
// ═══════════════════════════════════════════════
// PAGE ROUTING
// ═══════════════════════════════════════════════
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  ['home','favorites','compare'].forEach(p => {
    document.getElementById('nav-' + p)?.classList.toggle('active', p === page);
  });
  if (page === 'favorites') refreshFavGrid();
}

function ratingToStars(score) {
  const n = parseFloat(score);
  if (isNaN(n)) return '';
  const full = Math.round(n / 2);
  return '<i class="fa-solid fa-star"></i>'.repeat(full) + '<i class="fa-regular fa-star"></i>'.repeat(5 - full);
}

let toastTimeout;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => t.classList.remove('show'), 2500);
}
 

init();