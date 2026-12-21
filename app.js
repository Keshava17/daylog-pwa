(function () {
  "use strict";

  const STORAGE_KEY = "daylog_pwa_state_v1";
  const THEME_KEY = "daylog_theme_pref";
  const INSTALL_DISMISSED_KEY = "daylog_install_dismissed";
  const TIMER_KEY = "daylog_active_timer_v1";

  const CATEGORIES = [
    { id: "Focus", label: "Focus", colorVar: "--chart-1", icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>` },
    { id: "Fitness", label: "Fitness", colorVar: "--chart-2", icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-4l-3 7-6-14-3 7H2"/></svg>` },
    { id: "Learning", label: "Learning", colorVar: "--chart-3", icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>` },
    { id: "Errands", label: "Errands", colorVar: "--chart-4", icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>` },
    { id: "Social", label: "Social", colorVar: "--chart-5", icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>` },
    { id: "Rest", label: "Rest", colorVar: "--chart-6", icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><path d="M6 2v3M10 2v3M14 2v3"/></svg>` }
  ];
  const CAT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

  const TEMPLATES = [
    { title: "Deep work sprint", category: "Focus", duration: 60 },
    { title: "Brisk walk / run", category: "Fitness", duration: 30 },
    { title: "Reading & notes", category: "Learning", duration: 25 },
    { title: "Tea & reset", category: "Rest", duration: 15 }
  ];

  const $ = (id) => document.getElementById(id);

  function localDateStr(dateObj) {
    return `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, "0")}-${String(dateObj.getDate()).padStart(2, "0")}`;
  }
  function parseDateStr(str) {
    const [y, m, d] = str.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  function shiftDateStr(str, days) {
    const dt = parseDateStr(str);
    dt.setDate(dt.getDate() + days);
    return localDateStr(dt);
  }
  function formatDuration(mins) {
    const m = Math.max(0, Math.round(mins || 0));
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem === 0 ? `${h}h` : `${h}h ${rem}m`;
  }
  function formatTime12(hhmm) {
    if (!hhmm) return "";
    const [h, m] = hhmm.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
  }
  function formatTimeShort(hhmm) {
    if (!hhmm) return "Flex";
    const [h, m] = hhmm.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  function addMinutesToTime(hhmm, mins) {
    if (!hhmm) return "";
    const [h, m] = hhmm.split(":").map(Number);
    if (Number.isNaN(h) || Number.isNaN(m)) return "";
    const total = (h * 60 + m + mins) % 1440;
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  }
  function nowTimeRounded() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(Math.floor(d.getMinutes() / 5) * 5).padStart(2, "0")}`;
  }
  function uid() {
    return "act_" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function buildSampleEntries() {
    const today = localDateStr(new Date());
    const d = (offset) => shiftDateStr(today, offset);
    let seq = 1;
    const mk = (offset, title, category, start, duration, done, energy, note) => ({
      id: "sample_" + (seq++), date: d(offset), title, category, start, duration, done, energy, note: note || "", createdAt: Date.now() - seq * 60000
    });
    return [
      mk(0, "Morning mobility & brisk walk", "Fitness", "07:15", 35, true, "high", "Fresh air and sunlight before opening messages."),
      mk(0, "Plan priorities & triage inbox", "Focus", "09:00", 25, true, "steady", "Locked in the top 3 outcomes for the day."),
      mk(0, "Deep work: project architecture doc", "Focus", "09:30", 90, true, "high", "Finished draft and outlined open questions."),
      mk(0, "Lunch break outside", "Rest", "12:15", 40, true, "steady", ""),
      mk(0, "Read technical chapter & notes", "Learning", "14:00", 45, true, "steady", "Captured key trade-offs and examples."),
      mk(0, "Grocery run & meal prep", "Errands", "17:30", 45, false, "low", "Coffee beans, greens, and fruit."),
      mk(0, "Catch up with family", "Social", "19:30", 30, false, "steady", ""),

      mk(-1, "Strength circuit", "Fitness", "07:30", 45, true, "high", "Upper body progression."),
      mk(-1, "Quarterly roadmap planning", "Focus", "09:30", 120, true, "high", ""),
      mk(-1, "Systems design podcast notes", "Learning", "13:30", 40, true, "steady", ""),
      mk(-1, "Coffee with friend", "Social", "16:30", 60, true, "high", ""),
      mk(-1, "Evening stretch & unwind", "Rest", "18:30", 25, true, "low", ""),

      mk(-2, "Morning 5K easy run", "Fitness", "07:00", 30, true, "high", ""),
      mk(-2, "Code reviews & bug fixes", "Focus", "09:15", 130, true, "steady", ""),
      mk(-2, "Laundry & tidy workspace", "Errands", "13:00", 35, true, "low", ""),
      mk(-2, "Online course module 4", "Learning", "15:00", 55, true, "steady", ""),
      mk(-2, "Board game night", "Social", "19:00", 90, true, "high", ""),

      mk(-3, "Deep work sprint", "Focus", "09:00", 160, true, "high", "Shipped main milestone."),
      mk(-3, "Yoga flow", "Fitness", "12:30", 30, true, "steady", ""),
      mk(-3, "Read nonfiction book", "Learning", "16:00", 45, true, "steady", ""),
      mk(-3, "Errands & pharmacy", "Errands", "17:30", 30, true, "low", ""),

      mk(-4, "Walk along the park", "Fitness", "08:00", 40, true, "steady", ""),
      mk(-4, "Writing & editing notes", "Focus", "10:00", 105, true, "high", ""),
      mk(-4, "Power nap & tea", "Rest", "14:00", 30, true, "low", ""),
      mk(-4, "Dinner with team", "Social", "19:00", 85, true, "high", ""),

      mk(-5, "Prototype polish sprint", "Focus", "09:30", 115, true, "high", ""),
      mk(-5, "Cycling session", "Fitness", "17:00", 50, true, "high", ""),
      mk(-5, "Language practice", "Learning", "20:00", 25, true, "steady", ""),

      mk(-6, "Weekly review", "Focus", "10:00", 70, true, "steady", ""),
      mk(-6, "Long weekend hike", "Fitness", "11:30", 80, true, "high", ""),
      mk(-6, "Brunch with friends", "Social", "13:30", 75, true, "high", ""),
      mk(-6, "Quiet reading & rest", "Rest", "16:30", 50, true, "low", ""),

      mk(-8, "Morning run", "Fitness", "07:30", 35, true, "high", ""),
      mk(-8, "Spec drafting", "Focus", "09:30", 140, true, "high", ""),
      mk(-8, "Study flashcards", "Learning", "15:00", 30, true, "steady", ""),

      mk(-9, "Grocery shopping", "Errands", "11:00", 50, true, "low", ""),
      mk(-9, "Design exploration", "Focus", "13:30", 95, true, "steady", ""),
      mk(-9, "Evening stretch", "Rest", "20:30", 20, true, "low", ""),

      mk(-12, "Interval training", "Fitness", "07:00", 40, true, "high", ""),
      mk(-12, "Focus block", "Focus", "09:30", 150, true, "high", ""),
      mk(-12, "Book club", "Social", "19:00", 70, true, "steady", ""),

      mk(-15, "Long focus block", "Focus", "09:00", 180, true, "high", ""),
      mk(-15, "Walk & call home", "Social", "17:30", 45, true, "steady", "")
    ];
  }

  function defaultState() {
    return {
      entries: buildSampleEntries(),
      dailyGoal: 360,
      categoryGoals: { Focus: 180, Fitness: 30, Learning: 45, Errands: 0, Social: 0, Rest: 30 }
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.entries)) return defaultState();
      return {
        entries: parsed.entries,
        dailyGoal: Number(parsed.dailyGoal) || 360,
        categoryGoals: parsed.categoryGoals || defaultState().categoryGoals
      };
    } catch { return defaultState(); }
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  // Theme management
  function isDarkNow() {
    const attr = document.documentElement.getAttribute("data-theme");
    if (attr === "dark") return true;
    if (attr === "light") return false;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function applyTheme(pref) {
    if (pref === "light" || pref === "dark") {
      document.documentElement.setAttribute("data-theme", pref);
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    const dark = isDarkNow();
    $("theme-icon-moon").classList.toggle("hidden", dark);
    $("theme-icon-sun").classList.toggle("hidden", !dark);
    const meta = $("meta-theme-color");
    if (meta) meta.setAttribute("content", dark ? "#0b0f19" : "#4f46e5");
  }
  function initTheme() {
    let saved = "system";
    try { saved = localStorage.getItem(THEME_KEY) || "system"; } catch {}
    applyTheme(saved);
    if (window.matchMedia) {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
        if (!document.documentElement.getAttribute("data-theme")) applyTheme("system");
      });
    }
  }

  // State
  let state = loadState();
  let selectedDate = localDateStr(new Date());
  let activeTab = "timeline";
  let activeCategoryFilter = "All";
  let quickCategory = "Focus";
  let searchQuery = "";
  let sortMode = "time";
  let breakdownScope = "week";
  let modalEnergy = "steady";
  let lastDeleted = null;
  let toastTimer = null;
  let deferredInstallPrompt = null;

  // Timestamp-backed timer (survives phone lock & page reload)
  let timer = { running: false, paused: false, accumMs: 0, startMs: 0, startedAtTime: "", category: "Focus" };
  let timerInterval = null;

  function loadTimer() {
    try {
      const raw = localStorage.getItem(TIMER_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.running) timer = parsed;
    } catch {}
  }
  function saveTimer() {
    try {
      if (timer.running) localStorage.setItem(TIMER_KEY, JSON.stringify(timer));
      else localStorage.removeItem(TIMER_KEY);
    } catch {}
  }
  function timerElapsedSec() {
    if (!timer.running) return 0;
    const live = timer.paused ? 0 : Math.max(0, Date.now() - timer.startMs);
    return Math.floor((timer.accumMs + live) / 1000);
  }
  function formatTimerClock(sec) {
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    return h > 0
      ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
      : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  function ensureTimerTicker() {
    clearInterval(timerInterval);
    if (timer.running && !timer.paused) {
      timerInterval = setInterval(() => {
        $("timer-display").textContent = formatTimerClock(timerElapsedSec());
      }, 1000);
    }
  }
  function updateTimerUI() {
    $("timer-controls-idle").classList.toggle("hidden", timer.running);
    $("timer-controls-active").classList.toggle("hidden", !timer.running);
    $("timer-display").textContent = formatTimerClock(timerElapsedSec());
    $("btn-timer-pause").textContent = timer.paused ? "Resume" : "Pause";
    if (timer.category) $("timer-category").value = timer.category;
    const ind = $("timer-indicator");
    ind.style.backgroundColor = !timer.running ? "var(--muted)" : timer.paused ? "var(--warning)" : "var(--error)";
    ind.style.opacity = timer.running ? "1" : "0.45";
    ind.classList.toggle("pulse-dot", timer.running && !timer.paused);
    ensureTimerTicker();
  }

  function showToast(msg, undoCallback) {
    const toast = $("toast");
    $("toast-msg").textContent = msg;
    const act = $("toast-action");
    if (undoCallback) {
      act.classList.remove("hidden");
      act.onclick = () => { undoCallback(); toast.classList.add("hidden"); clearTimeout(toastTimer); };
    } else {
      act.classList.add("hidden");
      act.onclick = null;
    }
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), undoCallback ? 5000 : 2800);
  }

  function getEntriesForDate(ds) {
    return state.entries.filter((e) => e.date === ds);
  }
  function computeStreak() {
    const activeDates = new Set(state.entries.filter((e) => (e.duration || 0) > 0).map((e) => e.date));
    const today = localDateStr(new Date());
    let cursor = activeDates.has(today) ? today : shiftDateStr(today, -1);
    let streak = 0;
    while (activeDates.has(cursor)) { streak++; cursor = shiftDateStr(cursor, -1); }
    return streak;
  }

  function populateStaticSelects() {
    const opts = CATEGORIES.map((c) => `<option value="${c.id}">${c.label}</option>`).join("");
    $("modal-input-category").innerHTML = opts;
    $("timer-category").innerHTML = opts;
  }

  function renderQuickCatPills() {
    $("quick-cat-pills").innerHTML = CATEGORIES.map((c) => {
      const active = quickCategory === c.id;
      return `<button type="button" data-qcat="${c.id}" class="chip" style="${active
        ? `background-color:color-mix(in srgb,var(${c.colorVar}) 18%,transparent);border-color:var(${c.colorVar});color:var(--fg);font-weight:600;`
        : ``}">
        <span style="color:var(${c.colorVar});display:inline-flex;">${c.icon}</span>${c.label}
      </button>`;
    }).join("");
    $("quick-cat-pills").querySelectorAll("button[data-qcat]").forEach((btn) => {
      btn.onclick = () => { quickCategory = btn.dataset.qcat; renderQuickCatPills(); };
    });
  }

  function renderHero() {
    const today = localDateStr(new Date());
    const dt = parseDateStr(selectedDate);
    const goal = Math.max(15, Number(state.dailyGoal) || 360);
    const dayEntries = getEntriesForDate(selectedDate);
    const totalMin = dayEntries.reduce((s, e) => s + (Number(e.duration) || 0), 0);
    const doneCount = dayEntries.filter((e) => e.done).length;
    const pct = Math.round((totalMin / goal) * 100);

    $("btn-jump-today").classList.toggle("hidden", selectedDate === today);
    $("date-picker").value = selectedDate;

    const isToday = selectedDate === today;
    const isYest = selectedDate === shiftDateStr(today, -1);
    const isTom = selectedDate === shiftDateStr(today, 1);
    $("hero-weekday").textContent = isToday ? "Today" : isYest ? "Yesterday" : isTom ? "Tomorrow" : dt.toLocaleDateString(undefined, { weekday: "long" });
    $("hero-date").textContent = dt.toLocaleDateString(undefined, { weekday: isToday || isYest || isTom ? "short" : undefined, month: "long", day: "numeric" });
    $("hero-goal-badge").classList.toggle("hidden", totalMin < goal);

    const diff = goal - totalMin;
    $("hero-summary-line").textContent = dayEntries.length === 0
      ? "No activities yet — add one quick block to get moving."
      : diff > 0
        ? `${pct}% of your daily goal logged · ${formatDuration(diff)} to go.`
        : `Daily goal complete — ${formatDuration(Math.abs(diff))} above target.`;

    $("pill-streak").textContent = `${computeStreak()}d streak`;
    $("pill-done").textContent = `${doneCount}/${dayEntries.length} done`;

    const totals = {};
    for (const e of dayEntries) totals[e.category] = (totals[e.category] || 0) + (Number(e.duration) || 0);
    const top = Object.entries(totals).sort((a, b) => b[1] - a[1])[0];
    if (top) {
      const cat = CAT_MAP[top[0]] || CATEGORIES[0];
      $("pill-top-dot").style.backgroundColor = `var(${cat.colorVar})`;
      $("pill-top-text").textContent = `${cat.label} · ${formatDuration(top[1])}`;
    } else {
      $("pill-top-dot").style.backgroundColor = "var(--border)";
      $("pill-top-text").textContent = "No focus yet";
    }

    // Multi-segment progress ring
    const r = 48, circ = 2 * Math.PI * r, gap = 3;
    const baseScale = Math.max(goal, totalMin, 1);
    let svg = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="color-mix(in srgb,var(--fg) 10%,transparent)" stroke-width="11"/>`;
    let offset = 0;
    const activeCats = CATEGORIES.map((c) => ({ ...c, mins: totals[c.id] || 0 })).filter((c) => c.mins > 0);
    activeCats.forEach((c) => {
      const rawLen = (c.mins / baseScale) * circ;
      const segLen = activeCats.length > 1 ? Math.max(2, rawLen - gap) : rawLen;
      svg += `<circle class="ring-seg" data-ring-cat="${c.id}" data-ring-mins="${c.mins}" cx="60" cy="60" r="${r}" fill="none" stroke="var(${c.colorVar})" stroke-width="11" stroke-linecap="round" stroke-dasharray="${segLen} ${circ}" stroke-dashoffset="${-offset}"><title>${c.label}: ${formatDuration(c.mins)}</title></circle>`;
      offset += rawLen;
    });
    const ringEl = $("hero-ring");
    ringEl.innerHTML = svg;
    $("ring-value").textContent = formatDuration(totalMin);
    $("ring-label").textContent = `of ${formatDuration(goal)}`;
    ringEl.querySelectorAll("[data-ring-cat]").forEach((el) => {
      el.onmouseenter = () => { $("ring-value").textContent = formatDuration(Number(el.dataset.ringMins)); $("ring-label").textContent = el.dataset.ringCat; };
      el.onmouseleave = () => { $("ring-value").textContent = formatDuration(totalMin); $("ring-label").textContent = `of ${formatDuration(goal)}`; };
    });

    // 7-day week ribbon
    const endRef = selectedDate > today ? selectedDate : today;
    let ribbonDays = [];
    for (let i = -6; i <= 0; i++) ribbonDays.push(shiftDateStr(endRef, i));
    if (!ribbonDays.includes(selectedDate)) {
      ribbonDays = [];
      for (let i = -3; i <= 3; i++) ribbonDays.push(shiftDateStr(selectedDate, i));
    }
    $("week-ribbon").innerHTML = ribbonDays.map((ds) => {
      const dObj = parseDateStr(ds);
      const mins = getEntriesForDate(ds).reduce((s, e) => s + (Number(e.duration) || 0), 0);
      const pctDay = Math.min(100, Math.round((mins / goal) * 100));
      const active = ds === selectedDate;
      const isT = ds === today;
      return `<button type="button" data-ribbon-date="${ds}" class="day-pill ${active ? "day-pill--active" : ""}">
        <span class="day-pill-wd">${dObj.toLocaleDateString(undefined, { weekday: "narrow" })}</span>
        <span class="day-pill-num tabular" style="${isT && !active ? "color:var(--primary);" : ""}">${dObj.getDate()}</span>
        <span class="day-pill-track"><span class="day-pill-fill" style="display:block;width:${pctDay}%;background-color:${mins >= goal ? "var(--success)" : "var(--primary)"};"></span></span>
      </button>`;
    }).join("");
    $("week-ribbon").querySelectorAll("button[data-ribbon-date]").forEach((btn) => {
      btn.onclick = () => { selectedDate = btn.dataset.ribbonDate; renderAll(); };
    });
  }

  function renderCategoryFilters() {
    const dayEntries = getEntriesForDate(selectedDate);
    const counts = { All: dayEntries.length };
    for (const e of dayEntries) counts[e.category] = (counts[e.category] || 0) + 1;
    const items = [{ id: "All", label: "All", colorVar: null }, ...CATEGORIES.filter((c) => (counts[c.id] || 0) > 0 || activeCategoryFilter === c.id)];
    $("category-filters").innerHTML = items.map((item) => {
      const active = activeCategoryFilter === item.id;
      const dot = item.colorVar ? `<span class="dot" style="background-color:var(${item.colorVar});"></span>` : "";
      return `<button type="button" data-filter="${item.id}" class="chip ${active ? "chip--active" : ""}">${dot}${item.label} <span class="muted tabular">${counts[item.id] || 0}</span></button>`;
    }).join("");
    $("category-filters").querySelectorAll("button[data-filter]").forEach((btn) => {
      btn.onclick = () => { activeCategoryFilter = btn.dataset.filter; renderCategoryFilters(); renderActivityList(); };
    });
  }

  function energyDotsHtml(energy) {
    const level = energy === "high" ? 3 : energy === "low" ? 1 : 2;
    const label = energy === "high" ? "High energy" : energy === "low" ? "Low energy" : "Steady energy";
    const fill = level === 3 ? "var(--success)" : level === 2 ? "var(--primary)" : "var(--warning)";
    return `<span class="energy-dots" title="${label}" aria-label="${label}">${[1, 2, 3].map((i) =>
      `<span class="energy-dot" style="background-color:${i <= level ? fill : "color-mix(in srgb,var(--fg) 16%,transparent)"};"></span>`
    ).join("")}</span>`;
  }

  function renderActivityList() {
    const dayEntries = getEntriesForDate(selectedDate);
    const q = searchQuery.trim().toLowerCase();
    let filtered = dayEntries.filter((e) => {
      if (activeCategoryFilter !== "All" && e.category !== activeCategoryFilter) return false;
      if (q && !(`${e.title} ${e.note || ""} ${e.category}`.toLowerCase().includes(q))) return false;
      return true;
    }).slice().sort((a, b) => {
      if (sortMode === "duration") return (b.duration || 0) - (a.duration || 0);
      if (sortMode === "recent") return (b.createdAt || 0) - (a.createdAt || 0);
      if (a.start && b.start) return a.start.localeCompare(b.start);
      if (a.start) return -1;
      if (b.start) return 1;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });

    const listEl = $("activity-list");
    const emptyEl = $("empty-state");
    if (filtered.length === 0) {
      listEl.innerHTML = "";
      emptyEl.classList.remove("hidden");
      $("empty-title").textContent = dayEntries.length > 0 ? "No matching activities" : "Your timeline is wide open";
      $("empty-subtitle").textContent = dayEntries.length > 0 ? "Try clearing your search or switching category filters." : "Add something above, tap a quick template, or press the + button to log an activity.";
    } else {
      emptyEl.classList.add("hidden");
      listEl.innerHTML = filtered.map((e, idx) => {
        const cat = CAT_MAP[e.category] || CATEGORIES[0];
        const range = e.start ? `${formatTime12(e.start)} – ${formatTime12(addMinutesToTime(e.start, e.duration))}` : "Flexible time";
        const isLast = idx === filtered.length - 1;
        return `<div class="tl-row" style="animation-delay:${Math.min(idx * 30, 180)}ms;">
          <div class="tl-rail">
            <span class="tl-time tabular">${formatTimeShort(e.start)}</span>
            <div class="tl-node-col">
              <span class="tl-node" style="background-color:color-mix(in srgb,var(${cat.colorVar}) 16%,transparent);color:var(${cat.colorVar});">${cat.icon}</span>
              ${!isLast ? `<span class="tl-line"></span>` : ""}
            </div>
          </div>
          <div class="tl-card">
            <button type="button" data-toggle="${e.id}" aria-label="${e.done ? "Mark incomplete" : "Mark complete"}" class="check-btn ${e.done ? "check-btn--done" : ""}" style="${e.done ? `background-color:var(${cat.colorVar});border-color:var(${cat.colorVar});` : ""}">
              ${e.done ? `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 13 4 4L19 7"/></svg>` : ""}
            </button>
            <div class="tl-body">
              <div class="tl-title-row">
                <span class="tl-title" style="${e.done ? "opacity:0.84;" : ""}">${escapeHtml(e.title)}</span>
                <span class="tl-cat-badge" style="background-color:color-mix(in srgb,var(${cat.colorVar}) 13%,transparent);">${cat.label}</span>
              </div>
              <div class="tl-meta tabular"><span>${range}</span>${energyDotsHtml(e.energy)}</div>
              ${e.note ? `<p class="tl-note">${escapeHtml(e.note)}</p>` : ""}
            </div>
            <div class="tl-right">
              <span class="dur-badge tabular">${formatDuration(e.duration)}</span>
              <div class="row-actions">
                <button type="button" data-edit="${e.id}" class="btn btn-ghost" aria-label="Edit activity">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
                </button>
                <button type="button" data-delete="${e.id}" class="btn btn-ghost" aria-label="Delete activity">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/></svg>
                </button>
              </div>
            </div>
          </div>
        </div>`;
      }).join("");
      listEl.querySelectorAll("button[data-toggle]").forEach((btn) => {
        btn.onclick = () => {
          const item = state.entries.find((x) => x.id === btn.dataset.toggle);
          if (!item) return;
          item.done = !item.done;
          saveState(); renderAll();
        };
      });
      listEl.querySelectorAll("button[data-edit]").forEach((btn) => { btn.onclick = () => openModal(btn.dataset.edit); });
      listEl.querySelectorAll("button[data-delete]").forEach((btn) => { btn.onclick = () => deleteEntry(btn.dataset.delete); });
    }

    const totalShown = filtered.reduce((s, e) => s + (Number(e.duration) || 0), 0);
    const totalAll = dayEntries.reduce((s, e) => s + (Number(e.duration) || 0), 0);
    const diff = Math.max(15, Number(state.dailyGoal) || 360) - totalAll;
    $("footer-summary").textContent = `${filtered.length} ${filtered.length === 1 ? "entry" : "entries"} · ${formatDuration(totalShown)}`;
    $("footer-remaining").textContent = diff > 0 ? `${formatDuration(diff)} left for daily goal` : `Goal exceeded by ${formatDuration(Math.abs(diff))}`;
    $("footer-remaining").style.color = diff <= 0 ? "var(--success)" : "var(--muted)";
  }

  function renderRightRail() {
    const dayEntries = getEntriesForDate(selectedDate);
    const totalMin = dayEntries.reduce((s, e) => s + (Number(e.duration) || 0), 0);
    $("balance-total").textContent = formatDuration(totalMin);
    const totals = {};
    for (const e of dayEntries) totals[e.category] = (totals[e.category] || 0) + (Number(e.duration) || 0);

    $("balance-bars").innerHTML = CATEGORIES.map((c) => {
      const mins = totals[c.id] || 0;
      const catGoal = Number((state.categoryGoals && state.categoryGoals[c.id]) || 0);
      const pct = Math.min(100, Math.round((mins / (catGoal > 0 ? catGoal : Math.max(totalMin, 60))) * 100));
      const meta = catGoal > 0 ? `${formatDuration(mins)} / ${formatDuration(catGoal)}` : formatDuration(mins);
      return `<div class="bar-item">
        <div class="bar-label"><span style="display:inline-flex;align-items:center;gap:6px;font-weight:600;"><span class="dot" style="background-color:var(${c.colorVar});"></span>${c.label}</span><span class="muted tabular">${meta}</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background-color:var(${c.colorVar});"></div></div>
      </div>`;
    }).join("");

    $("template-grid").innerHTML = TEMPLATES.map((t, i) => {
      const c = CAT_MAP[t.category];
      return `<button type="button" data-tpl="${i}" class="tpl-card">
        <span class="tpl-icon" style="background-color:color-mix(in srgb,var(${c.colorVar}) 16%,transparent);color:var(${c.colorVar});">${c.icon}</span>
        <div><p class="tpl-title">${t.title}</p><p class="tpl-dur tabular">${formatDuration(t.duration)}</p></div>
      </button>`;
    }).join("");
    $("template-grid").querySelectorAll("button[data-tpl]").forEach((btn) => {
      btn.onclick = () => {
        const t = TEMPLATES[Number(btn.dataset.tpl)];
        state.entries.push({ id: uid(), date: selectedDate, title: t.title, category: t.category, start: nowTimeRounded(), duration: t.duration, done: true, energy: "steady", note: "", createdAt: Date.now() });
        saveState(); renderAll();
        showToast(`Logged "${t.title}" (${formatDuration(t.duration)})`);
      };
    });

    const goal = Math.max(15, Number(state.dailyGoal) || 360);
    const days = [];
    for (let i = -6; i <= 0; i++) {
      const ds = shiftDateStr(selectedDate, i);
      days.push({ ds, mins: getEntriesForDate(ds).reduce((s, e) => s + (Number(e.duration) || 0), 0), lbl: parseDateStr(ds).toLocaleDateString(undefined, { weekday: "narrow" }) });
    }
    const maxM = Math.max(goal, ...days.map((d) => d.mins), 60);
    $("mini-rhythm").innerHTML = days.map((d) => {
      const h = Math.max(d.mins > 0 ? 12 : 4, Math.round((d.mins / maxM) * 100));
      const isSel = d.ds === selectedDate;
      const color = isSel ? "var(--primary)" : d.mins >= goal ? "var(--success)" : "color-mix(in srgb,var(--chart-1) 46%,transparent)";
      return `<button type="button" data-mini-date="${d.ds}" class="mini-bar-btn" title="${formatDuration(d.mins)}">
        <span class="mini-bar" style="height:${h}%;background-color:${color};"></span>
        <span class="mini-lbl ${isSel ? "mini-lbl--active" : ""}">${d.lbl}</span>
      </button>`;
    }).join("");
    $("mini-rhythm").querySelectorAll("button[data-mini-date]").forEach((btn) => {
      btn.onclick = () => { selectedDate = btn.dataset.miniDate; renderAll(); };
    });
  }

  function renderInsights() {
    const goal = Math.max(15, Number(state.dailyGoal) || 360);
    const days = [];
    for (let i = -6; i <= 0; i++) {
      const ds = shiftDateStr(selectedDate, i);
      const entries = getEntriesForDate(ds);
      days.push({ date: ds, short: parseDateStr(ds).toLocaleDateString(undefined, { weekday: "short" }).slice(0, 3), dayNum: parseDateStr(ds).getDate(), mins: entries.reduce((s, e) => s + (Number(e.duration) || 0), 0), entries });
    }
    const weekEntries = days.flatMap((d) => d.entries);
    const weekTotal = weekEntries.reduce((s, e) => s + (Number(e.duration) || 0), 0);
    const weekDone = weekEntries.filter((e) => e.done).length;
    const today = localDateStr(new Date());
    let bestMins = 0, bestDate = "", goalHits = 0;
    for (let i = -27; i <= 0; i++) {
      const ds = shiftDateStr(today, i);
      const m = getEntriesForDate(ds).reduce((s, e) => s + (Number(e.duration) || 0), 0);
      if (m > bestMins) { bestMins = m; bestDate = ds; }
      if (m >= goal) goalHits++;
    }

    $("ins-week-total").textContent = formatDuration(weekTotal);
    $("ins-week-avg").textContent = `Avg ${formatDuration(weekTotal / 7)} / day`;
    $("ins-completion").textContent = `${weekEntries.length ? Math.round((weekDone / weekEntries.length) * 100) : 0}%`;
    $("ins-completion-sub").textContent = `${weekDone} of ${weekEntries.length} entries`;
    $("ins-best-val").textContent = formatDuration(bestMins);
    $("ins-best-date").textContent = bestDate ? parseDateStr(bestDate).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "—";
    $("ins-streak").textContent = `${computeStreak()}d`;
    $("ins-goal-hits").textContent = `${goalHits} goal ${goalHits === 1 ? "day" : "days"} (28d)`;

    // 7-day SVG chart
    const maxVal = Math.max(goal * 1.15, ...days.map((d) => d.mins), 60);
    const svgW = 440, svgH = 210, padL = 40, padR = 14, padT = 20, padB = 34;
    const plotW = svgW - padL - padR, plotH = svgH - padT - padB;
    const slotW = plotW / 7, barW = Math.min(36, slotW * 0.6);
    const yFor = (v) => padT + plotH - (v / maxVal) * plotH;
    const goalY = yFor(goal);
    let svg = `<defs><linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--primary)"/><stop offset="100%" stop-color="color-mix(in srgb,var(--primary) 55%,transparent)"/></linearGradient></defs>`;
    [0, 0.5, 1].forEach((frac) => {
      const val = Math.round((maxVal * frac) / 30) * 30;
      const y = yFor(val);
      if (y < padT - 4 || y > padT + plotH + 2) return;
      svg += `<line x1="${padL}" y1="${y}" x2="${svgW - padR}" y2="${y}" stroke="var(--card-border)" stroke-width="1"/>`;
      svg += `<text x="${padL - 7}" y="${y + 4}" text-anchor="end" font-size="12" fill="var(--muted)">${Math.round(val / 60 * 10) / 10}h</text>`;
    });
    svg += `<line x1="${padL}" y1="${goalY}" x2="${svgW - padR}" y2="${goalY}" stroke="var(--primary)" stroke-width="1.3" stroke-dasharray="5 4" opacity="0.7"/>`;
    days.forEach((d, idx) => {
      const cx = padL + slotW * idx + slotW / 2, bx = cx - barW / 2;
      const bh = Math.max(d.mins > 0 ? 6 : 0, (d.mins / maxVal) * plotH), by = padT + plotH - bh;
      const isSel = d.date === selectedDate;
      const fill = isSel ? "url(#barGrad)" : d.mins >= goal ? "var(--success)" : "color-mix(in srgb,var(--chart-1) 46%,transparent)";
      svg += `<g style="cursor:pointer;" data-jump-date="${d.date}" data-hover-txt="${d.short} ${d.dayNum} · ${formatDuration(d.mins)}">
        <rect x="${cx - slotW / 2}" y="${padT}" width="${slotW}" height="${plotH + padB}" fill="transparent"/>
        <rect x="${bx}" y="${by}" width="${barW}" height="${bh}" rx="8" fill="${fill}"/>
        ${d.mins > 0 ? `<text x="${cx}" y="${Math.max(13, by - 6)}" text-anchor="middle" font-size="12" font-weight="${isSel ? "700" : "500"}" fill="${isSel ? "var(--fg)" : "var(--muted)"}" paint-order="stroke" stroke="var(--card)" stroke-width="4" stroke-linejoin="round">${formatDuration(d.mins)}</text>` : ""}
        <text x="${cx}" y="${svgH - 10}" text-anchor="middle" font-size="12" font-weight="${isSel ? "700" : "500"}" fill="${isSel ? "var(--fg)" : "var(--muted)"}">${d.short}</text>
      </g>`;
    });
    const svgEl = $("trend-chart");
    svgEl.innerHTML = svg;
    $("trend-hover-readout").textContent = `Goal ${formatDuration(goal)}`;
    svgEl.querySelectorAll("[data-jump-date]").forEach((g) => {
      g.onmouseenter = () => { $("trend-hover-readout").textContent = g.dataset.hoverTxt; };
      g.onmouseleave = () => { $("trend-hover-readout").textContent = `Goal ${formatDuration(goal)}`; };
      g.onclick = () => { selectedDate = g.dataset.jumpDate; renderAll(); };
    });

    // Donut
    const isDay = breakdownScope === "day";
    $("breakdown-day").classList.toggle("scope-btn--active", isDay);
    $("breakdown-week").classList.toggle("scope-btn--active", !isDay);
    const scoped = isDay ? getEntriesForDate(selectedDate) : weekEntries;
    const scopeTotal = scoped.reduce((s, e) => s + (Number(e.duration) || 0), 0);
    const byCat = CATEGORIES.map((c) => ({ ...c, mins: scoped.filter((e) => e.category === c.id).reduce((s, e) => s + (Number(e.duration) || 0), 0) })).filter((c) => c.mins > 0).sort((a, b) => b.mins - a.mins);
    const dr = 38, dcirc = 2 * Math.PI * dr;
    let doff = 0;
    let donut = `<circle cx="50" cy="50" r="${dr}" fill="none" stroke="color-mix(in srgb,var(--fg) 10%,transparent)" stroke-width="14"/>`;
    byCat.forEach((c) => {
      const raw = (c.mins / Math.max(scopeTotal, 1)) * dcirc;
      const len = byCat.length > 1 ? Math.max(2, raw - 2) : raw;
      donut += `<circle cx="50" cy="50" r="${dr}" fill="none" stroke="var(${c.colorVar})" stroke-width="14" stroke-dasharray="${len} ${dcirc}" stroke-dashoffset="${-doff}"/>`;
      doff += raw;
    });
    $("mix-donut").innerHTML = donut;
    $("category-breakdown").innerHTML = byCat.length
      ? byCat.map((c) => `<div class="bar-label"><span style="display:inline-flex;align-items:center;gap:6px;font-weight:600;min-width:0;"><span class="dot" style="background-color:var(${c.colorVar});"></span>${c.label}</span><span class="tabular" style="font-weight:700;">${Math.round((c.mins / scopeTotal) * 100)}%</span></div>`).join("")
      : `<p class="kpi-sub">No entries yet.</p>`;

    // Heatmap
    const endDate = parseDateStr(today);
    const startOffset = -(21 + endDate.getDay());
    $("heatmap-weekdays").innerHTML = ["S", "M", "T", "W", "T", "F", "S"].map((w) => `<span>${w}</span>`).join("");
    let heat = "";
    for (let i = startOffset; i < startOffset + 28; i++) {
      const ds = shiftDateStr(today, i);
      const mins = getEntriesForDate(ds).reduce((s, e) => s + (Number(e.duration) || 0), 0);
      const ratio = mins / goal;
      let bg = "color-mix(in srgb,var(--fg) 7%,transparent)", fg = "var(--muted)";
      if (ratio > 0 && ratio < 0.4) { bg = "color-mix(in srgb,var(--primary) 26%,transparent)"; fg = "var(--fg)"; }
      else if (ratio >= 0.4 && ratio < 0.78) { bg = "color-mix(in srgb,var(--primary) 58%,transparent)"; fg = "var(--fg)"; }
      else if (ratio >= 0.78) { bg = "var(--primary)"; fg = "#fff"; }
      const isSel = ds === selectedDate;
      const isFut = ds > today;
      heat += `<button type="button" data-heat-date="${ds}" class="heat-cell" title="${ds} · ${formatDuration(mins)}" style="background-color:${bg};color:${fg};${isFut ? "opacity:0.35;" : ""}${isSel ? "outline:2px solid var(--fg);outline-offset:2px;" : ""}">
        <span class="heat-num tabular">${parseDateStr(ds).getDate()}</span>
        ${mins > 0 ? `<span class="heat-hrs tabular">${Math.round(mins / 60 * 10) / 10}h</span>` : ""}
      </button>`;
    }
    $("heatmap-grid").innerHTML = heat;
    $("heatmap-grid").querySelectorAll("button[data-heat-date]").forEach((btn) => {
      btn.onclick = () => { selectedDate = btn.dataset.heatDate; switchTab("timeline"); renderAll(); };
    });

    // Energy Profile
    const eTotals = { high: 0, steady: 0, low: 0 };
    weekEntries.forEach((e) => { eTotals[e.energy || "steady"] = (eTotals[e.energy || "steady"] || 0) + (Number(e.duration) || 0); });
    const eSum = Math.max(1, eTotals.high + eTotals.steady + eTotals.low);
    const eLevels = [{ id: "high", label: "High energy", color: "var(--success)" }, { id: "steady", label: "Steady", color: "var(--primary)" }, { id: "low", label: "Low / recharge", color: "var(--warning)" }];
    $("energy-bars").innerHTML = eLevels.map((lv) => {
      const mins = eTotals[lv.id], pct = weekEntries.length ? Math.round((mins / eSum) * 100) : 0;
      return `<div class="bar-item"><div class="bar-label"><span style="font-weight:600;">${lv.label}</span><span class="muted tabular">${formatDuration(mins)} (${pct}%)</span></div><div class="bar-track" style="height:9px;"><div class="bar-fill" style="width:${pct}%;background-color:${lv.color};"></div></div></div>`;
    }).join("");
    $("energy-insight").textContent = weekEntries.length
      ? `${Math.round((eTotals.high / eSum) * 100)}% of your logged week happened during high-energy sessions.`
      : "Log activities with energy tags to reveal your pattern.";
  }

  function renderSettings() {
    const g = Math.max(30, Number(state.dailyGoal) || 360);
    $("goal-slider").value = String(g);
    $("goal-readout").textContent = `${formatDuration(g)} (${g} min)`;
    $("category-goals-grid").innerHTML = CATEGORIES.map((c) => {
      const val = Number((state.categoryGoals && state.categoryGoals[c.id]) || 0);
      return `<label class="goal-row"><span style="display:inline-flex;align-items:center;gap:7px;"><span style="color:var(${c.colorVar});display:inline-flex;">${c.icon}</span>${c.label}</span><input type="number" min="0" max="720" step="15" value="${val}" data-cat-goal="${c.id}" class="input input-sm tabular"/></label>`;
    }).join("");
    $("category-goals-grid").querySelectorAll("input[data-cat-goal]").forEach((inp) => {
      inp.onchange = () => {
        state.categoryGoals[inp.dataset.catGoal] = Math.max(0, Math.min(720, Number(inp.value) || 0));
        saveState(); showToast("Category goal updated");
      };
    });
    const uniqueDays = new Set(state.entries.map((e) => e.date)).size;
    const totalMin = state.entries.reduce((s, e) => s + (Number(e.duration) || 0), 0);
    $("storage-stats").textContent = `${state.entries.length} activities stored on this device across ${uniqueDays} days (${formatDuration(totalMin)} total).`;
  }

  function renderAll() {
    renderHero();
    renderQuickCatPills();
    renderCategoryFilters();
    renderActivityList();
    renderRightRail();
    if (activeTab === "insights") renderInsights();
    if (activeTab === "settings") renderSettings();
  }

  function switchTab(tab) {
    activeTab = tab;
    ["timeline", "insights", "settings"].forEach((t) => {
      const active = t === tab;
      $(`tab-${t}`).setAttribute("aria-selected", active ? "true" : "false");
      $(`bnav-${t}`).setAttribute("aria-selected", active ? "true" : "false");
      $(`view-${t}`).classList.toggle("hidden", !active);
    });
    if (tab === "insights") renderInsights();
    if (tab === "settings") renderSettings();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteEntry(id) {
    const idx = state.entries.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const removed = state.entries.splice(idx, 1)[0];
    lastDeleted = { removed, idx };
    saveState(); renderAll();
    showToast(`Deleted "${removed.title}"`, () => {
      if (!lastDeleted) return;
      state.entries.splice(Math.min(lastDeleted.idx, state.entries.length), 0, lastDeleted.removed);
      lastDeleted = null; saveState(); renderAll();
    });
  }

  function setModalEnergy(val) {
    modalEnergy = val;
    $("modal-energy-group").querySelectorAll("button[data-energy]").forEach((b) => b.classList.toggle("chip--active", b.dataset.energy === val));
  }

  function openModal(editId, prefill) {
    $("modal-form").reset();
    if (editId) {
      const item = state.entries.find((e) => e.id === editId);
      if (!item) return;
      $("modal-title").textContent = "Edit activity";
      $("modal-id").value = item.id;
      $("modal-input-title").value = item.title;
      $("modal-input-category").value = item.category;
      $("modal-input-date").value = item.date;
      $("modal-input-start").value = item.start || "";
      $("modal-input-duration").value = String(item.duration || 30);
      $("modal-input-note").value = item.note || "";
      $("modal-input-done").checked = Boolean(item.done);
      setModalEnergy(item.energy || "steady");
    } else {
      $("modal-title").textContent = "Log activity";
      $("modal-id").value = "";
      $("modal-input-title").value = (prefill && prefill.title) || "";
      $("modal-input-category").value = (prefill && prefill.category) || quickCategory || "Focus";
      $("modal-input-date").value = (prefill && prefill.date) || selectedDate;
      $("modal-input-start").value = (prefill && prefill.start) || nowTimeRounded();
      $("modal-input-duration").value = String((prefill && prefill.duration) || 30);
      $("modal-input-note").value = (prefill && prefill.note) || "";
      $("modal-input-done").checked = true;
      setModalEnergy("steady");
    }
    $("activity-modal").classList.remove("hidden");
    setTimeout(() => $("modal-input-title").focus(), 60);
  }
  function closeModal() { $("activity-modal").classList.add("hidden"); }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  // PWA Install & Service Worker
  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }
  function isIOS() {
    return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  }
  function setupInstallUI() {
    let dismissed = false;
    try { dismissed = localStorage.getItem(INSTALL_DISMISSED_KEY) === "1"; } catch {}

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      $("btn-install-settings").classList.remove("hidden");
      if (!dismissed && !isStandalone()) {
        $("install-banner").classList.remove("hidden");
        $("btn-install-pwa").classList.remove("hidden");
        $("install-hint").textContent = "Install for full-screen home screen access and offline use.";
      }
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      $("install-banner").classList.add("hidden");
      $("btn-install-settings").classList.add("hidden");
      $("pwa-status").textContent = "Daylog is installed on this device and works offline.";
      showToast("Daylog installed!");
    });

    async function triggerInstall() {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      const res = await deferredInstallPrompt.userChoice;
      if (res && res.outcome === "accepted") $("install-banner").classList.add("hidden");
      deferredInstallPrompt = null;
    }

    $("btn-install-pwa").onclick = triggerInstall;
    $("btn-install-settings").onclick = triggerInstall;
    $("btn-install-dismiss").onclick = () => {
      $("install-banner").classList.add("hidden");
      try { localStorage.setItem(INSTALL_DISMISSED_KEY, "1"); } catch {}
    };

    if (isIOS() && !isStandalone() && !dismissed) {
      $("install-banner").classList.remove("hidden");
      $("btn-install-pwa").classList.add("hidden");
      $("install-hint").textContent = "On iPhone/iPad: tap Share, then \"Add to Home Screen\".";
    }
  }

  function registerSW() {
    if (!("serviceWorker" in navigator)) {
      $("pwa-status").textContent = "Service workers are not supported in this browser.";
      return;
    }
    const isSecure = window.isSecureContext || location.hostname === "localhost" || location.hostname === "127.0.0.1";
    if (!isSecure) {
      $("pwa-status").textContent = "Open over HTTPS or localhost to enable offline caching and install.";
      return;
    }
    navigator.serviceWorker.register("./sw.js").then((reg) => {
      $("pwa-status").textContent = isStandalone()
        ? "Running as installed app · offline mode ready."
        : "Offline mode ready — cached for instant launch.";
      reg.addEventListener("updatefound", () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener("statechange", () => {
          if (nw.state === "installed" && navigator.serviceWorker.controller) {
            showToast("App update ready — reload to refresh");
          }
        });
      });
    }).catch(() => {
      $("pwa-status").textContent = "Offline cache could not be registered right now.";
    });
  }

  // Event bindings
  initTheme();
  populateStaticSelects();
  loadTimer();
  $("quick-start").value = nowTimeRounded();

  $("btn-theme").onclick = () => {
    const next = isDarkNow() ? "light" : "dark";
    try { localStorage.setItem(THEME_KEY, next); } catch {}
    applyTheme(next);
  };

  $("btn-prev-week").onclick = () => { selectedDate = shiftDateStr(selectedDate, -1); renderAll(); };
  $("btn-next-week").onclick = () => { selectedDate = shiftDateStr(selectedDate, 1); renderAll(); };
  $("date-picker").onchange = (e) => { if (e.target.value) { selectedDate = e.target.value; renderAll(); } };
  $("btn-jump-today").onclick = () => { selectedDate = localDateStr(new Date()); renderAll(); };

  $("btn-open-modal").onclick = () => openModal(null);
  $("bnav-add").onclick = () => openModal(null);
  $("btn-more-fields").onclick = () => openModal(null, { title: $("quick-title").value.trim(), category: quickCategory, duration: Number($("quick-duration").value) || 30, start: $("quick-start").value });
  $("btn-modal-close").onclick = closeModal;
  $("btn-modal-cancel").onclick = closeModal;
  $("activity-modal").onclick = (e) => { if (e.target === $("activity-modal")) closeModal(); };
  $("modal-energy-group").querySelectorAll("button[data-energy]").forEach((b) => { b.onclick = () => setModalEnergy(b.dataset.energy); });

  $("modal-form").onsubmit = (e) => {
    e.preventDefault();
    const id = $("modal-id").value;
    const payload = {
      title: $("modal-input-title").value.trim(),
      category: $("modal-input-category").value,
      date: $("modal-input-date").value || selectedDate,
      start: $("modal-input-start").value || "",
      duration: Math.max(1, Math.min(1440, Number($("modal-input-duration").value) || 30)),
      energy: modalEnergy,
      note: $("modal-input-note").value.trim(),
      done: $("modal-input-done").checked
    };
    if (!payload.title) return;
    if (id) {
      const ex = state.entries.find((x) => x.id === id);
      if (ex) Object.assign(ex, payload);
      showToast("Activity updated");
    } else {
      state.entries.push({ id: uid(), ...payload, createdAt: Date.now() });
      selectedDate = payload.date;
      showToast("Activity logged");
    }
    saveState(); closeModal(); renderAll();
  };

  document.querySelectorAll("button[data-quick-dur]").forEach((btn) => {
    btn.onclick = () => {
      $("quick-duration").value = btn.dataset.quickDur;
      document.querySelectorAll("button[data-quick-dur]").forEach((b) => b.classList.toggle("chip--active", b === btn));
    };
  });
  $("quick-duration").oninput = () => {
    const v = $("quick-duration").value;
    document.querySelectorAll("button[data-quick-dur]").forEach((b) => b.classList.toggle("chip--active", b.dataset.quickDur === v));
  };

  $("quick-add-form").onsubmit = (e) => {
    e.preventDefault();
    const title = $("quick-title").value.trim();
    if (!title) { $("quick-title").focus(); return; }
    const entry = {
      id: uid(), date: selectedDate, title, category: quickCategory,
      start: $("quick-start").value || "",
      duration: Math.max(1, Math.min(1440, Number($("quick-duration").value) || 30)),
      done: true, energy: "steady", note: "", createdAt: Date.now()
    };
    state.entries.push(entry); saveState();
    $("quick-title").value = "";
    if (entry.start) $("quick-start").value = addMinutesToTime(entry.start, entry.duration);
    renderAll();
    showToast(`Logged "${entry.title}" (${formatDuration(entry.duration)})`);
  };

  $("search-input").oninput = (e) => { searchQuery = e.target.value; renderActivityList(); };
  $("sort-select").onchange = (e) => { sortMode = e.target.value; renderActivityList(); };

  ["timeline", "insights", "settings"].forEach((t) => {
    $(`tab-${t}`).onclick = () => switchTab(t);
    $(`bnav-${t}`).onclick = () => switchTab(t);
  });
  $("btn-see-insights").onclick = () => switchTab("insights");
  $("breakdown-day").onclick = () => { breakdownScope = "day"; renderInsights(); };
  $("breakdown-week").onclick = () => { breakdownScope = "week"; renderInsights(); };

  $("timer-category").onchange = (e) => { timer.category = e.target.value; saveTimer(); };
  $("btn-timer-start").onclick = () => {
    timer = { running: true, paused: false, accumMs: 0, startMs: Date.now(), startedAtTime: nowTimeRounded(), category: $("timer-category").value || "Focus" };
    saveTimer(); updateTimerUI();
  };
  $("btn-timer-pause").onclick = () => {
    if (!timer.running) return;
    if (timer.paused) {
      timer.paused = false;
      timer.startMs = Date.now();
    } else {
      timer.accumMs += Math.max(0, Date.now() - timer.startMs);
      timer.paused = true;
    }
    saveTimer(); updateTimerUI();
  };
  $("btn-timer-save").onclick = () => {
    const secs = timerElapsedSec();
    const mins = Math.max(1, Math.round(secs / 60));
    const cat = timer.category || $("timer-category").value || "Focus";
    const start = timer.startedAtTime || nowTimeRounded();
    timer = { running: false, paused: false, accumMs: 0, startMs: 0, startedAtTime: "", category: cat };
    saveTimer(); updateTimerUI();
    openModal(null, { title: `${cat} session`, category: cat, date: localDateStr(new Date()), start, duration: mins });
  };

  $("goal-slider").oninput = (e) => {
    state.dailyGoal = Number(e.target.value) || 360;
    $("goal-readout").textContent = `${formatDuration(state.dailyGoal)} (${state.dailyGoal} min)`;
    saveState(); renderHero(); renderRightRail();
  };

  $("btn-export-csv").onclick = () => {
    const headers = ["date", "start", "title", "category", "duration_min", "completed", "energy", "note"];
    const rows = state.entries.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.start || "").localeCompare(b.start || "")).map((e) =>
      headers.map((h) => `"${String(h === "duration_min" ? e.duration : h === "completed" ? (e.done ? "yes" : "no") : (e[h] || "")).replace(/"/g, '""')}"`).join(",")
    );
    downloadFile(`daylog-activities-${localDateStr(new Date())}.csv`, [headers.join(","), ...rows].join("\n"), "text/csv;charset=utf-8");
    showToast("CSV exported");
  };
  $("btn-export-json").onclick = () => {
    downloadFile(`daylog-backup-${localDateStr(new Date())}.json`, JSON.stringify(state, null, 2), "application/json");
    showToast("JSON backup exported");
  };
  $("input-import-json").onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !Array.isArray(parsed.entries)) throw new Error("Invalid");
        state = { entries: parsed.entries, dailyGoal: Number(parsed.dailyGoal) || state.dailyGoal, categoryGoals: parsed.categoryGoals || state.categoryGoals };
        saveState(); renderAll(); showToast(`Imported ${state.entries.length} activities`);
      } catch { showToast("Invalid JSON backup file"); }
      e.target.value = "";
    };
    reader.readAsText(file);
  };
  $("btn-load-sample").onclick = () => { state = defaultState(); selectedDate = localDateStr(new Date()); saveState(); renderAll(); showToast("Sample week restored"); };
  $("btn-clear-ask").onclick = () => $("clear-confirm-box").classList.remove("hidden");
  $("btn-clear-cancel").onclick = () => $("clear-confirm-box").classList.add("hidden");
  $("btn-clear-confirm").onclick = () => { state.entries = []; saveState(); $("clear-confirm-box").classList.add("hidden"); renderAll(); showToast("All activities cleared"); };

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("activity-modal").classList.contains("hidden")) { closeModal(); return; }
    const tag = (e.target && e.target.tagName) || "";
    if (e.key.toLowerCase() === "n" && !["INPUT", "TEXTAREA", "SELECT"].includes(tag) && !e.metaKey && !e.ctrlKey) {
      e.preventDefault(); openModal(null);
    }
  });

  // Handle manifest app shortcuts (?action=new, ?action=timer, ?tab=insights)
  function handleLaunchParams() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "insights") switchTab("insights");
    if (params.get("action") === "new") setTimeout(() => openModal(null), 120);
    if (params.get("action") === "timer" && !timer.running) $("btn-timer-start").click();
  }

  // Boot
  updateTimerUI();
  renderAll();
  setupInstallUI();
  registerSW();
  handleLaunchParams();
})();
