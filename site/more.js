// Collections, listening time, QR sharing, casting, data saver and station reports.
import { playableStations as stations } from "./stations.js";
import { reportUrl } from "./library.js";
import "./qr.js";
const $ = id => document.getElementById(id);
const title = document.title.split("|")[0].trim();
const slug = title.toLowerCase().replace(/\s+/g, "-"), repo = title.replace(/\s+/g, "-");
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(slug + key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(slug + key, JSON.stringify(value)); } catch {} };
const el = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };
const button = (textContent, onclick) => el("button", { type: "button", className: "utility", textContent, onclick });
const play = id => document.dispatchEvent(new CustomEvent("radio-play", { detail: id }));
const find = id => stations.find(s => s.id === id);
let current = "";
const tools = document.querySelector(".tools");

// Collections
const list = el("div");
const nameInput = el("input", { placeholder: "New collection name", maxLength: 30, ariaLabel: "Collection name" });
function renderCollections() {
  const all = read("-collections", {});
  list.replaceChildren(...Object.entries(all).map(([name, ids]) => el("div", { className: "tool-row" },
    el("strong", { textContent: name }),
    ...ids.filter(find).map(id => button("▶ " + find(id).name, () => play(id))),
    button("+ Current station", () => { if (!current) return; const c = read("-collections", {}); c[name] = [...new Set([...(c[name] || []), current])]; write("-collections", c); renderCollections(); }),
    button("Delete", () => { const c = read("-collections", {}); delete c[name]; write("-collections", c); renderCollections(); }))));
}
const create = button("Create collection", () => {
  const name = nameInput.value.trim(); if (!name || name === "__proto__") return;
  const c = read("-collections", {}); c[name] ||= []; write("-collections", c); nameInput.value = ""; renderCollections();
});

// Listening time, counted only while audio is actually playing
const stats = el("p");
function renderStats() {
  const seconds = read("-seconds", {});
  const top = Object.entries(seconds).filter(([id]) => find(id)).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const total = Object.values(seconds).reduce((a, b) => a + b, 0);
  stats.textContent = `Listening time: ${Math.round(total / 60)} min` + (top.length ? " · " + top.map(([id, s]) => `${find(id).name} ${Math.round(s / 60)} min`).join(", ") : "");
}
setInterval(() => {
  const audio = document.querySelector("#player-audio audio");
  if (!audio || audio.paused || audio.readyState < 2 || !current) return;
  const seconds = read("-seconds", {}); seconds[current] = (seconds[current] || 0) + 15; write("-seconds", seconds); renderStats();
}, 15000);

// Data saver: skips station artwork and song-title lookups
let dataSaver=false;
try{dataSaver=localStorage.getItem("radio-data-saver")==="1";}catch{}
const saver = el("input", { type: "checkbox", checked:dataSaver });
saver.onchange = () => { try { localStorage.setItem("radio-data-saver", saver.checked ? "1" : "0"); } catch {} location.reload(); };
document.body.classList.toggle("data-saver", saver.checked);

const links = el("p", {},
  el("a", { textContent: "Report this station", target: "_blank", rel: "noopener noreferrer", onclick() { this.href = reportUrl(repo, "report", find(current)?.name || "(name)"); }, href: reportUrl(repo, "report", "(name)") }), " · ",
  el("a", { textContent: "Request a station", target: "_blank", rel: "noopener noreferrer", href: reportUrl(repo, "request") }));
tools.append(el("h2", { textContent: "My collections" }), list, el("div", { className: "tool-row" }, nameInput, create), stats,
  button("Reset listening statistics", () => {
    if (!window.confirm("Reset listening time and most-played statistics on this device? Favorites and presets will be kept.")) return;
    write("-seconds",{});write("-play-counts",{});renderStats();
    document.dispatchEvent(new CustomEvent("statistics-reset"));
  }),
  el("label", {}, saver, " Data saver (no station artwork or song titles)"), links);
renderCollections(); renderStats();

// QR code for the share link
const qr = el("img", { alt: "QR code for this station", className: "qr", hidden: true });
$("share-url").after(qr);
new MutationObserver(() => {
  if (!$("share-dialog").open) return;
  const code = window.qrcode(0, "M"); code.addData($("share-url").value); code.make();
  qr.src = code.createDataURL(5, 8); qr.hidden = false;
}).observe($("share-dialog"), { attributes: true, attributeFilter: ["open"] });

// Cast or AirPlay, shown only when the browser offers it
const cast = button("Cast / AirPlay", () => {
  const audio = document.querySelector("#player-audio audio"); if (!audio) return;
  if (audio.webkitShowPlaybackTargetPicker) audio.webkitShowPlaybackTargetPicker();
  else audio.remote?.prompt().catch(() => {});
});
cast.hidden = !("remote" in HTMLMediaElement.prototype || "webkitShowPlaybackTargetPicker" in HTMLMediaElement.prototype);
document.querySelector(".live-actions").append(cast);
document.addEventListener("station-change", e => { current = e.detail; });
