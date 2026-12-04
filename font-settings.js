// Settings → Fonts: pick the reading font and the interface font.
// Each card previews its font using a tiny subset that is only downloaded once
// the section scrolls into view.
(() => {
  const fonts = window.fontChoices;
  const box = byId("font-groups");
  const targets = document.querySelectorAll("[data-font-target]");
  const groups = [
    ["easy", "Made for easier reading"],
    ["serif", "Serif"],
    ["sans", "Sans serif"],
    ["device", "Already on your device, nothing to download"],
  ];
  const sample = "Solve 3x + 2 = 11 for x";
  let target = "text";
  let previews = false;
  function previewStack(font) {
    return font.source ? fonts.stack(font) : fonts.stack(font, "Preview ");
  }
  function render() {
    const current = fonts.chosen(target).id;
    box.innerHTML = groups
      .map(
        (group) =>
          '<h3 class="font-group">' +
          group[1] +
          '</h3><div class="font-cards" role="radiogroup" aria-label="' +
          group[1] +
          '">' +
          fonts.list
            .filter((font) => font.group === group[0])
            .map(
              (font) =>
                '<button type="button" role="radio" data-font="' +
                font.id +
                '" aria-checked="' +
                (font.id === current) +
                "\" style='font-family:" +
                previewStack(font) +
                '\'><span class="font-name">' +
                font.name +
                (font.id === fonts.defaults[target] ? "<small>default</small>" : "") +
                '</span><span class="font-sample">' +
                sample +
                "</span></button>",
            )
            .join("") +
          "</div>",
      )
      .join("");
  }
  function loadPreviews() {
    if (previews) {
      return;
    }
    previews = true;
    const webFonts = fonts.list.filter((font) => !font.source);
    const chars = [...new Set(webFonts.map((font) => font.name).join("") + sample)].join("");
    fetch(
      "https://fonts.googleapis.com/css2?" +
        webFonts.map((font) => "family=" + font.name.replace(/ /g, "+")).join("&") +
        "&text=" +
        encodeURIComponent(chars) +
        "&display=swap",
    )
      .then((response) => (response.ok ? response.text() : ""))
      .then(
        (css) => {
          const style = document.createElement("style");
          style.textContent = css.replace(/font-family:\s*'([^']+)'/g, "font-family:'Preview $1'");
          document.head.appendChild(style);
        },
        () => {},
      );
    const dyslexicCss = document.createElement("link");
    dyslexicCss.rel = "stylesheet";
    dyslexicCss.href = fonts.dyslexic + "latin-400.css";
    document.head.appendChild(dyslexicCss);
  }
  render();
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries, observer) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        loadPreviews();
        observer.disconnect();
      }
    }).observe(box);
  } else {
    loadPreviews();
  }
  targets.forEach((button) => {
    button.addEventListener("click", () => {
      target = button.dataset.fontTarget;
      targets.forEach((other) => {
        other.setAttribute("aria-checked", String(other === button));
      });
      render();
    });
  });
  box.addEventListener("click", (event) => {
    const button = event.target.closest("[data-font]");
    if (!button) {
      return;
    }
    try {
      if (button.dataset.font === fonts.defaults[target]) {
        localStorage.removeItem(fonts.keys[target]);
      } else {
        localStorage.setItem(fonts.keys[target], button.dataset.font);
      }
    } catch {}
    fonts.apply();
    box.querySelectorAll("[data-font]").forEach((other) => {
      other.setAttribute("aria-checked", String(other === button));
    });
  });
  window.addEventListener("storage", (event) => {
    if (event.key && event.key.startsWith("libraryFont")) {
      fonts.apply();
      render();
    }
  });
})();
