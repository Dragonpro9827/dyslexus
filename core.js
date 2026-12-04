// Courses, the shape of the library data, and small helpers shared by every page.

const defaultCourses = [
  {
    id: "math1",
    name: "Math 1",
    unit: "Week",
    weeks: [
      "Solving Linear Second-Order Differential Equations",
      "Vectors in 2D and 3D, Systems of Linear Equations",
      "Matrix Algebra",
      "Determinants and Introduction to Vector Spaces",
      "Vector Spaces and Linear Transformations",
      "Eigenvalues, Eigenvectors, and Diagonalization",
      "Inner Products and Orthogonality",
      "Exam Preparation",
    ],
  },
  {
    id: "signals",
    name: "Signals & Systems",
    unit: "Module",
    weeks: [
      "Phasors, Spectrum & Fourier Series (PSF)",
      "Sampling & Aliasing (SAA)",
      "Finite Impulse Response (FIR)",
    ],
  },
];

const courses = defaultCourses.map(cloneCourse);

const sheetLabel = (kind) => (kind === "final" ? "End exam" : "Midterm");

const listKey = (course, number) => course.id + "-" + number + "-book";

const homeworkKey = (courseId, id) => courseId + "-hw-" + id;

const sheetKey = (course, kind) => course.id + "-" + kind;

const courseIds = {
  has: function (id) {
    return /^[a-z0-9]+$/.test(id);
  },
};

const validSheetKeys = {
  has: function (key) {
    return /^[a-z0-9]+-(midterm|final)$/.test(key);
  },
};

function cloneCourse(course) {
  return {
    id: course.id,
    name: course.name,
    unit: course.unit,
    weeks: course.weeks.slice(),
  };
}

function cleanCourses(saved) {
  if (!saved || typeof saved !== "object" || !Array.isArray(saved.items)) {
    return null;
  }
  const seen = new Set();
  const items = [];
  saved.items.forEach((item) => {
    if (
      item &&
      typeof item.id === "string" &&
      /^[a-z0-9]{1,24}$/.test(item.id) &&
      !seen.has(item.id)
    ) {
      seen.add(item.id);
      items.push({
        id: item.id,
        name:
          typeof item.name === "string" && item.name.trim()
            ? item.name.slice(0, 80)
            : "Untitled course",
        unit: typeof item.unit === "string" && item.unit.trim() ? item.unit.slice(0, 24) : "Week",
        weeks: Array.isArray(item.weeks)
          ? item.weeks
              .slice(0, 60)
              .map((week) => (typeof week === "string" ? week.slice(0, 160) : ""))
          : [],
      });
    }
  });
  return {
    updated: Number(saved.updated) || 0,
    items,
  };
}

function newerCourses(a, b) {
  return a ? (b ? ((a.updated || 0) >= (b.updated || 0) ? a : b) : a) : b || null;
}

function applyCourses() {
  const saved = cleanCourses(library.courses);
  courses.splice(0, courses.length, ...(saved ? saved.items : defaultCourses).map(cloneCourse));
}

function saveCourses() {
  library.courses = {
    updated: Date.now(),
    items: courses.map(cloneCourse),
  };
  commitSave();
}

function normalListKey(key) {
  return /^[a-z0-9]+-[1-9]\d*-book$/.test(key) || /^[a-z0-9]+-hw-[A-Za-z0-9_-]{1,64}$/.test(key)
    ? key
    : null;
}

function homeworkOfKey(key) {
  const match = String(key).match(/^([a-z0-9]+)-hw-(.+)$/);
  return match
    ? {
        course: match[1],
        id: match[2],
      }
    : null;
}

function homeworkSets(courseId) {
  return Object.values(library.homework[courseId] || {}).sort(
    (a, b) =>
      a.added - b.added ||
      a.title.localeCompare(b.title, undefined, {
        numeric: true,
      }),
  );
}

// Fresh copies, so editing a starter question never changes the template.
function starterQuestions() {
  return JSON.parse(JSON.stringify(STARTER_QUESTIONS));
}

const textFields = [
  "chapter",
  "reference",
  "page",
  "title",
  "prompt",
  "equation",
  "solutionEquation",
  "notes",
];

function newLibrary() {
  return {
    version: 3,
    courses: null,
    lists: {},
    homework: {},
    sheets: {},
    books: {},
    deleted: {},
    order: {},
    pristine: false,
  };
}

const day = 86400000;

let library = newLibrary();

let storageOk = true;

let lastSaveOk = true;

let currentRoute = null;

let currentListKey = "";

let currentSheet = null;

let questions = [];

let currentQuestion = 0;

const photoUrls = new Map();

const photoSizes = new Map();

const byId = (id) => document.getElementById(id);

const problemStrip = byId("problem-strip");

const readerSide = byId("reader-side");

const problemLinks = byId("problem-links");

const menuButton = byId("menu-button");

const questionPosition = byId("question-position");

const readerNav = byId("reader-nav");

const readerEmpty = byId("reader-empty");

const editor = byId("editor");

const photoDialog = byId("photo-dialog");

const shortcutsDialog = byId("shortcuts-dialog");

function newId() {
  return window.crypto && crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function escapeHtml(value) {
  return String(value || "").replace(
    /[&<>'"]/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "'": "&#39;",
        '"': "&quot;",
      })[char],
  );
}

function formatBytes(bytes) {
  return bytes >= 1048576
    ? (bytes / 1024 / 1024).toFixed(1) + " MB"
    : Math.max(1, Math.round(bytes / 1024)) + " KB";
}

function isTyping(element) {
  return !(
    !element ||
    (!element.isContentEditable &&
      element.tagName !== "TEXTAREA" &&
      element.tagName !== "SELECT" &&
      (element.tagName !== "INPUT" ||
        ["range", "button", "checkbox", "radio", "file"].includes(element.type)))
  );
}

function blankQuestion(chapter) {
  return {
    id: newId(),
    updated: Date.now(),
    chapter: chapter || "",
    reference: "",
    page: "",
    title: "",
    prompt: "",
    equation: "",
    solutionEquation: "",
    notes: "",
    photo: "",
  };
}

function isUntouched(question) {
  return (
    !question.photo &&
    textFields.every(
      (field) =>
        field === "reference" || field === "chapter" || field === "page" || !question[field].trim(),
    )
  );
}

function cleanQuestion(raw, usedIds) {
  const question = blankQuestion("");
  if (raw && typeof raw === "object") {
    textFields.forEach((field) => {
      if (typeof raw[field] === "string") {
        question[field] = raw[field];
      }
    });
    if (typeof raw.photo === "string") {
      question.photo = raw.photo;
    }
    if (typeof raw.id === "string" && raw.id && !usedIds.has(raw.id)) {
      question.id = raw.id;
    }
    question.updated = typeof raw.updated === "number" && isFinite(raw.updated) ? raw.updated : 0;
  }
  usedIds.add(question.id);
  return question;
}

function groupChapters(list) {
  const chapters = [];
  const byChapter = new Map();
  list.forEach((question) => {
    const chapter = question.chapter.trim();
    if (!byChapter.has(chapter)) {
      byChapter.set(chapter, []);
      chapters.push(chapter);
    }
    byChapter.get(chapter).push(question);
  });
  list.splice(0, list.length, ...chapters.flatMap((chapter) => byChapter.get(chapter)));
  return list;
}

function listQuestions(key) {
  if (!Array.isArray(library.lists[key])) {
    library.lists[key] = [];
  }
  return library.lists[key];
}

function allQuestions() {
  return Object.values(library.lists).flat();
}

function findQuestion(id) {
  for (const key of Object.keys(library.lists)) {
    const question = library.lists[key].find((candidate) => candidate.id === id);
    if (question) {
      return {
        question,
        key,
      };
    }
  }
  return null;
}

function touchOrder(key) {
  library.order[key || currentListKey] = Date.now();
}

function getSheet(key) {
  if (!library.sheets[key]) {
    library.sheets[key] = emptySheet();
  }
  return library.sheets[key];
}

function questionLabel(question) {
  const reference = question.reference.trim();
  return (
    question.title.trim() ||
    (/^\d+[a-z]?$/i.test(reference) ? "Question " + reference : reference) ||
    "Untitled question"
  );
}

const cssGrow = window.CSS && CSS.supports("field-sizing", "content");

function autoGrow(textarea) {
  if (cssGrow && textarea.closest(".editor")) {
    return;
  }
  textarea.style.height = "auto";
  textarea.style.height = textarea.scrollHeight + 2 + "px";
}

function settingsOpen() {
  return byId("data-dialog").classList.contains("active");
}

function updateStorageInfo() {
  if (!settingsOpen()) {
    return;
  }
  const all = allQuestions();
  const photos = new Set(all.map((question) => question.photo).filter(Boolean));
  byId("export-text").hidden = photos.size === 0;
  const sizes = {
    q: JSON.stringify(library.lists).length,
    p: [...photos].reduce((total, id) => total + (photoSizes.get(id) || 0), 0),
    b: books.all().reduce((total, book) => total + (book.size || 0), 0),
  };
  const bookCount = books.all().length;
  const plural = (count, noun) => count + " " + noun + (count === 1 ? "" : "s");
  const size = (bytes) => (bytes ? formatBytes(bytes) : "0 KB");
  byId("storage-legend").innerHTML =
    `<span><i style="background: var(--dot)"></i>${plural(all.length, "question")} <b>${size(sizes.q)}</b></span><span><i style="background: var(--warn)"></i>${plural(photos.size, "photo")} <b>${size(sizes.p)}</b></span><span><i style="background: var(--ok)"></i>${plural(bookCount, "book")} <b>${size(sizes.b)}</b></span>`;
  const drawBar = (total) => {
    ["q", "p", "b"].forEach((part) => {
      byId("storage-" + part).style.width = total ? (sizes[part] / total) * 100 + "%" : "0";
    });
  };
  drawBar(sizes.q + sizes.p + sizes.b);
  let lastExport = 0;
  try {
    lastExport = Number(localStorage.getItem("libraryLastExport")) || 0;
  } catch {}
  const info = byId("storage-info");
  const text = lastExport
    ? "Last export " + timeAgo(lastExport) + "."
    : "Never exported from this device.";
  info.textContent = text;
  if (navigator.storage && navigator.storage.persisted) {
    navigator.storage.persisted().then(
      (persisted) => {
        info.textContent =
          text + (persisted ? "" : " The browser may clear data if space runs low.");
      },
      () => {},
    );
  }
  if (navigator.storage && navigator.storage.estimate) {
    navigator.storage.estimate().then(
      (estimate) => {
        drawBar(Math.max(estimate.usage || 0, sizes.q + sizes.p + sizes.b));
      },
      () => {},
    );
  }
}

function editorBookOn() {
  return byId("editor-body").classList.contains("with-book");
}
