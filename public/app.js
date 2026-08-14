const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const iconPaths = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10M9 20v-6h6v6"/>',
  media: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3V9Z"/>',
  storage: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/>',
  network: '<circle cx="12" cy="12" r="2"/><path d="M5.6 8.4a9 9 0 0 1 12.8 0M8.5 11.3a5 5 0 0 1 7 0M2.8 5.6a13 13 0 0 1 18.4 0M12 14v6"/>',
  monitor: '<path d="M4 19V9a8 8 0 0 1 16 0v10"/><path d="M4 15h3l2-5 3 8 3-6 2 3h3"/>',
  download: '<path d="M12 3v12m0 0 5-5m-5 5-5-5M5 21h14"/>',
  code: '<path d="m8 9-4 3 4 3m8-6 4 3-4 3m-2-9-4 12"/>',
  cloud: '<path d="M17.5 19H6a4 4 0 0 1-.5-8A7 7 0 0 1 19 9a5 5 0 0 1-1.5 10Z"/>',
  game: '<path d="M8.5 8h7a6 6 0 0 1 5.7 7.8l-.5 1.6a2.7 2.7 0 0 1-4.4 1.1l-1.5-1.3H9.2l-1.5 1.3a2.7 2.7 0 0 1-4.4-1.1l-.5-1.6A6 6 0 0 1 8.5 8Z"/><path d="M7 11v4m-2-2h4m7-1h.01m2 2h.01"/>',
  camera: '<path d="M5 7h3l1.2-2h5.6L16 7h3a2 2 0 0 1 2 2v9H3V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="12.5" r="3.5"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m5 0h5"/>',
  shield: '<path d="M12 3 5 6v5c0 4.7 2.8 8.2 7 10 4.2-1.8 7-5.3 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-5"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1.1-1.1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 15.2A8.5 8.5 0 0 1 8.8 4 8.5 8.5 0 1 0 20 15.2Z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/>',
  external: '<path d="M14 4h6v6m0-6-9 9"/><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/>',
  edit: '<path d="M13.5 6.5 17.5 10.5M4 20l4.2-1 10.3-10.3a2.8 2.8 0 0 0-4-4L4.2 15 4 20Z"/>',
  check: '<path d="m5 12 4.2 4.2L19 6.5"/>'
};

const presetIcons = ['home', 'media', 'storage', 'network', 'monitor', 'download', 'cloud', 'terminal', 'code', 'shield', 'game', 'camera', 'link'];
const accents = ['#6577f3', '#9a62db', '#e16482', '#e1874f', '#3aa59a', '#4c9bd6', '#8b70d6', '#d05c5c'];
const state = { config: null, editing: false, query: '' };
let selfhstTimer;
let selfhstRequest = 0;

function svg(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.link}</svg>`;
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);
}

function id() { return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`; }
function isImage(icon) { return String(icon).startsWith('/uploads/'); }
function isSelfhst(icon) { return String(icon).startsWith('sh:'); }
function usesIconBackground(service) { return service.iconBackground !== false; }
function selfhstIconUrl(reference, variant = 'original') {
  const suffix = variant === 'light' ? '-light' : '';
  return `https://cdn.jsdelivr.net/gh/selfhst/icons/webp/${encodeURIComponent(reference)}${suffix}.webp`;
}

async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function toast(message, error = false) {
  const item = document.createElement('div');
  item.className = `toast${error ? ' error' : ''}`;
  item.textContent = message;
  $('#toastRegion').append(item);
  setTimeout(() => item.remove(), 3200);
}

function effectiveTheme() {
  const choice = localStorage.getItem('homego-theme') || state.config?.theme || 'system';
  return choice === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : choice;
}

function applyTheme() {
  const theme = effectiveTheme();
  document.documentElement.dataset.theme = theme;
  $('#themeBtn').innerHTML = svg(theme === 'dark' ? 'sun' : 'moon');
  $('#themeBtn').title = `Use ${theme === 'dark' ? 'light' : 'dark'} theme`;
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#090a0e' : '#f0f1f5';
}

function cycleTheme() {
  const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
  localStorage.setItem('homego-theme', next);
  applyTheme();
}

function serviceIcon(service) {
  if (isImage(service.icon)) return `<img src="${escapeHtml(service.icon)}" alt="">`;
  if (isSelfhst(service.icon)) {
    const reference = service.icon.slice(3);
    const originalUrl = selfhstIconUrl(reference);
    if (service.iconVariant === 'light') return `<img src="${selfhstIconUrl(reference, 'light')}" alt="" loading="lazy" decoding="async" data-selfhst data-fallback="${originalUrl}">`;
    return `<img src="${originalUrl}" alt="" loading="lazy" decoding="async" data-selfhst>`;
  }
  return svg(service.icon);
}

function renderSelfhstResults(icons = [], message = '') {
  const selected = $('#serviceIcon').value;
  $('#selfhstResults').innerHTML = icons.length ? icons.map(icon => {
    const value = `sh:${icon.reference}`;
    return `<button type="button" class="selfhst-choice${selected === value ? ' selected' : ''}" data-sh-icon="${escapeHtml(icon.reference)}" title="${escapeHtml(icon.name)}">
      <img src="${selfhstIconUrl(icon.reference)}" alt="" loading="lazy" decoding="async"><span>${escapeHtml(icon.name)}</span>
    </button>`;
  }).join('') : `<p>${escapeHtml(message || 'No matching icons found.')}</p>`;
}

async function searchSelfhst(query) {
  const term = query.trim();
  const request = ++selfhstRequest;
  if (term.length < 2) { renderSelfhstResults([], 'Type at least 2 characters to search the library.'); return; }
  renderSelfhstResults([], 'Searching selfh.st/icons…');
  try {
    const result = await api(`/api/icons?q=${encodeURIComponent(term)}`);
    if (request === selfhstRequest) renderSelfhstResults(result.icons, `No icons found for “${term}”.`);
  } catch {
    if (request === selfhstRequest) renderSelfhstResults([], 'The icon library is temporarily unavailable. Presets and uploads still work.');
  }
}

function render() {
  const config = state.config;
  document.documentElement.dataset.cardSize = config.cardSize || 'standard';
  document.title = `${config.title} · Homego`;
  $('.brand-word').textContent = config.logoText ?? 'HOMEGO';
  document.body.classList.toggle('editing', state.editing);
  $('#editBtn').innerHTML = svg(state.editing ? 'check' : 'edit');
  $('#editBtn').ariaLabel = state.editing ? 'Finish editing' : 'Edit dashboard';
  $('#editBtn').title = state.editing ? 'Finish editing' : 'Edit dashboard';
  const query = state.query.trim().toLowerCase();
  let visible = 0;

  $('#groups').innerHTML = config.groups.map((group, groupIndex) => {
    const services = group.services.filter(service => !query || `${service.name} ${service.description}`.toLowerCase().includes(query));
    visible += services.length;
    if (query && !services.length) return '';
    const cards = services.map((service, serviceIndex) => {
      const actualIndex = group.services.indexOf(service);
      return `<a class="card" href="${escapeHtml(service.url)}" target="_blank" rel="noopener noreferrer" draggable="${state.editing}" style="--card-accent:${accents[(actualIndex + groupIndex * 3) % accents.length]}" data-service="${escapeHtml(service.id)}" data-group="${escapeHtml(group.id)}">
        <div class="card-controls">
          <span class="drag-handle" title="Drag to reorder" aria-hidden="true">⠿</span>
          <button type="button" class="card-control" data-action="edit-service" data-group="${escapeHtml(group.id)}" data-service="${escapeHtml(service.id)}" aria-label="Edit ${escapeHtml(service.name)}">✎</button>
          <button type="button" class="card-control" data-action="delete-service" data-group="${escapeHtml(group.id)}" data-service="${escapeHtml(service.id)}" aria-label="Delete ${escapeHtml(service.name)}">×</button>
        </div>
        <div class="card-top"><span class="service-icon${usesIconBackground(service) ? '' : ' icon-clear'}">${serviceIcon(service)}</span><span class="launch-icon">${svg('external')}</span></div>
        <div class="service-info"><h3 class="service-name">${escapeHtml(service.name)}</h3><p class="service-description">${escapeHtml(service.description || service.url)}</p></div>
      </a>`;
    }).join('');
    return `<section class="group" data-group-section="${escapeHtml(group.id)}">
      <div class="group-head"><div class="group-title-wrap"><h2 class="group-title">${escapeHtml(group.name)}</h2><span class="group-count">${group.services.length}</span></div>
        <div class="group-actions"><button class="mini-button" type="button" data-action="edit-group" data-group="${escapeHtml(group.id)}">Rename</button><button class="mini-button" type="button" data-action="delete-group" data-group="${escapeHtml(group.id)}">×</button></div>
      </div>
      <div class="cards">${cards}${!services.length ? '<div class="empty-group">No services in this group yet.</div>' : ''}<button type="button" class="add-card" data-action="add-service" data-group="${escapeHtml(group.id)}"><span>＋</span><strong>Add service</strong></button></div>
    </section>`;
  }).join('');
  $('#emptySearch').hidden = !(query && visible === 0);
}

async function persist(message = 'Changes saved') {
  try {
    state.config = await api('/api/config', { method: 'PUT', body: JSON.stringify(state.config) });
    render();
    toast(message);
  } catch (error) { toast(error.message, true); }
}

function fillGroupOptions(selected) {
  $('#serviceGroup').innerHTML = state.config.groups.map(group => `<option value="${escapeHtml(group.id)}"${group.id === selected ? ' selected' : ''}>${escapeHtml(group.name)}</option>`).join('');
}

function selectIcon(icon) {
  $('#serviceIcon').value = icon;
  $$('.icon-choice').forEach(button => button.classList.toggle('selected', button.dataset.icon === icon));
  $$('.selfhst-choice').forEach(button => button.classList.toggle('selected', `sh:${button.dataset.shIcon}` === icon));
  $('.upload-button').classList.toggle('uploaded', isImage(icon));
  $('#selfhstVariantRow').hidden = !isSelfhst(icon);
}

function openService(groupId, serviceId = '') {
  const group = state.config.groups.find(item => item.id === groupId);
  const service = group?.services.find(item => item.id === serviceId);
  $('#editorTitle').textContent = service ? 'Edit service' : 'Add service';
  $('#serviceId').value = service?.id || '';
  $('#serviceName').value = service?.name || '';
  $('#serviceUrl').value = service?.url || '';
  $('#serviceDescription').value = service?.description || '';
  fillGroupOptions(groupId);
  $('#selfhstVariant').value = service?.iconVariant === 'light' ? 'light' : 'original';
  $('#serviceIconBackground').checked = service?.iconBackground !== false;
  selectIcon(service?.icon || 'link');
  $('#iconUpload').value = '';
  const selfhstReference = isSelfhst(service?.icon) ? service.icon.slice(3) : '';
  $('#selfhstSearch').value = selfhstReference;
  if (selfhstReference) searchSelfhst(selfhstReference);
  else renderSelfhstResults([], 'Type at least 2 characters to search the library.');
  $('#editorDialog').showModal();
  setTimeout(() => $('#serviceName').focus(), 80);
}

function openGroup(groupId = '') {
  const group = state.config.groups.find(item => item.id === groupId);
  $('#groupTitle').textContent = group ? 'Rename group' : 'Add group';
  $('#groupId').value = group?.id || '';
  $('#groupName').value = group?.name || '';
  $('#groupDialog').showModal();
  setTimeout(() => $('#groupName').focus(), 80);
}

$('#iconPicker').innerHTML = presetIcons.map(icon => `<button type="button" class="icon-choice" data-icon="${icon}" title="${icon}">${svg(icon)}</button>`).join('');
$('#searchIcon').innerHTML = svg('search');
$('#settingsBtn').innerHTML = svg('settings');

$('#themeBtn').addEventListener('click', cycleTheme);
$('#editBtn').addEventListener('click', () => { state.editing = !state.editing; render(); });
$('#settingsBtn').addEventListener('click', () => {
  $('#settingsLogoText').value = state.config.logoText ?? 'HOMEGO';
  $('#settingsTheme').value = state.config.theme;
  $('#settingsCardSize').value = state.config.cardSize || 'standard';
  $('#settingsDialog').showModal();
});
$('#reloadBtn').addEventListener('click', async () => {
  try { state.config = await api('/api/reload', { method: 'POST' }); applyTheme(); render(); toast('YAML reloaded'); }
  catch (error) { toast(`Could not reload: ${error.message}`, true); }
});
$('#addGroupBtn').addEventListener('click', () => openGroup());
$('#searchInput').addEventListener('input', event => { state.query = event.target.value; render(); });
document.addEventListener('keydown', event => {
  if (event.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { event.preventDefault(); $('#searchInput').focus(); }
  if (event.key === 'Escape' && document.activeElement === $('#searchInput')) { $('#searchInput').value = ''; state.query = ''; render(); $('#searchInput').blur(); }
});
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => { if (!localStorage.getItem('homego-theme')) applyTheme(); });

$('#groups').addEventListener('click', event => {
  const action = event.target.closest('[data-action]');
  if (!action) {
    if (state.editing && event.target.closest('.card')) event.preventDefault();
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  const groupId = action.dataset.group;
  const serviceId = action.dataset.service;
  if (action.dataset.action === 'add-service') openService(groupId);
  if (action.dataset.action === 'edit-service') openService(groupId, serviceId);
  if (action.dataset.action === 'delete-service') {
    const group = state.config.groups.find(item => item.id === groupId);
    const service = group.services.find(item => item.id === serviceId);
    if (confirm(`Remove “${service.name}”?`)) { group.services = group.services.filter(item => item.id !== serviceId); persist('Service removed'); }
  }
  if (action.dataset.action === 'edit-group') openGroup(groupId);
  if (action.dataset.action === 'delete-group') {
    const group = state.config.groups.find(item => item.id === groupId);
    if (confirm(`Remove “${group.name}” and its ${group.services.length} service${group.services.length === 1 ? '' : 's'}?`)) { state.config.groups = state.config.groups.filter(item => item.id !== groupId); persist('Group removed'); }
  }
});

function clearDropIndicators() {
  $$('.drop-before, .drop-after', $('#groups')).forEach(card => card.classList.remove('drop-before', 'drop-after'));
  $$('.drop-at-end', $('#groups')).forEach(cards => cards.classList.remove('drop-at-end'));
}

function isAfterCard(event, card) {
  const rect = card.getBoundingClientRect();
  const yDistance = event.clientY - (rect.top + rect.height / 2);
  return Math.abs(yDistance) > rect.height / 4 ? yDistance > 0 : event.clientX > rect.left + rect.width / 2;
}

$('#groups').addEventListener('dragstart', event => {
  const card = event.target.closest('.card');
  if (!state.editing || !card) { event.preventDefault(); return; }
  state.dragging = { groupId: card.dataset.group, serviceId: card.dataset.service };
  card.classList.add('dragging');
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('text/plain', card.dataset.service);
});

$('#groups').addEventListener('dragover', event => {
  if (!state.dragging) return;
  const cards = event.target.closest('.cards');
  if (!cards) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
  clearDropIndicators();
  const card = event.target.closest('.card:not(.dragging)');
  if (card) card.classList.add(isAfterCard(event, card) ? 'drop-after' : 'drop-before');
  else cards.classList.add('drop-at-end');
});

$('#groups').addEventListener('drop', event => {
  if (!state.dragging) return;
  const cards = event.target.closest('.cards');
  if (!cards) return;
  event.preventDefault();
  const source = state.dragging;
  const sourceGroup = state.config.groups.find(group => group.id === source.groupId);
  const sourceIndex = sourceGroup?.services.findIndex(service => service.id === source.serviceId) ?? -1;
  const rawTarget = event.target.closest('.card');
  if (sourceIndex < 0 || rawTarget?.dataset.service === source.serviceId) {
    clearDropIndicators();
    return;
  }

  const [service] = sourceGroup.services.splice(sourceIndex, 1);
  const targetGroupId = cards.closest('[data-group-section]').dataset.groupSection;
  const targetGroup = state.config.groups.find(group => group.id === targetGroupId);
  const targetCard = event.target.closest('.card:not(.dragging)');
  if (targetCard) {
    const targetIndex = targetGroup.services.findIndex(item => item.id === targetCard.dataset.service);
    const insertAt = targetIndex + (targetCard.classList.contains('drop-after') ? 1 : 0);
    targetGroup.services.splice(insertAt, 0, service);
  } else targetGroup.services.push(service);

  state.dragging = null;
  clearDropIndicators();
  render();
  persist('Card order saved');
});

$('#groups').addEventListener('dragend', () => {
  state.dragging = null;
  clearDropIndicators();
  $('.card.dragging', $('#groups'))?.classList.remove('dragging');
});

$('#iconPicker').addEventListener('click', event => {
  const button = event.target.closest('[data-icon]');
  if (button) selectIcon(button.dataset.icon);
});

$('#selfhstResults').addEventListener('click', event => {
  const button = event.target.closest('[data-sh-icon]');
  if (button) selectIcon(`sh:${button.dataset.shIcon}`);
});

$('#selfhstSearch').addEventListener('input', event => {
  clearTimeout(selfhstTimer);
  const query = event.target.value;
  selfhstTimer = setTimeout(() => searchSelfhst(query), 250);
});

$('#groups').addEventListener('error', event => {
  if (!event.target.matches('img[data-selfhst]')) return;
  const fallback = event.target.dataset.fallback;
  if (fallback) {
    delete event.target.dataset.fallback;
    event.target.src = fallback;
  } else event.target.parentElement.innerHTML = svg('link');
}, true);

$('#iconUpload').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  if (file.size > 2 * 1024 * 1024) { toast('Image must be smaller than 2 MB', true); event.target.value = ''; return; }
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const result = await api('/api/upload', { method: 'POST', body: JSON.stringify({ name: file.name, data: reader.result }) });
      selectIcon(result.path);
      toast('Custom icon uploaded');
    } catch (error) { toast(error.message, true); }
  };
  reader.readAsDataURL(file);
});

$('#editorForm').addEventListener('submit', event => {
  event.preventDefault();
  const targetGroup = state.config.groups.find(group => group.id === $('#serviceGroup').value);
  const existingId = $('#serviceId').value;
  const icon = $('#serviceIcon').value;
  const service = {
    id: existingId || id(),
    name: $('#serviceName').value.trim(),
    url: $('#serviceUrl').value.trim(),
    description: $('#serviceDescription').value.trim(),
    icon,
    iconBackground: $('#serviceIconBackground').checked,
    ...(isSelfhst(icon) ? { iconVariant: $('#selfhstVariant').value } : {})
  };
  if (!/^https?:\/\//i.test(service.url) && !service.url.startsWith('/')) { toast('URL must start with http:// or https://', true); return; }
  const currentGroup = state.config.groups.find(group => group.services.some(item => item.id === existingId));
  const currentIndex = currentGroup?.services.findIndex(item => item.id === existingId) ?? -1;
  if (existingId) state.config.groups.forEach(group => { group.services = group.services.filter(item => item.id !== existingId); });
  if (currentGroup === targetGroup && currentIndex >= 0) targetGroup.services.splice(currentIndex, 0, service);
  else targetGroup.services.push(service);
  $('#editorDialog').close();
  persist(existingId ? 'Service updated' : 'Service added');
});

$('#groupForm').addEventListener('submit', event => {
  event.preventDefault();
  const existingId = $('#groupId').value;
  const name = $('#groupName').value.trim();
  if (existingId) state.config.groups.find(group => group.id === existingId).name = name;
  else state.config.groups.push({ id: id(), name, services: [] });
  $('#groupDialog').close();
  persist(existingId ? 'Group renamed' : 'Group added');
});

$('#settingsForm').addEventListener('submit', event => {
  event.preventDefault();
  state.config.logoText = $('#settingsLogoText').value.trim();
  state.config.theme = $('#settingsTheme').value;
  state.config.cardSize = $('#settingsCardSize').value;
  localStorage.removeItem('homego-theme');
  $('#settingsDialog').close();
  applyTheme();
  persist('Dashboard updated');
});

$$('[data-close]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
$$('dialog').forEach(dialog => dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); }));

try {
  state.config = await api('/api/config');
  applyTheme();
  render();
} catch (error) {
  document.body.innerHTML = `<main><div class="empty-state"><h2>Homego could not start</h2><p>${escapeHtml(error.message)}</p></div></main>`;
}
