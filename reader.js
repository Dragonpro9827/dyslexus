// The question reader: one question at a time, practice mode, keyboard,
// swipe and wheel navigation, photo zoom and printing.

let openEditorAfterNavigation = false;

let pendingNewPage = "";

const practiceKey = "libraryPractice";

let practice = (() => {
  try {
    return localStorage.getItem(practiceKey) !== "0";
  } catch {
    return true;
  }
})();

const revealed = new Set();

function setPractice(on) {
  practice = on;
  byId("practice-switch").setAttribute("aria-pressed", String(on));
  if (currentRoute) {
    goToQuestion(currentQuestion, true);
  }
}

function workingHidden(question) {
  return (
    practice &&
    !revealed.has(question.id) &&
    !!(question.solutionEquation.trim() || question.notes.trim() || question.photo)
  );
}

function renderReader() {
  const empty = questions.length === 0;
  readerEmpty.hidden = !empty;
  readerNav.hidden = empty;
  byId("phone-bar").hidden = empty;
  menuButton.hidden = empty;
  byId("reader-back").textContent = byId("reader-back-phone").textContent =
    "\u2190 " + currentRoute.kicker;
  byId("list-actions").hidden = !currentRoute.homework;
  renderProblemLinks();
  goToQuestion(currentQuestion, true);
}

function routeHash(route, number) {
  return route.base + (number ? "/" + number : "");
}

function renderProblemLinks() {
  let lastChapter = null;
  problemLinks.innerHTML = questions
    .map((question, index) => {
      const chapter = question.chapter.trim() || "Other";
      const heading =
        currentRoute.homework || chapter === lastChapter ? "" : `<h3>${escapeHtml(chapter)}</h3>`;
      lastChapter = chapter;
      return (
        heading +
        `<a href="${routeHash(currentRoute, index + 1)}" data-question="${index}"><span class="link-label">${escapeHtml(questionLabel(question))}</span><span class="menu-number">${index + 1}</span></a>`
      );
    })
    .join("");
}

function goToQuestion(index, force) {
  const previous = currentQuestion;
  currentQuestion = Math.max(0, Math.min(index, questions.length - 1));
  const moved = currentQuestion !== previous;
  if (!moved && !force) {
    return;
  }
  const { length } = questions;
  const question = questions[currentQuestion];
  const hide = !!question && workingHidden(question);
  problemStrip.innerHTML = question
    ? questionHtml(question, false, {
        hide,
      })
    : "";
  renderMath(problemStrip);
  const count = length ? currentQuestion + 1 + " / " + length : "";
  questionPosition.textContent = count;
  byId("reader-count").textContent = count;
  byId("phone-count").textContent = count;
  byId("reader-progress-fill").style.width = length
    ? ((currentQuestion + 1) / length) * 100 + "%"
    : "0";
  problemLinks.querySelectorAll("[data-question]").forEach((link) => {
    const active = Number(link.dataset.question) === currentQuestion;
    link.classList.toggle("active", active);
    if (active) {
      link.setAttribute("aria-current", "true");
    } else {
      link.removeAttribute("aria-current");
    }
  });
  [
    ["prev", currentQuestion - 1],
    ["next", currentQuestion + 1],
  ].forEach((pair) => {
    const target = questions[pair[1]];
    const link = byId(pair[0] + "-link");
    link.setAttribute("aria-disabled", String(!target));
    link.href = routeHash(currentRoute, target ? pair[1] + 1 : currentQuestion + 1);
    byId(pair[0] + "-name").textContent = target ? questionLabel(target) : "";
    byId("phone-" + pair[0]).disabled = !target;
  });
  const bookLink = byId("reader-book-link");
  const page = question && question.page.trim();
  bookLink.hidden = !(page && books.forCourse(currentRoute.course.id).length);
  if (!bookLink.hidden) {
    bookLink.href = `#${currentRoute.course.id}/books/last/${encodeURIComponent(page)}`;
    bookLink.textContent = "Book p. " + page;
  }
  byId("phone-reveal").hidden = !hide;
  byId("phone-count").hidden = hide;
  closeMenu();
  if (question) {
    rememberQuestion(question);
    history.replaceState(null, "", routeHash(currentRoute, currentQuestion + 1));
    document.title = `${questionLabel(question)} \xB7 ${currentRoute.title}`;
  } else {
    history.replaceState(null, "", routeHash(currentRoute));
    document.title = currentRoute.title;
  }
  if (moved) {
    window.scrollTo(0, 0);
  }
}

// Shows the hidden working for the current question. Returns false if there was nothing to reveal.
function revealWorking() {
  const question = questions[currentQuestion];
  if (!question || !workingHidden(question)) {
    return false;
  }
  revealed.add(question.id);
  goToQuestion(currentQuestion, true);
  return true;
}

function openMenu() {
  readerSide.classList.add("open");
  menuButton.setAttribute("aria-expanded", "true");
}

function closeMenu() {
  readerSide.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
}

function insideScrollingMath(target) {
  const math = target && target.closest && target.closest(".equation, .working");
  return !!(math && math.scrollWidth > math.clientWidth);
}

byId("practice-switch").setAttribute("aria-pressed", String(practice));

byId("practice-switch").addEventListener("click", () => {
  setPractice(!practice);
});

problemStrip.addEventListener("click", (event) => {
  if (event.target.closest("[data-reveal]")) {
    revealWorking();
  }
});

byId("phone-reveal").addEventListener("click", revealWorking);

byId("phone-prev").addEventListener("click", () => {
  goToQuestion(currentQuestion - 1, false);
});

byId("phone-next").addEventListener("click", () => {
  goToQuestion(currentQuestion + 1, false);
});

["prev", "next"].forEach((side) => {
  byId(side + "-link").addEventListener("click", (event) => {
    event.preventDefault();
    goToQuestion(currentQuestion + (side === "next" ? 1 : -1), false);
  });
});

menuButton.addEventListener("click", (event) => {
  event.stopPropagation();
  if (readerSide.classList.contains("open")) {
    closeMenu();
  } else {
    openMenu();
  }
});

problemLinks.addEventListener("click", (event) => {
  const link = event.target.closest("[data-question]");
  if (link) {
    event.preventDefault();
    goToQuestion(Number(link.dataset.question), false);
    closeMenu();
  }
});

document.addEventListener("click", (event) => {
  if (readerSide.classList.contains("open") && !readerSide.contains(event.target)) {
    closeMenu();
  }
});

byId("add-first").addEventListener("click", () => openEditor());

byId("edit-button").addEventListener("click", () => openEditor());

let lastWheelNavigation = 0;

problemStrip.addEventListener(
  "wheel",
  (event) => {
    if (insideScrollingMath(event.target)) {
      return;
    }
    const delta = Math.abs(event.deltaX) > 20 ? event.deltaX : event.shiftKey ? event.deltaY : 0;
    if (Math.abs(delta) <= 20) {
      return;
    }
    const now = performance.now();
    if (now - lastWheelNavigation >= 420) {
      lastWheelNavigation = now;
      event.preventDefault();
      goToQuestion(currentQuestion + (delta > 0 ? 1 : -1), false);
    }
  },
  {
    passive: false,
  },
);

let touchStart = null;

function openPhoto(src) {
  byId("photo-zoom").src = src;
  photoDialog.classList.remove("actual");
  photoDialog.showModal();
}

problemStrip.addEventListener(
  "touchstart",
  (event) => {
    const touch = event.changedTouches[0];
    touchStart = insideScrollingMath(event.target)
      ? null
      : {
          x: touch.clientX,
          y: touch.clientY,
        };
  },
  {
    passive: true,
  },
);

problemStrip.addEventListener(
  "touchend",
  (event) => {
    if (!touchStart) {
      return;
    }
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      goToQuestion(currentQuestion + (dx < 0 ? 1 : -1), false);
    }
  },
  {
    passive: true,
  },
);

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-zoom]");
  if (button) {
    openPhoto(button.querySelector("img").src);
  }
});

photoDialog.addEventListener("click", (event) => {
  if (event.target.id === "photo-zoom") {
    photoDialog.classList.toggle("actual");
  } else {
    photoDialog.close();
  }
});

window.addEventListener("beforeprint", () => {
  if (currentRoute && !editor.open && questions.length) {
    problemStrip.innerHTML = questions.map((question) => questionHtml(question, false)).join("");
    renderMath(problemStrip);
  }
});

window.addEventListener("afterprint", () => {
  if (currentRoute && !editor.open) {
    goToQuestion(currentQuestion, true);
  }
});

document.addEventListener("keydown", (event) => {
  if (
    editor.open ||
    !currentRoute ||
    event.defaultPrevented ||
    document.querySelector("dialog[open]") ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    isTyping(event.target)
  ) {
    return;
  }
  const key = event.key;
  if (key !== "Escape") {
    if (key === " " && revealWorking()) {
      event.preventDefault();
    } else {
      if (key === "ArrowRight" || key === "j") {
        goToQuestion(currentQuestion + 1, false);
      } else if (key === "ArrowLeft" || key === "k") {
        goToQuestion(currentQuestion - 1, false);
      } else if (key === "e") {
        openEditor();
      } else {
        if (key !== "?") {
          return;
        }
        shortcutsDialog.showModal();
      }
      event.preventDefault();
    }
  } else {
    closeMenu();
  }
});

byId("photo-close").addEventListener("click", (event) => {
  event.stopPropagation();
  photoDialog.close();
});
