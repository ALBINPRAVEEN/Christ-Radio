// Runs before the page paints, so there is no flash of the wrong theme.
(() => {
  const dark = matchMedia("(prefers-color-scheme: dark)");
  let choice = "system";
  try { const saved=localStorage.getItem("radio-theme"); if (["system","light","dark"].includes(saved)) choice=saved; } catch {}
  const apply = () => {
    const theme = choice === "system" ? (dark.matches ? "dark" : "light") : choice;
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? (document.documentElement.dataset.app === "malayalam" ? "#122c26" : "#1b122e") : "#ffffff");
  };
  apply();
  dark.addEventListener("change", apply);
  document.addEventListener("DOMContentLoaded", () => {
    const select = document.createElement("select");
    select.setAttribute("aria-label", "Theme");
    for (const [value, label] of [["system", "System"], ["light", "Light"], ["dark", "Dark"]]) select.add(new Option(label, value));
    select.value = choice;
    select.addEventListener("change", () => { choice = select.value; try { localStorage.setItem("radio-theme", choice); } catch {} apply(); });
    document.querySelector(".header-tools").append(select);
  });
})();
