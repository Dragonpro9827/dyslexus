// Settings → Courses: rename, reorder, add and remove courses and weeks.

(() => {
  const box = byId("course-editor");
  let typingTimer = null;
  function saveSoon() {
    clearTimeout(typingTimer);
    typingTimer = setTimeout(saveCourses, 500);
  }
  function questionCount(course, index) {
    return (library.lists[listKey(course, index + 1)] || []).length;
  }
  function uniqueId(name) {
    const taken = new Set(
      courses
        .map((course) => course.id)
        .concat(Object.keys(library.lists).map((key) => key.split("-")[0]))
        .concat(Object.keys(library.homework)),
    );
    let base =
      (name || "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 12) || "course";
    let id = base;
    let suffix = 2;
    while (taken.has(id)) {
      id = base + suffix++;
    }
    return id;
  }
  window.renderCourseEditor = () => {
    box.innerHTML = courses.length
      ? courses
          .map((course, index) => {
            const weeks = course.weeks
              .map((title, index) => {
                const count = questionCount(course, index);
                const isLast = index === course.weeks.length - 1;
                return (
                  '<li><span class="ce-n">' +
                  escapeHtml(course.unit) +
                  " " +
                  (index + 1) +
                  (count ? ' <span class="ce-count">(' + count + ")</span>" : "") +
                  '</span><input type="text" data-week="' +
                  index +
                  '" value="' +
                  escapeHtml(title) +
                  '" aria-label="' +
                  escapeHtml(course.unit + " " + (index + 1)) +
                  ' name">' +
                  (isLast
                    ? '<button class="ce-x" type="button" data-drop-week title="Remove ' +
                      escapeHtml(course.unit + " " + (index + 1)) +
                      '" aria-label="Remove ' +
                      escapeHtml(course.unit + " " + (index + 1)) +
                      '">\xD7</button>'
                    : "<span></span>") +
                  "</li>"
                );
              })
              .join("");
            return (
              '<div class="ce" data-course="' +
              course.id +
              '"><div class="ce-head"><input type="text" class="ce-name" data-name value="' +
              escapeHtml(course.name) +
              '" aria-label="Course name"><input type="text" class="ce-unit" data-unit value="' +
              escapeHtml(course.unit) +
              '" list="unit-options" aria-label="What each part is called"><div class="ce-tools"><button type="button" data-move="-1" title="Move up" aria-label="Move up"' +
              (index ? "" : " disabled") +
              '>\u2191</button><button type="button" data-move="1" title="Move down" aria-label="Move down"' +
              (index < courses.length - 1 ? "" : " disabled") +
              '>\u2193</button><button type="button" data-drop-course>Remove</button></div></div>' +
              (weeks
                ? '<ol class="ce-weeks">' + weeks + "</ol>"
                : '<p class="ce-empty">No ' +
                  escapeHtml(course.unit.toLowerCase()) +
                  "s yet.</p>") +
              '<button class="ce-add" type="button" data-add-week>+ Add ' +
              escapeHtml(course.unit.toLowerCase()) +
              "</button></div>"
            );
          })
          .join("") +
        '<datalist id="unit-options"><option value="Week"><option value="Module"><option value="Lecture"><option value="Chapter"><option value="Topic"></datalist>'
      : '<p class="ce-empty">No courses. Add one to get started.</p>';
  };
  function courseOf(element) {
    const card = element.closest("[data-course]");
    return card && courses.find((course) => course.id === card.dataset.course);
  }
  box.addEventListener("input", (event) => {
    const course = courseOf(event.target);
    if (!course) {
      return;
    }
    const field = event.target;
    if ("name" in field.dataset) {
      course.name = field.value;
    } else if ("unit" in field.dataset) {
      course.unit = field.value;
    } else if ("week" in field.dataset) {
      course.weeks[Number(field.dataset.week)] = field.value;
    }
    saveSoon();
  });
  box.addEventListener("change", (event) => {
    if ("unit" in event.target.dataset) {
      const course = courseOf(event.target);
      if (course) {
        course.unit = course.unit.trim() || "Week";
      }
      saveNow();
      renderCourseEditor();
    }
  });
  function saveNow() {
    clearTimeout(typingTimer);
    saveCourses();
  }
  box.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) {
      return;
    }
    const course = courseOf(button);
    if (course) {
      if (button.dataset.move) {
        const from = courses.indexOf(course);
        const to = from + Number(button.dataset.move);
        if (to < 0 || to >= courses.length) {
          return;
        }
        courses.splice(from, 1);
        courses.splice(to, 0, course);
        saveNow();
        renderCourseEditor();
      } else if ("addWeek" in button.dataset) {
        course.weeks.push("");
        saveNow();
        renderCourseEditor();
        const inputs = box.querySelectorAll('[data-course="' + course.id + '"] [data-week]');
        if (inputs.length) {
          inputs[inputs.length - 1].focus();
        }
      } else if ("dropWeek" in button.dataset) {
        const index = course.weeks.length - 1;
        const key = listKey(course, index + 1);
        const list = library.lists[key] || [];
        const now = Date.now();
        const title = course.weeks.pop();
        list.forEach((question) => {
          library.deleted[question.id] = now;
        });
        delete library.lists[key];
        saveNow();
        renderCourseEditor();
        showToast(
          "Removed " +
            course.unit +
            " " +
            (index + 1) +
            (list.length
              ? " and its " + list.length + " question" + (list.length === 1 ? "" : "s")
              : "") +
            ".",
          "Undo",
          () => {
            course.weeks.push(title);
            if (list.length) {
              list.forEach((question) => {
                question.updated = Date.now();
                delete library.deleted[question.id];
              });
              library.lists[key] = list;
            }
            saveNow();
            renderCourseEditor();
          },
        );
      } else if ("dropCourse" in button.dataset) {
        const now = Date.now();
        const index = courses.indexOf(course);
        const lists = {};
        const homework = library.homework[course.id];
        const sheets = {};
        const undoBooks = [];
        Object.keys(library.lists).forEach((key) => {
          if (key.indexOf(course.id + "-") === 0) {
            lists[key] = library.lists[key];
            library.lists[key].forEach((question) => {
              library.deleted[question.id] = now;
            });
            delete library.lists[key];
          }
        });
        if (homework) {
          Object.keys(homework).forEach((id) => {
            library.deleted[id] = now;
          });
          delete library.homework[course.id];
        }
        Object.keys(library.sheets).forEach((key) => {
          if (key.indexOf(course.id + "-") === 0) {
            sheets[key] = library.sheets[key];
            delete library.sheets[key];
          }
        });
        books.forCourse(course.id).forEach((book) => {
          const undo = books.remove(book.id);
          if (undo) {
            undoBooks.push(undo);
          }
        });
        courses.splice(index, 1);
        saveNow();
        renderCourseEditor();
        showToast("Removed \u201C" + course.name + "\u201D and everything in it.", "Undo", () => {
          const now = Date.now();
          courses.splice(Math.min(index, courses.length), 0, course);
          Object.keys(lists).forEach((key) => {
            lists[key].forEach((question) => {
              question.updated = now;
              delete library.deleted[question.id];
            });
            library.lists[key] = lists[key];
          });
          if (homework) {
            Object.keys(homework).forEach((id) => {
              homework[id].updated = now;
              delete library.deleted[id];
            });
            library.homework[course.id] = homework;
          }
          Object.keys(sheets).forEach((key) => {
            library.sheets[key] = Object.assign(sheets[key], {
              updated: now,
            });
          });
          undoBooks.forEach((undo) => {
            undo();
          });
          saveNow();
          renderCourseEditor();
        });
      }
    }
  });
  byId("add-course").addEventListener("click", () => {
    const course = {
      id: uniqueId("course" + (courses.length + 1)),
      name: "New course",
      unit: "Week",
      weeks: [""],
    };
    courses.push(course);
    saveNow();
    renderCourseEditor();
    const input = box.querySelector('[data-course="' + course.id + '"] [data-name]');
    if (input) {
      input.focus();
      input.select();
    }
  });
  box.addEventListener("focusout", (event) => {
    if (!box.contains(event.relatedTarget)) {
      if (typingTimer) {
        saveNow();
      }
    }
  });
})();
