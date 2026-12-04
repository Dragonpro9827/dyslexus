// KaTeX is loaded on first use; maths in the page is rendered once it arrives.

const katexBase = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/";

const katexFiles = {
  css: ["katex.min.css", "sha384-nB0miv6/jRmo5UMMR1wu3Gz6NLsoTkbqJghGIsx//Rlm+ZU03BU6SQNC66uf4l5+"],
  js: ["katex.min.js", "sha384-7zkQWkzuo3B5mTepMUcHkMB5jZaolc2xDwL6VFqjFALcbeS9Ggm/Yr2r3Dy4lfFg"],
  autoRender: [
    "contrib/auto-render.min.js",
    "sha384-43gviWU0YVjaDtb/GhzOouOXtZMP/7XUzwPTstBeZFe/+rCMvRwr4yROQP43s0Xk",
  ],
};

let katexLoading = null;

function loadKatexFile(tag, file) {
  return new Promise((resolve, reject) => {
    const element = document.createElement(tag);
    if (tag === "link") {
      element.rel = "stylesheet";
      element.href = katexBase + file[0];
    } else {
      element.src = katexBase + file[0];
      element.async = false;
    }
    element.integrity = file[1];
    element.crossOrigin = "anonymous";
    element.addEventListener("load", resolve);
    element.addEventListener("error", () => {
      reject(new Error("KaTeX couldn't load"));
    });
    document.head.appendChild(element);
  });
}

function loadKatex() {
  if (window.katex && window.renderMathInElement) {
    return Promise.resolve();
  }
  if (!katexLoading) {
    katexLoading = Promise.all([
      loadKatexFile("link", katexFiles.css),
      loadKatexFile("script", katexFiles.js).then(() =>
        loadKatexFile("script", katexFiles.autoRender),
      ),
    ]).then(
      () => {
        renderMath();
        document.dispatchEvent(new Event("katexready"));
      },
      () => {
        mathFailed();
      },
    );
  }
  return katexLoading;
}

function hasMath(element) {
  const text = element.textContent;
  return text.includes("$") || text.includes("\\(") || text.includes("\\[");
}

const mathOptions = {
  delimiters: [
    {
      left: "\\[",
      right: "\\]",
      display: true,
    },
    {
      left: "\\(",
      right: "\\)",
      display: false,
    },
    {
      left: "$$",
      right: "$$",
      display: true,
    },
    {
      left: "$",
      right: "$",
      display: false,
    },
  ],
  throwOnError: false,
};

const pendingMath = new Set();

let mathUnavailable = false;

function renderMath(...elements) {
  elements.forEach((element) => {
    if (hasMath(element)) {
      pendingMath.add(element);
      if (!mathUnavailable) {
        element.classList.add("math-wait");
      }
    }
  });
  if (!mathUnavailable && pendingMath.size) {
    if (window.renderMathInElement) {
      pendingMath.forEach((element) => {
        renderMathInElement(element, mathOptions);
        element.classList.remove("math-wait");
      });
      pendingMath.clear();
      if (editor.open) {
        updateLatexPreviews();
      }
      if (currentSheet) {
        canvas.refreshSelection();
      }
    } else {
      loadKatex();
    }
  }
}

function mathFailed() {
  if (!mathUnavailable) {
    mathUnavailable = true;
    pendingMath.forEach((element) => {
      element.classList.remove("math-wait");
    });
    pendingMath.clear();
    document.documentElement.classList.add("no-katex");
    showToast("Maths couldn't load (offline?), so it's shown as LaTeX.");
  }
}
