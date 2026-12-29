// Now playing, language toggle, schedule and install support.
import { playableStations as stations } from "./stations.js";
import { schedule, onNow } from "./schedule.js";
const UI = {"Station presets":"സ്റ്റേഷൻ പ്രീസെറ്റുകൾ","Edit presets":"പ്രീസെറ്റുകൾ മാറ്റുക","Preset":"പ്രീസെറ്റ്","Install this radio app":"റേഡിയോ ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക","▶ Play now":"▶ ഇപ്പോൾ കേൾക്കൂ","Save presets":"പ്രീസെറ്റുകൾ സേവ് ചെയ്യുക","Cancel":"റദ്ദാക്കുക","Info ↗":"വിവരം ↗","System": "സിസ്റ്റം", "Light": "ലൈറ്റ്", "Dark": "ഡാർക്ക്", "Filters & sort": "ഫിൽട്ടറുകൾ", "More tools": "കൂടുതൽ സൗകര്യങ്ങൾ", "Car mode": "കാർ മോഡ്", "Exit car mode": "കാർ മോഡ് അടയ്ക്കുക", "Add daily reminder to calendar": "ദിവസേനയുള്ള ഓർമ്മപ്പെടുത്തൽ ചേർക്കൂ", "Export favorites": "പ്രിയപ്പെട്ടവ സേവ് ചെയ്യുക", "Import favorites": "പ്രിയപ്പെട്ടവ ചേർക്കുക", "Skip to the next station if one keeps failing": "സ്റ്റേഷൻ പ്രവർത്തിക്കുന്നില്ലെങ്കിൽ അടുത്തതിലേക്ക് പോകുക", "Share via…": "പങ്കിടുക…", "Install app": "ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക", "All stations": "എല്ലാ സ്റ്റേഷനുകളും", "Find your station": "നിങ്ങളുടെ സ്റ്റേഷൻ കണ്ടെത്തൂ", "▶ Play live": "▶ തത്സമയം കേൾക്കൂ", "⏵ Now selected": "⏵ തിരഞ്ഞെടുത്തു", "♡ Favorites": "♡ പ്രിയപ്പെട്ടവ", "♡ My favorites": "♡ എന്റെ പ്രിയപ്പെട്ടവ", "Recently played": "അടുത്തിടെ കേട്ടവ", "Worship": "ആരാധന", "Prayer & teaching": "പ്രാർത്ഥനയും പഠനവും", "Kerala": "കേരളം", "Canada": "കാനഡ", "Worldwide": "ലോകമെമ്പാടും", "Station info ↗": "സ്റ്റേഷൻ വിവരം ↗", "Explore stations": "സ്റ്റേഷനുകൾ കാണൂ", "Pick up where you left off": "നിർത്തിയിടത്തുനിന്ന് തുടരൂ", "Shortcuts & help": "സഹായം", "Sleep timer": "സ്ലീപ്പ് ടൈമർ", "Share": "പങ്കിടുക", "Retry": "വീണ്ടും ശ്രമിക്കുക", "Stop": "നിർത്തുക", "Sort": "ക്രമം", "↝ Discover a station": "↝ പുതിയ സ്റ്റേഷൻ"};
const names = Object.fromEntries(stations.map(s => [s.name, s.nameMl]));
const originals = new WeakMap();
let lang = "en";
try { lang = localStorage.getItem("radio-ui-lang") === "ml" ? "ml" : "en"; } catch {}
function translate(node) {
  if (node.nodeType !== 3) { node.childNodes.forEach(translate); return; }
  const saved = originals.get(node);
  if (saved && node.data !== saved.ml) originals.delete(node);
  const english = originals.get(node)?.en ?? node.data;
  const found = UI[english.trim()] || names[english.trim()];
  if (!found) return;
  const ml = english.replace(english.trim(), found);
  originals.set(node, { en: english, ml });
  const next = lang === "ml" ? ml : english;
  if (node.data !== next) node.data = next;
}
const toggle = document.createElement("button");
toggle.type = "button"; toggle.className = "utility lang-toggle";
function apply() { document.documentElement.lang=lang; toggle.textContent = lang === "ml" ? "English" : "മലയാളം"; translate(document.body); }
toggle.addEventListener("click", () => {
  lang = lang === "ml" ? "en" : "ml";
  try { localStorage.setItem("radio-ui-lang", lang); } catch {}
  apply();
});
document.querySelector(".header-tools").append(toggle);
apply();
new MutationObserver(records => {
  if (lang !== "ml") return;
  for (const r of records) r.type === "characterData" ? translate(r.target) : r.addedNodes.forEach(translate);
}).observe(document.body, { subtree: true, childList: true, characterData: true });

// Song titles, only for hosts that publish them. Failures stay silent.
const line = document.createElement("p");
line.className = "now-playing"; line.hidden = true;
document.querySelector("#player-status").after(line);
let stop = () => {};
function show(title) { line.textContent = title ? "♪ " + title : ""; line.hidden = !title; }
function watch(station) {
  stop(); stop = () => {}; show("");
  if (!station || document.body.classList.contains("data-saver")) return;
  const zeno = station.stream.match(/^https:\/\/stream(?:-\d+)?\.zeno\.fm\/([a-z0-9]+)/i);
  const radioco = station.stream.match(/radio\.co\/(s[a-z0-9]+)\/listen/i);
  if (zeno && window.EventSource) {
    const source = new EventSource("https://api.zeno.fm/mounts/metadata/subscribe/" + zeno[1]);
    source.onmessage = e => { try { show(JSON.parse(e.data).streamTitle); } catch {} };
    stop = () => source.close();
  } else if (radioco) {
    let live = true;
    const poll = () => fetch(`https://public.radio.co/stations/${radioco[1]}/status`)
      .then(r => r.json()).then(d => { if (live) show(d.current_track?.title); }).catch(() => {});
    poll();
    const timer = setInterval(poll, 30000);
    stop = () => { live = false; clearInterval(timer); };
  }
}
document.addEventListener("station-change", e => watch(stations.find(s => s.id === e.detail)));

// "On now" panel, shown only when schedule.js has entries.
if (schedule.length) {
  const panel = document.createElement("p");
  panel.className = "on-now";
  const update = () => {
    const live = onNow(schedule, new Date());
    panel.hidden = !live.length;
    panel.textContent = "On now: " + live.map(p => `${p.title} (${p.station})`).join(", ");
  };
  document.querySelector("#stations").before(panel);
  update(); setInterval(update, 60000);
}

if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
