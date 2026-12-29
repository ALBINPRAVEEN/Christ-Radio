// Keeps the main screen simple: advanced controls fold away and the mini-player expands on demand.
const fold = (node, label, className) => {
  if (!node) return;
  const details = document.createElement("details"), summary = document.createElement("summary");
  details.className = className; summary.textContent = label;
  node.before(details); details.append(summary, node);
};
fold(document.querySelector(".catalog-tools"), "Filters & sort", "filter-panel");
fold(document.querySelector(".tools"), "More tools", "more-tools");
const player = document.querySelector("#radio-player");
const expand = document.createElement("button");
expand.type = "button"; expand.className = "expand"; expand.textContent = "⌃";
expand.setAttribute("aria-label", "More player controls"); expand.setAttribute("aria-expanded", "false");
expand.addEventListener("click", () => {
  const open = player.classList.toggle("expanded");
  expand.setAttribute("aria-expanded", String(open)); expand.textContent = open ? "⌄" : "⌃";
});
document.querySelector(".live-station").after(expand);
// Leave room under the page so the fixed player never hides content.
new ResizeObserver(() => {
  const height = player.hidden || document.body.classList.contains("car-mode") ? 0 : player.offsetHeight;
  document.body.style.setProperty("--player-h", height + "px");
}).observe(player);
