/* global TMDB_API_KEY, OMDB_API_KEY */
(function () {
  "use strict";

  const IMAGE_BASE = "https://image.tmdb.org/t/p/w342";

  const el = {
    form: document.getElementById("search-form"),
    input: document.getElementById("search-input"),
    type: document.getElementById("type-select"),
    info: document.getElementById("results-info"),
    results: document.getElementById("results-section"),
    favorites: document.getElementById("favorites-section"),
    template: document.getElementById("card-template"),
    pagination: document.getElementById("pagination"),
    prev: document.getElementById("prev-page"),
    next: document.getElementById("next-page"),
    indicator: document.getElementById("page-indicator"),
    tabResults: document.getElementById("tab-results"),
    tabFavorites: document.getElementById("tab-favorites"),
  };

  const state = {
    query: "",
    type: "multi",
    page: 1,
    totalPages: 1,
    items: [],
  };

  const favoritesStoreKey = "tmdb_favorites_v1";

  function readFavorites() {
    try {
      const raw = localStorage.getItem(favoritesStoreKey);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function writeFavorites(map) {
    localStorage.setItem(favoritesStoreKey, JSON.stringify(map));
  }

  function isFavorited(kind, id) {
    const map = readFavorites();
    return Boolean(map[`${kind}_${id}`]);
  }

  function toggleFavorite(item) {
    const key = `${item.media_type}_${item.id}`;
    const map = readFavorites();
    if (map[key]) {
      delete map[key];
    } else {
      map[key] = item;
    }
    writeFavorites(map);
  }

  function getYearFromItem(item) {
    const dateStr = item.release_date || item.first_air_date || "";
    return dateStr ? new Date(dateStr).getFullYear() : "—";
  }

  function buildCard(item) {
    const node = el.template.content.cloneNode(true);
    const article = node.querySelector(".card");
    const img = node.querySelector(".poster");
    const title = node.querySelector(".title");
    const subtitle = node.querySelector(".subtitle");
    const favBtn = node.querySelector(".fav-btn");
    const rating = node.querySelector(".rating");

    const mediaType = item.media_type || (item.title ? "movie" : "tv");
    const name = item.title || item.name || "Bilinmiyor";
    const year = getYearFromItem(item);
    const vote = typeof item.vote_average === "number" && item.vote_count > 0 ? item.vote_average.toFixed(1) : "—";

    img.alt = `${name} poster`;
    img.src = item.poster_path ? `${IMAGE_BASE}${item.poster_path}` : "https://placehold.co/342x513/0e1a25/9ca3af?text=No+Image";

    title.textContent = name;
    subtitle.textContent = `${mediaType === "movie" ? "Film" : "Dizi"} • ${year}`;
    rating.textContent = vote;

    if (isFavorited(mediaType, item.id)) {
      favBtn.classList.add("active");
      favBtn.title = "Favorilerden kaldır";
    }

    favBtn.addEventListener("click", () => {
      toggleFavorite({ ...item, media_type: mediaType });
      favBtn.classList.toggle("active");
      favBtn.title = favBtn.classList.contains("active") ? "Favorilerden kaldır" : "Favorilere ekle";
      renderFavorites();
    });

    article.dataset.id = String(item.id);
    article.dataset.type = mediaType;

    return node;
  }

  function renderResults(items) {
    el.results.innerHTML = "";
    if (!items || items.length === 0) {
      el.results.innerHTML = '<div class="empty">Sonuç bulunamadı</div>';
      return;
    }
    const frag = document.createDocumentFragment();
    items.forEach((item) => frag.appendChild(buildCard(item)));
    el.results.appendChild(frag);
  }

  function renderFavorites() {
    const map = readFavorites();
    const items = Object.values(map);
    el.favorites.innerHTML = "";
    if (items.length === 0) {
      el.favorites.innerHTML = '<div class="empty">Favori yok</div>';
      return;
    }
    const frag = document.createDocumentFragment();
    items.forEach((item) => frag.appendChild(buildCard(item)));
    el.favorites.appendChild(frag);
  }

  function setInfo(text) {
    el.info.textContent = text;
  }

  function setPagination(page, totalPages) {
    state.page = page;
    state.totalPages = totalPages;
    el.pagination.hidden = totalPages <= 1;
    el.prev.disabled = page <= 1;
    el.next.disabled = page >= totalPages;
    el.indicator.textContent = `${page} / ${Math.max(totalPages, 1)}`;
  }

  function buildSearchUrl(query, type, page) {
    const base = "https://api.themoviedb.org/3";
    const encoded = encodeURIComponent(query);
    const lang = "tr-TR";
    if (type === "movie" || type === "tv") {
      return `${base}/search/${type}?api_key=${TMDB_API_KEY}&query=${encoded}&language=${lang}&page=${page}`;
    }
    return `${base}/search/multi?api_key=${TMDB_API_KEY}&query=${encoded}&language=${lang}&page=${page}`;
  }

  async function search(query, type, page) {
    if (!TMDB_API_KEY) {
      setInfo("Hata: TMDB API anahtarı eksik. config.js dosyasını doldurun.");
      return { results: [], page: 1, total_pages: 1 };
    }
    const url = buildSearchUrl(query, type, page);
    setInfo("Aranıyor...");
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const filtered = (data.results || []).filter((r) => {
        const mt = r.media_type || (r.title ? "movie" : "tv");
        return mt === "movie" || mt === "tv";
      });
      return { results: filtered, page: data.page || 1, total_pages: data.total_pages || 1 };
    } catch (err) {
      console.error(err);
      setInfo("Hata oluştu. Lütfen yeniden deneyin.");
      return { results: [], page: 1, total_pages: 1 };
    }
  }

  async function handleSearchSubmit(evt) {
    evt.preventDefault();
    const q = el.input.value.trim();
    const type = el.type.value;
    if (!q) {
      setInfo("Lütfen bir arama yapın.");
      renderResults([]);
      setPagination(1, 1);
      return;
    }
    state.query = q;
    state.type = type;
    const data = await search(q, type, 1);
    state.items = data.results;
    renderResults(state.items);
    setPagination(data.page, data.total_pages);
    setInfo(`${data.results.length} sonuç gösteriliyor`);
  }

  async function goToPage(next) {
    const page = Math.min(Math.max(1, state.page + next), state.totalPages);
    if (page === state.page) return;
    const data = await search(state.query, state.type, page);
    state.items = data.results;
    renderResults(state.items);
    setPagination(data.page, data.total_pages);
    setInfo(`${data.results.length} sonuç gösteriliyor`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function switchTab(tab) {
    const isResults = tab === "results";
    el.tabResults.classList.toggle("active", isResults);
    el.tabFavorites.classList.toggle("active", !isResults);
    el.results.hidden = !isResults;
    el.favorites.hidden = isResults;
    if (!isResults) renderFavorites();
  }

  function restoreLastQueryFromURL() {
    const params = new URLSearchParams(location.search);
    const q = params.get("q");
    const t = params.get("t");
    const p = Number(params.get("p") || 1);
    if (q) {
      el.input.value = q;
      if (t) el.type.value = t;
      state.query = q; state.type = el.type.value;
      search(q, el.type.value, p).then((data) => {
        state.items = data.results;
        renderResults(state.items);
        setPagination(data.page, data.total_pages);
        setInfo(`${data.results.length} sonuç gösteriliyor`);
      });
    }
  }

  function syncURL() {
    const params = new URLSearchParams();
    if (state.query) params.set("q", state.query);
    if (state.type) params.set("t", state.type);
    params.set("p", String(state.page));
    const url = `${location.pathname}?${params.toString()}`;
    history.replaceState(null, "", url);
  }

  // Event bindings
  el.form.addEventListener("submit", handleSearchSubmit);
  el.prev.addEventListener("click", () => goToPage(-1).then(syncURL));
  el.next.addEventListener("click", () => goToPage(1).then(syncURL));
  el.type.addEventListener("change", () => el.form.dispatchEvent(new Event("submit")));

  el.tabResults.addEventListener("click", () => switchTab("results"));
  el.tabFavorites.addEventListener("click", () => switchTab("favorites"));

  // Initial
  restoreLastQueryFromURL();
  syncURL();
})();


