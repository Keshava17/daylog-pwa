(function () {
"use strict";
const KEY = "daylog_state_v2", OLDKEYS = ["daylog_pwa_state_v1", "daylog_state_v1"];
const S = 'width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"';
const CATS = [
  { id: "Focus", cv: "--c-focus", icon: `<svg ${S}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>` },
  { id: "Fitness", cv: "--c-fitness", icon: `<svg ${S}><path d="M22 12h-4l-3 7-6-14-3 7H2"/></svg>` },
  { id: "Learning", cv: "--c-learning", icon: `<svg ${S}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>` },
  { id: "Errands", cv: "--c-errands", icon: `<svg ${S}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>` },
  { id: "Social", cv: "--c-social", icon: `<svg ${S}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>` },
  { id: "Rest", cv: "--c-rest", icon: `<svg ${S}><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v3M10 2v3M14 2v3"/></svg>` }
];
const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));
const ENERGY = ["low", "steady", "high"];
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WDL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ICON_CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4L19 7"/></svg>';
const ICON_EDIT = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const ICON_DEL = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>';
const ICON_UP = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>';
const ICON_DOWN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';

/* ---------- helpers ---------- */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const ds = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const shift = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
const today = () => ds(new Date());
const fmt = (m) => { m = Math.max(0, Math.round(m || 0)); if (m < 60) return m + "m"; const h = Math.floor(m / 60), r = m % 60; return r ? `${h}h ${r}m` : `${h}h`; };
const longDate = (s) => { const d = pd(s); return `${WD[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const shortDate = (s) => { const d = pd(s); return `${WD[d.getDay()]}, ${d.getDate()} ${MON[d.getMonth()]}`; };
const t12 = (t) => { if (!t) return ""; const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? "PM" : "AM"}`; };
const addMin = (t, n) => { if (!t) return ""; const [h, m] = t.split(":").map(Number); const x = (((h * 60 + m + n) % 1440) + 1440) % 1440; return pad(Math.floor(x / 60)) + ":" + pad(x % 60); };
const nowT = () => { const d = new Date(); return pad(d.getHours()) + ":" + pad(Math.floor(d.getMinutes() / 5) * 5); };
const timeOf = (ms) => { const d = new Date(ms); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
const uid = () => "a" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const sum = (arr) => arr.reduce((s, e) => s + (Number(e.duration) || 0), 0);
const cv = (c) => `var(${c.cv})`;
const tint = (c, p) => `color-mix(in srgb, var(${c.cv}) ${p}%, transparent)`;

/* ---------- data cleaning (also used for imports) ---------- */
function cleanEntry(e, seen) {
  if (!e || typeof e !== "object") return null;
  const date = String(e.date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(pd(date).getTime())) return null;
  const title = String(e.title || "").trim().slice(0, 120);
  if (!title) return null;
  let id = String(e.id || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
  if (!id || seen.has(id)) id = uid();
  seen.add(id);
  const start = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(e.start || "")) ? e.start : "";
  const dur = Math.round(Number(e.duration));
  return {
    id, date, title, category: CAT[e.category] ? e.category : "Focus", start,
    duration: dur >= 1 ? Math.min(1440, dur) : 30, done: !!e.done,
    energy: ENERGY.includes(e.energy) ? e.energy : "steady",
    note: String(e.note || "").slice(0, 500), createdAt: Number(e.createdAt) || Date.now()
  };
}
function cleanEntries(arr) {
  const seen = new Set(), out = []; let skipped = 0;
  (Array.isArray(arr) ? arr : []).forEach((e) => { const c = cleanEntry(e, seen); c ? out.push(c) : skipped++; });
  return { out, skipped };
}
const defGoals = () => ({ Focus: 180, Fitness: 30, Learning: 45, Errands: 0, Social: 0, Rest: 30 });
const defTpls = () => [
  { id: "t1", title: "Deep work sprint", category: "Focus", duration: 60 },
  { id: "t2", title: "Brisk walk / run", category: "Fitness", duration: 30 },
  { id: "t3", title: "Reading & notes", category: "Learning", duration: 25 },
  { id: "t4", title: "Tea & reset", category: "Rest", duration: 15 }
];
function cleanGoals(g) {
  const d = defGoals(); if (!g || typeof g !== "object") return d;
  CATS.forEach((c) => { const v = Math.round(Number(g[c.id])); if (v >= 0) d[c.id] = Math.min(720, v); });
  return d;
}
const clampGoal = (v) => { v = Math.round(Number(v)); return v >= 30 ? Math.min(720, v) : 360; };
function cleanTpls(arr) {
  const out = []; (Array.isArray(arr) ? arr : []).slice(0, 20).forEach((t) => {
    if (!t || typeof t !== "object") return; const title = String(t.title || "").trim().slice(0, 60); if (!title) return;
    const d = Math.round(Number(t.duration));
    out.push({ id: uid(), title, category: CAT[t.category] ? t.category : "Focus", duration: d >= 1 ? Math.min(1440, d) : 30 });
  });
  return out;
}
function cleanTimer(t) {
  if (!t || typeof t !== "object" || !t.running) return null;
  return { running: true, paused: !!t.paused, accum: Math.max(0, Number(t.accum) || 0), since: Number(t.since) || Date.now(), first: Number(t.first) || Date.now() };
}
function fresh() { return { v: 2, entries: [], dailyGoal: 360, categoryGoals: defGoals(), templates: defTpls(), theme: "auto", timer: null, timerCat: "Focus" }; }
function normalize(p) {
  const s = fresh(); if (!p || typeof p !== "object") return s;
  s.entries = cleanEntries(p.entries).out; s.dailyGoal = clampGoal(p.dailyGoal); s.categoryGoals = cleanGoals(p.categoryGoals);
  if (Array.isArray(p.templates)) s.templates = cleanTpls(p.templates);
  s.theme = ["auto", "light", "dark"].includes(p.theme) ? p.theme : "auto";
  s.timer = cleanTimer(p.timer); s.timerCat = CAT[p.timerCat] ? p.timerCat : "Focus";
  return s;
}
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) return normalize(JSON.parse(raw)); } catch (e) {}
  const s = fresh();
  for (const oldKey of OLDKEYS) {
    try {
      const old = localStorage.getItem(oldKey);
      if (old) {
        const p = JSON.parse(old);
        if (p && Array.isArray(p.entries)) {
          s.entries = cleanEntries(p.entries.filter((e) => !String(e && e.id).startsWith("sample_"))).out;
          s.dailyGoal = clampGoal(p.dailyGoal);
          s.categoryGoals = cleanGoals(p.categoryGoals);
          break;
        }
      }
    } catch (e) {}
  }
  return s;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

function sampleEntries() {
  const t = today(); let n = 0;
  const mk = (o, title, category, start, duration, done, energy, note) => ({ id: "s" + (++n) + uid(), date: shift(t, o), title, category, start, duration, done, energy, note: note || "", createdAt: Date.now() - n * 60000 });
  return [
    mk(0, "Morning walk", "Fitness", "07:15", 35, true, "high", "Fresh air before messages."),
    mk(0, "Plan priorities", "Focus", "09:00", 25, true, "steady"),
    mk(0, "Deep work block", "Focus", "09:30", 90, true, "high", "Finished the draft."),
    mk(0, "Lunch break outside", "Rest", "13:00", 40, true, "steady"),
    mk(0, "Read a chapter", "Learning", "15:00", 45, false, "steady"),
    mk(0, "Grocery run", "Errands", "18:00", 40, false, "low"),
    mk(-1, "Strength circuit", "Fitness", "07:30", 45, true, "high"),
    mk(-1, "Planning session", "Focus", "10:00", 120, true, "high"),
    mk(-1, "Podcast notes", "Learning", "14:00", 40, true, "steady"),
    mk(-1, "Coffee with friend", "Social", "17:00", 60, true, "high"),
    mk(-2, "Easy 5K run", "Fitness", "07:00", 30, true, "high"),
    mk(-2, "Reviews & fixes", "Focus", "09:15", 130, true, "steady"),
    mk(-2, "Laundry & tidy up", "Errands", "13:00", 35, true, "low"),
    mk(-2, "Online course", "Learning", "15:00", 55, true, "steady"),
    mk(-3, "Deep work sprint", "Focus", "09:00", 160, true, "high"),
    mk(-3, "Yoga flow", "Fitness", "12:30", 30, true, "steady"),
    mk(-3, "Family dinner", "Social", "20:00", 70, true, "high"),
    mk(-4, "Park walk", "Fitness", "08:00", 40, true, "steady"),
    mk(-4, "Writing notes", "Focus", "10:00", 105, true, "high"),
    mk(-4, "Power nap", "Rest", "14:00", 30, true, "low"),
    mk(-5, "Project sprint", "Focus", "09:30", 115, true, "high"),
    mk(-5, "Cycling", "Fitness", "17:00", 50, true, "high"),
    mk(-6, "Weekly review", "Focus", "10:00", 70, true, "steady"),
    mk(-6, "Long hike", "Fitness", "11:30", 80, true, "high"),
    mk(-6, "Quiet reading", "Rest", "16:30", 50, true, "low"),
    mk(-9, "Design work", "Focus", "13:30", 95, true, "steady"),
    mk(-12, "Focus block", "Focus", "09:30", 150, true, "high")
  ];
}

/* ---------- state ---------- */
let state = load();
let sel = today(), tab = "today", filter = "All", qcat = "Focus", query = "", sort = "time", scope = "week", mEnergy = "steady", mDone = true, toastT = null;
let deferredInstallPrompt = null;
const forDate = (d) => state.entries.filter((e) => e.date === d);
const minsOn = (d) => sum(forDate(d));
const goal = () => clampGoal(state.dailyGoal);
function streak() {
  const days = new Set(state.entries.map((e) => e.date)); let cur = today();
  if (!days.has(cur)) cur = shift(cur, -1);
  let n = 0; while (days.has(cur)) { n++; cur = shift(cur, -1); } return n;
}

/* ---------- theme ---------- */
const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
function applyTheme() {
  const dark = state.theme === "dark" || (state.theme === "auto" && mq && mq.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $("meta-theme").setAttribute("content", dark ? "#1e2934" : "#e9ebee");
}
if (mq) (mq.addEventListener ? mq.addEventListener("change", applyTheme) : mq.addListener(applyTheme));

/* ---------- toast ---------- */
function toast(msg, undo) {
  $("toast-m").textContent = msg; const a = $("toast-a");
  if (undo) { a.classList.remove("hidden"); a.onclick = () => { undo(); $("toast").classList.add("hidden"); clearTimeout(toastT); }; }
  else { a.classList.add("hidden"); a.onclick = null; }
  $("toast").classList.remove("hidden"); clearTimeout(toastT);
  toastT = setTimeout(() => $("toast").classList.add("hidden"), undo ? 5000 : 2600);
}

/* ---------- liquid indicator ---------- */
function placeInd(ind, btn, animate) {
  const l = btn.offsetLeft, w = btn.offsetWidth, l0 = ind._l, w0 = ind._w;
  ind.style.left = l + "px"; ind.style.width = w + "px";
  if (ind._anim) { try { ind._anim.cancel(); } catch (e) {} ind._anim = null; }
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (animate && l0 != null && l0 !== l && ind.animate && !reduce) {
    const L = Math.min(l0, l), R = Math.max(l0 + w0, l + w);
    ind._anim = ind.animate([
      { left: l0 + "px", width: w0 + "px" },
      { left: L + "px", width: R - L + "px", offset: 0.5 },
      { left: l + "px", width: w + "px" }
    ], { duration: 340, easing: "cubic-bezier(.3,.7,.3,1)" });
    ind._anim.onfinish = ind._anim.oncancel = () => { ind._anim = null; };
  }
  ind._l = l; ind._w = w;
}
function setSeg(box, val, animate) {
  const btns = [...box.querySelectorAll("button")]; let on = btns[0];
  btns.forEach((b) => { const m = b.dataset.v === val || b.dataset.tab === val; b.classList.toggle("on", m); if (m) on = b; });
  placeInd(box.querySelector(".ind"), on, animate);
}

/* ---------- header ---------- */
function renderHeader() {
  const h = new Date().getHours();
  $("greet").textContent = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  $("date-text").textContent = window.innerWidth <= 400 ? shortDate(sel) : longDate(sel);
  $("date-picker").value = sel;
}

/* ---------- today: hero ---------- */
function renderHero() {
  const t = today(), g = goal(), list = forDate(sel), total = sum(list), done = list.filter((e) => e.done).length;
  const isT = sel === t, isY = sel === shift(t, -1), isTm = sel === shift(t, 1);
  $("hero-day").textContent = isT ? "Today" : isY ? "Yesterday" : isTm ? "Tomorrow" : WDL[pd(sel).getDay()];
  $("btn-today").classList.toggle("hidden", isT);
  $("hero-badge").classList.toggle("hidden", total < g);
  const diff = g - total;
  $("hero-line").textContent = !list.length ? "Nothing logged yet. Add one quick block to start."
    : diff > 0 ? `${Math.round((total / g) * 100)}% of goal · ${fmt(diff)} to go` : `Goal done · ${fmt(-diff)} above target`;
  $("pill-streak").textContent = `${streak()}d streak`;
  $("pill-done").textContent = `${done}/${list.length} done`;
  const totals = {}; list.forEach((e) => (totals[e.category] = (totals[e.category] || 0) + e.duration));
  const top = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
  if (top) { $("pill-top-dot").style.background = cv(CAT[top[0]]); $("pill-top").textContent = `${top[0]} · ${fmt(top[1])}`; }
  else { $("pill-top-dot").style.background = "var(--line)"; $("pill-top").textContent = "No top yet"; }

  const r = 50, C = 2 * Math.PI * r, scale = Math.max(g, total, 1), active = CATS.filter((c) => totals[c.id]);
  let svg = `<circle cx="60" cy="60" r="${r}" fill="none" style="stroke:var(--recess)" stroke-width="12"/>`, off = 0;
  active.forEach((c) => {
    const raw = (totals[c.id] / scale) * C, len = active.length > 1 ? Math.max(2, raw - 3) : raw;
    svg += `<circle class="seg" data-c="${c.id}" data-m="${totals[c.id]}" cx="60" cy="60" r="${r}" fill="none" style="stroke:${cv(c)}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${len} ${C}" stroke-dashoffset="${-off}"/>`;
    off += raw;
  });
  $("ring").innerHTML = svg;
  const reset = () => { $("ring-v").textContent = fmt(total); $("ring-l").textContent = `of ${fmt(g)}`; };
  reset();
  $("ring").querySelectorAll(".seg").forEach((el) => {
    el.onpointerenter = () => { $("ring-v").textContent = fmt(+el.dataset.m); $("ring-l").textContent = el.dataset.c; };
    el.onpointerleave = reset;
  });

  // week ribbon
  let days = []; const end = sel > t ? sel : t;
  for (let i = -6; i <= 0; i++) days.push(shift(end, i));
  if (!days.includes(sel)) { days = []; for (let i = -3; i <= 3; i++) days.push(shift(sel, i)); }
  $("ribbon").innerHTML = days.map((d) => {
    const m = minsOn(d), p = Math.min(100, Math.round((m / g) * 100)), dt = pd(d);
    return `<button class="day${d === sel ? " on" : ""}${d === t ? " today" : ""}" data-d="${d}" aria-label="${longDate(d)}">
      <span>${WD[dt.getDay()][0]}</span><b class="num">${dt.getDate()}</b>
      <span class="bar"><i style="width:${p}%;background:${m >= g ? "var(--ok)" : "var(--primary)"}"></i></span></button>`;
  }).join("");
  $("ribbon").querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => go(b.dataset.d)));
}

/* ---------- today: timer (time-based, survives locking) ---------- */
function elapsed() { const t = state.timer; if (!t) return 0; return t.accum + (t.paused ? 0 : Date.now() - t.since); }
function clock(ms) { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${pad(h)}:${pad(m)}:${pad(x)}` : `${pad(m)}:${pad(x)}`; }
function renderTimer() {
  const t = state.timer, run = !!t;
  $("t-idle").classList.toggle("hidden", run); $("t-active").classList.toggle("hidden", !run); $("t-note").classList.toggle("hidden", !run);
  $("t-clock").textContent = clock(elapsed());
  $("t-pause").textContent = t && t.paused ? "Resume" : "Pause";
  const dot = $("t-dot"); dot.style.background = !run ? "var(--muted)" : t.paused ? "var(--warn)" : "var(--err)";
  dot.style.opacity = run ? "1" : ".5"; dot.classList.toggle("pulse", run && !t.paused);
  $("t-cat").value = state.timerCat; $("t-cat-text").textContent = state.timerCat;
}
setInterval(() => { if (state.timer && !state.timer.paused && tab === "today") $("t-clock").textContent = clock(elapsed()); }, 500);

/* ---------- today: composer, filters, list ---------- */
function renderQuickCats() {
  $("q-cats").innerHTML = CATS.map((c) => {
    const on = qcat === c.id;
    return `<button type="button" class="chip${on ? " on" : ""}" data-q="${c.id}" style="${on ? `background:${tint(c, 18)};box-shadow:inset 0 1px 3px rgba(0,0,0,.12)` : ""}"><span style="color:${cv(c)};display:flex">${c.icon}</span>${c.id}</button>`;
  }).join("");
  $("q-cats").querySelectorAll("[data-q]").forEach((b) => (b.onclick = () => { qcat = b.dataset.q; renderQuickCats(); }));
}
function renderFilters() {
  const list = forDate(sel), counts = { All: list.length };
  list.forEach((e) => (counts[e.category] = (counts[e.category] || 0) + 1));
  if (filter !== "All" && !counts[filter]) filter = "All";
  const items = [{ id: "All" }, ...CATS.filter((c) => counts[c.id])];
  $("filters").innerHTML = items.map((it) => `<button class="chip${filter === it.id ? " on" : ""}" data-f="${it.id}">${it.cv ? `<span class="cdot" style="background:${cv(it)}"></span>` : ""}${it.id} <span class="muted num">${counts[it.id] || 0}</span></button>`).join("");
  $("filters").querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => { filter = b.dataset.f; renderFilters(); renderList(); }));
  $("filters").classList.toggle("hidden", list.length === 0);
  const y = forDate(shift(sel, -1));
  $("btn-repeat").disabled = y.length === 0;
  $("btn-repeat").style.opacity = y.length ? "" : ".45";
}
function energyDots(e) {
  const lv = e === "high" ? 3 : e === "low" ? 1 : 2, col = lv === 3 ? "var(--ok)" : lv === 2 ? "var(--primary)" : "var(--warn)";
  return `<span class="edots" title="${lv === 3 ? "High" : lv === 1 ? "Low" : "Steady"} energy">${[1, 2, 3].map((i) => `<i style="background:${i <= lv ? col : "var(--line)"}"></i>`).join("")}</span>`;
}
function renderList() {
  const all = forDate(sel), q = query.trim().toLowerCase();
  let rows = all.filter((e) => (filter === "All" || e.category === filter) && (!q || `${e.title} ${e.note} ${e.category}`.toLowerCase().includes(q)));
  rows.sort((a, b) => {
    if (sort === "duration") return b.duration - a.duration;
    if (sort === "recent") return b.createdAt - a.createdAt;
    if (a.start && b.start) return a.start.localeCompare(b.start);
    if (a.start) return -1; if (b.start) return 1; return a.createdAt - b.createdAt;
  });
  const list = $("list");
  $("empty").classList.toggle("hidden", rows.length > 0);
  $("swipe-hint").classList.toggle("hidden", rows.length === 0);
  if (!rows.length) {
    list.innerHTML = "";
    $("empty-t").textContent = all.length ? "No matching activities" : "Your timeline is open";
    $("empty-s").textContent = all.length ? "Clear the search or pick another category." : "Add an activity above, tap a template, or repeat yesterday.";
  } else {
    list.innerHTML = rows.map((e, i) => {
      const c = CAT[e.category];
      const range = e.start ? `${t12(e.start)} – ${t12(addMin(e.start, e.duration))}` : "Flexible time";
      return `<div class="swipe rise" data-id="${esc(e.id)}" style="animation-delay:${Math.min(i * 35, 210)}ms">
        <div class="under"></div>
        <div class="entry${e.done ? " edone" : ""}">
          <button class="check${e.done ? " done pop" : ""}" data-act="toggle" aria-label="${e.done ? "Mark not done" : "Mark done"}" style="${e.done ? `background:${cv(c)}` : ""}">${e.done ? ICON_CHECK : ""}</button>
          <div class="grow">
            <div class="etitle">${esc(e.title)}</div>
            <div class="emeta"><span class="ctag" style="background:${tint(c, 15)};color:var(--fg)"><span style="color:${cv(c)};display:flex;transform:scale(.8)">${c.icon}</span>${c.id}</span><span class="num">${range}</span>${energyDots(e.energy)}</div>
            ${e.note ? `<p class="enote">${esc(e.note)}</p>` : ""}
          </div>
          <div class="eside"><span class="dur recess num">${fmt(e.duration)}</span>
            <div class="ebtns"><button class="ebtn" data-act="edit" aria-label="Edit">${ICON_EDIT}</button><button class="ebtn" data-act="del" aria-label="Delete">${ICON_DEL}</button></div></div>
        </div></div>`;
    }).join("");
    list.querySelectorAll(".swipe").forEach(bindRow);
  }
  const shown = sum(rows), total = sum(all), diff = goal() - total;
  $("foot-l").textContent = `${rows.length} ${rows.length === 1 ? "entry" : "entries"} · ${fmt(shown)}`;
  $("foot-r").textContent = all.length ? (diff > 0 ? `${fmt(diff)} left for goal` : `Goal beaten by ${fmt(-diff)}`) : "";
  $("foot-r").style.color = diff <= 0 ? "var(--ok)" : "";
}
function bindRow(wrap) {
  const id = wrap.dataset.id, card = wrap.querySelector(".entry"), under = wrap.querySelector(".under");
  const item = state.entries.find((x) => x.id === id);
  let x0 = 0, y0 = 0, dx = 0, mode = 0, pid = null, swiped = false;
  const paint = () => {
    const a = Math.min(1, Math.abs(dx) / 70);
    if (dx > 0) { under.style.background = "linear-gradient(90deg,var(--ok),color-mix(in srgb,var(--ok) 30%,transparent))"; under.style.justifyContent = "flex-start"; under.textContent = item && item.done ? "Not done" : "Done ✓"; }
    else { under.style.background = "linear-gradient(270deg,var(--err),color-mix(in srgb,var(--err) 30%,transparent))"; under.style.justifyContent = "flex-end"; under.textContent = "Delete"; }
    under.style.opacity = dx ? a : 0;
  };
  card.addEventListener("pointerdown", (e) => { if (e.button) return; x0 = e.clientX; y0 = e.clientY; dx = 0; mode = 0; pid = e.pointerId; swiped = false; });
  card.addEventListener("pointermove", (e) => {
    if (e.pointerId !== pid) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (mode === 0) {
      if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my) * 1.3) { mode = 1; try { card.setPointerCapture(pid); } catch (er) {} card.classList.add("drag"); }
      else if (Math.abs(my) > 10) mode = -1;
    }
    if (mode === 1) { dx = Math.max(-150, Math.min(150, mx)); card.style.transform = `translateX(${dx}px)`; paint(); }
  });
  const end = (e) => {
    if (e.pointerId !== pid) return; pid = null;
    if (mode === 1) {
      swiped = true; card.classList.remove("drag");
      if (dx > 80) { card.style.transform = ""; under.style.opacity = 0; setTimeout(() => toggleDone(id), 120); }
      else if (dx < -80) { card.style.transform = "translateX(-110%)"; setTimeout(() => delEntry(id), 170); }
      else { card.style.transform = ""; under.style.opacity = 0; }
      setTimeout(() => (swiped = false), 60);
    }
    mode = 0;
  };
  card.addEventListener("pointerup", end); card.addEventListener("pointercancel", end);
  card.addEventListener("click", (e) => {
    if (swiped) { e.preventDefault(); e.stopPropagation(); return; }
    const b = e.target.closest("[data-act]"); if (!b) return;
    if (b.dataset.act === "toggle") toggleDone(id);
    else if (b.dataset.act === "edit") openSheet(id);
    else if (b.dataset.act === "del") delEntry(id);
  });
}
function toggleDone(id) { const e = state.entries.find((x) => x.id === id); if (!e) return; e.done = !e.done; save(); renderToday(); }
function delEntry(id) {
  const i = state.entries.findIndex((x) => x.id === id); if (i < 0) return;
  const [rm] = state.entries.splice(i, 1); save(); renderToday();
  toast(`Deleted "${rm.title}"`, () => { state.entries.splice(Math.min(i, state.entries.length), 0, rm); save(); renderAll(); });
}

/* ---------- today: rail ---------- */
function renderRail() {
  const list = forDate(sel), total = sum(list), totals = {};
  list.forEach((e) => (totals[e.category] = (totals[e.category] || 0) + e.duration));
  $("bal-total").textContent = fmt(total);
  $("bal").innerHTML = CATS.map((c) => {
    const m = totals[c.id] || 0, cg = state.categoryGoals[c.id] || 0, den = cg > 0 ? cg : Math.max(total, 60), p = Math.min(100, Math.round((m / den) * 100));
    return `<div><div class="row between" style="font-size:12.5px;margin-bottom:5px"><span class="row" style="gap:6px;font-weight:650"><span class="cdot" style="background:${cv(c)}"></span>${c.id}</span><span class="muted num">${cg > 0 ? `${fmt(m)} / ${fmt(cg)}` : fmt(m)}</span></div>
      <div class="track"><div class="fill" style="width:${p}%;background:${cv(c)}"></div></div></div>`;
  }).join("");

  $("tpls").innerHTML = state.templates.length ? state.templates.map((t) => {
    const c = CAT[t.category];
    return `<button class="tpl" data-t="${esc(t.id)}"><span class="cic" style="background:${tint(c, 18)};color:${cv(c)}">${c.icon}</span><span style="min-width:0"><span class="t" style="display:block">${esc(t.title)}</span><span class="d num">${fmt(t.duration)}</span></span></button>`;
  }).join("") : `<p class="muted" style="font-size:13px;grid-column:1/-1">No templates. Tap Edit to add one.</p>`;
  $("tpls").querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => {
    const t = state.templates.find((x) => x.id === b.dataset.t); if (!t) return;
    const e = { id: uid(), date: sel, title: t.title, category: t.category, start: nowT(), duration: t.duration, done: true, energy: "steady", note: "", createdAt: Date.now() };
    state.entries.push(e); save(); renderToday();
    toast(`Logged "${t.title}"`, () => { state.entries = state.entries.filter((x) => x.id !== e.id); save(); renderAll(); });
  }));

  const g = goal(), days = [];
  for (let i = -6; i <= 0; i++) { const d = shift(sel, i); days.push({ d, m: minsOn(d) }); }
  const mx = Math.max(g, 60, ...days.map((x) => x.m));
  $("rhythm").innerHTML = days.map((x) => {
    const h = Math.max(x.m ? 10 : 4, Math.round((x.m / mx) * 78)), on = x.d === sel;
    const col = on ? "linear-gradient(180deg,#38bdf8,var(--primary))" : x.m >= g ? "var(--ok)" : "color-mix(in srgb,var(--c-focus) 40%,transparent)";
    return `<button data-d="${x.d}" aria-label="${longDate(x.d)} ${fmt(x.m)}"><span class="rb" style="height:${h}px;background:${col}"></span><span style="${on ? "font-weight:800;color:var(--fg)" : ""}">${WD[pd(x.d).getDay()][0]}</span></button>`;
  }).join("");
  $("rhythm").querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => go(b.dataset.d)));
}

/* ---------- insights (everything counts back from the selected day) ---------- */
function renderInsights() {
  const g = goal(), days = [];
  for (let i = -6; i <= 0; i++) { const d = shift(sel, i), en = forDate(d); days.push({ d, en, m: sum(en) }); }
  const wk = days.flatMap((x) => x.en), total = sum(wk), done = wk.filter((e) => e.done).length;
  let prev = 0; for (let i = -13; i <= -7; i++) prev += minsOn(shift(sel, i));
  let best = 0, bestD = "", hits = 0;
  for (let i = -27; i <= 0; i++) { const d = shift(sel, i), m = minsOn(d); if (m > best) { best = m; bestD = d; } if (m >= g) hits++; }
  const wBest = days.reduce((a, b) => (b.m > a.m ? b : a), days[0]);

  $("ti-total").textContent = fmt(total); $("ti-avg").textContent = `Avg ${fmt(total / 7)} / day`;
  $("ti-streak").textContent = `${streak()}d`; $("ti-hits").textContent = `${hits} goal ${hits === 1 ? "day" : "days"} (28d)`;
  $("ti-comp").textContent = wk.length ? `${Math.round((done / wk.length) * 100)}%` : "0%"; $("ti-comp-s").textContent = `${done} of ${wk.length} done`;
  $("ti-best").textContent = fmt(best); $("ti-best-d").textContent = bestD ? shortDate(bestD) : "—";

  const range = `${shortDate(days[0].d)} – ${shortDate(sel)}`;
  if (!total) $("sum-line").innerHTML = `<span class="muted">${esc(range)}</span><br>Nothing logged in these 7 days yet.`;
  else {
    const ch = prev >= 120 ? Math.round(((total - prev) / prev) * 100) : null;
    const chTxt = ch == null ? "" : ` · <span class="${ch >= 0 ? "up" : "down"}">${ch >= 0 ? "▲" : "▼"} ${Math.abs(ch)}%</span> vs previous 7 days`;
    $("sum-line").innerHTML = `<span class="muted">${esc(range)}</span><br><b>${fmt(total)}</b> logged · best day <b>${WD[pd(wBest.d).getDay()]}</b> (${fmt(wBest.m)})${chTxt}`;
  }

  // trend chart
  const W = 340, H = 200, pL = 34, pR = 8, pT = 20, pB = 30, pw = W - pL - pR, ph = H - pT - pB;
  const max = Math.max(g * 1.15, 60, ...days.map((x) => x.m)), slot = pw / 7, bw = Math.min(30, slot * 0.6), y = (v) => pT + ph - (v / max) * ph;
  let s = `<defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#0ea5a4"/></linearGradient></defs>`;
  [0, 0.5, 1].forEach((f) => { const v = Math.round((max * f) / 30) * 30, yy = y(v); if (yy < pT - 4) return;
    s += `<line x1="${pL}" y1="${yy}" x2="${W - pR}" y2="${yy}" style="stroke:var(--line)"/><text x="${pL - 6}" y="${yy + 4}" text-anchor="end" font-size="11" style="fill:var(--muted)">${Math.round((v / 60) * 10) / 10}h</text>`; });
  s += `<line x1="${pL}" y1="${y(g)}" x2="${W - pR}" y2="${y(g)}" style="stroke:var(--primary)" stroke-width="1.3" stroke-dasharray="5 4" opacity=".8"/>`;
  days.forEach((x, i) => {
    const cx = pL + slot * i + slot / 2, bh = x.m ? Math.max(6, (x.m / max) * ph) : 0, by = pT + ph - bh, on = x.d === sel;
    const fill = on ? "url(#bg1)" : x.m >= g ? "var(--ok)" : "color-mix(in srgb,var(--c-focus) 45%,transparent)";
    s += `<g data-d="${x.d}" data-h="${WD[pd(x.d).getDay()]} ${pd(x.d).getDate()} · ${fmt(x.m)}" style="cursor:pointer">
      <rect x="${cx - slot / 2}" y="0" width="${slot}" height="${H}" fill="transparent"/>
      <rect x="${cx - bw / 2}" y="${by}" width="${bw}" height="${bh}" rx="${Math.min(10, bw / 2)}" style="fill:${fill}"/>
      ${x.m ? `<text x="${cx}" y="${Math.max(12, by - 5)}" text-anchor="middle" font-size="10.5" font-weight="${on ? 800 : 600}" paint-order="stroke" stroke-width="4" stroke-linejoin="round" style="fill:${on ? "var(--fg)" : "var(--muted)"};stroke:var(--bg)">${fmt(x.m)}</text>` : ""}
      <text x="${cx}" y="${H - 9}" text-anchor="middle" font-size="11.5" font-weight="${on ? 800 : 600}" style="fill:${on ? "var(--fg)" : "var(--muted)"}">${WD[pd(x.d).getDay()]}</text></g>`;
  });
  $("trend").innerHTML = s; $("trend-read").textContent = `Goal ${fmt(g)}`;
  $("trend").querySelectorAll("[data-d]").forEach((el) => {
    el.onpointerenter = () => ($("trend-read").textContent = el.dataset.h);
    el.onpointerleave = () => ($("trend-read").textContent = `Goal ${fmt(g)}`);
    el.onclick = () => { sel = el.dataset.d; switchTab("today"); };
  });

  // donut
  const sc = scope === "day" ? forDate(sel) : wk, st = sum(sc);
  const by = CATS.map((c) => ({ c, m: sum(sc.filter((e) => e.category === c.id)) })).filter((x) => x.m).sort((a, b) => b.m - a.m);
  const r = 38, C = 2 * Math.PI * r; let off = 0, d = `<circle cx="50" cy="50" r="${r}" fill="none" style="stroke:var(--recess)" stroke-width="14"/>`;
  by.forEach((x) => { const raw = (x.m / Math.max(st, 1)) * C, len = by.length > 1 ? Math.max(2, raw - 2) : raw;
    d += `<circle class="seg" cx="50" cy="50" r="${r}" fill="none" style="stroke:${cv(x.c)}" stroke-width="14" stroke-dasharray="${len} ${C}" stroke-dashoffset="${-off}"/>`; off += raw; });
  $("donut").innerHTML = d;
  $("mix").innerHTML = by.length ? by.map((x) => `<div class="row between" style="font-size:13px"><span class="row" style="gap:7px;font-weight:650"><span class="cdot" style="background:${cv(x.c)};width:10px;height:10px"></span>${x.c.id}</span><span class="num"><span class="muted">${fmt(x.m)}</span> <b>${Math.round((x.m / st) * 100)}%</b></span></div>`).join("")
    : `<p class="muted" style="font-size:13px">No entries ${scope === "day" ? "on this day" : "in these 7 days"}.</p>`;

  // heatmap: 4 weeks ending with the week of the selected day
  const t = today(), endD = shift(sel, 6 - pd(sel).getDay()), startD = shift(endD, -27);
  let h = WD.map((w) => `<span class="wd">${w[0]}</span>`).join("");
  for (let i = 0; i < 28; i++) {
    const dd = shift(startD, i), m = minsOn(dd), ratio = m / g;
    let bg = "var(--recess)", fg = "var(--muted)";
    if (ratio > 0 && ratio < 0.4) { bg = "color-mix(in srgb,var(--primary) 28%,transparent)"; fg = "var(--fg)"; }
    else if (ratio >= 0.4 && ratio < 0.8) { bg = "color-mix(in srgb,var(--primary) 60%,transparent)"; fg = "var(--fg)"; }
    else if (ratio >= 0.8) { bg = "var(--primary)"; fg = "#fff"; }
    const on = dd === sel;
    h += `<button class="hc num" data-d="${dd}" aria-label="${longDate(dd)} ${fmt(m)}" style="background:${bg};color:${fg};${dd > t ? "opacity:.35;" : ""}${on ? "outline:2px solid var(--fg);outline-offset:2px;" : ""}">${pd(dd).getDate()}${m ? `<small>${Math.round((m / 60) * 10) / 10}h</small>` : ""}</button>`;
  }
  $("heat").innerHTML = h;
  $("heat").querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => { sel = b.dataset.d; switchTab("today"); }));

  // energy
  const lv = [{ id: "high", l: "High energy", c: "var(--ok)" }, { id: "steady", l: "Steady", c: "var(--primary)" }, { id: "low", l: "Low / recharge", c: "var(--warn)" }];
  const et = { high: 0, steady: 0, low: 0 }; wk.forEach((e) => (et[e.energy] += e.duration));
  const es = Math.max(1, et.high + et.steady + et.low);
  $("energy").innerHTML = lv.map((x) => { const p = wk.length ? Math.round((et[x.id] / es) * 100) : 0;
    return `<div><div class="row between" style="font-size:12.5px;margin-bottom:5px"><b>${x.l}</b><span class="muted num">${fmt(et[x.id])} (${p}%)</span></div><div class="track" style="height:9px"><div class="fill" style="width:${p}%;background:${x.c}"></div></div></div>`; }).join("");
  $("energy-ins").textContent = wk.length ? `${Math.round((et.high / es) * 100)}% of these 7 days was high-energy time.` : "Tag activities with an energy level to see your pattern.";
}

/* ---------- goals ---------- */
function renderGoals() {
  const g = goal(); $("goal").value = g; $("goal-read").textContent = `${fmt(g)} (${g} min)`;
  $("cat-goals").innerHTML = CATS.map((c) => `<label class="trow"><span class="cic" style="background:${tint(c, 18)};color:${cv(c)}">${c.icon}</span><span class="grow" style="font-weight:650;font-size:14px">${c.id}</span>
    <input class="field mini num" type="number" inputmode="numeric" min="0" max="720" step="15" value="${state.categoryGoals[c.id] || 0}" data-cg="${c.id}" aria-label="${c.id} goal minutes"></label>`).join("");
  $("cat-goals").querySelectorAll("[data-cg]").forEach((inp) => (inp.onchange = () => {
    const v = Math.max(0, Math.min(720, Math.round(Number(inp.value)) || 0)); inp.value = v;
    state.categoryGoals[inp.dataset.cg] = v; save(); toast(`${inp.dataset.cg} goal set to ${v ? fmt(v) : "flexible"}`);
  }));
  renderTplList();
  setSeg($("theme-seg"), state.theme, false);
  const days = new Set(state.entries.map((e) => e.date)).size;
  $("stats").textContent = `${state.entries.length} activities across ${days} ${days === 1 ? "day" : "days"} · ${fmt(sum(state.entries))} total`;
}
function renderTplList() {
  const n = state.templates.length;
  $("tpl-list").innerHTML = n ? state.templates.map((t, i) => { const c = CAT[t.category];
    return `<div class="trow" data-t="${esc(t.id)}"><span class="cic" style="background:${tint(c, 18)};color:${cv(c)}">${c.icon}</span>
      <span class="grow"><span style="display:block;font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t.title)}</span><span class="muted num" style="font-size:12px">${c.id} · ${fmt(t.duration)}</span></span>
      <button class="ebtn" data-a="up" aria-label="Move up" ${i === 0 ? 'disabled style="opacity:.3"' : ""}>${ICON_UP}</button>
      <button class="ebtn" data-a="down" aria-label="Move down" ${i === n - 1 ? 'disabled style="opacity:.3"' : ""}>${ICON_DOWN}</button>
      <button class="ebtn" data-a="edit" aria-label="Edit">${ICON_EDIT}</button><button class="ebtn" data-a="del" aria-label="Delete">${ICON_DEL}</button></div>`; }).join("")
    : `<p class="muted" style="font-size:13px">No templates yet.</p>`;
  $("tpl-list").querySelectorAll("[data-t]").forEach((row) => row.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => {
    const i = state.templates.findIndex((x) => x.id === row.dataset.t); if (i < 0) return; const a = b.dataset.a;
    if (a === "up" && i > 0) [state.templates[i - 1], state.templates[i]] = [state.templates[i], state.templates[i - 1]];
    else if (a === "down" && i < state.templates.length - 1) [state.templates[i + 1], state.templates[i]] = [state.templates[i], state.templates[i + 1]];
    else if (a === "edit") return openTpl(row.dataset.t);
    else if (a === "del") { const [rm] = state.templates.splice(i, 1); save(); renderTplList(); return toast(`Removed "${rm.title}"`, () => { state.templates.splice(i, 0, rm); save(); renderTplList(); }); }
    save(); renderTplList();
  })));
}

/* ---------- render + navigation ---------- */
function renderToday() { renderHero(); renderTimer(); renderQuickCats(); renderFilters(); renderList(); renderRail(); }
function renderAll() { renderHeader(); if (tab === "today") renderToday(); else if (tab === "insights") renderInsights(); else renderGoals(); }
function go(d) { sel = d; renderAll(); }
function switchTab(t) {
  const changed = t !== tab; tab = t;
  ["today", "insights", "goals"].forEach((x) => $("view-" + x).classList.toggle("hidden", x !== t));
  setSeg($("nav"), t, changed);
  renderAll();
  if (t === "insights") setSeg($("mix-seg"), scope, false);
  if (changed) window.scrollTo(0, 0);
}

/* ---------- sheets ---------- */
function setEnergy(v) { mEnergy = v; $("s-energy").querySelectorAll("[data-e]").forEach((b) => b.classList.toggle("on", b.dataset.e === v)); }
function setDone(v) { mDone = v; $("s-sw").classList.toggle("on", v); }
function openSheet(id, pre) {
  $("s-err").classList.add("hidden");
  const e = id ? state.entries.find((x) => x.id === id) : null;
  if (id && !e) return;
  const p = e || Object.assign({ title: "", category: qcat, date: sel, start: nowT(), duration: 30, note: "", energy: "steady", done: true }, pre || {});
  $("s-title").textContent = e ? "Edit activity" : "Log activity";
  $("s-id").value = e ? e.id : ""; $("s-name").value = p.title; $("s-cat").value = p.category; $("s-date").value = p.date;
  $("s-start").value = p.start || ""; $("s-dur").value = p.duration; $("s-note").value = p.note || "";
  setEnergy(p.energy || "steady"); setDone(p.done !== false); $("s-del").classList.toggle("hidden", !e);
  $("sheet").classList.remove("hidden"); document.body.style.overflow = "hidden";
}
function closeSheet() { $("sheet").classList.add("hidden"); document.body.style.overflow = ""; }
function openTpl(id) {
  $("ts-err").classList.add("hidden");
  const t = id ? state.templates.find((x) => x.id === id) : null;
  $("ts-title").textContent = t ? "Edit template" : "New template";
  $("ts-id").value = t ? t.id : ""; $("ts-name").value = t ? t.title : ""; $("ts-cat").value = t ? t.category : "Focus"; $("ts-dur").value = t ? t.duration : 30;
  $("tsheet").classList.remove("hidden"); document.body.style.overflow = "hidden";
}
function closeTpl() { $("tsheet").classList.add("hidden"); document.body.style.overflow = ""; }

/* ---------- files ---------- */
function download(name, content, mime) {
  const url = URL.createObjectURL(new Blob([content], { type: mime })), a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
}
let confirmAct = null;
function askConfirm(text, fn) { $("confirm-t").textContent = text; confirmAct = fn; $("confirm").classList.remove("hidden"); }

/* ---------- PWA install + offline service worker ---------- */
function isStandalone() {
  return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
}
function setupPWA() {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    $("btn-install").classList.remove("hidden");
  });
  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    $("btn-install").classList.add("hidden");
    $("pwa-status").textContent = "Installed on this device · works offline.";
    toast("Daylog installed!");
  });
  $("btn-install").onclick = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    $("btn-install").classList.add("hidden");
  };

  if ("serviceWorker" in navigator) {
    const ok = window.isSecureContext || location.hostname === "localhost" || location.hostname === "127.0.0.1";
    if (!ok) return;
    navigator.serviceWorker.register("./sw.js").then((reg) => {
      $("pwa-status").textContent = isStandalone()
        ? "Installed app · offline mode ready."
        : "Offline mode ready. To install: Safari → Share → Add to Home Screen.";
      reg.addEventListener("updatefound", () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener("statechange", () => {
          if (nw.state === "installed" && navigator.serviceWorker.controller) {
            toast("Update ready", () => location.reload());
          }
        });
      });
    }).catch(() => {});
  }
}

/* ---------- manifest shortcuts ---------- */
function handleLaunchParams() {
  const params = new URLSearchParams(window.location.search);
  if (params.get("tab") === "insights") switchTab("insights");
  if (params.get("action") === "new") setTimeout(() => openSheet(null), 120);
  if (params.get("action") === "timer" && !state.timer) $("t-start").click();
}

/* ---------- wire up ---------- */
const catOpts = CATS.map((c) => `<option value="${c.id}">${c.id}</option>`).join("");
$("s-cat").innerHTML = catOpts; $("ts-cat").innerHTML = catOpts; $("t-cat").innerHTML = catOpts;
$("q-start").value = nowT();

$("date-picker").onchange = (e) => { if (e.target.value) go(e.target.value); };
$("prev-day").onclick = () => go(shift(sel, -1));
$("next-day").onclick = () => go(shift(sel, 1));
$("btn-today").onclick = () => go(today());
$("btn-add").onclick = () => openSheet(null);
$("see-ins").onclick = () => switchTab("insights");
$("edit-tpls").onclick = () => switchTab("goals");
$("nav").querySelectorAll("[data-tab]").forEach((b) => (b.onclick = () => switchTab(b.dataset.tab)));

$("quick").onsubmit = (e) => {
  e.preventDefault(); const title = $("q-title").value.trim().slice(0, 120);
  if (!title) { $("q-title").focus(); return; }
  const en = { id: uid(), date: sel, title, category: qcat, start: $("q-start").value || "", duration: Math.max(1, Math.min(1440, Math.round(Number($("q-dur").value)) || 30)), done: true, energy: "steady", note: "", createdAt: Date.now() };
  state.entries.push(en); save(); $("q-title").value = ""; $("q-title").blur();
  if (en.start) $("q-start").value = addMin(en.start, en.duration);
  renderToday(); toast(`Logged "${en.title}" (${fmt(en.duration)})`);
};
document.querySelectorAll("[data-qd]").forEach((b) => (b.onclick = () => { $("q-dur").value = b.dataset.qd; document.querySelectorAll("[data-qd]").forEach((x) => x.classList.toggle("on", x === b)); }));
$("q-dur").oninput = () => document.querySelectorAll("[data-qd]").forEach((x) => x.classList.toggle("on", x.dataset.qd === $("q-dur").value));
$("q-more").onclick = () => openSheet(null, { title: $("q-title").value.trim(), category: qcat, duration: Math.round(Number($("q-dur").value)) || 30, start: $("q-start").value });
$("search").oninput = (e) => { query = e.target.value; renderList(); };
$("sort").onchange = (e) => { sort = e.target.value; $("sort-text").textContent = e.target.selectedOptions[0].textContent; renderList(); };

$("btn-repeat").onclick = () => {
  const y = forDate(shift(sel, -1)); if (!y.length) return;
  const now = Date.now(), added = y.map((e, i) => ({ ...e, id: uid(), date: sel, done: false, createdAt: now + i }));
  state.entries.push(...added); save(); renderToday();
  const ids = new Set(added.map((a) => a.id));
  toast(`Copied ${added.length} from yesterday (not done yet)`, () => { state.entries = state.entries.filter((x) => !ids.has(x.id)); save(); renderAll(); });
};

// timer
$("t-cat").onchange = (e) => { state.timerCat = e.target.value; save(); renderTimer(); };
$("t-start").onclick = () => { const n = Date.now(); state.timer = { running: true, paused: false, accum: 0, since: n, first: n }; save(); renderTimer(); };
$("t-pause").onclick = () => {
  const t = state.timer; if (!t) return; const n = Date.now();
  if (t.paused) { t.paused = false; t.since = n; } else { t.accum += n - t.since; t.paused = true; }
  save(); renderTimer();
};
$("t-stop").onclick = () => {
  const t = state.timer; if (!t) return;
  const mins = Math.max(1, Math.round(elapsed() / 60000)), first = t.first, cat = state.timerCat;
  state.timer = null; save(); renderTimer();
  openSheet(null, { title: `${cat} session`, category: cat, date: ds(new Date(first)), start: timeOf(first), duration: mins });
};
document.addEventListener("visibilitychange", () => { if (!document.hidden) { setSeg($("nav"), tab, false); renderHeader(); if (tab === "today") renderTimer(); } });

// activity sheet
$("s-x").onclick = closeSheet; $("s-cancel").onclick = closeSheet;
$("sheet").onclick = (e) => { if (e.target === $("sheet")) closeSheet(); };
$("s-energy").querySelectorAll("[data-e]").forEach((b) => (b.onclick = () => setEnergy(b.dataset.e)));
$("s-done").onclick = () => setDone(!mDone);
$("s-del").onclick = () => { const id = $("s-id").value; closeSheet(); delEntry(id); };
$("s-form").onsubmit = (e) => {
  e.preventDefault(); const id = $("s-id").value;
  const raw = { id: id || uid(), title: $("s-name").value, category: $("s-cat").value, date: $("s-date").value || sel, start: $("s-start").value, duration: $("s-dur").value, energy: mEnergy, note: $("s-note").value.trim(), done: mDone, createdAt: Date.now() };
  const ex = id ? state.entries.find((x) => x.id === id) : null; if (ex) raw.createdAt = ex.createdAt;
  const c = cleanEntry(raw, new Set());
  if (!c) { $("s-err").classList.remove("hidden"); $("s-name").focus(); return; }
  if (ex) { c.id = ex.id; Object.assign(ex, c); toast("Activity updated"); }
  else { state.entries.push(c); sel = c.date; toast("Activity logged"); }
  save(); closeSheet(); renderAll();
};

// template sheet
$("tpl-add").onclick = () => openTpl(null);
$("ts-cancel").onclick = closeTpl;
$("tsheet").onclick = (e) => { if (e.target === $("tsheet")) closeTpl(); };
$("t-form").onsubmit = (e) => {
  e.preventDefault(); const name = $("ts-name").value.trim().slice(0, 60);
  if (!name) { $("ts-err").classList.remove("hidden"); $("ts-name").focus(); return; }
  const d = Math.max(1, Math.min(1440, Math.round(Number($("ts-dur").value)) || 30)), id = $("ts-id").value;
  const t = id ? state.templates.find((x) => x.id === id) : null;
  if (t) Object.assign(t, { title: name, category: $("ts-cat").value, duration: d });
  else state.templates.push({ id: uid(), title: name, category: $("ts-cat").value, duration: d });
  save(); closeTpl(); renderTplList(); toast(t ? "Template updated" : "Template added");
};

// insights + goals controls
$("mix-seg").querySelectorAll("button").forEach((b) => (b.onclick = () => { scope = b.dataset.v; setSeg($("mix-seg"), scope, true); renderInsights(); }));
$("theme-seg").querySelectorAll("button").forEach((b) => (b.onclick = () => { state.theme = b.dataset.v; save(); applyTheme(); setSeg($("theme-seg"), state.theme, true); }));
$("goal").oninput = (e) => { state.dailyGoal = clampGoal(e.target.value); $("goal-read").textContent = `${fmt(state.dailyGoal)} (${state.dailyGoal} min)`; save(); };

$("exp-csv").onclick = () => {
  const head = ["date", "start", "title", "category", "duration_min", "completed", "energy", "note"];
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = state.entries.slice().sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start))
    .map((e) => [e.date, e.start, e.title, e.category, e.duration, e.done ? "yes" : "no", e.energy, e.note].map(q).join(","));
  download(`daylog-${today()}.csv`, "\uFEFF" + [head.join(","), ...rows].join("\n"), "text/csv;charset=utf-8"); toast("CSV exported");
};
$("exp-json").onclick = () => {
  const { timer, ...rest } = state;
  download(`daylog-backup-${today()}.json`, JSON.stringify(rest, null, 2), "application/json"); toast("Backup exported");
};
$("imp").onchange = (e) => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  if (f.size > 5 * 1024 * 1024) { toast("File too large"); e.target.value = ""; return; }
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const p = JSON.parse(String(rd.result)); if (!p || !Array.isArray(p.entries)) throw 0;
      const { out, skipped } = cleanEntries(p.entries); const before = state;
      state = Object.assign(fresh(), {
        entries: out, dailyGoal: p.dailyGoal != null ? clampGoal(p.dailyGoal) : before.dailyGoal,
        categoryGoals: p.categoryGoals ? cleanGoals(p.categoryGoals) : before.categoryGoals,
        templates: Array.isArray(p.templates) ? cleanTpls(p.templates) : before.templates,
        theme: before.theme, timer: before.timer, timerCat: before.timerCat
      });
      save(); renderAll();
      toast(`Imported ${out.length}${skipped ? `, skipped ${skipped} bad` : ""}`, () => { state = before; save(); renderAll(); });
    } catch (er) { toast("That file is not a Daylog backup"); }
    e.target.value = "";
  };
  rd.readAsText(f);
};
$("sample").onclick = () => {
  const go2 = () => { const before = state.entries; state.entries = sampleEntries(); sel = today(); save(); renderAll(); toast("Sample week loaded", () => { state.entries = before; save(); renderAll(); }); };
  state.entries.length ? askConfirm("This replaces your activities with a sample week.", go2) : go2();
};
$("clear").onclick = () => askConfirm("Delete all activities?", () => { const before = state.entries; state.entries = []; save(); renderAll(); toast("All activities cleared", () => { state.entries = before; save(); renderAll(); }); });
$("c-no").onclick = () => { $("confirm").classList.add("hidden"); confirmAct = null; };
$("c-yes").onclick = () => { $("confirm").classList.add("hidden"); const f = confirmAct; confirmAct = null; if (f) f(); };

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { if (!$("sheet").classList.contains("hidden")) closeSheet(); if (!$("tsheet").classList.contains("hidden")) closeTpl(); return; }
  const tg = (e.target && e.target.tagName) || "";
  if (e.key.toLowerCase() === "n" && !["INPUT", "TEXTAREA", "SELECT"].includes(tg) && !e.metaKey && !e.ctrlKey && $("sheet").classList.contains("hidden")) { e.preventDefault(); openSheet(null); }
});
document.addEventListener("gesturestart", (e) => e.preventDefault());
let lastTouch = 0;
document.addEventListener("touchend", (e) => { const n = Date.now(); if (n - lastTouch < 300 && !e.target.closest("input,textarea,select")) e.preventDefault(); lastTouch = n; }, { passive: false });
window.addEventListener("resize", () => { renderHeader(); setSeg($("nav"), tab, false); if (tab === "insights") setSeg($("mix-seg"), scope, false); if (tab === "goals") setSeg($("theme-seg"), state.theme, false); });

applyTheme(); save();
switchTab("today");
setupPWA();
handleLaunchParams();
})();
