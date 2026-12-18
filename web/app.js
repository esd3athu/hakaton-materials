/**
 * ИИ-наставник УрФУ — интерфейс, концепт 2.1
 * Спокойный и предсказуемый UX: один акцент, меньше блоков,
 * понятные действия на каждом экране.
 */
(() => {
  'use strict';

  // -------------------- Константы и состояние --------------------
  const SKIP_KEY = 'mentor_onboarding_skipped';
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const WEEKDAYS = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
  const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

  const CHALLENGES = [
    'Откройте рабочую программу и выпишите 3 темы, которые вызывают вопросы.',
    'Пройдите проверочную работу по одной теме.',
    'Сделайте одну задачу из плана — даже 15 минут считаются.',
    'Объясните вслух одну тему так, будто рассказываете одногруппнику.',
    'Перечитайте конспект последней лекции и выделите 3 главные мысли.',
    'Разбейте одну большую задачу на 3 маленьких шага.',
    'Закройте конспект и выпишите по памяти 5 понятий из последней темы.',
  ];

  const STUDY_BLOCKS = [
    { id: 'lecture', title: 'На лекции', sub: 'Фиксируйте структуру и вопросы, а не каждое слово.', items: ['До лекции: просмотрите тему и выпишите 2 вопроса.', 'На лекции: записывайте тезисы, а не всё подряд.', 'Помечайте непонятное знаком «?» и разберите после.', 'В конце: сформулируйте 3 главные мысли.'] },
    { id: 'practice', title: 'На практике', sub: 'Цель — понять, где ломается решение.', items: ['Разберите условие: что дано и что нужно найти.', 'Сначала решите маленький пример вручную.', 'Если ошибка — зафиксируйте, на каком шаге она возникла.', 'После: перескажите решение вслух или в 3 предложениях.'] },
    { id: 'homework', title: 'Домашка', sub: 'Начинайте с самого маленького шага на 15 минут.', items: ['Разбейте задание на шаги по 15–30 минут.', 'Сначала сделайте самый понятный шаг.', 'Не поняли — сформулируйте конкретный вопрос.', 'Проверьте результат по критериям из документа.'] },
    { id: 'repeat', title: 'Повторение', sub: 'Память любит интервалы, а не ночь перед экзаменом.', items: ['Повторяйте тему через 1 день, 3 дня и неделю.', 'Закройте конспект и расскажите тему по памяти.', 'Смешивайте темы, а не зубрите один блок подряд.', 'Отмечайте темы, где ошиблись, — их повторяйте чаще.'] },
  ];

  const STUDY_TIPS = [
    'Совет дня: перед учёбой уберите телефон в другую комнату на 25 минут — это честнее силы воли.',
    'Совет дня: после лекции потратьте 5 минут и запишите 3 главные мысли, пока не забыли.',
    'Совет дня: если не хочется начинать, договоритесь с собой на 10 минут. Обычно дальше идёт легче.',
    'Совет дня: объясните тему одногруппнику. Если не получается — вы нашли место, где нужно разобраться.',
    'Совет дня: планируйте отдых так же серьёзно, как задачи. Он тоже часть плана.',
    'Совет дня: начните с самой сложной задачи, пока голова свежая, а не с самой приятной.',
    'Совет дня: перед сессией важнее сон, чем ещё одна ночь конспектов.',
  ];

  const ROUTE_META = {
    home: { title: 'Сегодня', eyebrow: 'Главная' },
    chat: { title: 'Наставник', eyebrow: 'Обучение' },
    study: { title: 'Учёба', eyebrow: 'Обучение' },
    profile: { title: 'Профиль', eyebrow: 'Мой прогресс' },
    documents: { title: 'Документы', eyebrow: 'Материалы' },
  };

  const state = {
    route: 'home',
    studyTab: 'plan',
    profileTab: 'goals',
    userId: Number(localStorage.getItem('mentor_user_id') || 0) || null,
    user: null,
    health: null,
    stats: null,
    disciplines: [],
    documents: [],
    goals: [],
    tasks: [],
    schedule: [],
    progress: null,
    taskFilter: 'all',
    planDays: 14,
    chatBusy: false,
    chatMode: 'answer',
    week: null,
    streak: 0,
    lastQuiz: null,
    confirm: null,
  };

  // -------------------- Мелкие утилиты --------------------
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtDate(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  }

  function fmtDateShort(iso) {
    if (!iso) return '';
    const d = new Date(iso + 'T00:00:00');
    return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  }

  function initials(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join('');
  }

  function pad2(n) { return String(n).padStart(2, '0'); }
  function localDate(d = new Date()) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function startOfWeek(date = new Date()) {
    const d = new Date(date);
    const day = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - day);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  function dayOfYear() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    return Math.floor((now - start) / 86400000);
  }
  function plural(n, one, few, many) {
    const abs = Math.abs(Number(n)) % 100;
    const last = abs % 10;
    if (abs > 10 && abs < 20) return many;
    if (last > 1 && last < 5) return few;
    if (last === 1) return one;
    return many;
  }
  const tasksWord = (n) => plural(n, 'задача', 'задачи', 'задач');
  const daysWord = (n) => plural(n, 'день', 'дня', 'дней');
  const questionsWord = (n) => plural(n, 'вопрос', 'вопроса', 'вопросов');

  function greetingWord() {
    const h = new Date().getHours();
    if (h < 5) return 'Доброй ночи';
    if (h < 12) return 'Доброе утро';
    if (h < 18) return 'Добрый день';
    return 'Добрый вечер';
  }

  function personalKey(name) { return `mentor_${name}_${state.userId || 'guest'}`; }
  function loadStore(name, fallback) {
    try {
      const raw = localStorage.getItem(personalKey(name));
      return raw === null ? fallback : JSON.parse(raw);
    } catch { return fallback; }
  }
  function saveStore(name, value) {
    try { localStorage.setItem(personalKey(name), JSON.stringify(value)); } catch { /* ignore */ }
  }

  // -------------------- Offline / toast / modal --------------------
  let isOffline = false;
  function setOffline(flag) {
    isOffline = flag;
    $('#offlineBanner')?.classList.toggle('is-hidden', !flag);
    if (flag) setStatus(false);
  }

  function toast(message, type = 'info', timeout = 3400) {
    const box = $('#toasts');
    if (!box) return;
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.textContent = message;
    box.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-visible'));
    setTimeout(() => {
      el.classList.remove('is-visible');
      setTimeout(() => el.remove(), 220);
    }, timeout);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
  }
  function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
  }

  class OfflineError extends Error {
    constructor() { super('Нет связи с сервером'); this.name = 'OfflineError'; }
  }

  async function api(path, options = {}) {
    const opts = { headers: { ...(options.headers || {}) }, ...options };
    if (opts.body && !(opts.body instanceof FormData) && !opts.headers['Content-Type']) {
      opts.headers['Content-Type'] = 'application/json';
      if (typeof opts.body !== 'string') opts.body = JSON.stringify(opts.body);
    }
    let res;
    try {
      res = await fetch(path, opts);
    } catch {
      setOffline(true);
      throw new OfflineError();
    }
    setOffline(false);
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
    if (!res.ok) {
      const detail = data?.detail || data?.message || `Ошибка ${res.status}`;
      const error = new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
      error.status = res.status;
      error.data = data;
      throw error;
    }
    return data;
  }

  // -------------------- Markdown (безопасный, минимальный) --------------------
  function inlineMd(text) {
    let s = escapeHtml(text);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\[(\d{1,2})\]/g, '<span class="cite">[$1]</span>');
    return s;
  }

  function renderMarkdown(text) {
    const src = String(text ?? '').replace(/\r\n/g, '\n');
    const lines = src.split('\n');
    let html = '';
    let inList = null;
    let para = [];
    const flushPara = () => {
      if (!para.length) return;
      html += `<p>${inlineMd(para.join(' '))}</p>`;
      para = [];
    };
    const closeList = () => {
      if (inList) { html += `</${inList}>`; inList = null; }
    };

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (!trimmed) { flushPara(); closeList(); continue; }

      const next = (lines[i + 1] || '').trim();
      if (trimmed.startsWith('|') && next.startsWith('|') && /^[|\s:-]+$/.test(next) && next.includes('-')) {
        flushPara(); closeList();
        const parseRow = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
        const header = parseRow(trimmed);
        const rows = [];
        let j = i + 2;
        while (j < lines.length && lines[j].trim().startsWith('|')) { rows.push(parseRow(lines[j])); j++; }
        html += `<div class="table-wrap"><table><thead><tr>${header.map((h) => `<th>${inlineMd(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inlineMd(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
        i = j - 1;
        continue;
      }

      const h = trimmed.match(/^(#{1,4})\s+(.*)$/);
      if (h) { flushPara(); closeList(); const level = h[1].length; html += `<h${level}>${inlineMd(h[2])}</h${level}>`; continue; }

      if (/^(-{3,}|\*{3,})$/.test(trimmed)) { flushPara(); closeList(); html += '<hr>'; continue; }

      const bq = trimmed.match(/^>\s?(.*)$/);
      if (bq) { flushPara(); closeList(); html += `<blockquote>${inlineMd(bq[1])}</blockquote>`; continue; }

      const ul = trimmed.match(/^[-*•]\s+(.*)$/);
      if (ul) {
        flushPara();
        if (inList !== 'ul') { closeList(); html += '<ul>'; inList = 'ul'; }
        html += `<li>${inlineMd(ul[1])}</li>`;
        continue;
      }

      const ol = trimmed.match(/^(\d+)[.)]\s+(.*)$/);
      if (ol) {
        flushPara();
        if (inList !== 'ol') { closeList(); html += '<ol>'; inList = 'ol'; }
        html += `<li>${inlineMd(ol[2])}</li>`;
        continue;
      }

      closeList();
      para.push(trimmed);
    }
    flushPara(); closeList();
    return html || `<p>${inlineMd(src)}</p>`;
  }

  function sourcesDetails(sources) {
    const list = Array.isArray(sources) ? sources : [];
    if (!list.length) return '';
    const items = list.map((s, i) => {
      const n = s.n || i + 1;
      const meta = [s.section, s.page ? `стр. ${s.page}` : null].filter(Boolean).join(' · ');
      const snippet = String(s.snippet || '');
      return `<div class="msg__source">
        <b>[${n}] ${escapeHtml(s.source || 'Источник')}</b>
        ${meta ? `<small>${escapeHtml(meta)}</small>` : ''}
        ${snippet ? `<cite>${escapeHtml(snippet.slice(0, 260))}${snippet.length > 260 ? '…' : ''}</cite>` : ''}
      </div>`;
    }).join('');
    return `<details class="msg__sources"><summary>Источники · ${list.length}</summary><div class="msg__sources-list">${items}</div></details>`;
  }

  function loadingBlock(widths) {
    return `<div class="skeleton-stack">${(widths || ['60%', '40%']).map((w) => `<div class="skeleton" style="width:${w};height:12px"></div>`).join('')}</div>`;
  }
  function errorBlock(message) {
    return `<div class="retry-row"><span>${escapeHtml(message)}</span><button class="btn btn--ghost btn--sm" type="button" data-retry>Повторить</button></div>`;
  }
  function bindRetry(root, fn) {
    const btn = root?.querySelector('[data-retry]');
    if (btn) btn.addEventListener('click', fn);
  }

  // -------------------- Роутинг и навигация --------------------
  function setStudyTab(tab) {
    if (!['plan', 'quiz'].includes(tab)) tab = 'plan';
    state.studyTab = tab;
    $$('#studyTabs .segmented__btn').forEach((b) => b.classList.toggle('is-active', b.dataset.studyTab === tab));
    $('#study-plan')?.classList.toggle('is-active', tab === 'plan');
    $('#study-quiz')?.classList.toggle('is-active', tab === 'quiz');
  }

  function setProfileTab(tab) {
    if (!['goals', 'tasks'].includes(tab)) tab = 'goals';
    state.profileTab = tab;
    $$('#profileTabs .segmented__btn').forEach((b) => b.classList.toggle('is-active', b.dataset.profileTab === tab));
    $$('.profile-tab').forEach((p) => p.classList.toggle('is-active', p.id === `ptab-${tab}`));
  }

  function routeFromHash() {
    const m = (location.hash || '').match(/^#\/([a-z]+)/);
    return m && ROUTE_META[m[1]] ? m[1] : 'home';
  }

  function setRoute(route, opts = {}) {
    if (!ROUTE_META[route]) route = 'home';
    state.route = route;
    $$('.view').forEach((v) => v.classList.toggle('is-active', v.id === `view-${route}`));
    $$('.nav__item[data-route]').forEach((btn) => {
      const active = btn.dataset.route === route;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
    $('#pageTitle').textContent = ROUTE_META[route].title;
    $('#pageEyebrow').textContent = ROUTE_META[route].eyebrow;
    if (opts.studyTab) setStudyTab(opts.studyTab);
    if (opts.profileTab) setProfileTab(opts.profileTab);
    if (opts.push !== false) {
      if (location.hash !== `#/${route}`) history.replaceState(null, '', `#/${route}`);
    }
    closeSidebar();
    if (!opts.keepScroll) window.scrollTo({ top: 0 });

    if (opts.skipLoad) return;
    if (route === 'home') renderHome();
    if (route === 'study') renderStudyExtras();
    if (route === 'profile') refreshPersonal();
    if (route === 'documents') refreshKnowledge();
  }

  function openSidebar() { $('#sidebar')?.classList.add('is-open'); $('#sidebarOverlay')?.classList.add('is-open'); }
  function closeSidebar() { $('#sidebar')?.classList.remove('is-open'); $('#sidebarOverlay')?.classList.remove('is-open'); }

  // -------------------- Данные: health / stats / documents --------------------
  function setStatus(ok) {
    const dot = $('#statusDot');
    const text = $('#statusText');
    if (!dot || !text) return;
    dot.classList.toggle('is-ok', Boolean(ok));
    dot.classList.toggle('is-bad', !ok);
    text.textContent = ok ? 'Сервер работает' : 'Нет связи';
  }

  async function loadHealth() {
    try {
      const h = await api('/api/health');
      state.health = h;
      setStatus(true);
      return h;
    } catch (e) {
      if (e instanceof OfflineError) setStatus(false);
      return null;
    }
  }

  async function loadStats() {
    try {
      state.stats = await api('/api/stats');
      renderStats();
      return state.stats;
    } catch (e) {
      if (!(e instanceof OfflineError)) console.warn('stats error', e);
      return null;
    }
  }

  async function loadDisciplines() {
    try {
      const d = await api('/api/disciplines');
      state.disciplines = d?.items || [];
      renderDisciplines();
      fillDisciplineSelects();
      return state.disciplines;
    } catch (e) {
      if (!(e instanceof OfflineError)) {
        const box = $('#kbDisciplineCards');
        if (box) {
          box.innerHTML = errorBlock('Не удалось загрузить дисциплины.');
          bindRetry(box, loadDisciplines);
        }
        console.warn('disciplines error', e);
      }
      return [];
    }
  }

  async function loadDocuments() {
    try {
      const d = await api('/api/documents');
      state.documents = d?.items || [];
      renderDocuments();
      return state.documents;
    } catch (e) {
      if (!(e instanceof OfflineError)) {
        const box = $('#docList');
        if (box) {
          box.innerHTML = errorBlock('Не удалось загрузить документы.');
          bindRetry(box, loadDocuments);
        }
        console.warn('documents error', e);
      }
      return [];
    }
  }

  async function refreshKnowledge() {
    await Promise.allSettled([loadStats(), loadDisciplines(), loadDocuments()]);
    renderHome();
  }

  function renderStats() {
    const s = state.stats || {};
    const docs = s.documents ?? 0;
    const chunks = s.chunks ?? 0;
    const disc = state.disciplines?.length ?? 0;
    $('#kbDocs').textContent = docs;
    $('#kbChunks').textContent = chunks;
    $('#kbDisciplines').textContent = disc;
    $('#metaEmbedder').textContent = s.embedder || '—';
    $('#metaStore').textContent = s.vector_backend || '—';
    $('#metaLlm').textContent = s.llm_provider || 'extractive';
    $('#footerMeta').textContent = `${s.llm_provider || 'extractive'}${s.embedder ? ` · ${s.embedder}` : ''}`;
    $('#homeNoDocs')?.classList.toggle('is-hidden', !(state.stats && !state.stats.ready));
    renderHome();
  }

  function renderDisciplines() {
    const list = state.disciplines || [];
    const box = $('#kbDisciplineCards');
    if (box) {
      box.innerHTML = list.length
        ? list.map((d) => `<div class="discipline-row"><b>${escapeHtml(d.name || 'Без названия')}</b><span>${d.chunks ?? 0} фр.</span></div>`).join('')
        : '<p class="muted small">Пока пусто.</p>';
    }
    const stat = $('#kbDisciplines');
    if (stat) stat.textContent = list.length;
  }

  function fillDisciplineSelects() {
    const list = state.disciplines || [];
    const options = ['<option value="">Все дисциплины</option>']
      .concat(list.map((d) => `<option value="${escapeHtml(d.name)}">${escapeHtml(d.name)}</option>`))
      .join('');
    ['chatDiscipline', 'planDiscipline', 'quizDiscipline'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const prev = el.value;
      el.innerHTML = options;
      if (prev) el.value = prev;
    });
  }

  function renderDocuments() {
    const list = state.documents || [];
    const box = $('#docList');
    if (!box) return;
    if (!list.length) {
      box.innerHTML = '<p class="empty-hint">Документы ещё не загружены. Нажмите «Демо-данные» или загрузите PDF/DOCX.</p>';
      return;
    }
    box.innerHTML = list.map((doc) => {
      const name = doc.source || doc.filename || doc.name || 'Документ';
      const ext = (name.split('.').pop() || 'file').slice(0, 4).toUpperCase();
      const disc = doc.discipline ? escapeHtml(doc.discipline) : 'Дисциплина не определена';
      const chunks = doc.chunks ?? null;
      return `<div class="doc-item">
        <div class="doc-item__type">${escapeHtml(ext)}</div>
        <div class="doc-item__body">
          <div class="doc-item__name">${escapeHtml(name)}</div>
          <div class="doc-item__meta">${disc}${chunks != null ? ` · ${chunks} фрагментов` : ''}</div>
        </div>
      </div>`;
    }).join('');
  }

  // -------------------- Главная «Сегодня» --------------------
  function renderHome() {
    const noDocs = $('#homeNoDocs');
    if (noDocs) noDocs.classList.toggle('is-hidden', !(state.stats && !state.stats.ready));

    const focus = $('#focusCard');
    const goalBox = $('#goalCard');
    const habitBox = $('#habitCard');
    if (!focus || !goalBox || !habitBox) return;

    const docsCount = state.stats?.documents ?? 0;

    if (!state.userId || !state.user) {
      focus.innerHTML = `
        <p class="focus-card__eyebrow">ИИ-наставник по обучению</p>
        <h2 class="focus-card__title">Учитесь спокойно. Двигайтесь уверенно.</h2>
        <p class="focus-card__lead">Наставник отвечает по вашим учебным документам и показывает источники. Создайте профиль — и здесь появится следующий шаг на сегодня.</p>
        <div class="focus-stats">
          <span><b>${docsCount}</b> ${plural(docsCount, 'документ', 'документа', 'документов')} в базе</span>
          <span>Цели, план недели, проверка знаний и прогресс — в одном месте</span>
        </div>
        <div class="focus-next__actions">
          <button class="btn btn--primary" type="button" data-open-profile>Создать профиль</button>
          <button class="btn btn--ghost" type="button" data-route="chat">Спросить наставника</button>
        </div>`;
      goalBox.innerHTML = `
        <p class="side-card__label">Цель</p>
        <div class="side-card__title">Цель появится здесь</div>
        <p class="side-card__text">Сформулируйте, к чему идёте — наставник предложит первый шаг и распределит его по неделе.</p>
        <div class="side-card__actions"><button class="btn btn--ghost btn--sm" type="button" data-open-goal>Поставить цель</button></div>`;
      habitBox.innerHTML = `
        <p class="side-card__label">Ритм учёбы</p>
        <div class="side-card__title">Маленькие шаги каждый день</div>
        <p class="side-card__text">XP, серия дней и достижения помогают не бросать учёбу и видеть движение вперёд.</p>`;
      return;
    }

    const user = state.user;
    const p = state.progress || {};
    const tasks = state.tasks || [];
    const active = tasks
      .filter((t) => t.status !== 'completed')
      .sort((a, b) => {
        const ap = Number(a.priority) || 2;
        const bp = Number(b.priority) || 2;
        if (bp !== ap) return bp - ap;
        return String(a.due_date || '9999').localeCompare(String(b.due_date || '9999'));
      });
    const next = active[0];
    const doneCount = tasks.filter((t) => t.status === 'completed').length;
    const firstName = String(user.display_name || 'студент').trim().split(/\s+/)[0];

    let nextBlock;
    if (next) {
      const goal = next.goal_id ? (state.goals || []).find((g) => Number(g.id) === Number(next.goal_id)) : null;
      nextBlock = `
        <div class="focus-next">
          <p class="focus-next__label">Следующий шаг</p>
          <div class="focus-next__title">${escapeHtml(next.title)}</div>
          <div class="focus-next__meta">
            <span>${Number(next.planned_minutes) || 30} мин</span>
            ${next.due_date ? `<span>до ${escapeHtml(fmtDateShort(next.due_date))}</span>` : ''}
            ${goal ? `<span>→ ${escapeHtml(goal.title)}</span>` : ''}
          </div>
          <div class="focus-next__actions">
            <button class="btn btn--primary btn--sm" type="button" data-complete-task="${next.id}">Готово</button>
            <button class="btn btn--ghost btn--sm" type="button" data-route="profile" data-profile-tab="tasks">Все задачи</button>
          </div>
        </div>`;
    } else {
      nextBlock = `
        <div class="focus-next">
          <p class="focus-next__label">Следующий шаг</p>
          <div class="focus-next__title">${tasks.length ? 'Все задачи выполнены' : 'Задач пока нет'}</div>
          <div class="focus-next__meta"><span>${tasks.length ? 'Отличная работа — можно поставить новую цель.' : 'Добавьте маленький шаг на 15–30 минут.'}</span></div>
          <div class="focus-next__actions">
            <button class="btn btn--primary btn--sm" type="button" data-route="profile" data-profile-tab="tasks">${tasks.length ? 'Новая задача' : 'Добавить задачу'}</button>
            <button class="btn btn--ghost btn--sm" type="button" data-route="chat">Спросить наставника</button>
          </div>
        </div>`;
    }

    focus.innerHTML = `
      <p class="focus-card__eyebrow">Сегодня</p>
      <h2 class="focus-card__title">${greetingWord()}, ${escapeHtml(firstName)}</h2>
      <p class="focus-card__lead">Один понятный шаг важнее длинного списка. Начните с него — остальное подождёт.</p>
      ${nextBlock}
      <div class="focus-stats">
        <span><b>${doneCount}</b> из ${tasks.length} ${tasksWord(tasks.length)} выполнено</span>
        <span><b>${p.xp ?? user.xp ?? 0}</b> XP · уровень <b>${p.level ?? 1}</b></span>
        <span>серия <b>${state.streak}</b> ${daysWord(state.streak)}</span>
      </div>`;

    const goals = state.goals || [];
    const goal = [...goals].sort((a, b) => (Number(b.priority) || 2) - (Number(a.priority) || 2))[0];
    if (goal) {
      const steps = tasks.filter((t) => Number(t.goal_id) === Number(goal.id));
      const stepsDone = steps.filter((t) => t.status === 'completed').length;
      const pct = steps.length ? Math.round((stepsDone / steps.length) * 100) : 0;
      const parts = goalDescriptionParts(goal.description);
      goalBox.innerHTML = `
        <p class="side-card__label">Ваша цель</p>
        <div class="side-card__title">${escapeHtml(goal.title)}</div>
        ${parts.result ? `<p class="side-card__text">Результат: ${escapeHtml(parts.result)}</p>` : ''}
        <div class="side-card__meta">${steps.length ? `Шаги: ${stepsDone} из ${steps.length} · ${pct}%` : 'Шагов пока нет'}</div>
        <div class="progress-track" style="margin-top:6px"><div class="progress-track__fill" style="width:${pct}%"></div></div>
        <div class="side-card__actions"><button class="btn btn--ghost btn--sm" type="button" data-route="profile" data-profile-tab="goals">Все цели</button></div>`;
    } else {
      goalBox.innerHTML = `
        <p class="side-card__label">Ваша цель</p>
        <div class="side-card__title">Цель пока не выбрана</div>
        <p class="side-card__text">Сформулируйте результат на ближайший месяц или семестр — наставник добавит первый шаг.</p>
        <div class="side-card__actions"><button class="btn btn--ghost btn--sm" type="button" data-open-goal>Поставить цель</button></div>`;
    }

    const challenge = CHALLENGES[dayOfYear() % CHALLENGES.length];
    const challengeDone = loadStore('challenge_done', null) === localDate();
    habitBox.innerHTML = `
      <p class="side-card__label">Привычка · серия ${state.streak} ${daysWord(state.streak)}</p>
      <div class="side-card__title">Челлендж дня</div>
      <p class="side-card__text">${escapeHtml(challenge)}</p>
      <div class="side-card__actions">
        <button class="btn ${challengeDone ? 'btn--ghost' : 'btn--primary'} btn--sm" type="button" data-challenge-btn ${challengeDone ? 'disabled' : ''}>${challengeDone ? 'Выполнено сегодня' : 'Отметить выполненным'}</button>
      </div>`;
  }

  // -------------------- Чат --------------------
  function chatWelcomeHtml() {
    return `<div class="chat-welcome">
      <p class="eyebrow">Наставник</p>
      <h2 class="chat-welcome__title">Спросите про учёбу</h2>
      <p class="chat-welcome__text">Я отвечу по загруженным документам и покажу источник. Если ответа в них нет — честно скажу об этом.</p>
    </div>`;
  }

  function clearChat() {
    const box = $('#chatMessages');
    if (!box) return;
    box.innerHTML = chatWelcomeHtml();
    $('#chatSuggestions')?.classList.remove('is-hidden');
  }

  function autoGrow(el) {
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 140) + 'px';
  }

  function setChatMode(mode) {
    state.chatMode = mode === 'hints' ? 'hints' : 'answer';
    $$('#chatModes [data-chat-mode]').forEach((b) => b.classList.toggle('is-active', b.dataset.chatMode === state.chatMode));
    const hint = $('#chatModeHint');
    if (hint) hint.textContent = state.chatMode === 'hints'
      ? 'Наставник задаст наводящие вопросы и подскажет, где искать'
      : 'Наставник объяснит материал по документам';
    const input = $('#chatInput');
    if (input) input.placeholder = state.chatMode === 'hints' ? 'Опишите задание или вопрос…' : 'Напишите вопрос…';
  }

  function appendMessage(role, text, meta = {}) {
    const box = $('#chatMessages');
    if (!box) return null;
    $('.chat-welcome', box)?.remove();
    const el = document.createElement('div');
    el.className = `msg msg--${role === 'user' ? 'user' : 'bot'}`;
    const avatar = role === 'user' ? 'Вы' : 'AI';
    const bubble = role === 'user'
      ? `<div class="msg__bubble">${escapeHtml(text).replace(/\n/g, '<br>')}</div>`
      : `<div class="msg__bubble md">${renderMarkdown(text)}</div>`;

    let extra = '';
    if (role !== 'user') {
      const badges = [];
      if (meta.refused) badges.push('<span class="badge badge--warn">Недостаточно данных</span>');
      else if (meta.sources?.length) badges.push('<span class="badge badge--ok">Найдено в документах</span>');
      if (meta.provider) badges.push(`<span class="badge badge--soft">${escapeHtml(meta.provider)}</span>`);
      if (meta.elapsed_ms) badges.push(`<span class="badge">${Math.round(meta.elapsed_ms)} мс</span>`);
      if (meta.hints) badges.push('<span class="badge badge--soft">Подсказки к ДЗ</span>');
      if (badges.length) extra += `<div class="msg__meta">${badges.join('')}</div>`;
      extra += sourcesDetails(meta.sources);
    }
    el.innerHTML = `<div class="msg__avatar" aria-hidden="true">${avatar}</div><div class="msg__content">${bubble}${extra}</div>`;
    box.appendChild(el);
    box.scrollTop = box.scrollHeight;
    return el;
  }

  function appendTyping() {
    const box = $('#chatMessages');
    if (!box) return null;
    $('.chat-welcome', box)?.remove();
    const el = document.createElement('div');
    el.className = 'msg msg--bot';
    el.dataset.typing = '1';
    el.innerHTML = `<div class="msg__avatar" aria-hidden="true">AI</div><div class="msg__content"><div class="msg__bubble"><span class="msg__typing"><i></i><i></i><i></i></span></div></div>`;
    box.appendChild(el);
    box.scrollTop = box.scrollHeight;
    return el;
  }
  function removeTyping() { $$('[data-typing]').forEach((el) => el.remove()); }

  async function sendChat(question) {
    const q = String(question || '').trim();
    if (!q || state.chatBusy) return;
    state.chatBusy = true;
    const sendBtn = $('#chatSendBtn');
    if (sendBtn) sendBtn.disabled = true;
    $('#chatSuggestions')?.classList.add('is-hidden');

    appendMessage('user', q);
    const input = $('#chatInput');
    if (input) { input.value = ''; autoGrow(input); }
    appendTyping();

    try {
      const hints = state.chatMode === 'hints';
      let prompt = q;
      if (hints) {
        prompt = `${q.slice(0, 1600)}\n\nДействуй как наставник: не давай готовое решение. Задай 2–3 наводящих вопроса, подскажи, с чего начать и в каком разделе документа искать. Если вопрос не по учебным материалам — честно откажись.`;
      }
      const payload = { question: prompt };
      const disc = $('#chatDiscipline')?.value;
      if (disc) payload.discipline = disc;
      if (state.userId) payload.user_id = state.userId;
      const res = await api('/api/ask', { method: 'POST', body: payload });
      removeTyping();
      appendMessage('bot', res?.answer || '(пустой ответ)', {
        sources: res?.sources || [],
        provider: res?.provider,
        elapsed_ms: res?.elapsed_ms,
        refused: res?.refused,
        hints,
      });
    } catch (e) {
      removeTyping();
      if (e instanceof OfflineError) {
        appendMessage('bot', 'Нет связи с сервером. Запустите `py -m mentor.cli serve` и обновите страницу.');
      } else {
        appendMessage('bot', `Не удалось получить ответ: ${e.message}`, { refused: true });
        toast(e.message, 'error');
      }
    } finally {
      state.chatBusy = false;
      if (sendBtn) sendBtn.disabled = false;
      input?.focus();
    }
  }

  // -------------------- План по темам --------------------
  function badgeLine(res, okLabel, extra = []) {
    const badges = [];
    if (res?.refused) badges.push('<span class="badge badge--warn">Недостаточно данных</span>');
    else badges.push(`<span class="badge badge--ok">${escapeHtml(okLabel)}</span>`);
    extra.forEach((x) => badges.push(x));
    if (res?.provider) badges.push(`<span class="badge badge--soft">${escapeHtml(res.provider)}</span>`);
    if (res?.elapsed_ms) badges.push(`<span class="badge">${Math.round(res.elapsed_ms)} мс</span>`);
    return `<div class="result-meta">${badges.join('')}</div>`;
  }

  function renderAnswerResult(container, res, okLabel) {
    container.innerHTML = `
      <div class="answer-block md">${renderMarkdown(res?.answer || '')}</div>
      ${badgeLine(res, okLabel)}
      ${sourcesDetails(res?.sources || [])}`;
  }

  async function runPlan(e) {
    e?.preventDefault();
    const btn = $('#planSubmit');
    const out = $('#planResult');
    if (!btn || !out || btn.disabled) return;
    btn.disabled = true;
    btn.textContent = 'Составляю…';
    out.innerHTML = `<div class="skeleton-card">${loadingBlock(['55%', '82%', '70%', '76%'])}</div>`;
    try {
      const payload = { days: state.planDays };
      const disc = $('#planDiscipline')?.value;
      if (disc) payload.discipline = disc;
      const res = await api('/api/plan', { method: 'POST', body: payload });
      renderAnswerResult(out, res, 'План готов');
      renderPlanActions(res?.answer);
    } catch (err) {
      out.innerHTML = `${errorBlock('Не удалось построить план.')}<p class="muted small" style="margin-top:8px">${escapeHtml(err.message)}</p>`;
      bindRetry(out, () => $('#planSubmit').click());
      if (!(err instanceof OfflineError)) toast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Составить план';
    }
  }

  function parsePlanRows(answer) {
    const lines = String(answer || '').split('\n');
    const clean = (v) => String(v || '').replace(/\*\*/g, '').replace(/`/g, '').trim();
    let header = null;
    const rows = [];
    for (const raw of lines) {
      const line = raw.trim();
      if (!line.startsWith('|')) continue;
      const cells = line.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      if (cells.every((c) => /^:?-{2,}:?$/.test(c.replace(/\s/g, '')))) continue;
      if (!header) {
        const dayIdx = cells.findIndex((c) => /^день$/i.test(clean(c)) || /^дн/i.test(clean(c)));
        const topicIdx = cells.findIndex((c) => /тема/i.test(clean(c)));
        if (dayIdx >= 0 && topicIdx >= 0) {
          const taskIdx = cells.findIndex((c, idx) => idx !== dayIdx && idx !== topicIdx && /(что сделать|задач|практик|действ)/i.test(clean(c)));
          header = { dayIdx, topicIdx, taskIdx };
          continue;
        }
      }
      const h = header || { dayIdx: 1, topicIdx: 2, taskIdx: 3 };
      if (cells.length <= Math.max(h.dayIdx, h.topicIdx)) continue;
      const day = Number(String(cells[h.dayIdx] || '').replace(/[^\d]/g, ''));
      const topic = clean(cells[h.topicIdx]);
      if (!day || !topic) continue;
      rows.push({ day, topic, task: h.taskIdx >= 0 ? clean(cells[h.taskIdx]) : '' });
    }
    if (!rows.length) {
      lines.forEach((line) => {
        const cells = line.split('|').map((part) => part.trim());
        if (cells.length < 5 || !/^\d+$/.test(cells[1])) return;
        const day = Number(cells[1]);
        const topic = clean(cells[2]) || 'Тема';
        if (day && topic) rows.push({ day, topic, task: clean(cells[3]) });
      });
    }
    return rows;
  }

  function renderPlanActions(answer) {
    const out = $('#planResult');
    if (!out) return;
    const rows = parsePlanRows(answer);
    if (!rows.length) return;
    out.insertAdjacentHTML('beforeend', `
      <div class="plan-actions">
        <h4>Перенести в задачи</h4>
        <p>Пункты появятся в профиле и в «Моей неделе», а после выполнения принесут XP.</p>
        <div class="plan-task-list">
          ${rows.map((row, index) => {
            const short = row.topic.length > 42 ? row.topic.slice(0, 42) + '…' : row.topic;
            return `<button type="button" class="btn btn--ghost btn--sm" data-plan-task="${index}">День ${row.day}: ${escapeHtml(short)}</button>`;
          }).join('')}
        </div>
      </div>`);
    $$('[data-plan-task]', out).forEach((button) => {
      button.addEventListener('click', async () => {
        if (button.disabled) return;
        if (!state.userId) {
          toast('Сначала создайте профиль — задачи сохраняются в нём', 'warn');
          openUserModal();
          return;
        }
        const row = rows[Number(button.dataset.planTask)];
        const label = button.textContent;
        button.disabled = true;
        button.textContent = `День ${row.day}: в плане ✓`;
        try {
          await api(`/api/users/${state.userId}/tasks`, {
            method: 'POST',
            body: {
              title: `День ${row.day}: ${row.topic}`.slice(0, 200),
              description: row.task,
              planned_minutes: 30,
              difficulty: 1,
              priority: 2,
              goal_id: null,
            },
          });
          toast('Задача добавлена в профиль', 'success');
          await loadTasks();
          buildWeek({ silent: true, render: false });
          renderPersonalViews();
        } catch (err) {
          button.disabled = false;
          button.textContent = label;
          if (!(err instanceof OfflineError)) toast(err.message, 'error');
        }
      });
    });
  }

  // -------------------- Проверка знаний --------------------
  let liveQuiz = null;

  function parseQuizAnswerText(answer) {
    const text = String(answer || '');
    const parts = text.split(/###\s*Ответы и пояснения/i);
    const questionPart = parts[0] || '';
    const answerPart = parts[1] || '';
    const numbered = (part) => part.split('\n')
      .map((line) => line.trim())
      .filter((line) => /^\d+[.)]\s+\S/.test(line))
      .map((line) => line.replace(/^\d+[.)]\s+/, '').trim());
    const questions = numbered(questionPart);
    const answers = numbered(answerPart);
    return questions.map((question, index) => {
      const raw = answers[index] || 'Ответ не найден в исходном ответе.';
      const src = raw.match(/\[(\d+)\]\s*$/);
      return {
        question,
        answer: raw.replace(/\s*\[\d+\]\s*$/, '').trim(),
        source: src ? `Источник [${src[1]}]` : '',
      };
    });
  }

  function quizItemsFromResponse(res) {
    const raw = Array.isArray(res?.quiz?.items) ? res.quiz.items : [];
    const items = raw.map((item) => {
      const answerRaw = String(item?.answer || '');
      const src = answerRaw.match(/\[(\d+)\]\s*$/);
      return {
        question: String(item?.question || '').trim(),
        answer: answerRaw.replace(/\s*\[\d+\]\s*$/, '').trim() || 'Ответ не найден в документах.',
        source: src ? `Источник [${src[1]}]` : '',
      };
    }).filter((item) => item.question);
    return items.length ? items : parseQuizAnswerText(res?.answer || '');
  }

  function liveQuizListHtml() {
    if (!liveQuiz) return '';
    return `<div class="quiz-list">${liveQuiz.items.map((item, index) => `
      <div class="quiz-list__item">
        <b>${index + 1}. ${escapeHtml(item.question)}</b>
        <div class="md" style="margin-top:3px">${renderMarkdown(item.answer)}</div>
        ${item.source ? `<small>${escapeHtml(item.source)}</small>` : ''}
      </div>`).join('')}</div>`;
  }

  function drawLiveQuiz() {
    if (!liveQuiz) return;
    const host = liveQuiz.host;
    if (!host) return;
    const { items, index, known, repeat, revealed, showList } = liveQuiz;
    const listBlock = showList ? liveQuizListHtml() : '';
    const listBtn = `<button class="btn btn--ghost btn--sm" type="button" data-iq-list>${showList ? 'Скрыть вопросы' : 'Все вопросы'}</button>`;

    if (index >= items.length) {
      const pct = Math.round((known / items.length) * 100);
      const scoreOptions = Array.from({ length: items.length + 1 }, (_, i) => (
        `<option value="${i}" ${i === known ? 'selected' : ''}>${i} из ${items.length}</option>`
      )).join('');
      host.innerHTML = `
        <div class="quiz-box" role="group" aria-label="Результат проверки">
          <div class="quiz-box__top"><b>Проверка завершена</b><span>${known} из ${items.length}</span></div>
          <div class="quiz-progress"><i style="width:${pct}%"></i></div>
          <p class="quiz-result">${pct >= 80 ? 'Отличный результат!' : pct >= 50 ? 'Хорошо, есть что повторить.' : 'Стоит пройти тему ещё раз.'}</p>
          <p class="quiz-result-text">Понятно: ${known}. Требует повторения: ${repeat.length}.</p>
          <div class="quiz-actions">
            <label class="quiz-score"><span>Сколько верно?</span><select id="quizScore" class="select select--sm">${scoreOptions}</select></label>
            <button class="btn btn--primary btn--sm" type="button" id="quizSaveResult">Сохранить результат</button>
            <button class="btn btn--ghost btn--sm" type="button" data-iq-again>Пройти ещё раз</button>
            ${listBtn}
          </div>
          ${listBlock}
        </div>`;
      return;
    }

    const item = items[index];
    const pct = Math.round((index / items.length) * 100);
    host.innerHTML = `
      <div class="quiz-box" role="group" aria-label="Проверка знаний">
        <div class="quiz-box__top"><b>Проверка знаний</b><span>Вопрос ${index + 1} из ${items.length}</span></div>
        <div class="quiz-progress"><i style="width:${pct}%"></i></div>
        <div class="quiz-question md">${renderMarkdown(item.question)}</div>
        ${revealed ? `<div class="quiz-answer"><div class="md">${renderMarkdown(item.answer)}</div>${item.source ? `<small>${escapeHtml(item.source)}</small>` : ''}</div>` : ''}
        <div class="quiz-actions">
          ${revealed
            ? `<button class="btn btn--primary btn--sm" type="button" data-iq-known>Понятно</button><button class="btn btn--ghost btn--sm" type="button" data-iq-repeat>Повторить</button>`
            : `<button class="btn btn--primary btn--sm" type="button" data-iq-reveal>Показать ответ</button>`}
          ${listBtn}
        </div>
        ${listBlock}
      </div>`;
  }

  function renderQuizResult(container, res, topic, requested) {
    const quiz = res?.quiz || null;
    const items = quizItemsFromResponse(res);
    const total = items.length;
    state.lastQuiz = { topic: topic || 'без темы', total };
    liveQuiz = null;
    const extra = [total ? `<span class="badge">${total} ${questionsWord(total)}</span>` : ''];
    if (total && requested && requested !== total) extra.push(`<span class="badge badge--warn">запрошено ${requested}</span>`);
    const note = quiz?.note ? `<p class="quiz-note">${escapeHtml(quiz.note)}</p>` : '';

    if (total) {
      container.innerHTML = `
        ${note}
        <div data-iq-host></div>
        ${badgeLine(res, 'Вопросы готовы', extra)}
        ${sourcesDetails(res?.sources || [])}`;
      liveQuiz = {
        items, index: 0, known: 0, repeat: [], revealed: false, showList: false,
        topic: topic || 'без темы', total,
        host: $('[data-iq-host]', container),
      };
      drawLiveQuiz();
      return;
    }

    container.innerHTML = `
      ${note}
      <div class="answer-block md">${renderMarkdown(res?.answer || '')}</div>
      ${badgeLine(res, 'Вопросы готовы', extra)}
      ${sourcesDetails(res?.sources || [])}`;
  }

  async function runQuiz(e) {
    e?.preventDefault();
    const btn = $('#quizSubmit');
    const out = $('#quizResult');
    if (!btn || !out || btn.disabled) return;
    btn.disabled = true;
    btn.textContent = 'Готовлю…';
    out.innerHTML = `<div class="skeleton-card">${loadingBlock(['58%', '80%', '66%', '72%'])}</div>`;
    try {
      const payload = { topic: $('#quizTopic')?.value.trim() || '', count: Number($('#quizCount')?.value || 5) };
      const disc = $('#quizDiscipline')?.value;
      if (disc) payload.discipline = disc;
      const res = await api('/api/quiz', { method: 'POST', body: payload });
      renderQuizResult(out, res, payload.topic, payload.count);
    } catch (err) {
      out.innerHTML = `${errorBlock('Не удалось собрать проверочную.')}<p class="muted small" style="margin-top:8px">${escapeHtml(err.message)}</p>`;
      bindRetry(out, () => $('#quizSubmit').click());
      if (!(err instanceof OfflineError)) toast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Начать';
    }
  }

  function getQuizHistory() {
    const list = loadStore('quiz_history', []);
    return Array.isArray(list) ? list : [];
  }

  function computeWeakTopics(history) {
    const groups = {};
    for (const item of history) {
      const key = String(item.topic || 'без темы').trim() || 'без темы';
      if (!groups[key]) groups[key] = { topic: key, correct: 0, total: 0 };
      groups[key].correct += Number(item.correct) || 0;
      groups[key].total += Number(item.total) || 0;
    }
    return Object.values(groups)
      .filter((g) => g.total > 0)
      .map((g) => ({ ...g, ratio: g.correct / g.total }))
      .filter((g) => g.ratio < 0.6)
      .sort((a, b) => a.ratio - b.ratio);
  }

  function saveQuizResult() {
    if (!state.lastQuiz || !state.lastQuiz.total) return;
    if (!state.userId) { openUserModal(); return; }
    const score = Number($('#quizScore')?.value || 0);
    const history = getQuizHistory();
    history.push({ topic: state.lastQuiz.topic, correct: score, total: state.lastQuiz.total, date: localDate() });
    saveStore('quiz_history', history.slice(-60));
    const btn = $('#quizSaveResult');
    if (btn) { btn.disabled = true; btn.textContent = 'Сохранено'; }
    toast('Результат сохранён', 'success');
    renderQuizStats();
    renderProfileBadges();
    renderHome();
  }

  function renderQuizStats() {
    const history = getQuizHistory();
    const weak = computeWeakTopics(history);
    const weakBox = $('#weakTopics');
    if (weakBox) {
      weakBox.innerHTML = weak.length
        ? weak.map((item) => `
          <div class="weak-row">
            <span class="weak-row__name">${escapeHtml(item.topic)}</span>
            <span class="weak-row__bar"><span class="weak-row__fill" style="width:${Math.round(item.ratio * 100)}%"></span></span>
            <span class="weak-row__pct">${Math.round(item.ratio * 100)}%</span>
          </div>`).join('')
        : '<p class="empty-hint">Пройдите проверочную и сохраните результат — здесь появятся темы для повторения.</p>';
    }
    const historyBox = $('#quizHistory');
    if (historyBox) {
      const rows = [...history].reverse().slice(0, 8);
      historyBox.innerHTML = rows.length
        ? rows.map((item) => `
          <div class="quiz-history__row">
            <span>${escapeHtml(item.topic || 'без темы')}</span>
            <span class="quiz-history__meta">${Number(item.correct) || 0}/${Number(item.total) || 0} · ${escapeHtml(item.date || '')}</span>
          </div>`).join('')
        : '<p class="empty-hint">Сохранённые проверочные появятся здесь.</p>';
    }
  }

  // -------------------- Учебные навыки --------------------
  function studyState() {
    const today = localDate();
    const saved = loadStore('study', null);
    if (!saved || saved.date !== today) return { date: today, items: {} };
    return { date: today, items: saved.items || {} };
  }

  function renderSkills() {
    const grid = $('#skillsGrid');
    if (grid) {
      const saved = studyState();
      grid.innerHTML = STUDY_BLOCKS.map((block) => `
        <div class="skill-card">
          <div class="skill-card__title">${escapeHtml(block.title)}</div>
          <p class="skill-card__sub">${escapeHtml(block.sub)}</p>
          ${block.items.map((item, i) => {
            const id = `${block.id}-${i}`;
            const done = !!saved.items[id];
            return `<label class="skill-check ${done ? 'is-done' : ''}">
              <input type="checkbox" data-skill-id="${id}" ${done ? 'checked' : ''}>
              <span>${escapeHtml(item)}</span>
            </label>`;
          }).join('')}
        </div>`).join('');
    }
    const tipBox = $('#studyTip');
    if (tipBox) {
      const tip = STUDY_TIPS[dayOfYear() % STUDY_TIPS.length];
      const idx = tip.indexOf(':');
      tipBox.innerHTML = idx > 0
        ? `<b>${escapeHtml(tip.slice(0, idx))}:</b>${escapeHtml(tip.slice(idx + 1))}`
        : escapeHtml(tip);
    }
  }

  function toggleSkill(id, checked) {
    const saved = studyState();
    if (checked) saved.items[id] = true;
    else delete saved.items[id];
    saveStore('study', saved);
    renderSkills();
  }

  // -------------------- Неделя --------------------
  function getPlanSettings() {
    const saved = loadStore('plan', {});
    const blocks = Array.isArray(saved?.blocks)
      ? saved.blocks
        .filter((b) => b && b.title)
        .map((b) => ({
          id: String(b.id || `${b.day}-${b.start}-${b.title}`),
          day: Math.min(6, Math.max(0, Number(b.day) || 0)),
          start: String(b.start || '18:00'),
          end: String(b.end || '19:30'),
          title: String(b.title),
        }))
      : [];
    return {
      hours: Number(saved?.hours) > 0 ? Number(saved.hours) : 2,
      rest: Array.isArray(saved?.rest) ? saved.rest.map(Number) : [5, 6],
      blocks,
    };
  }
  function savePlanSettings(settings) { saveStore('plan', settings); }

  function renderPlanSettings() {
    const settings = getPlanSettings();
    const hours = $('#planHours');
    if (hours) hours.value = settings.hours;
    const restBox = $('#planRestDays');
    if (restBox) {
      restBox.innerHTML = WEEKDAYS_SHORT.map((name, i) => (
        `<button type="button" class="filter-chip ${settings.rest.includes(i) ? 'is-active' : ''}" data-plan-rest="${i}">${name}</button>`
      )).join('');
    }
    renderBusyList();
    renderScheduleList();
  }

  function renderBusyList() {
    const box = $('#busyList');
    if (!box) return;
    const blocks = getPlanSettings().blocks || [];
    box.innerHTML = blocks.length
      ? blocks.slice().sort((a, b) => (a.day - b.day) || a.start.localeCompare(b.start)).map((block) => `
        <div class="busy-item">
          <div><b>${escapeHtml(block.title)}</b><small>${WEEKDAYS_SHORT[block.day] || ''} · ${escapeHtml(block.start)}–${escapeHtml(block.end)}</small></div>
          <button class="schedule-item__del" type="button" data-del-busy="${escapeHtml(block.id)}" aria-label="Удалить блок">×</button>
        </div>`).join('')
      : '<p class="empty-hint">Пока ничего не добавлено — дни свободны для учёбы.</p>';
  }

  function renderScheduleList() {
    const box = $('#scheduleList');
    if (!box) return;
    const list = [...(state.schedule || [])].sort((a, b) => (Number(a.weekday) - Number(b.weekday)) || String(a.start_time || '').localeCompare(String(b.start_time || '')));
    box.innerHTML = list.length
      ? list.map((item) => {
        const meta = [
          item.lesson_type || 'Занятие',
          WEEKDAYS_SHORT[Number(item.weekday)] || '',
          `${item.start_time || ''}–${item.end_time || ''}`,
          item.room ? `ауд. ${item.room}` : null,
        ].filter(Boolean).join(' · ');
        return `<div class="schedule-item">
          <div><b>${escapeHtml(item.subject || 'Занятие')}</b><small>${escapeHtml(meta)}</small></div>
          <button class="schedule-item__del" type="button" data-del-schedule="${item.id}" aria-label="Удалить занятие">×</button>
        </div>`;
      }).join('')
      : '<p class="empty-hint">Занятий пока нет — добавьте вручную или импортируйте .ics.</p>';
  }

  function scheduleForDay(day, dateStr) {
    return (state.schedule || [])
      .filter((item) => (item.event_date ? String(item.event_date).slice(0, 10) === dateStr : Number(item.weekday) === day))
      .sort((a, b) => String(a.start_time || '').localeCompare(String(b.start_time || '')));
  }
  function timeToMinutes(value) {
    const m = String(value || '').match(/^(\d{1,2}):(\d{2})/);
    return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
  }
  function itemMinutes(start, end) { return Math.max(0, timeToMinutes(end) - timeToMinutes(start)); }
  function dayCapacity(settings) { return Math.max(30, Math.round(Number(settings.hours || 2) * 60)); }

  function readWeek() {
    const week = loadStore('week', null);
    if (!week || week.weekStart !== localDate(startOfWeek(new Date()))) return null;
    return week;
  }

  function buildWeek(opts = {}) {
    if (!state.userId) {
      state.week = null;
      if (opts.render !== false) renderWeek();
      return;
    }
    const settings = getPlanSettings();
    const active = (state.tasks || []).filter((t) => t.status !== 'completed');
    const weekStartDate = startOfWeek(new Date());
    const weekStart = localDate(weekStartDate);
    const cap = dayCapacity(settings);
    const capacities = {};
    WEEKDAYS_SHORT.forEach((_, day) => { capacities[day] = cap; });

    if (!active.length) {
      state.week = { weekStart, capacities, assignments: {}, unassigned: [] };
      saveStore('week', state.week);
      if (opts.render !== false) renderWeek();
      if (!opts.silent) toast('Активных задач нет — добавьте маленький шаг', 'info');
      return;
    }

    const workDays = WEEKDAYS_SHORT.map((_, i) => i).filter((day) => !settings.rest.includes(day));
    if (!workDays.length) {
      toast('Оставьте хотя бы один рабочий день', 'warn');
      renderWeek();
      return;
    }
    const sorted = [...active].sort((a, b) => {
      const byPriority = (Number(b.priority) || 2) - (Number(a.priority) || 2);
      if (byPriority) return byPriority;
      return (Number(b.difficulty) || 1) - (Number(a.difficulty) || 1);
    });

    const assignments = {};
    let index = 0;
    for (const day of workDays) {
      let remaining = capacities[day];
      while (index < sorted.length) {
        const task = sorted[index];
        const minutes = Number(task.planned_minutes) || 30;
        if (minutes <= remaining || remaining === capacities[day]) {
          assignments[task.id] = day;
          remaining -= minutes;
          index += 1;
        } else {
          break;
        }
      }
    }
    state.week = { weekStart, capacities, assignments, unassigned: sorted.slice(index).map((t) => t.id) };
    saveStore('week', state.week);
    if (opts.render !== false) renderWeek();
    if (!opts.silent) {
      const n = Object.keys(assignments).length;
      toast(`Неделя собрана: ${n} ${tasksWord(n)} по дням`, 'success');
      renderHome();
    }
  }

  function renderWeek() {
    const board = $('#weekBoard');
    if (!board) return;
    if (!state.userId) {
      board.innerHTML = '<p class="empty-hint">Создайте профиль — и задачи распределятся по дням недели.</p>';
      $('#weekNote').textContent = '';
      return;
    }
    const settings = getPlanSettings();
    const week = state.week || readWeek();
    const assignments = week?.assignments || {};
    const byId = new Map((state.tasks || []).map((t) => [Number(t.id), t]));
    const weekStartDate = startOfWeek(new Date());
    const today = localDate();

    board.innerHTML = WEEKDAYS_SHORT.map((name, day) => {
      const isRest = settings.rest.includes(day);
      const date = addDays(weekStartDate, day);
      const dateStr = localDate(date);
      const dateLabel = date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
      const lessons = scheduleForDay(day, dateStr);
      const busy = (settings.blocks || []).filter((b) => Number(b.day) === day).sort((a, b) => a.start.localeCompare(b.start));
      const dayTasks = Object.entries(assignments)
        .filter(([, value]) => Number(value) === day)
        .map(([id]) => byId.get(Number(id)))
        .filter(Boolean);
      const load = dayTasks.reduce((sum, t) => sum + (Number(t.planned_minutes) || 30), 0);
      const cap = dayCapacity(settings);

      const timeline = [
        ...lessons.map((item) => ({ kind: 'lesson', start: item.start_time || '', end: item.end_time || '', item })),
        ...busy.map((block) => ({ kind: 'busy', start: block.start || '', end: block.end || '', item: block })),
      ].sort((a, b) => (timeToMinutes(a.start) - timeToMinutes(b.start)) || (timeToMinutes(a.end) - timeToMinutes(b.end)));

      const timelineHtml = timeline.map((entry) => {
        if (entry.kind === 'lesson') {
          const item = entry.item;
          const meta = [item.lesson_type || 'Занятие', item.room ? `ауд. ${item.room}` : null].filter(Boolean).join(' · ');
          return `<div class="week-lesson">
            <span class="week-lesson__time">${escapeHtml(item.start_time || '')}–${escapeHtml(item.end_time || '')}</span>
            <div class="week-lesson__title">${escapeHtml(item.subject || 'Занятие')}</div>
            <div class="week-lesson__meta">${escapeHtml(meta)}</div>
          </div>`;
        }
        const block = entry.item;
        return `<div class="week-busy">
          <span class="week-busy__time">${escapeHtml(block.start)}–${escapeHtml(block.end)}</span>
          <div class="week-busy__title">${escapeHtml(block.title)}</div>
        </div>`;
      }).join('');

      const tasksHtml = dayTasks.map((task) => {
        const done = task.status === 'completed';
        return `<div class="week-task ${done ? 'is-done' : ''}">
          <div class="week-task__title ${done ? 'is-done' : ''}">${escapeHtml(task.title)}</div>
          <div class="week-task__meta">
            <span>${Number(task.planned_minutes) || 30} мин</span>
            ${done ? '<span>выполнено</span>' : `<button class="week-task__done" type="button" data-complete-task="${task.id}">Готово</button>`}
          </div>
        </div>`;
      }).join('');

      const hasAny = timeline.length || dayTasks.length;
      return `<div class="week-day ${isRest ? 'is-rest' : ''} ${dateStr === today ? 'is-today' : ''}">
        <div class="week-day__head">
          <div class="week-day__name"><span>${name}</span><span class="week-day__date">${dateLabel}</span></div>
          <div class="week-day__load">${isRest ? 'отдых' : `${load}/${cap} мин`}</div>
        </div>
        <div class="week-day__body">
          ${timeline.length ? `<div class="week-day__label">Расписание</div>${timelineHtml}` : ''}
          ${dayTasks.length ? `<div class="week-day__label">Задачи</div>${tasksHtml}` : ''}
          ${!hasAny ? `<div class="week-day__empty">${isRest ? 'свободно' : 'нет задач'}</div>` : ''}
        </div>
      </div>`;
    }).join('');

    const unassigned = (week?.unassigned || []).map((id) => byId.get(Number(id))).filter(Boolean);
    const notes = [];
    if (unassigned.length) notes.push(`Не поместилось: ${unassigned.map((t) => t.title).join(', ')}. Увеличьте часы или сократите задачи.`);
    else if (!(state.tasks || []).some((t) => t.status !== 'completed')) notes.push('Активных задач нет — добавьте маленький шаг в профиле.');
    else if (!week) notes.push('Нажмите «Собрать неделю», чтобы распределить задачи по дням.');
    else notes.push('Занятия и дела вне учёбы показаны в расписании дней. Настроить нагрузку и расписание можно кнопкой «Настроить».');
    const note = $('#weekNote');
    if (note) note.textContent = notes.join(' ');
  }

  // -------------------- Персональные данные --------------------
  function setUserId(id) {
    state.userId = id || null;
    if (id) {
      localStorage.setItem('mentor_user_id', String(id));
      localStorage.removeItem(SKIP_KEY);
    } else {
      localStorage.removeItem('mentor_user_id');
    }
  }

  async function loadUser() {
    if (!state.userId) { state.user = null; renderUser(); return null; }
    try {
      state.user = await api(`/api/users/${state.userId}`);
      renderUser();
      return state.user;
    } catch (e) {
      if (e.status === 404) { state.user = null; setUserId(null); renderUser(); }
      return null;
    }
  }

  async function loadGoals() {
    if (!state.userId) { state.goals = []; renderGoals(); fillGoalSelect(); return []; }
    try {
      const d = await api(`/api/users/${state.userId}/goals`);
      state.goals = d?.items || [];
      renderGoals(); fillGoalSelect();
      return state.goals;
    } catch { state.goals = []; renderGoals(); fillGoalSelect(); return []; }
  }

  async function loadTasks() {
    if (!state.userId) { state.tasks = []; renderTasks(); return []; }
    try {
      const d = await api(`/api/users/${state.userId}/tasks`);
      state.tasks = d?.items || [];
      renderTasks();
      return state.tasks;
    } catch { state.tasks = []; renderTasks(); return []; }
  }

  async function loadSchedule() {
    if (!state.userId) { state.schedule = []; renderScheduleList(); renderWeek(); return []; }
    try {
      const d = await api(`/api/users/${state.userId}/schedule`);
      state.schedule = Array.isArray(d) ? d : (d?.items || d?.schedule || d?.events || []);
      renderScheduleList(); renderWeek();
      return state.schedule;
    } catch { state.schedule = []; renderScheduleList(); renderWeek(); return []; }
  }

  async function loadProgress() {
    if (!state.userId) { state.progress = null; renderProgress(); return null; }
    try {
      state.progress = await api(`/api/users/${state.userId}/progress`);
      renderProgress();
      return state.progress;
    } catch { state.progress = null; renderProgress(); return null; }
  }

  function updateStreak() {
    if (!state.userId) { state.streak = 0; return; }
    const today = localDate();
    const last = loadStore('last_visit', null);
    let streak = Number(loadStore('streak', 0)) || 0;
    if (last === today) { state.streak = streak || 1; return; }
    const yesterday = localDate(addDays(new Date(), -1));
    streak = last === yesterday ? streak + 1 : 1;
    saveStore('last_visit', today);
    saveStore('streak', streak);
    state.streak = streak;
  }

  async function refreshPersonal() {
    await loadUser();
    updateStreak();
    if (state.userId) {
      await Promise.allSettled([loadGoals(), loadTasks(), loadSchedule(), loadProgress()]);
    } else {
      renderGoals(); renderTasks(); renderWeek(); renderProgress(); renderScheduleList();
    }
    renderPersonalViews();
  }

  function renderPersonalViews() {
    updateStreak();
    renderHome();
    renderGoals();
    renderTasks();
    renderWeek();
    renderSkills();
    renderQuizStats();
    renderProgress();
    renderScheduleList();
  }

  // -------------------- Профиль --------------------
  function renderUser() {
    const guest = !state.userId || !state.user;
    const name = guest ? 'Гость' : (state.user.display_name || 'Студент');
    const sub = guest
      ? 'Создать профиль'
      : ([state.user.specialty, state.user.study_year ? `${state.user.study_year} курс` : null].filter(Boolean).join(' · ') || 'Профиль активен');
    $('#userName').textContent = name;
    $('#userSub').textContent = sub;
    $('#userAvatar').textContent = initials(guest ? 'Г' : name);
    $('#profileName').textContent = guest ? 'Гость' : name;
    $('#profileMeta').textContent = guest
      ? 'Создайте профиль, чтобы сохранять цели и прогресс'
      : [state.user.university || 'УрФУ', state.user.specialty, state.user.study_year ? `${state.user.study_year} курс` : null].filter(Boolean).join(' · ');
    $('#profileAvatar').textContent = initials(guest ? 'Г' : name);
  }

  function renderProgress() {
    const p = state.progress;
    const user = state.user;
    const xp = p?.xp ?? user?.xp ?? 0;
    const level = p?.level ?? (Math.floor(xp / 100) + 1);
    const inLevel = p?.xp_in_level ?? (xp % 100);
    $('#levelNum').textContent = state.userId ? level : 1;
    $('#xpNum').textContent = state.userId ? xp : 0;
    const bar = $('#xpBar');
    if (bar) bar.style.width = `${state.userId ? Math.min(100, Math.max(0, inLevel)) : 0}%`;
    $('#xpHint').textContent = state.userId ? `${inLevel} / 100 XP до следующего уровня` : 'Создайте профиль, чтобы видеть прогресс';
    $('#pStatDone').textContent = p?.completed_tasks ?? 0;
    $('#pStatTotal').textContent = p?.total_tasks ?? 0;
    $('#pStatStreak').textContent = state.userId ? (state.streak || 0) : 0;

    const achievements = p?.achievements || [];
    const box = $('#achievementsList');
    if (box) {
      box.innerHTML = state.userId
        ? achievements.map((a) => `<span class="achievement" title="${escapeHtml(a.description || '')}">★ ${escapeHtml(a.title || a.code || 'Достижение')}</span>`).join('')
        : '';
    }
    renderProfileBadges();
  }

  function renderProfileBadges() {
    const box = $('#profileBadges');
    if (!box) return;
    if (!state.userId) { box.innerHTML = ''; return; }
    const p = state.progress || {};
    const xp = Number(p.xp) || 0;
    const level = Number(p.level) || 1;
    const completed = Number(p.completed_tasks) || 0;
    const history = getQuizHistory();
    const weak = computeWeakTopics(history);
    const badges = [
      ['Цель поставлена', (state.goals || []).length > 0],
      ['Первый шаг', completed >= 1],
      ['10 задач', completed >= 10],
      ['100 XP', xp >= 100],
      ['Уровень 3', level >= 3],
      ['Серия 7 дней', (state.streak || 0) >= 7],
      ['5 проверочных', history.length >= 5],
      ['Слабые темы найдены', weak.length > 0],
    ];
    box.innerHTML = badges.map(([title, ok]) => `<span class="personal-badge ${ok ? 'is-on' : ''}">${ok ? '✓' : '○'} ${escapeHtml(title)}</span>`).join('');
  }

  function goalDescriptionParts(description) {
    const parts = { areas: '', why: '', result: '' };
    for (const raw of String(description || '').split('\n')) {
      const line = raw.trim();
      if (!line) continue;
      if (/^Сферы:/i.test(line)) parts.areas = line.replace(/^Сферы:\s*/i, '');
      else if (/^Почему важно:/i.test(line)) parts.why = line.replace(/^Почему важно:\s*/i, '');
      else if (/^Измеримый результат:/i.test(line)) parts.result = line.replace(/^Измеримый результат:\s*/i, '');
      else if (!parts.why) parts.why = line;
    }
    return parts;
  }

  function taskItemHtml(t, opts = {}) {
    const done = t.status === 'completed';
    const xp = (Number(t.difficulty) || 1) * 10;
    const due = t.due_date ? fmtDateShort(t.due_date) : null;
    const goal = t.goal_id ? (state.goals || []).find((g) => Number(g.id) === Number(t.goal_id)) : null;
    return `<div class="task-item">
      <button class="task-item__check ${done ? 'is-done' : ''}" type="button" data-complete-task="${t.id}" aria-label="${done ? 'Выполнено' : 'Отметить выполненным'}" ${done ? 'disabled' : ''}>
        ${done ? '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m5 12 4 4 10-10"/></svg>' : ''}
      </button>
      <div class="task-item__body">
        <div class="task-item__title ${done ? 'is-done' : ''}">${escapeHtml(t.title)}</div>
        <div class="task-item__meta">
          ${opts.showGoal !== false && goal ? `<span class="task-item__goal">→ ${escapeHtml(goal.title)}</span>` : ''}
          ${due ? `<span>${escapeHtml(due)}</span>` : ''}
          ${t.planned_minutes ? `<span>${t.planned_minutes} мин</span>` : ''}
        </div>
      </div>
      <span class="task-item__xp">+${xp} XP</span>
    </div>`;
  }

  function renderTasks() {
    const box = $('#tasksList');
    if (!box) return;
    if (!state.userId) {
      box.innerHTML = '<p class="empty-hint">Создайте профиль, чтобы добавлять задачи.</p>';
      return;
    }
    const all = state.tasks || [];
    let list = all;
    if (state.taskFilter === 'planned') list = all.filter((t) => t.status !== 'completed');
    if (state.taskFilter === 'completed') list = all.filter((t) => t.status === 'completed');
    list = [...list].sort((a, b) => {
      const ad = a.status === 'completed' ? 1 : 0;
      const bd = b.status === 'completed' ? 1 : 0;
      if (ad !== bd) return ad - bd;
      return String(a.due_date || '9999').localeCompare(String(b.due_date || '9999'));
    });
    if (!list.length) {
      box.innerHTML = all.length
        ? '<p class="empty-hint">В этом фильтре задач нет.</p>'
        : '<div class="goal-empty"><p class="goal-empty__title">Пока нет задач</p><p class="goal-empty__text">Добавьте маленький шаг на 15–30 минут — он появится в «Моей неделе» и принесёт XP.</p><button class="btn btn--primary btn--sm" type="button" data-open-task>Добавить задачу</button></div>';
      return;
    }
    box.innerHTML = list.map((t) => taskItemHtml(t)).join('');
  }

  function renderGoals() {
    const box = $('#goalsList');
    if (!box) return;
    if (!state.userId) {
      box.innerHTML = '<div class="goal-empty"><p class="goal-empty__title">Цели живут в профиле</p><p class="goal-empty__text">Создайте профиль, чтобы ставить цели, добавлять шаги и видеть прогресс.</p><button class="btn btn--primary btn--sm" type="button" data-open-profile>Создать профиль</button></div>';
      return;
    }
    const goals = state.goals || [];
    const tasks = state.tasks || [];
    if (!goals.length) {
      box.innerHTML = `
        <div class="goal-empty">
          <p class="goal-empty__title">Цель — это то, зачем вы учитесь</p>
          <p class="goal-empty__text">Сформулируйте результат, например «сдать сессию без пересдач». Наставник предложит первый шаг, распределит его по неделе и покажет прогресс.</p>
          <button class="btn btn--primary btn--sm" type="button" id="goalEmptyBtn">Создать первую цель</button>
        </div>`;
      return;
    }
    const cards = goals.map((goal) => {
      const parts = goalDescriptionParts(goal.description);
      const steps = tasks.filter((t) => Number(t.goal_id) === Number(goal.id))
        .sort((a, b) => (a.status === 'completed' ? 1 : 0) - (b.status === 'completed' ? 1 : 0));
      const done = steps.filter((t) => t.status === 'completed').length;
      const total = steps.length;
      const pct = total ? Math.round((done / total) * 100) : 0;
      const next = steps.find((t) => t.status !== 'completed');
      const priorityLabel = goal.priority === 3 ? '<span class="badge badge--warn">Высокий приоритет</span>' : goal.priority === 1 ? '<span class="badge">Низкий приоритет</span>' : '';
      return `<article class="goal-card">
        <div class="goal-card__head">
          <div>
            <h3 class="goal-card__title">${escapeHtml(goal.title)}</h3>
            <div class="goal-card__meta">
              ${priorityLabel}
              ${goal.target_date ? `<span class="badge">до ${escapeHtml(fmtDate(goal.target_date))}</span>` : ''}
              ${parts.areas ? `<span class="badge badge--soft">${escapeHtml(parts.areas)}</span>` : ''}
            </div>
          </div>
          <button class="goal-item__del" type="button" data-del-goal="${goal.id}" aria-label="Удалить цель" title="Удалить цель">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
        ${parts.result ? `<p class="goal-card__result"><span>Результат:</span> ${escapeHtml(parts.result)}</p>` : ''}
        ${parts.why ? `<p class="goal-card__why">${escapeHtml(parts.why)}</p>` : ''}
        <div class="goal-progress">
          <div class="goal-progress__line"><span>${total ? `${done} из ${total} ${plural(total, 'шага', 'шагов', 'шагов')}` : 'Шагов пока нет'}</span><b>${pct}%</b></div>
          <div class="progress-track"><div class="progress-track__fill" style="width:${pct}%"></div></div>
        </div>
        ${next ? `<div class="goal-next">
          <div><span class="goal-next__label">Следующий шаг</span><div class="goal-next__title">${escapeHtml(next.title)}</div></div>
          <button class="btn btn--ghost btn--sm" type="button" data-complete-task="${next.id}">Готово</button>
        </div>` : `<p class="goal-done">${total ? 'Все шаги выполнены — можно ставить следующую цель.' : 'Добавьте первый шаг, чтобы начать.'}</p>`}
        ${steps.length ? `<div class="goal-steps">${steps.map((t) => taskItemHtml(t, { showGoal: false })).join('')}</div>` : ''}
        <div class="goal-card__actions"><button class="btn btn--ghost btn--sm" type="button" data-add-step="${goal.id}">+ Шаг к цели</button></div>
      </article>`;
    }).join('');

    const free = tasks.filter((t) => !t.goal_id);
    const freeHtml = free.length ? `<div class="goal-free">
      <div class="goal-free__head"><h4>Шаги без цели</h4><span>${free.filter((t) => t.status !== 'completed').length} в плане</span></div>
      <p class="goal-free__hint">Они тоже попадают в «Мою неделю». Привяжите их к цели, если хотите видеть прогресс.</p>
      <div class="task-list">${free.map((t) => taskItemHtml(t)).join('')}</div>
    </div>` : '';
    box.innerHTML = cards + freeHtml;
  }

  function fillGoalSelect() {
    const sel = $('#taskGoal');
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = '<option value="">Без цели</option>' + (state.goals || []).map((g) => `<option value="${g.id}">${escapeHtml(g.title)}</option>`).join('');
    if (prev) sel.value = prev;
  }

  // -------------------- Пользователи --------------------
  function knownUsers() {
    try { return JSON.parse(localStorage.getItem('mentor_known_users') || '[]'); } catch { return []; }
  }
  function rememberUser(u) {
    if (!u || !u.id) return;
    const list = knownUsers().filter((x) => x.id !== u.id);
    list.unshift({ id: u.id, display_name: u.display_name, specialty: u.specialty, study_year: u.study_year });
    localStorage.setItem('mentor_known_users', JSON.stringify(list.slice(0, 8)));
  }
  function renderUserList() {
    const box = $('#userList');
    if (!box) return;
    const list = knownUsers();
    if (!list.length) {
      box.innerHTML = '<p class="empty-hint">Сохранённых профилей пока нет.</p>';
      return;
    }
    box.innerHTML = list.map((u) => `
      <button type="button" class="user-list__item" data-pick-user="${u.id}">
        <span class="avatar avatar--sm">${escapeHtml(initials(u.display_name))}</span>
        <span style="min-width:0">
          <div class="user-list__name">${escapeHtml(u.display_name || 'Студент')}</div>
          <div class="user-list__meta">${escapeHtml([u.specialty, u.study_year ? `${u.study_year} курс` : null].filter(Boolean).join(' · ') || 'Профиль')}</div>
        </span>
      </button>`).join('');
  }

  function openUserModal() {
    renderUserList();
    openModal('userModal');
    setTimeout(() => $('#userNameInput')?.focus(), 80);
  }
  function closeUserModal() {
    closeModal('userModal');
    if (!state.userId) localStorage.setItem(SKIP_KEY, '1');
  }

  async function createUser(e) {
    e?.preventDefault();
    const name = $('#userNameInput').value.trim();
    if (!name) return;
    try {
      const user = await api('/api/users', {
        method: 'POST',
        body: {
          display_name: name,
          university: $('#userUniInput').value.trim() || 'УрФУ',
          specialty: $('#userSpecInput').value.trim() || null,
          study_year: Number($('#userYearInput').value || 1),
        },
      });
      setUserId(user.id);
      state.user = user;
      rememberUser(user);
      $('#userForm').reset();
      closeModal('userModal');
      await refreshPersonal();
      toast(`Профиль создан: ${user.display_name}`, 'success');
    } catch (err) {
      if (!(err instanceof OfflineError)) toast(err.message, 'error');
    }
  }

  async function pickUser(id) {
    setUserId(Number(id));
    await loadUser();
    if (state.user) {
      rememberUser(state.user);
      closeModal('userModal');
      await refreshPersonal();
      toast(`Профиль: ${state.user.display_name}`, 'success');
    } else {
      toast('Не удалось загрузить профиль', 'error');
    }
  }

  // -------------------- Действия: цели, задачи, расписание --------------------
  function openGoalModal() {
    if (!state.userId) { openUserModal(); return; }
    $('#goalForm').reset();
    openModal('goalModal');
    setTimeout(() => $('#goalTitle')?.focus(), 80);
  }
  function openTaskModal(goalId = '') {
    if (!state.userId) { openUserModal(); return; }
    $('#taskForm').reset();
    $('#taskMinutes').value = 30;
    fillGoalSelect();
    if (goalId) $('#taskGoal').value = String(goalId);
    openModal('taskModal');
    setTimeout(() => $('#taskTitle')?.focus(), 80);
  }

  async function createGoal(e) {
    e?.preventDefault();
    if (!state.userId) { openUserModal(); return; }
    const title = $('#goalTitle').value.trim();
    if (!title) return;
    const area = $('#goalArea').value;
    const why = $('#goalDesc').value.trim();
    const result = $('#goalResult').value.trim();
    const firstStep = $('#goalFirstStep').value.trim();
    const description = [
      area ? `Сферы: ${area}` : '',
      why ? `Почему важно: ${why}` : '',
      result ? `Измеримый результат: ${result}` : '',
    ].filter(Boolean).join('\n');
    try {
      const goal = await api(`/api/users/${state.userId}/goals`, {
        method: 'POST',
        body: { title, description, target_date: $('#goalDate').value || null, priority: 2 },
      });
      let stepAdded = false;
      try {
        await api(`/api/users/${state.userId}/tasks`, {
          method: 'POST',
          body: {
            title: firstStep || `Первый шаг: ${title}`.slice(0, 200),
            description: 'Маленькое действие на 30 минут, чтобы начать',
            goal_id: goal?.id || null,
            planned_minutes: 30,
            priority: 2,
            difficulty: 1,
          },
        });
        stepAdded = true;
      } catch { stepAdded = false; }
      closeModal('goalModal');
      $('#goalForm').reset();
      await Promise.allSettled([loadGoals(), loadTasks(), loadProgress()]);
      buildWeek({ silent: true, render: false });
      renderPersonalViews();
      setProfileTab('goals');
      toast(stepAdded ? 'Цель добавлена, первый шаг — в плане недели' : 'Цель добавлена', 'success');
    } catch (err) {
      if (!(err instanceof OfflineError)) toast(err.message, 'error');
    }
  }

  async function deleteGoal(id) {
    const goal = (state.goals || []).find((g) => Number(g.id) === Number(id));
    const ok = await confirmDialog('Удалить цель?', `«${goal?.title || 'Цель'}» исчезнет, а её шаги останутся задачами без цели.`);
    if (!ok) return;
    try {
      await api(`/api/goals/${id}`, { method: 'DELETE' });
      await Promise.allSettled([loadGoals(), loadTasks(), loadProgress()]);
      buildWeek({ silent: true, render: false });
      renderPersonalViews();
      toast('Цель удалена, шаги остались в задачах');
    } catch (err) {
      if (!(err instanceof OfflineError)) toast(err.message, 'error');
    }
  }

  async function createTask(e) {
    e?.preventDefault();
    if (!state.userId) { openUserModal(); return; }
    const title = $('#taskTitle').value.trim();
    if (!title) return;
    const goalVal = $('#taskGoal').value;
    const goal = goalVal ? (state.goals || []).find((g) => Number(g.id) === Number(goalVal)) : null;
    try {
      await api(`/api/users/${state.userId}/tasks`, {
        method: 'POST',
        body: {
          title,
          goal_id: goalVal ? Number(goalVal) : null,
          due_date: $('#taskDue').value || null,
          planned_minutes: Number($('#taskMinutes').value || 30),
          difficulty: Number($('#taskDifficulty').value || 1),
          priority: 2,
        },
      });
      closeModal('taskModal');
      $('#taskForm').reset();
      $('#taskMinutes').value = 30;
      await loadTasks();
      buildWeek({ silent: true, render: false });
      renderPersonalViews();
      toast(goal ? `Шаг добавлен к цели «${goal.title}»` : 'Задача добавлена', 'success');
    } catch (err) {
      if (!(err instanceof OfflineError)) toast(err.message, 'error');
    }
  }

  async function completeTask(id) {
    if (!state.userId) return;
    try {
      const res = await api(`/api/tasks/${id}/complete`, { method: 'POST' });
      await Promise.allSettled([loadTasks(), loadProgress()]);
      buildWeek({ silent: true, render: false });
      renderPersonalViews();
      if (res?.xp_earned) toast(`+${res.xp_earned} XP за задачу`, 'success');
      if (res?.new_achievements?.length) toast(`Достижение: ${res.new_achievements.join(', ')}`, 'success', 4200);
    } catch (err) {
      if (!(err instanceof OfflineError)) toast(err.message, 'error');
    }
  }

  function addBusyBlock(e) {
    e?.preventDefault();
    if (!state.userId) { openUserModal(); return; }
    const title = $('#busyTitle').value.trim();
    if (!title) return;
    const settings = getPlanSettings();
    settings.blocks.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      day: Number($('#busyDay').value),
      start: $('#busyStart').value || '18:00',
      end: $('#busyEnd').value || '19:30',
      title,
    });
    savePlanSettings(settings);
    $('#busyTitle').value = '';
    renderBusyList(); renderPlanSettings();
    buildWeek({ silent: true, render: false });
    renderWeek(); renderHome();
    toast('Блок добавлен в расписание', 'success');
  }

  function deleteBusyBlock(id) {
    const settings = getPlanSettings();
    settings.blocks = settings.blocks.filter((b) => b.id !== id);
    savePlanSettings(settings);
    renderBusyList(); renderPlanSettings();
    buildWeek({ silent: true, render: false });
    renderWeek(); renderHome();
  }

  async function createSchedule(e) {
    e?.preventDefault();
    if (!state.userId) { openUserModal(); return; }
    if (!$('#schSubject').value.trim()) return;
    try {
      await api(`/api/users/${state.userId}/schedule`, {
        method: 'POST',
        body: {
          subject: $('#schSubject').value.trim(),
          lesson_type: $('#schType').value,
          weekday: Number($('#schWeekday').value),
          start_time: $('#schStart').value,
          end_time: $('#schEnd').value,
          room: $('#schRoom').value.trim() || null,
          teacher: $('#schTeacher').value.trim() || null,
        },
      });
      $('#schSubject').value = '';
      $('#schRoom').value = '';
      $('#schTeacher').value = '';
      await loadSchedule();
      buildWeek({ silent: true, render: false });
      renderWeek(); renderPlanSettings();
      toast('Занятие добавлено', 'success');
    } catch (err) {
      if (!(err instanceof OfflineError)) toast(err.message, 'error');
    }
  }

  async function deleteScheduleItem(id) {
    try {
      await api(`/api/users/${state.userId}/schedule/${id}`, { method: 'DELETE' });
      await loadSchedule();
      buildWeek({ silent: true, render: false });
      renderWeek(); renderPlanSettings();
      toast('Занятие удалено');
    } catch (err) {
      if (!(err instanceof OfflineError)) toast(err.message, 'error');
    }
  }

  async function importIcs(file) {
    if (!state.userId) { openUserModal(); return; }
    if (!file) return;
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await api(`/api/users/${state.userId}/schedule/import`, { method: 'POST', body: form });
      await loadSchedule();
      buildWeek({ silent: true, render: false });
      renderWeek(); renderPlanSettings();
      toast(res?.message || `Импортировано: ${res?.imported ?? 0}, обновлено: ${res?.updated ?? 0}`, 'success', 4500);
    } catch (err) {
      if (!(err instanceof OfflineError)) toast(err.message, 'error', 5000);
    }
  }

  // -------------------- Подтверждение --------------------
  function confirmDialog(title, text) {
    return new Promise((resolve) => {
      $('#confirmTitle').textContent = title;
      $('#confirmText').textContent = text || '';
      openModal('confirmModal');
      state.confirm = resolve;
    });
  }
  function closeConfirm(result) {
    closeModal('confirmModal');
    if (state.confirm) { state.confirm(result); state.confirm = null; }
  }

  // -------------------- Документы: загрузка / демо / сброс --------------------
  async function handleFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const queue = $('#uploadQueue');
    for (const file of files) {
      const item = document.createElement('div');
      item.className = 'upload-item';
      item.innerHTML = `<span>${escapeHtml(file.name)}</span><span class="upload-item__status">загрузка…</span>`;
      queue.appendChild(item);
      const status = item.querySelector('.upload-item__status');
      try {
        const form = new FormData();
        form.append('files', file);
        const res = await api('/api/ingest', { method: 'POST', body: form });
        status.textContent = 'готово';
        const report = res?.report || res;
        if (report?.errors?.length) toast(`${file.name}: ${report.errors[0]}`, 'warn', 4500);
      } catch (e) {
        status.textContent = 'ошибка';
        if (!(e instanceof OfflineError)) toast(`${file.name}: ${e.message}`, 'error', 5000);
      }
    }
    await refreshKnowledge();
    await loadHealth();
    renderHome();
  }

  async function loadDemo() {
    const btn = $('#kbDemoBtn');
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = 'Загрузка…';
    try {
      await api('/api/demo', { method: 'POST' });
      toast('Демо-данные загружены', 'success');
      await refreshKnowledge();
      await loadHealth();
    } catch (e) {
      if (!(e instanceof OfflineError)) toast(e.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Демо-данные';
    }
  }

  async function resetIndex() {
    const ok = await confirmDialog('Сбросить базу знаний?', 'Индекс и загруженные документы будут удалены. Это действие нельзя отменить.');
    if (!ok) return;
    try {
      await api('/api/reset', { method: 'POST' });
      toast('База знаний очищена', 'success');
      state.documents = [];
      state.disciplines = [];
      await refreshKnowledge();
      await loadHealth();
    } catch (e) {
      if (!(e instanceof OfflineError)) toast(e.message, 'error');
    }
  }

  // -------------------- События --------------------
  function bindEvents() {
    // Модалки: закрытие по крестику/фону/кнопкам «Отмена»
    document.addEventListener('click', (e) => {
      const closeEl = e.target.closest('[data-close-modal]');
      if (closeEl) {
        const id = closeEl.dataset.closeModal;
        if (id === 'userModal') closeUserModal();
        else closeModal(id);
        return;
      }

      const routeBtn = e.target.closest('[data-route]');
      if (routeBtn) {
        e.preventDefault();
        setRoute(routeBtn.dataset.route, { studyTab: routeBtn.dataset.studyTab, profileTab: routeBtn.dataset.profileTab });
        return;
      }

      const openProfile = e.target.closest('[data-open-profile]');
      if (openProfile) { openUserModal(); return; }

      const openGoal = e.target.closest('[data-open-goal], #goalEmptyBtn');
      if (openGoal) { openGoalModal(); return; }

      const openTask = e.target.closest('[data-open-task], #addTaskBtn');
      if (openTask) { openTaskModal(); return; }

      const addStep = e.target.closest('[data-add-step]');
      if (addStep) { openTaskModal(addStep.dataset.addStep); return; }

      const modeBtn = e.target.closest('[data-chat-mode]');
      if (modeBtn) { setChatMode(modeBtn.dataset.chatMode); $('#chatInput')?.focus(); return; }

      const ask = e.target.closest('[data-ask]');
      if (ask) { setRoute('chat'); sendChat(ask.dataset.ask); return; }

      const done = e.target.closest('[data-complete-task]');
      if (done && !done.disabled) { completeTask(Number(done.dataset.completeTask)); return; }

      const delGoal = e.target.closest('[data-del-goal]');
      if (delGoal) { deleteGoal(Number(delGoal.dataset.delGoal)); return; }

      const challengeBtn = e.target.closest('[data-challenge-btn]');
      if (challengeBtn && !challengeBtn.disabled) {
        if (!state.userId) { openUserModal(); return; }
        saveStore('challenge_done', localDate());
        toast('Челлендж дня отмечен', 'success');
        renderHome();
        return;
      }

      const delBusy = e.target.closest('[data-del-busy]');
      if (delBusy) { deleteBusyBlock(delBusy.dataset.delBusy); return; }

      const delSch = e.target.closest('[data-del-schedule]');
      if (delSch) { deleteScheduleItem(Number(delSch.dataset.delSchedule)); return; }

      const filterBtn = e.target.closest('[data-task-filter]');
      if (filterBtn) {
        $$('.filter-chip[data-task-filter]').forEach((b) => b.classList.remove('is-active'));
        filterBtn.classList.add('is-active');
        state.taskFilter = filterBtn.dataset.taskFilter;
        renderTasks();
        return;
      }

      const planTask = e.target.closest('[data-plan-task]');
      if (planTask) return; // обработчик на самой кнопке
    });

    // Меню на мобильных
    $('#menuBtn').addEventListener('click', openSidebar);
    $('#sidebarClose').addEventListener('click', closeSidebar);
    $('#sidebarOverlay').addEventListener('click', closeSidebar);

    // Профиль / онбординг
    $('#userChip').addEventListener('click', () => {
      if (!state.userId) openUserModal();
      else setRoute('profile');
    });
    $('#userForm').addEventListener('submit', createUser);
    $('#userSkipBtn').addEventListener('click', () => {
      closeUserModal();
      toast('Можно продолжить как гость — создать профиль можно в разделе «Профиль».', 'info', 4200);
    });
    $('#logoutBtn').addEventListener('click', openUserModal);
    document.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pick-user]');
      if (pick) pickUser(pick.dataset.pickUser);
    });

    // Подтверждение
    $('#confirmCancel').addEventListener('click', () => closeConfirm(false));
    $('#confirmBackdrop').addEventListener('click', () => closeConfirm(false));
    $('#confirmOk').addEventListener('click', () => closeConfirm(true));

    // Восстановление связи
    $('#offlineRetry').addEventListener('click', async () => {
      const h = await loadHealth();
      if (h) {
        setOffline(false);
        await refreshKnowledge();
        if (state.userId) await refreshPersonal();
        toast('Связь восстановлена', 'success');
      }
    });

    // Навигация по разделам учёбы / профиля
    $$('#studyTabs .segmented__btn').forEach((btn) => btn.addEventListener('click', () => setStudyTab(btn.dataset.studyTab)));
    $$('#profileTabs .segmented__btn').forEach((btn) => btn.addEventListener('click', () => setProfileTab(btn.dataset.profileTab)));

    // План по темам
    $('#planForm').addEventListener('submit', runPlan);
    $$('#planDays .segmented__btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        $$('#planDays .segmented__btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        state.planDays = Number(btn.dataset.days || 14);
      });
    });

    // Чат
    $('#chatForm').addEventListener('submit', (e) => { e.preventDefault(); sendChat($('#chatInput').value); });
    $('#chatInput').addEventListener('input', (e) => autoGrow(e.target));
    $('#chatInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat($('#chatInput').value); }
    });
    $('#chatClearBtn').addEventListener('click', () => { clearChat(); setChatMode(state.chatMode); $('#chatInput')?.focus(); });

    // Проверка знаний
    $('#quizForm').addEventListener('submit', runQuiz);
    $('#quizResult').addEventListener('click', (e) => {
      if (e.target.closest('#quizSaveResult')) { saveQuizResult(); return; }
      if (!liveQuiz) return;
      if (e.target.closest('[data-iq-reveal]')) { liveQuiz.revealed = true; drawLiveQuiz(); return; }
      if (e.target.closest('[data-iq-known]')) {
        liveQuiz.known += 1; liveQuiz.index += 1; liveQuiz.revealed = false; drawLiveQuiz(); return;
      }
      if (e.target.closest('[data-iq-repeat]')) {
        liveQuiz.repeat.push(liveQuiz.items[liveQuiz.index]); liveQuiz.index += 1; liveQuiz.revealed = false; drawLiveQuiz(); return;
      }
      if (e.target.closest('[data-iq-again]')) {
        liveQuiz.index = 0; liveQuiz.known = 0; liveQuiz.repeat = []; liveQuiz.revealed = false; liveQuiz.showList = false; drawLiveQuiz(); return;
      }
      if (e.target.closest('[data-iq-list]')) { liveQuiz.showList = !liveQuiz.showList; drawLiveQuiz(); }
    });

    // Учёба: неделя и настройки
    $('#buildWeekBtn').addEventListener('click', () => {
      if (!state.userId) { openUserModal(); return; }
      buildWeek();
    });
    $('#openWeekSettings').addEventListener('click', () => {
      if (!state.userId) { openUserModal(); toast('Сначала создайте профиль — настройки недели сохраняются в нём', 'warn'); return; }
      renderPlanSettings();
      openModal('weekModal');
    });
    $('#planHours').addEventListener('change', () => {
      const settings = getPlanSettings();
      settings.hours = Number($('#planHours').value) || 2;
      savePlanSettings(settings);
      if ((state.tasks || []).some((t) => t.status !== 'completed')) buildWeek({ silent: true, render: false });
      renderWeek(); renderHome();
    });
    $('#planRestDays').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-plan-rest]');
      if (!chip) return;
      chip.classList.toggle('is-active');
      const settings = getPlanSettings();
      settings.rest = $$('#planRestDays .filter-chip.is-active').map((btn) => Number(btn.dataset.planRest));
      savePlanSettings(settings);
      if ((state.tasks || []).some((t) => t.status !== 'completed')) buildWeek({ silent: true, render: false });
      renderWeek(); renderHome();
    });
    $('#busyForm').addEventListener('submit', addBusyBlock);
    $('#scheduleForm').addEventListener('submit', createSchedule);
    $('#icsInput').addEventListener('change', (e) => { importIcs(e.target.files?.[0]); e.target.value = ''; });
    $('#skillsGrid').addEventListener('change', (e) => {
      const input = e.target.closest('[data-skill-id]');
      if (input) toggleSkill(input.dataset.skillId, input.checked);
    });

    // Профиль: цели, задачи
    $('#addGoalBtn').addEventListener('click', openGoalModal);
    $('#goalForm').addEventListener('submit', createGoal);
    $('#taskForm').addEventListener('submit', createTask);

    // Документы
    $('#topUploadBtn').addEventListener('click', () => {
      setRoute('documents');
      setTimeout(() => $('#fileInput')?.click(), 220);
    });
    $('#uploadZone').addEventListener('click', (e) => { if (!e.target.closest('label,button')) $('#fileInput')?.click(); });
    $('#uploadZone').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#fileInput')?.click(); }
    });
    $('#fileInput').addEventListener('change', (e) => { handleFiles(e.target.files); e.target.value = ''; });
    $('#uploadZone').addEventListener('dragover', (e) => { e.preventDefault(); $('#uploadZone').classList.add('dragover'); });
    $('#uploadZone').addEventListener('dragleave', () => $('#uploadZone').classList.remove('dragover'));
    $('#uploadZone').addEventListener('drop', (e) => {
      e.preventDefault();
      $('#uploadZone').classList.remove('dragover');
      handleFiles(e.dataTransfer.files);
    });
    $('#kbDemoBtn').addEventListener('click', loadDemo);
    $('#kbResetBtn').addEventListener('click', resetIndex);

    // Клавиатура
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if ($('#confirmModal').classList.contains('is-open')) { closeConfirm(false); return; }
        if ($('#userModal').classList.contains('is-open')) { closeUserModal(); return; }
        ['goalModal', 'taskModal', 'weekModal'].forEach(closeModal);
        closeSidebar();
      }
    });

    window.addEventListener('hashchange', () => {
      const r = routeFromHash();
      if (r !== state.route) setRoute(r, { push: false });
    });
  }

  // -------------------- Инициализация --------------------
  async function init() {
    bindEvents();
    clearChat();
    setChatMode('answer');
    renderSkills();
    renderProgress();

    const start = routeFromHash();
    const health = await loadHealth();
    if (health) await Promise.allSettled([loadStats(), loadDisciplines(), loadDocuments()]);

    if (state.userId) {
      await loadUser();
      updateStreak();
      if (state.user) {
        rememberUser(state.user);
        await Promise.allSettled([loadGoals(), loadTasks(), loadSchedule(), loadProgress()]);
      }
    }
    renderUser();
    renderProgress();
    renderPersonalViews();
    setRoute(start, { push: false, skipLoad: true });
    if (start === 'study') renderStudyExtras();
    if (start === 'profile') refreshPersonal();
    if (start === 'documents') refreshKnowledge();
    renderHome();

    if (document.documentElement.dataset.offline === '1') setOffline(true);
    if (!state.userId && localStorage.getItem(SKIP_KEY) !== '1') openUserModal();
  }

  function renderStudyExtras() {
    renderPlanSettings();
    state.week = readWeek();
    if (!state.week && (state.tasks || []).some((t) => t.status !== 'completed')) buildWeek({ silent: true, render: false });
    renderWeek();
    renderSkills();
    renderQuizStats();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
