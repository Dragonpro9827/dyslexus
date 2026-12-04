// The home page: course list, weeks, homework sets and the "synced" line.

const lastQuestionKey = "libraryLast";

function rememberQuestion(question) {
  try {
    localStorage.setItem(
      lastQuestionKey,
      JSON.stringify({
        base: currentRoute.base,
        key: currentListKey,
        id: question.id,
      }),
    );
  } catch {}
}

function timeAgo(time) {
  const minutes = Math.round((Date.now() - time) / 60000);
  return minutes < 1
    ? "just now"
    : minutes < 60
      ? minutes + " min ago"
      : minutes < 1440
        ? Math.round(minutes / 60) + " h ago"
        : new Date(time).toLocaleDateString([], {
            day: "numeric",
            month: "short",
          });
}

function updateSyncedLine() {
  const line = byId("home-synced");
  const info = sync.info();
  const text =
    info.config && info.state !== "error" && info.state !== "offline"
      ? info.state === "syncing"
        ? "Syncing\u2026"
        : info.lastSynced
          ? "Synced " + timeAgo(info.lastSynced)
          : ""
      : "";
  line.textContent = text;
  line.hidden = !text;
}

function renderHome() {
  updateSyncedLine();
  byId("courses").classList.toggle("none", !courses.length);
  byId("courses").innerHTML = courses.length
    ? ""
    : '<p class="home-empty">No courses yet. <a href="#settings/courses">Add your first course</a></p>';
  if (courses.length) {
    byId("courses").innerHTML = courses
      .map((course) => {
        const weeks = course.weeks
          .map((title, index) => {
            const count = (library.lists[listKey(course, index + 1)] || []).length;
            return (
              `<a class="week${count ? "" : " empty"}" href="#${course.id}/${index + 1}"><span>${escapeHtml(title.trim() || course.unit + " " + (index + 1))}</span>` +
              (count ? `<span class="week-count">${count}</span>` : "") +
              "</a>"
            );
          })
          .join("");
        const homework =
          homeworkSets(course.id)
            .map(
              (set) =>
                `<a class="week" href="#${course.id}/hw/${set.id}">${escapeHtml(set.title)}</a>`,
            )
            .join("") +
          `<button class="quiet-button new-homework" type="button" data-new-homework="${course.id}">+ New homework</button>`;
        const hasBooks = books.forCourse(course.id).length > 0;
        const extras = [
          `<a class="week" href="#${course.id}/books${hasBooks ? "/last" : ""}">Book</a>`,
          `<a class="week" href="#${course.id}/midterm">Midterm sheet</a>`,
          `<a class="week" href="#${course.id}/final">End exam sheet</a>`,
        ].join("");
        return `<section class="course"><h2>${escapeHtml(course.name)}</h2><div class="weeks">${weeks}</div><div class="weeks course-homework"><p class="weeks-label">Homework</p>${homework}</div><div class="weeks course-extras">${extras}</div></section>`;
      })
      .join("");
  }
}

setInterval(() => {
  if (!currentRoute && !currentSheet) {
    updateSyncedLine();
  }
}, 60000);

byId("rename-list").addEventListener("click", () => {
  const ref = homeworkOfKey(currentListKey);
  const set = ref && (library.homework[ref.course] || {})[ref.id];
  const title = byId("reader-title");
  if (!set || title.querySelector("input")) {
    return;
  }
  const input = document.createElement("input");
  input.className = "title-input";
  input.value = set.title;
  input.setAttribute("aria-label", "Name");
  title.replaceChildren(input);
  input.focus();
  input.select();
  let done = false;
  function finish(save) {
    if (done) {
      return;
    }
    done = true;
    const value = input.value.trim();
    if (save && value && value !== set.title) {
      set.title = value;
      set.updated = Date.now();
      currentRoute.title = value;
      commitSave();
      goToQuestion(currentQuestion, true);
    }
    byId("reader-title").textContent = currentRoute.title;
  }
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      finish(true);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      finish(false);
    }
  });
  input.addEventListener("blur", () => {
    finish(true);
  });
});

byId("delete-list").addEventListener("click", () => {
  const ref = homeworkOfKey(currentListKey);
  const sets = ref && library.homework[ref.course];
  const set = sets && sets[ref.id];
  if (!set) {
    return;
  }
  const key = currentListKey;
  const list = library.lists[key] || [];
  const now = Date.now();
  delete sets[ref.id];
  library.deleted[set.id] = now;
  list.forEach((question) => {
    library.deleted[question.id] = now;
  });
  delete library.lists[key];
  commitSave();
  location.hash = "#home";
  showToast("Deleted \u201C" + set.title + "\u201D.", "Undo", () => {
    const now = Date.now();
    set.updated = now;
    sets[set.id] = set;
    delete library.deleted[set.id];
    list.forEach((question) => {
      question.updated = now;
      delete library.deleted[question.id];
    });
    library.lists[key] = list;
    commitSave();
    renderHome();
  });
});

byId("courses").addEventListener("click", (event) => {
  const button = event.target.closest("[data-new-homework]");
  if (!button) {
    return;
  }
  const courseId = button.dataset.newHomework;
  const sets = library.homework[courseId] || (library.homework[courseId] = {});
  const numbers = homeworkSets(courseId).map((set) => {
    const match = set.title.match(/(\d+)\s*$/);
    return match ? Number(match[1]) : 0;
  });
  const id = newId()
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, 20);
  const now = Date.now();
  sets[id] = {
    id,
    title: "Homework week " + (Math.max(0, ...numbers) + 1),
    added: now,
    updated: now,
  };
  commitSave();
  openEditorAfterNavigation = true;
  location.hash = "#" + courseId + "/hw/" + id;
});
