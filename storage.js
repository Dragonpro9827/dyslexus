// Saving and loading: IndexedDB access, photo blobs, validating stored data,
// debounced saves, and picking up changes made in other tabs.

const db = (() => {
  let opening = null;
  function open() {
    if (!opening) {
      opening = new Promise((resolve, reject) => {
        if (!window.indexedDB) {
          reject(new Error("IndexedDB unavailable"));
          return;
        }
        const request = indexedDB.open("library", 3);
        request.onupgradeneeded = () => {
          ["data", "photos", "books"].forEach((name) => {
            if (!request.result.objectStoreNames.contains(name)) {
              request.result.createObjectStore(name);
            }
          });
        };
        request.onblocked = () => {
          showToast("Close this page's other tabs so it can finish updating.");
        };
        request.onsuccess = () => {
          request.result.onversionchange = () => {
            request.result.close();
          };
          resolve(request.result);
        };
        request.onerror = () => {
          reject(request.error);
        };
      });
    }
    return opening;
  }
  function run(store, mode, action) {
    return open().then(
      (database) =>
        new Promise((resolve, reject) => {
          const tx = database.transaction(store, mode);
          const request = action(tx.objectStore(store));
          tx.oncomplete = () => {
            resolve(request.result);
          };
          tx.onerror = tx.onabort = () => {
            reject(tx.error || new Error("Storage error"));
          };
        }),
    );
  }
  return {
    get: function (store, key) {
      return run(store, "readonly", (objectStore) => objectStore.get(key));
    },
    put: function (store, key, value) {
      return run(store, "readwrite", (objectStore) => objectStore.put(value, key));
    },
    remove: function (store, key) {
      return run(store, "readwrite", (objectStore) => objectStore.delete(key));
    },
    keys: function (store) {
      return run(store, "readonly", (objectStore) => objectStore.getAllKeys());
    },
    getMany: function (store, keys) {
      return open().then(
        (database) =>
          new Promise((resolve, reject) => {
            const tx = database.transaction(store, "readonly");
            const requests = keys.map((key) => tx.objectStore(store).get(key));
            tx.oncomplete = () => {
              resolve(requests.map((request) => request.result));
            };
            tx.onerror = tx.onabort = () => {
              reject(tx.error || new Error("Storage error"));
            };
          }),
      );
    },
    write: function (store, entries, removals) {
      return run(store, "readwrite", (objectStore) => {
        let last = null;
        entries.forEach((entry) => {
          last = objectStore.put(entry[1], entry[0]);
        });
        (removals || []).forEach((key) => {
          last = objectStore.delete(key);
        });
        return last || objectStore.count();
      });
    },
    entries: function (store) {
      return open().then(
        (database) =>
          new Promise((resolve, reject) => {
            const tx = database.transaction(store, "readonly");
            const keys = tx.objectStore(store).getAllKeys();
            const values = tx.objectStore(store).getAll();
            tx.oncomplete = () => {
              resolve(keys.result.map((key, index) => [key, values.result[index]]));
            };
            tx.onerror = tx.onabort = () => {
              reject(tx.error || new Error("Storage error"));
            };
          }),
      );
    },
    removeAll: function (store, keys) {
      return run(store, "readwrite", (objectStore) => {
        let last = null;
        keys.forEach((key) => {
          last = objectStore.delete(key);
        });
        return last || objectStore.count();
      });
    },
  };
})();

function addPhotoUrl(id, blob) {
  if (!photoUrls.has(id)) {
    photoUrls.set(id, URL.createObjectURL(blob));
    photoSizes.set(id, blob.size);
  }
}

async function storePhoto(blob) {
  const id = newId();
  if (storageOk) {
    await db.put("photos", id, blob);
  }
  addPhotoUrl(id, blob);
  return id;
}

async function photoFromDataUrl(dataUrl) {
  return typeof dataUrl === "string" && /^data:image\//.test(dataUrl)
    ? storePhoto(await (await fetch(dataUrl)).blob())
    : "";
}

function photoDataUrl(id) {
  const url = photoUrls.get(id);
  return url
    ? fetch(url)
        .then((response) => response.blob())
        .then(
          (blob) =>
            new Promise((resolve) => {
              const reader = new FileReader();
              reader.onload = () => {
                resolve(reader.result);
              };
              reader.onerror = () => {
                resolve("");
              };
              reader.readAsDataURL(blob);
            }),
        )
    : Promise.resolve("");
}

function emptySheet() {
  return {
    updated: 0,
    pages: [
      {
        items: [],
      },
      {
        items: [],
      },
    ],
  };
}

function cleanNumber(value, fallback, min, max) {
  const number = typeof value === "number" && isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, number));
}

function cleanSheetItem(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const id = typeof raw.id === "string" && raw.id ? raw.id : newId();
  if (raw.type === "text") {
    const item = {
      id,
      type: "text",
      x: cleanNumber(raw.x, 10, -200, 400),
      y: cleanNumber(raw.y, 10, -300, 600),
      w: cleanNumber(raw.w, 60, 5, 210),
      size: cleanNumber(raw.size, 8, 4, 48),
      text: typeof raw.text === "string" ? raw.text : "",
    };
    if (raw.border === true) {
      item.border = true;
    }
    if (typeof raw.link === "string" && raw.link) {
      item.link = raw.link;
    }
    return item;
  }
  return raw.type === "line"
    ? {
        id,
        type: "line",
        x1: cleanNumber(raw.x1, 10, -200, 400),
        y1: cleanNumber(raw.y1, 10, -300, 600),
        x2: cleanNumber(raw.x2, 60, -200, 400),
        y2: cleanNumber(raw.y2, 10, -300, 600),
        weight: cleanNumber(raw.weight, 0.5, 0.1, 6),
      }
    : raw.type === "box"
      ? {
          id,
          type: "box",
          x: cleanNumber(raw.x, 10, -200, 400),
          y: cleanNumber(raw.y, 10, -300, 600),
          w: cleanNumber(raw.w, 40, 1, 400),
          h: cleanNumber(raw.h, 30, 1, 600),
          weight: cleanNumber(raw.weight, 0.5, 0.1, 6),
        }
      : null;
}

function cleanSheet(raw) {
  const sheet = emptySheet();
  if (raw && Array.isArray(raw.pages)) {
    sheet.pages = [0, 1].map((index) => {
      const page = raw.pages[index];
      return {
        items:
          page && Array.isArray(page.items) ? page.items.map(cleanSheetItem).filter(Boolean) : [],
      };
    });
    sheet.updated = typeof raw.updated === "number" ? raw.updated : 0;
    if (!(raw.columns !== 2 && raw.columns !== 3)) {
      sheet.columns = raw.columns;
    }
  }
  return sheet;
}

function cleanStamps(raw) {
  const stamps = {};
  if (raw && typeof raw === "object") {
    Object.keys(raw).forEach((key) => {
      if (typeof raw[key] === "number") {
        stamps[key] = raw[key];
      }
    });
  }
  return stamps;
}

function cleanLibrary(raw) {
  const usedIds = new Set();
  const lists = {};
  const rawLists = raw && raw.lists;
  if (rawLists && typeof rawLists === "object") {
    const byKey = {};
    Object.keys(rawLists).forEach((key) => {
      const normalKey = normalListKey(key);
      if (!normalKey || !Array.isArray(rawLists[key])) {
        return;
      }
      const merged = byKey[normalKey] || (byKey[normalKey] = new Map());
      rawLists[key].forEach((question) => {
        const id = question && typeof question.id === "string" ? question.id : newId();
        const existing = merged.get(id);
        if (!existing || (Number(question.updated) || 0) > (Number(existing.updated) || 0)) {
          merged.set(id, question);
        }
      });
    });
    Object.keys(byKey).forEach((key) => {
      lists[key] = groupChapters(
        [...byKey[key].values()].map((question) => cleanQuestion(question, usedIds)),
      );
    });
  }
  const sheets = {};
  if (raw && raw.sheets && typeof raw.sheets === "object") {
    Object.keys(raw.sheets).forEach((key) => {
      if (validSheetKeys.has(key)) {
        sheets[key] = cleanSheet(raw.sheets[key]);
      }
    });
  }
  const cleaned = newLibrary();
  cleaned.lists = lists;
  cleaned.sheets = sheets;
  cleaned.deleted = cleanStamps(raw && raw.deleted);
  if (raw && raw.books && typeof raw.books === "object") {
    Object.keys(raw.books).forEach((id) => {
      const book = raw.books[id];
      if (book && typeof book.course === "string" && typeof book.name === "string") {
        cleaned.books[id] = {
          id,
          course: book.course,
          name: book.name,
          size: Number(book.size) || 0,
          added: Number(book.added) || 0,
          updated: Number(book.updated) || 0,
        };
      }
    });
  }
  if (raw && raw.homework && typeof raw.homework === "object") {
    Object.keys(raw.homework).forEach((courseId) => {
      if (
        courseIds.has(courseId) &&
        raw.homework[courseId] &&
        typeof raw.homework[courseId] === "object"
      ) {
        cleaned.homework[courseId] = {};
        Object.values(raw.homework[courseId]).forEach((set) => {
          if (set && typeof set.id === "string" && /^[A-Za-z0-9_-]{1,64}$/.test(set.id)) {
            cleaned.homework[courseId][set.id] = {
              id: set.id,
              title: typeof set.title === "string" && set.title.trim() ? set.title : "Homework",
              added: Number(set.added) || 0,
              updated: Number(set.updated) || 0,
            };
          }
        });
      }
    });
  }
  cleaned.order = cleanStamps(raw && raw.order);
  cleaned.courses = cleanCourses(raw && raw.courses);
  cleaned.pristine = !!(raw && raw.pristine);
  return cleaned;
}

async function questionsWithStoredPhotos(list, usedIds, idMap) {
  const result = [];
  for (const raw of list) {
    const question = cleanQuestion(raw, usedIds);
    if (idMap && raw && typeof raw.id === "string") {
      idMap.set(raw.id, question.id);
    }
    question.photo = "";
    try {
      question.photo = await photoFromDataUrl(raw && raw.photo);
    } catch {
      question.photo = "";
    }
    result.push(question);
  }
  return groupChapters(result);
}

async function loadPhotos() {
  const inUse = new Set(
    allQuestions()
      .map((question) => question.photo)
      .filter(Boolean),
  );
  const unused = [];
  (await db.entries("photos")).forEach((entry) => {
    if (inUse.has(entry[0])) {
      if (entry[1] && !photoUrls.has(entry[0])) {
        addPhotoUrl(entry[0], entry[1]);
      }
    } else {
      unused.push(entry[0]);
    }
  });
  if (unused.length) {
    await db.removeAll("photos", unused);
  }
}

function showLoadedPhotos() {
  if (editor.open) {
    updatePhotoUi();
    renderEditorList();
  } else if (currentRoute && questions[currentQuestion] && questions[currentQuestion].photo) {
    goToQuestion(currentQuestion, true);
  }
}

let photosPending = false;

const savedText = new Map();

const savedLists = new Map();

const dirtyLists = new Set();

let saveEverything = true;

function markList(key) {
  if (key) {
    dirtyLists.add(key);
  }
}

function metaOf(source) {
  return {
    version: 3,
    courses: source.courses || null,
    homework: source.homework,
    sheets: source.sheets,
    books: source.books,
    deleted: source.deleted,
    order: source.order,
    pristine: !!source.pristine,
    listKeys: Object.keys(source.lists),
  };
}

function changedRecords() {
  const changed = new Map();
  const meta = metaOf(library);
  const metaText = JSON.stringify(meta);
  if (savedText.get("meta") !== metaText) {
    changed.set("meta", {
      value: meta,
      text: metaText,
    });
  }
  Object.keys(library.lists).forEach((key) => {
    const list = library.lists[key];
    if (!saveEverything && !dirtyLists.has(key) && savedLists.get(key) === list) {
      return;
    }
    const text = JSON.stringify(list);
    if (savedText.get("list:" + key) !== text) {
      changed.set("list:" + key, {
        value: list,
        text,
      });
    }
  });
  const removed = [...savedText.keys()].filter(
    (key) => key.startsWith("list:") && !(key.slice(5) in library.lists),
  );
  return {
    changed,
    removed,
  };
}

function saveLibrary() {
  const records = changedRecords();
  const changed = [...records.changed.keys()];
  const removed = records.removed;
  saveEverything = false;
  dirtyLists.clear();
  changed.forEach((key) => {
    savedText.set(key, records.changed.get(key).text);
  });
  removed.forEach((key) => {
    savedText.delete(key);
  });
  savedLists.clear();
  Object.keys(library.lists).forEach((key) => {
    savedLists.set(key, library.lists[key]);
  });
  return changed.length || removed.length
    ? db
        .write(
          "data",
          changed.map((key) => [key, records.changed.get(key).value]),
          removed,
        )
        .then(
          () => {
            if (channel) {
              channel.postMessage({
                changed,
                removed,
              });
            }
          },
          (error) => {
            changed.concat(removed).forEach((key) => {
              savedText.set(key, "");
            });
            saveEverything = true;
            throw error;
          },
        )
    : Promise.resolve();
}

async function readStoredLibrary() {
  const meta = await db.get("data", "meta");
  if (!meta) {
    return null;
  }
  const listKeys = meta.listKeys || [];
  const lists = {};
  (
    await db.getMany(
      "data",
      listKeys.map((key) => "list:" + key),
    )
  ).forEach((list, index) => {
    if (Array.isArray(list)) {
      lists[listKeys[index]] = list;
    }
  });
  return {
    meta,
    lists,
  };
}

async function loadLibrary() {
  try {
    const stored = await readStoredLibrary();
    if (stored) {
      library = cleanLibrary(
        Object.assign({}, stored.meta, {
          lists: stored.lists,
        }),
      );
      savedText.set("meta", JSON.stringify(stored.meta));
      Object.keys(stored.lists).forEach((key) => {
        savedText.set("list:" + key, JSON.stringify(stored.lists[key]));
      });
    } else {
      library = newLibrary();
      library.pristine = true;
      library.lists["math1-1-book"] = await questionsWithStoredPhotos(
        starterQuestions(),
        new Set(),
      );
    }
    let pending = null;
    try {
      pending = JSON.parse(localStorage.getItem(pendingKey));
    } catch {}
    if (
      pending &&
      pending.records &&
      pending.time > Number(localStorage.getItem("librarySavedAt") || 0)
    ) {
      library = cleanLibrary(
        applyRecords(Object.assign({}, library), pending.records, pending.removed || []),
      );
      sync.markDirty();
    }
    if (!stored || (pending && pending.records)) {
      await saveLibrary();
    }
    try {
      localStorage.setItem("librarySavedAt", String(Date.now()));
      localStorage.removeItem(pendingKey);
    } catch {}
    photosPending = true;
  } catch {
    storageOk = false;
    lastSaveOk = false;
    library = newLibrary();
    library.lists["math1-1-book"] = await questionsWithStoredPhotos(starterQuestions(), new Set());
  }
}

function applyRecords(target, records, removed) {
  target.lists = Object.assign({}, target.lists);
  Object.keys(records).forEach((key) => {
    if (key === "meta") {
      const meta = records[key];
      ["homework", "sheets", "books", "deleted", "order", "pristine"].forEach((field) => {
        target[field] = meta[field] || (field !== "pristine" && {});
      });
      target.courses = meta.courses || null;
      Object.keys(target.lists).forEach((key) => {
        if (!(meta.listKeys || []).includes(key)) {
          delete target.lists[key];
        }
      });
    } else {
      if (key.startsWith("list:")) {
        target.lists[key.slice(5)] = records[key];
      }
    }
  });
  removed.forEach((key) => {
    if (key.startsWith("list:")) {
      delete target.lists[key.slice(5)];
    }
  });
  return target;
}

const saveStatus = byId("save-status");

const saveNotice = byId("save-notice");

let saveTimer = null;

const channel = "BroadcastChannel" in window ? new BroadcastChannel("library") : null;

function setStatus(text, state) {
  saveStatus.textContent = text;
  saveStatus.className = "save-status" + (state ? " " + state : "");
}

function showSaveState() {
  if (storageOk) {
    if (lastSaveOk) {
      setStatus("Saved", "");
      saveNotice.hidden = true;
    } else {
      setStatus("Not saved", "error");
      saveNotice.textContent =
        "Your latest changes aren't saved: the browser refused to store them (storage may be full). Export a backup to keep them, then remove some photos.";
      saveNotice.hidden = false;
    }
  } else {
    setStatus("Not saved", "error");
    saveNotice.textContent =
      "This browser isn't letting the page save, so changes only last until you close the tab. Use Export to keep a copy.";
    saveNotice.hidden = false;
  }
}

function commitSave() {
  markList(currentListKey);
  clearTimeout(saveTimer);
  saveTimer = null;
  library.pristine = false;
  sync.markDirty();
  if (!storageOk) {
    showSaveState();
  }
  return storageOk
    ? saveLibrary().then(
        () => {
          lastSaveOk = true;
          try {
            localStorage.setItem("librarySavedAt", String(Date.now()));
            localStorage.removeItem(pendingKey);
          } catch {}
          showSaveState();
          updateStorageInfo();
        },
        () => {
          lastSaveOk = false;
          showSaveState();
          if (!editor.open) {
            showToast(
              "Couldn't save: browser storage may be full. Export a backup to keep your work.",
            );
          }
        },
      )
    : Promise.resolve();
}

function scheduleSave() {
  markList(currentListKey);
  setStatus("Saving\u2026", "saving");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(commitSave, 400);
}

function flushSave() {
  if (saveTimer) {
    commitSave();
  }
}

const pendingKey = "libraryPending";

function saveBeforeLeaving() {
  if (saveTimer) {
    try {
      const records = changedRecords();
      const values = {};
      records.changed.forEach((record, key) => {
        values[key] = record.value;
      });
      localStorage.setItem(
        pendingKey,
        JSON.stringify({
          time: Date.now(),
          records: values,
          removed: records.removed,
        }),
      );
    } catch {}
    flushSave();
  }
}

function applyLibraryChange(reloadQuestion, keepUndo) {
  applyCourses();
  if (settingsOpen() && !byId("course-editor").contains(document.activeElement)) {
    renderCourseEditor();
  }
  const currentId = questions[currentQuestion] && questions[currentQuestion].id;
  if (!keepUndo) {
    undoStack.length = 0;
  }
  if (currentListKey) {
    questions = listQuestions(currentListKey);
    const index = questions.findIndex((question) => question.id === currentId);
    if (index >= 0) {
      currentQuestion = index;
    }
  }
  if (editor.open) {
    if (!questions.length) {
      questions.push(blankQuestion(""));
    }
    currentQuestion = Math.min(currentQuestion, questions.length - 1);
    if (reloadQuestion) {
      loadEditorQuestion();
    } else {
      updateHeading();
      renderEditorList();
    }
  } else if (currentRoute) {
    renderReader();
  } else if (currentSheet) {
    if (!canvas.isEditing()) {
      renderSheetPage();
    }
  } else {
    renderHome();
  }
}

window.addEventListener("pagehide", saveBeforeLeaving);

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    saveBeforeLeaving();
  }
});

if (channel) {
  channel.onmessage = async (event) => {
    const message = event.data;
    if (!message || !Array.isArray(message.changed) || saveTimer || canvas.isEditing()) {
      return;
    }
    const values = await db.getMany("data", message.changed).catch(() => null);
    if (!values) {
      return;
    }
    const records = {};
    message.changed.forEach((key, index) => {
      if (values[index] !== undefined) {
        records[key] = values[index];
      }
    });
    library = applyRecords(library, records, message.removed || []);
    Object.keys(records).forEach((key) => {
      savedText.set(key, JSON.stringify(records[key]));
      if (key.startsWith("list:")) {
        savedLists.set(key.slice(5), library.lists[key.slice(5)]);
      }
    });
    (message.removed || []).forEach((key) => {
      savedText.delete(key);
      savedLists.delete(key.slice(5));
    });
    await loadPhotos().catch(() => {});
    applyLibraryChange(true);
    showToast("Updated with changes from another tab.");
  };
}
