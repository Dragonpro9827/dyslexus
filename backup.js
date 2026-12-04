// Exporting and importing backup files.

function sheetHasContent(sheet) {
  return !!(sheet && sheet.pages && sheet.pages.some((page) => page.items.length));
}

async function exportLibrary(withPhotos) {
  flushSave();
  const lists = {};
  for (const key of Object.keys(library.lists)) {
    const list = library.lists[key];
    if (list.length) {
      lists[key] = [];
      for (const question of list) {
        const copy = Object.assign({}, question);
        copy.photo = withPhotos && question.photo ? await photoDataUrl(question.photo) : "";
        lists[key].push(copy);
      }
    }
  }
  const sheets = {};
  Object.keys(library.sheets).forEach((key) => {
    if (sheetHasContent(library.sheets[key])) {
      sheets[key] = library.sheets[key];
    }
  });
  const backup = {
    version: 3,
    exported: new Date().toISOString(),
    lists,
    homework: library.homework,
    sheets,
    courses: library.courses,
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], {
    type: "application/json",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download =
    "backup-" + (withPhotos ? "" : "text-") + new Date().toISOString().slice(0, 10) + ".json";
  try {
    localStorage.setItem("libraryLastExport", String(Date.now()));
  } catch {}
  updateStorageInfo();
  link.click();
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, 1000);
  showToast("Exported a " + formatBytes(blob.size) + " backup.");
}

byId("export-questions").addEventListener("click", () => {
  exportLibrary(true);
});

byId("export-text").addEventListener("click", () => {
  exportLibrary(false);
});

const importBar = byId("import-bar");

let pendingImport = null;

function hideImportBar() {
  pendingImport = null;
  importBar.hidden = true;
}

function readBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("That isn't a backup file.");
  }
  if (data && typeof data.version === "number" && data.version > 3) {
    throw new Error("That backup was made by a newer version of this page.");
  }
  const lists = data && data.lists;
  if (lists && typeof lists === "object") {
    const merged = {};
    let count = 0;
    Object.keys(lists).forEach((key) => {
      const normalKey = normalListKey(key);
      if (normalKey && Array.isArray(lists[key]) && lists[key].length) {
        merged[normalKey] = (merged[normalKey] || []).concat(lists[key]);
        count += lists[key].length;
      }
    });
    const sheets = {};
    if (data.sheets && typeof data.sheets === "object") {
      Object.keys(data.sheets).forEach((key) => {
        const sheet = cleanSheet(data.sheets[key]);
        if (validSheetKeys.has(key) && sheetHasContent(sheet)) {
          sheets[key] = sheet;
        }
      });
    }
    const sheetCount = Object.keys(sheets).length;
    if (!count && !sheetCount) {
      throw new Error("That file has no questions in it.");
    }
    const homework = cleanLibrary({
      homework: data.homework,
    }).homework;
    return {
      lists: merged,
      homework,
      sheets,
      courses: cleanCourses(data.courses),
      count,
      sheetCount,
    };
  }
  throw new Error("That isn't a backup file.");
}

async function applyImport(replace) {
  const backup = pendingImport;
  hideImportBar();
  if (!backup) {
    return;
  }
  flushSave();
  const snapshot = takeSnapshot(true);
  const now = Date.now();
  const usedIds = new Set(replace ? [] : allQuestions().map((question) => question.id));
  const lists = backup.lists;
  if (replace) {
    allQuestions().forEach((question) => {
      library.deleted[question.id] = now;
    });
    library.lists = {};
  }
  for (const key of Object.keys(lists)) {
    const imported = await questionsWithStoredPhotos(lists[key], usedIds);
    imported.forEach((question) => {
      question.updated = now;
      delete library.deleted[question.id];
    });
    const list = listQuestions(key);
    list.push(...imported);
    groupChapters(list);
    library.order[key] = now;
    markList(key);
  }
  if (backup.courses) {
    if (replace) {
      library.courses = Object.assign({}, backup.courses, {
        updated: now,
      });
    } else {
      applyCourses();
      backup.courses.items.forEach((course) => {
        if (!courses.some((existing) => existing.id === course.id)) {
          courses.push(cloneCourse(course));
        }
      });
      library.courses = {
        updated: now,
        items: courses.map(cloneCourse),
      };
    }
  }
  if (replace) {
    library.homework = {};
  }
  Object.keys(backup.homework || {}).forEach((courseId) => {
    const sets = library.homework[courseId] || (library.homework[courseId] = {});
    Object.values(backup.homework[courseId]).forEach((set) => {
      if (!sets[set.id]) {
        sets[set.id] = Object.assign({}, set, {
          updated: now,
        });
      }
      delete library.deleted[set.id];
    });
  });
  Object.keys(backup.sheets).forEach((key) => {
    if (replace || !sheetHasContent(library.sheets[key])) {
      library.sheets[key] = Object.assign(cleanSheet(backup.sheets[key]), {
        updated: now,
      });
    }
  });
  await commitSave();
  applyLibraryChange(true);
  updateStorageInfo();
  showToast(
    "Imported " + backup.count + " question" + (backup.count === 1 ? "" : "s") + ".",
    "Undo",
    () => {
      restoreSnapshot(snapshot);
      commitSave();
      applyLibraryChange(true);
      showToast("Import undone.");
    },
  );
}

byId("import-questions").addEventListener("change", function () {
  const file = this.files[0];
  this.value = "";
  if (file) {
    file
      .text()
      .then((text) => {
        const backup = readBackup(text);
        pendingImport = backup;
        const plural = (count, noun) => count + " " + noun + (count === 1 ? "" : "s");
        byId("import-text").textContent =
          `\u201C${file.name}\u201D has ${plural(backup.count, "question")}` +
          (backup.sheetCount ? ` and ${plural(backup.sheetCount, "cheat sheet")}.` : ".");
        importBar.hidden = false;
      })
      .catch((error) => {
        hideImportBar();
        showToast(error.message || "That isn't a backup file.");
      });
  }
});

byId("import-append").addEventListener("click", () => {
  applyImport(false);
});

byId("import-replace").addEventListener("click", () => {
  applyImport(true);
});

byId("import-cancel").addEventListener("click", hideImportBar);
