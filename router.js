// Hash routes (#math1/3, #math1/hw/<id>, #math1/midterm, #math1/books/...)
// and switching between pages.

function weekRoute(course, number, question) {
  return {
    type: "list",
    course,
    key: listKey(course, number),
    base: "#" + course.id + "/" + number,
    title: (course.weeks[number - 1] || "").trim() || course.unit + " " + number,
    kicker: course.name + " \xB7 " + course.unit + " " + number,
    homework: false,
    question: Math.max(1, question || 1),
  };
}

function homeworkRoute(course, id, question) {
  const set = (library.homework[course.id] || {})[id];
  return set
    ? {
        type: "list",
        course,
        key: homeworkKey(course.id, id),
        base: "#" + course.id + "/hw/" + id,
        title: set.title,
        kicker: course.name + " \xB7 Homework",
        homework: true,
        question: Math.max(1, question || 1),
      }
    : null;
}

function parseRoute() {
  const parts = location.hash.slice(1).split("/");
  if (parts[0] === "settings") {
    return {
      type: "settings",
    };
  }
  const course = courses.find((candidate) => candidate.id === parts[0]);
  if (!course) {
    return null;
  }
  if (parts[1] === "midterm" || parts[1] === "final") {
    return {
      type: "sheet",
      course,
      which: parts[1],
    };
  }
  if (parts[1] === "books") {
    return parts[2]
      ? {
          type: "book",
          course,
          book: decodeURIComponent(parts[2]),
          page: parts[3] ? decodeURIComponent(parts[3]) : "",
        }
      : {
          type: "books",
          course,
        };
  }
  if (parts[1] === "hw") {
    return homeworkRoute(course, parts[2], Number(parts[3]));
  }
  const number = Number(parts[1]);
  return !Number.isInteger(number) || number < 1 || number > course.weeks.length
    ? null
    : weekRoute(course, number, Number(parts[2]));
}

function showPage(event) {
  if (editor.open) {
    closeEditor(false);
  }
  const route = parseRoute();
  const page = route ? (route.type === "list" ? "reader" : route.type) : "home";
  if (page === "book" && event && event.oldURL) {
    const hash = new URL(event.oldURL).hash;
    if (!/\/books\/./.test(hash)) {
      returnHash = hash || "#home";
    }
  }
  if (page !== "book") {
    if (readerViewer.isOpen() || readerViewer.book()) {
      readerViewer.close();
    }
    bookReader.classList.remove("focus", "bar-hidden");
  }
  document.querySelectorAll("[data-page]").forEach((element) => {
    element.classList.toggle("active", element.dataset.page === page);
  });
  closeMenu();
  currentRoute = page === "reader" ? route : null;
  currentSheet =
    page === "sheet"
      ? {
          course: route.course,
          which: route.which,
          key: sheetKey(route.course, route.which),
        }
      : null;
  if (page !== "reader") {
    currentListKey = "";
    if (page === "sheet") {
      renderSheetPage();
    } else if (page === "books") {
      showShelf(route.course);
    } else if (page === "settings") {
      showSettings();
    } else {
      if (page === "book") {
        showBook(route);
        return;
      }
      renderHome();
      document.title = "Courses";
    }
    window.scrollTo(0, 0);
    return;
  }
  currentListKey = route.key;
  questions = listQuestions(currentListKey);
  currentQuestion = route.question - 1;
  byId("reader-title").textContent = route.title;
  renderReader();
  window.scrollTo(0, 0);
  if (openEditorAfterNavigation) {
    openEditorAfterNavigation = false;
    openEditor();
  }
}
