import { createPresets, stationShareUrl } from "./presets.js";
import { stations as catalogStations, playableStations as stations, filterStations } from "./stations.js";
import { createRadioPlayer } from "./radio-player.js";

const storageKey = "christ-radio-favorites-v1";
const $ = id => document.getElementById(id);
const getStation = id => stations.find(station => station.id === id);
const radio = createRadioPlayer({
  storageKey: storageKey + "-volume",
  onPlaying: remember,
  onChange: updatePlayer,
  onNavigate: direction => navigate(direction),
});
const presets = createPresets({stations,storageKey,play:(station,control)=>radio.activeId===station.id?radio.toggle():radio.play(station,control)});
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
  if (Array.isArray(stored)) recent = stored.filter(id => catalogStations.some(s => s.id === id)).slice(0, 20);
} catch { /* Storage is optional. */ }
function remember(id) {
  document.dispatchEvent(new CustomEvent("station-playing", { detail: id }));
  recent = [id, ...recent.filter(item => item !== id)].slice(0, 20);
  try { localStorage.setItem(recentKey, JSON.stringify(recent)); } catch { /* Storage is optional. */ }
  updateLibrary();
  if (activeFilter === "recent" || sort.value === "recently") render();
}
try {
  const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (Array.isArray(stored)) favorites = stored.filter(id => catalogStations.some(s => s.id === id));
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
  updatePlayer(radio.activeId);
}
function card(station) {
  const node = el("article", "station-card");
  node.dataset.id = station.id;
  const top = el("div", "card-top");
  const art = el("span", `station-art ${station.color}`);
  const logo = el("img", "");
  let dataSaver = false;
  try { dataSaver = localStorage.getItem("radio-data-saver") === "1"; } catch {}
  if (!dataSaver) logo.src = station.logo || "./logos/default.webp";
  logo.alt = ""; logo.loading = "lazy"; logo.decoding = "async";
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
  const details = el("div", "station-details");
  details.append(name, location, meta);
  node.append(top, details);
  addPlay(node, station, link);
  return node;
}
function addPlay(node, station, link) {
  const play = el("button", "station-play", "▶ Play live");
  play.type = "button";
  play.dataset.play = station.id;
  play.setAttribute("aria-label", "Play " + station.name);
  play.setAttribute("aria-pressed", String(radio.activeId === station.id));
  play.addEventListener("click", () => radio.activeId === station.id ? radio.toggle() : radio.play(station, play));
  link.classList.add("station-external");
  link.textContent = "Station info ↗";
  const actions = el("div", "station-actions");
  actions.append(play);
  if (station.url) { link.textContent="Info ↗"; actions.append(link); }
  const share = el("button","share-station","Share");
  share.type="button";share.setAttribute("aria-label","Share "+station.name);
  share.addEventListener("click",()=>shareStation(station.id));
  const pin = el("button","pin-station","Preset");
  pin.type="button";pin.setAttribute("aria-label","Pin "+station.name+" to preset");
  pin.addEventListener("click",()=>presets.open(station.id));
  actions.append(share,pin);
  node.append(actions);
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
  updateLibrary();
  updatePlayer(radio.activeId);
  $("clear-filters").hidden = !(search.value || activeFilter !== "all" || sort.value !== "featured" || $("format")?.value === "fm" || $("format")?.value === "online" || ($("program") && $("program").value !== "all"));
  $("clear-history").hidden = activeFilter !== "recent" || !recent.length;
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
    selectFilter(button.dataset.filter);
  });
}

function updateLibrary() {
  $("library-summary").textContent = `${favorites.length} saved · ${recent.length} recently played`;
  const last = getStation(recent[0]);
  $("resume-last").hidden = !last;
  if (last) $("resume-last").textContent = "▶ " + last.name;
}
function updatePlayer(active) {
  presets.select(active);
  if (active !== updatePlayer.last) { updatePlayer.last = active; queueMicrotask(() => document.dispatchEvent(new CustomEvent("station-change", { detail: active }))); }
  for (const button of document.querySelectorAll("[data-play]")) {
    const selected = button.dataset.play === active;
    button.setAttribute("aria-pressed", String(selected));
    button.textContent = selected ? "⏵ Now selected" : "▶ Play live";
  }
  const saved = favorites.includes(active);
  $("player-favorite").setAttribute("aria-pressed", String(saved));
  $("player-favorite").setAttribute("aria-label", saved ? "Remove station from favorites" : "Save station to favorites");
  $("player-favorite").textContent = saved ? "♥" : "♡";
}
function selectFilter(filter) {
  activeFilter = filter;
  filters.forEach(item => item.setAttribute("aria-pressed", String(item.dataset.filter === filter)));
  render();
}
function resetFilters() {
  search.value = "";
  sort.value = "featured";
  if ($("format")) $("format").value = "all";
  if ($("program")) $("program").value = "all";
  selectFilter("all");
}
function selectView(view) {
  grid.classList.toggle("list-view", view === "list");
  $("view-grid").setAttribute("aria-pressed", String(view === "grid"));
  $("view-list").setAttribute("aria-pressed", String(view === "list"));
  try { localStorage.setItem(storageKey + "-view", view); } catch {}
}
function navigate(direction) {
  const visible = visibleStations();
  const options = visible.length > 1 && visible.some(s => s.id === radio.activeId) ? visible : stations;
  let index = options.findIndex(s => s.id === radio.activeId);
  if (direction === 0) {
    const choices = options.filter(s => s.id !== radio.activeId);
    if (choices.length) radio.play(choices[Math.floor(Math.random() * choices.length)]);
    return;
  }
  if (index < 0) index = direction > 0 ? -1 : 0;
  const next = options[(index + direction + options.length) % options.length];
  if (next) radio.play(next, grid.querySelector(`[data-play="${next.id}"]`));
}
$("resume-last").addEventListener("click", () => { const station = getStation(recent[0]); if (station) radio.play(station, $("resume-last")); });
$("open-favorites").addEventListener("click", () => { resetFilters(); selectFilter("favorites"); $("stations").scrollIntoView({block:"start"}); });
$("open-help").addEventListener("click", () => $("radio-help").showModal());
let installPrompt;
window.addEventListener("beforeinstallprompt",event=>{event.preventDefault();installPrompt=event;});
window.addEventListener("appinstalled",()=>{installPrompt=null;$("open-install").hidden=true;});
if(matchMedia("(display-mode: standalone)").matches || navigator.standalone) $("open-install").hidden=true;
$("open-install").addEventListener("click",async()=>{
  if(installPrompt){
    const prompt=installPrompt;installPrompt=null;
    try { await prompt.prompt(); } catch { $("install-dialog").showModal(); }
  } else $("install-dialog").showModal();
});
$("clear-filters").addEventListener("click", resetFilters);
$("view-grid").addEventListener("click", () => selectView("grid"));
$("view-list").addEventListener("click", () => selectView("list"));
$("clear-history").addEventListener("click", () => { $("history-dialog").returnValue = ""; $("history-dialog").showModal(); });
$("history-dialog").addEventListener("close", () => {
  if ($("history-dialog").returnValue !== "clear") return;
  recent = [];
  try { localStorage.removeItem(recentKey); } catch {}
  render();
});
$("previous-station").addEventListener("click", () => navigate(-1));
$("next-station").addEventListener("click", () => navigate(1));
$("shuffle-station").addEventListener("click", () => navigate(0));
$("player-favorite").addEventListener("click", () => { if (radio.activeId) { const id = radio.activeId; toggleFavorite(id); $("player-favorite").focus(); } });
function shareStation(id) {
  if (!getStation(id)) return;
  const canonical = document.querySelector('link[rel="canonical"]')?.href || location.href;
  $("share-url").value = stationShareUrl(id,canonical);
  $("share-status").textContent = "";
  $("share-dialog").showModal();
}
$("share-player").addEventListener("click", () => shareStation(radio.activeId));
$("player-preset").addEventListener("click", () => { if (radio.activeId) presets.open(radio.activeId); });
$("copy-link").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("share-url").value); $("share-status").textContent = "Link copied."; }
  catch { $("share-url").select(); $("share-status").textContent = "Select and copy the link manually."; }
});
const shared = getStation(new URLSearchParams(location.search).get("station"));
if (shared) {
  $("shared-title").textContent = shared.name;
  $("shared-station").hidden = false;
  $("play-shared").addEventListener("click", () => {
    if(radio.activeId === shared.id) radio.toggle();
    else radio.play(shared,$("play-shared"));
  });
  $("dismiss-shared").addEventListener("click", () => {
    $("shared-station").hidden = true;
    const url = new URL(location.href);url.searchParams.delete("station");
    history.replaceState(null,"",url);
  });
  document.addEventListener("radio-status", event => {
    if(event.detail.id!==shared.id) return;
    $("shared-status").textContent=event.detail.message;
    $("play-shared").textContent=event.detail.playing?"Ⅱ Pause":"▶ Play now";
  });
  document.addEventListener("station-change", event=>{
    if(event.detail!==shared.id) {
      $("shared-status").textContent="Shared live station · Press Play to listen.";
      $("play-shared").textContent="▶ Play now";
    }
  });
}
const updateNetwork = () => { $("connection-banner").hidden=navigator.onLine!==false; };
window.addEventListener("online", updateNetwork);
window.addEventListener("offline", updateNetwork);
updateNetwork();
document.addEventListener("keydown", event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.target.closest("input,select,textarea,button,a,audio,[contenteditable],dialog") || document.querySelector("dialog[open]")) return;
  if (!event.altKey && /^[1-6]$/.test(event.key) && !event.repeat && presets.playSlot(Number(event.key))) { event.preventDefault(); return; }
  if (event.key === "/" && !event.altKey) { event.preventDefault(); search.focus(); }
  else if (radio.activeId && !event.repeat) {
    if (event.code === "Space" && !event.altKey) { event.preventDefault(); radio.toggle(); }
    else if (event.key.toLowerCase() === "m" && !event.altKey) radio.toggleMute();
    else if (event.altKey && ["ArrowLeft","ArrowRight"].includes(event.key)) { event.preventDefault(); navigate(event.key === "ArrowLeft" ? -1 : 1); }
  }
});
let savedView = "grid";
try { if (localStorage.getItem(storageKey + "-view") === "list") savedView = "list"; } catch {}
selectView(savedView);
render();
document.addEventListener("radio-play", event => { const station = getStation(event.detail); if (station) radio.play(station); });
import("./features.js").then(() => import("./extras.js")).then(() => import("./more.js")).then(() => import("./ui.js")).catch(error => console.warn("Optional radio tools could not load.", error)).finally(() => {
  if(shared && !$("shared-station").hidden && !radio.activeId) radio.play(shared,$("play-shared"));
});
