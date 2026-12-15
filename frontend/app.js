/**
 * ============================================================================
 *   STUDENT.EXE — STUDENT SURVIVAL SYSTEM — CLIENT CONTROLLER
 *   Neo-Brutalism x Retro Gaming Architecture
 *   7 Modules: Command Center, Finance Sentinel, Study Hub, Attendance Tracker,
 *   Daily Quests, Panic Mode, Player Profile • C99 REST Backend Sync
 * ============================================================================
 */

// ─── STATE MANAGEMENT ────────────────────────────────────────────────────────
const AUTH_KEY = 'student_exe_session_user';
let currentUser = null;
let appData = null;
let currentPage = 'dashboard';

// Focus Timer State
let timerInterval = null;
let timerMode = 'focus'; // 'focus', 'short_break', 'long_break'
const timerDurations = {
  focus: 25 * 60,
  short_break: 5 * 60,
  long_break: 15 * 60
};
let timerSecondsRemaining = timerDurations.focus;
let isTimerRunning = false;
let selectedStudySubject = 'C Programming';

// Audio Chime (Web Audio API Synthesizer)
function playGentleChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch (e) {
    // Audio context not allowed or blocked
  }
}

// Default template for newly registered students (UPES B.Tech CSE Fresher)
function getDefaultStudentData(name, sap) {
  return {
    student_name: name || 'Arjun Sharma',
    sap_id: sap || '68743',
    university: 'UPES Dehradun',
    program: 'B.Tech CSE (Fresher - 1st Year)',
    budget: 7500.0,
    expenses: [
      { id: 1, desc: 'C Programming Reference Book & Notes', category: 'Academics', amount: 350.0, date: '2026-11-20' },
      { id: 2, desc: 'UPES Campus Canteen Lunch', category: 'Food', amount: 120.0, date: '2026-11-23' },
      { id: 3, desc: 'Hostel Wi-Fi & Lab Printing', category: 'Bills', amount: 450.0, date: '2026-11-24' }
    ],
    subjects: [
      { id: 1, name: 'C Programming', attended: 18, total: 22, credits: 4, threshold: 75 },
      { id: 2, name: 'Engineering Mathematics', attended: 14, total: 20, credits: 4, threshold: 75 },
      { id: 3, name: 'Problem Solving', attended: 19, total: 22, credits: 3, threshold: 75 }
    ],
    exams: [
      { id: 1, subject: 'C Programming', days_left: 3, confidence: 2 },
      { id: 2, subject: 'Engineering Mathematics', days_left: 7, confidence: 3 },
      { id: 3, subject: 'Problem Solving', days_left: 11, confidence: 4 }
    ],
    tasks: [
      { id: 1, title: 'C Pointers & Dynamic Allocation Lab File', days_left: 1, priority: 'urgent', is_completed: false },
      { id: 2, title: 'Engineering Mathematics Calculus Sheet 2', days_left: 3, priority: 'normal', is_completed: false },
      { id: 3, title: 'Problem Solving Flowcharts & Pseudo-code Record', days_left: 4, priority: 'normal', is_completed: false },
      { id: 4, title: 'Submit UPES Bidholi Hostel Weekend Gate Pass', days_left: 2, priority: 'low', is_completed: true }
    ],
    friends: [
      { id: 1, name: 'Rohan (Bidholi)', balance: -250.0 },
      { id: 2, name: 'Aarav (Room 204)', balance: 180.0 },
      { id: 3, name: 'Ananya (CSE Batch A)', balance: -120.0 }
    ],
    study_logs: [
      { subject: 'C Programming', minutes: 75 },
      { subject: 'Engineering Mathematics', minutes: 45 },
      { subject: 'Problem Solving', minutes: 30 }
    ],
    completed_quests: [],
    is_setup_completed: false
  };
}

// ─── INITIALIZATION & BOOTSTRAP ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  updateLiveDate();
  setInterval(updateLiveDate, 60000);

  const storedAuth = localStorage.getItem(AUTH_KEY);
  if (storedAuth) {
    try {
      currentUser = JSON.parse(storedAuth);
      bootstrapApp();
    } catch (e) {
      showAuthScreen();
    }
  } else {
    showAuthScreen();
  }

  checkEngineStatus();
});

function updateLiveDate() {
  const el = document.getElementById('liveDate');
  if (el) {
    const now = new Date();
    el.textContent = now.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase();
  }
}

async function checkEngineStatus() {
  const label = document.getElementById('engineLabel');
  const pill = document.getElementById('enginePill');
  try {
    const res = await fetch('/api/status');
    if (res.ok) {
      if (label) label.textContent = 'C-99 KERNEL ONLINE';
      if (pill) pill.style.display = 'inline-flex';
    } else {
      if (label) label.textContent = 'STANDALONE MODE';
    }
  } catch (e) {
    if (label) label.textContent = 'STANDALONE MODE';
  }
}

// ─── AUTHENTICATION CONTROLLER ───────────────────────────────────────────────
let authMode = 'login';

function showAuthScreen() {
  document.getElementById('authView').style.display = 'flex';
  document.getElementById('appShell').style.display = 'none';
}

function setAuthMode(mode) {
  authMode = mode;
  document.getElementById('tabLogin').classList.toggle('active', mode === 'login');
  document.getElementById('tabRegister').classList.toggle('active', mode === 'register');
  document.getElementById('groupName').style.display = mode === 'register' ? 'block' : 'none';
  document.getElementById('btnAuthSubmit').textContent = mode === 'login' ? 'ENTER SYSTEM →' : 'REGISTER PROFILE & START →';
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const sap = document.getElementById('inputSap').value.trim();
  const pass = document.getElementById('inputPass').value;
  const name = document.getElementById('inputName').value.trim();

  if (!sap || !pass) {
    showToast('SAP ID and Access Key are required', 'warning');
    return;
  }

  if (authMode === 'register') {
    if (!name) {
      showToast('Player Name is required', 'warning');
      return;
    }
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, sap, password: pass })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Registration failed', 'error');
        return;
      }
      currentUser = { sap, name: data.name || name, token: data.token };
    } catch (err) {
      currentUser = { sap, name, token: 'local_token' };
    }
  } else {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sap, password: pass })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Invalid SAP ID or password', 'error');
        return;
      }
      currentUser = { sap, name: data.name || 'Player', token: data.token };
    } catch (err) {
      currentUser = { sap, name: 'Player', token: 'local_token' };
    }
  }

  localStorage.setItem(AUTH_KEY, JSON.stringify(currentUser));
  bootstrapApp();
  showToast(`Welcome back, ${currentUser.name}!`, 'success');
}

function logout() {
  if (confirm('Exit STUDENT.EXE session?')) {
    localStorage.removeItem(AUTH_KEY);
    currentUser = null;
    appData = null;
    if (timerInterval) clearInterval(timerInterval);
    isTimerRunning = false;
    showAuthScreen();
  }
}

async function bootstrapApp() {
  document.getElementById('authView').style.display = 'none';
  document.getElementById('appShell').style.display = 'flex';

  const initials = getInitials(currentUser.name);
  const avatarEl = document.getElementById('sidebarAvatar');
  const nameEl = document.getElementById('userNameLabel');
  const sapEl = document.getElementById('userSapLabel');

  if (avatarEl) avatarEl.textContent = initials;
  if (nameEl) nameEl.textContent = currentUser.name || 'Player';
  if (sapEl) sapEl.textContent = `SAP: ${currentUser.sap}`;

  await loadStudentData();
  navigateTo('dashboard');

  // Trigger Onboarding Setup Wizard if first-time or setup not completed
  if (appData && !appData.is_setup_completed) {
    setTimeout(() => {
      openFresherSetupModal(true);
    }, 400);
  }
}

function getInitials(name) {
  if (!name) return 'PL';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

async function loadStudentData() {
  const localKey = `student_exe_data_${currentUser.sap}`;
  try {
    const res = await fetch(`/api/data?sap=${currentUser.sap}`);
    if (res.ok) {
      appData = await res.json();
      localStorage.setItem(localKey, JSON.stringify(appData));
      return;
    }
  } catch (e) {}

  const local = localStorage.getItem(localKey);
  if (local) {
    appData = JSON.parse(local);
  } else {
    appData = getDefaultStudentData(currentUser.name, currentUser.sap);
    saveData();
  }
}

async function saveData() {
  if (!appData || !currentUser) return;
  const localKey = `student_exe_data_${currentUser.sap}`;
  localStorage.setItem(localKey, JSON.stringify(appData));

  try {
    await fetch(`/api/data?sap=${currentUser.sap}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(appData)
    });
  } catch (e) {}
}

// ─── NAVIGATION ─────────────────────────────────────────────────────────────
function navigateTo(pageId) {
  currentPage = pageId;
  document.querySelectorAll('.nav-item-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-page') === pageId);
  });

  const titles = {
    dashboard: 'COMMAND CENTER',
    finance: 'FINANCE SENTINEL',
    study: 'STUDY HUB',
    attendance: 'ATTENDANCE TRACKER',
    quests: 'DAILY QUESTS',
    panic: 'PANIC MODE RECOVERY SYSTEM'
  };
  const titleEl = document.getElementById('viewTitle');
  if (titleEl) titleEl.textContent = titles[pageId] || 'COMMAND CENTER';

  renderCurrentView();
}

function renderCurrentView() {
  const container = document.getElementById('mainContent');
  if (!container || !appData) return;

  if (currentPage === 'dashboard') renderDashboardView(container);
  else if (currentPage === 'finance') renderFinanceView(container);
  else if (currentPage === 'study') renderStudyView(container);
  else if (currentPage === 'attendance') renderAttendanceView(container);
  else if (currentPage === 'quests') renderQuestsView(container);
  else if (currentPage === 'panic') renderPanicView(container);
}

// ─── MATHEMATICAL ENGINES ────────────────────────────────────────────────────
function calculateAttendanceMetrics(subject) {
  const threshold = subject.threshold || 75;
  const total = subject.total || 0;
  const attended = subject.attended || 0;
  const pct = total > 0 ? (attended / total) * 100 : 0;

  if (pct < threshold) {
    const num = threshold * total - 100 * attended;
    const den = 100 - threshold;
    const needed = Math.max(1, Math.ceil(num / den));
    return { pct, status: 'danger', needed, bunks: 0 };
  } else {
    const bunks = Math.max(0, Math.floor((100 * attended - threshold * total) / threshold));
    const status = pct < (threshold + 5) ? 'warning' : 'safe';
    return { pct, status, needed: 0, bunks };
  }
}

function calculateFinancialMetrics() {
  const budget = appData.budget || 7500.0;
  const totalSpent = (appData.expenses || []).reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const remaining = budget - totalSpent;

  const now = new Date();
  const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, lastDayOfMonth - now.getDate() + 1);

  const safeDaily = remaining > 0 ? remaining / daysLeft : 0;
  return { budget, totalSpent, remaining, daysLeft, safeDaily };
}

function calculateGreedySettlements(friends) {
  if (!friends || friends.length < 2) return [];
  const balances = friends.map(f => Number(f.balance) || 0);
  const settlements = [];

  for (let step = 0; step < 30; step++) {
    let maxCreditor = -1, maxDebtor = -1;
    let maxCredit = 0.01, maxDebt = -0.01;

    balances.forEach((bal, idx) => {
      if (bal > maxCredit) { maxCredit = bal; maxCreditor = idx; }
      if (bal < maxDebt) { maxDebt = bal; maxDebtor = idx; }
    });

    if (maxCreditor < 0 || maxDebtor < 0) break;

    const transfer = Math.min(maxCredit, -maxDebt);
    settlements.push({
      from: friends[maxDebtor].name,
      to: friends[maxCreditor].name,
      amount: transfer,
      fromIdx: maxDebtor,
      toIdx: maxCreditor
    });

    balances[maxCreditor] -= transfer;
    balances[maxDebtor] += transfer;
  }
  return settlements;
}

// ─── DYNAMIC DAILY QUESTS ENGINE ─────────────────────────────────────────────
function generateDailyQuests() {
  const quests = [];
  const fin = calculateFinancialMetrics();

  // 1. Attendance Quest
  const dangerSub = (appData.subjects || []).find(s => calculateAttendanceMetrics(s).status === 'danger');
  if (dangerSub) {
    const m = calculateAttendanceMetrics(dangerSub);
    quests.push({
      id: 'quest_att_danger',
      title: 'Attendance Comeback',
      desc: `Attend your next ${dangerSub.name} lecture (Need ${m.needed} consecutive to reach 75%).`,
      module: 'attendance',
      action_label: 'View Tracker',
      action_fn: () => navigateTo('attendance')
    });
  } else if ((appData.subjects || []).length > 0) {
    const s = appData.subjects[0];
    quests.push({
      id: 'quest_att_shield',
      title: 'Attendance Shield',
      desc: `Check-in for today's ${s.name} lecture.`,
      module: 'attendance',
      action_label: 'Check Attendance',
      action_fn: () => navigateTo('attendance')
    });
  }

  // 2. Study Focus Quest
  const urgentExam = (appData.exams || []).find(e => e.days_left <= 5);
  if (urgentExam) {
    quests.push({
      id: 'quest_study_exam',
      title: 'Exam Preparation Sprint',
      desc: `Complete a 25-minute study session on ${urgentExam.subject} (${urgentExam.days_left}d left).`,
      module: 'study',
      action_label: 'Start Session',
      action_fn: () => {
        selectedStudySubject = urgentExam.subject;
        navigateTo('study');
      }
    });
  } else {
    quests.push({
      id: 'quest_study_routine',
      title: 'Deep Focus Session',
      desc: 'Complete a 25-minute Pomodoro study sprint on your core subject.',
      module: 'study',
      action_label: 'Open Timer',
      action_fn: () => navigateTo('study')
    });
  }

  // 3. Assignment Quest
  const pendingTask = (appData.tasks || []).find(t => !t.is_completed);
  if (pendingTask) {
    quests.push({
      id: 'quest_task_deliverable',
      title: 'Academic Deliverable',
      desc: `Submit: ${pendingTask.title}`,
      module: 'study',
      action_label: 'View Task',
      action_fn: () => navigateTo('study')
    });
  }

  // 4. Financial Sentinel Quest
  quests.push({
    id: 'quest_fin_check',
    title: 'Wallet Sentinel Check',
    desc: `Keep today's spending within the ₹${fin.safeDaily.toFixed(0)} recommended daily limit.`,
    module: 'finance',
    action_label: 'Check Budget',
    action_fn: () => navigateTo('finance')
  });

  return quests;
}

function isQuestCompleted(qId) {
  if (!appData.completed_quests) appData.completed_quests = [];
  return appData.completed_quests.includes(qId);
}

function toggleQuest(qId) {
  if (!appData.completed_quests) appData.completed_quests = [];
  const idx = appData.completed_quests.indexOf(qId);
  if (idx >= 0) {
    appData.completed_quests.splice(idx, 1);
  } else {
    appData.completed_quests.push(qId);
    playGentleChime();
    showToast('Quest Objective Completed!', 'success');
  }
  saveData();
  renderCurrentView();
}

// ─── MODULE 1: COMMAND CENTER (DASHBOARD) ───────────────────────────────────
function renderDashboardView(container) {
  const fin = calculateFinancialMetrics();
  
  let totalAttended = 0, totalClasses = 0, dangerSubs = 0;
  (appData.subjects || []).forEach(s => {
    totalAttended += (s.attended || 0);
    totalClasses += (s.total || 0);
    if (calculateAttendanceMetrics(s).status === 'danger') dangerSubs++;
  });
  const overallAttendance = totalClasses > 0 ? ((totalAttended / totalClasses) * 100) : 75.0;

  const quests = generateDailyQuests();
  const completedCount = quests.filter(q => isQuestCompleted(q.id)).length;
  const questPct = quests.length > 0 ? (completedCount / quests.length) * 100 : 0;

  const html = `
    <div class="command-center-grid">
      
      <!-- Welcome Player Banner -->
      <div class="banner-welcome-player">
        <div>
          <h2 class="welcome-title">WELCOME BACK, ${escapeHtml((appData.student_name || currentUser.name || 'FRESHER').toUpperCase())}.</h2>
          <p class="welcome-desc">🎓 ${escapeHtml(appData.university || 'UPES Dehradun')} &bull; ${escapeHtml(appData.program || 'B.Tech CSE (Fresher - 1st Year)')} &bull; C, Maths &amp; Problem Solving</p>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button class="btn-brutal btn-white" onclick="openFresherSetupModal(false)">⚙️ UPES SETUP</button>
          <button class="btn-brutal btn-white" onclick="navigateTo('quests')">Daily Quests</button>
          <button class="btn-brutal btn-coral" onclick="navigateTo('panic')">🚨 PANIC MODE</button>
        </div>
      </div>

      <!-- Quarter Stat 1: Daily Allowance (Sage Green) -->
      <div class="card-brutal stat-card-quarter" style="background:var(--pastel-sage);">
        <div class="card-header-row">
          <span style="font-family:var(--font-heading); font-size:12px; font-weight:800;">DAILY LIMIT</span>
          <span class="badge-retro">₹ / DAY</span>
        </div>
        <div class="stat-val-large">₹${fin.safeDaily.toFixed(0)}</div>
        <div class="stat-desc">₹${fin.remaining.toFixed(0)} balance remaining</div>
      </div>

      <!-- Quarter Stat 2: Attendance (Dusty Blue) -->
      <div class="card-brutal stat-card-quarter" style="background:var(--pastel-blue);">
        <div class="card-header-row">
          <span style="font-family:var(--font-heading); font-size:12px; font-weight:800;">ATTENDANCE</span>
          <span class="badge-retro">${dangerSubs > 0 ? 'ALERT' : 'SAFE'}</span>
        </div>
        <div class="stat-val-large">${overallAttendance.toFixed(1)}%</div>
        <div class="stat-desc">${totalAttended}/${totalClasses} lectures attended</div>
      </div>

      <!-- Quarter Stat 3: Study Time (Muted Yellow) -->
      <div class="card-brutal stat-card-quarter" style="background:var(--pastel-yellow);">
        <div class="card-header-row">
          <span style="font-family:var(--font-heading); font-size:12px; font-weight:800;">STUDY TIME</span>
          <span class="badge-retro">HOURS</span>
        </div>
        <div class="stat-val-large">${((appData.study_logs || []).reduce((a, b) => a + (b.minutes || 0), 150) / 60).toFixed(1)}h</div>
        <div class="stat-desc">${(appData.study_logs || []).length} sessions recorded</div>
      </div>

      <!-- Quarter Stat 4: Urgent Exams (Lavender) -->
      <div class="card-brutal stat-card-quarter" style="background:var(--pastel-lavender);">
        <div class="card-header-row">
          <span style="font-family:var(--font-heading); font-size:12px; font-weight:800;">EXAMS RADAR</span>
          <span class="badge-retro">ACADEMIC</span>
        </div>
        <div class="stat-val-large">${(appData.exams || []).length} EXAMS</div>
        <div class="stat-desc">${(appData.tasks || []).filter(t => !t.is_completed).length} assignments pending</div>
      </div>

      <!-- Daily Quests Preview Box (Span 7) -->
      <div class="card-brutal quests-preview-card">
        <div class="card-header-row">
          <span class="card-title-main">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
            TODAY'S ACTIVE QUESTS
          </span>
          <span class="badge-retro" style="background:var(--pastel-lavender); font-weight:800;">
            ${completedCount} / ${quests.length} COMPLETE
          </span>
        </div>

        <div class="quest-progress-track">
          <div class="quest-progress-fill" style="width: ${questPct}%;"></div>
        </div>

        <div>
          ${quests.slice(0, 3).map(q => {
            const done = isQuestCompleted(q.id);
            return `
              <div class="quest-item-box ${done ? 'completed' : ''}">
                <button class="quest-check-btn ${done ? 'checked' : ''}" onclick="toggleQuest('${q.id}')">
                  ${done ? '✓' : ''}
                </button>
                <div style="flex:1;">
                  <div class="quest-title-text">${escapeHtml(q.title)}</div>
                  <div class="quest-desc-text">${escapeHtml(q.desc)}</div>
                </div>
                <button class="btn-brutal btn-white btn-sm" onclick="(${q.action_fn.toString()})()">${q.action_label} →</button>
              </div>
            `;
          }).join('')}
        </div>

        <button class="btn-brutal btn-white" style="width:100%; margin-top:4px;" onclick="navigateTo('quests')">
          VIEW FULL QUEST BOARD (${quests.length}) →
        </button>
      </div>

      <!-- Panic Mode Quick Access Box (Span 5) -->
      <div class="card-brutal panic-callout-card">
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:10px;">
          <span style="font-size:20px;">🚨</span>
          <span style="font-family:var(--font-heading); font-size:18px; font-weight:900; color:#521212;">PANIC MODE SUBSYSTEM</span>
        </div>
        <p style="font-size:13.5px; color:#4A1C1C; line-height:1.45; margin-bottom:16px;">
          Too much happening at once? Activate Panic Mode to execute our C engine prioritisation matrix and generate an instant recovery plan.
        </p>
        <button class="btn-panic-trigger" style="width:100%;" onclick="navigateTo('panic')">
          ACTIVATE PANIC MODE →
        </button>
      </div>

    </div>
  `;

  container.innerHTML = html;
}

// ─── MODULE 2: FINANCE SENTINEL ──────────────────────────────────────────────
function renderFinanceView(container) {
  const fin = calculateFinancialMetrics();
  const settlements = calculateGreedySettlements(appData.friends || []);

  const categoryTotals = { Food: 0, Bills: 0, Academics: 0, Groceries: 0, Other: 0 };
  (appData.expenses || []).forEach(e => {
    const cat = e.category || 'Other';
    const amt = Number(e.amount) || 0;
    if (categoryTotals[cat] !== undefined) categoryTotals[cat] += amt;
    else categoryTotals.Other += amt;
  });

  const html = `
    <!-- Top Action Banner -->
    <div class="card-brutal" style="background:var(--pastel-sage); margin-bottom:20px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <h2 style="font-family:var(--font-heading); font-size:24px; font-weight:900; margin-bottom:4px;">FINANCE SENTINEL</h2>
          <p style="font-size:13.5px; color:#1E4620;">Monitor student cash flow, calculate safe daily limits, and settle shared debts.</p>
        </div>
        <div style="display:flex; gap:10px;">
          <button class="btn-brutal btn-white" onclick="openBudgetModal()">Set Monthly Budget</button>
          <button class="btn-brutal btn-sage" onclick="openAddExpenseModal()">+ Record Expense</button>
        </div>
      </div>
    </div>

    <!-- Financial Metrics Strip -->
    <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:18px; margin-bottom:20px;">
      <div class="card-brutal">
        <span class="badge-retro">TOTAL BUDGET</span>
        <div class="stat-val-large">₹${fin.budget.toFixed(2)}</div>
        <div class="stat-desc">Monthly allocated allowance</div>
      </div>

      <div class="card-brutal">
        <span class="badge-retro" style="background:var(--pastel-coral); color:#7A1919;">TOTAL EXPENDITURE</span>
        <div class="stat-val-large" style="color:#C62828;">₹${fin.totalSpent.toFixed(2)}</div>
        <div class="stat-desc">${((fin.totalSpent / (fin.budget || 1)) * 100).toFixed(1)}% of budget utilized</div>
      </div>

      <div class="card-brutal" style="background:var(--pastel-sage);">
        <span class="badge-retro" style="background:#FFFFFF;">SAFE DAILY ALLOWANCE</span>
        <div class="stat-val-large">₹${fin.safeDaily.toFixed(2)}</div>
        <div class="stat-desc">${fin.daysLeft} days remaining this month</div>
      </div>
    </div>

    <!-- Expense Splitting with Friends -->
    <div class="card-brutal" style="margin-bottom:20px;">
      <div class="card-header-row">
        <div>
          <h3 style="font-family:var(--font-heading); font-size:18px; font-weight:800;">SHARED EXPENSES &amp; BILL SPLITTER</h3>
          <p style="font-size:12.5px; color:var(--text-muted);">Splitwise-style equal group splits with C greedy debt minimization.</p>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn-brutal btn-white btn-sm" onclick="openAddFriendModal()">+ Add Friend</button>
          <button class="btn-brutal btn-sage btn-sm" onclick="openSplitBillModal()">Split Bill</button>
        </div>
      </div>

      <div style="display:flex; flex-wrap:wrap; gap:10px; margin:14px 0;">
        ${(appData.friends || []).map((f, idx) => `
          <div class="badge-retro" style="padding:8px 12px; font-size:13px; background:${f.balance > 0 ? 'var(--pastel-sage)' : (f.balance < 0 ? 'var(--pastel-coral)' : 'var(--surface-alt)')};">
            <span>${escapeHtml(f.name)}: <strong>${f.balance > 0 ? `+₹${f.balance.toFixed(2)} (owes you)` : (f.balance < 0 ? `-₹${Math.abs(f.balance).toFixed(2)} (you owe)` : 'settled')}</strong></span>
            <button style="border:none; background:transparent; cursor:pointer; font-weight:900; margin-left:6px;" onclick="deleteFriend(${idx})" title="Delete">&times;</button>
          </div>
        `).join('')}
      </div>

      ${settlements.length > 0 ? `
        <div style="background:var(--surface-alt); border:1.5px solid var(--border-dark); border-radius:8px; padding:14px; margin-top:10px;">
          <div style="font-family:var(--font-mono); font-size:11px; font-weight:700; color:var(--text-muted); margin-bottom:8px;">OPTIMIZED SETTLEMENT TRANSFERS:</div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${settlements.map(s => `
              <div style="display:flex; align-items:center; justify-content:space-between; font-size:13.5px;">
                <span><strong>${escapeHtml(s.from)}</strong> pays <strong>${escapeHtml(s.to)}</strong>: <span style="font-weight:800; font-family:var(--font-mono);">₹${s.amount.toFixed(2)}</span></span>
                <button class="btn-brutal btn-white btn-sm" onclick="settleTransfer(${s.fromIdx}, ${s.toIdx}, ${s.amount})">Mark Settled ✓</button>
              </div>
            `).join('')}
          </div>
        </div>
      ` : '<div style="font-size:13px; color:var(--text-muted);">All debts settled across your friends list.</div>'}
    </div>

    <!-- Expense Log Table -->
    <div class="card-brutal">
      <div class="card-header-row">
        <span class="card-title-main">Recent Recorded Transactions</span>
        <span class="badge-retro">${(appData.expenses || []).length} ITEMS</span>
      </div>

      <div style="overflow-x:auto;">
        <table style="width:100%; border-collapse:collapse; text-align:left; font-size:13px;">
          <thead>
            <tr style="border-bottom:2px solid var(--border-dark); font-family:var(--font-mono); font-size:11px; color:var(--text-muted);">
              <th style="padding:10px;">ITEM</th>
              <th style="padding:10px;">CATEGORY</th>
              <th style="padding:10px;">DATE</th>
              <th style="padding:10px;">AMOUNT</th>
              <th style="padding:10px; text-align:right;">ACTION</th>
            </tr>
          </thead>
          <tbody>
            ${(appData.expenses || []).map((e, idx) => `
              <tr style="border-bottom:1.5px solid var(--border-dark);">
                <td style="padding:10px; font-weight:700;">${escapeHtml(e.desc)}</td>
                <td style="padding:10px;"><span class="badge-retro" style="font-size:10px;">${escapeHtml(e.category || 'General')}</span></td>
                <td style="padding:10px; color:var(--text-muted); font-family:var(--font-mono);">${e.date || 'Today'}</td>
                <td style="padding:10px; font-weight:800; font-family:var(--font-mono);">₹${Number(e.amount).toFixed(2)}</td>
                <td style="padding:10px; text-align:right;">
                  <button class="btn-icon-logout" style="width:26px; height:26px; display:inline-flex;" onclick="deleteExpense(${idx})" title="Delete">&times;</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.innerHTML = html;
}

// ─── MODULE 3: STUDY HUB ─────────────────────────────────────────────────────
function renderStudyView(container) {
  const timerStr = formatSeconds(timerSecondsRemaining);

  const html = `
    <div class="study-hub-grid">
      
      <!-- Left: Retro Focus Timer -->
      <div class="focus-timer-box">
        <h3 style="font-family:var(--font-heading); font-size:22px; font-weight:900; margin-bottom:4px;">RETRO STUDY TIMER</h3>
        <p style="font-size:13px; color:#423A25; margin-bottom:14px;">Focused learning sessions with configurable duration.</p>

        <div style="display:flex; justify-content:center; gap:8px; margin-bottom:14px;">
          <button class="btn-brutal btn-white btn-sm ${timerMode === 'focus' ? 'btn-yellow' : ''}" onclick="switchTimerMode('focus')">Focus 25m</button>
          <button class="btn-brutal btn-white btn-sm ${timerMode === 'short_break' ? 'btn-yellow' : ''}" onclick="switchTimerMode('short_break')">Break 5m</button>
          <button class="btn-brutal btn-white btn-sm ${timerMode === 'long_break' ? 'btn-yellow' : ''}" onclick="switchTimerMode('long_break')">Long Break 15m</button>
        </div>

        <div style="margin-bottom:12px; text-align:left;">
          <label style="font-size:11px; font-weight:800; text-transform:uppercase;">Focus Subject:</label>
          <select id="studySubjectSelect" class="input-brutal" onchange="selectedStudySubject = this.value" style="margin-top:4px;">
            ${(appData.subjects || []).map(s => `
              <option value="${escapeHtml(s.name)}" ${selectedStudySubject === s.name ? 'selected' : ''}>${escapeHtml(s.name)}</option>
            `).join('')}
          </select>
        </div>

        <div class="retro-timer-clock" id="studyTimerDisplay">${timerStr}</div>

        <div style="display:flex; justify-content:center; gap:10px;">
          <button class="btn-brutal btn-white" id="btnStudyToggle" onclick="toggleMainTimer()">
            ${isTimerRunning ? 'PAUSE SESSION' : 'START SESSION'}
          </button>
          <button class="btn-brutal btn-white" onclick="resetMainTimer()">RESET</button>
          <button class="btn-brutal btn-white" onclick="logTimerSession()">LOG TIME</button>
        </div>
      </div>

      <!-- Right: Exams & Assignments -->
      <div style="display:flex; flex-direction:column; gap:20px;">
        
        <!-- Exam Radar -->
        <div class="card-brutal">
          <div class="card-header-row">
            <span class="card-title-main">EXAMINATION RADAR</span>
            <button class="btn-brutal btn-yellow btn-sm" onclick="openAddExamModal()">+ Add Exam</button>
          </div>

          <div style="display:flex; flex-direction:column; gap:8px;">
            ${(appData.exams || []).map((e, idx) => `
              <div style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:var(--surface-alt); border:1.5px solid var(--border-dark); border-radius:8px;">
                <div>
                  <div style="font-weight:800; font-size:14px;">${escapeHtml(e.subject)}</div>
                  <div style="font-size:11px; color:var(--text-muted);">Confidence: ${'★'.repeat(e.confidence || 3)}${'☆'.repeat(5 - (e.confidence || 3))}</div>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                  <span class="badge-retro" style="background:${e.days_left <= 3 ? 'var(--pastel-coral)' : 'var(--pastel-yellow)'};">In ${e.days_left}d</span>
                  <button class="btn-icon-logout" style="width:24px; height:24px;" onclick="deleteExam(${idx})" title="Delete">&times;</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Assignments Tracker -->
        <div class="card-brutal">
          <div class="card-header-row">
            <span class="card-title-main">ASSIGNMENTS &amp; DELIVERABLES</span>
            <button class="btn-brutal btn-yellow btn-sm" onclick="openAddTaskModal()">+ Add Assignment</button>
          </div>

          <div style="display:flex; flex-direction:column; gap:8px; max-height:220px; overflow-y:auto;">
            ${(appData.tasks || []).map((t, idx) => `
              <div style="display:flex; align-items:center; gap:10px; padding:10px 12px; background:var(--surface-alt); border:1.5px solid var(--border-dark); border-radius:8px;">
                <button class="quest-check-btn ${t.is_completed ? 'checked' : ''}" onclick="toggleTaskDone(${idx})">
                  ${t.is_completed ? '✓' : ''}
                </button>
                <div style="flex:1;">
                  <div style="font-weight:700; font-size:13.5px; ${t.is_completed ? 'text-decoration:line-through; color:var(--text-muted);' : ''}">${escapeHtml(t.title)}</div>
                  <div style="font-size:11px; color:var(--text-muted);">Due: in ${t.days_left} days</div>
                </div>
                <button class="btn-icon-logout" style="width:24px; height:24px;" onclick="deleteTask(${idx})" title="Delete">&times;</button>
              </div>
            `).join('')}
          </div>
        </div>

      </div>

    </div>
  `;

  container.innerHTML = html;
}

// ─── MODULE 4: ATTENDANCE TRACKER ───────────────────────────────────────────
function renderAttendanceView(container) {
  let totalAttended = 0, totalClasses = 0, dangerSubs = 0;
  (appData.subjects || []).forEach(s => {
    totalAttended += (s.attended || 0);
    totalClasses += (s.total || 0);
    if (calculateAttendanceMetrics(s).status === 'danger') dangerSubs++;
  });
  const overallPct = totalClasses > 0 ? ((totalAttended / totalClasses) * 100) : 0;

  const html = `
    <!-- Top Banner (Dusty Blue) -->
    <div class="card-brutal" style="background:var(--pastel-blue); margin-bottom:20px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <span class="badge-retro" style="background:#FFFFFF;">ACADEMIC REQUIREMENT: 75% CUTOFF</span>
          <h2 style="font-family:var(--font-heading); font-size:24px; font-weight:900; margin:4px 0;">OVERALL ATTENDANCE: ${overallPct.toFixed(1)}%</h2>
          <p style="font-size:13px; color:#1C344E;">
            Attended <strong>${totalAttended} of ${totalClasses}</strong> classes.
            ${dangerSubs > 0 ? `<span style="color:#A71B1B; font-weight:800;">(${dangerSubs} subject${dangerSubs === 1 ? '' : 's'} require recovery)</span>` : '<span style="font-weight:800;">(All safe above cutoff)</span>'}
          </p>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn-brutal btn-white" onclick="openFresherSetupModal(false)">⚙️ UPES Subjects Setup</button>
          <button class="btn-brutal btn-white" onclick="openAddSubjectModal()">+ Add Course</button>
        </div>
      </div>
    </div>

    <!-- Subject Cards Grid -->
    <div class="attendance-cards-grid">
      ${(appData.subjects || []).map((s, idx) => {
        const m = calculateAttendanceMetrics(s);
        const isSafe = m.status !== 'danger';

        let adviceText = '';
        if (m.needed > 0) {
          adviceText = `Must attend <strong>${m.needed} consecutive lectures</strong> to hit ${s.threshold || 75}%.`;
        } else if (m.bunks > 0) {
          adviceText = `You can safely bunk <strong>${m.bunks} lecture${m.bunks === 1 ? '' : 's'}</strong> without falling below ${s.threshold || 75}%.`;
        } else {
          adviceText = `Exact cutoff line reached. Attendance at risk if next class is missed.`;
        }

        return `
          <div class="subject-brutal-card">
            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
              <span style="font-weight:800; font-size:16px;">${escapeHtml(s.name)}</span>
              <span class="badge-retro" style="background:${isSafe ? 'var(--pastel-sage)' : 'var(--pastel-coral)'}; font-size:10px;">
                ${isSafe ? 'SAFE' : 'RECOVER'}
              </span>
            </div>

            <div class="att-stat-row">
              <span class="att-percent-display" style="color:${isSafe ? 'var(--text-main)' : '#B71C1C'};">${m.pct.toFixed(1)}%</span>
              <span style="font-family:var(--font-mono); font-size:12px; color:var(--text-muted);">${s.attended} / ${s.total} LECTURES</span>
            </div>

            <div class="att-track-bar">
              <div class="att-track-fill" style="width:${Math.min(100, m.pct)}%; background:${isSafe ? 'var(--pastel-sage)' : 'var(--coral-vibrant)'};"></div>
            </div>

            <div class="att-advice-callout">
              ${adviceText}
            </div>

            <div style="display:flex; gap:8px; margin-top:auto;">
              <button class="btn-brutal btn-sage btn-sm" style="flex:1;" onclick="markAttendance(${idx}, true)">+ Attended</button>
              <button class="btn-brutal btn-coral btn-sm" style="flex:1;" onclick="markAttendance(${idx}, false)">+ Missed</button>
              <button class="btn-icon-logout" style="width:30px; height:30px;" onclick="deleteSubject(${idx})" title="Delete">&times;</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  container.innerHTML = html;
}

// ─── MODULE 5: DAILY QUESTS ─────────────────────────────────────────────────
function renderQuestsView(container) {
  const quests = generateDailyQuests();
  const completedCount = quests.filter(q => isQuestCompleted(q.id)).length;
  const questPct = quests.length > 0 ? (completedCount / quests.length) * 100 : 0;

  const html = `
    <div class="card-brutal" style="background:var(--pastel-lavender); margin-bottom:20px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <div>
          <span class="badge-retro" style="background:#FFFFFF;">DAILY OBJECTIVES SUBSYSTEM</span>
          <h2 style="font-family:var(--font-heading); font-size:24px; font-weight:900; margin:4px 0;">DAILY QUEST LOG</h2>
          <p style="font-size:13px; color:#3A2F47;">Dynamic daily targets synthesized from your actual deadlines, budget, and attendance standings.</p>
        </div>
        <div class="badge-retro" style="font-size:14px; font-weight:800; background:#FFFFFF;">
          ${completedCount} / ${quests.length} QUESTS COMPLETED
        </div>
      </div>
    </div>

    <div class="card-brutal" style="margin-bottom:20px;">
      <div style="display:flex; justify-content:space-between; font-weight:800; font-size:13px; margin-bottom:8px;">
        <span>DAILY QUEST PROGRESS</span>
        <span>${Math.round(questPct)}%</span>
      </div>
      <div class="quest-progress-track">
        <div class="quest-progress-fill" style="width: ${questPct}%; background:var(--pastel-lavender);"></div>
      </div>
      <p style="font-size:12px; color:var(--text-muted);">
        Quests automatically complete as you perform matching actions across STUDENT.EXE modules, or you can manually tick them off.
      </p>
    </div>

    <div style="display:flex; flex-direction:column; gap:12px;">
      ${quests.map(q => {
        const done = isQuestCompleted(q.id);
        return `
          <div class="quest-item-box ${done ? 'completed' : ''}" style="padding:16px;">
            <button class="quest-check-btn ${done ? 'checked' : ''}" onclick="toggleQuest('${q.id}')">
              ${done ? '✓' : ''}
            </button>
            <div style="flex:1;">
              <div style="display:flex; align-items:center; gap:8px;">
                <span class="quest-title-text" style="font-size:15px;">${escapeHtml(q.title)}</span>
                <span class="badge-retro" style="font-size:10px;">${q.module.toUpperCase()}</span>
              </div>
              <div class="quest-desc-text" style="font-size:13px; margin-top:4px;">${escapeHtml(q.desc)}</div>
            </div>
            <button class="btn-brutal btn-white btn-sm" onclick="(${q.action_fn.toString()})()">${q.action_label} →</button>
          </div>
        `;
      }).join('')}
    </div>
  `;

  container.innerHTML = html;
}

// ─── MODULE 6: PANIC MODE RECOVERY SYSTEM ────────────────────────────────────
let panicResult = null;
let isScanning = false;

async function runPanicEngine() {
  isScanning = true;
  renderCurrentView();

  // Metrics payload
  const fin = calculateFinancialMetrics();
  const dangerSub = (appData.subjects || []).find(s => calculateAttendanceMetrics(s).status === 'danger');
  const m = dangerSub ? calculateAttendanceMetrics(dangerSub) : null;
  const urgentExam = (appData.exams || []).find(e => e.days_left <= 3);
  const tasksUrgent = (appData.tasks || []).filter(t => !t.is_completed && t.days_left <= 2).length;

  const payload = {
    budget: fin.budget,
    spent: fin.totalSpent,
    exams_urgent: urgentExam ? 1 : 0,
    tasks_urgent: tasksUrgent,
    subjects_danger: dangerSub ? 1 : 0,
    worst_consecutive_needed: m ? m.needed : 0,
    worst_subject: dangerSub ? dangerSub.name : 'All Courses',
    urgent_exam: urgentExam ? urgentExam.subject : 'Exams'
  };

  try {
    const res = await fetch('/api/panic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      panicResult = await res.json();
    }
  } catch (e) {
    // Fallback if offline
    panicResult = {
      status: 'ANALYSIS_COMPLETE',
      timestamp: '2026-11-24',
      safe_daily: fin.safeDaily,
      balance: fin.remaining,
      financial_condition: fin.remaining > 0 ? 'HEALTHY' : 'DEFICIT',
      priorities: [
        {
          rank: 1,
          level: 'HIGH',
          module: 'study',
          title: `Revise ${urgentExam ? urgentExam.subject : 'Priority Subjects'}`,
          reason: 'Exam in 3 days with low preparation confidence.',
          action_label: 'Open Study Hub'
        }
      ]
    };
  }

  // Artificial short scan sequence
  setTimeout(() => {
    isScanning = false;
    renderCurrentView();
  }, 450);
}

function renderPanicView(container) {
  const html = `
    <!-- Hero Activation Banner (Coral Red) -->
    <div class="panic-activation-hero">
      <div style="font-family:var(--font-mono); font-size:12px; font-weight:800; color:#5E1717; margin-bottom:6px;">
        DECISION-SUPPORT &amp; CRISIS ARBITRATION KERNEL
      </div>
      <h2 style="font-family:var(--font-heading); font-size:32px; font-weight:900; color:#421111; letter-spacing:-0.03em; margin-bottom:10px;">
        PANIC MODE SUBSYSTEM
      </h2>
      <p style="font-size:14px; color:#471919; max-width:600px; margin:0 auto 20px;">
        When multiple deadlines, low attendance, and budget strain collide, Panic Mode calculates exactly what requires immediate action today.
      </p>

      <button class="btn-panic-trigger" onclick="runPanicEngine()" ${isScanning ? 'disabled' : ''}>
        ${isScanning ? 'SCANNING SYSTEM MATRIX...' : 'RUN PRIORITISATION SCAN →'}
      </button>
    </div>

    <!-- Analysis Results Output -->
    ${panicResult ? `
      <div class="card-brutal" style="margin-bottom:20px;">
        <div class="card-header-row">
          <span class="card-title-main">SYSTEM ARBITRATION RESULTS</span>
          <span class="badge-retro badge-engine-online">C-99 ARBITRATION COMPLETE</span>
        </div>

        <div style="display:flex; flex-direction:column; gap:12px;">
          ${(panicResult.priorities || []).map(p => `
            <div class="priority-action-card">
              <span class="priority-badge-rank ${p.level === 'HIGH' ? 'priority-high' : (p.level === 'ATTENTION' ? 'priority-att' : 'priority-calm')}">
                PRIORITY 0${p.rank} — ${p.level}
              </span>
              <h4 style="font-family:var(--font-heading); font-size:17px; font-weight:900; margin-bottom:4px;">${escapeHtml(p.title)}</h4>
              <p style="font-size:13px; color:var(--text-muted); margin-bottom:12px;">${escapeHtml(p.reason)}</p>
              <button class="btn-brutal btn-white btn-sm" onclick="navigateTo('${p.module}')">
                ${escapeHtml(p.action_label)} →
              </button>
            </div>
          `).join('')}
        </div>

        <!-- Financial Condition Check -->
        <div style="margin-top:16px; padding:12px 16px; background:var(--surface-alt); border:1.5px solid var(--border-dark); border-radius:8px; display:flex; justify-content:space-between; align-items:center;">
          <div>
            <span style="font-weight:800; font-size:13px;">FINANCIAL RESERVE INTEGRITY:</span>
            <span style="font-size:12.5px; color:var(--text-muted); margin-left:8px;">${panicResult.financial_condition} (₹${panicResult.safe_daily.toFixed(0)}/day safe allowance)</span>
          </div>
          <button class="btn-brutal btn-white btn-sm" onclick="navigateTo('finance')">View Wallet</button>
        </div>
      </div>
    ` : `
      <div class="card-brutal" style="text-align:center; padding:40px;">
        <p style="font-size:14px; color:var(--text-muted);">
          Click <strong>RUN PRIORITISATION SCAN</strong> above to analyze your attendance, assignments, and budget with the C engine.
        </p>
      </div>
    `}
  `;

  container.innerHTML = html;
}

// ─── FOCUS TIMER ENGINE ──────────────────────────────────────────────────────
function formatSeconds(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateAllTimerDisplays() {
  const formatted = formatSeconds(timerSecondsRemaining);
  const studyDisp = document.getElementById('studyTimerDisplay');
  if (studyDisp) studyDisp.textContent = formatted;
}

function updateAllTimerButtons() {
  const studyBtn = document.getElementById('btnStudyToggle');
  if (studyBtn) studyBtn.textContent = isTimerRunning ? 'PAUSE SESSION' : 'START SESSION';
}

function toggleMainTimer() {
  if (isTimerRunning) {
    clearInterval(timerInterval);
    isTimerRunning = false;
    updateAllTimerButtons();
  } else {
    isTimerRunning = true;
    updateAllTimerButtons();
    timerInterval = setInterval(() => {
      if (timerSecondsRemaining > 0) {
        timerSecondsRemaining--;
        updateAllTimerDisplays();
      } else {
        clearInterval(timerInterval);
        isTimerRunning = false;
        updateAllTimerButtons();
        playGentleChime();
        showToast('Focus session complete!', 'success');
        
        const mins = Math.round(timerDurations[timerMode] / 60);
        openLogStudyModal(mins);
      }
    }, 1000);
  }
}

function resetMainTimer() {
  clearInterval(timerInterval);
  isTimerRunning = false;
  timerSecondsRemaining = timerDurations[timerMode];
  updateAllTimerDisplays();
  updateAllTimerButtons();
}

function switchTimerMode(mode) {
  timerMode = mode;
  resetMainTimer();
  renderCurrentView();
}

function logTimerSession() {
  const elapsed = timerDurations[timerMode] - timerSecondsRemaining;
  if (elapsed < 60) {
    showToast('Session must run at least 1 minute to log.', 'warning');
    return;
  }
  const mins = Math.round(elapsed / 60);
  openLogStudyModal(mins);
}

// ─── ACTIONS & CONTROLLERS ──────────────────────────────────────────────────
function markAttendance(idx, attended) {
  const s = appData.subjects[idx];
  s.total += 1;
  if (attended) s.attended += 1;
  saveData();
  renderCurrentView();
  showToast(`Attendance updated for ${s.name}`, 'success');
}

function deleteSubject(idx) {
  const s = appData.subjects[idx];
  if (confirm(`Remove "${s.name}" from tracker?`)) {
    appData.subjects.splice(idx, 1);
    saveData();
    renderCurrentView();
    showToast(`Removed ${s.name}`);
  }
}

function deleteExpense(idx) {
  const item = appData.expenses[idx];
  if (confirm(`Delete expense "${item.desc}" (₹${item.amount})?`)) {
    appData.expenses.splice(idx, 1);
    saveData();
    renderCurrentView();
    showToast('Expense removed.');
  }
}

function deleteFriend(idx) {
  const f = appData.friends[idx];
  if (Math.abs(f.balance) > 0.01) {
    if (!confirm(`${f.name} has an unsettled balance of ₹${f.balance.toFixed(2)}. Delete anyway?`)) return;
  }
  appData.friends.splice(idx, 1);
  saveData();
  renderCurrentView();
  showToast(`Removed ${f.name} from friends.`);
}

function settleTransfer(fromIdx, toIdx, amount) {
  const fFrom = appData.friends[fromIdx];
  const fTo = appData.friends[toIdx];
  if (!fFrom || !fTo) return;

  if (confirm(`Mark settlement of ₹${amount.toFixed(2)} from ${fFrom.name} to ${fTo.name} as complete?`)) {
    fFrom.balance += Number(amount);
    fTo.balance -= Number(amount);
    saveData();
    renderCurrentView();
    showToast(`Settled ₹${amount.toFixed(2)} between ${fFrom.name} and ${fTo.name}.`, 'success');
  }
}

function toggleTaskDone(idx) {
  const t = appData.tasks[idx];
  t.is_completed = !t.is_completed;
  saveData();
  renderCurrentView();
  showToast(t.is_completed ? `Completed "${t.title}"` : `Reopened "${t.title}"`, 'success');
}

function deleteTask(idx) {
  const t = appData.tasks[idx];
  if (confirm(`Delete assignment "${t.title}"?`)) {
    appData.tasks.splice(idx, 1);
    saveData();
    renderCurrentView();
    showToast('Assignment removed.');
  }
}

function deleteExam(idx) {
  const e = appData.exams[idx];
  if (confirm(`Remove "${e.subject}" from exam radar?`)) {
    appData.exams.splice(idx, 1);
    saveData();
    renderCurrentView();
    showToast('Exam removed.');
  }
}

// ─── REUSABLE MODALS ────────────────────────────────────────────────────────
let currentModalAction = null;

function openModal(title, bodyHtml, submitLabel, actionFn) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = bodyHtml;
  document.getElementById('modalSubmitBtn').textContent = submitLabel || 'Save';
  currentModalAction = actionFn;
  document.getElementById('modalBackdrop').classList.add('active');
}

function closeModal() {
  document.getElementById('modalBackdrop').classList.remove('active');
  currentModalAction = null;
}

function handleModalSubmit(e) {
  e.preventDefault();
  if (typeof currentModalAction === 'function') {
    const success = currentModalAction();
    if (success === false) return;
  }
  closeModal();
}

function openFresherSetupModal(isFirstTime = false) {
  if (!appData) return;
  const s1 = (appData.subjects && appData.subjects[0]) ? appData.subjects[0] : { name: 'C Programming', attended: 18, total: 22 };
  const s2 = (appData.subjects && appData.subjects[1]) ? appData.subjects[1] : { name: 'Engineering Mathematics', attended: 14, total: 20 };
  const s3 = (appData.subjects && appData.subjects[2]) ? appData.subjects[2] : { name: 'Problem Solving', attended: 19, total: 22 };

  const modalHtml = `
    <div style="background:var(--pastel-yellow); padding:12px; border:var(--border-width) solid var(--border-dark); margin-bottom:16px;">
      <div style="font-weight:800; font-family:var(--font-heading); font-size:13.5px; margin-bottom:4px;">
        🎓 ${isFirstTime ? 'NEW FRESHER ONBOARDING WIZARD' : 'UPES B.TECH CSE PROFILE &amp; SUBJECT SETUP'}
      </div>
      <div style="font-size:12px; line-height:1.4;">
        Welcome to UPES Dehradun! Customize your starting core subjects, initial attendance tallies, and monthly survival allowance.
      </div>
    </div>

    <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
      <div class="form-group-brutal" style="margin:0;">
        <label>Player / Student Name</label>
        <input type="text" id="setupStudentName" class="input-brutal" value="${escapeHtml(appData.student_name || currentUser.name || 'Arjun Sharma')}" required>
      </div>
      <div class="form-group-brutal" style="margin:0;">
        <label>Monthly Budget (₹)</label>
        <input type="number" id="setupBudget" class="input-brutal" value="${appData.budget || 7500}" min="500" step="100" required>
      </div>
    </div>

    <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:14px;">
      <div class="form-group-brutal" style="margin:0;">
        <label>University / College</label>
        <input type="text" id="setupUniversity" class="input-brutal" value="${escapeHtml(appData.university || 'UPES Dehradun')}" required>
      </div>
      <div class="form-group-brutal" style="margin:0;">
        <label>Program / Branch</label>
        <input type="text" id="setupProgram" class="input-brutal" value="${escapeHtml(appData.program || 'B.Tech CSE (Fresher - 1st Year)')}" required>
      </div>
    </div>

    <div style="font-family:var(--font-heading); font-size:13px; font-weight:800; margin-bottom:8px; border-bottom:2px dashed var(--border-dark); padding-bottom:4px;">
      📚 CORE 3 SUBJECTS &amp; STARTING ATTENDANCE
    </div>

    <!-- Subject 1: C Programming -->
    <div style="background:var(--pastel-blue); padding:10px; border:var(--border-width) solid var(--border-dark); margin-bottom:10px;">
      <div style="font-weight:800; font-size:12px; margin-bottom:6px;">SUBJECT 1: C PROGRAMMING</div>
      <div style="display:grid; grid-template-columns:2fr 1fr 1fr; gap:8px;">
        <input type="text" id="sub1Name" class="input-brutal" value="${escapeHtml(s1.name || 'C Programming')}" placeholder="Subject 1 Name" required>
        <input type="number" id="sub1Attended" class="input-brutal" value="${s1.attended ?? 18}" placeholder="Attended" min="0" required>
        <input type="number" id="sub1Total" class="input-brutal" value="${s1.total ?? 22}" placeholder="Total" min="1" required>
      </div>
    </div>

    <!-- Subject 2: Maths -->
    <div style="background:var(--pastel-sage); padding:10px; border:var(--border-width) solid var(--border-dark); margin-bottom:10px;">
      <div style="font-weight:800; font-size:12px; margin-bottom:6px;">SUBJECT 2: ENGINEERING MATHEMATICS</div>
      <div style="display:grid; grid-template-columns:2fr 1fr 1fr; gap:8px;">
        <input type="text" id="sub2Name" class="input-brutal" value="${escapeHtml(s2.name || 'Engineering Mathematics')}" placeholder="Subject 2 Name" required>
        <input type="number" id="sub2Attended" class="input-brutal" value="${s2.attended ?? 14}" placeholder="Attended" min="0" required>
        <input type="number" id="sub2Total" class="input-brutal" value="${s2.total ?? 20}" placeholder="Total" min="1" required>
      </div>
    </div>

    <!-- Subject 3: Problem Solving -->
    <div style="background:var(--pastel-lavender); padding:10px; border:var(--border-width) solid var(--border-dark); margin-bottom:14px;">
      <div style="font-weight:800; font-size:12px; margin-bottom:6px;">SUBJECT 3: PROBLEM SOLVING</div>
      <div style="display:grid; grid-template-columns:2fr 1fr 1fr; gap:8px;">
        <input type="text" id="sub3Name" class="input-brutal" value="${escapeHtml(s3.name || 'Problem Solving')}" placeholder="Subject 3 Name" required>
        <input type="number" id="sub3Attended" class="input-brutal" value="${s3.attended ?? 19}" placeholder="Attended" min="0" required>
        <input type="number" id="sub3Total" class="input-brutal" value="${s3.total ?? 22}" placeholder="Total" min="1" required>
      </div>
    </div>

    <div style="display:flex; justify-content:space-between; align-items:center; font-size:11px; color:var(--text-muted);">
      <button type="button" class="btn-brutal btn-white" style="font-size:11px; padding:6px 10px;" onclick="loadDefaultUpesFresherPresets()">⚡ RESET TO UPES PRESETS</button>
      <span>Min attendance cutoff: <strong>75%</strong></span>
    </div>
  `;

  openModal(
    isFirstTime ? '🎮 FRESHER SETUP WIZARD' : '⚙️ UPES CSE PROFILE &amp; SUBJECT SETUP',
    modalHtml,
    '💾 INITIALIZE &amp; SAVE',
    () => {
      const name = document.getElementById('setupStudentName').value.trim();
      const budget = parseFloat(document.getElementById('setupBudget').value) || 7500;
      const university = document.getElementById('setupUniversity').value.trim() || 'UPES Dehradun';
      const program = document.getElementById('setupProgram').value.trim() || 'B.Tech CSE (Fresher - 1st Year)';

      const n1 = document.getElementById('sub1Name').value.trim() || 'C Programming';
      const a1 = parseInt(document.getElementById('sub1Attended').value) || 0;
      const t1 = parseInt(document.getElementById('sub1Total').value) || 1;

      const n2 = document.getElementById('sub2Name').value.trim() || 'Engineering Mathematics';
      const a2 = parseInt(document.getElementById('sub2Attended').value) || 0;
      const t2 = parseInt(document.getElementById('sub2Total').value) || 1;

      const n3 = document.getElementById('sub3Name').value.trim() || 'Problem Solving';
      const a3 = parseInt(document.getElementById('sub3Attended').value) || 0;
      const t3 = parseInt(document.getElementById('sub3Total').value) || 1;

      if (!name) {
        showToast('Student name cannot be empty', 'warning');
        return false;
      }
      if (t1 < a1 || t2 < a2 || t3 < a3) {
        showToast('Total classes cannot be less than attended classes', 'warning');
        return false;
      }

      appData.student_name = name;
      if (currentUser) currentUser.name = name;
      appData.budget = budget;
      appData.university = university;
      appData.program = program;
      appData.is_setup_completed = true;

      appData.subjects = [
        { id: 1, name: n1, attended: a1, total: t1, credits: 4, threshold: 75 },
        { id: 2, name: n2, attended: a2, total: t2, credits: 4, threshold: 75 },
        { id: 3, name: n3, attended: a3, total: t3, credits: 3, threshold: 75 }
      ];

      // Keep exams in sync with subject names
      if (appData.exams && appData.exams.length >= 3) {
        appData.exams[0].subject = n1;
        appData.exams[1].subject = n2;
        appData.exams[2].subject = n3;
      }

      saveData();
      if (currentUser) {
        localStorage.setItem(AUTH_KEY, JSON.stringify(currentUser));
        const nameEl = document.getElementById('userNameLabel');
        const avatarEl = document.getElementById('sidebarAvatar');
        if (nameEl) nameEl.textContent = name;
        if (avatarEl) avatarEl.textContent = getInitials(name);
      }

      playSfx('level-up');
      showToast('🎮 UPES Survival Profile Configured Successfully!', 'success');
      renderCurrentView();
      return true;
    }
  );
}

function loadDefaultUpesFresherPresets() {
  const elName = document.getElementById('setupStudentName');
  const elBudg = document.getElementById('setupBudget');
  const elUniv = document.getElementById('setupUniversity');
  const elProg = document.getElementById('setupProgram');

  const elS1 = document.getElementById('sub1Name');
  const elA1 = document.getElementById('sub1Attended');
  const elT1 = document.getElementById('sub1Total');

  const elS2 = document.getElementById('sub2Name');
  const elA2 = document.getElementById('sub2Attended');
  const elT2 = document.getElementById('sub2Total');

  const elS3 = document.getElementById('sub3Name');
  const elA3 = document.getElementById('sub3Attended');
  const elT3 = document.getElementById('sub3Total');

  if (elName) elName.value = 'Arjun Sharma';
  if (elBudg) elBudg.value = 7500;
  if (elUniv) elUniv.value = 'UPES Dehradun';
  if (elProg) elProg.value = 'B.Tech CSE (Fresher - 1st Year)';

  if (elS1) elS1.value = 'C Programming';
  if (elA1) elA1.value = 18;
  if (elT1) elT1.value = 22;

  if (elS2) elS2.value = 'Engineering Mathematics';
  if (elA2) elA2.value = 14;
  if (elT2) elT2.value = 20;

  if (elS3) elS3.value = 'Problem Solving';
  if (elA3) elA3.value = 19;
  if (elT3) elT3.value = 22;

  showToast('⚡ UPES B.Tech CSE defaults loaded!', 'info');
}

function openAddExpenseModal() {
  const html = `
    <div class="form-group-brutal">
      <label>Description</label>
      <input type="text" id="expDesc" class="input-brutal" placeholder="e.g. Canteen Lunch, Stationery" required>
    </div>
    <div class="form-group-brutal">
      <label>Amount (₹)</label>
      <input type="number" id="expAmount" class="input-brutal" placeholder="150" step="0.5" required>
    </div>
    <div class="form-group-brutal">
      <label>Category</label>
      <select id="expCategory" class="input-brutal">
        <option value="Food">Food &amp; Canteen</option>
        <option value="Groceries">Groceries &amp; Daily</option>
        <option value="Bills">Hostel &amp; Utilities</option>
        <option value="Academics">Academics &amp; Printing</option>
        <option value="Other">Other Personal</option>
      </select>
    </div>
  `;
  openModal('RECORD EXPENSE', html, 'SAVE TRANSACTION', () => {
    const desc = document.getElementById('expDesc').value.trim();
    const amount = parseFloat(document.getElementById('expAmount').value);
    const category = document.getElementById('expCategory').value;
    if (!desc || isNaN(amount) || amount <= 0) {
      showToast('Please enter a valid description and positive amount', 'warning');
      return false;
    }
    appData.expenses.unshift({
      id: Date.now(),
      desc,
      amount,
      category,
      date: new Date().toISOString().split('T')[0]
    });
    saveData();
    renderCurrentView();
    showToast('Expense recorded successfully.', 'success');
    return true;
  });
}

function openBudgetModal() {
  const html = `
    <div class="form-group-brutal">
      <label>Monthly Student Budget (₹)</label>
      <input type="number" id="inputBudget" class="input-brutal" value="${appData.budget || 7500}" required>
    </div>
  `;
  openModal('SET MONTHLY BUDGET', html, 'UPDATE BUDGET', () => {
    const val = parseFloat(document.getElementById('inputBudget').value);
    if (isNaN(val) || val <= 0) {
      showToast('Please enter a valid monthly budget', 'warning');
      return false;
    }
    appData.budget = val;
    saveData();
    renderCurrentView();
    showToast('Monthly budget updated.', 'success');
    return true;
  });
}

function openAddFriendModal() {
  const html = `
    <div class="form-group-brutal">
      <label>Friend Name</label>
      <input type="text" id="friendName" class="input-brutal" placeholder="e.g. Rohan" required>
    </div>
    <div class="form-group-brutal">
      <label>Initial Balance (₹) [Positive = They owe you, Negative = You owe them]</label>
      <input type="number" id="friendBalance" class="input-brutal" placeholder="0" step="0.5" value="0">
    </div>
  `;
  openModal('ADD FRIEND TO SPLITTER', html, 'ADD FRIEND', () => {
    const name = document.getElementById('friendName').value.trim();
    const balance = parseFloat(document.getElementById('friendBalance').value) || 0;
    if (!name) {
      showToast('Friend name cannot be empty', 'warning');
      return false;
    }
    appData.friends.push({ id: Date.now(), name, balance });
    saveData();
    renderCurrentView();
    showToast(`Added ${name} to friends list.`, 'success');
    return true;
  });
}

function openSplitBillModal() {
  if (!appData.friends || appData.friends.length === 0) {
    showToast('Add friends first before splitting a bill.', 'warning');
    return;
  }
  const html = `
    <div class="form-group-brutal">
      <label>Bill Description</label>
      <input type="text" id="splitDesc" class="input-brutal" placeholder="e.g. Dinner, Uber Cab" required>
    </div>
    <div class="form-group-brutal">
      <label>Total Bill Amount (₹)</label>
      <input type="number" id="splitTotal" class="input-brutal" placeholder="600" step="0.5" required>
    </div>
    <div class="form-group-brutal">
      <label>Who Paid?</label>
      <select id="splitPayer" class="input-brutal">
        <option value="you">You (Paid by Me)</option>
        ${appData.friends.map(f => `<option value="${escapeHtml(f.name)}">${escapeHtml(f.name)}</option>`).join('')}
      </select>
    </div>
    <div class="form-group-brutal">
      <label>Select Friends Involved (Equal Split)</label>
      <div style="display:flex; flex-direction:column; gap:6px; margin-top:6px;">
        <label style="font-weight:700;"><input type="checkbox" id="splitIncludeSelf" checked> Include You (Me)</label>
        ${appData.friends.map(f => `
          <label style="font-weight:700;"><input type="checkbox" class="friend-split-cb" value="${escapeHtml(f.name)}" checked> ${escapeHtml(f.name)}</label>
        `).join('')}
      </div>
    </div>
  `;
  openModal('SPLIT GROUP EXPENSE', html, 'RECORD SPLIT', () => {
    const total = parseFloat(document.getElementById('splitTotal').value);
    const desc = document.getElementById('splitDesc').value.trim();
    const payer = document.getElementById('splitPayer').value;
    const includeSelf = document.getElementById('splitIncludeSelf').checked;

    if (!desc || isNaN(total) || total <= 0) {
      showToast('Please enter a valid bill description and amount', 'warning');
      return false;
    }

    const checkedBoxes = Array.from(document.querySelectorAll('.friend-split-cb:checked')).map(cb => cb.value);
    const numPeople = checkedBoxes.length + (includeSelf ? 1 : 0);

    if (numPeople === 0) {
      showToast('Please select at least one person for the split', 'warning');
      return false;
    }

    const share = total / numPeople;

    if (payer === 'you') {
      checkedBoxes.forEach(fname => {
        const fr = appData.friends.find(x => x.name === fname);
        if (fr) fr.balance += share;
      });
      appData.expenses.unshift({
        id: Date.now(),
        desc: `${desc} (My share of split)`,
        amount: includeSelf ? share : 0,
        category: 'Food',
        date: new Date().toISOString().split('T')[0]
      });
    } else {
      const payingFriend = appData.friends.find(x => x.name === payer);
      if (payingFriend && includeSelf) {
        payingFriend.balance -= share;
      }
      checkedBoxes.forEach(fname => {
        if (fname !== payer) {
          const fr = appData.friends.find(x => x.name === fname);
          if (fr && payingFriend) {
            fr.balance -= share;
            payingFriend.balance += share;
          }
        }
      });
    }

    saveData();
    renderCurrentView();
    showToast('Split recorded and debt settlements updated!', 'success');
    return true;
  });
}

function openAddTaskModal() {
  const html = `
    <div class="form-group-brutal">
      <label>Assignment / Task Title</label>
      <input type="text" id="taskTitle" class="input-brutal" placeholder="e.g. C Programming Pointers Assignment" required>
    </div>
    <div class="form-group-brutal">
      <label>Due in Days</label>
      <input type="number" id="taskDays" class="input-brutal" placeholder="2" value="2" required>
    </div>
    <div class="form-group-brutal">
      <label>Priority</label>
      <select id="taskPriority" class="input-brutal">
        <option value="urgent">Urgent</option>
        <option value="normal" selected>Normal</option>
        <option value="low">Low</option>
      </select>
    </div>
  `;
  openModal('ADD ACADEMIC DELIVERABLE', html, 'SAVE DELIVERABLE', () => {
    const title = document.getElementById('taskTitle').value.trim();
    const days = parseInt(document.getElementById('taskDays').value) || 1;
    const priority = document.getElementById('taskPriority').value;
    if (!title) {
      showToast('Title cannot be empty', 'warning');
      return false;
    }
    appData.tasks.unshift({
      id: Date.now(),
      title,
      days_left: days,
      priority,
      is_completed: false
    });
    saveData();
    renderCurrentView();
    showToast('Assignment added.', 'success');
    return true;
  });
}

function openAddExamModal() {
  const html = `
    <div class="form-group-brutal">
      <label>Course / Subject Name</label>
      <input type="text" id="examSubject" class="input-brutal" placeholder="e.g. Operating Systems" required>
    </div>
    <div class="form-group-brutal">
      <label>Days Left Until Examination</label>
      <input type="number" id="examDays" class="input-brutal" placeholder="5" value="5" required>
    </div>
    <div class="form-group-brutal">
      <label>Confidence Level (1-5)</label>
      <select id="examConfidence" class="input-brutal">
        <option value="1">1 - Panicking (Needs immediate focus)</option>
        <option value="2">2 - Low confidence</option>
        <option value="3" selected>3 - Moderate</option>
        <option value="4">4 - High confidence</option>
        <option value="5">5 - Completely prepared</option>
      </select>
    </div>
  `;
  openModal('ADD EXAMINATION TO RADAR', html, 'SAVE EXAMINATION', () => {
    const subject = document.getElementById('examSubject').value.trim();
    const days = parseInt(document.getElementById('examDays').value) || 1;
    const confidence = parseInt(document.getElementById('examConfidence').value) || 3;
    if (!subject) {
      showToast('Subject name cannot be empty', 'warning');
      return false;
    }
    appData.exams.push({ id: Date.now(), subject, days_left: days, confidence });
    saveData();
    renderCurrentView();
    showToast(`Exam scheduled for ${subject}.`, 'success');
    return true;
  });
}

function openAddSubjectModal() {
  const html = `
    <div class="form-group-brutal">
      <label>Course Name</label>
      <input type="text" id="subName" class="input-brutal" placeholder="e.g. Database Systems" required>
    </div>
    <div class="form-group-brutal">
      <label>Conducted Classes Attended</label>
      <input type="number" id="subAttended" class="input-brutal" value="20" required>
    </div>
    <div class="form-group-brutal">
      <label>Total Classes Held</label>
      <input type="number" id="subTotal" class="input-brutal" value="24" required>
    </div>
    <div class="form-group-brutal">
      <label>Cutoff Threshold Percentage (%)</label>
      <input type="number" id="subThreshold" class="input-brutal" value="75" required>
    </div>
  `;
  openModal('ADD SUBJECT TO TRACKER', html, 'SAVE SUBJECT', () => {
    const name = document.getElementById('subName').value.trim();
    const attended = parseInt(document.getElementById('subAttended').value) || 0;
    const total = parseInt(document.getElementById('subTotal').value) || 0;
    const threshold = parseInt(document.getElementById('subThreshold').value) || 75;
    
    if (!name) {
      showToast('Course name cannot be empty', 'warning');
      return false;
    }
    if (attended > total) {
      showToast('Attended classes cannot exceed total classes held', 'warning');
      return false;
    }
    appData.subjects.push({
      id: Date.now(),
      name,
      attended,
      total,
      credits: 3,
      threshold
    });
    saveData();
    renderCurrentView();
    showToast(`Added ${name} to Attendance Tracker.`, 'success');
    return true;
  });
}

function openLogStudyModal(defaultMinutes) {
  const html = `
    <div class="form-group-brutal">
      <label>Subject</label>
      <select id="logSubject" class="input-brutal">
        ${(appData.subjects || []).map(s => `
          <option value="${escapeHtml(s.name)}" ${selectedStudySubject === s.name ? 'selected' : ''}>${escapeHtml(s.name)}</option>
        `).join('')}
      </select>
    </div>
    <div class="form-group-brutal">
      <label>Duration (Minutes)</label>
      <input type="number" id="logMinutes" class="input-brutal" value="${defaultMinutes || 25}" required>
    </div>
  `;
  openModal('LOG COMPLETED STUDY SESSION', html, 'SAVE RECORD', () => {
    const subj = document.getElementById('logSubject').value;
    const mins = parseInt(document.getElementById('logMinutes').value) || 0;
    if (mins <= 0) {
      showToast('Please enter a positive duration in minutes', 'warning');
      return false;
    }
    const existing = (appData.study_logs || []).find(l => l.subject === subj);
    if (existing) {
      existing.minutes += mins;
    } else {
      if (!appData.study_logs) appData.study_logs = [];
      appData.study_logs.push({ subject: subj, minutes: mins });
    }
    saveData();
    renderCurrentView();
    showToast(`Logged ${mins} minutes of ${subj}!`, 'success');
    return true;
  });
}

// ─── UTILITIES & TOASTS ──────────────────────────────────────────────────────
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast-brutal`;
  if (type === 'success') toast.style.background = 'var(--pastel-sage)';
  else if (type === 'error') toast.style.background = 'var(--pastel-coral)';
  else if (type === 'warning') toast.style.background = 'var(--pastel-yellow)';

  toast.innerHTML = `
    <span>${escapeHtml(message)}</span>
  `;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 240);
  }, 2800);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
