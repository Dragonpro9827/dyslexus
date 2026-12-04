// Runs in <head> before the page is drawn, so the saved theme and maths size
// apply straight away instead of flashing the defaults first.
(() => {
  const root = document.documentElement;

  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem("libraryTheme");
  } catch {}
  root.dataset.theme =
    savedTheme || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  document.getElementById("theme-color").content =
    root.dataset.theme === "light" ? "#faf9f6" : "#111111";

  try {
    if (localStorage.getItem("libraryMathSize") === "large") {
      root.dataset.math = "large";
    }
  } catch {}
})();
