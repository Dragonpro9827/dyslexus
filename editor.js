// The question editor dialog: fields, undo, live preview, question list.

const editorFields = textFields;

const fields = {};

editorFields.forEach((name) => {
  fields[name] = editor.querySelector('[data-field="' + name + '"]');
});

const editorList = byId("editor-list");

const editorListPanel = byId("editor-list-panel");

const editorSearch = byId("editor-search");

const editorPreview = byId("editor-preview");

const editorBody = byId("editor-body");

const photoInput = byId("question-photo");

const photoDrop = byId("photo-drop");

const photoLabel = byId("photo-label");

const photoCurrent = byId("photo-current");

const editorPhoto = byId("editor-photo");

const photoInfo = byId("photo-info");

const latexTools = [
  ["a/b", "\\frac{#}{}", "Fraction"],
  ["x\xB2", "^{#}", "Power"],
  ["x\u2099", "_{#}", "Subscript"],
  ["\u221A", "\\sqrt{#}", "Square root"],
  ["\xB1", "\\pm ", "Plus or minus"],
  ["y\u2032", "y'", "First derivative"],
  ["y\u2033", "y''", "Second derivative"],
];

let previewTimer = null;

const undoStack = [];

function markChanged() {
  const question = questions[currentQuestion];
  if (question) {
    question.updated = Date.now();
  }
  scheduleSave();
  schedulePreview();
}

function takeSnapshot(wholeLibrary) {
  const currentId = questions[currentQuestion] && questions[currentQuestion].id;
  if (wholeLibrary) {
    return {
      lists: JSON.stringify(library.lists),
      deleted: JSON.stringify(library.deleted),
      sheets: JSON.stringify(library.sheets),
      currentId,
    };
  }
  const list = listQuestions(currentListKey);
  const deleted = {};
  list.forEach((question) => {
    if (library.deleted[question.id]) {
      deleted[question.id] = library.deleted[question.id];
    }
  });
  return {
    key: currentListKey,
    list: JSON.stringify(list),
    deleted,
    currentId,
  };
}

function restoreSnapshot(snapshot) {
  const now = Date.now();
  const wholeLibrary = !!snapshot.lists;
  const affected = () => (wholeLibrary ? allQuestions() : listQuestions(snapshot.key));
  const before = new Map(affected().map((question) => [question.id, JSON.stringify(question)]));
  const sheetsBefore = wholeLibrary ? JSON.parse(JSON.stringify(library.sheets)) : null;
  if (wholeLibrary) {
    library.lists = JSON.parse(snapshot.lists);
    library.deleted = JSON.parse(snapshot.deleted);
    library.sheets = JSON.parse(snapshot.sheets);
  } else {
    library.lists[snapshot.key] = JSON.parse(snapshot.list);
    library.lists[snapshot.key].forEach((question) => {
      if (snapshot.deleted[question.id]) {
        library.deleted[question.id] = snapshot.deleted[question.id];
      } else {
        delete library.deleted[question.id];
      }
    });
  }
  affected().forEach((question) => {
    if (before.get(question.id) !== JSON.stringify(question)) {
      question.updated = now;
    }
  });
  before.forEach((text, id) => {
    if (!findQuestion(id)) {
      library.deleted[id] = now;
    }
  });
  (wholeLibrary ? Object.keys(library.lists) : [snapshot.key]).forEach((key) => {
    library.order[key] = now;
  });
  if (wholeLibrary) {
    Object.keys(library.sheets).forEach((key) => {
      if (JSON.stringify(sheetsBefore[key]) !== JSON.stringify(library.sheets[key])) {
        library.sheets[key].updated = now;
      }
    });
  }
  const index = listQuestions(currentListKey).findIndex(
    (question) => question.id === snapshot.currentId,
  );
  if (index >= 0) {
    currentQuestion = index;
  }
}

function pushUndo() {
  undoStack.push(takeSnapshot());
  if (undoStack.length > 50) {
    undoStack.shift();
  }
}

function undo() {
  const snapshot = undoStack.pop();
  if (snapshot) {
    flushSave();
    restoreSnapshot(snapshot);
    commitSave();
    applyLibraryChange(true, true);
    showToast("Undone.");
  } else {
    showToast("Nothing to undo.");
  }
}

function schedulePreview() {
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    updateEditorPreview();
    updateLatexPreviews();
    updateTextPreviews();
  }, 120);
}

const previewDrawn = new WeakMap();

function alreadyDrawn(element, content) {
  const key = content + "\0" + !!(window.katex && !mathUnavailable);
  if (previewDrawn.get(element) === key) {
    return true;
  }
  previewDrawn.set(element, key);
  return false;
}

function updateTextPreviews() {
  ["prompt", "notes"].forEach((field) => {
    const preview = editor.querySelector('[data-text-preview="' + field + '"]');
    const value = fields[field].value;
    if (!alreadyDrawn(preview, value)) {
      if (/\$[^$]+\$/.test(value)) {
        preview.innerHTML = blocksHtml(value);
        renderMath(preview);
      } else {
        preview.innerHTML = "";
      }
    }
  });
}

function updateEditorPreview() {
  if (!editorBody.classList.contains("with-preview")) {
    return;
  }
  const question = questions[currentQuestion];
  if (!alreadyDrawn(editorPreview, JSON.stringify(question) + photoUrls.has(question.photo))) {
    editorPreview.innerHTML = questionHtml(question, true);
    renderMath(editorPreview);
  }
}

function setPreview(on) {
  if (on && editorBookOn()) {
    showEditorBook(false);
  }
  editorBody.classList.toggle("with-preview", on);
  try {
    localStorage.setItem("libraryEditorPreview", on ? "1" : "");
  } catch {}
  syncPanelSwitch();
  updateEditorPreview();
}

function syncPanelSwitch() {
  const bookOn = editorBody.classList.contains("with-book");
  const previewOn = editorBody.classList.contains("with-preview");
  byId("toggle-none").setAttribute("aria-pressed", String(!bookOn && !previewOn));
  byId("toggle-book").setAttribute("aria-pressed", String(bookOn));
  byId("toggle-preview").setAttribute("aria-pressed", String(previewOn));
}

function updateLatexPreviews() {
  const preview = editor.querySelector('[data-latex-preview="equation"]');
  const tex = fields.equation.value.trim();
  if (!alreadyDrawn(preview, tex)) {
    preview.classList.remove("error");
    fields.equation.classList.remove("has-error");
    if (!tex || !window.katex || mathUnavailable) {
      preview.textContent = "";
      return;
    }
    try {
      preview.innerHTML = katex.renderToString(tex, {
        throwOnError: true,
      });
    } catch (error) {
      preview.textContent = String(error.message || error).replace(/^KaTeX parse error: /, "");
      preview.classList.add("error");
      fields.equation.classList.add("has-error");
    }
  }
}

function updateHeading() {
  const question = questions[currentQuestion];
  byId("editing-title").textContent = questionLabel(question);
  byId("editor-count").textContent =
    "question " + (currentQuestion + 1) + " of " + questions.length;
  byId("delete-question").disabled = questions.length === 1;
  byId("list-toggle").textContent = "All questions (" + questions.length + ")";
}

function renderEditorList() {
  editorSearch.hidden = questions.length <= 15 && !editorSearch.value;
  const query = editorSearch.value.trim().toLowerCase();
  let lastChapter = null;
  let html = "";
  questions.forEach((question, index) => {
    const text = textFields
      .map((field) => question[field])
      .join(" ")
      .toLowerCase();
    if (query && !text.includes(query)) {
      return;
    }
    const chapter = question.chapter.trim() || "Other";
    if (!currentRoute.homework && chapter !== lastChapter) {
      html += `<h4 class="editor-list-chapter">${escapeHtml(chapter)}</h4>`;
      lastChapter = chapter;
    }
    html += `<button class="editor-question-link${index === currentQuestion ? " active" : ""}" type="button" draggable="true" data-editor-question="${index}"><span class="editor-question-number">${String(index + 1).padStart(2, "0")}</span><span>${escapeHtml(questionLabel(question))}${question.photo ? '<i class="has-photo" title="Has a photo"></i>' : ""}</span></button>`;
  });
  editorList.innerHTML = html || '<p class="editor-empty">No questions match.</p>';
}

function renderChapterOptions() {
  const chapters = [
    ...new Set(
      allQuestions()
        .map((question) => question.chapter.trim())
        .filter(Boolean),
    ),
  ];
  byId("chapter-options").innerHTML = chapters
    .map((chapter) => `<option value="${escapeHtml(chapter)}"></option>`)
    .join("");
}

function updateEditorListRow() {
  const question = questions[currentQuestion];
  const label = editorList.querySelector(
    '[data-editor-question="' + currentQuestion + '"] span:last-child',
  );
  if (label) {
    label.innerHTML =
      escapeHtml(questionLabel(question)) +
      (question.photo ? '<i class="has-photo" title="Has a photo"></i>' : "");
  } else {
    renderEditorList();
  }
}

function updatePhotoUi() {
  const photoId = questions[currentQuestion].photo;
  const url = photoId && photoUrls.get(photoId);
  photoCurrent.hidden = !url;
  if (url) {
    editorPhoto.src = url;
    photoInfo.textContent = "Stored size \u2248 " + formatBytes(photoSizes.get(photoId) || 0);
  } else {
    editorPhoto.removeAttribute("src");
  }
  photoLabel.textContent = url ? "Replace photo" : "+ Photo";
}

function loadEditorQuestion() {
  const question = questions[currentQuestion];
  editorFields.forEach((field) => {
    fields[field].value = question[field] || "";
    if (fields[field].tagName === "TEXTAREA") {
      autoGrow(fields[field]);
    }
  });
  renderSteps(splitSteps(fields.solutionEquation.value));
  updateHeading();
  updatePhotoUi();
  renderEditorList();
  renderChapterOptions();
  updateEditorPreview();
  updateLatexPreviews();
  updateTextPreviews();
  updateMoreToggle();
  requestAnimationFrame(() => {
    const active = editorList.querySelector(".active");
    if (active) {
      active.scrollIntoView({
        block: "nearest",
      });
    }
  });
}

function selectQuestion(index) {
  flushSave();
  currentQuestion = Math.max(0, Math.min(index, questions.length - 1));
  editorListPanel.classList.remove("open");
  byId("list-toggle").setAttribute("aria-expanded", "false");
  loadEditorQuestion();
  editor.scrollTop = 0;
  const page = questions[currentQuestion].page;
  if (editorBookOn() && editorBookViewer.isOpen() && page) {
    editorBookViewer.goToLabel(page);
  }
}

function openEditor() {
  if (!currentRoute || editor.open) {
    return;
  }
  loadKatex();
  closeMenu();
  byId("editor-kicker").textContent = currentRoute.kicker;
  const wasEmpty = !questions.length;
  if (wasEmpty) {
    const question = blankQuestion("");
    if (currentRoute.homework) {
      question.reference = "1";
    }
    questions.push(question);
    currentQuestion = 0;
  }
  editorSession = true;
  let showPreview = false;
  try {
    showPreview = localStorage.getItem("libraryEditorPreview") === "1";
  } catch {}
  editorBody.classList.toggle("with-preview", showPreview);
  syncPanelSwitch();
  editor.showModal();
  editor.scrollTop = 0;
  showSaveState();
  loadEditorQuestion();
  if (wasEmpty) {
    (currentRoute.homework ? fields.prompt : fields.reference).focus();
  }
  if (pendingNewPage) {
    const page = pendingNewPage;
    pendingNewPage = "";
    if (!isUntouched(questions[currentQuestion])) {
      startNextQuestion();
    }
    fields.page.value = page;
    fields.page.dispatchEvent(
      new Event("input", {
        bubbles: true,
      }),
    );
    fields.prompt.focus();
  }
  let bookWasOpen = false;
  try {
    bookWasOpen = localStorage.getItem("libraryEditorBook") === "1";
  } catch {}
  if (bookWasOpen) {
    showEditorBook(true);
  }
}

byId("toggle-preview").addEventListener("click", () => {
  if (!editorBody.classList.contains("with-preview")) {
    setPreview(true);
  }
});

byId("toggle-none").addEventListener("click", () => {
  if (editorBody.classList.contains("with-preview")) {
    setPreview(false);
  }
  if (editorBookOn()) {
    showEditorBook(false);
  }
  syncPanelSwitch();
});

let editorSession = false;

function finishEditing(rerender) {
  if (!editorSession) {
    return;
  }
  editorSession = false;
  flushSave();
  const countBefore = questions.length;
  for (let index = questions.length - 1; index >= 0; index--) {
    if (isUntouched(questions[index])) {
      library.deleted[questions[index].id] = Date.now();
      questions.splice(index, 1);
      if (currentQuestion > index) {
        currentQuestion--;
      }
    }
  }
  if (questions.length !== countBefore) {
    touchOrder();
    commitSave();
  }
  undoStack.length = 0;
  editorBookViewer.close();
  editorBody.classList.remove("with-book");
  if (rerender !== false) {
    renderReader();
    byId("edit-button").focus();
  }
}

function closeEditor(rerender) {
  finishEditing(rerender);
  if (editor.open) {
    editor.close();
  }
}

editor.addEventListener("close", () => {
  finishEditing(true);
});

editor.addEventListener("cancel", (event) => {
  event.preventDefault();
  const focused = document.activeElement;
  if (isTyping(focused) && editor.contains(focused)) {
    if (focused === editorSearch && editorSearch.value) {
      editorSearch.value = "";
      renderEditorList();
    }
    focused.blur();
    return;
  }
  closeEditor();
});

let moreOpen = false;

function updateMoreToggle() {
  const question = questions[currentQuestion];
  byId("more-fields").hidden = !moreOpen;
  byId("more-toggle").setAttribute("aria-expanded", String(moreOpen));
  byId("more-toggle").textContent = moreOpen
    ? "less"
    : "more" + (question.chapter.trim() ? " (" + question.chapter.trim() + ")" : "");
}

byId("more-toggle").addEventListener("click", () => {
  moreOpen = !moreOpen;
  updateMoreToggle();
  if (moreOpen) {
    fields.chapter.focus();
  }
});

editorFields.forEach((field) => {
  fields[field].addEventListener("input", () => {
    questions[currentQuestion][field] = fields[field].value;
    if (fields[field].tagName === "TEXTAREA") {
      autoGrow(fields[field]);
    }
    if (field === "title" || field === "reference") {
      updateHeading();
      updateEditorListRow();
    }
    markChanged();
  });
  fields[field].addEventListener("blur", flushSave);
});

fields.chapter.addEventListener("change", () => {
  const question = questions[currentQuestion];
  const orderBefore = questions.map((question) => question.id).join();
  groupChapters(questions);
  if (questions.map((question) => question.id).join() !== orderBefore) {
    touchOrder();
  }
  currentQuestion = questions.indexOf(question);
  scheduleSave();
  updateHeading();
  renderEditorList();
  renderChapterOptions();
});

editorList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-editor-question]");
  if (button) {
    selectQuestion(Number(button.dataset.editorQuestion));
  }
});

editorSearch.addEventListener("input", renderEditorList);

byId("list-toggle").addEventListener("click", function () {
  const open = editorListPanel.classList.toggle("open");
  this.setAttribute("aria-expanded", String(open));
});

let dragFrom = null;

function clearDropMarks() {
  editorList.querySelectorAll(".drop-before, .drop-after, .dragging").forEach((element) => {
    element.classList.remove("drop-before", "drop-after", "dragging");
  });
}

editorList.addEventListener("dragstart", (event) => {
  const row = event.target.closest("[data-editor-question]");
  if (row) {
    dragFrom = Number(row.dataset.editorQuestion);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", "");
    row.classList.add("dragging");
  }
});

editorList.addEventListener("dragover", (event) => {
  const row = event.target.closest("[data-editor-question]");
  if (dragFrom === null || !row) {
    return;
  }
  event.preventDefault();
  const rect = row.getBoundingClientRect();
  const after = event.clientY > rect.top + rect.height / 2;
  editorList.querySelectorAll(".drop-before, .drop-after").forEach((element) => {
    element.classList.remove("drop-before", "drop-after");
  });
  row.classList.add(after ? "drop-after" : "drop-before");
});

editorList.addEventListener("drop", (event) => {
  const row = event.target.closest("[data-editor-question]");
  if (dragFrom === null || !row) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  const rect = row.getBoundingClientRect();
  moveQuestionTo(
    dragFrom,
    Number(row.dataset.editorQuestion),
    event.clientY > rect.top + rect.height / 2,
  );
  dragFrom = null;
  clearDropMarks();
});

editorList.addEventListener("dragend", () => {
  dragFrom = null;
  clearDropMarks();
});
