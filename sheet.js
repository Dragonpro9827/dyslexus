// Cheat sheets: two A4 pages of text, lines and boxes (positions in mm)
// that can be printed. Formulas can be dragged in from saved questions.

const canvas = (() => {
  const pagesBox = byId("canvas-pages");
  const textSizes = [5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 24, 32];
  const lineWeights = [0.25, 0.5, 0.75, 1, 1.5, 2, 3];
  let tool = "select";
  let selected = null;
  let editing = null;
  let drag = null;
  let lastClick = {
    id: null,
    time: 0,
  };
  let textSize = 8;
  let lineWeight = 0.5;
  let history = [];
  let shownKey = "";
  let activeSide = 0;
  function columnGuides() {
    return columnsFor(sheet().columns || 0);
  }
  function columnsFor(count) {
    if (!count) {
      return [];
    }
    const width = (194 - 4 * (count - 1)) / count;
    const columns = [];
    for (let index = 0; index < count; index++) {
      columns.push({
        start: 8 + index * (width + 4),
        end: 8 + index * (width + 4) + width,
      });
    }
    return columns;
  }
  function columnAt(x) {
    const columns = columnGuides();
    return (
      columns.find((column) => x >= column.start - 2 && x <= column.end + 2) || columns[0] || null
    );
  }
  function snapX(x, width) {
    for (const column of columnGuides()) {
      if (Math.abs(x - column.start) < 3) {
        return column.start;
      }
      if (width !== undefined && Math.abs(x + width - column.end) < 3) {
        return column.end - width;
      }
    }
    return x;
  }
  function snapWidth(x, width) {
    for (const column of columnGuides()) {
      if (Math.abs(x + width - column.end) < 3) {
        return column.end - x;
      }
    }
    return width;
  }
  function linkedQuestion(item) {
    const found = item.link && findQuestion(item.link);
    return found ? found.question : null;
  }
  function itemText(item) {
    const question = linkedQuestion(item);
    return question && question.equation.trim() ? "$" + question.equation.trim() + "$" : item.text;
  }
  const sheet = () => getSheet(currentSheet.key);
  const pageItems = (page) => sheet().pages[page].items;
  const findItem = (page, id) => pageItems(page).find((item) => item.id === id);
  const paperOf = (page) => pagesBox.querySelector(`.paper[data-paper="${page}"]`);
  const snap = (value) => Math.round(2 * value) / 2;
  const ptToMm = (points) => 0.3528 * points;
  function saveUndo() {
    history.push(JSON.stringify(sheet().pages));
    if (history.length > 100) {
      history.shift();
    }
  }
  function touch() {
    sheet().updated = Date.now();
    scheduleSave();
  }
  function shapeSvg(item) {
    const stroke = `stroke="#111" stroke-width="${ptToMm(item.weight).toFixed(3)}"`;
    if (item.type === "line") {
      const coords = `x1="${item.x1}" y1="${item.y1}" x2="${item.x2}" y2="${item.y2}"`;
      return `<line data-id="${item.id}" ${coords} ${stroke} stroke-linecap="round"/><line class="hit" data-id="${item.id}" ${coords}/>`;
    }
    const coords = `x="${item.x}" y="${item.y}" width="${item.w}" height="${item.h}"`;
    return `<rect data-id="${item.id}" ${coords} fill="none" ${stroke}/><rect class="hit" data-id="${item.id}" ${coords}/>`;
  }
  function textHtml(item) {
    const text = itemText(item);
    return `<div class="${"sheet-text" + (text.trim() ? "" : " empty") + (item.border ? " bordered" : "") + (item.link ? " linked" : "")}" data-id="${item.id}" style="left:${item.x}mm;top:${item.y}mm;width:${item.w}mm;font-size:${item.size}pt">${blocksHtml(text)}</div>`;
  }
  function render() {
    finishText();
    pagesBox.innerHTML = [0, 1]
      .map(
        (side) =>
          `<div class="canvas-page-wrap${side === activeSide ? "" : " inactive"}" data-wrap="${side}"><div class="paper" data-paper="${side}" data-tool="${tool}"><div class="paper-guides" aria-hidden="true"></div><svg viewBox="0 0 210 297" preserveAspectRatio="none" aria-hidden="true"></svg><div class="paper-texts"></div><div class="paper-overlay"></div><div class="paper-hint" hidden><b>Blank page</b><span>Click a formula on the left to place it,<br>or press <kbd>T</kbd> to start writing.</span></div></div></div>`,
      )
      .join("");
    document.querySelectorAll("[data-side]").forEach((tab) => {
      tab.setAttribute("aria-selected", String(Number(tab.dataset.side) === activeSide));
    });
    document.querySelectorAll("[data-columns]").forEach((button) => {
      button.setAttribute(
        "aria-checked",
        String(Number(button.dataset.columns) === (sheet().columns || 0)),
      );
    });
    drawPage(0);
    drawPage(1);
  }
  function updateFillMeter() {
    const paper = paperOf(activeSide);
    if (!paper) {
      return;
    }
    const grid = new Uint8Array(15645);
    const mark = (x, y, width, height) => {
      for (
        let row = Math.max(0, Math.floor(y / 2));
        row < Math.min(149, Math.ceil((y + height) / 2));
        row++
      ) {
        for (
          let column = Math.max(0, Math.floor(x / 2));
          column < Math.min(105, Math.ceil((x + width) / 2));
          column++
        ) {
          grid[105 * row + column] = 1;
        }
      }
    };
    const scale = 210 / paper.clientWidth;
    pageItems(activeSide).forEach((item) => {
      if (item.type === "box") {
        mark(item.x, item.y, item.w, item.h);
      }
      if (item.type === "text") {
        const element = paper.querySelector(`.sheet-text[data-id="${item.id}"]`);
        mark(item.x, item.y, item.w, element ? element.offsetHeight * scale : 5);
      }
    });
    const percent = Math.min(
      100,
      Math.round((grid.reduce((sum, cell) => sum + cell, 0) / 13628.5) * 100),
    );
    byId("fill-bar").style.width = percent + "%";
    byId("fill-bar").classList.toggle("full", percent >= 85);
    byId("fill-text").textContent = percent + "% full";
  }
  function drawPage(page) {
    const paper = paperOf(page);
    if (!paper) {
      return;
    }
    const items = pageItems(page);
    paper.querySelector("svg").innerHTML = items
      .filter((item) => item.type !== "text")
      .map(shapeSvg)
      .join("");
    const texts = paper.querySelector(".paper-texts");
    texts.innerHTML = items
      .filter((item) => item.type === "text")
      .map(textHtml)
      .join("");
    renderMath(texts);
    paper.querySelector(".paper-guides").innerHTML = columnGuides()
      .map((column) => `<i style="left:${column.start}mm"></i><i style="left:${column.end}mm"></i>`)
      .join("");
    pagesBox
      .querySelector(`[data-wrap="${page}"]`)
      .classList.toggle("unused", page === 1 && !items.length);
    paper.querySelector(".paper-hint").hidden = items.length > 0;
    drawSelection();
    if (page === activeSide) {
      updateFillMeter();
    }
  }
  function updateItem(page, item) {
    paperOf(page)
      .querySelectorAll(`[data-id="${item.id}"]`)
      .forEach((element) => {
        if (item.type === "text") {
          Object.assign(element.style, {
            left: item.x + "mm",
            top: item.y + "mm",
            width: item.w + "mm",
            fontSize: item.size + "pt",
          });
        } else if (item.type === "line") {
          element.setAttribute("x1", item.x1);
          element.setAttribute("y1", item.y1);
          element.setAttribute("x2", item.x2);
          element.setAttribute("y2", item.y2);
        } else {
          element.setAttribute("x", item.x);
          element.setAttribute("y", item.y);
          element.setAttribute("width", item.w);
          element.setAttribute("height", item.h);
        }
        if (item.type !== "text" && !element.classList.contains("hit")) {
          element.setAttribute("stroke-width", ptToMm(item.weight).toFixed(3));
        }
      });
  }
  function showSelectionTools(item) {
    byId("selection-tools").hidden = !item;
    if (!item) {
      return;
    }
    const isText = item.type === "text";
    byId("size-label").textContent = isText
      ? "Selected text"
      : item.type === "line"
        ? "Selected line"
        : "Selected box";
    byId("size-value").textContent = isText ? item.size + " pt" : item.weight + " pt";
    byId("width-row").hidden = !isText;
    byId("border-row").hidden = !isText;
    byId("text-border").checked = !!item.border;
    const question = isText && linkedQuestion(item);
    const found = question && findQuestion(question.id);
    byId("link-row").hidden = !found;
    if (found) {
      const number = library.lists[found.key].indexOf(found.question) + 1;
      byId("link-row").innerHTML =
        `Linked to <a href="${escapeHtml(listBase(found.key) + "/" + number)}">${escapeHtml(listName(found.key))} \xB7 ${escapeHtml(questionLabel(found.question))}</a><br><span>Edits there update this box. Editing it here unlinks it.</span>`;
    }
  }
  function drawSelection() {
    pagesBox.querySelectorAll(".paper-overlay").forEach((overlay) => {
      overlay.innerHTML = "";
    });
    const item = selected && findItem(selected.page, selected.id);
    if (selected && !item) {
      selected = null;
    }
    showSelectionTools(item);
    if (!item || (editing && editing.id === item.id)) {
      return;
    }
    const paper = paperOf(selected.page);
    const box = (x, y, width, height) =>
      `<div class="selection-box" style="left:${x}mm;top:${y}mm;width:${width}mm;height:${height}mm"></div>`;
    const handle = (name, x, y) =>
      `<div class="handle" data-handle="${name}" style="left:${x}mm;top:${y}mm"></div>`;
    let html = "";
    if (item.type === "text") {
      const element = paper.querySelector(`.sheet-text[data-id="${item.id}"]`);
      const height = element ? (210 * element.offsetHeight) / paper.clientWidth : 5;
      html =
        box(item.x, item.y, item.w, height) + handle("e", item.x + item.w, item.y + height / 2);
    } else {
      html =
        item.type === "box"
          ? box(item.x, item.y, item.w, item.h) +
            handle("nw", item.x, item.y) +
            handle("se", item.x + item.w, item.y + item.h)
          : handle("p1", item.x1, item.y1) + handle("p2", item.x2, item.y2);
    }
    paper.querySelector(".paper-overlay").innerHTML = html;
  }
  function select(page, id) {
    selected = id
      ? {
          page,
          id,
        }
      : null;
    drawSelection();
  }
  function setTool(name) {
    finishText();
    tool = name;
    document.querySelectorAll("[data-tool]").forEach((element) => {
      if (element.tagName === "BUTTON") {
        element.setAttribute("aria-pressed", String(element.dataset.tool === name));
      } else {
        element.dataset.tool = name;
      }
    });
  }
  function editText(page, item, isNew) {
    finishText();
    const paper = paperOf(page);
    const element = paper.querySelector(`.sheet-text[data-id="${item.id}"]`);
    const textarea = document.createElement("textarea");
    textarea.className = "sheet-text-editor";
    Object.assign(textarea.style, {
      left: item.x + "mm",
      top: item.y + "mm",
      width: item.w + "mm",
      fontSize: item.size + "pt",
    });
    if (item.link) {
      item.text = itemText(item);
      delete item.link;
    }
    textarea.value = item.text;
    textarea.setAttribute("aria-label", "Text on the cheat sheet");
    paper.appendChild(textarea);
    if (element) {
      element.style.visibility = "hidden";
    }
    editing = {
      page,
      id: item.id,
      textarea,
      before: JSON.stringify(sheet().pages),
      isNew,
    };
    selected = {
      page,
      id: item.id,
    };
    drawSelection();
    autoGrow(textarea);
    textarea.focus();
    textarea.addEventListener("input", () => {
      const current = findItem(page, item.id);
      if (current) {
        current.text = textarea.value;
      }
      sheet().updated = Date.now();
      autoGrow(textarea);
      scheduleSave();
    });
    textarea.addEventListener("blur", () => {
      finishText();
    });
    textarea.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        textarea.blur();
      }
    });
    textarea.addEventListener("pointerdown", (event) => {
      event.stopPropagation();
    });
  }
  function finishText() {
    if (!editing) {
      return;
    }
    const session = editing;
    editing = null;
    session.textarea.remove();
    const items = pageItems(session.page);
    const item = findItem(session.page, session.id);
    if (item && !item.text.trim()) {
      items.splice(items.indexOf(item), 1);
      if (session.isNew) {
        history.pop();
      } else {
        history.push(session.before);
      }
      selected = null;
      touch();
    } else if (item && JSON.stringify(sheet().pages) !== session.before) {
      if (!session.isNew) {
        history.push(session.before);
      }
      touch();
    }
    if (paperOf(session.page)) {
      drawPage(session.page);
    }
  }
  function pointFor(paper, event) {
    const rect = paper.getBoundingClientRect();
    return {
      x: (210 * (event.clientX - rect.left)) / rect.width,
      y: (297 * (event.clientY - rect.top)) / rect.height,
    };
  }
  pagesBox.addEventListener("pointerdown", (event) => {
    const paper = event.target.closest(".paper");
    if (!paper || event.button > 0) {
      return;
    }
    const page = Number(paper.dataset.paper);
    const point = pointFor(paper, event);
    const handle = event.target.closest("[data-handle]");
    const target = event.target.closest("[data-id]");
    const item = target && findItem(page, target.dataset.id);
    finishText();
    if (tool === "select" || (tool === "text" && item && item.type === "text")) {
      if (handle && selected && selected.page === page) {
        const item = findItem(page, selected.id);
        drag = {
          kind: "resize",
          handle: handle.dataset.handle,
          page,
          paper,
          item,
          original: Object.assign({}, item),
          start: point,
        };
      } else {
        if (!item) {
          select(null);
          return;
        }
        {
          const now = performance.now();
          const doubleClick = lastClick.id === item.id && now - lastClick.time < 450;
          lastClick = {
            id: item.id,
            time: now,
          };
          if (item.type === "text" && (doubleClick || tool === "text")) {
            event.preventDefault();
            editText(page, item, false);
            return;
          }
          select(page, item.id);
          drag = {
            kind: "move",
            page,
            paper,
            item,
            original: Object.assign({}, item),
            start: point,
          };
        }
      }
    } else {
      if (tool === "text") {
        saveUndo();
        const column = columnAt(point.x);
        const x = column ? column.start : snap(Math.min(point.x, 200));
        const item = {
          id: newId(),
          type: "text",
          x,
          y: snap(point.y - 0.2 * textSize),
          w: column ? column.end - column.start : Math.max(15, Math.min(70, 206 - x)),
          size: textSize,
          text: "",
        };
        pageItems(page).push(item);
        drawPage(page);
        event.preventDefault();
        editText(page, item, true);
        return;
      }
      {
        saveUndo();
        const start = {
          x: snap(point.x),
          y: snap(point.y),
        };
        const item =
          tool === "line"
            ? {
                id: newId(),
                type: "line",
                x1: start.x,
                y1: start.y,
                x2: start.x,
                y2: start.y,
                weight: lineWeight,
              }
            : {
                id: newId(),
                type: "box",
                x: start.x,
                y: start.y,
                w: 0,
                h: 0,
                weight: lineWeight,
              };
        pageItems(page).push(item);
        drawPage(page);
        drag = {
          kind: "draw",
          page,
          paper,
          item,
          start,
        };
      }
    }
    paper.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  let pendingMove = null;
  let frame = 0;
  function moveDrag(event) {
    const point = pointFor(drag.paper, event);
    const dx = point.x - drag.start.x;
    const dy = point.y - drag.start.y;
    const { item, original } = drag;
    if (drag.kind === "move") {
      if (!drag.moved && Math.hypot(dx, dy) < 0.8) {
        return;
      }
      if (!drag.moved) {
        saveUndo();
        drag.moved = true;
      }
      if (item.type === "line") {
        item.x1 = snap(original.x1 + dx);
        item.y1 = snap(original.y1 + dy);
        item.x2 = snap(original.x2 + dx);
        item.y2 = snap(original.y2 + dy);
      } else {
        item.x = snapX(snap(original.x + dx), item.w);
        item.y = snap(original.y + dy);
      }
    } else if (drag.kind === "resize") {
      if (!drag.moved) {
        saveUndo();
        drag.moved = true;
      }
      const handle = drag.handle;
      if (handle === "e") {
        item.w = Math.max(8, snapWidth(item.x, snap(original.w + dx)));
      }
      if (handle === "se") {
        item.w = Math.max(1, snapWidth(item.x, snap(original.w + dx)));
        item.h = Math.max(1, snap(original.h + dy));
      }
      if (handle === "nw") {
        item.x = snap(Math.min(original.x + dx, original.x + original.w - 1));
        item.y = snap(Math.min(original.y + dy, original.y + original.h - 1));
        item.w = original.x + original.w - item.x;
        item.h = original.y + original.h - item.y;
      }
      if (handle === "p1" || handle === "p2") {
        const moving = handle === "p1" ? ["x1", "y1"] : ["x2", "y2"];
        const fixed = handle === "p1" ? ["x2", "y2"] : ["x1", "y1"];
        const snapped = snapAngle(item[fixed[0]], item[fixed[1]], point.x, point.y);
        item[moving[0]] = snapped.x;
        item[moving[1]] = snapped.y;
      }
    } else if (drag.kind === "draw") {
      if (item.type === "line") {
        const end = snapAngle(item.x1, item.y1, point.x, point.y);
        item.x2 = end.x;
        item.y2 = end.y;
      } else {
        item.x = snapX(snap(Math.min(drag.start.x, point.x)));
        item.y = snap(Math.min(drag.start.y, point.y));
        item.w = snapWidth(item.x, snap(Math.abs(point.x - drag.start.x)));
        item.h = snap(Math.abs(point.y - drag.start.y));
      }
    }
    updateItem(drag.page, item);
    drawSelection();
  }
  function applyMove() {
    frame = 0;
    const event = pendingMove;
    pendingMove = null;
    if (drag && event) {
      moveDrag(event);
    }
  }
  function snapAngle(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    if (Math.abs(dy) < 0.07 * Math.abs(dx)) {
      y2 = y1;
    } else if (Math.abs(dx) < 0.07 * Math.abs(dy)) {
      x2 = x1;
    }
    return {
      x: snap(x2),
      y: snap(y2),
    };
  }
  function endDrag() {
    if (frame) {
      cancelAnimationFrame(frame);
      applyMove();
    }
    if (!drag) {
      return;
    }
    const finished = drag;
    drag = null;
    if (finished.kind === "draw") {
      const item = finished.item;
      const tooSmall =
        item.type === "line"
          ? Math.hypot(item.x2 - item.x1, item.y2 - item.y1) < 1.5
          : item.w < 1.5 || item.h < 1.5;
      const items = pageItems(finished.page);
      if (tooSmall) {
        items.splice(items.indexOf(item), 1);
        history.pop();
        drawPage(finished.page);
        return;
      }
      touch();
      select(finished.page, item.id);
    } else {
      if (finished.moved) {
        touch();
        if (finished.item.type === "text") {
          drawPage(finished.page);
        }
      }
    }
  }
  function resizeSelected(step) {
    const item = selected && findItem(selected.page, selected.id);
    if (item) {
      saveUndo();
      if (item.type === "text") {
        const index = textSizes.findIndex((size) => size >= item.size);
        item.size =
          textSizes[
            Math.max(
              0,
              Math.min(textSizes.length - 1, (index === -1 ? textSizes.length - 1 : index) + step),
            )
          ];
        textSize = item.size;
      } else {
        const index = lineWeights.findIndex((weight) => weight >= item.weight);
        item.weight =
          lineWeights[
            Math.max(
              0,
              Math.min(
                lineWeights.length - 1,
                (index === -1 ? lineWeights.length - 1 : index) + step,
              ),
            )
          ];
        lineWeight = item.weight;
      }
      touch();
      drawPage(selected.page);
    }
  }
  function deleteSelected() {
    const item = selected && findItem(selected.page, selected.id);
    if (!item) {
      return;
    }
    saveUndo();
    const items = pageItems(selected.page);
    items.splice(items.indexOf(item), 1);
    const page = selected.page;
    selected = null;
    touch();
    drawPage(page);
  }
  function nudge(dx, dy) {
    const item = selected && findItem(selected.page, selected.id);
    if (item) {
      saveUndo();
      if (item.type === "line") {
        item.x1 += dx;
        item.x2 += dx;
        item.y1 += dy;
        item.y2 += dy;
      } else {
        item.x += dx;
        item.y += dy;
      }
      touch();
      updateItem(selected.page, item);
      drawSelection();
    }
  }
  function undoSheet() {
    finishText();
    const snapshot = history.pop();
    if (snapshot) {
      sheet().pages = JSON.parse(snapshot);
      selected = null;
      touch();
      render();
    } else {
      showToast("Nothing to undo.");
    }
  }
  function placeFormula(questionId, at) {
    if (!findQuestion(questionId)) {
      return;
    }
    saveUndo();
    const paper = paperOf(activeSide);
    let point = at;
    if (!point) {
      const column = columnGuides()[0] || {
        start: 8,
        end: 68,
      };
      const scale = paper ? 210 / paper.clientWidth : 1;
      let bottom = 8;
      pageItems(activeSide).forEach((item) => {
        if (item.type === "line" || item.x >= column.end || item.x + item.w <= column.start) {
          return;
        }
        const element =
          item.type === "text" && paper && paper.querySelector(`.sheet-text[data-id="${item.id}"]`);
        bottom = Math.max(
          bottom,
          item.y + (item.type === "box" ? item.h : element ? element.offsetHeight * scale : 5) + 3,
        );
      });
      point = {
        x: column.start,
        y: bottom,
      };
    }
    const column = columnAt(point.x);
    const item = {
      id: newId(),
      type: "text",
      x: column ? column.start : snap(point.x),
      y: snap(point.y),
      w: column ? column.end - column.start : 60,
      size: textSize,
      text: "",
      link: questionId,
    };
    pageItems(activeSide).push(item);
    touch();
    selected = {
      page: activeSide,
      id: item.id,
    };
    drawPage(activeSide);
  }
  function renderFormulas() {
    const query = byId("formula-filter").value.trim().toLowerCase();
    const formulas = [];
    Object.keys(library.lists).forEach((key) => {
      if (key.startsWith(currentSheet.course.id + "-")) {
        library.lists[key].forEach((question) => {
          const equation = question.equation.trim();
          if (!equation) {
            return;
          }
          const source = listName(key) + " \xB7 " + questionLabel(question);
          if (!query || (equation + " " + source).toLowerCase().includes(query)) {
            formulas.push({
              id: question.id,
              equation,
              source,
            });
          }
        });
      }
    });
    const list = byId("formula-list");
    list.innerHTML = formulas.length
      ? formulas
          .map(
            (formula) =>
              `<button type="button" class="formula" draggable="true" data-formula="${escapeHtml(formula.id)}"><span class="formula-eq">\\(${escapeHtml(formula.equation)}\\)</span><span class="formula-src">${escapeHtml(formula.source)}</span></button>`,
          )
          .join("")
      : `<p class="sheet-hint">${query ? "No formulas match." : "Questions with an equation show up here."}</p>`;
    renderMath(list);
  }
  pagesBox.addEventListener("pointermove", (event) => {
    if (drag) {
      pendingMove = event;
      if (!frame) {
        frame = requestAnimationFrame(applyMove);
      }
    }
  });
  pagesBox.addEventListener("pointerup", endDrag);
  pagesBox.addEventListener("pointercancel", endDrag);
  document.querySelectorAll("button[data-tool]").forEach((button) => {
    button.addEventListener("click", () => {
      setTool(button.dataset.tool);
    });
  });
  byId("formula-filter").addEventListener("input", renderFormulas);
  byId("formula-list").addEventListener("click", (event) => {
    const button = event.target.closest("[data-formula]");
    if (button) {
      placeFormula(button.dataset.formula);
    }
  });
  byId("formula-list").addEventListener("dragstart", (event) => {
    const button = event.target.closest("[data-formula]");
    if (button) {
      event.dataTransfer.setData("text/x-library-question", button.dataset.formula);
      event.dataTransfer.effectAllowed = "copy";
    }
  });
  pagesBox.addEventListener("dragover", (event) => {
    if (
      event.dataTransfer &&
      Array.from(event.dataTransfer.types).includes("text/x-library-question") &&
      event.target.closest(".paper")
    ) {
      event.preventDefault();
    }
  });
  pagesBox.addEventListener("drop", (event) => {
    const paper = event.target.closest(".paper");
    const questionId = event.dataTransfer && event.dataTransfer.getData("text/x-library-question");
    if (paper && questionId) {
      event.preventDefault();
      activeSide = Number(paper.dataset.paper);
      placeFormula(questionId, pointFor(paper, event));
    }
  });
  ["formulas", "layouts"].forEach((tab) => {
    byId("tab-" + tab).addEventListener("click", () => {
      ["formulas", "layouts"].forEach((other) => {
        byId("tab-" + other).setAttribute("aria-selected", String(other === tab));
        byId("sheet-" + other).hidden = other !== tab;
      });
    });
  });
  document.querySelectorAll("[data-columns]").forEach((button) => {
    button.addEventListener("click", () => {
      const columns = Number(button.dataset.columns);
      if ((sheet().columns || 0) !== columns) {
        saveUndo();
        if (columns) {
          sheet().columns = columns;
        } else {
          delete sheet().columns;
        }
        touch();
        render();
      }
    });
  });
  document.querySelectorAll("[data-side]").forEach((button) => {
    button.addEventListener("click", () => {
      finishText();
      activeSide = Number(button.dataset.side);
      selected = null;
      render();
    });
  });
  document.querySelectorAll("[data-width]").forEach((button) => {
    button.addEventListener("click", () => {
      const item = selected && findItem(selected.page, selected.id);
      if (!item || item.type !== "text") {
        return;
      }
      saveUndo();
      const columns = columnGuides().length ? columnGuides() : columnsFor(3);
      const columnWidth = columns[0].end - columns[0].start;
      const column =
        columns.find((candidate) => item.x >= candidate.start - 2 && item.x <= candidate.end + 2) ||
        columns[0];
      if (button.dataset.width === "full") {
        item.x = 8;
        item.w = 194;
      } else {
        item.x = column.start;
        item.w = Math.min(
          202 - column.start,
          button.dataset.width === "2" ? 2 * columnWidth + 4 : columnWidth,
        );
      }
      touch();
      drawPage(selected.page);
    });
  });
  byId("text-border").addEventListener("change", function () {
    const item = selected && findItem(selected.page, selected.id);
    if (item && item.type === "text") {
      saveUndo();
      if (this.checked) {
        item.border = true;
      } else {
        delete item.border;
      }
      touch();
      drawPage(selected.page);
    }
  });
  byId("smaller").addEventListener("click", () => {
    resizeSelected(-1);
  });
  byId("bigger").addEventListener("click", () => {
    resizeSelected(1);
  });
  byId("delete-item").addEventListener("click", deleteSelected);
  byId("canvas-undo").addEventListener("click", undoSheet);
  byId("print-sheet").addEventListener("click", () => {
    finishText();
    select(null);
    flushSave();
    window.print();
  });
  function duplicateSelected() {
    const item = selected && findItem(selected.page, selected.id);
    if (!item) {
      return;
    }
    saveUndo();
    const copy = Object.assign({}, item, {
      id: newId(),
    });
    ["x", "x1", "x2", "y", "y1", "y2"].forEach((field) => {
      if (field in copy) {
        copy[field] += 5;
      }
    });
    pageItems(selected.page).push(copy);
    touch();
    selected = {
      page: selected.page,
      id: copy.id,
    };
    drawPage(selected.page);
  }
  document.addEventListener("keydown", (event) => {
    if (
      !currentSheet ||
      editing ||
      document.querySelector("dialog[open]") ||
      isTyping(event.target)
    ) {
      return;
    }
    const modifier = event.metaKey || event.ctrlKey;
    const key = event.key;
    const step = event.shiftKey ? 5 : 0.5;
    if (modifier && key.toLowerCase() === "z") {
      undoSheet();
    } else if (modifier && key.toLowerCase() === "d") {
      duplicateSelected();
    } else {
      if (modifier) {
        return;
      }
      if (key === "Delete" || key === "Backspace") {
        deleteSelected();
      } else if (key === "Escape") {
        select(null);
        setTool("select");
      } else if (key === "Enter" && selected) {
        const item = findItem(selected.page, selected.id);
        if (!item || item.type !== "text") {
          return;
        }
        editText(selected.page, item, false);
      } else if (key === "ArrowLeft") {
        nudge(-step, 0);
      } else if (key === "ArrowRight") {
        nudge(step, 0);
      } else if (key === "ArrowUp") {
        nudge(0, -step);
      } else if (key === "ArrowDown") {
        nudge(0, step);
      } else if (key === "[") {
        resizeSelected(-1);
      } else if (key === "]") {
        resizeSelected(1);
      } else {
        if (
          !{
            v: 1,
            t: 1,
            l: 1,
            b: 1,
          }[key.toLowerCase()]
        ) {
          return;
        }
        setTool(
          {
            v: "select",
            t: "text",
            l: "line",
            b: "box",
          }[key.toLowerCase()],
        );
      }
    }
    event.preventDefault();
  });
  return {
    show: function () {
      if (shownKey !== currentSheet.key) {
        history = [];
        shownKey = currentSheet.key;
        selected = null;
        activeSide = 0;
      }
      setTool(tool);
      render();
      renderFormulas();
    },
    isEditing: function () {
      return !!editing;
    },
    refreshSelection: function () {
      if (currentSheet && !drag) {
        drawSelection();
      }
    },
  };
})();

function renderSheetPage() {
  const title = sheetLabel(currentSheet.which) + " cheat sheet";
  byId("sheet-back").textContent = "\u2190 " + currentSheet.course.name;
  byId("sheet-title").textContent = title;
  document.title = currentSheet.course.name + " " + title.toLowerCase();
  canvas.show();
}
