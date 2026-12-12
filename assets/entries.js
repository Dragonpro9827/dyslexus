(() => {
  "use strict";
  const apiConfig = document
    .querySelector('meta[name="orbit-service"]')
    .content.trim();
  const admin = document.getElementById("admin-in");
  const studio = document.body.hasAttribute("data-studio");
  let service = studio ? location.origin : undefined;
  try {
    const url = new URL(studio ? location.origin : apiConfig);
    if (
      url.protocol === "https:" ||
      (url.protocol === "http:" &&
        ["localhost", "127.0.0.1"].includes(url.hostname))
    )
      service = url.origin;
  } catch {
    return;
  }
  if (!service) return;
  if (studio) admin.hidden = true;
  admin.href = service + "/admin";
  if (studio)
    document.getElementById("library-in").href = service + "/admin/library";

  const ID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
  const sections = [...document.querySelectorAll(".entry-list")];
  let entries;
  let settings;
  const renderedSections = new Map();
  let appliedMotion;

  function drawBoard(panel, blocks = []) {
    let board = panel.querySelector(".board");
    if (!board) {
      board = document.createElement("div");
      board.className = "board";
      panel.querySelector(".entry-list").before(board);
    }
    const state = JSON.stringify(blocks);
    if (board.dataset.state === state) return;
    board.dataset.state = state;
    const previous = new Map(
      [...board.children].map((node) => [node.dataset.key, node]),
    );
    const seen = new Set();
    let next = board.firstElementChild;
    for (const block of blocks) {
      const layer =
        previous.get(block.id) || element("div", undefined, "layer");
      previous.delete(block.id);
      // Older data can contain duplicate IDs. Keep each layer visible.
      seen.add(layer);
      layer.dataset.key = block.id;
      layer.style.left = block.x + "%";
      layer.style.top = block.y + "px";
      layer.style.width = block.w + "%";
      layer.style.minHeight = block.h + "px";
      layer.style.fontSize = block.size + "px";
      layer.style.color = block.color;
      const url = safeURL(block.url);
      const tag =
        block.kind === "image" && url
          ? "IMG"
          : block.kind === "code"
            ? "PRE"
            : block.kind === "link" && url
              ? "A"
              : "DIV";
      let content = layer.firstElementChild;
      if (
        content?.tagName !== tag ||
        !content.classList.contains("layer-content")
      ) {
        const replacement =
          tag === "IMG"
            ? image(url, block.text)
            : element(tag.toLowerCase(), block.text, "layer-text");
        replacement.classList.add("layer-content");
        if (content?.classList.contains("layer-content"))
          content.replaceWith(replacement);
        else layer.prepend(replacement);
        content = replacement;
      }
      if (tag === "IMG") {
        if (content.getAttribute("src") !== url) content.src = url;
        content.alt = block.text || "";
      } else {
        setText(content, block.text);
        if (tag === "A") content.href = url;
      }
      if (layer !== next) board.insertBefore(layer, next);
      next = layer.nextElementSibling;
    }
    for (const node of [...board.children]) if (!seen.has(node)) node.remove();
    board.observer?.disconnect();
    board.observer = new ResizeObserver(measure);
    for (const child of board.children) board.observer.observe(child);
    measure();
    if (studio)
      window.dispatchEvent(new CustomEvent("orbit:board", { detail: board }));

    function measure() {
      let bottom = 0;
      for (const node of board.children)
        bottom = Math.max(bottom, node.offsetTop + node.offsetHeight + 24);
      board.style.height = bottom + "px";
    }
  }

  function setText(node, value) {
    if (!node.isContentEditable && node.textContent !== value)
      node.textContent = value;
  }

  function applyDesign(settings) {
    if (!settings) return;
    document.body.dataset.background = settings.background;
    document.body.dataset.width = settings.width;
    document.body.style.setProperty(
      "--scene-intensity",
      settings.intensity / 100,
    );
    document.body.style.setProperty("--accent", settings.accent);
    document.title = settings.title;
    setText(document.querySelector(".page h1"), settings.title);
    const tagline = document.getElementById("site-tagline");
    setText(tagline, settings.tagline);
    tagline.hidden = !settings.tagline && !tagline.isContentEditable;
    if (appliedMotion !== settings.motion) {
      appliedMotion = settings.motion;
      window.dispatchEvent(
        new CustomEvent("orbit-motion", { detail: settings.motion }),
      );
    }
    for (const section of sections) {
      const panel = section.closest('[role="tabpanel"]');
      const options = settings.sections[section.dataset.section];
      setText(
        document.getElementById(panel.getAttribute("aria-labelledby")),
        options.label,
      );
      setText(panel.querySelector("h2"), options.heading);
      const intro = panel.querySelector(".section-intro");
      setText(intro, options.intro);
      intro.hidden = !options.intro && !intro.isContentEditable;
      section.dataset.layout = options.layout;
      drawBoard(panel, options.layers);
    }
  }

  if (!studio)
    fetch(service + "/api/site", { credentials: "omit" })
      .then(async (response) =>
        response.ok ? (await response.json()).settings : null,
      )
      .then((value) => {
        if (!settings && value) updateDesign(value);
      })
      .catch(() => {});

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  async function read(path) {
    const storageKey = "dx:public:" + service + path;
    try {
      const response = await fetch(service + "/api/entries" + path, {
        credentials: "omit",
        signal: AbortSignal.timeout(9000),
      });
      if (!response.ok) throw Error("Unavailable");
      const result = await response.json();
      if (!studio)
        try {
          localStorage.setItem(storageKey, JSON.stringify(result));
        } catch {}
      return result;
    } catch (error) {
      if (!studio)
        try {
          const saved = JSON.parse(localStorage.getItem(storageKey));
          if (saved) return { ...saved, offline: true };
        } catch {}
      throw error;
    }
  }
  const languageFor = {
    js: "JavaScript",
    mjs: "JavaScript",
    cjs: "JavaScript",
    ts: "TypeScript",
    tsx: "TypeScript",
    py: "Python",
    c: "C",
    h: "C",
    cpp: "C++",
    cc: "C++",
    cxx: "C++",
    hpp: "C++",
    m: "MATLAB",
    java: "Java",
    rs: "Rust",
    go: "Go",
    sh: "Shell",
    bash: "Shell",
    html: "HTML",
    htm: "HTML",
    xml: "XML",
    css: "CSS",
    json: "JSON",
    sql: "SQL",
    yaml: "YAML",
    yml: "YAML",
    md: "Markdown",
    txt: "Text",
  };
  const words = new Set(
    "abstract as assert auto await bool boolean break byte case catch char class const continue def default defer del do double elif else enum except export extends extern false False final finally float fn for foreach from func function global goto if impl import in include int interface is lambda let long match mod module mutable namespace new nil None nonlocal not null nullptr of or override package pass private protected pub public raise ref repeat require return select self short signed sizeof static str struct super switch this throw true True try type typedef typeof uint union unsafe unsigned use using var virtual void volatile where while with yield".split(
      " ",
    ),
  );

  function highlight(code, source, language) {
    if (language === "Text" || language === "Markdown") {
      code.textContent = source;
      return;
    }
    const comments = ["Python", "Shell", "YAML"].includes(language)
      ? "#[^\n]*"
      : language === "MATLAB"
        ? "%[^\n]*"
        : ["HTML", "XML"].includes(language)
          ? "<!--[\\s\\S]*?(?:-->|$)"
          : language === "SQL"
            ? "--[^\n]*|/\\*[\\s\\S]*?(?:\\*/|$)"
            : language === "JSON"
              ? "(?!)"
              : "//[^\n]*|/\\*[\\s\\S]*?(?:\\*/|$)";
    const tokens = new RegExp(
      "(?<comment>" +
        comments +
        ")|(?<string>\"(?:\\\\.|[^\"\\\\\n])*\"|'(?:\\\\.|[^'\\\\\n])*'|`(?:\\\\.|[^`\\\\])*`)|(?<number>\\b(?:0x[0-9a-fA-F]+|\\d+(?:\\.\\d+)?)(?:[eE][+-]?\\d+)?\\b)|(?<word>[A-Za-z_$][\\w$]*)",
      "g",
    );
    const fragment = document.createDocumentFragment();
    let end = 0;
    for (const match of source.matchAll(tokens)) {
      const { comment, string, number, word } = match.groups;
      const type = comment
        ? "comment"
        : string
          ? "string"
          : number
            ? "number"
            : words.has(word)
              ? "keyword"
              : null;
      if (!type) continue;
      fragment.append(
        source.slice(end, match.index),
        element("span", match[0], "syntax-" + type),
      );
      end = match.index + match[0].length;
    }
    fragment.append(source.slice(end));
    code.replaceChildren(fragment);
  }

  function fileBrowser(files) {
    const browser = element("div", undefined, "file-browser");
    const tree = element("nav", undefined, "file-tree");
    tree.setAttribute("aria-label", "Source files");
    const viewer = element("div", undefined, "file-viewer");
    const bar = element("div", undefined, "file-bar");
    const pathLabel = element("span", undefined, "file-path");
    const languageLabel = element("small");
    const copy = element("button", "Copy");
    const download = element("button", "Download");
    const pre = element("pre");
    pre.tabIndex = 0;
    pre.setAttribute("aria-label", "Source code");
    const code = element("code");
    pre.append(code);
    const wrap = element("button", "Wrap"),
      expand = element("button", "Expand");
    wrap.onclick = () => {
      pre.classList.toggle("wrapped");
      wrap.textContent = pre.classList.contains("wrapped") ? "Unwrap" : "Wrap";
    };
    expand.onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else browser.requestFullscreen?.().catch(() => {});
    };
    browser.onfullscreenchange = () =>
      (expand.textContent = document.fullscreenElement ? "Exit" : "Expand");
    if (!document.fullscreenEnabled) expand.hidden = true;
    bar.append(pathLabel, languageLabel, wrap, expand, copy, download);
    const feedback = element("p", "", "sr-only");
    feedback.setAttribute("role", "status");
    viewer.append(bar, pre, feedback);
    browser.append(tree, viewer);
    let active;
    let activeButton;
    const root = { folders: new Map(), files: [] };
    const leafButtons = [];
    for (const file of files) {
      const parts = file.path.split("/");
      const name = parts.pop();
      let folder = root;
      for (const part of parts) {
        if (!folder.folders.has(part))
          folder.folders.set(part, { folders: new Map(), files: [] });
        folder = folder.folders.get(part);
      }
      folder.files.push({ file, name });
    }
    function show(file, button) {
      active = file;
      activeButton?.setAttribute("aria-pressed", "false");
      activeButton = button;
      button.setAttribute("aria-pressed", "true");
      pathLabel.textContent = file.path;
      const extension = file.path
        .split("/")
        .at(-1)
        .split(".")
        .at(-1)
        .toLowerCase();
      languageLabel.textContent = Object.hasOwn(languageFor, extension)
        ? languageFor[extension]
        : "Text";
      highlight(code, file.text, languageLabel.textContent);
      feedback.textContent = "";
      pre.scrollTo(0, 0);
    }
    function renderFolder(folder, parent) {
      const list = element("ul");
      for (const [name, subfolder] of [...folder.folders].sort(([a], [b]) =>
        a.localeCompare(b),
      )) {
        const row = element("li");
        const details = element("details");
        details.append(element("summary", name));
        renderFolder(subfolder, details);
        row.append(details);
        list.append(row);
      }
      for (const { file, name } of folder.files.sort((a, b) =>
        a.name.localeCompare(b.name),
      )) {
        const row = element("li");
        const button = element("button", name);
        button.type = "button";
        button.setAttribute("aria-pressed", "false");
        button.title = file.path;
        button.addEventListener("click", () => show(file, button));
        row.append(button);
        list.append(row);
        leafButtons.push({ file, button });
      }
      parent.append(list);
    }
    renderFolder(root, tree);
    const first =
      leafButtons.find(({ file }) => /(?:^|\/)README\.md$/i.test(file.path)) ||
      leafButtons[0];
    if (first) {
      for (
        let ancestor = first.button.parentElement;
        ancestor !== tree;
        ancestor = ancestor.parentElement
      ) {
        if (ancestor.tagName === "DETAILS") ancestor.open = true;
      }
      show(first.file, first.button);
    }
    copy.type = "button";
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(active.text);
        feedback.textContent = "Source copied.";
        copy.textContent = "Copied";
        setTimeout(() => {
          copy.textContent = "Copy";
        }, 1000);
      } catch {
        feedback.textContent =
          "Clipboard unavailable. The source can be selected or downloaded.";
        pre.focus();
        const selection = getSelection();
        const range = document.createRange();
        range.selectNodeContents(code);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
    download.type = "button";
    download.addEventListener("click", () => {
      const url = URL.createObjectURL(
        new Blob([active.text], { type: "text/plain;charset=utf-8" }),
      );
      const link = element("a");
      link.href = url;
      link.download = active.path.split("/").at(-1);
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
    });
    return browser;
  }

  function safeURL(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password
        ? url.href
        : "";
    } catch {
      return "";
    }
  }

  function image(url, alt, className = "entry-image") {
    const node = element("img", undefined, className);
    node.alt = alt || "";
    node.loading = "lazy";
    node.referrerPolicy = "no-referrer";
    node.src = url;
    return node;
  }

  function appendBlocks(container, blocks) {
    for (const block of blocks || []) {
      const url = safeURL(block.url);
      if (block.type === "heading" && block.label)
        container.append(element("h3", block.label));
      if (block.type === "text" && block.text)
        container.append(element("p", block.text, "entry-body"));
      if (block.type === "code" && block.text) {
        const pre = element("pre", undefined, "entry-code");
        pre.tabIndex = 0;
        pre.append(element("code", block.text));
        container.append(pre);
      }
      if (block.type === "link" && url) {
        const link = element(
          "a",
          block.label || new URL(url).hostname,
          "entry-link",
        );
        link.href = url;
        link.rel = "noopener noreferrer";
        link.target = "_blank";
        container.append(link);
      }
      if (block.type === "image" && url)
        container.append(image(url, block.label));
    }
  }

  function renderEntryContent(content, entry, layout) {
    const design = entry.design || {};
    const sourceFiles = Array.isArray(entry.files)
      ? entry.files.filter((file) => file.path)
      : [];
    const files = sourceFiles.length ? fileBrowser(sourceFiles) : null;
    content.replaceChildren();
    content.dataset.template = design.layout || "article";
    if (design.layout === "code" && files) content.append(files);
    const primaryImage = safeURL(design.cover);
    if (primaryImage && layout !== "cards")
      content.append(image(primaryImage, design.coverAlt));
    if (entry.body) content.append(element("p", entry.body, "entry-body"));
    appendBlocks(content, design.blocks);
    if (files && design.layout !== "code") content.append(files);
  }

  function entryRow(item, layout, draft) {
    const details = element("details", undefined, "published-entry");
    details.classList.toggle("is-featured", Boolean(item.featured));
    const summary = element("summary", item.title);
    if (item.featured)
      summary.append(element("span", "Featured", "entry-label"));
    details.append(summary);
    const cover = safeURL(item.cover);
    if (cover && layout === "cards")
      details.append(image(cover, item.coverAlt, "entry-thumb"));
    if (item.summary || item.tags?.length) {
      const meta = element("div", undefined, "entry-meta");
      if (item.summary)
        meta.append(element("p", item.summary, "entry-summary"));
      if (item.tags?.length) {
        const tags = element("div", undefined, "entry-tags");
        tags.append(...item.tags.map((tag) => element("span", tag)));
        meta.append(tags);
      }
      details.append(meta);
    }
    const content = element("div", undefined, "entry-content");
    details.append(content);
    let loaded = false;
    let loading = false;
    details.addEventListener("toggle", async () => {
      if (draft || !details.open || loaded || loading) return;
      loading = true;
      content.replaceChildren(element("p", "Loading…"));
      try {
        const entry = await read("/" + item.id);
        renderEntryContent(content, entry, layout);
        if (entry.offline)
          content.prepend(element("small", "Saved copy · offline"));
        loaded = !entry.offline;
      } catch {
        const retry = element("button", "Retry");
        retry.onclick = () => {
          details.open = false;
          requestAnimationFrame(() => (details.open = true));
        };
        content.replaceChildren(
          element("p", "Could not load this entry."),
          retry,
        );
      } finally {
        loading = false;
      }
    });
    if (!studio || draft) return details;
    const shell = element("div", undefined, "studio-entry");
    shell.dataset.entryId = item.id;
    const edit = element("button", "Edit", "studio-entry-action");
    edit.type = "button";
    edit.setAttribute("aria-label", "Edit " + item.title);
    edit.addEventListener("click", () =>
      window.dispatchEvent(
        new CustomEvent("orbit:edit-entry", { detail: item }),
      ),
    );
    shell.append(details, edit);
    return shell;
  }

  function orderEntries(items, sort) {
    if (sort === "title")
      return items.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "recent") return items;
    return items.sort(
      (a, b) =>
        Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
        (a.position ?? 100) - (b.position ?? 100),
    );
  }

  function renderSection(section) {
    if (!entries) return;
    const id = section.dataset.section;
    const options = settings?.sections[id];
    let items = entries.filter(
      (entry) => entry.section === id && ID.test(entry.id),
    );
    renderedSections.set(id, [options?.layout, options?.sort]);
    if (!items.length) {
      const label = section
        .closest('[role="tabpanel"]')
        .querySelector("h2").textContent;
      const message =
        id === "projects"
          ? "No projects published yet."
          : "No notes published for " + label + " yet.";
      section.replaceChildren(element("p", message, "empty-section"));
      if (studio)
        window.dispatchEvent(
          new CustomEvent("orbit:entries-rendered", { detail: id }),
        );
      return;
    }
    const open = studio
      ? new Set(
          [...section.querySelectorAll(".studio-entry")]
            .filter((row) => row.querySelector("details").open)
            .map((row) => row.dataset.entryId),
        )
      : new Set();
    const ordered = orderEntries(items, options?.sort);
    const rows = ordered.map((item) => {
      const row = entryRow(item, options?.layout);
      if (open.has(item.id))
        (studio ? row.querySelector("details") : row).open = true;
      return row;
    });
    section.replaceChildren(...rows);
    if (!studio) browse(section, ordered, rows);
    if (options?.layout === "open" && !open.size)
      (studio ? rows[0].querySelector("details") : rows[0]).open = true;
    if (studio)
      window.dispatchEvent(
        new CustomEvent("orbit:entries-rendered", { detail: id }),
      );
  }

  function updateDesign(next) {
    settings = next;
    applyDesign(settings);
    for (const section of sections) {
      const key = section.dataset.section;
      const before = renderedSections.get(key);
      const after = settings.sections[key];
      if (!before || before[0] !== after.layout || before[1] !== after.sort)
        renderSection(section);
    }
  }

  function browse(section, items, rows) {
    const id = section.dataset.section,
      projects = id === "projects";
    const parent = section.parentElement;
    parent.querySelector(".browse")?.remove();
    const tools = element("div", undefined, "browse");
    const search = element("input"),
      filter = element("select"),
      count = element("small");
    search.type = "search";
    search.placeholder = projects ? "Search projects" : "Search notes";
    search.setAttribute("aria-label", search.placeholder);
    filter.setAttribute("aria-label", "Filter by tag");
    filter.add(new Option("All tags", ""));
    const tags = new Set(items.flatMap((item) => item.tags || []));
    for (const tag of [...tags].sort()) filter.add(new Option(tag, tag));
    filter.hidden = !tags.size;
    const tokens = items.map((item) =>
      [item.title, item.summary, ...(item.tags || [])].join(" ").toLowerCase(),
    );
    function apply() {
      let n = 0;
      rows.forEach((row, i) => {
        row.hidden =
          !tokens[i].includes(search.value.trim().toLowerCase()) ||
          (!!filter.value && !items[i].tags?.includes(filter.value));
        if (!row.hidden) n++;
      });
      count.textContent = n + " / " + items.length;
    }
    tools.append(search, filter, count);
    section.before(tools);
    search.oninput = filter.onchange = apply;
    apply();
    const url = new URL(location.href);
    rows.forEach((row, i) => {
      const item = items[i],
        actions = element("div", undefined, "actions");
      const link = element("button", "Copy link");
      link.onclick = async () => {
        const address = new URL(location.href);
        address.search = "";
        address.hash = id;
        address.searchParams.set("entry", item.id);
        try {
          await navigator.clipboard.writeText(address.href);
          link.textContent = "Copied";
        } catch {
          prompt("Entry URL", address.href);
        }
      };
      actions.append(link);
      if (!projects) {
        for (const [delta, label] of [
          [-1, "Previous"],
          [1, "Next"],
        ]) {
          const btn = element("button", label);
          btn.onclick = () => {
            let k = i + delta;
            while (rows[k]?.hidden) k += delta;
            if (rows[k]) {
              rows[k].open = true;
              rows[k].scrollIntoView({ block: "start" });
            }
          };
          if (rows[i + delta]) actions.append(btn);
        }
      }
      row.append(actions);
      if (
        url.searchParams.get("entry") === item.id &&
        location.hash === "#" + id
      ) {
        row.open = true;
        requestAnimationFrame(() => row.scrollIntoView());
      }
    });
  }

  async function refreshEntries() {
    const data = await read("");
    entries = data.entries;
    if (data.offline)
      for (const section of sections)
        section.before(element("small", "Saved listing · offline"));
    sections.forEach(renderSection);
  }

  if (studio) {
    for (const section of sections) {
      const heading = section.closest('[role="tabpanel"]').querySelector("h2");
      const editSection = element("button", "⋯", "studio-section-action");
      editSection.setAttribute("aria-label", "Section settings");
      editSection.setAttribute("aria-controls", "section-menu");
      editSection.setAttribute("aria-expanded", "false");
      editSection.type = "button";
      editSection.addEventListener("click", () =>
        window.dispatchEvent(
          new CustomEvent("orbit:edit-section", {
            detail: editSection,
          }),
        ),
      );
      heading.after(editSection);
    }
    window.addEventListener("orbit:design-preview", (event) =>
      updateDesign(event.detail),
    );
    window.addEventListener("orbit:entry-preview", (event) => {
      const target = document.getElementById("entry-preview");
      const entry = event.detail;
      target.replaceChildren();
      if (!entry) return;
      const design = entry.design || {};
      const layout = settings?.sections[entry.section]?.layout;
      const row = entryRow(
        { ...entry, ...design, title: entry.title || "Untitled entry" },
        layout,
        true,
      );
      renderEntryContent(row.querySelector(".entry-content"), entry, layout);
      row.open = true;
      target.append(row);
    });
    window.addEventListener("orbit:published", () =>
      refreshEntries().catch(() => {}),
    );
  }

  function start() {
    refreshEntries().catch(() => {
      for (const section of sections) {
        const retry = element("button", "Retry");
        retry.onclick = start;
        section.replaceChildren(element("p", "Could not load entries."), retry);
      }
    });
  }
  if (location.hash && location.hash !== "#library") start();
  else {
    let pending = true;
    const load = () => {
      if (pending) {
        pending = false;
        start();
      }
    };
    for (const tab of document.querySelectorAll(".tabs button"))
      if (tab.id !== "tab-library") {
        tab.addEventListener("pointerenter", load);
        tab.addEventListener("click", load);
      }
    setTimeout(load, 700);
  }
})();
