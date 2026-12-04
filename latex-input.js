// Helpers for typing LaTeX: the symbol toolbar, command suggestions and
// brace handling.

const latexPalette = [
  [
    "Basics",
    [
      ["\\frac{#}{}", "\\frac{a}{b}"],
      ["^{#}", "x^{n}"],
      ["_{#}", "x_{n}"],
      ["\\sqrt{#}", "\\sqrt{x}"],
      ["\\sqrt[]{#}", "\\sqrt[n]{x}"],
      ["\\pm ", "\\pm"],
      ["\\cdot ", "\\cdot"],
      ["\\times ", "\\times"],
      ["\\neq ", "\\neq"],
      ["\\leq ", "\\leq"],
      ["\\geq ", "\\geq"],
      ["\\approx ", "\\approx"],
      ["\\infty", "\\infty"],
      ["\\left|#\\right|", "|x|"],
      ["\\left(#\\right)", "(\\,)"],
      ["\\left[#\\right]", "[\\,]"],
      ["\\{#\\}", "\\{\\,\\}"],
      ["\\text{#}", "\\text{text}"],
      ["\\quad ", "\\square\\,\\square"],
    ],
  ],
  [
    "Greek",
    [
      ["\\alpha ", "\\alpha"],
      ["\\beta ", "\\beta"],
      ["\\gamma ", "\\gamma"],
      ["\\delta ", "\\delta"],
      ["\\epsilon ", "\\epsilon"],
      ["\\theta ", "\\theta"],
      ["\\lambda ", "\\lambda"],
      ["\\mu ", "\\mu"],
      ["\\pi ", "\\pi"],
      ["\\sigma ", "\\sigma"],
      ["\\tau ", "\\tau"],
      ["\\phi ", "\\phi"],
      ["\\omega ", "\\omega"],
      ["\\Delta ", "\\Delta"],
      ["\\Sigma ", "\\Sigma"],
      ["\\Phi ", "\\Phi"],
      ["\\Omega ", "\\Omega"],
    ],
  ],
  [
    "Calculus",
    [
      ["y'", "y'"],
      ["y''", "y''"],
      ["\\frac{d#}{dx}", "\\frac{dy}{dx}"],
      ["\\frac{d^2#}{dx^2}", "\\frac{d^2y}{dx^2}"],
      ["\\frac{\\partial #}{\\partial }", "\\frac{\\partial f}{\\partial x}"],
      ["\\int #\\,dx", "\\int"],
      ["\\int_{#}^{} \\,dx", "\\int_a^b"],
      ["\\sum_{#}^{}", "\\sum"],
      ["\\lim_{# \\to }", "\\lim"],
      ["\\to ", "\\to"],
      ["e^{#}", "e^{x}"],
      ["\\ln ", "\\ln"],
      ["\\log ", "\\log"],
      ["\\sin ", "\\sin"],
      ["\\cos ", "\\cos"],
      ["\\tan ", "\\tan"],
      ["\\mathcal{L}\\{#\\}", "\\mathcal{L}\\{f\\}"],
      ["\\mathcal{L}^{-1}\\{#\\}", "\\mathcal{L}^{-1}"],
    ],
  ],
  [
    "Matrices",
    [
      ["\\begin{pmatrix} # & \\\\  & \\end{pmatrix}", "\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}"],
      [
        "\\begin{pmatrix} # &  &  \\\\  &  &  \\\\  &  &  \\end{pmatrix}",
        "\\begin{pmatrix}\\cdot&\\cdot&\\cdot\\\\\\cdot&\\cdot&\\cdot\\\\\\cdot&\\cdot&\\cdot\\end{pmatrix}",
      ],
      ["\\begin{vmatrix} # & \\\\  & \\end{vmatrix}", "\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}"],
      ["\\begin{pmatrix} # \\\\  \\end{pmatrix}", "\\begin{pmatrix}x\\\\y\\end{pmatrix}"],
      [
        "\\left[\\begin{array}{cc|c} # &  &  \\\\  &  &  \\end{array}\\right]",
        "\\left[\\begin{array}{cc|c}a&b&c\\\\d&e&f\\end{array}\\right]",
      ],
      ["\\det ", "\\det"],
      ["^{T}", "A^{T}"],
      ["^{-1}", "A^{-1}"],
      ["\\vec{#}", "\\vec{v}"],
      ["\\mathbf{#}", "\\mathbf{v}"],
      ["\\|#\\|", "\\|v\\|"],
      ["\\langle #,  \\rangle", "\\langle u,v\\rangle"],
      ["\\mathbb{R}^{#}", "\\mathbb{R}^n"],
      ["\\in ", "\\in"],
      ["\\subseteq ", "\\subseteq"],
      ["\\operatorname{span}\\{#\\}", "\\operatorname{span}"],
      ["\\cdots ", "\\cdots"],
      ["\\vdots ", "\\vdots"],
      ["\\ddots ", "\\ddots"],
    ],
  ],
  [
    "Signals",
    [
      ["e^{j#}", "e^{j\\theta}"],
      ["e^{j\\omega t}", "e^{j\\omega t}"],
      ["\\angle ", "\\angle"],
      ["\\omega_0", "\\omega_0"],
      ["\\delta[#]", "\\delta[n]"],
      ["u[#]", "u[n]"],
      ["x[#]", "x[n]"],
      ["X(e^{j\\hat\\omega})", "X(e^{j\\hat\\omega})"],
      ["\\hat{\\omega}", "\\hat\\omega"],
      ["\\ast ", "x \\ast h"],
      ["\\mathcal{F}\\{#\\}", "\\mathcal{F}"],
      ["\\operatorname{sinc}(#)", "\\operatorname{sinc}"],
      ["\\operatorname{Re}\\{#\\}", "\\operatorname{Re}"],
      ["\\operatorname{Im}\\{#\\}", "\\operatorname{Im}"],
      ["\\overline{#}", "\\overline{z}"],
      ["f_s", "f_s"],
      ["T_s", "T_s"],
      ["\\sum_{k=-\\infty}^{\\infty} #", "\\sum_{-\\infty}^{\\infty}"],
    ],
  ],
  [
    "Steps",
    [
      ["\\\\\n", "\\hookleftarrow"],
      ["&= ", "\\&="],
      ["\\Rightarrow ", "\\Rightarrow"],
      ["\\Leftrightarrow ", "\\Leftrightarrow"],
      ["\\therefore ", "\\therefore"],
      ["\\boxed{#}", "\\boxed{x}"],
      [
        "\\begin{cases} # & \\text{if }  \\\\  & \\text{otherwise} \\end{cases}",
        "\\begin{cases}a\\\\b\\end{cases}",
      ],
      ["\\underbrace{#}_{}", "\\underbrace{x}_{}"],
      ["\\cancel{#}", "\\cancel{x}"],
    ],
  ],
];

const latexWords = (() => {
  const words = new Map();
  latexPalette.forEach((group) => {
    group[1].forEach((entry) => {
      const match = entry[0].match(/^\\([a-zA-Z]+)/);
      if (match && !words.has(match[1])) {
        words.set(match[1], entry[0].slice(1));
      }
    });
  });
  [
    "varepsilon",
    "varphi",
    "eta",
    "zeta",
    "kappa",
    "nu",
    "xi",
    "rho",
    "chi",
    "psi",
    "Gamma",
    "Theta",
    "Lambda",
    "Pi",
    "Psi",
    "cdots",
    "ldots",
    "partial",
    "nabla",
    "forall",
    "exists",
    "neq",
    "equiv",
    "propto",
    "sim",
    "circ",
    "deg",
    "max",
    "min",
    "arg",
    "arcsin",
    "arccos",
    "arctan",
    "sinh",
    "cosh",
    "tanh",
    "exp",
    "dim",
    "ker",
    "rank",
    "mid",
    "perp",
    "parallel",
    "cup",
    "cap",
    "emptyset",
    "Rightarrow",
    "Leftarrow",
    "leftrightarrow",
    "mapsto",
    "uparrow",
    "downarrow",
    "le",
    "ge",
  ].forEach((word) => {
    if (!words.has(word)) {
      words.set(word, word + " ");
    }
  });
  [
    ["frac", "frac{#}{}"],
    ["dfrac", "dfrac{#}{}"],
    ["sqrt", "sqrt{#}"],
    ["text", "text{#}"],
    ["mathbb", "mathbb{#}"],
    ["mathcal", "mathcal{#}"],
    ["hat", "hat{#}"],
    ["bar", "bar{#}"],
    ["dot", "dot{#}"],
    ["ddot", "ddot{#}"],
    ["tilde", "tilde{#}"],
    ["operatorname", "operatorname{#}"],
    ["begin", "begin{#}\n\n\\end{}"],
    ["left", "left(#\\right)"],
    ["int", "int_{#}^{} \\,dx"],
    ["sum", "sum_{#}^{}"],
    ["prod", "prod_{#}^{}"],
    ["lim", "lim_{# \\to }"],
    ["pmatrix", "begin{pmatrix} # & \\\\  & \\end{pmatrix}"],
    ["bmatrix", "begin{bmatrix} # & \\\\  & \\end{bmatrix}"],
    ["vmatrix", "begin{vmatrix} # & \\\\  & \\end{vmatrix}"],
    ["cases", "begin{cases} # \\\\  \\end{cases}"],
    ["aligned", "begin{aligned} # &=  \\\\ &=  \\end{aligned}"],
  ].forEach((entry) => {
    words.set(entry[0], entry[1]);
  });
  return words;
})();

function insertSnippet(textarea, snippet) {
  const { selectionStart, selectionEnd } = textarea;
  const selected = textarea.value.slice(selectionStart, selectionEnd);
  const cursor = snippet.indexOf("#");
  const text = cursor === -1 ? snippet : snippet.replace("#", selected);
  textarea.setRangeText(text, selectionStart, selectionEnd, "end");
  if (cursor !== -1 && !selected) {
    textarea.setSelectionRange(selectionStart + cursor, selectionStart + cursor);
  }
  textarea.focus();
  textarea.dispatchEvent(
    new Event("input", {
      bubbles: true,
    }),
  );
}

function mathLabel(tex) {
  if (window.katex && !mathUnavailable) {
    try {
      return katex.renderToString(tex, {
        throwOnError: true,
      });
    } catch {}
  }
  return escapeHtml(tex);
}

function attachMathHelp(textarea, onKey) {
  const box = document.createElement("div");
  box.className = "latex-suggestions";
  box.hidden = true;
  textarea.insertAdjacentElement("afterend", box);
  let matches = [];
  let chosen = 0;
  function typedWord() {
    const match = textarea.value.slice(0, textarea.selectionStart).match(/\\([a-zA-Z]{1,20})$/);
    return match && textarea.selectionStart === textarea.selectionEnd ? match[1] : null;
  }
  function hide() {
    box.hidden = true;
    matches = [];
  }
  function draw() {
    box.innerHTML = matches
      .map((word, index) => {
        const snippet = latexWords.get(word).replace(/#/g, "").replace(/\n/g, " ");
        let preview = "";
        if (window.katex) {
          try {
            preview = katex.renderToString(
              "\\" + snippet.replace(/\{\}/g, "{\\square}").replace(/\{ *\}/g, "{\\square}"),
              {
                throwOnError: true,
              },
            );
          } catch {
            preview = "";
          }
        }
        return `<button type="button" tabindex="-1" data-suggestion="${index}"${index === chosen ? ' class="chosen"' : ""}><span class="latex-word">\\${escapeHtml(word)}</span>${preview ? `<span class="latex-look">${preview}</span>` : ""}</button>`;
      })
      .join("");
  }
  function accept(index) {
    const word = matches[index];
    const typed = typedWord();
    if (!word || typed === null) {
      return;
    }
    const cursor = textarea.selectionStart;
    textarea.setSelectionRange(cursor - typed.length, cursor);
    textarea.setRangeText("", cursor - typed.length, cursor, "start");
    hide();
    insertSnippet(textarea, latexWords.get(word));
  }
  box.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });
  box.addEventListener("click", (event) => {
    const button = event.target.closest("[data-suggestion]");
    if (button) {
      accept(Number(button.dataset.suggestion));
    }
  });
  textarea.addEventListener("input", () => {
    const typed = typedWord();
    if (!typed) {
      hide();
      return;
    }
    const lower = typed.toLowerCase();
    matches = [...latexWords.keys()]
      .filter((word) => word.toLowerCase().startsWith(lower) && word !== typed)
      .sort(
        (a, b) =>
          (a.startsWith(typed) ? 0 : 1) - (b.startsWith(typed) ? 0 : 1) ||
          a.length - b.length ||
          a.localeCompare(b),
      )
      .slice(0, 7);
    if (matches.length) {
      chosen = 0;
      draw();
      box.hidden = false;
    } else {
      hide();
    }
  });
  textarea.addEventListener("blur", hide);
  textarea.addEventListener("click", hide);
  function jumpToEmptyBraces(backwards) {
    const { value, selectionStart: cursor } = textarea;
    const index = backwards
      ? value.lastIndexOf("{}", Math.max(0, cursor - 2))
      : value.indexOf("{}", cursor);
    if (index === -1 || (backwards && index >= cursor - 1)) {
      return false;
    }
    textarea.setSelectionRange(index + 1, index + 1);
    return true;
  }
  textarea.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey) {
      return;
    }
    if (event.altKey) {
      if (onKey) {
        onKey(event);
      }
      return;
    }
    if (!box.hidden && matches.length) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        chosen = (chosen + (event.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length;
        draw();
        return;
      }
      if (event.key === "Tab" || event.key === "Enter") {
        event.preventDefault();
        accept(chosen);
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        hide();
        return;
      }
    }
    if (onKey && onKey(event)) {
      return;
    }
    const { selectionStart, selectionEnd } = textarea;
    if (event.key === "{") {
      event.preventDefault();
      const selected = textarea.value.slice(selectionStart, selectionEnd);
      textarea.setRangeText("{" + selected + "}", selectionStart, selectionEnd, "end");
      textarea.setSelectionRange(
        selectionStart + 1 + selected.length,
        selectionStart + 1 + selected.length,
      );
      textarea.dispatchEvent(
        new Event("input", {
          bubbles: true,
        }),
      );
    } else {
      if (
        event.key === "}" &&
        selectionStart === selectionEnd &&
        textarea.value[selectionStart] === "}"
      ) {
        event.preventDefault();
        textarea.setSelectionRange(selectionStart + 1, selectionStart + 1);
      } else if (
        event.key === "Backspace" &&
        selectionStart === selectionEnd &&
        textarea.value.slice(selectionStart - 1, selectionStart + 1) === "{}"
      ) {
        event.preventDefault();
        textarea.setRangeText("", selectionStart - 1, selectionStart + 1, "start");
        textarea.dispatchEvent(
          new Event("input", {
            bubbles: true,
          }),
        );
      } else if (
        event.key === "Tab" &&
        selectionStart === selectionEnd &&
        jumpToEmptyBraces(event.shiftKey)
      ) {
        event.preventDefault();
      }
    }
  });
}

function attachToolbar(box, target, quickTools) {
  let activeGroup = 0;
  function draw() {
    const open = box.classList.contains("palette-open");
    box.innerHTML =
      '<div class="latex-quick">' +
      quickTools
        .map(
          (tool, index) =>
            `<button type="button" tabindex="-1" title="${escapeHtml(tool[2])}" data-quick="${index}">${escapeHtml(tool[0])}</button>`,
        )
        .join("") +
      `<button type="button" tabindex="-1" class="latex-more" data-more>${open ? "less" : "more"}</button></div>` +
      (open
        ? '<div class="latex-groups">' +
          latexPalette
            .map(
              (group, index) =>
                `<button type="button" tabindex="-1" data-group="${index}"${index === activeGroup ? ' aria-pressed="true"' : ""}>${group[0]}</button>`,
            )
            .join("") +
          '</div><div class="latex-palette">' +
          latexPalette[activeGroup][1]
            .map(
              (symbol, index) =>
                `<button type="button" tabindex="-1" title="${escapeHtml(symbol[0].replace("#", "").trim())}" data-symbol="${index}">${mathLabel(symbol[1])}</button>`,
            )
            .join("") +
          "</div>"
        : "");
  }
  draw();
  document.addEventListener("katexready", draw);
  box.addEventListener("mousedown", (event) => {
    event.preventDefault();
  });
  box.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (button) {
      if (button.dataset.quick !== undefined) {
        insertSnippet(target(), quickTools[Number(button.dataset.quick)][1]);
      } else if (button.dataset.symbol !== undefined) {
        insertSnippet(target(), latexPalette[activeGroup][1][Number(button.dataset.symbol)][0]);
      } else if (button.hasAttribute("data-more")) {
        box.classList.toggle("palette-open");
        draw();
      } else if (button.dataset.group !== undefined) {
        activeGroup = Number(button.dataset.group);
        draw();
      }
    }
  });
}

attachMathHelp(fields.equation);

attachToolbar(
  editor.querySelector('[data-latex-tools="equation"]'),
  () => fields.equation,
  latexTools,
);
