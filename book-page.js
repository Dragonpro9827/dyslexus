// The book page (with questions linked to each page) and the editor's book panel.

const bookReader = document.querySelector(".book-reader");

let returnHash = "#home";

let barTimer = null;

const readerViewer = new BookViewer(
  byId("book-scroll"),
  bookReader.querySelector("[data-book-controls]"),
  {
    onAction: function (action) {
      if (action === "focus") {
        toggleFocus();
      }
    },
    onPage: function () {
      updateBookSide();
    },
    decorate: decoratePages,
  },
);

let bookCourse = null;

let pagesWithQuestions = new Map();

const thumbnails = new Map();

function listBase(key) {
  const homework = homeworkOfKey(key);
  if (homework) {
    return "#" + homework.course + "/hw/" + homework.id;
  }
  const match = key.match(/^([a-z0-9]+)-(\d+)-book$/);
  return match ? "#" + match[1] + "/" + match[2] : "#home";
}

function listName(key) {
  const homework = homeworkOfKey(key);
  if (homework) {
    const set = (library.homework[homework.course] || {})[homework.id];
    return set ? set.title : "Homework";
  }
  const match = key.match(/^([a-z0-9]+)-(\d+)-book$/);
  const course = match && courses.find((candidate) => candidate.id === match[1]);
  return course ? course.unit + " " + match[2] : key;
}

function collectPages(courseId) {
  pagesWithQuestions = new Map();
  Object.keys(library.lists).forEach((key) => {
    if (key.startsWith(courseId + "-")) {
      library.lists[key].forEach((question, index) => {
        const page = question.page.trim();
        if (page) {
          if (!pagesWithQuestions.has(page)) {
            pagesWithQuestions.set(page, []);
          }
          pagesWithQuestions.get(page).push({
            question,
            key,
            index,
          });
        }
      });
    }
  });
}

function decoratePages(pageBoxes, viewer) {
  pageBoxes.forEach((pageBox, index) => {
    const count = (pagesWithQuestions.get(viewer.label(index)) || []).length;
    if (count) {
      pageBox.dataset.questions = count + " of your questions";
    } else {
      delete pageBox.dataset.questions;
    }
  });
}

function listForNewQuestion() {
  const match = returnHash.match(/^#([a-z0-9]+)\/(hw\/[A-Za-z0-9_-]+|\d+)/);
  if (match && bookCourse && match[1] === bookCourse.id) {
    return "#" + match[1] + "/" + match[2];
  }
  let last = null;
  try {
    last = JSON.parse(localStorage.getItem(lastQuestionKey));
  } catch {}
  return last && bookCourse && last.key && last.key.startsWith(bookCourse.id + "-")
    ? last.base
    : "";
}

function updateBookSide() {
  if (!readerViewer.isOpen() || !bookCourse) {
    return;
  }
  const index = readerViewer.currentIndex();
  const label = readerViewer.label(index);
  const here = pagesWithQuestions.get(label) || [];
  byId("book-side-toggle").textContent = here.length
    ? "Questions here (" + here.length + ")"
    : "Questions here";
  const newFrom = listForNewQuestion();
  const nearby = [...pagesWithQuestions.keys()]
    .map((page) => ({
      page,
      at: readerViewer.indexFor(page),
    }))
    .filter(
      (entry) => entry.at !== null && entry.page !== label && Math.abs(entry.at - index) <= 20,
    )
    .sort((a, b) => Math.abs(a.at - index) - Math.abs(b.at - index))
    .slice(0, 5);
  const side = byId("book-side");
  side.innerHTML =
    "<h2>On this page</h2>" +
    (here.length
      ? here
          .map(
            (entry) =>
              `<a class="page-q" href="${escapeHtml(listBase(entry.key) + "/" + (entry.index + 1))}"><span class="pq-top">${escapeHtml(listName(entry.key))}, question ${entry.index + 1}</span><span class="pq-title">${escapeHtml(questionLabel(entry.question))}</span>` +
              (entry.question.equation.trim()
                ? `<span class="pq-eq">\\(${escapeHtml(entry.question.equation.trim())}\\)</span>`
                : "") +
              "</a>",
          )
          .join("")
      : '<p class="book-side-empty">None of your questions point at this page yet.</p>') +
    (newFrom
      ? `<button class="new-from-page" type="button" data-new-from="${escapeHtml(newFrom)}">+ New question from p. ${escapeHtml(label)}<small>opens the editor with the page filled in</small></button>`
      : "") +
    (nearby.length
      ? '<h2>Nearby</h2><div class="book-nearby">' +
        nearby
          .map((entry) => {
            const entries = pagesWithQuestions.get(entry.page);
            const listNames = [...new Set(entries.map((entry) => listName(entry.key)))].join(", ");
            return `<button type="button" data-go-page="${escapeHtml(entry.page)}"><span>p. ${escapeHtml(entry.page)} (${entries.length})</span><span>${escapeHtml(listNames)}</span></button>`;
          })
          .join("") +
        "</div>"
      : "");
  renderMath(side);
  updateRail(index);
}

function updateRail(current) {
  const rail = byId("page-rail");
  if (getComputedStyle(rail).display === "none") {
    return;
  }
  const count = readerViewer.pageCount();
  const indexes = [];
  for (let index = Math.max(0, current - 3); index <= Math.min(count - 1, current + 3); index++) {
    indexes.push(index);
  }
  rail.innerHTML = "";
  indexes.forEach((index) => {
    const label = readerViewer.label(index);
    const count = (pagesWithQuestions.get(label) || []).length;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "rail-page" + (index === current ? " current" : "");
    button.dataset.goIndex = index;
    button.setAttribute(
      "aria-label",
      "Page " + label + (count ? ", " + count + " of your questions" : ""),
    );
    if (!thumbnails.has(index)) {
      const thumbnail = document.createElement("canvas");
      thumbnails.set(index, thumbnail);
      readerViewer.drawThumbnail(index, thumbnail, 56);
      if (thumbnails.size > 40) {
        const oldest = thumbnails.keys().next().value;
        const oldCanvas = thumbnails.get(oldest);
        oldCanvas.width = 0;
        oldCanvas.height = 0;
        thumbnails.delete(oldest);
      }
    }
    button.appendChild(thumbnails.get(index));
    button.insertAdjacentHTML(
      "beforeend",
      `<span>${escapeHtml(label)}</span>` +
        (count ? `<span class="rail-badge">${count}</span>` : ""),
    );
    rail.appendChild(button);
  });
}

function toggleFocus(on) {
  const focus = on === undefined ? !bookReader.classList.contains("focus") : on;
  bookReader.classList.toggle("focus", focus);
  if (focus && document.documentElement.requestFullscreen && !document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
  if (!focus && document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }
  showBar();
}

function showBar() {
  bookReader.classList.remove("bar-hidden");
  clearTimeout(barTimer);
  if (bookReader.classList.contains("focus")) {
    barTimer = setTimeout(() => {
      bookReader.classList.add("bar-hidden");
    }, 2000);
  }
}

function showBook(route) {
  const list = books.forCourse(route.course.id);
  const book = route.book === "last" ? list[0] : books.get(route.book);
  if (book) {
    if (
      !(
        bookCourse &&
        bookCourse.id === route.course.id &&
        readerViewer.book() &&
        readerViewer.book().id === book.id
      )
    ) {
      thumbnails.clear();
    }
    bookCourse = route.course;
    collectPages(route.course.id);
    byId("book-back").textContent = /^#[a-z0-9]+\/(hw\/|\d)/.test(returnHash)
      ? "\u2190 Back to the question"
      : "\u2190 Back";
    byId("book-side").classList.remove("open");
    byId("book-name").textContent = book.name;
    byId("book-name").href = "#" + route.course.id + "/books";
    document.title = book.name;
    if (readerViewer.book() && readerViewer.book().id === book.id) {
      if (route.page) {
        readerViewer.goToLabel(route.page);
      }
      updateBookSide();
    } else {
      readerViewer.open(book, route.page);
    }
    showBar();
  } else {
    location.replace("#" + route.course.id + "/books");
  }
}

byId("page-rail").addEventListener("click", (event) => {
  const button = event.target.closest("[data-go-index]");
  if (button) {
    readerViewer.goTo(Number(button.dataset.goIndex));
  }
});

byId("book-side").addEventListener("click", (event) => {
  const goButton = event.target.closest("[data-go-page]");
  if (goButton) {
    readerViewer.goToLabel(goButton.dataset.goPage);
    return;
  }
  const newButton = event.target.closest("[data-new-from]");
  if (newButton) {
    pendingNewPage = readerViewer.label(readerViewer.currentIndex());
    openEditorAfterNavigation = true;
    toggleFocus(false);
    location.hash = newButton.dataset.newFrom;
  }
});

byId("book-side-toggle").addEventListener("click", function () {
  const open = byId("book-side").classList.toggle("open");
  this.setAttribute("aria-expanded", String(open));
});

document.addEventListener("fullscreenchange", () => {
  if (!document.fullscreenElement && bookReader.classList.contains("focus")) {
    bookReader.classList.remove("focus");
    showBar();
  }
});

bookReader.addEventListener("pointermove", (event) => {
  if (event.clientY < 70 || !bookReader.classList.contains("focus")) {
    showBar();
  }
});

byId("book-back").addEventListener("click", () => {
  toggleFocus(false);
  location.hash = returnHash;
});

document.addEventListener("keydown", (event) => {
  if (
    !bookReader.classList.contains("active") ||
    document.querySelector("dialog[open]") ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    isTyping(event.target)
  ) {
    return;
  }
  const key = event.key;
  if (key === "ArrowRight" || key === "PageDown" || key === "j") {
    readerViewer.next(1);
  } else if (key === "ArrowLeft" || key === "PageUp" || key === "k") {
    readerViewer.next(-1);
  } else if (key === "+" || key === "=") {
    readerViewer.zoom(1);
  } else if (key === "-") {
    readerViewer.zoom(-1);
  } else if (key === "0") {
    readerViewer.zoom(0);
  } else if (key === "f") {
    toggleFocus();
  } else if (key === "g") {
    bookReader.querySelector(".page-input").focus();
  } else {
    if (key !== "Escape" || !bookReader.classList.contains("focus")) {
      showBar();
      return;
    }
    toggleFocus(false);
  }
  event.preventDefault();
  showBar();
});

let resizeTimer = null;

window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    readerViewer.refit();
    editorBookViewer.refit();
  }, 200);
});

const editorBook = byId("editor-book");

editorBook.innerHTML =
  '<div class="book-panel-bar"><div class="book-controls" data-book-controls></div></div><div class="book-scroll book-panel-scroll"></div><p class="book-panel-hint">Select text on the page and press Q to start a new question with it.</p>';

const editorBookViewer = new BookViewer(
  editorBook.querySelector(".book-scroll"),
  editorBook.querySelector("[data-book-controls]"),
  {
    compact: true,
    onAction: function (action) {
      const book = editorBookViewer.book();
      if (action === "full" && book) {
        const label = editorBookViewer.currentLabel();
        closeEditor(false);
        location.hash =
          "#" + currentRoute.course.id + "/books/" + book.id + "/" + encodeURIComponent(label);
      }
    },
  },
);

async function showEditorBook(on) {
  editorBody.classList.toggle("with-book", on);
  syncPanelSwitch();
  byId("use-book-page").hidden = true;
  try {
    localStorage.setItem("libraryEditorBook", on ? "1" : "");
  } catch {}
  if (!on) {
    editorBookViewer.close();
    return;
  }
  if (editorBody.classList.contains("with-preview")) {
    setPreview(false);
  }
  const course = currentRoute.course;
  const list = books.forCourse(course.id);
  if (!list.length) {
    editorBook.querySelector(".book-scroll").innerHTML =
      '<div class="book-status"><label class="quiet-button" for="editor-book-file">+ Add PDF</label><input id="editor-book-file" type="file" accept="application/pdf,.pdf" hidden></div>';
    byId("editor-book-file").addEventListener("change", async function () {
      if ((await addBooks(course, this.files)).length) {
        showEditorBook(true);
      }
    });
    return;
  }
  const question = questions[currentQuestion];
  await editorBookViewer.open(list[0], question && question.page);
  byId("use-book-page").hidden = !editorBookViewer.isOpen();
}

byId("use-book-page").addEventListener("click", () => {
  fields.page.value = editorBookViewer.currentLabel();
  fields.page.dispatchEvent(
    new Event("input", {
      bubbles: true,
    }),
  );
});
