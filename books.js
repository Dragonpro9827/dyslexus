// PDF textbooks: stored per course, the shelf page, adding and removing.

const bookSyncLimit = 94371840;

const books = (() => {
  let state = {};
  let deviceOnly = {};
  let stateTimer = null;
  const statuses = {};
  function saveBookState() {
    clearTimeout(stateTimer);
    stateTimer = setTimeout(() => {
      db.put("data", "bookState", {
        state,
        deviceOnly,
      }).catch(() => {});
    }, 400);
  }
  function all() {
    return Object.values(library.books)
      .concat(Object.values(deviceOnly))
      .map((book) =>
        Object.assign(
          {
            lastPage: 1,
            zoom: "fit",
            opened: 0,
            pages: 0,
          },
          state[book.id] || {},
          book,
          {
            deviceOnly: !!deviceOnly[book.id],
          },
        ),
      );
  }
  return {
    load: async function () {
      try {
        const stored = await db.get("data", "bookState");
        if (stored) {
          state = stored.state || {};
          deviceOnly = stored.deviceOnly || {};
        }
        const keys = await db.keys("books");
        for (const id of keys) {
          if (!library.books[id] && !deviceOnly[id]) {
            await db.remove("books", id);
          }
        }
      } catch {}
    },
    all,
    forCourse: function (courseId) {
      return all()
        .filter((book) => book.course === courseId)
        .sort((a, b) => (b.opened || 0) - (a.opened || 0) || a.added - b.added);
    },
    get: function (id) {
      return all().find((book) => book.id === id);
    },
    add: async function (courseId, files) {
      const added = [];
      for (const file of files) {
        if (!file || (!/pdf/i.test(file.type) && !/\.pdf$/i.test(file.name || ""))) {
          showToast("\u201C" + (file && file.name) + "\u201D isn't a PDF.");
          continue;
        }
        const id = newId();
        try {
          await db.put("books", id, file);
        } catch {
          showToast("Not enough space on this device for \u201C" + file.name + "\u201D.");
          continue;
        }
        const book = {
          id,
          course: courseId,
          name: file.name.replace(/\.pdf$/i, ""),
          size: file.size,
          added: Date.now(),
        };
        if (file.size > bookSyncLimit) {
          deviceOnly[id] = book;
          showToast("\u201C" + book.name + "\u201D is over 90 MB, so it stays on this device.");
        } else {
          library.books[id] = Object.assign(book, {
            updated: Date.now(),
          });
        }
        state[id] = {
          lastPage: 1,
          zoom: "fit",
          opened: 0,
          pages: 0,
        };
        added.push(book);
      }
      if (added.length && navigator.storage && navigator.storage.persist) {
        navigator.storage.persist().catch(() => {});
      }
      saveBookState();
      if (added.length) {
        commitSave();
      }
      return added;
    },
    update: function (id, changes) {
      state[id] = Object.assign(state[id] || {}, changes);
      saveBookState();
    },
    remove: function (id) {
      const book = library.books[id];
      const deviceBook = deviceOnly[id];
      if (!book && !deviceBook) {
        return null;
      }
      if (book) {
        delete library.books[id];
        library.deleted[id] = Date.now();
        commitSave();
      } else {
        delete deviceOnly[id];
        saveBookState();
      }
      const timer = setTimeout(() => {
        db.remove("books", id).catch(() => {});
      }, 9000);
      return () => {
        clearTimeout(timer);
        if (book) {
          delete library.deleted[id];
          library.books[id] = Object.assign(book, {
            updated: Date.now(),
          });
          commitSave();
        } else {
          deviceOnly[id] = deviceBook;
          saveBookState();
        }
      };
    },
    file: async function (id, onProgress) {
      const stored = await db.get("books", id);
      if (stored) {
        return stored;
      }
      if (deviceOnly[id]) {
        throw new Error("This book's file isn't on this device any more.");
      }
      if (!sync.info().config) {
        throw new Error(
          "This book was added on another device. Turn on sync in Settings to download it here.",
        );
      }
      statuses[id] = "downloading";
      try {
        const blob = await sync.downloadBook(id, onProgress);
        try {
          await db.put("books", id, blob);
        } catch {}
        return blob;
      } finally {
        delete statuses[id];
      }
    },
    status: function (id) {
      return statuses[id] || "";
    },
    setStatus: function (id, status) {
      if (status) {
        statuses[id] = status;
      } else {
        delete statuses[id];
      }
      if (currentRoute === null && !currentSheet && parseRoute() && parseRoute().type === "books") {
        showShelf(parseRoute().course);
      }
    },
  };
})();

function showShelf(course) {
  byId("books-back").textContent = "\u2190 " + course.name;
  document.title = course.name + " book";
  const list = books.forCourse(course.id);
  byId("book-shelf").innerHTML = list.length
    ? '<ul class="shelf">' +
      list
        .map((book) => {
          const note = books.status(book.id) || (book.deviceOnly ? "this device only" : "");
          return (
            `<li><a href="#${course.id}/books/${book.id}">${escapeHtml(book.name)}</a>` +
            (note ? `<span class="shelf-note">${note}</span>` : "") +
            `<button class="quiet-button" type="button" data-remove="${book.id}">remove</button></li>`
          );
        })
        .join("") +
      "</ul>"
    : "";
}

async function addBooks(course, files) {
  const added = await books.add(course.id, Array.from(files));
  if (added.length) {
    showToast(
      added.length === 1
        ? "Added \u201C" + added[0].name + "\u201D."
        : "Added " + added.length + " books.",
    );
  }
  return added;
}

byId("book-file").addEventListener("change", async function () {
  const files = this.files;
  const route = parseRoute();
  if (route && route.type === "books") {
    await addBooks(route.course, files);
    showShelf(route.course);
  }
  this.value = "";
});

const booksPage = document.querySelector('[data-page="books"]');

booksPage.addEventListener("dragover", (event) => {
  if (event.dataTransfer && [...event.dataTransfer.types].includes("Files")) {
    event.preventDefault();
    booksPage.classList.add("dragging");
  }
});

booksPage.addEventListener("dragleave", (event) => {
  if (!booksPage.contains(event.relatedTarget)) {
    booksPage.classList.remove("dragging");
  }
});

booksPage.addEventListener("drop", async (event) => {
  const route = parseRoute();
  if (route && route.type === "books" && event.dataTransfer.files.length) {
    event.preventDefault();
    booksPage.classList.remove("dragging");
    await addBooks(route.course, event.dataTransfer.files);
    showShelf(route.course);
  }
});

byId("book-shelf").addEventListener("click", (event) => {
  const route = parseRoute();
  const button = event.target.closest("[data-remove]");
  if (button) {
    const book = books.get(button.dataset.remove);
    const undo = books.remove(book.id);
    showShelf(route.course);
    showToast("Removed \u201C" + book.name + "\u201D from this device.", "Undo", () => {
      undo();
      showShelf(route.course);
    });
  }
});
