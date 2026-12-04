// Editor actions: next question, reordering, and attaching photos.

function nextReference(reference) {
  const trimmed = reference.trim();
  if (!trimmed) {
    return "";
  }
  // "3a" -> "3b", "(a)" -> "(b)"
  const letter = trimmed.match(/^(.*[\d\s(])([a-y])(\)?)$/i);
  if (letter) {
    return letter[1] + String.fromCharCode(letter[2].charCodeAt(0) + 1) + letter[3];
  }
  // "1.9" -> "1.10", "07" -> "08"
  const number = trimmed.match(/^(.*?)(\d+)(\D*)$/);
  if (number) {
    return number[1] + String(Number(number[2]) + 1).padStart(number[2].length, "0") + number[3];
  }
  return trimmed;
}

function insertQuestion(question) {
  flushSave();
  pushUndo();
  editorSearch.value = "";
  questions.splice(currentQuestion + 1, 0, question);
  currentQuestion += 1;
  touchOrder();
  commitSave();
  loadEditorQuestion();
}

function startNextQuestion() {
  const current = questions[currentQuestion];
  if (current && isUntouched(current)) {
    fields.prompt.focus();
    return;
  }
  const question = blankQuestion(current ? current.chapter : "");
  question.reference = current ? nextReference(current.reference) : "";
  if (editorBookOn() && editorBookViewer.isOpen()) {
    question.page = editorBookViewer.currentLabel();
  }
  insertQuestion(question);
  editor.scrollTop = 0;
  (question.reference ? fields.prompt : fields.reference).focus();
}

function moveQuestionTo(from, to, after) {
  const moving = questions[from];
  const target = questions[to];
  if (!moving || !target || moving === target) {
    return;
  }
  flushSave();
  pushUndo();
  const current = questions[currentQuestion];
  questions.splice(from, 1);
  if (moving.chapter !== target.chapter) {
    moving.chapter = target.chapter;
    moving.updated = Date.now();
  }
  questions.splice(questions.indexOf(target) + (after ? 1 : 0), 0, moving);
  currentQuestion = questions.indexOf(current);
  if (current === moving) {
    fields.chapter.value = moving.chapter;
  }
  touchOrder();
  commitSave();
  updateHeading();
  renderEditorList();
  updateEditorPreview();
}

function compressImage(file, maxSize, quality) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      const context = canvas.getContext("2d");
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob(
        (blob) => {
          if (blob && blob.type === "image/webp") {
            resolve(blob);
          } else {
            canvas.toBlob(
              (blob) => {
                if (blob) {
                  resolve(blob);
                } else {
                  reject(new Error("Couldn't read that image. Try a JPG or PNG."));
                }
              },
              "image/jpeg",
              quality,
            );
          }
        },
        "image/webp",
        quality,
      );
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      const heic = /hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name || "");
      reject(
        new Error(
          heic
            ? "HEIC photos only open in Safari. Save it as a JPG and try again."
            : "Couldn't read that image. Try a JPG or PNG.",
        ),
      );
    };
    image.src = url;
  });
}

byId("new-question").addEventListener("click", startNextQuestion);

byId("save-next").addEventListener("click", () => {
  commitSave();
  startNextQuestion();
});

byId("delete-question").addEventListener("click", () => {
  if (questions.length === 1) {
    return;
  }
  flushSave();
  pushUndo();
  const question = questions[currentQuestion];
  library.deleted[question.id] = Date.now();
  questions.splice(currentQuestion, 1);
  currentQuestion = Math.min(currentQuestion, questions.length - 1);
  touchOrder();
  commitSave();
  loadEditorQuestion();
  showToast("Deleted \u201C" + questionLabel(question) + "\u201D.", "Undo", undo);
});

let askedForPersistence = false;

async function setPhotoFromFile(file) {
  if (!file) {
    return;
  }
  const question = questions[currentQuestion];
  let photoId;
  photoLabel.textContent = "Processing " + (file.name || "image") + "\u2026";
  try {
    const blob = await compressImage(file, 1600, 0.82);
    photoId = await storePhoto(blob).catch(() => {
      throw new Error(
        "Couldn't save the photo: browser storage is full. Remove some photos and try again.",
      );
    });
  } catch (error) {
    photoLabel.textContent = error.message;
    return;
  }
  if (!askedForPersistence && navigator.storage && navigator.storage.persist) {
    askedForPersistence = true;
    navigator.storage.persist().catch(() => {});
  }
  question.photo = photoId;
  question.updated = Date.now();
  markList((findQuestion(question.id) || {}).key);
  if (questions[currentQuestion] === question) {
    updatePhotoUi();
    markChanged();
  } else {
    scheduleSave();
  }
  renderEditorList();
  updateStorageInfo();
}

function draggingFiles(event) {
  return event.dataTransfer && Array.from(event.dataTransfer.types).includes("Files");
}

photoInput.addEventListener("change", () => {
  setPhotoFromFile(photoInput.files[0]);
  photoInput.value = "";
});

editor.addEventListener("dragover", (event) => {
  if (draggingFiles(event)) {
    event.preventDefault();
    photoDrop.classList.add("dragging");
  }
});

editor.addEventListener("dragleave", (event) => {
  if (!event.relatedTarget || !editor.contains(event.relatedTarget)) {
    photoDrop.classList.remove("dragging");
  }
});

editor.addEventListener("drop", (event) => {
  if (draggingFiles(event)) {
    event.preventDefault();
    photoDrop.classList.remove("dragging");
    setPhotoFromFile(event.dataTransfer.files[0]);
  }
});

editor.addEventListener("paste", (event) => {
  const item = Array.from(event.clipboardData ? event.clipboardData.items : []).find(
    (item) => item.kind === "file" && item.type.startsWith("image/"),
  );
  if (item) {
    event.preventDefault();
    setPhotoFromFile(item.getAsFile());
  }
});

byId("remove-photo").addEventListener("click", () => {
  questions[currentQuestion].photo = "";
  updatePhotoUi();
  renderEditorList();
  markChanged();
  updateStorageInfo();
});
