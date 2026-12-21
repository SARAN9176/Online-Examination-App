"use strict";
/* Online Examination (Part 2)
   Standalone prototype: all state lives in localStorage.
   Part 1 (question bank) and Part 3 (evaluation) are documented in the
   Integration view and simulated locally. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const STUDENTS = {
  "OE-1001": { id:"OE-1001", password:"1234", name:"Saran D P", course:"MCA · Web Development" },
  "OE-1002": { id:"OE-1002", password:"2345", name:"Meera K", course:"BCA · Computer Applications" },
  "OE-1003": { id:"OE-1003", password:"3456", name:"Arun V", course:"B.Tech · Information Technology" }
};

function q(id, type, text, options, answer, marks = 3) {
  return { id, type, text, options, answer, marks };
}
function seedExams() {
  return [
    { id:"EXM-FS-101", title:"Full Stack Fundamentals", subject:"Web Development", icon:"⌘",
      status:"open", scheduleLabel:"Open now · closes 11:59 PM", durationMinutes:15, passMark:40,
      description:"HTML, CSS, JavaScript, React and API basics for frontend and full-stack developers.",
      instructions:["Answer all questions within the configured duration.","Single-choice questions have one correct answer; multiple-select questions may have more than one.","Answers auto-save as you work — you can leave and resume before the timer ends.","The examination auto-submits when the countdown reaches zero."],
      questions:[
        q("Q1","single","Which HTML element creates a hyperlink?",["<link>","<a>","<href>","<url>"],[1]),
        q("Q2","single","Which CSS property controls space inside an element's border?",["margin","gap","padding","outline"],[2]),
        q("Q3","multi","Which of these are JavaScript data types?",["String","Boolean","Float64","Undefined"],[0,1,3]),
        q("Q4","single","In React, which hook manages local component state?",["useEffect","useState","useRef","useMemo"],[1]),
        q("Q5","single","What does REST API stand for?",["Representational State Transfer","Remote Execution Service Tool","Rapid Endpoint Standard Transfer","Resource Exchange System Type"],[0]),
        q("Q6","multi","Which HTTP methods are typically used to update a resource?",["GET","PUT","PATCH","DELETE"],[1,2]),
        q("Q7","single","Which Git command uploads local commits to a remote repository?",["git pull","git push","git clone","git stash"],[1]),
        q("Q8","single","Which status code means 'Created'?",["200","201","301","404"],[1])
      ]},
    { id:"EXM-PY-102", title:"Python Programming Assessment", subject:"Programming", icon:"🐍",
      status:"open", scheduleLabel:"Open now · closes tomorrow", durationMinutes:12, passMark:40,
      description:"Core Python: data types, functions, collections and object-oriented basics.",
      instructions:["Answer all questions within the configured duration.","Answers auto-save as you work.","The examination auto-submits when the countdown reaches zero."],
      questions:[
        q("Q1","single","Which symbol starts a comment in Python?",["//","#","/*","--"],[1]),
        q("Q2","single","What is the output type of len([1, 2, 3])?",["float","str","int","list"],[2]),
        q("Q3","multi","Which of these are mutable in Python?",["list","tuple","dict","set"],[0,2,3]),
        q("Q4","single","Which keyword defines a function?",["func","define","def","lambda only"],[2]),
        q("Q5","single","Which method adds an item to the end of a list?",["push()","append()","insertEnd()","add()"],[1]),
        q("Q6","single","What does OOP stand for?",["Object Oriented Programming","Open Operations Protocol","Ordered Output Processing","Object Optional Parameters"],[0])
      ]},
    { id:"EXM-APT-103", title:"Aptitude & Logical Reasoning", subject:"Placement Readiness", icon:"◎",
      status:"scheduled", scheduleLabel:"Opens 22 Dec, 9:00 AM", durationMinutes:20, passMark:50,
      description:"Numerical aptitude, series, percentages and logical reasoning for placement preparation.",
      instructions:["This examination opens at the scheduled time.","Calculators are not permitted.","Answers auto-save as you work."],
      questions:[
        q("Q1","single","What is 15% of 200?",["20","25","30","35"],[2]),
        q("Q2","single","Next in series: 2, 6, 12, 20, ?",["28","30","32","36"],[1]),
        q("Q3","single","If a train travels 120 km in 2 hours, its speed is:",["40 km/h","50 km/h","60 km/h","80 km/h"],[2]),
        q("Q4","multi","Which numbers are prime?",["2","9","11","15"],[0,2]),
        q("Q5","single","Average of 10, 20 and 30 is:",["15","20","25","30"],[1])
      ]},
    { id:"EXM-UI-104", title:"UI/UX Design Basics", subject:"Design", icon:"✦",
      status:"closed", scheduleLabel:"Closed 18 Dec, 6:00 PM", durationMinutes:10, passMark:40,
      description:"Design principles, typography, colour and usability fundamentals.",
      instructions:["This examination window has closed."],
      questions:[
        q("Q1","single","Which principle groups related elements together?",["Contrast","Proximity","Repetition","Alignment"],[1]),
        q("Q2","single","WCAG AA contrast ratio for normal text is at least:",["2:1","3:1","4.5:1","7:1"],[2]),
        q("Q3","multi","Which are good usability practices?",["Clear labels","Consistent navigation","Hidden primary actions","Visible focus states"],[0,1,3]),
        q("Q4","single","A wireframe is primarily used to plan:",["Final colours","Layout and structure","Marketing copy","Hosting"],[1])
      ]}
  ];
}

/* ---------- storage ---------- */
const LS = { exams:"online_examination_exams_v1", attempts:"online_examination_attempts_v1", session:"online_examination_session_v1" };
const readJSON = (k, fallback) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fallback; } catch { return fallback; } };
const writeJSON = (k, v) => localStorage.setItem(k, JSON.stringify(v));

let exams = readJSON(LS.exams, null);
if (!Array.isArray(exams) || !exams.length) { exams = seedExams(); writeJSON(LS.exams, exams); }
let attempts = readJSON(LS.attempts, {});
let student = null;
let filter = "all", searchTerm = "";
let current = null;      // { exam, attempt, index }
let timerId = null;

const attemptKey = examId => `${student.id}:${examId}`;
const getAttempt = examId => attempts[attemptKey(examId)] || null;
function saveAttempts() { writeJSON(LS.attempts, attempts); }
function saveExams() { writeJSON(LS.exams, exams); }
const examById = id => exams.find(e => e.id === id);
const totalMarks = exam => exam.questions.reduce((s, x) => s + (x.marks || 1), 0);
const answeredCount = (exam, attempt) => exam.questions.filter(x => (attempt.answers[x.id] || []).length).length;

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.remove("hidden");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.add("hidden"), 3200);
}

/* ---------- navigation ---------- */
function show(view) {
  $$(".view").forEach(v => v.classList.remove("active"));
  $("#view-" + view).classList.add("active");
  $$("[data-nav]").forEach(b => { if (b.closest(".side-nav,.bottom-nav")) b.classList.toggle("active", b.dataset.nav === view); });
  window.scrollTo({ top: 0 });
  if (view === "dashboard") renderDashboard();
  if (view === "exams") renderExams();
  if (view === "setup") renderSetup();
  if (view === "integration") renderIntegration();
}
document.addEventListener("click", e => {
  const nav = e.target.closest("[data-nav]");
  if (nav && student) show(nav.dataset.nav);
});

/* ---------- auth ---------- */
$("#login-form").addEventListener("submit", e => {
  e.preventDefault();
  const id = $("#login-id").value.trim().toUpperCase();
  const pass = $("#login-pass").value;
  const found = STUDENTS[id];
  if (!found || found.password !== pass) {
    $("#login-error").textContent = "Invalid student ID or password. Try a demo account below.";
    return;
  }
  $("#login-error").textContent = "";
  signIn(found);
});
$$("[data-demo]").forEach(b => b.addEventListener("click", () => {
  const [id, pass] = b.dataset.demo.split("|");
  $("#login-id").value = id; $("#login-pass").value = pass;
  $("#login-form").requestSubmit();
}));
function signIn(found) {
  student = found;
  writeJSON(LS.session, { id: found.id });
  $("#view-login").classList.remove("active");
  $("#app").classList.remove("hidden");
  const initial = found.name.charAt(0);
  $("#side-avatar").textContent = initial; $("#head-avatar").textContent = initial;
  $("#side-name").textContent = found.name; $("#head-name").textContent = found.name;
  $("#side-id").textContent = found.id;
  const h = new Date().getHours();
  $("#greeting").textContent = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  $("#dash-date").textContent = new Date().toLocaleDateString("en-IN", { month:"short", year:"numeric" });
  checkExpiredAttempts();
  show("dashboard");
}
$("#logout-btn").addEventListener("click", () => {
  stopTimer(); student = null; localStorage.removeItem(LS.session);
  $("#app").classList.add("hidden");
  $$(".view").forEach(v => v.classList.remove("active"));
  $("#view-login").classList.add("active");
});
$("#bell-btn").addEventListener("click", () => toast("No new notifications. Open examinations are ready on your dashboard."));

/* ---------- status helpers ---------- */
function examState(exam) {
  const a = getAttempt(exam.id);
  if (a && a.status === "submitted") return "submitted";
  if (a && a.status === "ongoing") return "ongoing";
  return exam.status; // open | scheduled | closed
}
const STATE_LABEL = { open:"Open", scheduled:"Scheduled", closed:"Closed", submitted:"Submitted", ongoing:"In progress" };

function examCard(exam) {
  const state = examState(exam);
  const a = getAttempt(exam.id);
  let action = "";
  if (state === "open") action = `<button class="btn-black" data-open-exam="${exam.id}">View instructions</button>`;
  else if (state === "ongoing") action = `<button class="btn-black" data-resume-exam="${exam.id}">Resume examination · ${answeredCount(exam, a)}/${exam.questions.length} answered</button>`;
  else if (state === "submitted") action = `<button class="btn-black" data-receipt-exam="${exam.id}">View submission receipt</button>`;
  else if (state === "scheduled") action = `<button class="btn-black" disabled>Opens soon</button>`;
  else action = `<button class="btn-black" disabled>Window closed</button>`;
  return `<article class="exam-card">
    <div class="exam-top"><div class="exam-ico">${esc(exam.icon || "▦")}</div>
      <div><h3>${esc(exam.title)}</h3><p>${esc(exam.subject)} · ${esc(exam.id)}</p></div>
      <span class="chip ${state}">● ${STATE_LABEL[state]}</span></div>
    <div class="metric-row">
      <span>◷ <b>${exam.durationMinutes} min</b> duration</span>
      <span>▦ <b>${exam.questions.length}</b> questions</span>
      <span>✦ <b>${totalMarks(exam)}</b> marks</span>
      <span>◐ ${esc(exam.scheduleLabel || "")}</span>
    </div>
    <div class="exam-actions">${action}
      <button class="btn-share" data-share-exam="${exam.id}" aria-label="Copy examination ID">⤴</button></div>
  </article>`;
}
document.addEventListener("click", e => {
  const open = e.target.closest("[data-open-exam]");
  const resume = e.target.closest("[data-resume-exam]");
  const receipt = e.target.closest("[data-receipt-exam]");
  const share = e.target.closest("[data-share-exam]");
  if (open) renderInstructions(open.dataset.openExam);
  if (resume) startExam(resume.dataset.resumeExam);
  if (receipt) renderReceipt(receipt.dataset.receiptExam);
  if (share) {
    const text = `Online Examination ${share.dataset.shareExam}`;
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast("Examination ID copied."));
    else toast(text);
  }
});

/* ---------- dashboard ---------- */
function renderGauge(pct) {
  const ticks = 41, cx = 190, cy = 178, r1 = 128, r2 = 152;
  let lines = "";
  for (let i = 0; i < ticks; i++) {
    const a = Math.PI - (i / (ticks - 1)) * Math.PI;
    const hot = (i / (ticks - 1)) * 100 <= pct;
    const long = i % 5 === 0;
    const rr = long ? r2 + 8 : r2;
    lines += `<line x1="${(cx + r1 * Math.cos(a)).toFixed(1)}" y1="${(cy - r1 * Math.sin(a)).toFixed(1)}"
      x2="${(cx + rr * Math.cos(a)).toFixed(1)}" y2="${(cy - rr * Math.sin(a)).toFixed(1)}"
      stroke="${hot ? "#ff5a1f" : "#e3e3de"}" stroke-width="${long ? 3.4 : 2.6}" stroke-linecap="round"/>`;
  }
  const da = Math.PI - (pct / 100) * Math.PI;
  const dot = pct > 0 ? `<circle cx="${(cx + 140 * Math.cos(da)).toFixed(1)}" cy="${(cy - 140 * Math.sin(da)).toFixed(1)}" r="8" fill="#ff5a1f" stroke="#fff" stroke-width="3"/>` : "";
  $("#gauge").innerHTML = `<svg viewBox="0 0 380 196" aria-hidden="true">${lines}${dot}</svg>`;
}
function renderDashboard() {
  const states = exams.map(examState);
  const submitted = states.filter(s => s === "submitted").length;
  const open = states.filter(s => s === "open" || s === "ongoing").length;
  const pct = exams.length ? Math.round((submitted / exams.length) * 100) : 0;
  renderGauge(pct);
  $("#gauge-value").textContent = pct;
  $("#gauge-label").textContent = submitted ? `${submitted} of ${exams.length} examinations submitted` : "No submissions yet";
  $("#stat-open").textContent = open;
  $("#stat-submitted").textContent = submitted;
  $("#submitted-bar").style.width = pct + "%";
  const next = exams.find(e => examState(e) === "scheduled");
  $("#stat-next").textContent = next ? next.title : "None scheduled";
  $("#stat-next-sub").textContent = next ? next.scheduleLabel : "All windows are open or closed.";
  const ongoing = exams.find(e => examState(e) === "ongoing");
  $("#dash-status").textContent = ongoing ? `Attempt in progress · ${ongoing.title}` : "All systems stable";
  $("#dash-exams").innerHTML = exams.slice(0, 3).map(examCard).join("");
}

/* ---------- exam list ---------- */
function renderExams() {
  const counts = { open:0, scheduled:0, closed:0, submitted:0 };
  exams.forEach(e => { const s = examState(e); if (s === "ongoing") counts.open++; else if (counts[s] !== undefined) counts[s]++; });
  $("#count-open").textContent = counts.open;
  $("#count-scheduled").textContent = counts.scheduled;
  $("#count-closed").textContent = counts.closed;
  $("#count-submitted").textContent = counts.submitted;
  $("#exam-count").textContent = `${exams.length} assessments under your account`;
  const ongoing = exams.find(e => examState(e) === "ongoing");
  const banner = $("#alert-banner");
  if (ongoing) {
    banner.classList.remove("hidden");
    banner.innerHTML = `<span>⚠ Attempt in progress — ${esc(ongoing.title)}</span><button class="btn-ghost" data-resume-exam="${ongoing.id}">Resume →</button>`;
  } else banner.classList.add("hidden");
  const list = exams.filter(e => {
    const s = examState(e);
    const matchFilter = filter === "all" || s === filter || (filter === "open" && s === "ongoing");
    const matchSearch = !searchTerm || (e.title + " " + e.subject + " " + e.id).toLowerCase().includes(searchTerm);
    return matchFilter && matchSearch;
  });
  $("#exam-list").innerHTML = list.map(examCard).join("");
  $("#exam-empty").classList.toggle("hidden", list.length > 0);
}
$("#exam-search").addEventListener("input", e => { searchTerm = e.target.value.trim().toLowerCase(); renderExams(); });
$("#exam-filters").addEventListener("click", e => {
  const b = e.target.closest("[data-filter]"); if (!b) return;
  filter = b.dataset.filter;
  $$("#exam-filters button").forEach(x => x.classList.toggle("active", x === b));
  renderExams();
});

/* ---------- instructions ---------- */
function renderInstructions(examId) {
  const exam = examById(examId); if (!exam) return;
  const a = getAttempt(examId);
  $("#instructions-body").innerHTML = `
    <div class="detail-hero"><small>${esc(exam.subject)} · ${esc(exam.id)}</small>
      <h2>${esc(exam.title)}</h2><p>${esc(exam.description || "")}</p></div>
    <div class="detail-grid">
      <div class="card"><small>Duration</small><strong>${exam.durationMinutes} minutes</strong></div>
      <div class="card"><small>Questions</small><strong>${exam.questions.length}</strong></div>
      <div class="card"><small>Total marks</small><strong>${totalMarks(exam)}</strong></div>
      <div class="card"><small>Pass mark</small><strong>${exam.passMark || 40}%</strong></div>
      <div class="card"><small>Window</small><strong style="font-size:16px">${esc(exam.scheduleLabel || STATE_LABEL[examState(exam)])}</strong></div>
    </div>
    <article class="card"><h3>Examination instructions</h3>
      <ul class="rules">${(exam.instructions || []).map(r => `<li>${esc(r)}</li>`).join("")}
      <li>Your attempt, answers and timestamps are recorded against student ID ${esc(student.id)}.</li>
      <li>Submitted responses are transferred to the Part 3 automated evaluation module.</li></ul>
      <label class="accept-row"><input type="checkbox" id="accept-rules">
        <span>I have read the instructions and I am ready to begin. The countdown starts when I press Start.</span></label>
      <button id="start-exam-btn" class="btn-primary" disabled style="opacity:.45">
        ${a && a.status === "ongoing" ? "Resume examination" : "Start examination"} <span class="btn-arrow">→</span></button>
    </article>`;
  const accept = $("#accept-rules"), startBtn = $("#start-exam-btn");
  accept.addEventListener("change", () => { startBtn.disabled = !accept.checked; startBtn.style.opacity = accept.checked ? 1 : .45; });
  startBtn.addEventListener("click", () => startExam(examId));
  show("instructions");
}

/* ---------- exam console ---------- */
function startExam(examId) {
  const exam = examById(examId); if (!exam) return;
  let attempt = getAttempt(examId);
  if (attempt && attempt.status === "submitted") { renderReceipt(examId); return; }
  if (!attempt) {
    const now = Date.now();
    attempt = { attemptId:`ATT-${student.id}-${examId}-${now.toString(36).toUpperCase()}`,
      studentId: student.id, examId, status:"ongoing",
      startedAt: new Date(now).toISOString(),
      endsAt: now + exam.durationMinutes * 60000,
      answers:{}, flagged:{}, currentIndex:0, submittedAt:null, autoSubmitted:false };
    attempts[attemptKey(examId)] = attempt; saveAttempts();
  }
  if (Date.now() >= attempt.endsAt) { submitExam(examId, true); return; }
  current = { exam, attempt, index: Math.min(attempt.currentIndex || 0, exam.questions.length - 1) };
  renderConsole();
  show("console");
  startTimer();
}
function fmtTime(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
function startTimer() {
  stopTimer();
  const tick = () => {
    if (!current) return;
    const left = current.attempt.endsAt - Date.now();
    const el = $("#timer-value"), wrap = $("#timer-wrap");
    if (el) el.textContent = fmtTime(left);
    if (wrap) wrap.classList.toggle("warn", left <= 60000);
    if (left <= 0) { submitExam(current.exam.id, true); }
  };
  tick(); timerId = setInterval(tick, 500);
}
function stopTimer() { if (timerId) clearInterval(timerId); timerId = null; }

function renderConsole() {
  const { exam, attempt, index } = current;
  const question = exam.questions[index];
  const selected = attempt.answers[question.id] || [];
  const answered = answeredCount(exam, attempt);
  const pct = Math.round((answered / exam.questions.length) * 100);
  $("#console-body").innerHTML = `
    <div class="console-head">
      <div><h2>${esc(exam.title)}</h2><p class="muted">${esc(student.name)} · ${esc(student.id)} · Attempt ${esc(attempt.attemptId)}</p></div>
      <span class="save-state" id="save-state">✓ Auto-saved</span>
      <div class="timer" id="timer-wrap"><strong id="timer-value">${fmtTime(attempt.endsAt - Date.now())}</strong><small>Time remaining</small></div>
    </div>
    <div class="exam-progress"><i style="width:${pct}%"></i></div>
    <div class="console-grid">
      <article class="card question-card">
        <div class="q-meta">
          <span class="q-chip orange">Question ${index + 1} of ${exam.questions.length}</span>
          <span class="q-chip">${question.type === "multi" ? "Multiple select" : "Single choice"}</span>
          <span class="q-chip">${question.marks || 1} marks</span>
          <button class="flag-btn ${attempt.flagged[question.id] ? "on" : ""}" id="flag-btn">⚑ ${attempt.flagged[question.id] ? "Flagged" : "Flag"}</button>
        </div>
        <h3>${esc(question.text)}</h3>
        <div class="options" role="group" aria-label="Answer options">
          ${question.options.map((opt, i) => `
            <button class="option ${selected.includes(i) ? "selected" : ""}" data-option="${i}" aria-pressed="${selected.includes(i)}">
              <span class="key">${"ABCDEFGH"[i]}</span><span>${esc(opt)}</span></button>`).join("")}
        </div>
        <div class="console-actions">
          <button class="btn-ghost" id="prev-btn" ${index === 0 ? "disabled style='opacity:.4'" : ""}>← Previous</button>
          <button class="btn-ghost" id="clear-btn">Clear answer</button>
          <span class="spacer"></span>
          ${index < exam.questions.length - 1
            ? `<button class="btn-primary slim" id="next-btn">Next →</button>`
            : `<button class="btn-primary slim" id="submit-btn">Submit examination</button>`}
        </div>
      </article>
      <aside class="card palette-card">
        <h3>Question palette</h3>
        <div class="palette">${exam.questions.map((x, i) => `
          <button data-goto="${i}" class="${(attempt.answers[x.id] || []).length ? "answered" : ""} ${i === index ? "current" : ""} ${attempt.flagged[x.id] ? "flagged" : ""}"
            aria-label="Go to question ${i + 1}">${i + 1}</button>`).join("")}</div>
        <div class="legend">
          <span><i class="o"></i>Answered · ${answered}</span>
          <span><i></i>Not answered · ${exam.questions.length - answered}</span>
          <span>⚑ Flagged for review · ${Object.values(attempt.flagged).filter(Boolean).length}</span>
        </div>
        <button class="btn-black" id="submit-btn-2">Submit examination</button>
        <p class="muted" style="font-size:12.5px;margin-top:13px;line-height:1.55">Answers auto-save to this device. Leaving and returning resumes this attempt until the timer ends.</p>
      </aside>
    </div>`;
  $$(".option").forEach(btn => btn.addEventListener("click", () => chooseOption(Number(btn.dataset.option))));
  $$("[data-goto]").forEach(btn => btn.addEventListener("click", () => gotoQuestion(Number(btn.dataset.goto))));
  $("#flag-btn").addEventListener("click", () => {
    attempt.flagged[question.id] = !attempt.flagged[question.id];
    persistAttempt(); renderConsole();
  });
  const prev = $("#prev-btn"); if (prev) prev.addEventListener("click", () => gotoQuestion(index - 1));
  const next = $("#next-btn"); if (next) next.addEventListener("click", () => gotoQuestion(index + 1));
  $("#clear-btn").addEventListener("click", () => { delete attempt.answers[question.id]; persistAttempt(); renderConsole(); });
  const submit = () => confirmSubmit();
  const s1 = $("#submit-btn"); if (s1) s1.addEventListener("click", submit);
  const s2 = $("#submit-btn-2"); if (s2) s2.addEventListener("click", submit);
}
function chooseOption(i) {
  const { exam, attempt, index } = current;
  const question = exam.questions[index];
  let selected = attempt.answers[question.id] || [];
  if (question.type === "multi") {
    selected = selected.includes(i) ? selected.filter(x => x !== i) : [...selected, i].sort((a, b) => a - b);
  } else selected = [i];
  if (selected.length) attempt.answers[question.id] = selected; else delete attempt.answers[question.id];
  persistAttempt(); renderConsole();
}
function gotoQuestion(i) {
  if (!current || i < 0 || i >= current.exam.questions.length) return;
  current.index = i; current.attempt.currentIndex = i;
  persistAttempt(); renderConsole();
}
function persistAttempt() {
  attempts[attemptKey(current.exam.id)] = current.attempt;
  saveAttempts();
  const el = $("#save-state");
  if (el) el.textContent = "✓ Auto-saved " + new Date().toLocaleTimeString("en-IN", { hour:"2-digit", minute:"2-digit", second:"2-digit" });
}
function confirmSubmit() {
  const { exam, attempt } = current;
  const answered = answeredCount(exam, attempt);
  $("#modal-text").textContent = `You answered ${answered} of ${exam.questions.length} questions. After submission, answers cannot be changed and responses are transferred to Part 3 evaluation.`;
  $("#modal").classList.remove("hidden");
}
$("#modal-cancel").addEventListener("click", () => $("#modal").classList.add("hidden"));
$("#modal-confirm").addEventListener("click", () => {
  $("#modal").classList.add("hidden");
  if (current) submitExam(current.exam.id, false);
});

/* ---------- submission & receipt ---------- */
function scoreAttempt(exam, attempt) {
  let score = 0;
  const rows = exam.questions.map(question => {
    const selected = attempt.answers[question.id] || [];
    const correct = selected.length === question.answer.length &&
      [...selected].sort().join(",") === [...question.answer].sort().join(",");
    if (correct) score += question.marks || 1;
    return { question, selected, correct, skipped: selected.length === 0 };
  });
  return { score, total: totalMarks(exam), rows };
}
function evaluationPayload(exam, attempt) {
  return {
    module: "Part 2 · Online Examination and Assessment Delivery",
    destination: "Part 3 · Automated Evaluation and Result Processing",
    attemptId: attempt.attemptId,
    studentId: attempt.studentId,
    examId: exam.id,
    status: attempt.status,
    startedAt: attempt.startedAt,
    submittedAt: attempt.submittedAt,
    autoSubmitted: !!attempt.autoSubmitted,
    responses: exam.questions.map(question => ({
      questionId: question.id,
      selectedOptionIndexes: attempt.answers[question.id] || [],
      flagged: !!attempt.flagged[question.id]
    }))
  };
}
function submitExam(examId, auto) {
  const exam = examById(examId);
  const attempt = getAttempt(examId);
  if (!exam || !attempt || attempt.status === "submitted") return;
  stopTimer();
  attempt.status = "submitted";
  attempt.submittedAt = new Date().toISOString();
  attempt.autoSubmitted = !!auto;
  attempts[attemptKey(examId)] = attempt; saveAttempts();
  current = null;
  renderReceipt(examId);
  toast(auto ? "Time expired — examination auto-submitted." : "Examination submitted successfully.");
}
function checkExpiredAttempts() {
  Object.values(attempts).forEach(attempt => {
    if (attempt.studentId === student.id && attempt.status === "ongoing" && Date.now() >= attempt.endsAt) {
      attempt.status = "submitted";
      attempt.submittedAt = new Date(attempt.endsAt).toISOString();
      attempt.autoSubmitted = true;
    }
  });
  saveAttempts();
}
function renderReceipt(examId) {
  const exam = examById(examId), attempt = getAttempt(examId);
  if (!exam || !attempt) return;
  const { score, total, rows } = scoreAttempt(exam, attempt);
  const pct = total ? Math.round((score / total) * 100) : 0;
  const passed = pct >= (exam.passMark || 40);
  const payload = evaluationPayload(exam, attempt);
  $("#receipt-body").innerHTML = `
    <button class="back-btn" data-nav="exams">← Examinations</button>
    <article class="card score-hero">
      <span class="chip submitted">● Submitted${attempt.autoSubmitted ? " · auto-submit" : ""}</span>
      <h2 class="big-title small" style="margin:16px 0 6px">${esc(exam.title)}</h2>
      <p class="muted">Score preview · final result is confirmed by Part 3 evaluation</p>
      <div class="big-score" style="margin:22px 0 8px">${score}<span> / ${total}</span></div>
      <p><strong style="color:${passed ? "var(--green)" : "var(--red)"}">${pct}% · ${passed ? "Pass range" : "Below pass mark"}</strong>
      <span class="muted"> (pass ${exam.passMark || 40}%)</span></p>
    </article>
    <div class="detail-grid" style="margin-top:18px">
      <div class="card"><small>Attempt ID</small><strong style="font-size:13.5px;word-break:break-all">${esc(attempt.attemptId)}</strong></div>
      <div class="card"><small>Student</small><strong style="font-size:16px">${esc(student.name)} · ${esc(student.id)}</strong></div>
      <div class="card"><small>Started</small><strong style="font-size:15px">${new Date(attempt.startedAt).toLocaleString("en-IN")}</strong></div>
      <div class="card"><small>Submitted</small><strong style="font-size:15px">${new Date(attempt.submittedAt).toLocaleString("en-IN")}</strong></div>
      <div class="card"><small>Answered</small><strong>${answeredCount(exam, attempt)} / ${exam.questions.length}</strong></div>
    </div>
    <article class="card"><h3>Part 3 handover</h3>
      <ol class="steps">
        <li>Responses are packaged with consistent student, examination, question and attempt identifiers.</li>
        <li>The payload below is transferred to Automated Evaluation and Result Processing.</li>
        <li>Part 3 returns the confirmed score, result status and performance insights.</li>
      </ol>
      <pre class="code">${esc(JSON.stringify(payload, null, 2))}</pre>
      <div class="btn-row" style="margin-top:16px">
        <button class="btn-primary slim" id="copy-payload">Copy evaluation payload</button>
        <button class="btn-ghost" id="download-payload">Download JSON</button>
      </div>
    </article>
    <div class="section-head"><h3>Answer review</h3></div>
    <div class="review-list">${rows.map((row, i) => `
      <article class="review-item">
        <h4>${i + 1}. ${esc(row.question.text)}
          <span class="tag ${row.skipped ? "skip" : row.correct ? "ok" : "bad"}">${row.skipped ? "Skipped" : row.correct ? "Correct" : "Incorrect"}</span></h4>
        <p>Your answer: <strong>${row.selected.length ? row.selected.map(x => esc(row.question.options[x])).join(", ") : "—"}</strong></p>
        <p>Correct answer: <strong>${row.question.answer.map(x => esc(row.question.options[x])).join(", ")}</strong> · ${row.question.marks || 1} marks</p>
      </article>`).join("")}
    </div>`;
  $("#copy-payload").addEventListener("click", () => {
    if (navigator.clipboard) navigator.clipboard.writeText(JSON.stringify(payload, null, 2)).then(() => toast("Evaluation payload copied."));
  });
  $("#download-payload").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type:"application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${attempt.attemptId}-part3-payload.json`;
    a.click(); URL.revokeObjectURL(a.href);
  });
  show("receipt");
}

/* ---------- setup & import ---------- */
function renderSetup() {
  const select = $("#setup-exam");
  const previous = select.value;
  select.innerHTML = exams.map(e => `<option value="${esc(e.id)}">${esc(e.title)} (${esc(e.id)})</option>`).join("");
  if (examById(previous)) select.value = previous;
  fillSetup();
}
function fillSetup() {
  const exam = examById($("#setup-exam").value); if (!exam) return;
  $("#setup-duration").value = exam.durationMinutes;
  $("#setup-status").value = exam.status;
  $("#setup-schedule").value = exam.scheduleLabel || "";
}
$("#setup-exam").addEventListener("change", fillSetup);
$("#setup-save").addEventListener("click", () => {
  const exam = examById($("#setup-exam").value); if (!exam) return;
  const duration = Math.max(1, Math.min(600, Number($("#setup-duration").value) || exam.durationMinutes));
  exam.durationMinutes = duration;
  exam.status = $("#setup-status").value;
  exam.scheduleLabel = $("#setup-schedule").value.trim() || STATE_LABEL[exam.status];
  saveExams();
  $("#setup-msg").textContent = `Saved: ${exam.title} · ${duration} minutes · ${STATE_LABEL[exam.status]}.`;
  toast("Examination configuration saved.");
});
function validateImport(data) {
  const exam = Array.isArray(data) ? { title:"Imported Examination", questions:data } : data;
  if (!exam || !Array.isArray(exam.questions) || !exam.questions.length)
    throw new Error("JSON must contain a non-empty questions array.");
  exam.questions.forEach((question, i) => {
    if (!question.text || !Array.isArray(question.options) || question.options.length < 2)
      throw new Error(`Question ${i + 1} needs text and at least 2 options.`);
    if (!Array.isArray(question.answer) || !question.answer.length ||
        question.answer.some(x => !Number.isInteger(x) || x < 0 || x >= question.options.length))
      throw new Error(`Question ${i + 1} has an invalid answer index array.`);
  });
  return exam;
}
function importExam(data) {
  const raw = validateImport(data);
  const id = "EXM-IMP-" + Date.now().toString(36).toUpperCase();
  const exam = {
    id,
    title: String(raw.title || "Imported Examination"),
    subject: String(raw.subject || "Imported Question Bank"),
    icon: "⇄", status: "open",
    scheduleLabel: String(raw.scheduleLabel || "Open now · imported from Part 1"),
    durationMinutes: Math.max(1, Math.min(600, Number(raw.durationMinutes) || 10)),
    passMark: Math.max(0, Math.min(100, Number(raw.passMark) || 40)),
    description: String(raw.description || "Imported from the Part 1 Question Bank and Assessment Management Module."),
    instructions: Array.isArray(raw.instructions) && raw.instructions.length ? raw.instructions.map(String)
      : ["Answer all questions within the configured duration.","Answers auto-save as you work.","The examination auto-submits when the countdown reaches zero."],
    questions: raw.questions.map((question, i) => ({
      id: String(question.id || "Q" + (i + 1)),
      type: question.type === "multi" ? "multi" : "single",
      text: String(question.text),
      options: question.options.map(String),
      answer: question.answer,
      marks: Number(question.marks) || 1
    }))
  };
  exams.unshift(exam); saveExams(); renderSetup();
  return exam;
}
$("#import-btn").addEventListener("click", () => {
  const msg = $("#import-msg");
  try {
    const exam = importExam(JSON.parse($("#import-json").value));
    msg.className = "success";
    msg.textContent = `Imported "${exam.title}" (${exam.id}) with ${exam.questions.length} questions. It is now open on the dashboard.`;
    toast("Question bank imported.");
  } catch (err) {
    msg.className = "error";
    msg.textContent = "Import failed: " + err.message;
  }
});
$("#import-file").addEventListener("change", e => {
  const file = e.target.files[0]; if (!file) return;
  file.text().then(text => { $("#import-json").value = text; toast("JSON file loaded — press Import examination."); });
});
$("#reset-btn").addEventListener("click", () => {
  exams = seedExams(); saveExams();
  Object.keys(attempts).forEach(k => { if (k.startsWith(student.id + ":")) delete attempts[k]; });
  saveAttempts(); renderSetup();
  toast("Prototype data reset for " + student.id + ".");
});

/* ---------- integration docs ---------- */
function renderIntegration() {
  const samplePayload = {
    attemptId:"ATT-OE-1001-EXM-FS-101-EXAMPLE", studentId:"OE-1001", examId:"EXM-FS-101",
    status:"submitted", startedAt:"2026-12-21T10:00:00.000Z", submittedAt:"2026-12-21T10:12:30.000Z",
    autoSubmitted:false,
    responses:[{ questionId:"Q1", selectedOptionIndexes:[1], flagged:false }]
  };
  const cards = [
    ["GET","/api/part1/examinations/{examId}/questions","Part 1 → Part 2",
     "Retrieve the configured question set for an examination from the Question Bank and Assessment Management Module. Response carries examId, duration, schedule window and questions with stable questionId values. Correct answers stay server-side in production; this prototype bundles them only for the local score preview."],
    ["POST","/api/part2/attempts","Part 2 internal",
     "Start an attempt for an authorised student. Body: studentId, examId. Response: attemptId, startedAt, endsAt and status ongoing. One active attempt per student per examination."],
    ["PUT","/api/part2/attempts/{attemptId}/answers","Part 2 internal",
     "Auto-save selected answers during the examination. Body: responses with questionId and selectedOptionIndexes, plus flagged state. Called on every answer change so responses survive interruptions."],
    ["POST","/api/part2/attempts/{attemptId}/submit","Part 2 internal",
     "Final submission, manual or automatic on timer expiry. Records submittedAt, locks answers and sets status submitted for evaluation."],
    ["POST","/api/part3/evaluations","Part 2 → Part 3",
     "Transfer submitted responses to Automated Evaluation and Result Processing using the payload below. Part 3 acknowledges receipt and later returns score, result status and performance insights."],
    ["GET","/api/part2/students/{studentId}/attempts","Part 2 → authorised components",
     "Examination status tracking for dashboards and admin tools: scheduled, ongoing, submitted and completed attempts with timestamps."]
  ];
  $("#integration-body").innerHTML = cards.map(([method, path, flow, text]) => `
    <article class="card api-card">
      <div class="api-head"><span class="method ${method.toLowerCase()}">${method}</span><code>${esc(path)}</code>
      <span class="chip open">${esc(flow)}</span></div><p>${esc(text)}</p>
    </article>`).join("") + `
    <article class="card api-card"><h3>Part 3 evaluation payload</h3>
      <pre class="code">${esc(JSON.stringify(samplePayload, null, 2))}</pre></article>
    <article class="card api-card"><h3>Part 1 question-bank import format</h3>
      <p>Use this JSON shape in Exam Setup to simulate a Part 1 handover. Answer values are zero-based option indexes.</p>
      <pre class="code">${esc(JSON.stringify({ title:"Sample Test", subject:"General", durationMinutes:10, passMark:40,
        questions:[{ id:"Q1", type:"single", text:"2 + 2 = ?", options:["3","4"], answer:[1], marks:1 },
                   { id:"Q2", type:"multi", text:"Select the vowels", options:["A","B","E"], answer:[0,2], marks:2 }] }, null, 2))}</pre>
    </article>`;
}

/* ---------- init ---------- */
(function init() {
  const session = readJSON(LS.session, null);
  if (session && STUDENTS[session.id]) signIn(STUDENTS[session.id]);
})();
