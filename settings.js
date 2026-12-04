// The settings page: sync setup and status, practice default.

function renderDataDialog() {
  const info = sync.info();
  byId("sync-setup").hidden = !!info.config;
  byId("sync-connected").hidden = !info.config;
  const stateBadge = byId("sync-state");
  stateBadge.hidden = !info.config;
  if (info.config) {
    const problem = info.state === "error" || info.state === "offline";
    stateBadge.classList.toggle("problem", problem);
    byId("sync-state-text").textContent =
      info.state === "syncing"
        ? "Syncing\u2026"
        : info.state === "offline"
          ? "Offline"
          : problem
            ? "Needs attention"
            : "Up to date";
    byId("sync-repo-name").textContent = `${info.config.owner}/${info.config.repo}`;
    byId("sync-when").textContent = info.lastSynced
      ? new Date(info.lastSynced).toLocaleString([], {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "not yet";
    byId("sync-problem").textContent = info.problem;
    byId("sync-history").href =
      `https://github.com/${encodeURIComponent(info.config.owner)}/${encodeURIComponent(info.config.repo)}/commits`;
    byId("sync-now").disabled = info.state === "syncing";
    byId("sync-now").textContent = info.state === "syncing" ? "Syncing\u2026" : "Sync now";
    byId("sync-log").innerHTML =
      sync
        .log()
        .map((entry) => {
          const date = new Date(entry.t);
          return `<li><span class="log-time">${
            Date.now() - entry.t < day
              ? date.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : date.toLocaleDateString([], {
                  day: "numeric",
                  month: "short",
                })
          }</span><span class="log-what">${escapeHtml(entry.what)}</span><span class="log-size">${entry.bytes ? formatBytes(entry.bytes) : ""}</span></li>`;
        })
        .join("") || '<li><span class="log-what">Nothing yet.</span></li>';
  }
}

function showSettings() {
  renderCourseEditor();
  if (location.hash.split("/")[1] === "courses") {
    requestAnimationFrame(() => {
      byId("courses-card").scrollIntoView({
        block: "start",
      });
    });
  }
  document.title = "Settings";
  byId("math-size").value = document.documentElement.dataset.math === "large" ? "large" : "";
  let on = true;
  try {
    on = localStorage.getItem(practiceKey) !== "0";
  } catch {}
  byId("practice-default").checked = on;
  byId("sync-error").textContent = "";
  renderDataDialog();
  hideImportBar();
  updateStorageInfo();
}

byId("practice-default").addEventListener("change", function () {
  try {
    localStorage.setItem(practiceKey, this.checked ? "1" : "0");
  } catch {}
  setPractice(this.checked);
});

document.querySelectorAll("[data-open-settings]").forEach((button) => {
  button.addEventListener("click", () => {
    location.hash = "#settings";
  });
});

byId("sync-connect").addEventListener("click", async function () {
  const button = this;
  const owner = byId("sync-owner").value;
  const repo = byId("sync-repo").value;
  const token = byId("sync-token").value;
  byId("sync-error").textContent = "";
  if (owner.trim() && repo.trim() && token.trim()) {
    button.disabled = true;
    button.textContent = "Connecting\u2026";
    try {
      await sync.connect(owner, repo, token);
      byId("sync-token").value = "";
      renderDataDialog();
      if (!sync.info().problem) {
        showToast("Connected. This device now syncs by itself.");
      }
    } catch (error) {
      byId("sync-error").textContent = error.message;
    } finally {
      button.disabled = false;
      button.textContent = "Connect";
    }
  } else {
    byId("sync-error").textContent = "Fill in all three boxes.";
  }
});

byId("sync-now").addEventListener("click", () => {
  sync.run();
});

byId("sync-disconnect").addEventListener("click", () => {
  sync.disconnect();
  renderDataDialog();
  showToast("Disconnected. Your questions stay on this device.");
});
