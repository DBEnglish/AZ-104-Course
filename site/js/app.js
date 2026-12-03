(function () {
  "use strict";

  const C = window.COURSE;
  const main = document.getElementById("main");
  const LETTERS = "ABCDEFGH";
  const PASS = 70;
  const QUIZ_LEN = 5;

  // ---------- storage (per-browser progress) ----------
  const KEY = "az104-progress-v1";
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  let P = Object.assign({ lesson: {}, lab: {}, guide: {}, quiz: {}, videos: {}, exam: null }, load());
  function save() { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* private mode */ } }

  // ---------- theme ----------
  const themeBtn = document.getElementById("themeToggle");
  function applyTheme(t) { if (t) document.documentElement.setAttribute("data-theme", t); }
  try { applyTheme(localStorage.getItem("az104-theme")); } catch (e) {}
  themeBtn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") ||
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = cur === "dark" ? "light" : "dark";
    applyTheme(next);
    try { localStorage.setItem("az104-theme", next); } catch (e) {}
  });

  // ---------- helpers ----------
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inline = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const mod = (id) => C.modules.find((m) => m.id === +id);
  const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
  const isMulti = (q) => q.options.filter((o) => o.correct).length > 1;
  const allQuestions = () => [
    ...C.modules.flatMap((m) => m.questions.map((q) => Object.assign({ moduleId: m.id }, q))),
    ...C.extraQuestions.map((q) => Object.assign({ moduleId: 0 }, q)),
  ];

  // ---------- videos ----------
  const VIDEOS = Object.fromEntries((C.videos || []).map((v) => [v.episode, v]));
  const watchUrl = (v) => `https://www.youtube.com/watch?v=${v.id}&list=${C.playlist}`;
  const playlistUrl = () => `https://www.youtube.com/playlist?list=${C.playlist}`;
  const thumb = (v) => `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`;

  function videoCard(v, compact) {
    const seen = !!P.videos[v.id];
    return `<div class="video-card ${compact ? "compact" : ""}">
      <button type="button" class="video-thumb" data-video="${v.id}" aria-label="Play Episode ${v.episode}: ${esc(v.title)}">
        <img src="${thumb(v)}" alt="" loading="lazy" width="320" height="180">
        <span class="play" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M8 5v14l11-7z"/></svg></span>
        ${seen ? '<span class="seen">✓ Watched</span>' : ""}
      </button>
      <div class="video-meta">
        <span class="ep">${v.episode ? "Episode " + v.episode : "Course preview"}</span>
        <span class="vt">${esc(v.title)}</span>
        <a href="${watchUrl(v)}" target="_blank" rel="noopener" data-watch="${v.id}">Watch on YouTube ↗</a>
      </div>
    </div>`;
  }

  // Swap a thumbnail for the embedded player when clicked; remember it as watched.
  document.addEventListener("click", (e) => {
    const t = e.target.closest(".video-thumb");
    const ext = e.target.closest("[data-watch]");
    const id = t ? t.dataset.video : ext ? ext.dataset.watch : null;
    if (!id) return;
    P.videos[id] = true;
    save();
    if (!t) return;
    const f = document.createElement("iframe");
    f.className = "video-frame";
    f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
    f.title = t.getAttribute("aria-label") || "Video";
    f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    f.allowFullscreen = true;
    t.replaceWith(f);
  });

  // In lessons: turn "Episode N: ..." lists into video cards and link other "Episode N" mentions.
  function enhanceEpisodes(root) {
    root.querySelectorAll("ul").forEach((ul) => {
      const items = [...ul.children];
      const eps = items.map((li) => (li.textContent.match(/^\s*Episode (\d+):/) || [])[1]).map(Number);
      if (!items.length || eps.some((n) => !VIDEOS[n])) return;
      const grid = document.createElement("div");
      grid.className = "video-grid compact-grid";
      grid.innerHTML = eps.map((n) => videoCard(VIDEOS[n], true)).join("");
      ul.replaceWith(grid);
    });
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => /Episodes? \d+/.test(n.nodeValue) && !n.parentElement.closest("a, pre, code, .video-card") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const html = esc(node.nodeValue).replace(/(Episodes? )(\d+)/g, (m, word, n) =>
        VIDEOS[n] ? `<a href="${watchUrl(VIDEOS[n])}" target="_blank" rel="noopener" data-watch="${VIDEOS[n].id}" title="${esc(VIDEOS[n].title)}">${word}${n}</a>` : m);
      const span = document.createElement("span");
      span.innerHTML = html;
      node.replaceWith(...span.childNodes);
    });
  }

  function renderMarkdown(md) {
    const html = window.marked ? window.marked.parse(md, { gfm: true }) : "<pre>" + esc(md) + "</pre>";
    const wrap = document.createElement("div");
    wrap.innerHTML = html;
    const used = {};
    wrap.querySelectorAll("h2, h3").forEach((h) => {
      let id = slugify(h.textContent) || "section";
      while (used[id]) id += "-x";
      used[id] = true;
      h.id = id;
    });
    wrap.querySelectorAll("table").forEach((t) => {
      const w = document.createElement("div");
      w.className = "table-wrap";
      t.replaceWith(w);
      w.appendChild(t);
    });
    wrap.querySelectorAll("pre").forEach((pre) => {
      const b = document.createElement("button");
      b.className = "copy-btn";
      b.type = "button";
      b.textContent = "Copy";
      pre.appendChild(b);
    });
    return wrap;
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest(".copy-btn");
    if (!b) return;
    const code = b.parentElement.querySelector("code") || b.parentElement;
    const text = code.innerText;
    const done = () => { b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1400); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, () => {});
  });

  function moduleStatus(m) {
    const q = P.quiz[m.id];
    const parts = [!!P.lesson[m.id], !!P.lab[m.id] || !m.lab, !!(q && q.best >= PASS)];
    return { lesson: parts[0], lab: !!P.lab[m.id], quiz: q ? q.best : null, pct: Math.round((parts.filter(Boolean).length / 3) * 100) };
  }

  function setNav(name) {
    document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("active", a.dataset.nav === name));
  }

  // ---------- router ----------
  let cleanup = null;
  function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    if (parts[0] === "module" && mod(parts[1])) renderModule(mod(parts[1]), parts[2] || "lesson");
    else if (parts[0] === "exam") renderExamSetup();
    else renderHome();
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);

  // ---------- home ----------
  function renderHome() {
    setNav("home");
    document.title = "AZ-104 Azure Administrator Course";
    const stats = C.modules.map(moduleStatus);
    const overall = Math.round(stats.reduce((a, s) => a + s.pct, 0) / stats.length);
    const totalQ = allQuestions().length;
    const next = C.modules.find((m, i) => stats[i].pct < 100) || C.modules[0];
    const ex = P.exam;

    main.innerHTML = `
      <section class="hero">
        <div class="card hero-main">
          <span class="pill accent">Microsoft Certified: Azure Administrator Associate</span>
          <h1 style="margin-top:14px">${esc(C.title)}</h1>
          <p>Five modules, each with Microsoft Learn's video episodes, a written lesson, step-by-step labs in the Azure portal, Azure CLI and PowerShell, an interactive visual guide, and a quiz. Finish with a mixed practice exam.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <a class="btn primary" href="#/module/${next.id}/${overall ? "lesson" : "videos"}">${overall ? "Continue" : "Start"} with Module ${next.id}: ${esc(next.title)}</a>
            ${C.playlist ? `<a class="btn" href="${playlistUrl()}" target="_blank" rel="noopener">Video series on YouTube ↗</a>` : ""}
          </div>
        </div>
        <div class="card hero-stats">
          <div><div class="stat-big">${overall}%</div><div class="muted">course progress</div></div>
          <div class="bar"><span style="width:${overall}%"></span></div>
          <div class="stat-row"><span>Questions in the bank</span><strong>${totalQ}</strong></div>
          <div class="stat-row"><span>Best practice-exam score</span><strong>${ex ? ex.best + "%" : "Not taken"}</strong></div>
        </div>
      </section>
      <div class="section-title"><h2>Modules</h2><span class="muted">Progress is saved in this browser</span></div>
      <div class="modules">
        ${C.modules.map((m, i) => {
          const s = stats[i];
          const vids = m.videos || [];
          const seenV = vids.filter((v) => P.videos[v.id]).length;
          return `<a class="card module-card" href="#/module/${m.id}/${vids.length ? "videos" : "lesson"}">
            <span class="num">Module ${m.id}${vids.length ? ` · Episodes ${vids[0].episode}–${vids[vids.length - 1].episode}` : ""}</span>
            <h3>${esc(m.title)}</h3>
            <p>${esc(m.blurb)}</p>
            <div class="bar" aria-label="${s.pct}% complete"><span style="width:${s.pct}%"></span></div>
            <div class="checks">
              ${vids.length ? `<span class="pill ${seenV === vids.length ? "good" : ""}">${seenV}/${vids.length} videos</span>` : ""}
              <span class="pill ${s.lesson ? "good" : ""}">${s.lesson ? "✓ " : ""}Lesson</span>
              ${m.lab ? `<span class="pill ${s.lab ? "good" : ""}">${s.lab ? "✓ " : ""}Labs</span>` : ""}
              <span class="pill ${s.quiz != null && s.quiz >= PASS ? "good" : ""}">${s.quiz != null ? "Quiz " + s.quiz + "%" : "Quiz"}</span>
            </div>
          </a>`;
        }).join("")}
      </div>
      <div class="card exam-card">
        <div><h3>Practice exam</h3><p>${totalQ} questions across all five domains, plus mixed review. Pick a length, optionally time yourself, and review your answers at the end.</p></div>
        <a class="btn primary" href="#/exam">Set up an exam</a>
      </div>
      <details class="card overview">
        <summary>About the AZ-104 course</summary>
        <div class="prose" style="padding:12px 0 0"></div>
      </details>`;
    main.querySelector(".overview .prose").appendChild(renderMarkdown(C.intro));
  }

  // ---------- module ----------
  const TABS = [
    { key: "videos", label: "Videos" },
    { key: "lesson", label: "Lesson" },
    { key: "labs", label: "Hands-on labs" },
    { key: "guide", label: "Visual guide" },
    { key: "quiz", label: "Quiz" },
  ];

  function renderModule(m, tab) {
    setNav("home");
    document.title = `Module ${m.id}: ${m.title} · AZ-104`;
    const s = moduleStatus(m);
    const vids = m.videos || [];
    const doneFor = { videos: vids.length && vids.every((v) => P.videos[v.id]), lesson: s.lesson, labs: s.lab, guide: !!P.guide[m.id], quiz: s.quiz != null && s.quiz >= PASS };
    const tabs = TABS.filter((t) => (t.key === "labs" ? m.lab : t.key === "guide" ? m.visualGuide : t.key === "videos" ? vids.length : true));
    if (!tabs.find((t) => t.key === tab)) tab = "lesson";

    main.innerHTML = `
      <div class="crumbs"><a href="#/">Modules</a> / Module ${m.id}</div>
      <div class="module-head">
        <h1>Module ${m.id}: ${esc(m.title)}</h1>
        <p>${esc(m.fullTitle)}</p>
      </div>
      <nav class="tabs" aria-label="Module sections">
        ${tabs.map((t) => `<a href="#/module/${m.id}/${t.key}" class="${t.key === tab ? "active" : ""}" ${t.key === tab ? 'aria-current="page"' : ""}>${t.label}${doneFor[t.key] ? '<span class="done-dot" title="Done"></span>' : ""}</a>`).join("")}
      </nav>
      <div id="tabBody"></div>
      <div class="pager">
        ${m.id > 1 ? `<a class="btn" href="#/module/${m.id - 1}/videos">← Module ${m.id - 1}</a>` : "<span></span>"}
        ${m.id < C.modules.length ? `<a class="btn" href="#/module/${m.id + 1}/videos">Module ${m.id + 1} →</a>` : `<a class="btn primary" href="#/exam">Practice exam →</a>`}
      </div>`;
    const body = document.getElementById("tabBody");
    if (tab === "videos") renderVideos(body, m);
    else if (tab === "lesson") renderReading(body, m, m.lesson, "lesson", "Mark lesson as complete");
    else if (tab === "labs") renderReading(body, m, m.lab, "lab", "Mark labs as complete");
    else if (tab === "guide") renderGuide(body, m);
    else renderModuleQuiz(body, m);
  }

  function renderVideos(body, m) {
    const vids = m.videos;
    const seen = vids.filter((v) => P.videos[v.id]).length;
    body.innerHTML = `
      <div class="guide-actions">
        <span class="muted">Episodes ${vids[0].episode}–${vids[vids.length - 1].episode} of Microsoft Learn's AZ-104 video series cover this module. ${seen}/${vids.length} watched.</span>
        <a class="btn small" href="${playlistUrl()}" target="_blank" rel="noopener">Full playlist on YouTube ↗</a>
      </div>
      <div class="video-grid">${vids.map((v) => videoCard(v)).join("")}</div>
      <div class="complete-bar"><span class="muted">Watched them? The lesson goes deeper on the same topics.</span><a class="btn primary" href="#/module/${m.id}/lesson">Next: Lesson →</a></div>`;
  }

  function renderReading(body, m, md, kind, label) {
    const content = renderMarkdown(md);
    if (kind === "lesson") enhanceEpisodes(content);
    const heads = [...content.querySelectorAll("h2, h3")];
    body.innerHTML = `
      ${kind === "lab" ? `<div class="notice">Run these in a sandbox or test subscription. The names, IP ranges and IDs are examples; replace them with your own before running anything.</div>` : ""}
      <div class="layout">
        <article class="card prose"></article>
        ${heads.length > 2 ? `<aside class="card toc" aria-label="On this page"><h4>On this page</h4>${heads.map((h) => `<a href="#${h.id}" data-target="${h.id}" class="${h.tagName === "H3" ? "sub" : ""}">${esc(h.textContent)}</a>`).join("")}</aside>` : ""}
      </div>`;
    const art = body.querySelector("article");
    art.appendChild(content);
    const nextTab = kind === "lesson" ? (m.lab ? "labs" : "quiz") : "quiz";
    const bar = document.createElement("div");
    bar.className = "complete-bar";
    const done = !!P[kind][m.id];
    bar.innerHTML = `<span class="muted">${done ? "✓ Marked complete" : "Finished reading?"}</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn ${done ? "" : "primary"}" type="button" id="markBtn">${done ? "Mark as not complete" : label}</button>
        <a class="btn" href="#/module/${m.id}/${nextTab}">Next: ${nextTab === "labs" ? "Hands-on labs" : "Quiz"} →</a>
      </div>`;
    art.appendChild(bar);
    bar.querySelector("#markBtn").addEventListener("click", () => {
      P[kind][m.id] = !P[kind][m.id];
      save();
      renderModule(m, kind === "lab" ? "labs" : "lesson");
    });
    // TOC links scroll within the page (hash is used by the router).
    body.querySelectorAll(".toc a").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault();
      const t = document.getElementById(a.dataset.target);
      if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
  }

  function renderGuide(body, m) {
    P.guide[m.id] = true;
    save();
    body.innerHTML = `
      <div class="guide-actions">
        <span class="muted">An interactive summary of this module. Click around: most panels expand or switch views.</span>
        <a class="btn small" href="${m.visualGuide}" target="_blank" rel="noopener">Open full screen ↗</a>
      </div>
      <iframe class="guide-frame" src="${m.visualGuide}" title="Module ${m.id} visual guide" loading="lazy"></iframe>`;
  }

  // ---------- quiz engine ----------
  function prepare(q) {
    return Object.assign({}, q, { options: shuffle(q.options) });
  }

  function renderModuleQuiz(body, m) {
    // Each attempt is a fresh set of QUIZ_LEN questions drawn from the module's bank.
    const qs = shuffle(m.questions).slice(0, QUIZ_LEN).map(prepare);
    if (!qs.length) { body.innerHTML = `<div class="card prose">No questions for this module yet.</div>`; return; }
    const state = { i: 0, answers: qs.map(() => null), checked: qs.map(() => false), hints: qs.map(() => false) };
    const best = P.quiz[m.id];
    body.innerHTML = `<div class="quiz"></div>`;
    const root = body.querySelector(".quiz");

    function score() { return state.answers.reduce((a, sel, i) => a + (sel && isRight(qs[i], sel) ? 1 : 0), 0); }

    function draw() {
      if (state.i >= qs.length) return finish();
      const q = qs[state.i];
      const sel = state.answers[state.i] || [];
      const checked = state.checked[state.i];
      const multi = isMulti(q);
      root.innerHTML = `
        <div class="dots" aria-hidden="true">${qs.map((_, k) => `<span class="${k === state.i ? "cur" : state.checked[k] ? (isRight(qs[k], state.answers[k]) ? "ok" : "no") : ""}"></span>`).join("")}</div>
        <div class="card quiz-card">
          <div class="quiz-top"><span>Question ${state.i + 1} of ${qs.length}</span><span>${best ? "Best so far: " + best.best + "%" : ""}</span></div>
          <div class="quiz-q">${inline(q.q)}</div>
          ${multi ? `<div class="multi-note">Select all that apply (${q.options.filter((o) => o.correct).length} answers).</div>` : ""}
          <div class="options" role="group" aria-label="Answer options">
            ${q.options.map((o, k) => {
              let cls = sel.includes(k) ? "selected" : "";
              if (checked) cls = o.correct ? "correct" : sel.includes(k) ? "wrong" : "";
              const why = checked && o.why && (o.correct || sel.includes(k)) ? `<span class="why">${inline(o.why)}</span>` : "";
              return `<button type="button" class="option ${cls}" data-k="${k}" ${checked ? "disabled" : ""} aria-pressed="${sel.includes(k)}"><span class="key">${LETTERS[k]}</span><span>${inline(o.text)}${why}</span></button>`;
            }).join("")}
          </div>
          ${checked ? feedback(q, sel) : ""}
          ${!checked && state.hints[state.i] && q.hint ? `<div class="hint"><strong>Hint:</strong> ${inline(q.hint)}</div>` : ""}
          <div class="quiz-actions">
            <div>${!checked && q.hint && !state.hints[state.i] ? `<button class="btn small" type="button" data-act="hint">Show hint</button>` : ""}</div>
            <div style="display:flex;gap:8px">
              ${state.i > 0 ? `<button class="btn" type="button" data-act="prev">Back</button>` : ""}
              ${checked
                ? `<button class="btn primary" type="button" data-act="next">${state.i === qs.length - 1 ? "See results" : "Next question"}</button>`
                : `<button class="btn primary" type="button" data-act="check" ${sel.length ? "" : "disabled"}>Check answer</button>`}
            </div>
          </div>
        </div>`;
    }

    function finish() {
      const pct = Math.round((score() / qs.length) * 100);
      const prev = P.quiz[m.id];
      P.quiz[m.id] = { best: Math.max(pct, prev ? prev.best : 0), last: pct, attempts: (prev ? prev.attempts : 0) + 1 };
      save();
      const pass = pct >= PASS;
      root.innerHTML = `
        <div class="card result">
          <div class="score-ring" style="--p:${pct};--ring:${pass ? "var(--good)" : "var(--bad)"}"><div>${pct}%</div></div>
          <h2 style="margin:0 0 6px">${pass ? "Nice work." : "Keep going."}</h2>
          <p class="muted" style="margin:0 0 18px">${score()} of ${qs.length} correct. ${pass ? "You passed this module's quiz." : `Aim for ${PASS}% or more before moving on.`}</p>
          <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
            <button class="btn" type="button" data-act="retry">Try 5 new questions</button>
            ${m.id < C.modules.length ? `<a class="btn primary" href="#/module/${m.id + 1}/videos">Start Module ${m.id + 1}</a>` : `<a class="btn primary" href="#/exam">Take the practice exam</a>`}
          </div>
        </div>
        ${reviewList(qs, state.answers, true)}`;
    }

    root.addEventListener("click", (e) => {
      const opt = e.target.closest(".option");
      const act = e.target.closest("[data-act]");
      if (opt && !opt.disabled) {
        const k = +opt.dataset.k;
        const q = qs[state.i];
        let sel = state.answers[state.i] || [];
        sel = isMulti(q) ? (sel.includes(k) ? sel.filter((x) => x !== k) : sel.concat(k)) : [k];
        state.answers[state.i] = sel;
        draw();
      } else if (act) {
        const a = act.dataset.act;
        if (a === "check") state.checked[state.i] = true;
        else if (a === "next") state.i++;
        else if (a === "prev") state.i--;
        else if (a === "hint") state.hints[state.i] = true;
        else if (a === "retry") return renderModuleQuiz(body, m);
        draw();
        if (a === "next" || a === "retry") root.scrollIntoView({ block: "start" });
      }
    });
    draw();
  }

  function isRight(q, sel) {
    if (!sel || !sel.length) return false;
    const want = q.options.map((o, k) => (o.correct ? k : -1)).filter((k) => k >= 0);
    return want.length === sel.length && want.every((k) => sel.includes(k));
  }

  function feedback(q, sel) {
    const ok = isRight(q, sel);
    const text = q.explanation || (q.options.find((o) => o.correct) || {}).why || "";
    return `<div class="feedback ${ok ? "good" : "bad"}"><strong>${ok ? "Correct" : "Not quite"}</strong>${text ? inline(text) : ""}</div>`;
  }

  function reviewList(qs, answers, onlyWrong) {
    const items = qs.map((q, i) => ({ q, sel: answers[i] || [], ok: isRight(q, answers[i]) })).filter((x) => !onlyWrong || !x.ok);
    if (!items.length) return "";
    return `<h3 style="margin-top:28px">${onlyWrong ? "Review what you missed" : "Review"}</h3>
      <div class="review">${items.map(({ q, sel }) => `
        <div class="card review-item">
          <div class="q">${inline(q.q)}</div>
          <ul>${q.options.map((o, k) => o.correct ? `<li class="c">${inline(o.text)}</li>` : sel.includes(k) ? `<li class="w">${inline(o.text)}</li>` : "").join("")}</ul>
          ${q.explanation || (q.options.find((o) => o.correct) || {}).why ? `<p class="muted" style="margin:8px 0 0;font-size:14.5px">${inline(q.explanation || q.options.find((o) => o.correct).why)}</p>` : ""}
        </div>`).join("")}</div>`;
  }

  // ---------- practice exam ----------
  function renderExamSetup() {
    setNav("exam");
    document.title = "Practice exam · AZ-104";
    const total = allQuestions().length;
    const sizes = [20, 40, total].filter((n, i, a) => n <= total && a.indexOf(n) === i);
    main.innerHTML = `
      <div class="crumbs"><a href="#/">Modules</a> / Practice exam</div>
      <div class="card setup">
        <h1>Practice exam</h1>
        <p class="muted">Questions are drawn at random from every module plus a mixed-review set. You won't see answers until the end, like the real exam.${P.exam ? ` Your best score so far is <strong>${P.exam.best}%</strong>.` : ""}</p>
        <form id="examForm">
          <fieldset><legend>Number of questions</legend><div class="choice-row">
            ${sizes.map((n, i) => `<label><input type="radio" name="n" value="${n}" ${i === 0 ? "checked" : ""}> ${n === total ? `All ${n}` : n}</label>`).join("")}
          </div></fieldset>
          <fieldset><legend>Timer</legend><div class="choice-row">
            <label><input type="radio" name="t" value="0" checked> No timer</label>
            <label><input type="radio" name="t" value="1"> 90 seconds per question</label>
          </div></fieldset>
          <button class="btn primary" type="submit">Start exam</button>
        </form>
      </div>`;
    document.getElementById("examForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      runExam(+f.get("n"), f.get("t") === "1");
    });
  }

  function runExam(n, timed) {
    const qs = shuffle(allQuestions()).slice(0, n).map(prepare);
    const state = { i: 0, answers: qs.map(() => null), ends: timed ? Date.now() + n * 90 * 1000 : 0 };
    let timer = null;
    main.innerHTML = `<div class="crumbs"><a href="#/">Modules</a> / Practice exam</div><div class="quiz"></div>`;
    const root = main.querySelector(".quiz");

    function left() { return Math.max(0, Math.round((state.ends - Date.now()) / 1000)); }
    function fmt(s) { return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }

    function draw() {
      const q = qs[state.i];
      const sel = state.answers[state.i] || [];
      const answered = state.answers.filter((a) => a && a.length).length;
      root.innerHTML = `
        <div class="dots">${qs.map((_, k) => `<span class="${k === state.i ? "cur" : state.answers[k] && state.answers[k].length ? "ans" : ""}"></span>`).join("")}</div>
        <div class="card quiz-card">
          <div class="quiz-top"><span>Question ${state.i + 1} of ${qs.length} · ${answered} answered</span>${timed ? `<span class="timer" id="timer">${fmt(left())}</span>` : ""}</div>
          <div class="quiz-q">${inline(q.q)}</div>
          ${isMulti(q) ? `<div class="multi-note">Select all that apply (${q.options.filter((o) => o.correct).length} answers).</div>` : ""}
          <div class="options">${q.options.map((o, k) => `<button type="button" class="option ${sel.includes(k) ? "selected" : ""}" data-k="${k}" aria-pressed="${sel.includes(k)}"><span class="key">${LETTERS[k]}</span><span>${inline(o.text)}</span></button>`).join("")}</div>
          <div class="quiz-actions">
            <button class="btn" type="button" data-act="prev" ${state.i === 0 ? "disabled" : ""}>Back</button>
            <div style="display:flex;gap:8px">
              ${state.i < qs.length - 1 ? `<button class="btn primary" type="button" data-act="next">Next</button>` : ""}
              <button class="btn ${state.i === qs.length - 1 ? "primary" : ""}" type="button" data-act="submit">Submit exam</button>
            </div>
          </div>
        </div>`;
    }

    function finish() {
      if (timer) clearInterval(timer);
      const correct = qs.filter((q, i) => isRight(q, state.answers[i])).length;
      const pct = Math.round((correct / qs.length) * 100);
      P.exam = { best: Math.max(pct, P.exam ? P.exam.best : 0), last: pct, taken: (P.exam ? P.exam.taken : 0) + 1 };
      save();
      const groups = [...C.modules.map((m) => ({ id: m.id, name: `${m.id}. ${m.title}` })), { id: 0, name: "Mixed review" }]
        .map((g) => {
          const idx = qs.map((q, i) => (q.moduleId === g.id ? i : -1)).filter((i) => i >= 0);
          const ok = idx.filter((i) => isRight(qs[i], state.answers[i])).length;
          return Object.assign(g, { n: idx.length, ok });
        }).filter((g) => g.n);
      const pass = pct >= PASS;
      root.innerHTML = `
        <div class="card result">
          <div class="score-ring" style="--p:${pct};--ring:${pass ? "var(--good)" : "var(--bad)"}"><div>${pct}%</div></div>
          <h2 style="margin:0 0 6px">${correct} of ${qs.length} correct</h2>
          <p class="muted" style="margin:0">${pass ? "That's a passing pace. The real exam's pass mark is 700 out of 1000." : "Use the breakdown to pick which module to revisit."}</p>
          <div class="breakdown">${groups.map((g) => {
            const p = Math.round((g.ok / g.n) * 100);
            const link = g.id ? `<a href="#/module/${g.id}/lesson">${esc(g.name)}</a>` : esc(g.name);
            return `<div class="breakdown-row"><span>${link}</span><div class="bar"><span style="width:${p}%;background:${p >= PASS ? "var(--good)" : "var(--bad)"}"></span></div><strong>${g.ok}/${g.n}</strong></div>`;
          }).join("")}</div>
          <div style="display:flex;gap:8px;justify-content:center;margin-top:22px;flex-wrap:wrap">
            <a class="btn primary" href="#/exam">New exam</a><a class="btn" href="#/">Back to modules</a>
          </div>
        </div>
        ${reviewList(qs, state.answers, true)}`;
      window.scrollTo(0, 0);
    }

    root.addEventListener("click", (e) => {
      const opt = e.target.closest(".option");
      const act = e.target.closest("[data-act]");
      if (opt) {
        const k = +opt.dataset.k;
        const q = qs[state.i];
        let sel = state.answers[state.i] || [];
        sel = isMulti(q) ? (sel.includes(k) ? sel.filter((x) => x !== k) : sel.concat(k)) : [k];
        state.answers[state.i] = sel;
        draw();
      } else if (act) {
        const a = act.dataset.act;
        if (a === "next") state.i++;
        else if (a === "prev") state.i--;
        else if (a === "submit") {
          const missing = state.answers.filter((x) => !x || !x.length).length;
          if (missing && !confirm(`${missing} question${missing > 1 ? "s are" : " is"} unanswered. Submit anyway?`)) return;
          return finish();
        }
        draw();
      }
    });

    if (timed) {
      timer = setInterval(() => {
        const s = left();
        const t = document.getElementById("timer");
        if (t) { t.textContent = fmt(s); t.classList.toggle("low", s < 60); }
        if (s <= 0) finish();
      }, 1000);
      cleanup = () => clearInterval(timer);
    }
    draw();
  }

  route();
})();
