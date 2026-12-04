// PDF viewer built on pdf.js, used for the book page and the editor side panel.

const pdfjsBase = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/";

let pdfjsLoading = null;

function loadPdfJs() {
  if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions.workerSrc) {
    return Promise.resolve(window.pdfjsLib);
  }
  if (!pdfjsLoading) {
    pdfjsLoading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = pdfjsBase + "build/pdf.min.js";
      script.integrity = "sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e";
      script.crossOrigin = "anonymous";
      script.onload = async () => {
        try {
          const response = await fetch(pdfjsBase + "build/pdf.worker.min.js", {
            integrity: "sha384-SnzOobpRMLXZ52iJvZm/C0fYw0OQemTXzTjIsdsfMcrCtCEe9qgzxTd3RSklO5x2",
          });
          const blob = await response.blob();
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(
            new Blob([blob], {
              type: "text/javascript",
            }),
          );
          resolve(window.pdfjsLib);
        } catch (error) {
          reject(error);
        }
      };
      script.onerror = () => {
        reject(new Error("The PDF reader couldn't load"));
      };
      document.head.appendChild(script);
    }).catch((error) => {
      pdfjsLoading = null;
      throw error;
    });
  }
  return pdfjsLoading;
}

function BookViewer(scroller, controls, options) {
  const viewer = this;
  options = options || {};
  let pdf = null;
  let pdfjs = null;
  let book = null;
  let labels = null;
  let pageSize = {
    w: 612,
    h: 792,
  };
  let scale = 1;
  let fit = true;
  let pages = [];
  let observer = null;
  let openCount = 0;
  let current = 0;
  let scrollFrame = 0;
  const renders = new Map();
  controls.innerHTML =
    '<span class="page-box">page <input class="page-input" type="text" inputmode="numeric" aria-label="Page"><span class="page-total"></span></span><button type="button" data-act="out" title="Smaller (\u2212)">\u2212</button><button type="button" data-act="in" title="Bigger (+)">+</button>' +
    (options.compact
      ? '<button type="button" data-act="full" title="Read it full screen">Open</button>'
      : '<button type="button" data-act="focus" title="Only the pages (F)">Focus</button>');
  const pageInput = controls.querySelector(".page-input");
  const pageTotal = controls.querySelector(".page-total");
  function fitScale() {
    const width = scroller.clientWidth - (options.compact ? 24 : 48);
    const target = Math.min(width, options.compact ? 2000 : 900);
    return Math.max(0.3, target / pageSize.w);
  }
  async function renderPage(index) {
    if (!pdf || renders.has(index)) {
      return;
    }
    const render = {};
    renders.set(index, render);
    const pageBox = pages[index];
    const page = await pdf.getPage(index + 1);
    if (renders.get(index) !== render) {
      return;
    }
    const viewport = page.getViewport({
      scale,
    });
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      matchMedia("(pointer: coarse)").matches ? 1.5 : 2,
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width * ratio);
    canvas.height = Math.floor(viewport.height * ratio);
    canvas.style.width = Math.floor(viewport.width) + "px";
    canvas.style.height = Math.floor(viewport.height) + "px";
    const textLayer = document.createElement("div");
    textLayer.className = "textLayer";
    pageBox.style.width = Math.floor(viewport.width) + "px";
    pageBox.style.height = Math.floor(viewport.height) + "px";
    pageBox.style.setProperty("--scale-factor", viewport.scale);
    pageBox.replaceChildren(canvas, textLayer);
    render.task = page.render({
      canvasContext: canvas.getContext("2d"),
      viewport,
      transform: ratio !== 1 ? [ratio, 0, 0, ratio, 0, 0] : null,
    });
    try {
      await render.task.promise;
    } catch {
      return;
    }
    if (renders.get(index) === render) {
      try {
        const text = await page.getTextContent();
        if (renders.get(index) !== render) {
          return;
        }
        pdfjs.renderTextLayer({
          textContentSource: text,
          container: textLayer,
          viewport,
          textDivs: [],
        });
      } catch {}
    }
  }
  function releasePage(index) {
    const render = renders.get(index);
    if (render) {
      if (render.task) {
        render.task.cancel();
      }
      renders.delete(index);
      if (pages[index]) {
        freeCanvases(pages[index]);
        pages[index].replaceChildren();
      }
    }
  }
  function layoutPages() {
    if (observer) {
      observer.disconnect();
    }
    renders.forEach((render) => {
      if (render.task) {
        render.task.cancel();
      }
    });
    renders.clear();
    freeCanvases();
    const width = Math.round(pageSize.w * scale);
    const height = Math.round(pageSize.h * scale);
    let html = "";
    for (let index = 0; index < pdf.numPages; index++) {
      html += `<div class="book-page" data-index="${index}" style="width:${width}px;height:${height}px"></div>`;
    }
    scroller.innerHTML = '<div class="book-pages">' + html + "</div>";
    pages = Array.from(scroller.querySelectorAll(".book-page"));
    if (options.decorate) {
      options.decorate(pages, viewer);
    }
    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const index = Number(entry.target.dataset.index);
          if (entry.isIntersecting) {
            renderPage(index);
          } else {
            releasePage(index);
          }
        });
      },
      {
        root: scroller,
        rootMargin: Math.max(600, scroller.clientHeight) + "px 0px",
      },
    );
    pages.forEach((pageBox) => {
      observer.observe(pageBox);
    });
  }
  function freeCanvases(root) {
    (root || scroller).querySelectorAll("canvas").forEach((canvas) => {
      canvas.width = 0;
      canvas.height = 0;
    });
  }
  function setCurrent(index) {
    current = index;
    if (document.activeElement !== pageInput) {
      pageInput.value = viewer.label(index);
    }
    books.update(book.id, {
      lastPage: index + 1,
    });
    if (options.onPage) {
      options.onPage(viewer.label(index));
    }
  }
  function setScale(newScale, fitWidth) {
    if (!pdf) {
      return;
    }
    const index = current;
    const offset = (scroller.scrollTop - pages[index].offsetTop) / pages[index].offsetHeight;
    fit = !!fitWidth;
    scale = Math.max(0.3, Math.min(newScale, 5));
    books.update(book.id, {
      zoom: fit ? "fit" : scale,
    });
    layoutPages();
    scroller.scrollTop = pages[index].offsetTop + offset * pages[index].offsetHeight;
    setCurrent(index);
  }
  viewer.label = (index) => (labels && labels[index] ? labels[index] : String(index + 1));
  viewer.indexFor = (label) => {
    if (label == null || label === "") {
      return null;
    }
    const text = String(label).trim();
    if (labels) {
      const index = labels.indexOf(text);
      if (index >= 0) {
        return index;
      }
    }
    const number = parseInt(text, 10);
    return number >= 1 && pdf && number <= pdf.numPages ? number - 1 : null;
  };
  viewer.currentLabel = () => (pdf ? viewer.label(current) : "");
  viewer.book = () => book;
  viewer.isOpen = () => !!pdf;
  viewer.pageCount = () => (pdf ? pdf.numPages : 0);
  viewer.currentIndex = () => current;
  viewer.drawThumbnail = async (index, canvas, width) => {
    if (!pdf) {
      return;
    }
    const page = await pdf.getPage(index + 1);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const viewport = page.getViewport({
      scale:
        (width /
          page.getViewport({
            scale: 1,
          }).width) *
        ratio,
    });
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.width = width + "px";
    await page
      .render({
        canvasContext: canvas.getContext("2d"),
        viewport,
      })
      .promise.catch(() => {});
  };
  viewer.close = () => {
    openCount++;
    if (observer) {
      observer.disconnect();
    }
    observer = null;
    renders.forEach((render) => {
      if (render.task) {
        render.task.cancel();
      }
    });
    renders.clear();
    pages = [];
    if (pdf) {
      pdf.destroy();
    }
    pdf = null;
    book = null;
    freeCanvases();
    scroller.innerHTML = "";
  };
  viewer.open = async (nextBook, pageLabel) => {
    viewer.close();
    const openId = openCount;
    book = nextBook;
    scroller.innerHTML =
      '<p class="book-status">Opening \u201C' + escapeHtml(nextBook.name) + "\u201D\u2026</p>";
    try {
      pdfjs = await loadPdfJs();
      const file = await books.file(nextBook.id, (progress) => {
        if (openId === openCount) {
          scroller.innerHTML =
            '<p class="book-status">Downloading \u201C' +
            escapeHtml(nextBook.name) +
            "\u201D\u2026 " +
            Math.round(100 * progress) +
            "%</p>";
        }
      });
      if (openId !== openCount) {
        return;
      }
      const data = new Uint8Array(await file.arrayBuffer());
      const doc = await pdfjs.getDocument({
        data,
        isEvalSupported: false,
        cMapUrl: pdfjsBase + "cmaps/",
        cMapPacked: true,
        standardFontDataUrl: pdfjsBase + "standard_fonts/",
      }).promise;
      if (openId !== openCount) {
        doc.destroy();
        return;
      }
      pdf = doc;
      labels = await pdf.getPageLabels().catch(() => null);
      const viewport = (await pdf.getPage(1)).getViewport({
        scale: 1,
      });
      pageSize = {
        w: viewport.width,
        h: viewport.height,
      };
    } catch (error) {
      if (openId !== openCount) {
        return;
      }
      book = null;
      scroller.innerHTML =
        '<p class="book-status">' +
        escapeHtml(
          error.message && !/fetch|network/i.test(error.message)
            ? error.message
            : "The PDF reader couldn't load. Check your internet connection and try again.",
        ) +
        "</p>";
      return;
    }
    books.update(nextBook.id, {
      opened: Date.now(),
      pages: pdf.numPages,
    });
    fit = !nextBook.zoom || nextBook.zoom === "fit";
    scale = fit ? fitScale() : nextBook.zoom;
    pageTotal.textContent = "/ " + ((labels && labels[pdf.numPages - 1]) || pdf.numPages);
    layoutPages();
    const index = viewer.indexFor(pageLabel);
    viewer.goTo(index === null ? Math.min((nextBook.lastPage || 1) - 1, pdf.numPages - 1) : index);
  };
  viewer.goTo = (index) => {
    if (pdf) {
      index = Math.max(0, Math.min(index, pdf.numPages - 1));
      scroller.scrollTop = pages[index].offsetTop - 8;
      setCurrent(index);
    }
  };
  viewer.goToLabel = (label) => {
    const index = viewer.indexFor(label);
    if (index !== null) {
      viewer.goTo(index);
    }
  };
  function pageAtScroll() {
    const line = scroller.scrollTop + 0.3 * scroller.clientHeight;
    let low = 0;
    let high = pages.length - 1;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (pages[mid].offsetTop <= line) {
        low = mid;
      } else {
        high = mid - 1;
      }
    }
    return low;
  }
  scroller.addEventListener(
    "scroll",
    () => {
      if (pdf && !scrollFrame) {
        scrollFrame = requestAnimationFrame(() => {
          scrollFrame = 0;
          const index = pageAtScroll();
          if (index !== current) {
            setCurrent(index);
          }
        });
      }
    },
    {
      passive: true,
    },
  );
  viewer.zoom = (direction) => {
    if (direction === 0) {
      setScale(fitScale(), true);
    } else {
      setScale(scale * (direction > 0 ? 1.2 : 1 / 1.2), false);
    }
  };
  viewer.refit = () => {
    if (pdf && fit) {
      setScale(fitScale(), true);
    }
  };
  pageInput.addEventListener("change", () => {
    const index = viewer.indexFor(pageInput.value);
    if (index !== null) {
      viewer.goTo(index);
    } else {
      pageInput.value = viewer.label(current);
    }
    pageInput.blur();
  });
  pageInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      pageInput.blur();
    }
  });
  pageInput.addEventListener("focus", () => {
    pageInput.select();
  });
  controls.addEventListener("click", (event) => {
    const button = event.target.closest("[data-act]");
    if (!button) {
      return;
    }
    const action = button.dataset.act;
    if (action === "in") {
      viewer.zoom(1);
    } else if (action === "out") {
      viewer.zoom(-1);
    } else if (options.onAction) {
      options.onAction(action);
    }
  });
  viewer.next = (step) => {
    viewer.goTo(current + step);
  };
}
