/* =============================================
   LIGHTNINGAUTH — script.js
   Shared logic for login.html and signup.html
   ============================================= */

const STORE_KEY = 'lightningauth_state';
const DRAFT_KEY = 'lightningauth_draft';

function loadStore() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || { users: [], lastUser: null, loginHistory: [], failedAttempts: 0, streak: 0, lastLoginDate: null };
  } catch (e) {
    return { users: [], lastUser: null, loginHistory: [], failedAttempts: 0, streak: 0, lastLoginDate: null };
  }
}
function saveStore(store) {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

let store = loadStore();

/* ============================================
   AVATAR GENERATOR (initials + color from string)
   ============================================ */
const AVATAR_PALETTE = [
  ['#5eead4', '#0f766e'], ['#a78bfa', '#5b21b6'], ['#60a5fa', '#1e40af'],
  ['#f472b6', '#9d174d'], ['#fbbf24', '#92400e'], ['#4ade80', '#166534'],
];
function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/[\s@.]+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
function getAvatarColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_PALETTE.length;
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}
function renderAvatar(el, name) {
  if (!el) return;
  const [c1] = getAvatarColor(name || '');
  el.textContent = getInitials(name);
  el.style.background = `linear-gradient(135deg, ${c1}, ${c1}99)`;
}

/* ============================================
   PASSWORD STRENGTH METER
   ============================================ */
const COMMON_PASSWORDS = ['password', '123456', 'qwerty', 'letmein', 'admin', '12345678', 'iloveyou', 'welcome', 'password123', 'abc123'];

function evaluatePasswordStrength(pwd) {
  if (!pwd) return { score: 0, label: '', exposed: false };

  let score = 0;
  if (pwd.length >= 8) score++;
  if (pwd.length >= 12) score++;
  if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
  if (/\d/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;

  score = Math.min(4, score);

  const exposed = COMMON_PASSWORDS.includes(pwd.toLowerCase());
  if (exposed) score = Math.min(score, 1);

  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const classes = ['', 'weak', 'fair', 'good', 'strong'];

  return { score, label: labels[score] || 'Weak', cls: classes[score] || 'weak', exposed };
}

function renderStrengthMeter(prefix, pwd) {
  const wrap = document.getElementById(`${prefix}StrengthMeter`);
  if (!wrap) return;
  const { score, label, cls, exposed } = evaluatePasswordStrength(pwd);

  const segs = wrap.querySelectorAll('.strength-seg');
  segs.forEach((seg, i) => {
    seg.className = 'strength-seg';
    if (i < score) seg.classList.add(`fill-${score}`);
  });

  const wordEl = wrap.querySelector('.strength-word');
  const exposureEl = document.getElementById(`${prefix}ExposurePill`);

  if (!pwd) {
    wordEl.textContent = '';
    wrap.querySelector('.strength-label').style.opacity = '0';
    if (exposureEl) exposureEl.classList.remove('show');
    return;
  }

  wrap.querySelector('.strength-label').style.opacity = '1';
  wordEl.textContent = label;
  wordEl.className = `strength-word ${cls}`;

  if (exposureEl) {
    if (exposed) {
      exposureEl.querySelector('.pill-num').textContent = '12,847,302';
      exposureEl.classList.add('show');
    } else {
      exposureEl.classList.remove('show');
    }
  }

  return score;
}

/* ============================================
   INLINE VALIDATION
   ============================================ */
function setFieldState(wrapId, msgId, state, message) {
  const wrap = document.getElementById(wrapId);
  const msg = document.getElementById(msgId);
  if (!wrap) return;

  wrap.classList.remove('error', 'valid');
  if (msg) msg.classList.remove('show', 'error', 'success');

  if (state === 'error') {
    wrap.classList.add('error');
    if (msg) { msg.textContent = message; msg.classList.add('show', 'error'); }
  } else if (state === 'valid') {
    wrap.classList.add('valid');
    if (msg && message) { msg.textContent = message; msg.classList.add('show', 'success'); }
  }
}

function validateEmail(value) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!value) return { valid: false, msg: '' };
  if (!re.test(value)) return { valid: false, msg: 'Enter a valid email address' };
  return { valid: true, msg: '' };
}
function validateName(value) {
  if (!value) return { valid: false, msg: '' };
  if (value.trim().length < 2) return { valid: false, msg: 'Name must be at least 2 characters' };
  return { valid: true, msg: '' };
}
function validatePasswordMatch(pwd, confirm) {
  if (!confirm) return { valid: false, msg: '' };
  if (pwd !== confirm) return { valid: false, msg: "Passwords don't match" };
  return { valid: true, msg: 'Passwords match' };
}

/* ============================================
   CAPS LOCK DETECTION
   ============================================ */
function attachCapsLockDetection(inputId, warningId) {
  const input = document.getElementById(inputId);
  const warning = document.getElementById(warningId);
  if (!input || !warning) return;

  input.addEventListener('keyup', (e) => {
    if (typeof e.getModifierState === 'function') {
      const isCaps = e.getModifierState('CapsLock');
      warning.classList.toggle('show', isCaps);
    }
  });
  input.addEventListener('blur', () => warning.classList.remove('show'));
}

/* ============================================
   SHOW / HIDE PASSWORD
   ============================================ */
function attachTogglePassword(btnId, inputId) {
  const btn = document.getElementById(btnId);
  const input = document.getElementById(inputId);
  if (!btn || !input) return;

  btn.addEventListener('click', () => {
    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';
    btn.innerHTML = isPassword ? eyeOffIcon() : eyeIcon();
    btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
  });
}
function eyeIcon() {
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>`;
}
function eyeOffIcon() {
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
}

/* ============================================
   RIPPLE EFFECT
   ============================================ */
function attachRipple(btn) {
  if (!btn) return;
  btn.addEventListener('click', (e) => {
    const rect = btn.getBoundingClientRect();
    const ripple = document.createElement('span');
    const size = Math.max(rect.width, rect.height) * 1.2;
    ripple.className = 'ripple';
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    btn.appendChild(ripple);
    setTimeout(() => ripple.remove(), 650);
  });
}

/* ============================================
   PARALLAX TILT ON CARD
   ============================================ */
function attachCardTilt(cardSelector) {
  const card = document.querySelector(cardSelector);
  if (!card) return;
  const maxTilt = 1.4;

  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    card.style.setProperty('--tiltX', `${(x * maxTilt * 2).toFixed(2)}deg`);
    card.style.setProperty('--tiltY', `${(-y * maxTilt * 2).toFixed(2)}deg`);
  });
  card.addEventListener('mouseleave', () => {
    card.style.setProperty('--tiltX', '0deg');
    card.style.setProperty('--tiltY', '0deg');
  });
}

/* ============================================
   AUTO-SAVE DRAFT (signup form)
   ============================================ */
function attachAutoSaveDraft(fieldIds) {
  const restore = () => {
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY)) || {};
      fieldIds.forEach(id => {
        const el = document.getElementById(id);
        if (el && draft[id] && el.type !== 'password') el.value = draft[id];
      });
      if (Object.keys(draft).length) showToast('Draft restored from your last visit', 'info');
    } catch (e) {}
  };

  const save = () => {
    const draft = {};
    fieldIds.forEach(id => {
      const el = document.getElementById(id);
      if (el && el.type !== 'password' && el.type !== 'checkbox') draft[id] = el.value;
    });
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  };

  restore();
  fieldIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', debounce(save, 500));
  });
}

function clearDraft() {
  localStorage.removeItem(DRAFT_KEY);
}

function debounce(fn, wait) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

/* ============================================
   SECURITY SCORE (signup)
   ============================================ */
function getDisplayName(email) {
  if (!email) return 'there';
  const local = email.split('@')[0];
  return local ? local.charAt(0).toUpperCase() + local.slice(1) : 'there';
}

function computeSecurityScore({ pwdScore, hasEmail, rememberMe }) {
  let score = 0;
  score += pwdScore * 22;
  if (hasEmail) score += 18;
  if (!rememberMe) score += 10;
  return Math.min(100, score);
}

function renderSecurityRing(prefix, value) {
  const ring = document.getElementById(`${prefix}ScoreRing`);
  if (!ring) return;
  const fill = ring.querySelector('.ring-fill');
  const num = ring.querySelector('.ring-num');
  const circumference = 100.5;
  const offset = circumference - (circumference * value / 100);
  fill.style.strokeDashoffset = offset;
  num.textContent = value;

  let color = 'var(--red)';
  if (value >= 75) color = 'var(--green)';
  else if (value >= 45) color = 'var(--amber)';
  fill.style.stroke = color;
}

/* ============================================
   TOAST
   ============================================ */
function showToast(message, type = 'info') {
  let toast = document.getElementById('globalToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'globalToast';
    toast.className = 'toast glass';
    document.body.appendChild(toast);
  }
  const icons = { info: 'ℹ️', success: '✅', warning: '⚠️' };
  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3200);
}

/* ============================================
   MODAL CONTROL
   ============================================ */
function openModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.add('active');
}
function closeModal(id) {
  const modal = document.getElementById(id);
  if (modal) modal.classList.remove('active');
}

/* ============================================
   SESSION INFO
   ============================================ */
function getDeviceInfo() {
  const ua = navigator.userAgent;
  let device = 'Desktop';
  if (/Mobi|Android/i.test(ua)) device = 'Mobile';
  else if (/Tablet|iPad/i.test(ua)) device = 'Tablet';

  let browser = 'Browser';
  if (ua.includes('Chrome')) browser = 'Chrome';
  else if (ua.includes('Firefox')) browser = 'Firefox';
  else if (ua.includes('Safari')) browser = 'Safari';
  else if (ua.includes('Edge')) browser = 'Edge';

  return { device, browser, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) };
}

function renderSessionInfo(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const { device, browser, time } = getDeviceInfo();
  el.innerHTML = `
    <span class="session-chip"><span class="dot"></span>${device}</span>
    <span class="session-chip">${browser}</span>
    <span class="session-chip">Session started ${time}</span>
  `;
}

/* ============================================
   LOGIN ACTIVITY TIMELINE
   ============================================ */
function renderLoginTimeline(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const history = store.loginHistory.slice(0, 4);

  if (!history.length) {
    el.innerHTML = `
      <div class="timeline-item">
        <span class="timeline-dot"></span>
        <div class="timeline-content">
          <strong>No activity yet</strong>
          <span>Your sign-ins will appear here</span>
        </div>
      </div>`;
    return;
  }

  el.innerHTML = history.map((h, i) => `
    <div class="timeline-item">
      <span class="timeline-dot ${i % 2 ? 'alt' : ''}"></span>
      <div class="timeline-content">
        <strong>${h.device} &middot; ${h.browser}</strong>
        <span>${h.time}</span>
      </div>
    </div>
  `).join('');
}

function recordLogin() {
  const { device, browser } = getDeviceInfo();
  const time = new Date().toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  store.loginHistory.unshift({ device, browser, time });
  store.loginHistory = store.loginHistory.slice(0, 8);

  // streak
  const today = new Date().toDateString();
  if (store.lastLoginDate !== today) {
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    store.streak = store.lastLoginDate === yesterday ? (store.streak || 0) + 1 : 1;
    store.lastLoginDate = today;
  }
  saveStore(store);
}

/* ============================================
   REMEMBER LAST USER / WELCOME BACK
   ============================================ */
function renderWelcomeBack(containerId, switchHandler) {
  const el = document.getElementById(containerId);
  if (!el || !store.lastUser) return;

  el.classList.remove('hidden');
  const avatarEl = el.querySelector('.avatar');
  renderAvatar(avatarEl, store.lastUser.email);

  const greeting = getTimeGreeting();
  el.querySelector('.welcome-text strong').textContent = `${greeting}, ${getDisplayName(store.lastUser.email)}`;
  el.querySelector('.welcome-text span').textContent = store.lastUser.email;

  const switchBtn = el.querySelector('.welcome-switch');
  if (switchBtn) {
    switchBtn.addEventListener('click', () => {
      el.classList.add('hidden');
      if (switchHandler) switchHandler();
    });
  }

  // pre-fill email
  const emailInput = document.getElementById('loginEmail');
  if (emailInput) emailInput.value = store.lastUser.email;
}

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Still up';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}

/* ============================================
   FAILED LOGIN ATTEMPT TRACKING
   ============================================ */
function registerFailedAttempt() {
  store.failedAttempts = (store.failedAttempts || 0) + 1;
  saveStore(store);
  return store.failedAttempts;
}
function resetFailedAttempts() {
  store.failedAttempts = 0;
  saveStore(store);
}

/* ============================================
   STREAK DISPLAY
   ============================================ */
function renderStreak(elId) {
  const el = document.getElementById(elId);
  if (!el) return;
  const streak = store.streak || 0;
  el.textContent = streak > 0 ? `🔥 ${streak} day${streak === 1 ? '' : 's'} login streak` : '';
}

/* ============================================
   INPUT GLOW ON FOCUS
   ============================================ */
function attachInputGlow() {
  document.querySelectorAll('.input-wrap').forEach(wrap => {
    const input = wrap.querySelector('.glass-input');
    if (!input) return;
    input.addEventListener('focus', () => wrap.classList.add('is-focused'));
    input.addEventListener('blur', () => wrap.classList.remove('is-focused'));
  });
}

/* ============================================
   PAGE TRANSITION (login <-> signup)
   ============================================ */
function attachPageTransition() {
  document.querySelectorAll('[data-transition-link]').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href) return;
      e.preventDefault();
      const shell = document.querySelector('.page-shell');
      shell.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
      shell.style.opacity = '0';
      shell.style.transform = 'scale(0.985)';
      setTimeout(() => { window.location.href = href; }, 320);
    });
  });
}

/* On load, fade page in */
function attachPageEntrance() {
  const shell = document.querySelector('.page-shell');
  if (!shell) return;
  shell.style.opacity = '0';
  shell.style.transform = 'scale(0.985)';
  requestAnimationFrame(() => {
    shell.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    shell.style.opacity = '1';
    shell.style.transform = 'scale(1)';
  });
}

/* ============================================
   INIT (called by each page)
   ============================================ */
function initCommon() {
  attachPageEntrance();
  attachPageTransition();
  attachCardTilt('.auth-card');
  renderSessionInfo('sessionInfo');
}

document.addEventListener('DOMContentLoaded', initCommon);