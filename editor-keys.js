// Editor buttons and keyboard shortcuts.

byId("close-editor").addEventListener("click", () => {
  closeEditor(true);
});

document.addEventListener("keydown", (event) => {
  if (!editor.open || photoDialog.open) {
    return;
  }
  const modifier = event.metaKey || event.ctrlKey;
  const key = event.key.toLowerCase();
  if (modifier && key === "enter") {
    event.preventDefault();
    commitSave();
    startNextQuestion();
  } else if (modifier && key === "s") {
    event.preventDefault();
    commitSave();
  } else if (modifier && !event.shiftKey && key === "z" && !isTyping(document.activeElement)) {
    event.preventDefault();
    undo();
  }
});

byId("toggle-book").addEventListener("click", () => {
  if (!editorBookOn()) {
    showEditorBook(true);
  }
});

byId("editor-back").addEventListener("click", () => {
  closeEditor(true);
});

document.addEventListener("keydown", (event) => {
  if (
    !editor.open ||
    event.key.toLowerCase() !== "q" ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    isTyping(document.activeElement)
  ) {
    return;
  }
  const selection = window.getSelection();
  const text = selection ? selection.toString().replace(/\s+/g, " ").trim() : "";
  if (text && editorBookOn() && byId("editor-book").contains(selection.anchorNode)) {
    event.preventDefault();
    if (!isUntouched(questions[currentQuestion])) {
      startNextQuestion();
    }
    fields.prompt.value = text;
    fields.prompt.dispatchEvent(
      new Event("input", {
        bubbles: true,
      }),
    );
    fields.prompt.focus();
    selection.removeAllRanges();
  }
});
