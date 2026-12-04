// Optional sync through a private GitHub repository. Questions are stored as
// JSON files under library/, photos under photos/, PDFs under books/.
// Local and remote copies are merged question by question (newest wins).

const sync = (() => {
  const configKey = "librarySync";
  const stateKey = "librarySyncState";
  const indexPath = "library/index.json";
  const listsDir = "library/lists/";
  let config = loadStored(configKey);
  const savedState = loadStored(stateKey) || {};
  let dirty = !!savedState.dirty;
  let lastSynced = savedState.lastSynced || 0;
  let knownPhotos = new Set(savedState.knownPhotos || []);
  let knownBooks = new Set(savedState.knownBooks || []);
  let remote = null;
  const logKey = "librarySyncLog";
  let log = loadStored(logKey) || [];
  function addLog(what, bytes) {
    const [latest] = log;
    if (!latest || latest.what !== what || bytes || latest.bytes) {
      log.unshift({
        t: Date.now(),
        what,
        bytes: bytes || 0,
      });
    } else {
      latest.t = Date.now();
    }
    log = log.slice(0, 8);
    try {
      localStorage.setItem(logKey, JSON.stringify(log));
    } catch {}
  }
  let state = config ? "ok" : "off";
  let problem = "";
  let running = null;
  let runAgain = false;
  let timer = null;
  function loadStored(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  }
  function saveState() {
    try {
      localStorage.setItem(
        stateKey,
        JSON.stringify({
          dirty,
          lastSynced,
          knownPhotos: [...knownPhotos],
          knownBooks: [...knownBooks],
        }),
      );
      if (config) {
        localStorage.setItem(configKey, JSON.stringify(config));
      } else {
        localStorage.removeItem(configKey);
      }
    } catch {}
  }
  function emptyRemote() {
    return {
      commit: null,
      tree: null,
      etag: "",
      files: {},
    };
  }
  function saveRemote() {
    return storageOk ? db.put("data", "syncRemote", remote).catch(() => {}) : Promise.resolve();
  }
  function deviceName() {
    const ua = navigator.userAgent;
    return /iPhone/.test(ua)
      ? "iPhone"
      : /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
        ? "iPad"
        : /Android/.test(ua)
          ? "Android"
          : /Mac/.test(ua)
            ? "Mac"
            : /Windows/.test(ua)
              ? "Windows"
              : "a device";
  }
  function toBase64(bytes) {
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 32768) {
      binary += String.fromCharCode.apply(null, bytes.subarray(offset, offset + 32768));
    }
    return btoa(binary);
  }
  function stableJson(value) {
    if (Array.isArray(value)) {
      return "[" + value.map(stableJson).join(",") + "]";
    }
    if (value && typeof value === "object") {
      return (
        "{" +
        Object.keys(value)
          .sort()
          .map((key) => JSON.stringify(key) + ":" + stableJson(value[key]))
          .join(",") +
        "}"
      );
    }
    return JSON.stringify(value);
  }
  async function blobSha(text) {
    const bytes = new TextEncoder().encode(text);
    const header = new TextEncoder().encode("blob " + bytes.length + "\0");
    const data = new Uint8Array(header.length + bytes.length);
    data.set(header);
    data.set(bytes, header.length);
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-1", data));
    return Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  function listPath(key) {
    return listsDir + key + ".json";
  }
  function toFiles(source) {
    const files = {};
    const keys = Object.keys(source.lists)
      .filter((key) => source.lists[key].length)
      .sort();
    keys.forEach((key) => {
      files[listPath(key)] = stableJson(source.lists[key]);
    });
    files[indexPath] = stableJson({
      format: 2,
      version: 3,
      lists: keys,
      homework: source.homework,
      sheets: source.sheets,
      books: source.books,
      deleted: source.deleted,
      order: source.order,
      courses: source.courses || null,
      pristine: !!source.pristine,
    });
    return files;
  }
  function fromFiles(files) {
    if (!files[indexPath]) {
      return null;
    }
    const index = JSON.parse(files[indexPath].text);
    if (index.pristine && !(index.lists || []).length) {
      return null;
    }
    const lists = {};
    (index.lists || []).forEach((key) => {
      const file = files[listPath(key)];
      if (file) {
        lists[key] = JSON.parse(file.text);
      }
    });
    return cleanLibrary(Object.assign({}, index, { lists }));
  }
  async function eachLimited(items, task) {
    let next = 0;
    await Promise.all(
      Array.from(
        {
          length: Math.min(4, items.length),
        },
        async () => {
          while (next < items.length) {
            await task(items[next++]);
          }
        },
      ),
    );
  }
  function pruneDeleted(source) {
    const cutoff = Date.now() - 15552000000;
    Object.keys(source.deleted).forEach((id) => {
      if (source.deleted[id] < cutoff) {
        delete source.deleted[id];
      }
    });
  }
  function syncError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
  }
  function api(path, options) {
    options = options || {};
    const headers = {
      Authorization: "Bearer " + config.token,
      Accept: options.raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    if (options.body) {
      headers["Content-Type"] = "application/json";
    }
    if (options.etag) {
      headers["If-None-Match"] = options.etag;
    }
    return fetch(
      `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}${path}`,
      {
        method: options.method || "GET",
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        cache: "no-store",
      },
    );
  }
  async function checked(response) {
    if (response.ok) {
      return response;
    }
    let message = "";
    try {
      message = (await response.json()).message || "";
    } catch {}
    const error = syncError(message || "GitHub answered " + response.status, response.status);
    error.rateLimited =
      response.status === 429 || (response.status === 403 && /rate limit|secondary/i.test(message));
    throw error;
  }
  const apiJson = (response) => checked(response).then((ok) => ok.json());
  async function readHead() {
    const response = await api("/git/ref/heads/" + encodeURIComponent(config.branch), {
      etag: remote.etag && remote.commit ? remote.etag : "",
    });
    if (response.status === 304) {
      return {
        commit: remote.commit,
        etag: remote.etag,
      };
    }
    if (response.status === 404 || response.status === 409) {
      return {
        empty: true,
      };
    }
    return {
      commit: (await apiJson(response)).object.sha,
      etag: response.headers.get("ETag") || "",
    };
  }
  async function readTree(commit) {
    const tree = (await apiJson(await api("/git/commits/" + commit))).tree.sha;
    const files = {};
    const wanted = [];
    const folder = (await apiJson(await api("/git/trees/" + tree))).tree.find(
      (entry) => entry.path === "library" && entry.type === "tree",
    );
    if (folder) {
      (await apiJson(await api("/git/trees/" + folder.sha + "?recursive=1"))).tree.forEach(
        (entry) => {
          const path = "library/" + entry.path;
          if (
            entry.type === "blob" &&
            (path === indexPath || (path.startsWith(listsDir) && path.endsWith(".json")))
          ) {
            wanted.push([path, entry.sha]);
          }
        },
      );
    }
    let downloaded = 0;
    await eachLimited(wanted, async (item) => {
      const cached = remote.files[item[0]];
      if (cached && cached.sha === item[1]) {
        files[item[0]] = cached;
        return;
      }
      const text = await (
        await checked(
          await api("/git/blobs/" + item[1], {
            raw: true,
          }),
        )
      ).text();
      files[item[0]] = {
        sha: item[1],
        text,
      };
      downloaded += text.length;
    });
    return {
      tree,
      files,
      down: downloaded,
    };
  }
  async function pushCommit(changes) {
    const tree = await apiJson(
      await api("/git/trees", {
        method: "POST",
        body: {
          base_tree: remote.tree,
          tree: changes.map((change) =>
            change.text === null
              ? {
                  path: change.path,
                  mode: "100644",
                  type: "blob",
                  sha: null,
                }
              : {
                  path: change.path,
                  mode: "100644",
                  type: "blob",
                  content: change.text,
                },
          ),
        },
      }),
    );
    const commit = await apiJson(
      await api("/git/commits", {
        method: "POST",
        body: {
          message: "Update from " + deviceName(),
          tree: tree.sha,
          parents: [remote.commit],
        },
      }),
    );
    const response = await api("/git/refs/heads/" + encodeURIComponent(config.branch), {
      method: "PATCH",
      body: {
        sha: commit.sha,
        force: false,
      },
    });
    // 422/409: someone else moved the branch first; the caller retries.
    if (response.status === 422 || response.status === 409) {
      return null;
    }
    await checked(response);
    return { commit: commit.sha, tree: tree.sha };
  }
  function putFile(path, content, sha, message) {
    const body = {
      message,
      content,
    };
    if (sha) {
      body.sha = sha;
    }
    if (config.branch) {
      body.branch = config.branch;
    }
    return api("/contents/" + path, {
      method: "PUT",
      body,
    });
  }
  function merge(local, incoming) {
    if (local.pristine) {
      return incoming;
    }
    if (incoming.pristine) {
      return local;
    }
    const merged = newLibrary();
    const deleted = Object.assign({}, incoming.deleted);
    Object.keys(local.deleted).forEach((id) => {
      deleted[id] = Math.max(deleted[id] || 0, local.deleted[id]);
    });
    merged.deleted = deleted;
    const newest = new Map();
    [
      [incoming, false],
      [local, true],
    ].forEach((side) => {
      Object.keys(side[0].lists).forEach((key) => {
        side[0].lists[key].forEach((question) => {
          const existing = newest.get(question.id);
          if (
            !existing ||
            question.updated > existing.question.updated ||
            (question.updated === existing.question.updated && side[1])
          ) {
            newest.set(question.id, {
              question,
              key,
            });
          }
        });
      });
    });
    function isKept(id) {
      const entry = newest.get(id);
      const deletedAt = deleted[id];
      return !!entry && !(typeof deletedAt === "number" && deletedAt >= entry.question.updated);
    }
    new Set(Object.keys(local.lists).concat(Object.keys(incoming.lists))).forEach((key) => {
      const sources =
        (local.order[key] || 0) >= (incoming.order[key] || 0)
          ? [local, incoming]
          : [incoming, local];
      const seen = new Set();
      const list = [];
      sources.forEach((source) => {
        (source.lists[key] || []).forEach((question) => {
          const winner = newest.get(question.id);
          if (!seen.has(question.id) && winner && winner.key === key && isKept(question.id)) {
            seen.add(question.id);
            list.push(winner.question);
          }
        });
      });
      if (list.length) {
        merged.lists[key] = groupChapters(list);
      }
      const stamp = Math.max(local.order[key] || 0, incoming.order[key] || 0);
      if (stamp) {
        merged.order[key] = stamp;
      }
    });
    new Set(Object.keys(local.homework).concat(Object.keys(incoming.homework))).forEach(
      (courseId) => {
        const localSets = local.homework[courseId] || {};
        const incomingSets = incoming.homework[courseId] || {};
        new Set(Object.keys(localSets).concat(Object.keys(incomingSets))).forEach((id) => {
          const set =
            !incomingSets[id] ||
            (localSets[id] && (localSets[id].updated || 0) >= (incomingSets[id].updated || 0))
              ? localSets[id]
              : incomingSets[id];
          const deletedAt = deleted[id];
          if (typeof deletedAt !== "number" || deletedAt < (set.updated || 0)) {
            merged.homework[courseId] = merged.homework[courseId] || {};
            merged.homework[courseId][id] = set;
          }
        });
      },
    );
    new Set(Object.keys(local.books).concat(Object.keys(incoming.books))).forEach((id) => {
      const localBook = local.books[id];
      const incomingBook = incoming.books[id];
      const book =
        !incomingBook || (localBook && (localBook.updated || 0) >= (incomingBook.updated || 0))
          ? localBook
          : incomingBook;
      const deletedAt = deleted[id];
      if (typeof deletedAt !== "number" || deletedAt < (book.updated || 0)) {
        merged.books[id] = book;
      }
    });
    new Set(Object.keys(local.sheets).concat(Object.keys(incoming.sheets))).forEach((key) => {
      const localSheet = local.sheets[key];
      const incomingSheet = incoming.sheets[key];
      merged.sheets[key] =
        !incomingSheet || (localSheet && (localSheet.updated || 0) >= (incomingSheet.updated || 0))
          ? localSheet
          : incomingSheet;
    });
    merged.courses = newerCourses(local.courses, incoming.courses);
    pruneDeleted(merged);
    return merged;
  }
  function photoIds(source) {
    const ids = new Set();
    Object.values(source.lists).forEach((list) => {
      list.forEach((question) => {
        if (question.photo) {
          ids.add(question.photo);
        }
      });
    });
    return ids;
  }
  async function downloadPhotos(source) {
    await eachLimited(
      [...photoIds(source)].filter((id) => !photoUrls.has(id)),
      async (id) => {
        const response = await api("/contents/photos/" + encodeURIComponent(id), {
          raw: true,
        });
        if (response.status === 404) {
          return;
        }
        await checked(response);
        const buffer = await response.arrayBuffer();
        const head = new Uint8Array(buffer.slice(0, 12));
        const type =
          head[0] === 255 && head[1] === 216
            ? "image/jpeg"
            : head[0] === 137 && head[1] === 80
              ? "image/png"
              : head[0] === 82 && head[1] === 73 && head[8] === 87 && head[9] === 69
                ? "image/webp"
                : "image/svg+xml";
        const blob = new Blob([buffer], {
          type,
        });
        if (storageOk) {
          await db.put("photos", id, blob);
        }
        addPhotoUrl(id, blob);
        knownPhotos.add(id);
      },
    );
  }
  function blobBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        resolve(String(reader.result).split(",")[1] || "");
      };
      reader.onerror = () => {
        reject(reader.error);
      };
      reader.readAsDataURL(blob);
    });
  }
  async function adoptLibrary(merged) {
    const current = questions[currentQuestion];
    library = merged;
    if (storageOk) {
      await saveLibrary().catch(() => {});
    }
    const found = current && findQuestion(current.id);
    applyLibraryChange(!!(editor.open && current && (!found || found.question !== current)));
  }
  function describeError(error) {
    return error.rateLimited
      ? "GitHub asked to slow down for a moment (lots of saves at once). Sync carries on by itself in a few minutes; your work is safe."
      : error.status === 401
        ? "GitHub didn't accept the access key. It may have expired: make a new one (see the guide) and connect again."
        : error.status === 403
          ? "The access key can't save to this repository. Give it \u201CContents: Read and write\u201D for this repository."
          : error.status === 404
            ? "Repository not found. Check the username and repository name, and that the key includes this repository."
            : error instanceof TypeError || error.offline
              ? "Can't reach GitHub right now. Your work is safe on this device and syncs when you're back online."
              : "Sync problem: " +
                (error.message || "unknown error") +
                ". Your work is safe on this device.";
  }
  function setState(next, message) {
    state = next;
    problem = ((next === "error" || next === "offline") && message) || "";
    const note =
      {
        error: "Sync problem",
        offline: "Offline",
      }[next] || "";
    document.querySelectorAll("[data-sync-note]").forEach((element) => {
      element.textContent = note;
      element.hidden = !note;
    });
    updateSyncedLine();
    if (settingsOpen()) {
      renderDataDialog();
    }
  }
  async function ensureBranch() {
    if (config.branch) {
      return config.branch;
    }
    const repo = await apiJson(await api(""));
    config.branch = repo.default_branch || "main";
    saveState();
    return config.branch;
  }
  async function loadRemote() {
    if (remote) {
      return remote;
    }
    const stored = storageOk ? await db.get("data", "syncRemote").catch(() => null) : null;
    remote =
      stored && stored.files
        ? stored
        : {
            commit: null,
            tree: null,
            etag: "",
            files: {},
          };
    return remote;
  }
  async function uploadPhotos() {
    const pending = [...photoIds(library)].filter(
      (id) => !knownPhotos.has(id) && photoUrls.has(id),
    );
    const totalBytes = pending.reduce((total, id) => total + (photoSizes.get(id) || 0), 0);
    for (let index = 0; index < pending.length; index++) {
      const id = pending[index];
      setState("syncing", "Uploading photos " + (index + 1) + " of " + pending.length + "\u2026");
      const blob = await (await fetch(photoUrls.get(id))).blob();
      const started = Date.now();
      const response = await putFile(
        "photos/" + id,
        toBase64(new Uint8Array(await blob.arrayBuffer())),
        null,
        "Photo from " + deviceName(),
      );
      if (response.status !== 422) {
        await checked(response);
      }
      knownPhotos.add(id);
      saveState();
      const wait = 1000 - (Date.now() - started);
      if (wait > 0 && index < pending.length - 1) {
        await new Promise((resolve) => {
          setTimeout(resolve, wait);
        });
      }
    }
    if (pending.length) {
      setState("syncing");
      addLog(
        "Uploaded " + pending.length + " photo" + (pending.length === 1 ? "" : "s"),
        totalBytes,
      );
    }
  }
  async function uploadBooks(source) {
    for (const id of Object.keys(source.books)) {
      if (knownBooks.has(id)) {
        continue;
      }
      const blob = await db.get("books", id).catch(() => null);
      if (blob) {
        books.setStatus(id, "uploading\u2026");
        try {
          const response = await putFile(
            "books/" + id + ".pdf",
            await blobBase64(blob),
            null,
            "Book from " + deviceName(),
          );
          if (response.status !== 422) {
            await checked(response);
          }
          knownBooks.add(id);
          saveState();
        } finally {
          books.setStatus(id, "");
        }
      }
    }
  }
  function run() {
    if (config) {
      if (running) {
        runAgain = true;
        return running;
      }
      clearTimeout(timer);
      running = (async () => {
        setState("syncing");
        try {
          if (saveTimer) {
            await commitSave();
          }
          clearTimeout(timer);
          const wasDirty = dirty;
          dirty = false;
          await ensureBranch();
          await loadRemote();
          await uploadPhotos();
          let done = false;
          for (let attempt = 0; attempt < 4 && !done; attempt++) {
            let head = await readHead();
            if (head.empty) {
              await checked(
                await putFile(
                  "library/index.json",
                  toBase64(
                    new TextEncoder().encode(
                      stableJson({
                        format: 2,
                        version: 3,
                        lists: [],
                        pristine: true,
                      }),
                    ),
                  ),
                  null,
                  "Start sync",
                ),
              );
              remote = emptyRemote();
              continue;
            }
            const changed = head.commit !== remote.commit;
            if (!changed && !wasDirty && attempt === 0) {
              addLog("Checked, nothing new");
              done = true;
              break;
            }
            if (changed) {
              const fetched = await readTree(head.commit);
              if (fetched.down) {
                addLog("Got changes from another device", fetched.down);
              }
              remote = {
                commit: head.commit,
                tree: fetched.tree,
                etag: head.etag,
                files: fetched.files,
              };
              const incoming = fromFiles(remote.files);
              if (incoming) {
                const merged = merge(library, incoming);
                await downloadPhotos(merged);
                await adoptLibrary(merged);
              }
              await saveRemote();
            } else {
              remote.etag = head.etag;
            }
            pruneDeleted(library);
            const files = toFiles(library);
            const changes = [];
            for (const path of Object.keys(files)) {
              if (!remote.files[path] || remote.files[path].text !== files[path]) {
                changes.push({
                  path,
                  text: files[path],
                  sha: await blobSha(files[path]),
                });
              }
            }
            Object.keys(remote.files).forEach((path) => {
              if (path.startsWith(listsDir) && !(path in files)) {
                changes.push({
                  path,
                  text: null,
                });
              }
            });
            if (!changes.length) {
              if (!changed || attempt) {
                addLog("Checked, nothing new");
              }
              done = true;
              break;
            }
            setState("syncing");
            const pushed = await pushCommit(changes);
            if (!pushed) {
              remote.etag = "";
              continue;
            }
            const listCount = changes.filter((change) => change.path.startsWith(listsDir)).length;
            addLog(
              listCount
                ? "Saved " + listCount + " list" + (listCount === 1 ? "" : "s")
                : "Saved settings",
              changes.reduce((total, change) => total + (change.text ? change.text.length : 0), 0),
            );
            remote.commit = pushed.commit;
            remote.tree = pushed.tree;
            remote.etag = "";
            changes.forEach((change) => {
              if (change.text === null) {
                delete remote.files[change.path];
              } else {
                remote.files[change.path] = {
                  sha: change.sha,
                  text: change.text,
                };
              }
            });
            await saveRemote();
            done = true;
          }
          if (!done) {
            throw syncError("another device kept saving at the same time; trying again shortly");
          }
          await uploadBooks(library);
          lastSynced = Date.now();
          saveState();
          setState("ok");
        } catch (error) {
          dirty = true;
          saveState();
          setState(
            error instanceof TypeError || !navigator.onLine ? "offline" : "error",
            describeError(error),
          );
          if (error.rateLimited) {
            setTimeout(run, 180000);
          }
        } finally {
          running = null;
          if (runAgain || (dirty && state === "ok")) {
            runAgain = false;
            runSoon(1500);
          }
        }
      })();
      return running;
    }
    return Promise.resolve();
  }
  function runSoon(delay) {
    if (config) {
      clearTimeout(timer);
      timer = setTimeout(run, delay);
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (config) {
      if (document.visibilityState === "visible" && Date.now() - lastSynced > 20000) {
        run();
      }
      if (document.visibilityState === "hidden" && dirty) {
        run();
      }
    }
  });
  window.addEventListener("online", () => {
    if (config) {
      run();
    }
  });
  setInterval(() => {
    if (config && document.visibilityState === "visible") {
      run();
    }
  }, 300000);
  return {
    start: function () {
      setState(state);
      if (config) {
        run();
      }
    },
    run,
    connect: async function (owner, repo, token) {
      config = {
        owner: owner.trim(),
        repo: repo.trim().replace(/\.git$/, ""),
        token: token.trim(),
      };
      try {
        const response = await api("");
        await checked(response);
        const repo = await response.json();
        if (!repo.private) {
          throw syncError(
            "This repository is public, so anyone could read your questions. Make it private on GitHub (Settings \u2192 Change visibility), then connect again.",
          );
        }
        config.branch = repo.default_branch || "main";
      } catch (error) {
        config = null;
        throw new Error(error.status ? describeError(error) : error.message);
      }
      knownPhotos = new Set();
      knownBooks = new Set();
      remote = {
        commit: null,
        tree: null,
        etag: "",
        files: {},
      };
      await saveRemote();
      dirty = true;
      saveState();
      await run();
    },
    disconnect: function () {
      config = null;
      remote = {
        commit: null,
        tree: null,
        etag: "",
        files: {},
      };
      saveRemote();
      clearTimeout(timer);
      saveState();
      setState("off");
    },
    markDirty: function () {
      dirty = true;
      saveState();
      runSoon(8000);
    },
    info: function () {
      return {
        config,
        state,
        problem,
        lastSynced,
      };
    },
    log: function () {
      return log;
    },
    downloadBook: async function (id, onProgress) {
      if (!config) {
        throw new Error("Turn on sync in Settings to download this book.");
      }
      const response = await api("/contents/books/" + encodeURIComponent(id) + ".pdf", {
        raw: true,
      });
      if (response.status === 404) {
        throw new Error(
          "This book is still uploading from your other device. Try again in a few minutes.",
        );
      }
      await checked(response);
      const total =
        Number(response.headers.get("Content-Length")) || (books.get(id) || {}).size || 0;
      if (!response.body || !total) {
        return new Blob([await response.arrayBuffer()], {
          type: "application/pdf",
        });
      }
      const reader = response.body.getReader();
      const chunks = [];
      let received = 0;
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) {
          break;
        }
        chunks.push(chunk.value);
        received += chunk.value.length;
        if (onProgress) {
          onProgress(Math.min(1, received / total));
        }
      }
      knownBooks.add(id);
      saveState();
      return new Blob(chunks, {
        type: "application/pdf",
      });
    },
  };
})();
