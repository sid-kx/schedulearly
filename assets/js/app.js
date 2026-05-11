const $ = (q, s = document) => s.querySelector(q);
const $$ = (q, s = document) => [...s.querySelectorAll(q)];

const store = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    localStorage.setItem(k, JSON.stringify(v));
  }
};

const defaults = {
  shifts: [
    { code: 'D', name: 'Day Shift', start: '07:00', end: '15:00', color: 'blue' },
    { code: 'E', name: 'Evening Shift', start: '15:00', end: '23:00', color: 'amber' },
    { code: 'N', name: 'Night Shift', start: '23:00', end: '07:00', color: 'indigo' },
    { code: 'OFF', name: 'Off Day', start: '', end: '', color: 'green' }
  ],
  schedule: {},
  notes: [],
  vault: [],
  reminders: [],
  user: { name: 'Sidhant', email: 'sidkam127@gmail.com' }
};

function initStore() {
  for (const k in defaults) {
    if (localStorage.getItem('sch_' + k) === null) store.set('sch_' + k, defaults[k]);
  }
}

function data(k) {
  return store.get('sch_' + k, defaults[k]);
}

function save(k, v) {
  store.set('sch_' + k, v);
}

function toast(msg) {
  let t = $('.toast') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast' }));
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2100);
}

function protect() {
  if (document.body.dataset.protected && !localStorage.getItem('sch_logged')) location.href = 'login.html';
}

function loginDemo(e) {
  e?.preventDefault();
  localStorage.setItem('sch_logged', '1');
  toast('Logged in');
  setTimeout(() => location.href = 'dashboard.html', 350);
}

function logout() {
  localStorage.removeItem('sch_logged');
  location.href = 'index.html';
}

function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

let calDate = new Date();

function renderCalendar() {
  const root = $('#calendar');
  if (!root) return;
  const y = calDate.getFullYear(), m = calDate.getMonth();
  $('#monthLabel').textContent = calDate.toLocaleDateString('en-CA', { month: 'long', year: 'numeric' });
  const first = new Date(y, m, 1),
    start = first.getDay(),
    days = new Date(y, m + 1, 0).getDate(),
    prevDays = new Date(y, m, 0).getDate();
  const sched = data('schedule');
  const shifts = data('shifts');
  let html = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="weekday">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    let num = i - start + 1, off = false, show = num;
    if (num < 1) {
      show = prevDays + num;
      off = true;
    } else if (num > days) {
      show = num - days;
      off = true;
    }
    const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(num).padStart(2, '0')}`;
    const code = !off ? sched[iso] : null;
    const sh = shifts.find(x => x.code === code);
    html += `<div class="day ${off ? 'off' : ''}" data-date="${iso}"><div class="day-num">${show}</div>${code ? `<span class="shift-tag ${code}" data-code="${code}"><span class="shift-code">${code}</span><span class="shift-time"> ${sh?.start || ''}${sh?.end ? '–' + sh.end : ''}</span></span>` : ''}</div>`;
  }
  root.innerHTML = html;
  $$('.day:not(.off)', root).forEach(d => d.onclick = () => openShiftModal(d.dataset.date));
  renderUpcoming();
}

function changeMonth(n) {
  calDate.setMonth(calDate.getMonth() + n);
  renderCalendar();
}

function openShiftModal(date) {
  const modal = $('#shiftModal');
  if (!modal) return;
  $('#selectedDate').textContent = new Date(date + 'T12:00').toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' });
  $('#dateInput').value = date;
  const sel = $('#shiftSelect');
  sel.innerHTML = data('shifts').map(s => `<option value="${s.code}">${s.code} — ${s.name} ${s.start ? `(${s.start}-${s.end})` : ''}</option>`).join('');
  sel.value = data('schedule')[date] || data('shifts')[0]?.code;
  modal.classList.add('show');
}

function closeModal(id) {
  $('#' + id)?.classList.remove('show');
}

function saveShift(e) {
  e.preventDefault();
  const date = $('#dateInput').value, code = $('#shiftSelect').value;
  const sched = data('schedule');
  sched[date] = code;
  save('schedule', sched);
  closeModal('shiftModal');
  renderCalendar();
  toast('Shift saved');
}

function deleteShift() {
  const date = $('#dateInput').value;
  const sched = data('schedule');
  delete sched[date];
  save('schedule', sched);
  closeModal('shiftModal');
  renderCalendar();
  toast('Shift deleted');
}

function renderUpcoming() {
  const el = $('#upcomingList');
  if (!el) return;
  const sched = data('schedule'), shifts = data('shifts');
  const today = new Date();
  const rows = Object.keys(sched)
    .filter(d => new Date(d + 'T12:00') >= new Date(today.toDateString()))
    .sort()
    .slice(0, 5)
    .map(d => {
      const sh = shifts.find(x => x.code === sched[d]);
      return `<div class="list-item"><div><b>${new Date(d + 'T12:00').toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' })}</b><p>${sh?.name || sched[d]} ${sh?.start ? `• ${sh.start}–${sh.end}` : ''}</p></div><span class="badge">${sched[d]}</span></div>`;
    }).join('');
  el.innerHTML = rows || '<div class="empty">No upcoming shifts yet.</div>';
}

function renderShifts() {
  const el = $('#shiftList');
  if (!el) return;
  el.innerHTML = data('shifts').map((s, i) => `<div class="list-item"><div><b>${s.code} — ${s.name}</b><p>${s.start && s.end ? `${s.start} to ${s.end}` : 'No time set'}</p></div><button class="btn danger small" onclick="removeShift(${i})">Delete</button></div>`).join('');
}

function addShift(e) {
  e.preventDefault();
  let arr = data('shifts');
  arr.push({ code: $('#code').value.toUpperCase(), name: $('#name').value, start: $('#start').value, end: $('#end').value, color: 'blue' });
  save('shifts', arr);
  e.target.reset();
  renderShifts();
  toast('Shift type added');
}

function removeShift(i) {
  let arr = data('shifts');
  arr.splice(i, 1);
  save('shifts', arr);
  renderShifts();
  toast('Shift type deleted');
}

function renderNotes() {
  const el = $('#noteList');
  if (!el) return;
  el.innerHTML = data('notes').map((n, i) => `<div class="card"><div class="section-title"><h3>${n.title}</h3><button class="btn danger small" onclick="delItem('notes',${i});renderNotes()">Delete</button></div><p class="muted">${n.body}</p><button class="btn small" onclick="emailPlaceholder('${n.title.replaceAll("'", "")}')">Save to email</button></div>`).join('') || '<div class="empty">No notes saved yet.</div>';
}

function addNote(e) {
  e.preventDefault();
  let arr = data('notes');
  arr.unshift({ title: $('#noteTitle').value, body: $('#noteBody').value, created: Date.now() });
  save('notes', arr);
  e.target.reset();
  renderNotes();
  toast('Note saved');
}

function renderVault() {
  const el = $('#vaultList');
  if (!el) return;
  el.innerHTML = data('vault').map((v, i) => `<div class="list-item"><div><b>${v.label}</b><p>${v.username} • ${v.password ? '••••••••' : 'No password'}</p></div><div><button class="btn small" onclick="navigator.clipboard?.writeText('${(v.password || '').replaceAll("'", "")}');toast('Copied')">Copy</button> <button class="btn danger small" onclick="delItem('vault',${i});renderVault()">Delete</button></div></div>`).join('') || '<div class="empty">No vault entries yet. For real passwords, connect encryption before launch.</div>';
}

function addVault(e) {
  e.preventDefault();
  let arr = data('vault');
  arr.unshift({ label: $('#vLabel').value, username: $('#vUser').value, password: $('#vPass').value });
  save('vault', arr);
  e.target.reset();
  renderVault();
  toast('Vault item saved');
}

function renderReminders() {
  const el = $('#reminderList');
  if (!el) return;
  el.innerHTML = data('reminders').map((r, i) => `<div class="list-item"><div><b>${r.title}</b><p>${r.time} • ${r.method}</p></div><button class="btn danger small" onclick="delItem('reminders',${i});renderReminders()">Delete</button></div>`).join('') || '<div class="empty">No reminders yet.</div>';
}

function addReminder(e) {
  e.preventDefault();
  let arr = data('reminders');
  arr.unshift({ title: $('#rTitle').value, time: $('#rTime').value, method: $('#rMethod').value });
  save('reminders', arr);
  e.target.reset();
  renderReminders();
  toast('Reminder saved locally');
}

function delItem(k, i) {
  let arr = data(k);
  arr.splice(i, 1);
  save(k, arr);
  toast('Deleted');
}


function emailPlaceholder(item = 'this item') {
  toast('Resend email function placeholder for ' + item);
}

function buildNotesEmailBody() {
  const notes = data('notes');

  if (!notes.length) {
    return 'No notes have been saved yet.';
  }

  return notes.map((note, index) => {
    return `${index + 1}. ${note.title}\n${note.body}`;
  }).join('\n\n');
}

function openEmailNotesModal() {
  const modal = $('#emailNotesModal');

  if (!modal) return;

  const user = data('user');
  const today = new Date().toLocaleDateString('en-CA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  $('#notesEmailTo').value = user.email || '';
  $('#notesEmailSubject').value = `Schedulearly Notes - ${today}`;
  $('#notesEmailBody').value = buildNotesEmailBody();

  modal.classList.add('show');
}

function forwardNotesEmail(e) {
  e.preventDefault();

  const to = $('#notesEmailTo').value.trim();
  const subject = $('#notesEmailSubject').value.trim();
  const body = $('#notesEmailBody').value.trim();
  const sentEmails = data('sentEmails') || [];

  sentEmails.unshift({
    to,
    subject,
    body,
    type: 'notes_forward',
    created: Date.now()
  });

  save('sentEmails', sentEmails);
  closeModal('emailNotesModal');
  toast(`Email forwarded to ${to}`);
}

function renderDashboard() {
  renderUpcoming();
  const sc = Object.keys(data('schedule')).length;
  const nc = data('notes').length;
  const vc = data('vault').length;
  if ($('#dashStats')) $('#dashStats').innerHTML = `<div class="stat"><b>${sc}</b><span>shifts</span></div><div class="stat"><b>${nc}</b><span>notes</span></div><div class="stat"><b>${vc}</b><span>vault</span></div>`;
}

function saveSettings(e) {
  e.preventDefault();
  save('user', { name: $('#setName').value, email: $('#setEmail').value });
  toast('Settings saved');
}

function loadSettings() {
  const u = data('user');
  if ($('#setName')) {
    $('#setName').value = u.name || '';
    $('#setEmail').value = u.email || '';
  }
}

function setupGlobalLogoHeader() {
  const allowedPages = [
    'dashboard.html',
    'calendar.html',
    'notes.html',
    'vault.html',
    'settings.html'
  ];

  const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';

  if (!allowedPages.includes(currentPage)) {
    return;
  }

  const existingTopbar = document.querySelector('.topbar');

  if (existingTopbar) {
    existingTopbar.remove();
  }

  if (!document.querySelector('#globalLogoHeaderStyles')) {
    const styles = document.createElement('style');
    styles.id = 'globalLogoHeaderStyles';
    styles.textContent = `
      .global-logo-header {
        position: fixed !important;
        top: 0 !important;
        left: 50% !important;
        transform: translateX(-50%) !important;
        z-index: 99999 !important;
        width: fit-content;
        max-width: calc(100% - 32px);
        padding-top: 10px;
        background: transparent;
        border: 0;
        box-shadow: none;
        pointer-events: auto;
      }

      .global-logo-header a {
        display: flex;
        justify-content: center;
        align-items: center;
      }

      .global-logo-header img {
        width: min(360px, 58vw);
        max-width: 100%;
        height: auto;
        display: block;
        object-fit: contain;
      }

      body.has-global-logo .page {
        padding-top: 120px;
      }

      @media (max-width: 820px) {
        .global-logo-header {
          position: fixed !important;
          top: 0 !important;
          left: 50% !important;
          transform: translateX(-50%) !important;
          z-index: 99999 !important;
          padding-top: 8px;
        }

        .global-logo-header img {
          width: min(250px, 72vw);
        }

        body.has-global-logo .page {
          padding-top: 95px;
        }
      }
    `;
    document.head.appendChild(styles);
  }

  const header = document.createElement('header');
  header.className = 'global-logo-header no-print';
  header.innerHTML = `
    <a href="dashboard.html" aria-label="Go to Schedulearly dashboard">
      <img src="assets/img/logo.png" alt="Schedulearly">
    </a>
  `;

  document.body.classList.add('has-global-logo');
  document.documentElement.appendChild(header);
}

function setup() {
  setupGlobalLogoHeader();
  initStore();
  protect();
  renderCalendar();
  renderShifts();
  renderNotes();
  renderVault();
  renderReminders();
  renderDashboard();
  loadSettings();

  $$('form[data-action]').forEach((form) => {
    const action = form.dataset.action;

    if (typeof window[action] === 'function') {
      form.addEventListener('submit', window[action]);
    }
  });
}


window.openEmailNotesModal = openEmailNotesModal;
window.forwardNotesEmail = forwardNotesEmail;
window.addNote = addNote;
document.addEventListener('DOMContentLoaded', setup);
