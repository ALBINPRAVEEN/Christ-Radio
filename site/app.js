import { stations, filterStations } from "./stations.js";
import { createRadioPlayer } from "./radio-player.js";
const radio = createRadioPlayer({onPlaying: remember, onChange: active => { for (const button of document.querySelectorAll("[data-play]")) button.setAttribute("aria-pressed", String(button.dataset.play === active)); }});

const storageKey = "christ-radio-favorites-v1";
const search = document.querySelector("#search");
const grid = document.querySelector("#station-grid");
const count = document.querySelector("#count");
const filters = [...document.querySelectorAll("[data-filter]")];
let activeFilter = "all";
let favorites = [];
let recent = [];
const recentKey = storageKey + "-recent";
const language = document.querySelector("#language");
const sort = document.querySelector("#sort");
try {
  const stored = JSON.parse(localStorage.getItem(recentKey) || "[]");
  if (Array.isArray(stored)) recent = stored.filter(id => stations.some(s => s.id === id)).slice(0, 20);
} catch { /* Storage is optional. */ }
function remember(id) {
  recent = [id, ...recent.filter(item => item !== id)].slice(0, 20);
  try { localStorage.setItem(recentKey, JSON.stringify(recent)); } catch { /* Storage is optional. */ }
}
try {
  const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (Array.isArray(stored)) favorites = stored.filter(id => stations.some(s => s.id === id));
} catch { /* Storage is optional. */ }

function el(tag, className, title) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (title) node.textContent = title;
  return node;
}
function toggleFavorite(id) {
  favorites = favorites.includes(id) ? favorites.filter(item => item !== id) : [...favorites, id];
  try { localStorage.setItem(storageKey, JSON.stringify(favorites)); } catch { /* Remain usable in private browsers. */ }
  render(id);
}
function card(station) {
  const node = el("article", "station-card");
  const top = el("div", "card-top");
  const art = el("span", `station-art ${station.color}`);
  const logo = el("img", "");
  logo.src = station.logo; logo.alt = ""; logo.loading = "lazy"; logo.decoding = "async";
  logo.addEventListener("error", () => { logo.src = "./logos/default.webp"; }, { once:true });
  art.append(logo);
  art.setAttribute("aria-hidden", "true");
  const favorite = el("button", "favorite", favorites.includes(station.id) ? "♥" : "♡");
  favorite.type = "button";
  favorite.dataset.station = station.id;
  favorite.setAttribute("aria-pressed", String(favorites.includes(station.id)));
  favorite.setAttribute("aria-label", `${favorites.includes(station.id) ? "Remove" : "Add"} ${station.name} ${favorites.includes(station.id) ? "from" : "to"} favorites`);
  favorite.addEventListener("click", () => toggleFavorite(station.id));
  top.append(art, favorite);
  const name = el("h3", "", station.name);
  const location = el("p", "station-location", station.location);
  const meta = el("div", "station-meta");
  meta.append(el("span", "language", station.language), el("span", "", station.type));
  const link = el("a", "station-link", "Open station ↗");
  if (station.url) link.href = station.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.setAttribute("aria-label", `Open ${station.name} station information`);
  node.append(top, name, location, meta);
  addPlay(node, station, link);
  return node;
}
function addPlay(node, station, link) {
  const play = el("button", "station-play", "▶ Play live");
  play.type = "button";
  play.dataset.play = station.id;
  play.setAttribute("aria-label", "Play " + station.name);
  play.setAttribute("aria-pressed", String(radio.activeId === station.id));
  play.addEventListener("click", () => radio.play(station, play));
  link.classList.add("station-external");
  link.textContent = "Station info ↗";
  node.append(play);
  if (station.url) node.append(link);
}
function visibleStations() {
  return filterStations(stations, search.value, activeFilter, favorites, recent, language?.value || "all", sort.value);
}
function render(focusId) {
  const filtered = visibleStations();
  document.querySelector("#discover").disabled = !filtered.length;
  count.textContent = `${filtered.length} station${filtered.length === 1 ? "" : "s"}`;
  grid.replaceChildren();
  if (!filtered.length) {
    grid.append(el("p", "empty", activeFilter === "favorites" ? "No matching favorites yet. Save stations using the heart button." : activeFilter === "recent" ? "Your recently played stations will appear here." : "No stations match your search. Try a different name or place."));
  } else {
    for (const station of filtered) grid.append(card(station));
  }
  if (focusId) grid.querySelector(`[data-station="${focusId}"]`)?.focus();
}
search.addEventListener("input", () => render());
language?.addEventListener("change", () => render());
sort.addEventListener("change", () => render());
document.querySelector("#discover").addEventListener("click", () => {
  const options = visibleStations().filter(station => station.id !== radio.activeId);
  const choices = options.length ? options : visibleStations();
  if (!choices.length) return;
  const station = choices[Math.floor(Math.random() * choices.length)];
  radio.play(station, grid.querySelector(`[data-play="${station.id}"]`));
});
for (const button of filters) {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filters.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    render();
  });
}
render();
