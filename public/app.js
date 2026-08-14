import { lucideIcons, lucideIconNames } from './lucide-icons.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const accents = ['#6577f3', '#9a62db', '#e16482', '#e1874f', '#3aa59a', '#4c9bd6', '#8b70d6', '#d05c5c'];
const state = { config: null, editing: false, query: '' };
let selfhstTimer;
let selfhstRequest = 0;

function svg(name) {
  const nodes = lucideIcons[name] || lucideIcons.link;
  const content = nodes.map(([tag, attributes]) => {
    const attrs = Object.entries(attributes).map(([key, value]) => `${key}="${escapeHtml(value)}"`).join(' ');
    return `<${tag} ${attrs}></${tag}>`;
  }).join('');
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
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

function iconLabel(name) {
  return name.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

function renderLucideResults(query = '') {
  const term = query.trim().toLowerCase();
  const selected = $('#serviceIcon').value;
  const names = lucideIconNames.filter(name => !term || name.includes(term)).slice(0, 120);
  $('#lucideResults').innerHTML = names.length ? names.map(name => `<button type="button" class="icon-choice${selected === name ? ' selected' : ''}" data-icon="${name}" title="${escapeHtml(iconLabel(name))}">${svg(name)}</button>`).join('') : '<p>No matching Lucide icons found.</p>';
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
    if (request === selfhstRequest) renderSelfhstResults([], 'The icon library is temporarily unavailable. Lucide icons and uploads still work.');
  }
}

function render() {
  const config = state.config;
  document.documentElement.dataset.cardSize = config.cardSize || 'standard';
  document.title = `${config.title} · Homego`;
  $('.brand-word').textContent = config.logoText ?? 'HOMEGO';
  document.body.classList.toggle('editing', state.editing);
  $('#editBtn').innerHTML = svg(state.editing ? 'check' : 'pencil');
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
        <div class="card-top"><span class="service-icon${usesIconBackground(service) ? '' : ' icon-clear'}">${serviceIcon(service)}</span><span class="launch-icon">${svg('external-link')}</span></div>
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
  $('#lucideSearch').value = '';
  renderLucideResults();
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

renderLucideResults();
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

$('#lucideResults').addEventListener('click', event => {
  const button = event.target.closest('[data-icon]');
  if (button) selectIcon(button.dataset.icon);
});

$('#lucideSearch').addEventListener('input', event => renderLucideResults(event.target.value));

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
