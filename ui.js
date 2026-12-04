// Toast messages, the colour theme, and turning a question into HTML.

const toast = byId("toast");

const toastText = byId("toast-text");

const toastAction = byId("toast-action");

const supportsPopover = typeof toast.showPopover === "function";

let toastTimer = null;

let toastCallback = null;

function showToast(text, actionLabel, action) {
  toastText.textContent = text;
  toastAction.hidden = !action;
  toastAction.textContent = actionLabel || "";
  toastCallback = action || null;
  if (supportsPopover && toast.matches(":popover-open")) {
    toast.hidePopover();
  }
  const parent = editor.open ? editor : document.body;
  if (toast.parentNode !== parent) {
    parent.appendChild(toast);
  }
  if (supportsPopover) {
    toast.showPopover();
  } else {
    toast.classList.add("shown");
  }
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, action ? 8000 : 4000);
}

function hideToast() {
  clearTimeout(toastTimer);
  toastCallback = null;
  if (supportsPopover) {
    if (toast.matches(":popover-open")) {
      toast.hidePopover();
    }
  } else {
    toast.classList.remove("shown");
  }
}

toastAction.addEventListener("click", () => {
  const callback = toastCallback;
  hideToast();
  if (callback) {
    callback();
  }
});

const themeChoices = document.querySelectorAll("[data-theme-choice]");

const systemLight = matchMedia("(prefers-color-scheme: light)");

function savedTheme() {
  try {
    return localStorage.getItem("libraryTheme") || "system";
  } catch {
    return "system";
  }
}

function applyTheme(choice) {
  const theme = choice === "system" ? (systemLight.matches ? "light" : "dark") : choice;
  document.documentElement.dataset.theme = theme;
  byId("theme-color").content = theme === "light" ? "#faf9f6" : "#111111";
  themeChoices.forEach((button) => {
    button.setAttribute("aria-checked", String(button.dataset.themeChoice === choice));
  });
}

function scanTopLevel(tex, visit) {
  let braces = 0;
  let environments = 0;
  for (let i = 0; i < tex.length; i++) {
    const char = tex[i];
    if (char !== "\\") {
      if (char === "{") {
        braces++;
      } else if (char === "}") {
        braces--;
      } else if (braces === 0 && environments === 0 && visit(i, char) === false) {
        return;
      }
    } else {
      if (tex.startsWith("\\begin{", i)) {
        environments++;
      } else if (tex.startsWith("\\end{", i)) {
        environments--;
      } else if (
        tex[i + 1] === "\\" &&
        braces === 0 &&
        environments === 0 &&
        visit(i, "\\\\") === false
      ) {
        return;
      }
      i++;
    }
  }
}

function hasOwnAlignment(tex) {
  if (/\\begin\{(aligned|align\*?|alignat\*?|gathered|split)\}/.test(tex)) {
    return true;
  }
  let found = false;
  scanTopLevel(tex, (index, token) => {
    if (token === "&") {
      found = true;
      return false;
    }
  });
  return found;
}

function alignWorking(tex) {
  const body = tex
    .trim()
    .replace(/\\\\\s*$/, "")
    .trim();
  if (!body || hasOwnAlignment(body)) {
    return body;
  }
  const breaks = [];
  scanTopLevel(body, (index, token) => {
    if (token === "\\\\") {
      breaks.push(index);
    }
  });
  const lines = [];
  let start = 0;
  breaks.forEach((index) => {
    lines.push(body.slice(start, index));
    start = index + 2;
  });
  lines.push(body.slice(start));
  return (
    "\\begin{aligned}" +
    lines
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        let equals = -1;
        scanTopLevel(line, (index, token) => {
          if (token === "=") {
            equals = index;
            return false;
          }
        });
        return equals === -1 ? "&" + line : line.slice(0, equals) + "&" + line.slice(equals);
      })
      .join(" \\\\\n") +
    "\\end{aligned}"
  );
}

function inlineText(text) {
  return escapeHtml(text)
    .replace(/\$\$[^$]+\$\$|\$[^$]+\$/g, '<span class="tex">$&</span>')
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>");
}

function blocksHtml(text, label) {
  const source = String(text || "").trim();
  if (!source) {
    return "";
  }
  const labelHtml = label ? '<span class="note-label">' + label + "</span> " : "";
  let html = "";
  source.split(/\n\s*\n/).forEach((block, index) => {
    const lines = block.split("\n");
    const prefix = index === 0 ? labelHtml : "";
    if (lines.every((line) => /^\s*[-•]\s+/.test(line))) {
      if (prefix) {
        html += "<p>" + prefix + "</p>";
      }
      html +=
        "<ul>" +
        lines
          .map((line) => "<li>" + inlineText(line.replace(/^\s*[-•]\s+/, "")) + "</li>")
          .join("") +
        "</ul>";
    } else {
      html += "<p>" + prefix + inlineText(block) + "</p>";
    }
  });
  return html;
}

function promptParts(prompt) {
  const blocks = prompt.trim().split(/\n\s*\n/);
  return {
    head: blocks[0] ? `<h2>${inlineText(blocks[0])}</h2>` : "",
    rest: blocksHtml(blocks.slice(1).join("\n\n")),
  };
}

function questionHtml(question, isPreview, options) {
  options = options || {};
  const page = question.page.trim();
  const course = options.course || (currentRoute && currentRoute.course);
  const pageHtml = page
    ? course && books.forCourse(course.id).length
      ? `<a class="book-link" href="#${course.id}/books/last/${encodeURIComponent(page)}" title="Open the book at this page">p. ${escapeHtml(page)}</a>`
      : `<span>p. ${escapeHtml(page)}</span>`
    : "";
  const meta =
    (question.chapter.trim() ? `<span>${escapeHtml(question.chapter)}</span>` : "") +
    (question.reference.trim()
      ? `<span class="problem-reference">${escapeHtml(/^\d+[a-z]?$/i.test(question.reference.trim()) ? "Question " + question.reference.trim() : question.reference)}</span>`
      : "") +
    pageHtml;
  const photoUrl = question.photo && photoUrls.get(question.photo);
  const parts = promptParts(question.prompt);
  const questionPart = [
    meta && `<p class="problem-meta">${meta}</p>`,
    parts.head,
    question.equation.trim() &&
      `<div class="equation">\\(${escapeHtml(question.equation.trim())}\\)</div>`,
    parts.rest,
  ].join("");
  const answerPart = [
    question.solutionEquation.trim() &&
      `<div class="working">\\[${escapeHtml(alignWorking(question.solutionEquation))}\\]</div>`,
    question.notes.trim() && `<div class="note">${blocksHtml(question.notes)}</div>`,
    photoUrl &&
      `<div class="photo-space"><button class="photo-button" type="button" data-zoom aria-label="Enlarge the handwritten solution"><img src="${escapeHtml(photoUrl)}" alt="Handwritten answer for ${escapeHtml(questionLabel(question))}"></button></div>`,
  ].join("");
  return isPreview && !questionPart && !answerPart
    ? '<p class="preview-empty">Start typing and the question appears here.</p>'
    : '<article class="problem">' +
        (questionPart ? `<section class="question">${questionPart}</section>` : "") +
        (options.hide && answerPart
          ? '<button class="reveal-button" type="button" data-reveal>Show working</button>'
          : answerPart
            ? `<section class="answer"><h2>Working</h2>${answerPart}</section>`
            : "") +
        "</article>";
}

applyTheme(savedTheme());

themeChoices.forEach((button) => {
  button.addEventListener("click", () => {
    const choice = button.dataset.themeChoice;
    try {
      if (choice === "system") {
        localStorage.removeItem("libraryTheme");
      } else {
        localStorage.setItem("libraryTheme", choice);
      }
    } catch {}
    applyTheme(choice);
  });
});

systemLight.addEventListener("change", () => {
  if (savedTheme() === "system") {
    applyTheme("system");
  }
});

byId("math-size").addEventListener("change", function () {
  const large = this.value === "large";
  try {
    localStorage.setItem("libraryMathSize", large ? "large" : "");
  } catch {}
  if (large) {
    document.documentElement.dataset.math = "large";
  } else {
    delete document.documentElement.dataset.math;
  }
});
