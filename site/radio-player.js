// Playback uses the browser's media element and the original broadcaster stream.
// Playback is triggered by Play or a direct shared-station link. No app-side proxy.
export function secureStream(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.hash ? url.href : "";
  } catch { return ""; }
}
export function isHls(url) {
  try { return new URL(url).pathname.toLowerCase().endsWith(".m3u8"); }
  catch { return false; }
}
export function createRadioPlayer({ onChange = () => {}, onPlaying = () => {}, onNavigate = () => {}, storageKey = "radio-volume", loadHls } = {}) {
  const panel = document.querySelector("#radio-player");
  const title = document.querySelector("#player-title");
  const status = document.querySelector("#player-status");
  const container = document.querySelector("#player-audio");
  const retry = document.querySelector("#retry-player");
  const stop = document.querySelector("#close-player");
  const fallback = document.querySelector("#player-fallback");
  const artwork = document.querySelector("#player-art");
  const sleep = document.querySelector("#sleep-timer");
  const remaining = document.querySelector("#sleep-remaining");
  const toggleButton = document.querySelector("#toggle-playback");
  let sleepTimeout, sleepInterval, sleepDeadline = 0;
  const element = document.createElement("audio");
  let listeners;
  let retryTimer, stableTimer, attempts = 0, sourceIndex = 0, skips = 0, offline;
  let station, audio, hls, trigger, timer, generation = 0, volume = 0.7, muted = false;

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved && Number.isFinite(saved.volume)) volume = Math.min(1, Math.max(0, saved.volume));
    if (saved) muted = saved.muted === true;
  } catch { /* Storage may be unavailable. */ }
  function syncControls() {
    const playing = Boolean(audio && !audio.paused);
    toggleButton.textContent = playing ? "Ⅱ" : "▶";
    toggleButton.setAttribute("aria-label", playing ? "Pause playback" : "Resume playback");
    try { if (navigator.mediaSession) navigator.mediaSession.playbackState = station ? (playing ? "playing" : "paused") : "none"; } catch {}
  }
  function message(value) {
    status.textContent = value; syncControls();
    document.dispatchEvent(new CustomEvent("radio-status", {detail:{id:station?.id||"",message:value,playing:Boolean(audio&&!audio.paused)}}));
  }
  function updateSleep() {
    if (!sleepDeadline) { remaining.hidden = true; return; }
    const seconds = Math.max(0, Math.ceil((sleepDeadline - Date.now()) / 1000));
    remaining.hidden = false;
    remaining.textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  }
  function clearSleep() {
    clearTimeout(sleepTimeout); clearInterval(sleepInterval);
    sleepDeadline = 0; sleep.value = "0"; updateSleep();
  }
  function mediaSession() {
    if (!navigator.mediaSession) return;
    try {
      navigator.mediaSession.metadata = station && typeof MediaMetadata !== "undefined" ? new MediaMetadata({
        title: station.name, artist: "Live Malayalam radio",
        // Car screens do not draw SVG, so generated logos fall back to the app icon.
        artwork: [station.logo?.endsWith(".svg") ? {src: new URL("./icon-512.png", location.href).href, sizes: "512x512", type: "image/png"} : {src: new URL(station.logo || "./logos/default.webp", location.href).href, type: station.logo?.endsWith(".png") ? "image/png" : "image/webp"}]
      }) : null;
    } catch {}
    for (const [action, handler] of Object.entries({
      play: () => { if (audio?.paused || !audio) toggle(); },
      pause: () => audio?.pause(),
      stop: close,
      previoustrack: () => onNavigate(-1),
      nexttrack: () => onNavigate(1)
    })) {
      try { navigator.mediaSession.setActionHandler(action, station ? handler : null); } catch {}
    }
    syncControls();
  }
  function toggle() {
    if (!station) return;
    if (!audio) { start(station, trigger); return; }
    if (!audio.paused) audio.pause();
    else audio.play().catch(error => message(error.name === "NotAllowedError" ? "Autoplay is blocked by your browser. Press Play to listen." : "Unable to resume. Press Retry to reconnect."));
  }
  function toggleMute() { if (audio) audio.muted = !audio.muted; }

  function clearTimer() { clearTimeout(timer); timer = undefined; }
  function cleanup() {
    generation++;
    clearTimer();
    clearTimeout(retryTimer);
    clearTimeout(stableTimer);
    offline?.abort();
    hls?.destroy();
    hls = null;
    if (audio) {
      volume = audio.volume; muted = audio.muted;
      const previous = audio; audio = null;
      listeners?.abort();
      previous.pause(); previous.removeAttribute("src"); previous.load();
    }
  }
  function close() {
    cleanup();
    station = null; panel.hidden = true;
    clearSleep(); mediaSession();
    onChange("");
    trigger?.isConnected && trigger.focus();
    trigger = null;
  }
  function start(next, control, automatic = false) {
    cleanup();
    if (!automatic) { attempts = 0; sourceIndex = 0; }
    station = next; trigger = control;
    const sources = [...new Set([next.stream, ...(next.backups || [])].map(secureStream).filter(Boolean))];
    const source = sources[sourceIndex % (sources.length || 1)] || "";
    const maxRetries = Math.max(3, sources.length - 1);
    panel.hidden = false; title.textContent = next.name;
    let dataSaver = false;
    try { dataSaver = localStorage.getItem("radio-data-saver") === "1"; } catch {}
    if (!dataSaver) artwork.src = next.logo || "./logos/default.webp";
    else artwork.removeAttribute("src");
    fallback.hidden = !next.url;
    if (next.url) fallback.href = next.url;
    else fallback.removeAttribute("href");
    onChange(next.id); mediaSession();
    retry.disabled = false;
    if (!source) { message("No secure stream is configured."); return; }
    const version = generation;
    const current = element;
    listeners = new AbortController();
    const on = (type, handler) => current.addEventListener(type, handler, { signal: listeners.signal });
    audio = current;
    current.controls = true; current.preload = "none";
    current.setAttribute("controlslist", "nodownload noplaybackrate");
    current.setAttribute("aria-label", next.name + " live audio");
    current.volume = volume; current.muted = muted;
    on("volumechange", () => {
      if (audio !== current) return;
      volume = current.volume; muted = current.muted;
      try { localStorage.setItem(storageKey, JSON.stringify({volume, muted})); } catch {}
    });
    if (current.parentNode !== container) container.replaceChildren(current);
    const active = () => generation === version && audio === current;
    const stopWithError = (text) => {
      if (!active()) return;
      clearTimer();
      // Prevent a stalled or failed stream from retrying forever.
      cleanup();
      retry.disabled = false;
      if (navigator.onLine === false) {
        message("You're offline. Playback resumes when you reconnect.");
        offline = new AbortController();
        window.addEventListener("online", () => start(next, control), { once: true, signal: offline.signal });
        return;
      }
      if (attempts >= maxRetries) {
        message(text + " Press ⏭ for the next station.");
        let auto = false;
        try { auto = localStorage.getItem("radio-auto-next") === "1"; } catch {}
        if (auto && skips < 3) { skips++; onNavigate(1); }
        return;
      }
      attempts++; sourceIndex++;
      message(`Trying ${sources.length > 1 ? "another stream" : "to reconnect"} (${attempts}/${maxRetries})…`);
      retryTimer = setTimeout(() => start(next, control, true), attempts * 2000);
    };
    const arm = () => {
      if (timer !== undefined) return;
      timer = setTimeout(() => stopWithError("Stream did not respond. Retry or choose another station."), 15000);
    };
    const requestPlayback = () => {
      if (!active()) return;
      current.play().catch(error => {
        if (!active()) return;
        if (error.name === "NotAllowedError") {
          clearTimer(); message("Autoplay is blocked by your browser. Press Play to listen."); 
        } else if (error.name !== "AbortError") stopWithError("This stream could not play. Retry or choose another station.");
      });
    };
    on("playing", () => { if (active()) { clearTimer(); const first = !started; started = true; clearTimeout(stableTimer); stableTimer = setTimeout(() => { if (active() && !current.paused) { attempts = 0; skips = 0; } }, 30000); message("Live · Playing"); if (first) onPlaying(next.id); } });
    let paused = false, started = false;
    on("play", () => {
      if (!active()) return;
      if (paused) { // rejoin the live broadcast on the same element
        paused = false;
        if (hls) { if (hls.liveSyncPosition) current.currentTime = hls.liveSyncPosition; }
        else { current.load(); requestPlayback(); }
      }
      message("Connecting to live stream…"); arm();
    });
    on("waiting", () => { if (active() && !current.paused) { clearTimeout(stableTimer); message("Buffering live audio…"); arm(); } });
    on("stalled", () => { if (active() && !current.paused) { clearTimeout(stableTimer); message("Waiting for the station…"); arm(); } });
    on("pause", () => { if (active() && !current.ended && !current.error) { paused = started; clearTimer(); clearTimeout(stableTimer); message("Paused · Press Play to resume"); } });
    on("ended", () => stopWithError("The broadcast has ended. Retry to reconnect."));
    on("error", () => stopWithError("Station unavailable or unsupported by this browser. Retry to reconnect."));
    message("Connecting to live stream…"); arm();
    if (!isHls(source) || current.canPlayType("application/vnd.apple.mpegurl")) {
      current.src = source; requestPlayback();
      return;
    }
    if (!loadHls) { stopWithError("This browser cannot play this stream format."); return; }
    loadHls().then(Hls => {
      if (!active()) return;
      if (!Hls.isSupported()) { stopWithError("This browser cannot play this stream format."); return; }
      hls = new Hls({ enableWorker: true, lowLatencyMode: false, maxBufferLength: 20, backBufferLength: 0 });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) stopWithError("The station's live stream is unavailable or does not permit browser playback.");
      });
      hls.on(Hls.Events.MANIFEST_PARSED, requestPlayback);
      hls.loadSource(source); hls.attachMedia(current);
    }).catch(() => stopWithError("Live stream support could not load. Retry to reconnect."));
  }
  retry.addEventListener("click", () => { if (station) start(station, trigger); });
  stop.addEventListener("click", close);
  toggleButton.addEventListener("click", toggle);
  sleep.addEventListener("change", () => {
    const minutes = Number(sleep.value);
    clearSleep();
    if (![15,30,45,60,90,120].includes(minutes)) return;
    sleep.value = String(minutes);
    sleepDeadline = Date.now() + minutes * 60000;
    sleepTimeout = setTimeout(close, minutes * 60000);
    sleepInterval = setInterval(updateSleep, 1000);
    updateSleep();
  });
  window.addEventListener("pagehide", () => { cleanup(); clearSleep(); });
  window.addEventListener("pageshow", event => { if (event.persisted && station) message("Paused · Press Play to reconnect"); });
  return { play: start, stop: close, toggle, toggleMute, get activeId() { return station?.id || ""; } };
}
