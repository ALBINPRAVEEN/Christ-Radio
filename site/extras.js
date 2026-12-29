// Top stations, station of the day, car mode, reminders, favorites backup, sharing and install.
import { stations } from "./stations.js";
import { pickOfDay, topStations, buildIcs, parseFavorites } from "./library.js";
const $ = id => document.getElementById(id);
const slug = document.title.split("|")[0].trim().toLowerCase().replace(/\s+/g, "-");
const favoritesKey = slug + "-favorites-v1", countsKey = slug + "-play-counts";
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
function button(text, onClick, className = "utility") {
  const node = document.createElement("button");
  node.type = "button"; node.className = className; node.textContent = text;
  node.addEventListener("click", onClick);
  return node;
}
function save(name, type, text) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type })); link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
const play = id => document.dispatchEvent(new CustomEvent("radio-play", { detail: id }));

const picks = document.createElement("div");
picks.className = "quick-buttons picks";
function renderPicks() {
  const today = pickOfDay(stations, new Date());
  const top = topStations(stations, read(countsKey, {}), 3);
  picks.replaceChildren(button(`★ Today: ${today.name}`, () => play(today.id)), ...top.map(s => button(`↻ ${s.name}`, () => play(s.id))));
}
document.querySelector(".quick-listen").after(picks);
document.addEventListener("station-playing", event => {
  const counts = read(countsKey, {});
  counts[event.detail] = (counts[event.detail] || 0) + 1;
  write(countsKey, counts); renderPicks();
});
renderPicks();

// Car mode: large controls, screen kept awake where the browser allows it.
let lock;
async function keepAwake(on) {
  try { if (on) lock = await navigator.wakeLock?.request("screen"); else { await lock?.release(); lock = null; } } catch {}
}
const car = button("Car mode", () => setCar(!document.body.classList.contains("car-mode")), "");
car.id = "car-mode";
function setCar(on) { document.body.classList.toggle("car-mode", on); car.textContent = on ? "Exit car mode" : "Car mode"; keepAwake(on); }
document.querySelector(".live-actions").prepend(car);
$("close-player").addEventListener("click", () => setCar(false));
document.addEventListener("station-change", event => { if (!event.detail) setCar(false); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && document.body.classList.contains("car-mode")) keepAwake(true); });

// Settings: auto-next, calendar reminder, favorites backup.
const tools = document.createElement("section");
tools.className = "tools";
const auto = document.createElement("input");
auto.type = "checkbox"; auto.checked = read("radio-auto-next", 0) === 1;
auto.addEventListener("change", () => write("radio-auto-next", auto.checked ? 1 : 0));
const autoLabel = document.createElement("label");
autoLabel.append(auto, " Skip to the next station if one keeps failing");
const time = document.createElement("input");
time.type = "time"; time.value = "07:00"; time.setAttribute("aria-label", "Reminder time");
const remind = button("Add daily reminder to calendar", () => { if (time.value) save(slug + "-reminder.ics", "text/calendar", buildIcs(document.title.split("|")[0].trim(), time.value, location.origin + location.pathname, new Date())); });
const file = document.createElement("input");
file.type = "file"; file.accept = "application/json"; file.hidden = true;
file.addEventListener("change", async () => {
  const chosen = file.files[0]; if (!chosen) return;
  const ids = parseFavorites(await chosen.text(), stations);
  if (!ids.length) { note.textContent = "No matching favorites in that file."; file.value = ""; return; }
  write(favoritesKey, [...new Set([...read(favoritesKey, []), ...ids])]);
  location.reload();
});
const note = document.createElement("p");
note.setAttribute("role", "status");
const row = (...nodes) => { const div = document.createElement("div"); div.className = "tool-row"; div.append(...nodes); return div; };
tools.append(autoLabel, row(time, remind), row(
  button("Export favorites", () => save(slug + "-favorites.json", "application/json", JSON.stringify(read(favoritesKey, [])))),
  button("Import favorites", () => file.click()), file), note);
document.querySelector("main").append(tools);

if (navigator.share) {
  $("copy-link").before(button("Share via…", () => navigator.share({ title: document.title, url: $("share-url").value }).catch(() => {})));
}
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  const install = button("Install app", () => { event.prompt(); install.remove(); }, "utility");
  document.querySelector(".topbar").append(install);
});
