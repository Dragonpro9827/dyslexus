// The worked solution is edited as one LaTeX line per step.

const stepsBox = byId("working-steps");

let activeStep = null;

function splitSteps(tex) {
  const source = String(tex || "");
  const breaks = [];
  scanTopLevel(source, (index, token) => {
    if (token === "\\\\") {
      breaks.push(index);
    }
  });
  const steps = [];
  let start = 0;
  breaks.forEach((index) => {
    steps.push(source.slice(start, index));
    start = index + 2;
  });
  steps.push(source.slice(start));
  const trimmed = steps.map((step) => step.trim());
  while (trimmed.length > 1 && !trimmed[trimmed.length - 1]) {
    trimmed.pop();
  }
  return trimmed;
}

function stepInputs() {
  return Array.from(stepsBox.querySelectorAll(".step-input"));
}

function writeSteps() {
  const tex = stepInputs()
    .map((input) => input.value.trim())
    .filter(Boolean)
    .join(" \\\\\n");
  if (fields.solutionEquation.value !== tex) {
    fields.solutionEquation.value = tex;
    fields.solutionEquation.dispatchEvent(
      new Event("input", {
        bubbles: true,
      }),
    );
  }
}

const stepDrawn = new WeakMap();

function drawStep(input) {
  const row = input.parentNode;
  const output = row.querySelector(".step-out");
  const tex = input.value.trim();
  const key = tex + "\0" + !!(window.katex && !mathUnavailable);
  if (stepDrawn.get(input) === key) {
    return;
  }
  stepDrawn.set(input, key);
  row.classList.remove("has-error");
  if (!tex || !window.katex || mathUnavailable) {
    output.textContent = "";
    return;
  }
  let flat = "";
  let start = 0;
  scanTopLevel(tex, (index, token) => {
    if (token === "&") {
      flat += tex.slice(start, index);
      start = index + 1;
    }
  });
  flat += tex.slice(start);
  try {
    output.innerHTML = katex.renderToString(flat, {
      throwOnError: true,
    });
  } catch (error) {
    output.textContent = String(error.message || error).replace(/^KaTeX parse error: /, "");
    row.classList.add("has-error");
  }
}

function drawAllSteps() {
  stepInputs().forEach(drawStep);
}

function makeStep(tex) {
  const row = document.createElement("div");
  row.className = "step-row";
  row.innerHTML =
    '<span class="step-n"></span><textarea class="latex-input step-input" rows="1" spellcheck="false"></textarea><div class="step-out"></div>';
  const input = row.querySelector(".step-input");
  input.value = tex;
  attachMathHelp(input, (event) => stepKey(event, input));
  input.addEventListener("input", () => {
    autoGrow(input);
    drawStep(input);
    writeSteps();
  });
  input.addEventListener("focus", () => {
    activeStep = input;
  });
  return row;
}

function numberSteps() {
  stepInputs().forEach((input, index) => {
    input.previousElementSibling.textContent = index + 1;
    input.setAttribute("aria-label", "Step " + (index + 1) + ", LaTeX");
  });
}

function placeStep(row, before, cursor) {
  stepsBox.insertBefore(row, before || null);
  const input = row.querySelector(".step-input");
  numberSteps();
  autoGrow(input);
  drawStep(input);
  if (cursor != null) {
    input.focus();
    input.setSelectionRange(cursor, cursor);
  }
}

function renderSteps(steps) {
  stepsBox.replaceChildren(...(steps.length ? steps : [""]).map((tex) => makeStep(tex)));
  numberSteps();
  stepInputs().forEach((input) => {
    autoGrow(input);
    drawStep(input);
  });
}

function stepKey(event, input) {
  const { parentNode, selectionStart, selectionEnd } = input;
  if (event.key === "Enter" && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    const rest = input.value.slice(selectionEnd).trimStart();
    input.value = input.value.slice(0, selectionStart).trimEnd();
    autoGrow(input);
    drawStep(input);
    placeStep(makeStep(rest), parentNode.nextSibling, 0);
    writeSteps();
    return true;
  }
  if (
    event.key === "Backspace" &&
    selectionStart === 0 &&
    selectionEnd === 0 &&
    parentNode.previousElementSibling
  ) {
    event.preventDefault();
    const previous = parentNode.previousElementSibling.querySelector(".step-input");
    const previousText = previous.value;
    const gap = previousText && input.value ? " " : "";
    previous.value = previousText + gap + input.value;
    parentNode.remove();
    numberSteps();
    autoGrow(previous);
    drawStep(previous);
    previous.focus();
    previous.setSelectionRange(previousText.length + gap.length, previousText.length + gap.length);
    writeSteps();
    return true;
  }
  if (event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
    const sibling =
      event.key === "ArrowUp" ? parentNode.previousElementSibling : parentNode.nextElementSibling;
    if (sibling) {
      event.preventDefault();
      if (event.key === "ArrowUp") {
        stepsBox.insertBefore(parentNode, sibling);
      } else {
        stepsBox.insertBefore(sibling, parentNode);
      }
      numberSteps();
      input.focus();
      input.setSelectionRange(selectionStart, selectionEnd);
      writeSteps();
    }
    return true;
  }
  return false;
}

byId("add-step").addEventListener("click", () => {
  placeStep(
    makeStep(""),
    activeStep && stepsBox.contains(activeStep) ? activeStep.parentNode.nextSibling : null,
    0,
  );
});

document.addEventListener("katexready", () => {
  if (editor.open) {
    drawAllSteps();
    updateLatexPreviews();
  }
});

attachToolbar(
  editor.querySelector('[data-latex-tools="solutionEquation"]'),
  () => (activeStep && stepsBox.contains(activeStep) ? activeStep : stepInputs().at(-1)),
  latexTools,
);
