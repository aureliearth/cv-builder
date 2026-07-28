/* ══════════════════════════════════════════════════════════════
   RESUMEAI — Complete Application Logic
   ══════════════════════════════════════════════════════════════ */

'use strict';

/* ───────────── State ───────────── */
const state = {
  user: null,
  isAuthenticated: false,
  selectedTemplate: 'classic',
  theme: 'light',
  sidebarCollapsed: false,
  resume: {
    fullName: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    portfolio: '',
    summary: '',
    experience: [],
    education: [],
    skills: [],
    certifications: [],
    projects: [],
    languages: [],
    awards: [],
  },
  coverLetter: {
    name: '',
    email: '',
    phone: '',
    location: '',
    company: '',
    position: '',
    hiringManager: '',
    tone: 'professional',
    jobDescription: '',
    highlights: '',
    generated: '',
  },
  savedVersions: [],
  apiKey: '',
  apiProvider: 'gemini',
};

/* ───────────── DOM helper ───────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ───────────── Toast ───────────── */
let toastTimer = null;
function showToast(msg, icon = 'fa-check-circle') {
  const t = $('#toast');
  $('#toastMsg').textContent = msg;
  t.querySelector('i').className = `fas ${icon}`;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2500);
}

/* ───────────── Page Routing ───────────── */
const PAGE_NAMES = {
  landing: 'Landing',
  login: 'Sign In',
  register: 'Create Account',
  app: 'App',
};

function navigateTo(page) {
  $$('.page').forEach(p => p.classList.remove('active'));
  const target = $(`#page-${page}`);
  if (target) target.classList.add('active');
  if (page === 'login' || page === 'register') {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
}

/* ───────────── Sidebar Navigation ───────────── */
const appPageTitles = {
  dashboard: 'Dashboard',
  resume: 'Resume Builder',
  'cover-letter': 'Cover Letter',
  templates: 'Templates',
  'ai-assistant': 'AI Assistant',
  settings: 'Settings',
};

function navigateAppPage(page) {
  $$('.app-page').forEach(p => p.classList.remove('active'));
  const target = $(`#app-${page}`);
  if (target) target.classList.add('active');

  $$('.sidebar-link').forEach(l => l.classList.remove('active'));
  const link = $(`.sidebar-link[data-page="${page}"]`);
  if (link) link.classList.add('active');

  const title = appPageTitles[page] || 'App';
  $('#topbarTitle').textContent = title;

  // Close mobile sidebar
  $('#appSidebar').classList.remove('mobile-open');

  // Trigger renders
  if (page === 'resume') renderResumePreview();
  if (page === 'cover-letter') renderCoverLetterPreview();
  if (page === 'dashboard') updateDashboard();
}

/* ───────────── Auth ───────────── */
function initAuth() {
  // Check if logged in
  const savedUser = localStorage.getItem('resumeai_user');
  if (savedUser) {
    try {
      state.user = JSON.parse(savedUser);
      state.isAuthenticated = true;
      afterLogin();
      return;
    } catch (e) {
      localStorage.removeItem('resumeai_user');
    }
  }
  navigateTo('landing');
}

function afterLogin() {
  navigateTo('app');
  updateUserInfo();
  navigateAppPage('dashboard');
  updateDashboard();
}

function updateUserInfo() {
  if (!state.user) return;
  const name = state.user.name || 'User';
  const email = state.user.email || '';
  const initial = name.charAt(0).toUpperCase();

  $('#sidebarUserName').textContent = name;
  $('#sidebarUserEmail').textContent = email;
  $('#sidebarUser .sidebar-avatar').textContent = initial;
  $('#dashUserName').textContent = name.split(' ')[0];

  // Also set settings fields
  $('#settingsName').value = name;
  $('#settingsEmail').value = email;
}

/* ─── Login Form ─── */
$('#loginForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = $('#loginEmail').value.trim();
  const password = $('#loginPassword').value.trim();

  if (!email || !password) {
    showToast('Please fill in all fields', 'fa-exclamation-circle');
    return;
  }

  // Mock login - accept any valid-looking credentials
  const savedUser = localStorage.getItem('resumeai_user');
  if (savedUser) {
    try {
      const user = JSON.parse(savedUser);
      if (user.email === email) {
        state.user = user;
        state.isAuthenticated = true;
        localStorage.setItem('resumeai_user', JSON.stringify(user));
        showToast('Welcome back!', 'fa-check-circle');
        afterLogin();
        return;
      }
    } catch(e) {}
  }

  // Create new user on first login
  const name = email.split('@')[0].replace(/[._]/g, ' ');
  const user = { name: name.charAt(0).toUpperCase() + name.slice(1), email };
  state.user = user;
  state.isAuthenticated = true;
  localStorage.setItem('resumeai_user', JSON.stringify(user));
  showToast('Signed in successfully!', 'fa-check-circle');
  afterLogin();
});

/* ─── Register Form ─── */
$('#registerForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#regName').value.trim();
  const email = $('#regEmail').value.trim();
  const password = $('#regPassword').value.trim();
  const confirm = $('#regConfirm').value.trim();

  if (!name || !email || !password || !confirm) {
    showToast('Please fill in all fields', 'fa-exclamation-circle');
    return;
  }

  if (password !== confirm) {
    showToast('Passwords do not match', 'fa-exclamation-circle');
    return;
  }

  if (password.length < 6) {
    showToast('Password must be at least 6 characters', 'fa-exclamation-circle');
    return;
  }

  const user = { name, email };
  state.user = user;
  state.isAuthenticated = true;
  localStorage.setItem('resumeai_user', JSON.stringify(user));
  showToast('Account created! Welcome to ResumeAI! 🎉', 'fa-check-circle');
  afterLogin();
});

/* ─── Auth page links ─── */
$('#goToRegister')?.addEventListener('click', (e) => {
  e.preventDefault();
  navigateTo('register');
});

$('#goToLogin')?.addEventListener('click', (e) => {
  e.preventDefault();
  navigateTo('login');
});

/* ─── Landing CTAs ─── */
function setupLandingCTAs() {
  const ctas = [
    '#landingLoginBtn', '#landingRegisterBtn', '#heroCtaBtn',
    '#ctaBtn', '.landing-register-btn'
  ];
  ctas.forEach(sel => {
    $$(sel).forEach(btn => {
      btn.addEventListener('click', () => {
        if (state.isAuthenticated) {
          navigateTo('app');
          navigateAppPage('dashboard');
        } else if (btn.classList.contains('landing-register-btn') || btn.id === 'landingRegisterBtn' || btn.id === 'heroCtaBtn' || btn.id === 'ctaBtn') {
          navigateTo('register');
        } else {
          navigateTo('login');
        }
      });
    });
  });

  // Hero demo button
  $('#heroDemoBtn')?.addEventListener('click', () => {
    $('#features').scrollIntoView({ behavior: 'smooth' });
  });
}

/* ─── Sidebar Logout ─── */
$('#sidebarLogout')?.addEventListener('click', () => {
  state.isAuthenticated = false;
  state.user = null;
  localStorage.removeItem('resumeai_user');
  navigateTo('landing');
  showToast('Signed out', 'fa-right-from-bracket');
});

/* ─── Sidebar Toggle ─── */
$('#sidebarToggle')?.addEventListener('click', () => {
  const sidebar = $('#appSidebar');
  if (window.innerWidth <= 768) {
    sidebar.classList.toggle('mobile-open');
  } else {
    sidebar.classList.toggle('collapsed');
    state.sidebarCollapsed = sidebar.classList.contains('collapsed');
  }
});

/* ─── Sidebar & Topbar Nav Links ─── */
function initSidebarNav() {
  $$('.sidebar-link').forEach(link => {
    link.addEventListener('click', () => {
      const page = link.dataset.page;
      if (page) navigateAppPage(page);
    });
  });

  $$('.sidebar-nav-link').forEach(link => {
    link.addEventListener('click', () => {
      const page = link.dataset.page;
      if (page) navigateAppPage(page);
    });
  });
}

/* ─────────────────────────────────────────────────────────────
   DASHBOARD
   ───────────────────────────────────────────────────────────── */
function updateDashboard() {
  const d = state.resume;
  const hasName = !!d.fullName;
  const hasEmail = !!d.email;

  // Stats
  const atsScore = calculateATSScoreRaw();
  const completeness = calculateCompleteness();

  const hasAnyData = hasName || hasEmail || d.summary || d.experience.some(e => e.title) || d.skills.length > 0;
  $('#statResumes').textContent = hasAnyData ? '1' : '0';
  $('#statATS').textContent = hasAnyData ? atsScore : '—';
  $('#statCoverLetters').textContent = state.coverLetter.generated ? '1' : '0';
  $('#statCompleteness').textContent = hasAnyData ? completeness + '%' : '0%';

  // Recent resumes list
  const recentContainer = $('#recentResumesList');
  if (hasName) {
    const status = completeness >= 80 ? 'complete' : 'draft';
    const statusLabel = completeness >= 80 ? 'Complete' : 'In Progress';
    recentContainer.innerHTML = `
      <div class="resume-item">
        <div class="resume-item-icon"><i class="fas fa-file-lines"></i></div>
        <div class="resume-item-info">
          <strong>${escapeHtml(d.fullName || 'My Resume')}</strong>
          <span>Last edited: Today</span>
        </div>
        <div class="resume-item-status ${status}"><i class="fas fa-${status === 'complete' ? 'check-circle' : 'pen-to-square'}"></i> ${statusLabel}</div>
      </div>`;
  } else {
    recentContainer.innerHTML = `
      <div class="resume-item">
        <div class="resume-item-icon"><i class="fas fa-file-lines"></i></div>
        <div class="resume-item-info">
          <strong>No resume yet</strong>
          <span>Start building your resume</span>
        </div>
        <div class="resume-item-status draft"><i class="fas fa-plus"></i> Create</div>
      </div>`;
  }

  // Progress bars
  const progPersonal = hasName && hasEmail ? 100 : hasName || hasEmail ? 50 : 0;
  const progExp = d.experience.some(e => e.title) ? 100 : 0;
  const progEdu = d.education.some(e => e.degree) ? 100 : 0;
  const progSkills = d.skills.length > 0 ? Math.min(100, d.skills.length * 20) : 0;

  $('#progPersonal').textContent = progPersonal + '%';
  $('#progPersonalFill').style.width = progPersonal + '%';
  $('#progExperience').textContent = progExp + '%';
  $('#progExperienceFill').style.width = progExp + '%';
  $('#progEducation').textContent = progEdu + '%';
  $('#progEducationFill').style.width = progEdu + '%';
  $('#progSkills').textContent = progSkills + '%';
  $('#progSkillsFill').style.width = progSkills + '%';
}

function calculateCompleteness() {
  const d = state.resume;
  let score = 0;
  if (d.fullName && d.email) score += 25;
  if (d.summary) score += 15;
  if (d.experience.some(e => e.title)) score += 25;
  if (d.education.some(e => e.degree)) score += 15;
  if (d.skills.length > 0) score += 10;
  if (d.certifications.some(c => c.name)) score += 5;
  if (d.projects.some(p => p.name)) score += 5;
  return Math.min(100, score);
}

/* ─── Dashboard Export ─── */
$('#dashExportBtn')?.addEventListener('click', exportResumePDF);

/* ─────────────────────────────────────────────────────────────
   RESUME BUILDER
   ───────────────────────────────────────────────────────────── */
function getResumeData() {
  state.resume.fullName = $('#fullName').value.trim();
  state.resume.email = $('#email').value.trim();
  state.resume.phone = $('#phone').value.trim();
  state.resume.location = $('#location').value.trim();
  state.resume.linkedin = $('#linkedin').value.trim();
  state.resume.portfolio = $('#portfolio').value.trim();
  state.resume.summary = $('#summary').value.trim();

  state.resume.experience = $$('#experienceContainer .entry-card').map(card => ({
    title: card.querySelector('.exp-title')?.value?.trim() || '',
    company: card.querySelector('.exp-company')?.value?.trim() || '',
    startDate: card.querySelector('.exp-start')?.value?.trim() || '',
    endDate: card.querySelector('.exp-end')?.value?.trim() || '',
    bullets: card.querySelector('.exp-bullets')?.value?.trim() || '',
  }));

  state.resume.education = $$('#educationContainer .entry-card').map(card => ({
    degree: card.querySelector('.edu-degree')?.value?.trim() || '',
    institution: card.querySelector('.edu-institution')?.value?.trim() || '',
    year: card.querySelector('.edu-year')?.value?.trim() || '',
    gpa: card.querySelector('.edu-gpa')?.value?.trim() || '',
  }));

  state.resume.certifications = $$('#certificationContainer .entry-card').map(card => ({
    name: card.querySelector('.cert-name')?.value?.trim() || '',
    issuer: card.querySelector('.cert-issuer')?.value?.trim() || '',
    year: card.querySelector('.cert-year')?.value?.trim() || '',
  }));

  state.resume.projects = $$('#projectContainer .entry-card').map(card => ({
    name: card.querySelector('.proj-name')?.value?.trim() || '',
    tech: card.querySelector('.proj-tech')?.value?.trim() || '',
    description: card.querySelector('.proj-desc')?.value?.trim() || '',
  }));

  state.resume.languages = $$('#languageContainer .entry-card').map(card => ({
    name: card.querySelector('.lang-name')?.value?.trim() || '',
    proficiency: card.querySelector('.lang-proficiency')?.value || '',
  }));

  state.resume.awards = $$('#awardContainer .entry-card').map(card => ({
    name: card.querySelector('.award-name')?.value?.trim() || '',
    issuer: card.querySelector('.award-issuer')?.value?.trim() || '',
    year: card.querySelector('.award-year')?.value?.trim() || '',
  }));
}

/* ─── Entry Management ─── */
function addEntry(type, data = {}) {
  const templateMap = {
    experience: { id: 'experienceEntryTemplate', container: 'experienceContainer' },
    education: { id: 'educationEntryTemplate', container: 'educationContainer' },
    certification: { id: 'certificationEntryTemplate', container: 'certificationContainer' },
    project: { id: 'projectEntryTemplate', container: 'projectContainer' },
    language: { id: 'languageEntryTemplate', container: 'languageContainer' },
    award: { id: 'awardEntryTemplate', container: 'awardContainer' },
  };
  const cfg = templateMap[type];
  if (!cfg) return;

  const tmpl = $(`#${cfg.id}`);
  const clone = tmpl.content.cloneNode(true);
  const card = clone.querySelector('.entry-card');

  if (type === 'experience' && data.title) {
    card.querySelector('.exp-title').value = data.title;
    card.querySelector('.exp-company').value = data.company || '';
    card.querySelector('.exp-start').value = data.startDate || '';
    card.querySelector('.exp-end').value = data.endDate || '';
    card.querySelector('.exp-bullets').value = data.bullets || '';
  }
  if (type === 'education' && data.degree) {
    card.querySelector('.edu-degree').value = data.degree;
    card.querySelector('.edu-institution').value = data.institution || '';
    card.querySelector('.edu-year').value = data.year || '';
    card.querySelector('.edu-gpa').value = data.gpa || '';
  }
  if (type === 'certification' && data.name) {
    card.querySelector('.cert-name').value = data.name;
    card.querySelector('.cert-issuer').value = data.issuer || '';
    card.querySelector('.cert-year').value = data.year || '';
  }
  if (type === 'project' && data.name) {
    card.querySelector('.proj-name').value = data.name;
    card.querySelector('.proj-tech').value = data.tech || '';
    card.querySelector('.proj-desc').value = data.description || '';
  }
  if (type === 'language' && data.name) {
    card.querySelector('.lang-name').value = data.name;
    card.querySelector('.lang-proficiency').value = data.proficiency || 'Native';
  }
  if (type === 'award' && data.name) {
    card.querySelector('.award-name').value = data.name;
    card.querySelector('.award-issuer').value = data.issuer || '';
    card.querySelector('.award-year').value = data.year || '';
  }

  $(`#${cfg.container}`).appendChild(clone);
  renumberEntries(type);

  $$(`#${cfg.container} .remove-entry`).forEach(btn => {
    btn.removeEventListener('click', handleRemoveEntry);
    btn.addEventListener('click', handleRemoveEntry);
  });

  $$(`#${cfg.container} input, #${cfg.container} textarea, #${cfg.container} select`).forEach(el => {
    el.removeEventListener('input', debouncedAutoSave);
    el.addEventListener('input', debouncedAutoSave);
  });
}

function handleRemoveEntry(e) {
  const card = e.currentTarget.closest('.entry-card');
  if (card) {
    card.style.transform = 'scale(0.95)';
    card.style.opacity = '0';
    setTimeout(() => {
      card.remove();
      const type = card.dataset.type;
      renumberEntries(type);
      debouncedAutoSave();
    }, 200);
  }
}

function renumberEntries(type) {
  const containerMap = {
    experience: 'experienceContainer',
    education: 'educationContainer',
    certification: 'certificationContainer',
    project: 'projectContainer',
    language: 'languageContainer',
    award: 'awardContainer',
  };
  const container = $(`#${containerMap[type]}`);
  if (!container) return;
  $$('.entry-card', container).forEach((card, i) => {
    const num = card.querySelector('.entry-number');
    if (num) num.textContent = i + 1;
  });
}

function renderExistingEntries() {
  ['experienceContainer', 'educationContainer', 'certificationContainer', 'projectContainer', 'languageContainer', 'awardContainer'].forEach(id => {
    $(`#${id}`).innerHTML = '';
  });

  state.resume.experience.forEach(d => addEntry('experience', d));
  state.resume.education.forEach(d => addEntry('education', d));
  state.resume.certifications.forEach(d => addEntry('certification', d));
  state.resume.projects.forEach(d => addEntry('project', d));
  state.resume.languages.forEach(d => addEntry('language', d));
  state.resume.awards.forEach(d => addEntry('award', d));

  if (state.resume.experience.length === 0) addEntry('experience');
  if (state.resume.education.length === 0) addEntry('education');
}

/* ─── Skills Tags Input ─── */
function initSkillsInput() {
  const input = $('#skillsField');
  const container = $('#skillsTags');
  if (!input || !container) return;

  function renderTags() {
    container.innerHTML = state.resume.skills.map((skill, i) =>
      `<span class="tag">${escapeHtml(skill)} <span class="remove-tag" data-index="${i}"><i class="fas fa-xmark"></i></span></span>`
    ).join('');
    $$('.remove-tag', container).forEach(el => {
      el.addEventListener('click', () => {
        const idx = parseInt(el.dataset.index);
        state.resume.skills.splice(idx, 1);
        renderTags();
        debouncedAutoSave();
      });
    });
  }

  function addSkill(val) {
    const s = val.trim();
    if (s && !state.resume.skills.includes(s)) {
      state.resume.skills.push(s);
      renderTags();
      debouncedAutoSave();
    }
  }

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSkill(input.value);
      input.value = '';
    }
  });
  input.addEventListener('blur', () => {
    if (input.value.trim()) {
      addSkill(input.value);
      input.value = '';
    }
  });

  renderTags();
}

/* ─── Add entry buttons ─── */
$$('.add-entry-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const section = btn.dataset.section;
    addEntry(section);
    debouncedAutoSave();
  });
});

$('#addLanguageBtn')?.addEventListener('click', () => {
  addEntry('language');
  debouncedAutoSave();
});

$('#addAwardBtn')?.addEventListener('click', () => {
  addEntry('award');
  debouncedAutoSave();
});

/* ─── Resume Form Auto-save ─── */
$$('#app-resume input, #app-resume textarea, #app-resume select').forEach(el => {
  el.addEventListener('input', debouncedAutoSave);
});

/* ─── Summary char count ─── */
$('#summary')?.addEventListener('input', () => {
  const len = $('#summary').value.length;
  $('#summaryCount').textContent = len;
  if (len > 300) $('#summaryCount').style.color = 'var(--accent-danger)';
  else $('#summaryCount').style.color = '';
});

/* ─── Save / Clear buttons ─── */
$('#saveResumeBtn')?.addEventListener('click', () => {
  debouncedAutoSave();
  showToast('Resume saved!', 'fa-floppy-disk');
});

$('#clearResumeBtn')?.addEventListener('click', () => {
  if (confirm('Clear all resume data? This cannot be undone.')) {
    state.resume = {
      fullName: '', email: '', phone: '', location: '', linkedin: '', portfolio: '',
      summary: '', experience: [], education: [], skills: [],
      certifications: [], projects: [], languages: [], awards: [],
    };
    applyLoadedData();
    renderResumePreview();
    saveToLocalStorage();
    showToast('Resume cleared', 'fa-trash-can');
  }
});

/* ─────────────────────────────────────────────────────────────
   RESUME PREVIEW
   ───────────────────────────────────────────────────────────── */
function renderResumePreview() {
  getResumeData();
  const preview = $('#resumePreview');
  if (!preview) return;
  const d = state.resume;

  if (!d.fullName && !d.email && !d.summary && d.experience.every(e => !e.title)) {
    preview.innerHTML = `<div class="preview-empty"><i class="fas fa-file-lines"></i><p>Fill in your details to see a live ATS-friendly preview</p></div>`;
    updateATSChecks(false);
    return;
  }

  let html = `<div class="resume-preview-page">`;
  html += `<div class="rp-name">${escapeHtml(d.fullName || 'Your Name')}</div>`;

  const contactParts = [];
  if (d.phone) contactParts.push(escapeHtml(d.phone));
  if (d.email) contactParts.push(escapeHtml(d.email));
  if (d.location) contactParts.push(escapeHtml(d.location));
  if (d.linkedin) contactParts.push(`<a href="${escapeHtml(d.linkedin)}" style="color:#555;text-decoration:none;">${escapeHtml(d.linkedin.replace(/^https?:\/\//, ''))}</a>`);
  if (d.portfolio) contactParts.push(`<a href="${escapeHtml(d.portfolio)}" style="color:#555;text-decoration:none;">${escapeHtml(d.portfolio.replace(/^https?:\/\//, ''))}</a>`);
  if (contactParts.length) {
    html += `<div class="rp-contact">${contactParts.map(p => `<span>${p}</span>`).join(' <span>|</span> ')}</div>`;
  }
  html += `<hr class="rp-divider" />`;

  if (d.summary) {
    html += `<div class="rp-section"><div class="rp-section-title">Professional Summary</div><div class="rp-summary">${escapeHtml(d.summary)}</div></div>`;
  }

  const validExp = d.experience.filter(e => e.title);
  if (validExp.length) {
    html += `<div class="rp-section"><div class="rp-section-title">Work Experience</div>`;
    validExp.forEach(exp => {
      html += `<div class="rp-experience-item">`;
      html += `<div class="rp-exp-header"><span class="rp-exp-title">${escapeHtml(exp.title)}</span><span class="rp-exp-dates">${escapeHtml(exp.startDate)} — ${escapeHtml(exp.endDate)}</span></div>`;
      if (exp.company) html += `<div class="rp-exp-company">${escapeHtml(exp.company)}</div>`;
      if (exp.bullets) {
        const bullets = exp.bullets.split('\n').filter(b => b.trim());
        html += `<ul class="rp-bullets">`;
        bullets.forEach(b => {
          const clean = b.replace(/^[-•*]\s*/, '').trim();
          if (clean) html += `<li>${escapeHtml(clean)}</li>`;
        });
        html += `</ul>`;
      }
      html += `</div>`;
    });
    html += `</div>`;
  }

  const validEdu = d.education.filter(e => e.degree);
  if (validEdu.length) {
    html += `<div class="rp-section"><div class="rp-section-title">Education</div>`;
    validEdu.forEach(edu => {
      html += `<div class="rp-experience-item">`;
      html += `<div class="rp-exp-header"><span class="rp-exp-title">${escapeHtml(edu.degree)}</span>${edu.year ? `<span class="rp-exp-dates">${escapeHtml(edu.year)}</span>` : ''}</div>`;
      if (edu.institution) html += `<div class="rp-exp-company">${escapeHtml(edu.institution)}${edu.gpa ? ` &mdash; GPA: ${escapeHtml(edu.gpa)}` : ''}</div>`;
      html += `</div>`;
    });
    html += `</div>`;
  }

  if (d.skills.length) {
    html += `<div class="rp-section"><div class="rp-section-title">Skills</div>`;
    html += `<div class="rp-skills">${d.skills.map(s => `<span>${escapeHtml(s)}</span>`).join('')}</div></div>`;
  }

  const validCert = d.certifications.filter(c => c.name);
  if (validCert.length) {
    html += `<div class="rp-section"><div class="rp-section-title">Certifications</div>`;
    validCert.forEach(cert => {
      html += `<div class="rp-experience-item">`;
      html += `<div class="rp-exp-header"><span class="rp-exp-title">${escapeHtml(cert.name)}</span>${cert.year ? `<span class="rp-exp-dates">${escapeHtml(cert.year)}</span>` : ''}</div>`;
      if (cert.issuer) html += `<div class="rp-exp-company">${escapeHtml(cert.issuer)}</div>`;
      html += `</div>`;
    });
    html += `</div>`;
  }

  const validProj = d.projects.filter(p => p.name);
  if (validProj.length) {
    html += `<div class="rp-section"><div class="rp-section-title">Projects</div>`;
    validProj.forEach(proj => {
      html += `<div class="rp-experience-item">`;
      html += `<div class="rp-exp-header"><span class="rp-exp-title">${escapeHtml(proj.name)}</span></div>`;
      if (proj.tech) html += `<div class="rp-exp-company">${escapeHtml(proj.tech)}</div>`;
      if (proj.description) html += `<p style="font-size:10pt;margin-top:0.15rem;">${escapeHtml(proj.description)}</p>`;
      html += `</div>`;
    });
    html += `</div>`;
  }

  // Languages
  const validLang = d.languages.filter(l => l.name);
  if (validLang.length) {
    html += `<div class="rp-section"><div class="rp-section-title">Languages</div>`;
    html += `<div class="rp-skills">${validLang.map(l => `<span>${escapeHtml(l.name)} (${escapeHtml(l.proficiency)})</span>`).join('')}</div></div>`;
  }

  // Awards
  const validAward = d.awards.filter(a => a.name);
  if (validAward.length) {
    html += `<div class="rp-section"><div class="rp-section-title">Awards & Honors</div>`;
    validAward.forEach(award => {
      html += `<div class="rp-experience-item">`;
      html += `<div class="rp-exp-header"><span class="rp-exp-title">${escapeHtml(award.name)}</span>${award.year ? `<span class="rp-exp-dates">${escapeHtml(award.year)}</span>` : ''}</div>`;
      if (award.issuer) html += `<div class="rp-exp-company">${escapeHtml(award.issuer)}</div>`;
      html += `</div>`;
    });
    html += `</div>`;
  }

  html += `</div>`;
  preview.innerHTML = html;
  updateATSChecks(true);
  calculateATSScore();
}

/* ─── ATS Checks & Score ─── */
function updateATSChecks(hasData) {
  const d = state.resume;
  const checks = {
    checkContact: d.fullName && (d.email || d.phone),
    checkSummary: !!d.summary,
    checkBullets: d.experience.some(e => e.bullets.trim()),
  };

  Object.entries(checks).forEach(([id, pass]) => {
    const el = $(`#${id}`);
    if (!el) return;
    el.className = `check-item ${pass ? 'pass' : 'fail'}`;
    el.innerHTML = pass
      ? '<i class="fas fa-check"></i> ' + el.textContent.trim().replace(/^[^a-zA-Z]+/, '')
      : '<i class="fas fa-circle"></i> ' + el.textContent.trim().replace(/^[^a-zA-Z]+/, '');
  });
}

function calculateATSScoreRaw() {
  const d = state.resume;
  let score = 0;
  if (d.fullName) score += 5;
  if (d.email) score += 5;
  if (d.phone) score += 5;
  if (d.summary) { score += 10; if (d.summary.length > 50) score += 5; }
  const validExp = d.experience.filter(e => e.title);
  if (validExp.length > 0) score += 10;
  if (validExp.some(e => e.bullets.trim())) score += 10;
  if (validExp.some(e => /\d+/.test(e.bullets))) score += 5;
  if (validExp.length >= 2) score += 5;
  const validEdu = d.education.filter(e => e.degree);
  if (validEdu.length > 0) score += 15;
  if (d.skills.length > 0) score += 8;
  if (d.skills.length >= 5) score += 7;
  if (d.certifications.some(c => c.name)) score += 5;
  if (d.projects.some(p => p.name)) score += 5;
  return Math.min(100, score);
}

function calculateATSScore() {
  const score = calculateATSScoreRaw();
  const scoreNum = $('#atsScoreNumber');
  const scoreCircle = $('#atsScoreCircle');
  const badge = $('#atsScore');

  if (scoreNum) {
    const circumference = 326.73;
    const offset = circumference - (score / 100) * circumference;
    scoreNum.textContent = score;
    if (scoreCircle) scoreCircle.style.strokeDashoffset = offset;
  }

  if (badge) {
    if (score >= 80) {
      badge.className = 'badge badge-success';
      badge.innerHTML = `<i class="fas fa-check-circle"></i> ATS Ready (${score}/100)`;
    } else if (score >= 50) {
      badge.className = 'badge badge-warning';
      badge.innerHTML = `<i class="fas fa-exclamation-triangle"></i> Needs Work (${score}/100)`;
    } else {
      badge.className = 'badge badge-warning';
      badge.innerHTML = `<i class="fas fa-circle-exclamation"></i> Incomplete (${score}/100)`;
    }
  }

  const formatScore = Math.min(95, 30 + (state.resume.fullName ? 65 : 0));
  const kwScore = Math.min(95, 20 + (state.resume.skills.length * 5) + (state.resume.summary ? 20 : 0));
  const contentScore = Math.min(95, 15 + (state.resume.experience.filter(e => e.title).length * 10) + (state.resume.experience.some(e => /\d+/.test(e.bullets)) ? 15 : 0) + (state.resume.projects.some(p => p.name) ? 10 : 0));

  $$('.score-bar').forEach((bar, i) => {
    const fill = bar.querySelector('.bar-fill');
    if (!fill) return;
    const vals = [formatScore, kwScore, contentScore];
    if (i < vals.length) fill.style.width = vals[i] + '%';
  });
}

/* ─────────────────────────────────────────────────────────────
   COVER LETTER
   ───────────────────────────────────────────────────────────── */
function getCoverLetterData() {
  state.coverLetter.name = $('#clName').value.trim();
  state.coverLetter.email = $('#clEmail').value.trim();
  state.coverLetter.phone = $('#clPhone').value.trim();
  state.coverLetter.location = $('#clLocation').value.trim();
  state.coverLetter.company = $('#clCompany').value.trim();
  state.coverLetter.position = $('#clPosition').value.trim();
  state.coverLetter.hiringManager = $('#clHiringManager').value.trim();
  state.coverLetter.tone = $('#clTone').value;
  state.coverLetter.jobDescription = $('#clJobDescription').value.trim();
  state.coverLetter.highlights = $('#clHighlights').value.trim();
}

function renderCoverLetterPreview() {
  const preview = $('#coverLetterPreview');
  if (!preview) return;
  const cl = state.coverLetter;

  if (!cl.generated) {
    preview.innerHTML = `<div class="preview-empty"><i class="fas fa-envelope-open-text"></i><p>Fill in the details and click "Generate Cover Letter"</p></div>`;
    return;
  }

  let html = `<div class="cl-preview-page">`;
  html += `<div class="cl-header">`;
  html += `<div class="cl-name">${escapeHtml(cl.name || 'Your Name')}</div>`;
  html += `<div class="cl-contact">${[cl.email, cl.phone, cl.location].filter(Boolean).join(' &bull; ')}</div></div>`;

  const now = new Date();
  html += `<div class="cl-date">${now.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>`;
  html += `<div class="cl-recipient">`;
  if (cl.hiringManager) html += `${escapeHtml(cl.hiringManager)}<br/>`;
  if (cl.company) html += `${escapeHtml(cl.company)}<br/>`;
  html += `</div>`;

  const salutation = cl.hiringManager ? `Dear ${escapeHtml(cl.hiringManager)},` : `Dear Hiring Manager,`;
  html += `<div class="cl-salutation">${salutation}</div>`;
  html += `<div class="cl-body">`;
  const paragraphs = cl.generated.split('\n').filter(p => p.trim());
  paragraphs.forEach(p => { if (p.trim()) html += `<p>${escapeHtml(p.trim())}</p>`; });
  html += `</div>`;
  html += `<div class="cl-closing"><div class="cl-signoff">Sincerely,</div>`;
  html += `<div class="cl-name" style="font-size:12pt;">${escapeHtml(cl.name || 'Your Name')}</div></div>`;
  html += `</div>`;
  preview.innerHTML = html;
}

async function generateCoverLetter() {
  getCoverLetterData();
  const cl = state.coverLetter;
  const btn = $('#generateCoverLetterBtn');

  if (!cl.name || !cl.company || !cl.position) {
    showToast('Please fill in your name, company, and position', 'fa-exclamation-circle');
    return;
  }

  if (state.apiKey) {
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span> Generating...';
    try {
      const text = await callAI(`
        Write a ${cl.tone} cover letter for the position of ${cl.position} at ${cl.company}.
        Candidate name: ${cl.name}
        ${cl.hiringManager ? `Hiring Manager: ${cl.hiringManager}` : ''}
        ${cl.jobDescription ? `Job Description: ${cl.jobDescription}` : ''}
        ${cl.highlights ? `Key Achievements: ${cl.highlights}` : ''}
        Format with clear paragraphs. Start with a strong opening. Be specific. End with a call to action. Do NOT include "Subject:" line.
      `);
      if (text) {
        cl.generated = text;
        saveToLocalStorage();
        renderCoverLetterPreview();
        showToast('Cover letter generated with AI!', 'fa-wand-magic-sparkles');
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-wand-magic-sparkles"></i> Generate Cover Letter';
        return;
      }
    } catch (e) { console.warn('AI failed:', e); }
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-wand-magic-sparkles"></i> Generate Cover Letter';
  }

  // Template fallback
  const tones = {
    professional: ['I am writing to express my strong interest', 'My background aligns well with', 'I am confident that my experience'],
    enthusiastic: ["I'm thrilled to apply for", "I've been following", 'I would love to bring my energy'],
    confident: ['I am an ideal candidate for', 'My track record demonstrates', 'I consistently deliver results'],
    concise: ['I am applying for', 'My experience includes', 'I would be a strong addition'],
    warm: ["It's with great excitement that I apply for", 'I admire the work', 'I would be honored to contribute'],
  };
  const t = tones[cl.tone] || tones.professional;

  const paragraphs = [
    `${t[0]} the ${cl.position} position at ${cl.company}. My skills and experience directly align with what you are looking for.`,
    `${cl.highlights ? `Key highlights: ${cl.highlights}. ` : ''}${t[1]} the requirements for this role, and I am eager to apply my expertise to help ${cl.company} succeed.`,
    `${t[2]} makes me a strong candidate. I would welcome the chance to discuss how my experience aligns with your needs.`,
    'Thank you for considering my application. I look forward to hearing from you.',
  ];

  cl.generated = paragraphs.join('\n\n');
  saveToLocalStorage();
  renderCoverLetterPreview();
  showToast('Cover letter generated!', 'fa-envelope');
}

$('#generateCoverLetterBtn')?.addEventListener('click', generateCoverLetter);

$('#clearCoverLetterBtn')?.addEventListener('click', () => {
  state.coverLetter.generated = '';
  $('#clJobDescription').value = '';
  $('#clHighlights').value = '';
  renderCoverLetterPreview();
  showToast('Cover letter cleared', 'fa-trash-can');
});

/* ─── Copy & Export Cover Letter ─── */
$('#copyCoverLetter')?.addEventListener('click', () => {
  const cl = state.coverLetter;
  if (!cl.generated) { showToast('Generate a cover letter first', 'fa-exclamation-circle'); return; }
  let text = `${cl.name || ''}\n${cl.email || ''} | ${cl.phone || ''} | ${cl.location || ''}\n\n`;
  text += `${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}\n\n`;
  text += `${cl.hiringManager || ''}\n${cl.company || ''}\n\n`;
  text += `Dear ${cl.hiringManager || 'Hiring Manager'},\n\n${cl.generated}\n\nSincerely,\n${cl.name || 'Your Name'}`;
  navigator.clipboard.writeText(text).then(() => showToast('Cover letter copied!', 'fa-copy'))
    .catch(() => showToast('Could not copy. Select manually.', 'fa-exclamation-circle'));
});

$('#exportCoverLetter')?.addEventListener('click', () => {
  if (!state.coverLetter.generated) { showToast('Generate a cover letter first', 'fa-exclamation-circle'); return; }
  renderCoverLetterPreview();
  const content = $('#coverLetterPreview').innerHTML;
  const win = window.open('', '', 'width=800,height=900');
  win.document.write(`<!DOCTYPE html><html><head><title>Cover Letter</title><style>
    @page { margin: 0.75in; } * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family:'Inter','Calibri','Arial',sans-serif; font-size:11pt; line-height:1.6; color:#222; }
    .cl-preview-page { max-width:612px; margin:0 auto; } .cl-name { font-size:14pt; font-weight:700; }
    .cl-contact { font-size:9.5pt; color:#555; margin-bottom:1rem; } .cl-date { margin-bottom:1rem; }
    .cl-body p { margin-bottom:0.75rem; } .cl-closing { margin-top:1.5rem; }
    @media print { body { -webkit-print-color-adjust:exact; } }
  </style></head><body>${content}</body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
});

/* ─────────────────────────────────────────────────────────────
   EXPORT / PRINT
   ───────────────────────────────────────────────────────────── */
function exportResumePDF() {
  getResumeData();
  if (!state.resume.fullName) {
    showToast('Add your name before exporting', 'fa-exclamation-circle');
    return;
  }
  renderFullPreview();
  $('#previewModal').classList.add('open');
}

function renderFullPreview() {
  const container = $('#fullPreviewContent');
  const preview = $('#resumePreview');
  if (container && preview) container.innerHTML = preview.innerHTML;
}

$('#expandPreview')?.addEventListener('click', exportResumePDF);

function printResume() {
  const content = $('#fullPreviewContent')?.innerHTML || $('#resumePreview')?.innerHTML;
  if (!content || content.includes('preview-empty')) {
    showToast('Build your resume first!', 'fa-exclamation-circle');
    return;
  }
  const win = window.open('', '', 'width=800,height=900');
  win.document.write(`<!DOCTYPE html><html><head><title>Resume - ${state.resume.fullName || 'Untitled'}</title>
  <style>
    @page { margin:0.5in; } * { margin:0; padding:0; box-sizing:border-box; }
    body { font-family:'Inter','Calibri','Arial',sans-serif; font-size:11pt; color:#222; line-height:1.45; }
    .rp-name { font-size:22pt; font-weight:700; text-align:center; margin-bottom:0.15rem; letter-spacing:-0.5px; }
    .rp-contact { text-align:center; font-size:9.5pt; color:#555; margin-bottom:0.6rem; }
    .rp-contact span { margin:0 0.5rem; } .rp-divider { border:none; border-top:1px solid #ccc; margin:0.5rem 0; }
    .rp-section { margin-bottom:0.7rem; }
    .rp-section-title { font-size:11pt; font-weight:700; text-transform:uppercase; letter-spacing:1px; border-bottom:1px solid #ccc; padding-bottom:0.15rem; margin-bottom:0.4rem; }
    .rp-exp-header { display:flex; justify-content:space-between; } .rp-exp-title { font-weight:700; }
    .rp-bullets { margin:0.2rem 0 0 1.2rem; }
    @media print { body { -webkit-print-color-adjust:exact; print-color-adjust:exact; } }
  </style></head><body>${content}</body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}

$('#printResumeBtn')?.addEventListener('click', () => {
  $('#previewModal').classList.remove('open');
  setTimeout(printResume, 300);
});

$('#appExportBtn')?.addEventListener('click', exportResumePDF);

/* ─── Modals ─── */
$$('.modal-close, .modal-overlay').forEach(el => {
  el.addEventListener('click', (e) => {
    if (e.target === el || e.target.closest('.modal-close')) {
      $$('.modal-overlay.open').forEach(m => m.classList.remove('open'));
    }
  });
});
$$('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.classList.remove('open');
  });
});

/* ─────────────────────────────────────────────────────────────
   TEMPLATES GALLERY
   ───────────────────────────────────────────────────────────── */
function initTemplates() {
  $$('.template-select-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const template = btn.dataset.template;
      state.selectedTemplate = template;

      $$('.template-full-card').forEach(card => {
        card.classList.remove('active');
        const selectBtn = card.querySelector('.template-select-btn');
        if (selectBtn) {
          selectBtn.className = 'btn btn-outline btn-sm template-select-btn';
          selectBtn.innerHTML = '<i class="fas fa-arrow-right"></i> Select Template';
        }
      });

      const parent = btn.closest('.template-full-card');
      if (parent) {
        parent.classList.add('active');
        btn.className = 'btn btn-primary btn-sm template-select-btn';
        btn.innerHTML = '<i class="fas fa-check"></i> Selected';
      }

      showToast(`"${template.charAt(0).toUpperCase() + template.slice(1)}" template selected`, 'fa-layer-group');
      saveToLocalStorage();
    });
  });
}

/* ─────────────────────────────────────────────────────────────
   AI ASSISTANT
   ───────────────────────────────────────────────────────────── */
let isAITyping = false;
const chatHistory = [];

function addChatMessage(content, isUser = false) {
  const msgDiv = document.createElement('div');
  msgDiv.className = `message ${isUser ? 'user' : 'bot'}`;
  msgDiv.innerHTML = `<div class="msg-avatar"><i class="fas ${isUser ? 'fa-user' : 'fa-robot'}"></i></div><div class="msg-content">${content}</div>`;
  $('#chatMessages').appendChild(msgDiv);
  $('#chatMessages').scrollTop = $('#chatMessages').scrollHeight;
}

function addTypingIndicator() {
  const div = document.createElement('div');
  div.className = 'message bot';
  div.id = 'typingIndicator';
  div.innerHTML = `<div class="msg-avatar"><i class="fas fa-robot"></i></div><div class="msg-content"><div class="typing-indicator"><span></span><span></span><span></span></div></div>`;
  $('#chatMessages').appendChild(div);
  $('#chatMessages').scrollTop = $('#chatMessages').scrollHeight;
}

function removeTypingIndicator() {
  const el = $('#typingIndicator');
  if (el) el.remove();
}

async function handleChatSend() {
  const input = $('#chatInput');
  const msg = input.value.trim();
  if (!msg || isAITyping) return;

  input.value = '';
  input.style.height = 'auto';
  addChatMessage(escapeHtml(msg), true);
  chatHistory.push({ role: 'user', content: msg });
  isAITyping = true;
  addTypingIndicator();

  try {
    let reply = '';
    if (state.apiKey) {
      reply = await callAI(`You are a career coach and resume expert. Answer concisely and helpfully. User context: ${JSON.stringify(state.resume)}. Question: ${msg}`);
    }
    if (!reply) reply = generateLocalAIResponse(msg);
    removeTypingIndicator();
    const formatted = reply.replace(/\n/g, '<br/>');
    addChatMessage(formatted);
    chatHistory.push({ role: 'assistant', content: reply });
  } catch (e) {
    removeTypingIndicator();
    addChatMessage('Sorry, I encountered an error. Please try again.');
  }
  isAITyping = false;
  $('#chatInput').focus();
}

function generateLocalAIResponse(msg) {
  const lower = msg.toLowerCase();
  const d = state.resume;

  if (lower.includes('summary') || lower.includes('improve') || lower.includes('rewrite')) {
    if (d.summary) return `Here's a refined version of your summary:\n\n${d.summary}\n\nTip: Keep it to 2-3 sentences. Focus on your years of experience, key expertise, and quantifiable impact.`;
    return `I don't see a summary yet. Try writing one that includes:\n• Your years of experience\n• Your core expertise (e.g., "full-stack development")\n• A key achievement or impact\n• What you're looking for next`;
  }

  if (lower.includes('bullet') || lower.includes('point')) {
    return `Great bullet points follow this formula:\n\n<strong>Action Verb + Task/Method + Quantifiable Result</strong>\n\nExamples:\n• "Led a team of 5 engineers to redesign the payment system, reducing transaction failures by 40%"\n• "Developed a real-time analytics dashboard serving 10K+ daily active users"\n• "Implemented CI/CD pipeline, cutting deployment time from 2 hours to 15 minutes"\n\nPro tip: Start each bullet with a strong action verb (Developed, Led, Improved, Designed).`;
  }

  if (lower.includes('skill')) {
    const role = msg.match(/(\w+)\s*(developer|engineer|designer|manager)/i);
    const target = role ? role[1] + ' ' + role[2] : 'your target role';
    return `Here are high-demand skills for ${target}:\n\n<strong>Technical:</strong> JavaScript/TypeScript, React, Node.js, Python, Cloud (AWS/GCP/Azure), Docker, SQL/NoSQL, REST APIs, GraphQL\n\n<strong>Soft Skills:</strong> Cross-functional collaboration, Agile, Technical leadership, Problem-solving\n\nOnly list skills you can confidently discuss in an interview.`;
  }

  if (lower.includes('cover letter')) {
    return `To write a compelling cover letter:\n\n1. <strong>Opening:</strong> State the position and express genuine interest\n2. <strong>Body (2-3 paragraphs):</strong> Connect your experience to job requirements. Use specific examples and metrics.\n3. <strong>Closing:</strong> Reiterate enthusiasm and request an interview\n\nKeep it to 300-400 words. Use the Cover Letter tab to generate one!`;
  }

  if (lower.includes('ats')) {
    return `ATS tips for your resume:\n\n✅ <strong>Do:</strong>\n• Use single-column layout\n• Standard section headings\n• Save as .docx or text-based PDF\n• Include keywords from the job description\n• Use bullet points (not paragraphs)\n\n❌ <strong>Don't:</strong>\n• Use tables, columns, or text boxes\n• Include icons or images\n• Use headers/footers for contact info\n• Get creative with section names`;
  }

  return `Here are ways I can help:\n\n<strong>✏️ Improve your summary</strong> — Say "Improve my summary"\n<strong>📋 Generate bullet points</strong> — Ask "Generate bullet points for [role]"\n<strong>💡 Suggest skills</strong> — Say "Suggest skills for [role]"\n<strong>📝 Cover letter tips</strong> — Ask about cover letters\n<strong>✅ ATS optimization</strong> — Ask "How to make my resume ATS-friendly?"\n\nWhat would you like help with?`;
}

/* ─── AI API Integration ─── */
async function callAI(prompt) {
  if (!state.apiKey) return '';

  try {
    if (state.apiProvider === 'gemini') {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${state.apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7, maxOutputTokens: 800 } }),
      });
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      const data = await res.json();
      return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }
    if (state.apiProvider === 'groq') {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${state.apiKey}` },
        body: JSON.stringify({ model: 'llama-3.1-8b-instant', messages: [{ role: 'user', content: prompt }], temperature: 0.7, max_tokens: 800 }),
      });
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      const data = await res.json();
      return data?.choices?.[0]?.message?.content || '';
    }
    if (state.apiProvider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${state.apiKey}` },
        body: JSON.stringify({ model: 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }], temperature: 0.7, max_tokens: 800 }),
      });
      if (!res.ok) throw new Error(`API error: ${res.status}`);
      const data = await res.json();
      return data?.choices?.[0]?.message?.content || '';
    }
  } catch (e) { console.warn('AI call failed:', e); return ''; }
  return '';
}

async function handleAISuggest(field) {
  if (!state.apiKey) {
    navigateAppPage('settings');
    showToast('Configure your API key in Settings first', 'fa-key');
    return;
  }

  getResumeData();
  const d = state.resume;
  let prompt = '';

  if (field === 'summary') {
    const exp = d.experience.filter(e => e.title).slice(0, 2);
    prompt = `Write a professional summary (2-3 sentences) for a candidate with this background:\n${exp.map(e => `- ${e.title} at ${e.company}`).join('\n')}\nSkills: ${d.skills.join(', ') || 'Not specified'}\nMake it ATS-friendly, concise, and impact-focused.`;
  } else if (field === 'skills') {
    const exp = d.experience.filter(e => e.title);
    prompt = `Based on this work experience, suggest 8-12 relevant skills:\n${exp.map(e => `- ${e.title} at ${e.company}`).join('\n')}\nReturn as a comma-separated list.`;
  }

  if (!prompt) return;

  try {
    const text = await callAI(prompt);
    if (text) {
      if (field === 'summary') {
        $('#summary').value = text;
        $('#summary').dispatchEvent(new Event('input'));
        showToast('Summary updated with AI!', 'fa-wand-magic-sparkles');
      } else if (field === 'skills') {
        const skills = text.split(',').map(s => s.trim()).filter(s => s);
        skills.forEach(s => { if (!state.resume.skills.includes(s)) state.resume.skills.push(s); });
        initSkillsInput();
        showToast('Skills suggested by AI!', 'fa-wand-magic-sparkles');
      }
    }
  } catch (e) { showToast('AI suggestion failed', 'fa-exclamation-circle'); }
}

$$('.ai-suggest-btn').forEach(btn => {
  btn.addEventListener('click', () => handleAISuggest(btn.dataset.field));
});

/* ─── AI Chat Events ─── */
$('#sendChatBtn')?.addEventListener('click', handleChatSend);
$('#chatInput')?.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleChatSend(); }
});
$('#chatInput')?.addEventListener('input', () => {
  const val = $('#chatInput').value.trim();
  $('#sendChatBtn').disabled = !val;
  $('#chatInput').style.height = 'auto';
  $('#chatInput').style.height = Math.min($('#chatInput').scrollHeight, 120) + 'px';
});

$$('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    $('#chatInput').value = chip.dataset.prompt;
    $('#chatInput').dispatchEvent(new Event('input'));
    handleChatSend();
  });
});

/* ─── Version Management ─── */
function saveVersion() {
  getResumeData();
  const version = { id: Date.now(), date: new Date().toLocaleString(), data: JSON.parse(JSON.stringify(state.resume)) };
  state.savedVersions.push(version);
  if (state.savedVersions.length > 10) state.savedVersions.shift();
  saveToLocalStorage();
  renderSavedVersions();
  showToast('Version saved!', 'fa-save');
}

function renderSavedVersions() {
  const container = $('#savedVersions');
  if (!container) return;
  if (state.savedVersions.length === 0) {
    container.innerHTML = '<p class="help-text">No saved versions yet</p>';
    return;
  }
  container.innerHTML = state.savedVersions.map((v, i) => `
    <div class="version-item" style="display:flex;align-items:center;justify-content:space-between;padding:0.4rem 0;border-bottom:1px solid var(--border-light);font-size:0.8rem;">
      <span style="color:var(--text-secondary)">${escapeHtml(v.date)}</span>
      <div style="display:flex;gap:0.3rem;">
        <button class="btn btn-sm btn-ghost load-version" data-index="${i}" title="Load"><i class="fas fa-upload"></i></button>
        <button class="btn btn-sm btn-ghost del-version" data-index="${i}" title="Delete" style="color:var(--accent-danger)"><i class="fas fa-trash-can"></i></button>
      </div>
    </div>`).join('');

  $$('.load-version').forEach(btn => {
    btn.addEventListener('click', () => {
      const i = parseInt(btn.dataset.index);
      const ver = state.savedVersions[i];
      if (ver) { Object.assign(state.resume, ver.data); applyLoadedData(); renderResumePreview(); showToast('Version loaded!', 'fa-upload'); }
    });
  });
  $$('.del-version').forEach(btn => {
    btn.addEventListener('click', () => {
      state.savedVersions.splice(parseInt(btn.dataset.index), 1);
      saveToLocalStorage();
      renderSavedVersions();
    });
  });
}

$('#saveVersionBtn')?.addEventListener('click', saveVersion);

/* ─────────────────────────────────────────────────────────────
   SETTINGS
   ───────────────────────────────────────────────────────────── */
$('#saveProfileBtn')?.addEventListener('click', () => {
  const name = $('#settingsName').value.trim();
  const email = $('#settingsEmail').value.trim();
  if (!name || !email) { showToast('Please fill in name and email', 'fa-exclamation-circle'); return; }
  if (state.user) {
    state.user.name = name;
    state.user.email = email;
    localStorage.setItem('resumeai_user', JSON.stringify(state.user));
    updateUserInfo();
    showToast('Profile saved!', 'fa-check');
  }
});

$('#settingsDarkMode')?.addEventListener('change', function() {
  if (this.checked) {
    document.documentElement.setAttribute('data-theme', 'dark');
    state.theme = 'dark';
    $('#appThemeToggle').innerHTML = '<i class="fas fa-sun"></i>';
  } else {
    document.documentElement.removeAttribute('data-theme');
    state.theme = 'light';
    $('#appThemeToggle').innerHTML = '<i class="fas fa-moon"></i>';
  }
  saveToLocalStorage();
});

$('#settingsSidebarCollapsed')?.addEventListener('change', function() {
  const sidebar = $('#appSidebar');
  if (this.checked) {
    sidebar.classList.add('collapsed');
  } else {
    sidebar.classList.remove('collapsed');
  }
  state.sidebarCollapsed = this.checked;
  saveToLocalStorage();
});

/* ─── Settings API Key ─── */
$('#settingsApiProvider')?.addEventListener('change', () => {
  const links = {
    gemini: 'Get your free Gemini API key at <a href="https://aistudio.google.com/apikey" target="_blank">Google AI Studio</a>',
    groq: 'Get your free Groq API key at <a href="https://console.groq.com/keys" target="_blank">Groq Console</a>',
    openai: 'Get your OpenAI API key at <a href="https://platform.openai.com/api-keys" target="_blank">OpenAI Platform</a>',
  };
  const info = $('#settingsProviderInfo');
  if (info) info.innerHTML = `<i class="fas fa-info-circle"></i> <span>${links[$('#settingsApiProvider').value] || links.gemini}</span>`;
});

$('#saveApiKeyBtn')?.addEventListener('click', () => {
  state.apiKey = $('#settingsApiKey').value.trim();
  state.apiProvider = $('#settingsApiProvider').value;
  if (state.apiKey) {
    localStorage.setItem('resumeai_apikey', state.apiKey);
    localStorage.setItem('resumeai_provider', state.apiProvider);
    showToast('API key saved!', 'fa-check');
  } else {
    localStorage.removeItem('resumeai_apikey');
    localStorage.removeItem('resumeai_provider');
    showToast('API key removed', 'fa-trash-can');
  }
});

$('#clearApiKeyBtn')?.addEventListener('click', () => {
  state.apiKey = '';
  $('#settingsApiKey').value = '';
  localStorage.removeItem('resumeai_apikey');
  localStorage.removeItem('resumeai_provider');
  showToast('API key cleared', 'fa-trash-can');
});

/* ─── Clear All Data ─── */
$('#settingsClearData')?.addEventListener('click', () => {
  if (confirm('This will permanently delete all your resumes, cover letters, and saved versions. Are you sure?')) {
    if (confirm('This cannot be undone! Continue?')) {
      state.resume = { fullName: '', email: '', phone: '', location: '', linkedin: '', portfolio: '', summary: '', experience: [], education: [], skills: [], certifications: [], projects: [], languages: [], awards: [] };
      state.coverLetter = { name: '', email: '', phone: '', location: '', company: '', position: '', hiringManager: '', tone: 'professional', jobDescription: '', highlights: '', generated: '' };
      state.savedVersions = [];
      saveToLocalStorage();
      applyLoadedData();
      renderResumePreview();
      renderCoverLetterPreview();
      updateDashboard();
      showToast('All data cleared', 'fa-trash-can');
    }
  }
});

/* ─── Theme Toggle (App) ─── */
$('#appThemeToggle')?.addEventListener('click', () => {
  const isDark = state.theme === 'dark';
  state.theme = isDark ? 'light' : 'dark';
  if (state.theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    $('#appThemeToggle').innerHTML = '<i class="fas fa-sun"></i>';
    $('#settingsDarkMode').checked = true;
  } else {
    document.documentElement.removeAttribute('data-theme');
    $('#appThemeToggle').innerHTML = '<i class="fas fa-moon"></i>';
    $('#settingsDarkMode').checked = false;
  }
  saveToLocalStorage();
});

/* ─────────────────────────────────────────────────────────────
   LOCAL STORAGE
   ───────────────────────────────────────────────────────────── */
function saveToLocalStorage() {
  try {
    localStorage.setItem('resumeai_data', JSON.stringify({
      resume: state.resume,
      coverLetter: { ...state.coverLetter },
      savedVersions: state.savedVersions,
      theme: state.theme,
      selectedTemplate: state.selectedTemplate,
      sidebarCollapsed: state.sidebarCollapsed,
    }));
  } catch (e) { console.warn('Could not save:', e); }
}

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem('resumeai_data');
    if (raw) {
      const data = JSON.parse(raw);
      if (data.resume) Object.assign(state.resume, data.resume);
      if (data.coverLetter) Object.assign(state.coverLetter, data.coverLetter);
      if (data.savedVersions) state.savedVersions = data.savedVersions;
      if (data.theme) state.theme = data.theme;
      if (data.selectedTemplate) state.selectedTemplate = data.selectedTemplate;
      if (data.sidebarCollapsed !== undefined) state.sidebarCollapsed = data.sidebarCollapsed;
    }
    const apiKey = localStorage.getItem('resumeai_apikey');
    const apiProvider = localStorage.getItem('resumeai_provider');
    if (apiKey) state.apiKey = apiKey;
    if (apiProvider) state.apiProvider = apiProvider;
  } catch (e) { console.warn('Could not load:', e); }
}

function applyLoadedData() {
  $('#fullName').value = state.resume.fullName || '';
  $('#email').value = state.resume.email || '';
  $('#phone').value = state.resume.phone || '';
  $('#location').value = state.resume.location || '';
  $('#linkedin').value = state.resume.linkedin || '';
  $('#portfolio').value = state.resume.portfolio || '';
  $('#summary').value = state.resume.summary || '';

  $('#clName').value = state.coverLetter.name || '';
  $('#clEmail').value = state.coverLetter.email || '';
  $('#clPhone').value = state.coverLetter.phone || '';
  $('#clLocation').value = state.coverLetter.location || '';
  $('#clCompany').value = state.coverLetter.company || '';
  $('#clPosition').value = state.coverLetter.position || '';
  $('#clHiringManager').value = state.coverLetter.hiringManager || '';
  $('#clTone').value = state.coverLetter.tone || 'professional';
  $('#clJobDescription').value = state.coverLetter.jobDescription || '';
  $('#clHighlights').value = state.coverLetter.highlights || '';

  // Theme
  if (state.theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    $('#appThemeToggle').innerHTML = '<i class="fas fa-sun"></i>';
    $('#settingsDarkMode').checked = true;
  } else {
    document.documentElement.removeAttribute('data-theme');
    $('#appThemeToggle').innerHTML = '<i class="fas fa-moon"></i>';
    $('#settingsDarkMode').checked = false;
  }

  // Sidebar
  if (state.sidebarCollapsed) {
    $('#appSidebar').classList.add('collapsed');
    $('#settingsSidebarCollapsed').checked = true;
  }

  // Settings fields
  if (state.user) {
    $('#settingsName').value = state.user.name || '';
    $('#settingsEmail').value = state.user.email || '';
  }
  $('#settingsApiKey').value = state.apiKey || '';
  $('#settingsApiProvider').value = state.apiProvider || 'gemini';

  initSkillsInput();
  renderExistingEntries();
  renderResumePreview();
  renderCoverLetterPreview();
  renderSavedVersions();

  // Template selection UI
  $$('.template-full-card').forEach(card => {
    const tpl = card.dataset.template;
    if (tpl === state.selectedTemplate) {
      card.classList.add('active');
      const btn = card.querySelector('.template-select-btn');
      if (btn) { btn.className = 'btn btn-primary btn-sm template-select-btn'; btn.innerHTML = '<i class="fas fa-check"></i> Selected'; }
    }
  });
}

/* ─────────────────────────────────────────────────────────────
   FAQ ACCORDION
   ───────────────────────────────────────────────────────────── */
function initFAQ() {
  $$('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('open');
      $$('.faq-item').forEach(i => i.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });
}

/* ─── Landing Nav Scroll Effect ─── */
function initLandingNav() {
  window.addEventListener('scroll', () => {
    const nav = $('.landing-nav');
    if (nav) {
      if (window.scrollY > 50) nav.classList.add('scrolled');
      else nav.classList.remove('scrolled');
    }
  });
}

/* ─────────────────────────────────────────────────────────────
   UTILITIES
   ───────────────────────────────────────────────────────────── */
function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function debounce(fn, ms = 300) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
}

const debouncedAutoSave = debounce(() => {
  getResumeData();
  saveToLocalStorage();
  renderResumePreview();
});

/* ─────────────────────────────────────────────────────────────
   KEYBOARD SHORTCUTS
   ───────────────────────────────────────────────────────────── */
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault();
    debouncedAutoSave();
    showToast('Saved!', 'fa-floppy-disk');
  }
});

/* ─────────────────────────────────────────────────────────────
   INITIALIZE
   ───────────────────────────────────────────────────────────── */
function init() {
  loadFromLocalStorage();

  // Init auth
  initAuth();

  // Landing page features
  setupLandingCTAs();
  initFAQ();
  initLandingNav();

  // App features
  initSidebarNav();
  initTemplates();
  initSkillsInput();

  // Apply data to forms
  applyLoadedData();

  // Auth page navigation from landing hero/CTA links
  // (handled by setupLandingCTAs)

  console.log('🚀 ResumeAI initialized');
  console.log(`📋 ${state.resume.experience.length} experience entries, ${state.resume.skills.length} skills`);
}

document.addEventListener('DOMContentLoaded', init);
