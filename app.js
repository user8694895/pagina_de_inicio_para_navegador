const STORAGE_KEY = 'mi-inicio-bookmarks-v1';
const COLORS = ['#1f6a45', '#5267a8', '#9a5b35', '#76508e', '#31737a', '#9a4f61'];

const grid = document.querySelector('#bookmark-grid');
const emptyState = document.querySelector('#empty-state');
const count = document.querySelector('#bookmark-count');
const dialog = document.querySelector('#bookmark-dialog');
const form = document.querySelector('#bookmark-form');
const dialogTitle = document.querySelector('#dialog-title');
const nameInput = document.querySelector('#bookmark-name');
const urlInput = document.querySelector('#bookmark-url');
const formError = document.querySelector('#form-error');
const saveButton = document.querySelector('#save-bookmark');

let bookmarks = loadBookmarks();
let editingId = null;

function loadBookmarks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    return saved.filter((item) => (
      item &&
      typeof item.id === 'string' &&
      typeof item.name === 'string' &&
      typeof item.url === 'string' &&
      isValidHttpUrl(item.url)
    ));
  } catch {
    return [];
  }
}

function persistBookmarks(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

function normalizeUrl(value) {
  const input = value.trim();
  if (!input) return '';
  const hasHttpUrl = /^https?:\/\//i.test(input);
  const hasHostPort = /^[^/:]+:\d+(?:[/?#]|$)/.test(input);
  const hasOtherScheme = /^[a-z][a-z\d+.-]*:/i.test(input) && !hasHostPort;
  const candidate = hasHttpUrl || hasOtherScheme ? input : `https://${input}`;
  if (!isValidHttpUrl(candidate)) return '';
  return new URL(candidate).href;
}

function isValidHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function createId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatUrl(value) {
  try {
    return new URL(value).hostname.replace(/^www\./, '');
  } catch {
    return value;
  }
}

function getInitial(name) {
  return Array.from(name.trim())[0]?.toUpperCase() || '•';
}

function getColor(id) {
  const hash = Array.from(id).reduce((total, character) => total + character.charCodeAt(0), 0);
  return COLORS[hash % COLORS.length];
}

function createActionButton(action, bookmark) {
  const button = document.createElement('button');
  const isEdit = action === 'edit';
  button.type = 'button';
  button.className = 'icon-button';
  button.dataset.action = action;
  button.dataset.id = bookmark.id;
  button.title = isEdit ? 'Editar marcador' : 'Eliminar marcador';
  button.setAttribute('aria-label', `${isEdit ? 'Editar' : 'Eliminar'} ${bookmark.name}`);
  button.innerHTML = isEdit
    ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m14.5 5.5 4 4M4 20l3.5-.7L19 7.8a1.4 1.4 0 0 0 0-2l-.8-.8a1.4 1.4 0 0 0-2 0L4.7 16.5 4 20Z" /></svg>'
    : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" /></svg>';
  return button;
}

function createBookmarkCard(bookmark) {
  const card = document.createElement('article');
  card.className = 'bookmark-card';
  card.style.setProperty('--bookmark-color', getColor(bookmark.id));

  const link = document.createElement('a');
  link.className = 'bookmark-open';
  link.href = bookmark.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', `Abrir ${bookmark.name} en una pestaña nueva`);

  const icon = document.createElement('span');
  icon.className = 'bookmark-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = getInitial(bookmark.name);

  const info = document.createElement('span');
  info.className = 'bookmark-info';

  const name = document.createElement('strong');
  name.textContent = bookmark.name;
  name.title = bookmark.name;

  const url = document.createElement('span');
  url.textContent = formatUrl(bookmark.url);
  url.title = bookmark.url;

  info.append(name, url);
  link.append(icon, info);

  const actions = document.createElement('div');
  actions.className = 'bookmark-actions';
  actions.append(createActionButton('edit', bookmark), createActionButton('delete', bookmark));

  card.append(link, actions);
  return card;
}

function renderBookmarks() {
  grid.replaceChildren(...bookmarks.map(createBookmarkCard));
  grid.hidden = bookmarks.length === 0;
  emptyState.hidden = bookmarks.length > 0;
  count.textContent = `${bookmarks.length} ${bookmarks.length === 1 ? 'guardado' : 'guardados'}`;
}

function showFormError(message) {
  formError.textContent = message;
  formError.hidden = false;
}

function openDialog(bookmark = null) {
  editingId = bookmark?.id || null;
  form.reset();
  formError.hidden = true;
  dialogTitle.textContent = bookmark ? 'Editar marcador' : 'Añadir marcador';
  saveButton.textContent = bookmark ? 'Guardar cambios' : 'Guardar marcador';
  if (bookmark) {
    nameInput.value = bookmark.name;
    urlInput.value = bookmark.url;
  }
  dialog.showModal();
  requestAnimationFrame(() => nameInput.focus());
}

function closeDialog() {
  dialog.close();
}

function setDate() {
  const formatted = new Intl.DateTimeFormat('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  }).format(new Date());
  document.querySelector('#current-date').textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

document.querySelector('#add-bookmark').addEventListener('click', () => openDialog());
document.querySelector('#empty-add').addEventListener('click', () => openDialog());
document.querySelector('#close-dialog').addEventListener('click', closeDialog);
document.querySelector('#cancel-button').addEventListener('click', closeDialog);

dialog.addEventListener('click', (event) => {
  if (event.target === dialog) closeDialog();
});

dialog.addEventListener('close', () => {
  editingId = null;
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = nameInput.value.trim();
  const url = normalizeUrl(urlInput.value);

  if (!name) {
    showFormError('Escribe un nombre para el marcador.');
    nameInput.focus();
    return;
  }

  if (!url) {
    showFormError('Escribe una URL válida. Deben ser direcciones http o https.');
    urlInput.focus();
    return;
  }

  let updated;
  if (editingId) {
    const index = bookmarks.findIndex((bookmark) => bookmark.id === editingId);
    if (index === -1) {
      closeDialog();
      return;
    }
    updated = [...bookmarks];
    updated[index] = { ...updated[index], name, url };
  } else {
    updated = [...bookmarks, {
      id: createId(),
      name,
      url,
      createdAt: new Date().toISOString()
    }];
  }

  if (!persistBookmarks(updated)) {
    showFormError('No se pudo guardar. Revisa los permisos de almacenamiento de tu navegador.');
    return;
  }

  bookmarks = updated;
  renderBookmarks();
  closeDialog();
});

grid.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const bookmark = bookmarks.find((item) => item.id === button.dataset.id);
  if (!bookmark) return;

  if (button.dataset.action === 'edit') {
    openDialog(bookmark);
    return;
  }

  if (!window.confirm(`¿Eliminar “${bookmark.name}”?`)) return;
  const updated = bookmarks.filter((item) => item.id !== bookmark.id);
  if (!persistBookmarks(updated)) {
    window.alert('No se pudo eliminar el marcador. Revisa los permisos de almacenamiento.');
    return;
  }
  bookmarks = updated;
  renderBookmarks();
});

setDate();
renderBookmarks();
