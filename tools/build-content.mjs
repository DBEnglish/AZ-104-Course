// Builds site/data/course.js from the exported notebook content in source-content/.
// Run: node tools/build-content.mjs
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "source-content");
const out = join(root, "site");
const read = (p) => readFileSync(join(src, p), "utf8").replace(/\r\n/g, "\n");

const MODULES = [
  { id: 1, slug: "identity-governance", title: "Identity & Governance", blurb: "Entra ID, RBAC, Azure Policy, management groups and resource locks.", icon: "shield", quiz: "quiz-module-1-identity-governance.json" },
  { id: 2, slug: "networking", title: "Virtual Networking", blurb: "VNets, subnets, NSGs, peering, user-defined routes and Network Watcher.", icon: "network", quiz: "quiz-module-2-networking.json" },
  { id: 3, slug: "storage", title: "Storage", blurb: "Storage accounts, redundancy, blob tiers, lifecycle rules, SAS and Azure Files.", icon: "database", quiz: null },
  { id: 4, slug: "compute", title: "Compute", blurb: "VMs, availability sets and zones, managed disks, App Service and ACI.", icon: "server", quiz: "quiz-module-4-compute.json" },
  { id: 5, slug: "monitoring-backup", title: "Monitoring & Backup", blurb: "Recovery Services vaults, backup and restore, Log Analytics, KQL and alerts.", icon: "activity", quiz: null },
];

// --- Course guide: split by "## Module N" -------------------------------------------------
let guide = read("01-course-guide.md");
// The export put blank lines between table rows; join them back into real tables.
guide = guide.replace(/(\|[^\n]*\|)\n\n(?=\|)/g, "$1\n").replace(/(\|[^\n]*\|)\n\n(?=\|)/g, "$1\n");

const sections = guide.split(/\n(?=## )/);
const intro = sections.find((s) => s.startsWith("## Course Architecture"));
const readiness = sections.find((s) => s.startsWith("## Administrator Certification Readiness"));

function parseGuideQuiz(md, moduleId) {
  const qs = [];
  const blocks = md.split(/\n#### Question \d+\n/).slice(1);
  blocks.forEach((b, i) => {
    const lines = b.trim().split("\n").filter((l) => l.trim());
    const opts = [];
    let stem = [];
    let answer = "";
    let why = "";
    for (const l of lines) {
      const m = l.match(/^- ([A-F])\) (.*)$/);
      if (m) opts.push({ key: m[1], text: m[2] });
      else if (l.startsWith("*Answer:*")) answer = (l.match(/\*\*([A-F, ]+)\*\*/) || [])[1] || "";
      else if (l.startsWith("*Explanation:*")) why = l.replace("*Explanation:*", "").trim();
      else if (!opts.length) stem.push(l);
    }
    const correct = answer.split(/[, ]+/).filter(Boolean);
    qs.push({
      id: `m${moduleId}-g${i + 1}`,
      q: stem.join("\n"),
      options: opts.map((o) => ({ text: o.text, correct: correct.includes(o.key), why: correct.includes(o.key) ? why : "" })),
      explanation: why,
      source: "Course guide",
    });
  });
  return qs;
}

function moduleGuide(id) {
  const s = sections.find((x) => x.startsWith(`## Module ${id}:`));
  const [heading, ...rest] = s.split("\n");
  const body = rest.join("\n");
  const quizMatch = body.split(/\n(?=### )/);
  const lessonParts = [];
  let quizMd = "";
  for (const part of quizMatch) {
    if (/^### Module \d+ Practice Quiz/.test(part.trim())) quizMd = part;
    else lessonParts.push(part);
  }
  return {
    fullTitle: heading.replace(/^## Module \d+:\s*/, ""),
    lesson: lessonParts.join("\n").trim().replace(/^### /gm, "## ").replace(/^#### /gm, "### "),
    guideQuestions: parseGuideQuiz(quizMd, id),
  };
}

// --- Chat transcript: per-module walkthroughs ------------------------------------------------
const chat = read("00-chat-transcript.md");
function moduleLab(id) {
  const start = chat.search(new RegExp(`Here is the operational guide[^\\n]*Module ${id}:`));
  if (start < 0) return "";
  const after = chat.slice(start);
  const firstNl = after.indexOf("\n");
  const end = after.search(/\nWould you like/);
  return after
    .slice(firstNl + 1, end < 0 ? undefined : end)
    .trim()
    .replace(/^###### /gm, "### ")
    .replace(/^##### /gm, "## ");
}

// --- Studio quizzes -------------------------------------------------------------------------
function studioQuiz(file, prefix, source) {
  const data = JSON.parse(read(join("studio", file)));
  return data.quiz.map((q, i) => ({
    id: `${prefix}-${i + 1}`,
    q: q.question,
    options: q.answerOptions.map((o) => ({ text: o.text, correct: !!o.isCorrect, why: o.rationale || "" })),
    hint: q.hint || "",
    source,
  }));
}

const EXTRA = JSON.parse(read("extra-questions.json"));

// Microsoft Learn's "AZ-104: Azure Administrator" playlist. Position 1 is a preview; positions 2–30 are Episodes 1–29.
const PLAYLIST = "PLahhVEj9XNTcj4dwEwRHozO3xcxI_UHYG";
const videos = JSON.parse(read("videos.json").replace(/^﻿/, "")).map((v) => {
  const m = v.title.match(/Episode (\d+)\s*$/);
  return {
    episode: m ? +m[1] : 0,
    id: v.id,
    title: v.title.split(" | ")[0].trim(),
  };
});
const byEpisode = Object.fromEntries(videos.map((v) => [v.episode, v]));
function moduleVideos(lesson) {
  const eps = [...lesson.matchAll(/^- Episode (\d+):/gm)].map((m) => +m[1]);
  return eps.map((n) => byEpisode[n]).filter(Boolean);
}

const guideFiles = readdirSync(join(src, "studio")).filter((f) => f.startsWith("visual-guide-"));
mkdirSync(join(out, "guides"), { recursive: true });
mkdirSync(join(out, "data"), { recursive: true });

const modules = MODULES.map((m) => {
  const g = moduleGuide(m.id);
  const guideFile = guideFiles.find((f) => f.startsWith(`visual-guide-module-${m.id}-`));
  if (guideFile) copyFileSync(join(src, "studio", guideFile), join(out, "guides", guideFile));
  const extra = (EXTRA[m.id] || []).map((q, i) => ({
    id: `m${m.id}-x${i + 1}`,
    q: q.question,
    options: q.answerOptions.map((o) => ({ text: o.text, correct: !!o.isCorrect, why: o.rationale || "" })),
    hint: q.hint || "",
    source: "Added",
  }));
  const questions = [...(m.quiz ? studioQuiz(m.quiz, `m${m.id}-s`, "Notebook quiz") : []), ...g.guideQuestions, ...extra];
  let lab = moduleLab(m.id);
  if (!lab) {
    // Module 1 has no chat walkthrough; fall back to the guide's CLI/PowerShell workflow section.
    const k = g.lesson.indexOf("## Administrative Examples & Tooling Workflows");
    if (k >= 0) {
      const rest = g.lesson.slice(k);
      const next = rest.indexOf("\n## ", 5);
      lab = (next < 0 ? rest : rest.slice(0, next)).replace(/^## .*\n/, "").trim();
    }
  }
  return {
    id: m.id,
    slug: m.slug,
    title: m.title,
    fullTitle: g.fullTitle,
    blurb: m.blurb,
    icon: m.icon,
    lesson: g.lesson,
    lab,
    videos: moduleVideos(g.lesson),
    visualGuide: guideFile ? `guides/${guideFile}` : null,
    questions,
  };
});

const extraQuestions = [
  ...studioQuiz("quiz-mixed-domain-review.json", "mix", "Mixed review"),
  ...studioQuiz("quiz-course-overview-syllabus.json", "syl", "Course overview"),
];

const course = {
  title: "AZ-104: Microsoft Azure Administrator",
  builtAt: new Date().toISOString(),
  intro: intro.replace(/^## .*\n/, "").trim(),
  readiness: readiness ? readiness.replace(/^## .*\n/, "").trim() : "",
  modules,
  extraQuestions,
  playlist: PLAYLIST,
  videos,
};

writeFileSync(join(out, "data", "course.js"), "window.COURSE = " + JSON.stringify(course) + ";\n");

for (const m of modules) {
  console.log(`Module ${m.id} ${m.title}: lesson ${m.lesson.length} chars, lab ${m.lab.length} chars, ${m.questions.length} questions, ${m.videos.length} videos (${m.videos.map((v) => v.episode).join(",")}), guide ${m.visualGuide ? "yes" : "no"}`);
}
console.log(`Extra exam questions: ${extraQuestions.length}`);
