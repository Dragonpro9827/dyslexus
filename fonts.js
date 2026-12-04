// Font choices for reading text and for the interface. Runs in <head> so the
// chosen fonts start loading before the page is drawn. The settings page uses
// window.fontChoices (see font-settings.js).
(() => {
  // group:  which heading the font is listed under in Settings.
  // style:  the generic fallback family.
  // axes:   Google Fonts weight axis to request.
  // source: "fontsource" for OpenDyslexic (not on Google Fonts),
  //         "device" for fonts that are already installed (`stack` is used as is).
  const font = (id, name, group, style, axes) => ({ id, name, group, style, axes });
  const deviceFont = (id, name, style, stack) => ({
    id,
    name,
    group: "device",
    style,
    source: "device",
    stack,
  });

  const list = [
    font("atkinson", "Atkinson Hyperlegible Next", "easy", "sans", "wght@200..800"),
    font("lexend", "Lexend", "easy", "sans", "wght@100..900"),
    {
      id: "opendyslexic",
      name: "OpenDyslexic",
      group: "easy",
      style: "sans",
      source: "fontsource",
    },
    font("andika", "Andika", "easy", "sans", "wght@400;700"),
    font("comicneue", "Comic Neue", "easy", "sans", "wght@300;400;700"),
    font("literata", "Literata", "serif", "serif", "wght@200..900"),
    font("newsreader", "Newsreader", "serif", "serif", "wght@200..800"),
    font("charis", "Charis SIL", "serif", "serif", "wght@400;700"),
    font("gentium", "Gentium Book Plus", "serif", "serif", "wght@400;700"),
    font("brygada", "Brygada 1918", "serif", "serif", "wght@400..700"),
    font("crimson", "Crimson Pro", "serif", "serif", "wght@200..900"),
    font("garamond", "EB Garamond", "serif", "serif", "wght@400..800"),
    font("baskerville", "Libre Baskerville", "serif", "serif", "wght@400;700"),
    font("spectral", "Spectral", "serif", "serif", "wght@400;500;600;700"),
    font("alegreya", "Alegreya", "serif", "serif", "wght@400..900"),
    font("vollkorn", "Vollkorn", "serif", "serif", "wght@400..900"),
    font("bitter", "Bitter", "serif", "serif", "wght@100..900"),
    font("zilla", "Zilla Slab", "serif", "serif", "wght@400;500;600;700"),
    font("sourceserif", "Source Serif 4", "serif", "serif", "wght@200..900"),
    font("plex", "IBM Plex Sans", "sans", "sans", "wght@100..700"),
    font("fira", "Fira Sans", "sans", "sans", "wght@400;500;600;700"),
    font("sourcesans", "Source Sans 3", "sans", "sans", "wght@200..900"),
    font("publicsans", "Public Sans", "sans", "sans", "wght@100..900"),
    font("franklin", "Libre Franklin", "sans", "sans", "wght@100..900"),
    font("worksans", "Work Sans", "sans", "sans", "wght@100..900"),
    font("karla", "Karla", "sans", "sans", "wght@200..800"),
    font("rubik", "Rubik", "sans", "sans", "wght@300..900"),
    font("overpass", "Overpass", "sans", "sans", "wght@100..900"),
    font("hanken", "Hanken Grotesk", "sans", "sans", "wght@100..900"),
    font("redhat", "Red Hat Text", "sans", "sans", "wght@300..700"),
    font("nunito", "Nunito", "sans", "sans", "wght@200..1000"),
    font("inter", "Inter", "sans", "sans", "wght@100..900"),
    deviceFont(
      "charter",
      "Charter",
      "serif",
      'Charter,"Bitstream Charter","Sitka Text",Cambria,Georgia,serif',
    ),
    deviceFont("georgia", "Georgia", "serif", "Georgia,serif"),
    deviceFont(
      "palatino",
      "Palatino",
      "serif",
      '"Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif',
    ),
    deviceFont("verdana", "Verdana", "sans", "Verdana,Tahoma,sans-serif"),
    deviceFont(
      "comicsans",
      "Comic Sans",
      "sans",
      '"Comic Sans MS","Comic Neue",system-ui,sans-serif',
    ),
    deviceFont("system", "System", "sans", 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'),
  ];
  const defaults = { text: "literata", ui: "atkinson" };
  const keys = { text: "libraryFontText", ui: "libraryFontUi" };
  const dyslexic = "https://cdn.jsdelivr.net/npm/@fontsource/opendyslexic@5.3.0/";

  const find = (id) => list.find((entry) => entry.id === id);

  // CSS font-family value for a font. `prefix` names the small preview copy
  // that the settings page loads (e.g. "Preview Lexend").
  function stack(entry, prefix) {
    if (entry.source === "device") {
      return entry.stack;
    }
    const fallback = entry.style === "serif" ? "Georgia,serif" : "system-ui,sans-serif";
    return '"' + (prefix || "") + entry.name + '",' + fallback;
  }

  // The font chosen for "text" or "ui", or the default.
  function chosen(target) {
    let entry = null;
    try {
      entry = find(localStorage.getItem(keys[target]));
    } catch {}
    return entry || find(defaults[target]);
  }

  // Adds, updates or (with no href) removes a <link rel="stylesheet" id=...>.
  function setStylesheet(id, href) {
    let link = document.getElementById(id);
    if (!href) {
      if (link) {
        link.remove();
      }
      return;
    }
    if (!link) {
      link = document.createElement("link");
      link.rel = "stylesheet";
      link.id = id;
      document.head.appendChild(link);
    }
    if (link.getAttribute("href") !== href) {
      link.href = href;
    }
  }

  function apply() {
    const style = document.documentElement.style;
    const googleFonts = [];
    let needsDyslexic = false;
    ["text", "ui"].forEach((target) => {
      const entry = chosen(target);
      style.setProperty("--" + target + "-font", stack(entry));
      if (entry.source === "fontsource") {
        needsDyslexic = true;
      } else if (entry.source !== "device" && !googleFonts.includes(entry)) {
        googleFonts.push(entry);
      }
    });
    setStylesheet(
      "font-css",
      googleFonts.length
        ? "https://fonts.googleapis.com/css2?" +
            googleFonts
              .map((entry) => "family=" + entry.name.replace(/ /g, "+") + ":" + entry.axes)
              .join("&") +
            "&display=swap"
        : null,
    );
    setStylesheet("font-dys", needsDyslexic && dyslexic + "latin-400.css");
    setStylesheet("font-dys-bold", needsDyslexic && dyslexic + "latin-700.css");
  }

  window.fontChoices = { list, defaults, keys, stack, chosen, apply, dyslexic };
  apply();
})();
