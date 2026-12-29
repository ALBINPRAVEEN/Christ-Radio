// Playback uses the browser's media element and the original broadcaster stream.
// No media is fetched until the listener chooses Play. No app-side proxy.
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
export function createRadioPlayer({ onChange = () => {}, onPlaying = () => {}, loadHls } = {}) {
  const panel = document.querySelector("#radio-player");
  const title = document.querySelector("#player-title");
  const status = document.querySelector("#player-status");
  const container = document.querySelector("#player-audio");
  const retry = document.querySelector("#retry-player");
  const stop = document.querySelector("#close-player");
  const fallback = document.querySelector("#player-fallback");
  const artwork = document.querySelector("#player-art");
  const sleep = document.querySelector("#sleep-timer");
  let sleepTimeout;
  let station, audio, hls, trigger, timer, generation = 0, volume = 0.7, muted = false;

  function message(value) { status.textContent = value; }
  function clearTimer() { clearTimeout(timer); }
  function cleanup() {
    generation++;
    clearTimer();
    hls?.destroy();
    hls = null;
    if (audio) {
      volume = audio.volume; muted = audio.muted;
      const previous = audio; audio = null;
      previous.pause(); previous.removeAttribute("src"); previous.load();
      container.replaceChildren();
    }
  }
  function close() {
    cleanup();
    station = null; panel.hidden = true;
    clearTimeout(sleepTimeout); sleep.value = "0";
    onChange("");
    trigger?.isConnected && trigger.focus();
    trigger = null;
  }
  function start(next, control) {
    cleanup();
    station = next; trigger = control;
    const source = secureStream(next.stream);
    panel.hidden = false; title.textContent = next.name;
    artwork.src = next.logo || "./logos/default.webp";
    fallback.hidden = !next.url;
    if (next.url) fallback.href = next.url;
    else fallback.removeAttribute("href");
    onChange(next.id);
    retry.disabled = false;
    if (!source) { message("No secure stream is configured."); return; }
    const version = generation;
    const current = document.createElement("audio");
    audio = current;
    current.controls = true; current.preload = "none";
    current.setAttribute("controlslist", "nodownload noplaybackrate");
    current.setAttribute("aria-label", next.name + " live audio");
    current.volume = volume; current.muted = muted;
    container.replaceChildren(current);
    const active = () => generation === version && audio === current;
    const stopWithError = (text) => {
      if (!active()) return;
      clearTimer();
      // Prevent a stalled or failed stream from retrying forever.
      cleanup();
      message(text); retry.disabled = false;
    };
    const arm = () => {
      clearTimer();
      timer = setTimeout(() => stopWithError("Stream did not respond. Retry or choose another station."), 18000);
    };
    const requestPlayback = () => {
      if (!active()) return;
      current.play().catch(error => {
        if (!active()) return;
        if (error.name === "NotAllowedError") {
          clearTimer(); message("Press Play in the audio controls to listen."); 
        } else if (error.name !== "AbortError") stopWithError("This stream could not play. Retry or choose another station.");
      });
    };
    current.addEventListener("playing", () => { if (active()) { clearTimer(); message("Live · Playing"); onPlaying(next.id); } });
    current.addEventListener("play", () => { if (active()) { message("Connecting to live stream…"); arm(); } });
    current.addEventListener("waiting", () => { if (active() && !current.paused) { message("Buffering live audio…"); arm(); } });
    current.addEventListener("stalled", () => { if (active() && !current.paused) { message("Waiting for the station…"); arm(); } });
    current.addEventListener("pause", () => { if (active()) { clearTimer(); message("Paused · Press Play to resume"); } });
    current.addEventListener("ended", () => stopWithError("The broadcast has ended. Retry to reconnect."));
    current.addEventListener("error", () => stopWithError("Station unavailable or unsupported by this browser. Retry to reconnect."));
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
  sleep.addEventListener("change", () => {
    clearTimeout(sleepTimeout);
    const minutes = Number(sleep.value);
    if ([15,30,60].includes(minutes)) sleepTimeout = setTimeout(close, minutes * 60000);
  });
  window.addEventListener("pagehide", cleanup);
  return { play: start, stop: close, get activeId() { return station?.id || ""; } };
}
