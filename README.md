<h1 align="center">Dyslexus</h1>

<p align="center">A study library for worked maths problems, in a single HTML file.</p>

## Features

- Courses split into weeks, each with its own questions
- LaTeX rendered live with KaTeX
- Try it on paper, show the working, mark it got it or again
- Printable A4 cheat sheets
- Read your PDF textbooks inside the app
- Attach photos of your handwritten answers
- Light and dark mode
- No account, no backend. Optional sync to your own private GitHub repo

## Usage

Download `index.html` and open it in a browser. Everything saves locally.

Courses are set at the top of the script:

```js
const courses = [
  {
    id: "math1",   // don't change once you have data
    name: "Math 1",
    unit: "Week",
    weeks: ["Differential Equations", "Vectors"]
  }
];
```

## Sync

1. Make an empty private repo
2. Create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) for that repo with **Contents: Read and write**
3. Add your username, repo and token in **Settings → Sync**

You can also export a JSON backup from **Settings → Backup**.

## Shortcuts

| Key | Action |
| :-- | :-- |
| <kbd>←</kbd> <kbd>→</kbd> | Previous / next question |
| <kbd>Space</kbd> | Show working |
| <kbd>1</kbd> <kbd>2</kbd> | Again / Got it |
| <kbd>E</kbd> | Edit |
| <kbd>Esc</kbd> | Close |
