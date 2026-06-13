'use strict';

// ── State ──────────────────────────────────────────────────────────────────
const state = {
  history: [],
  view: 'all',   // 'all' | 'favorites' | 'recent'
  query: '',
  settings: {}
};

// ── DOM refs ───────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const historyList   = $('history-list');
const emptyState    = $('empty-state');
const searchInput   = $('search-input');
const searchClear   = $('search-clear');
const itemCounter   = $('item-counter');
const toast         = $('toast');
const settingsModal = $('settings-modal');

// ── Helpers ────────────────────────────────────────────────────────────────
function formatTime(iso) {
  const d = new Date(iso);
  const now = new Date();
  const diff = (now - d) / 1000;

  if (diff < 60)   return 'agora';
  if (diff < 3600) return `${Math.floor(diff / 60)}min atrás`;
  if (diff < 86400 && d.getDate() === now.getDate()) {
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) +
    ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function typeIcon(type) {
  const icons = {
    text: `<svg width="10" height="10" viewBox="0 0 24 24" fill="none"><path d="M4 6h16M4 12h10M4 18h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    link: `<svg width="10" height="10" viewBox="0 0 24 24" fill="none"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    code: `<svg width="10" height="10" viewBox="0 0 24 24" fill="none"><polyline points="16 18 22 12 16 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><polyline points="8 6 2 12 8 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    path: `<svg width="10" height="10" viewBox="0 0 24 24" fill="none"><path d="M3 3h4l2.5 6.5L7 12h10l-2.5-2.5L17 3h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7 12v9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M17 12v9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
  };
  return icons[type] || icons.text;
}

function typeLabel(type) {
  return { text: 'Texto', link: 'Link', code: 'Código', path: 'Caminho' }[type] || 'Texto';
}

function showToast(msg, duration = 2000) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove('show'), duration);
}

function truncate(text, max = 300) {
  return text.length > max ? text.slice(0, max) + '…' : text;
}

// ── Render ─────────────────────────────────────────────────────────────────
function getVisibleItems() {
  let items = [...state.history];

  if (state.view === 'favorites') {
    items = items.filter(i => i.pinned);
  } else if (state.view === 'recent') {
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    items = items.filter(i => new Date(i.timestamp).getTime() > cutoff);
  }

  if (state.query) {
    const q = state.query.toLowerCase();
    items = items.filter(i => i.content.toLowerCase().includes(q));
  }

  // Pinned first within view
  items.sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return 0;
  });

  return items;
}

function renderHistory() {
  const items = getVisibleItems();

  // Remove old cards but keep empty-state node
  const cards = historyList.querySelectorAll('.clip-card, .section-heading');
  cards.forEach(c => c.remove());

  if (items.length === 0) {
    emptyState.style.display = '';
    updateCounter(state.history.length);
    return;
  }

  emptyState.style.display = 'none';
  updateCounter(state.history.length);

  const fragment = document.createDocumentFragment();

  let shownPinnedHeading = false;
  let shownNormalHeading = false;

  items.forEach(item => {
    if (item.pinned && !shownPinnedHeading) {
      shownPinnedHeading = true;
      const h = document.createElement('div');
      h.className = 'section-heading';
      h.textContent = 'Favoritos';
      fragment.appendChild(h);
    }
    if (!item.pinned && !shownNormalHeading && shownPinnedHeading) {
      shownNormalHeading = true;
      const h = document.createElement('div');
      h.className = 'section-heading';
      h.textContent = 'Histórico';
      fragment.appendChild(h);
    }

    fragment.appendChild(createCard(item));
  });

  historyList.appendChild(fragment);
}

function createCard(item) {
  const card = document.createElement('div');
  card.className = 'clip-card' + (item.pinned ? ' pinned' : '');
  card.dataset.id = item.id;
  card.dataset.type = item.type;

  const preview = truncate(item.content);

  card.innerHTML = `
    <div class="card-header">
      <span class="type-badge type-${item.type}">${typeIcon(item.type)} ${typeLabel(item.type)}</span>
      <span class="card-time">${formatTime(item.timestamp)}</span>
    </div>
    <div class="card-content">${escapeHtml(preview)}</div>
    <div class="card-actions">
      <button class="card-action-btn copy-btn">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" stroke-width="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" stroke="currentColor" stroke-width="2"/></svg>
        Copiar
      </button>
      <button class="card-action-btn fav-btn ${item.pinned ? 'active' : ''}">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="${item.pinned ? 'currentColor' : 'none'}"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>
        ${item.pinned ? 'Fixado' : 'Fixar'}
      </button>
      <button class="card-action-btn del-btn" style="margin-left:auto">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><polyline points="3 6 5 6 21 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M19 6l-1 14H6L5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        Excluir
      </button>
    </div>
  `;

  // Click card body to copy
  card.addEventListener('click', e => {
    if (e.target.closest('.card-actions')) return;
    handleCopy(item.id, item.content, card);
  });

  card.querySelector('.copy-btn').addEventListener('click', e => {
    e.stopPropagation();
    handleCopy(item.id, item.content, card);
  });

  card.querySelector('.fav-btn').addEventListener('click', async e => {
    e.stopPropagation();
    state.history = await window.api.toggleFavorite(item.id);
    renderHistory();
    showToast(item.pinned ? 'Removido dos favoritos' : 'Adicionado aos favoritos');
  });

  card.querySelector('.del-btn').addEventListener('click', async e => {
    e.stopPropagation();
    card.style.opacity = '0';
    card.style.transform = 'scale(0.96)';
    card.style.transition = 'all 0.15s ease';
    setTimeout(async () => {
      state.history = await window.api.deleteItem(item.id);
      renderHistory();
    }, 150);
  });

  return card;
}

async function handleCopy(id, content, card) {
  await window.api.copyToClipboard(content);
  card.classList.add('just-copied');
  setTimeout(() => card.classList.remove('just-copied'), 1200);
  showToast('Copiado para a área de transferência ✓');
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function updateCounter(n) {
  itemCounter.textContent = `${n} ${n === 1 ? 'item' : 'itens'}`;
}

// ── Settings ───────────────────────────────────────────────────────────────
function openSettings() {
  const s = state.settings;
  $('set-max-items').value = s.maxItems || 200;
  $('set-shortcut').value  = s.globalShortcut || 'CommandOrControl+Shift+V';
  $('set-startup').checked       = !!s.startWithWindows;
  $('set-notifications').checked = !!s.notifications;
  $('set-dark-theme').checked    = (s.theme !== 'light');
  settingsModal.classList.add('open');
}

function closeSettings() { settingsModal.classList.remove('open'); }

async function saveSettings() {
  const s = {
    maxItems: parseInt($('set-max-items').value) || 200,
    globalShortcut: $('set-shortcut').value.trim(),
    startWithWindows: $('set-startup').checked,
    notifications: $('set-notifications').checked,
    theme: $('set-dark-theme').checked ? 'dark' : 'light'
  };
  state.settings = await window.api.updateSettings(s);
  applyTheme(s.theme);
  closeSettings();
  showToast('Configurações salvas');
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme || 'dark';
}

// ── Init ───────────────────────────────────────────────────────────────────
async function init() {
  [state.history, state.settings] = await Promise.all([
    window.api.getHistory(),
    window.api.getSettings()
  ]);

  applyTheme(state.settings.theme);
  renderHistory();

  window.api.onHistoryUpdated(history => {
    state.history = history;
    renderHistory();
  });
}

// ── Event listeners ────────────────────────────────────────────────────────
document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.view = btn.dataset.view;
    renderHistory();
  });
});

searchInput.addEventListener('input', () => {
  state.query = searchInput.value;
  searchClear.classList.toggle('visible', state.query.length > 0);
  renderHistory();
});

searchClear.addEventListener('click', () => {
  searchInput.value = '';
  state.query = '';
  searchClear.classList.remove('visible');
  renderHistory();
  searchInput.focus();
});

$('btn-clear-all').addEventListener('click', async () => {
  if (!confirm('Limpar todo o histórico?')) return;
  state.history = await window.api.clearHistory();
  renderHistory();
  showToast('Histórico limpo');
});

$('btn-settings').addEventListener('click', openSettings);
$('modal-close').addEventListener('click', closeSettings);
$('save-settings').addEventListener('click', saveSettings);
settingsModal.addEventListener('click', e => { if (e.target === settingsModal) closeSettings(); });

$('export-txt').addEventListener('click', async () => {
  const ok = await window.api.exportHistory('txt');
  if (ok) showToast('Histórico exportado como TXT');
});
$('export-json').addEventListener('click', async () => {
  const ok = await window.api.exportHistory('json');
  if (ok) showToast('Histórico exportado como JSON');
});

$('btn-minimize').addEventListener('click', () => window.api.windowMinimize());
$('btn-close').addEventListener('click', () => window.api.windowClose());

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSettings();
  if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
    e.preventDefault();
    searchInput.focus();
    searchInput.select();
  }
});

init();
