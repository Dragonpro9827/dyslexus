<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-dark.webp">
    <source media="(prefers-color-scheme: light)" srcset=".github/assets/banner-light.webp">
    <img alt="Dyslexus: a quiet little library for worked problems, cheat sheets and spaced review." src=".github/assets/banner-light.webp" width="100%">
  </picture>
</p>

<p align="center">
  <img alt="Single HTML file" src="https://img.shields.io/badge/single-HTML%20file-7d9fc7?style=flat-square&labelColor=111111">
  <img alt="No backend" src="https://img.shields.io/badge/backend-none-7d9fc7?style=flat-square&labelColor=111111">
  <img alt="Works offline" src="https://img.shields.io/badge/storage-on%20your%20device-7d9fc7?style=flat-square&labelColor=111111">
  <img alt="Maths by KaTeX" src="https://img.shields.io/badge/maths-KaTeX-7d9fc7?style=flat-square&labelColor=111111">
</p>

<p align="center">
  <a href="#-features"><b>Features</b></a> ·
  <a href="#-get-started"><b>Get started</b></a> ·
  <a href="#-sync"><b>Sync</b></a> ·
  <a href="#%EF%B8%8F-keyboard"><b>Keyboard</b></a>
</p>

<br>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/reader-working-dark.webp">
    <source media="(prefers-color-scheme: light)" srcset=".github/assets/reader-working-light.webp">
    <img alt="Reading a worked problem: the question, its equation and the step-by-step working, with the week's contents on the left." src=".github/assets/reader-working-light.webp" width="92%">
  </picture>
</p>

<p align="center"><sub>Every question, its working and your notes, one keypress away.</sub></p>

<br>

## ✦ Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>📚 A shelf for every course</h3>
      Courses split into weeks or modules, each with its own list of questions, plus homework sets you add as you go.
    </td>
    <td width="50%" valign="top">
      <h3>∑ Beautiful maths</h3>
      Write LaTeX and watch it render live with KaTeX. Working is laid out one aligned step per line.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>🔁 Spaced review</h3>
      Try it on paper, press <kbd>Space</kbd> to check, then rate it. <i>Again</i> comes back today, <i>Hard</i> in a couple of days, <i>Got it</i> in a week.
    </td>
    <td valign="top">
      <h3>📝 Hand-made cheat sheets</h3>
      A blank A4 front and back for each midterm and end exam. Lay it out with text, lines and boxes, then print.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>📖 Your textbooks, inline</h3>
      Drop in PDFs and read them in the app, or open the book beside the editor and copy across the page you're on.
    </td>
    <td valign="top">
      <h3>✍️ Handwriting welcome</h3>
      Snap a photo of your paper answer and keep it with the question.
    </td>
  </tr>
</table>

<br>

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset=".github/assets/home-dark.webp">
        <source media="(prefers-color-scheme: light)" srcset=".github/assets/home-light.webp">
        <img alt="The library home screen listing courses, weeks, homework and cheat sheets." src=".github/assets/home-light.webp">
      </picture>
      <p align="center"><sub><b>The library.</b> Everything for a course on one page.</sub></p>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset=".github/assets/review-working-dark.webp">
        <source media="(prefers-color-scheme: light)" srcset=".github/assets/review-working-light.webp">
        <img alt="Review mode showing a Laplace transform problem with its working and an up-next queue." src=".github/assets/review-working-light.webp">
      </picture>
      <p align="center"><sub><b>Review.</b> Random 10, or whatever's due today.</sub></p>
    </td>
  </tr>
</table>

<br>

## ✦ Get started

```text
1.  Download index.html
2.  Open it in any modern browser
3.  Pick a week → Edit → add your first question
```

That's it. No install, no account, no build step. Everything saves automatically to your browser and stays in step across open tabs.

<details>
<summary><b>Set up your own courses</b></summary>
<br>

Courses live near the top of the script in `index.html`:

```js
const courses = [
    {
        id: "math1",        // short and unique; don't change it once you have data
        name: "Math 1",
        unit: "Week",       // or "Module", "Lecture", …
        weeks: [
            "Solving Linear Second-Order Differential Equations",
            "Vectors in 2D and 3D, Systems of Linear Equations"
        ]
    }
];
```

Rename a course with `name`, not `id`. Changing the `id` disconnects the questions you've already added.
</details>

<details>
<summary><b>Writing maths</b></summary>
<br>

- **Equation** and **Working** take LaTeX. In the working, put one step per line and end each line with `\\`.
- Text fields take `$…$` for inline maths, `**bold**`, blank lines for paragraphs and `- ` for lists.
</details>

<details>
<summary><b>Host it on GitHub Pages</b></summary>
<br>

Turn on **Settings → Pages** for this repo and choose the `main` branch. Your library will be at `https://<username>.github.io/dyslexus/`, ready on any device.

KaTeX and pdf.js load from the jsDelivr CDN, so maths and PDFs need a connection the first time.
</details>

<br>

## ✦ Sync

Keep phone and laptop in step through a **private** GitHub repo you own.

1. Create an empty private repo, e.g. `library-data`.
2. Make a [fine-grained access token](https://github.com/settings/personal-access-tokens/new) for **that repo only**, with **Contents: Read and write**.
3. In the app: **Settings → Sync**, then enter your username, the repo and the token.

> [!TIP]
> The token is kept in your browser, so scope it to that one repo. **History on GitHub** in Settings shows every past version of your library.

<details>
<summary><b>Backup and restore</b></summary>
<br>

**Settings → Backup → Export** saves your whole library, photos included, as one JSON file. You can also export without photos for a smaller file. **Import** adds a backup to your library or replaces it.

Browsers can clear their storage, so export now and then even if you sync.
</details>

<br>

## ⌨️ Keyboard

<table>
  <tr><th align="left">Reading and review</th><th></th><th align="left">Cheat sheets</th><th></th></tr>
  <tr><td><kbd>→</kbd> <kbd>J</kbd></td><td>Next question</td><td><kbd>V</kbd></td><td>Select and move</td></tr>
  <tr><td><kbd>←</kbd> <kbd>K</kbd></td><td>Previous question</td><td><kbd>T</kbd></td><td>Text</td></tr>
  <tr><td><kbd>Space</kbd></td><td>Show the working</td><td><kbd>L</kbd> / <kbd>B</kbd></td><td>Line / Box</td></tr>
  <tr><td><kbd>1</kbd> / <kbd>2</kbd></td><td>Again / Got it</td><td><kbd>[</kbd> / <kbd>]</kbd></td><td>Smaller / Bigger</td></tr>
  <tr><td><kbd>E</kbd></td><td>Edit</td><td><kbd>Ctrl</kbd> <kbd>Z</kbd></td><td>Undo</td></tr>
  <tr><td><kbd>Esc</kbd></td><td>Close</td><td><kbd>F</kbd></td><td>Focus on the pages (book reader)</td></tr>
</table>

<br>

## ✦ Privacy

No backend. No tracking. No analytics. Your questions, photos and PDFs never leave your device unless you turn on sync, and then they go only to the repo you chose.

<br>

<p align="center">
  <sub>Made for late nights before exams. Light and dark, like the app.</sub>
</p>
