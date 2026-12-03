# AZ-104 Azure Administrator — interactive course

A static web app built from the AZ-104 Gemini Notebook export. No server code: it can be hosted on any static host
(GitHub Pages, Netlify, Azure Static Web Apps, Cloudflare Pages).

## Layout

| Path | Purpose |
|---|---|
| `source-content/` | Raw export from the notebook (course guide, chat walkthroughs, Studio quizzes and visual guides). Edit here. |
| `tools/build-content.mjs` | Turns `source-content/` into `site/data/course.js` and copies the visual guides into `site/guides/`. |
| `site/` | The app. This folder is what you deploy. |

## Each module has

- **Videos**: thumbnails for the Microsoft Learn AZ-104 episodes the module covers, playable in the page or on YouTube (data in `source-content/videos.json`)
- **Lesson**: the course-guide chapter for that module
- **Hands-on labs**: Azure portal, CLI and PowerShell walkthroughs
- **Visual guide**: the notebook's interactive summary page
- **Quiz**: 5 questions drawn at random from the module's bank on each attempt, with explanations for each option

Plus a **practice exam** drawn from all 72 questions (choose 20, 40 or all; optional timer; per-module breakdown).
Progress is saved in each learner's browser (localStorage), so there are no accounts.

## Rebuild after editing content

```powershell
node tools/build-content.mjs
```

## Preview locally

```powershell
python -m http.server 8080 --directory site
```

Then open http://localhost:8080. (Opening `site/index.html` directly also works.)
