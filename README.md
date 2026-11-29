<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://capsule-render.vercel.app/api?type=waving&color=0:111111,100:3f6a9a&height=220&section=header&text=Dyslexus.&fontSize=80&fontColor=f2f2f0&fontAlignY=38&desc=a%20quiet%20little%20library%20for%20worked%20problems&descSize=20&descAlignY=60&animation=fadeIn">
  <img alt="Dyslexus: a quiet little library for worked problems" src="https://capsule-render.vercel.app/api?type=waving&color=0:f9f8f5,100:7d9fc7&height=220&section=header&text=Dyslexus.&fontSize=80&fontColor=1c1c1a&fontAlignY=38&desc=a%20quiet%20little%20library%20for%20worked%20problems&descSize=20&descAlignY=60&animation=fadeIn" width="100%">
</picture>

<p align="center">
  <img alt="Single HTML file" src="https://img.shields.io/badge/single-HTML%20file-7d9fc7?style=for-the-badge&labelColor=111111">
  <img alt="No backend" src="https://img.shields.io/badge/backend-none-7d9fc7?style=for-the-badge&labelColor=111111">
  <img alt="Stored on your device" src="https://img.shields.io/badge/data-your%20device-7d9fc7?style=for-the-badge&labelColor=111111">
  <img alt="Maths by KaTeX" src="https://img.shields.io/badge/maths-KaTeX-7d9fc7?style=for-the-badge&labelColor=111111">
</p>

<p align="center">
  <b>Worked problems</b> · <b>cheat sheets</b> · <b>textbooks</b> · <b>spaced review</b><br>
  <sub>all in one HTML file that lives on your device</sub>
</p>

<p align="center">
  <a href="#-features">Features</a> ·
  <a href="#-get-started">Get started</a> ·
  <a href="#-how-review-works">Review</a> ·
  <a href="#-sync">Sync</a> ·
  <a href="#%EF%B8%8F-keyboard">Keyboard</a>
</p>

<br>

> *Solve the following homogeneous differential equation.*
>
> $$y'' - 5y' + 6y = 0$$
>
> <details>
> <summary><b>Show the working</b> &nbsp;<kbd>Space</kbd></summary>
>
> $$
> \begin{aligned}
> r^2 - 5r + 6 &= 0 \\
> (r-2)(r-3) &= 0 \\
> r_1 = 2,\quad r_2 &= 3 \\
> y &= C_1 e^{2x} + C_2 e^{3x}
> \end{aligned}
> $$
>
> </details>

<p align="center"><sub>☝️ That's what a question feels like in Dyslexus. Try it on paper, then reveal.</sub></p>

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
      Write LaTeX and watch it render live with KaTeX. The working is laid out as one aligned step per line.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h3>🔁 Spaced review</h3>
      Work it out on paper, press <kbd>Space</kbd> to check, then rate yourself. Weak spots come back sooner.
    </td>
    <td valign="top">
      <h3>📝 Hand-made cheat sheets</h3>
      A blank A4 front and back for every midterm and end exam. Lay it out with text, lines and boxes, then print.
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
  <tr>
    <td valign="top">
      <h3>🌗 Light and dark</h3>
      A calm, distraction-free reading layout in both themes, with an option for larger maths.
    </td>
    <td valign="top">
      <h3>🔒 Private by default</h3>
      No accounts, no tracking. Optional sync goes only to a private GitHub repo you own.
    </td>
  </tr>
</table>

<br>

## ✦ Get started

```text
1.  Download index.html
2.  Open it in any modern browser
3.  Pick a week  →  Edit  →  add your first question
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

## ✦ How review works

```mermaid
flowchart LR
    Q["📄 Question"] --> P["✏️ Try it on paper"]
    P --> S["⎵ Show the working"]
    S --> A["🔴 Again<br/>back today"]
    S --> H["🟡 Hard<br/>in a couple of days"]
    S --> G["🟢 Got it<br/>in a week, then longer"]
```

Practise a whole list, whatever's **due** today, or **10 random** questions from across your courses.

<br>

## ✦ Sync

Keep your phone and laptop in step through a **private** GitHub repo you own.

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

| Reading and review | | Cheat sheets | |
| :-- | :-- | :-- | :-- |
| <kbd>→</kbd> <kbd>J</kbd> | Next question | <kbd>V</kbd> | Select and move |
| <kbd>←</kbd> <kbd>K</kbd> | Previous question | <kbd>T</kbd> | Text |
| <kbd>Space</kbd> | Show the working | <kbd>L</kbd> / <kbd>B</kbd> | Line / Box |
| <kbd>1</kbd> / <kbd>2</kbd> | Again / Got it | <kbd>[</kbd> / <kbd>]</kbd> | Smaller / Bigger |
| <kbd>E</kbd> | Edit | <kbd>Ctrl</kbd> <kbd>Z</kbd> | Undo |
| <kbd>Esc</kbd> | Close | <kbd>F</kbd> | Focus on the pages (book reader) |

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://capsule-render.vercel.app/api?type=waving&color=0:3f6a9a,100:111111&height=110&section=footer&text=made%20for%20late%20nights%20before%20exams&fontSize=18&fontColor=f2f2f0&fontAlignY=72">
  <img alt="Made for late nights before exams" src="https://capsule-render.vercel.app/api?type=waving&color=0:7d9fc7,100:f9f8f5&height=110&section=footer&text=made%20for%20late%20nights%20before%20exams&fontSize=18&fontColor=1c1c1a&fontAlignY=72" width="100%">
</picture>
