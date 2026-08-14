import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { access, mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const root = fileURLToPath(new URL('.', import.meta.url));
const publicDir = join(root, 'public');
const dataDir = resolve(process.env.DATA_DIR || join(root, 'data'));
const configPath = join(dataDir, 'config.yaml');
const uploadsDir = join(dataDir, 'uploads');
const port = Number(process.env.PORT || 3000);
const maxBody = 3 * 1024 * 1024;
const selfhstIndexUrl = 'https://cdn.jsdelivr.net/gh/selfhst/icons/index-consolidated.json';
const selfhstCacheMs = 24 * 60 * 60 * 1000;

let currentConfig;
let selfhstIcons = [];
let selfhstLoadedAt = 0;

const defaults = {
  title: 'Home',
  subtitle: 'Your space. One place.',
  logoText: 'HOMEGO',
  theme: 'system',
  cardSize: 'standard',
  groups: [
    {
      id: 'favorites',
      name: 'Favorites',
      services: [
        { id: 'nas', name: 'Synology', url: 'https://nas.local', icon: 'hard-drive', description: 'Files & backups' },
        { id: 'media', name: 'Jellyfin', url: 'https://jellyfin.local', icon: 'clapperboard', description: 'Movies & shows' },
        { id: 'home', name: 'Home Assistant', url: 'https://homeassistant.local', icon: 'house', description: 'Smart home' }
      ]
    },
    {
      id: 'tools',
      name: 'Tools',
      services: [
        { id: 'router', name: 'Router', url: 'http://192.168.1.1', icon: 'network', description: 'Network settings' },
        { id: 'monitor', name: 'Uptime Kuma', url: 'https://status.local', icon: 'activity', description: 'Service health' }
      ]
    }
  ]
};

const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json; charset=utf-8'
};

function cleanConfig(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Config must be an object');
  const theme = ['light', 'dark', 'system'].includes(value.theme) ? value.theme : 'system';
  const cardSize = ['compact', 'standard', 'large'].includes(value.cardSize) ? value.cardSize : 'standard';
  const groups = Array.isArray(value.groups) ? value.groups.map((group, gi) => ({
    id: String(group.id || `group-${gi + 1}`),
    name: String(group.name || 'Untitled group').slice(0, 80),
    services: Array.isArray(group.services) ? group.services.map((service, si) => {
      const url = String(service.url || '').trim();
      if (!/^(https?:\/\/|\/)/i.test(url)) throw new Error(`Invalid URL for ${service.name || `service ${si + 1}`}`);
      return {
        id: String(service.id || `service-${gi + 1}-${si + 1}`),
        name: String(service.name || 'Untitled').slice(0, 80),
        url,
        icon: String(service.icon || 'link').slice(0, 200),
        description: String(service.description || '').slice(0, 140),
        iconBackground: service.iconBackground !== false,
        ...(String(service.icon || '').startsWith('sh:') ? { iconVariant: service.iconVariant === 'light' ? 'light' : 'original' } : {})
      };
    }) : []
  })) : [];
  return {
    title: String(value.title || 'Home').slice(0, 80),
    subtitle: String(value.subtitle || '').slice(0, 140),
    logoText: String(value.logoText ?? 'HOMEGO').slice(0, 24),
    theme,
    cardSize,
    groups
  };
}

async function loadConfig() {
  const raw = await readFile(configPath, 'utf8');
  currentConfig = cleanConfig(YAML.parse(raw));
  return currentConfig;
}

async function saveConfig(config) {
  const cleaned = cleanConfig(config);
  const tmp = `${configPath}.tmp`;
  await writeFile(tmp, YAML.stringify(cleaned, { indent: 2 }), 'utf8');
  await rename(tmp, configPath);
  currentConfig = cleaned;
  return cleaned;
}

async function loadSelfhstIcons() {
  if (selfhstIcons.length && Date.now() - selfhstLoadedAt < selfhstCacheMs) return selfhstIcons;
  try {
    const response = await fetch(selfhstIndexUrl, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Icon catalog returned ${response.status}`);
    const rows = await response.json();
    const parsed = Array.isArray(rows) ? rows.flatMap(row => {
      const name = String(row?.[0] || '').trim();
      const reference = String(row?.[1] || '').trim();
      return name && /^[a-z0-9-]+$/.test(reference) ? [{ name, reference }] : [];
    }) : [];
    if (!parsed.length) throw new Error('Icon catalog is empty');
    selfhstIcons = parsed;
    selfhstLoadedAt = Date.now();
    return selfhstIcons;
  } catch (error) {
    if (selfhstIcons.length) return selfhstIcons;
    throw error;
  }
}

async function searchSelfhstIcons(query) {
  const term = String(query || '').trim().toLowerCase().slice(0, 80);
  if (term.length < 2) return [];
  const icons = await loadSelfhstIcons();
  return icons
    .filter(icon => icon.name.toLowerCase().includes(term) || icon.reference.includes(term))
    .sort((a, b) => {
      const aStart = a.name.toLowerCase().startsWith(term) || a.reference.startsWith(term);
      const bStart = b.name.toLowerCase().startsWith(term) || b.reference.startsWith(term);
      return Number(bStart) - Number(aStart) || a.name.localeCompare(b.name);
    })
    .slice(0, 40);
}

function json(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(data), 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN' });
  res.end(data);
}

async function bodyJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBody) throw new Error('Request is too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function serveFile(res, base, pathname) {
  const relative = normalize(decodeURIComponent(pathname)).replace(/^(\.\.(\/|\\|$))+/, '').replace(/^[/\\]+/, '');
  const filePath = resolve(base, relative || 'index.html');
  if (!filePath.startsWith(resolve(base))) return false;
  try {
    const info = await stat(filePath);
    if (!info.isFile()) return false;
    const extension = extname(filePath).toLowerCase();
    const cacheControl = ['.html', '.css', '.js'].includes(extension) ? 'no-cache' : 'public, max-age=3600';
    res.writeHead(200, { 'Content-Type': mime[extension] || 'application/octet-stream', 'Content-Length': info.size, 'Cache-Control': cacheControl, 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'same-origin' });
    createReadStream(filePath).pipe(res);
    return true;
  } catch { return false; }
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (req.method === 'GET' && url.pathname === '/api/health') return json(res, 200, { ok: true });
    if (req.method === 'GET' && url.pathname === '/api/config') return json(res, 200, currentConfig);
    if (req.method === 'GET' && url.pathname === '/api/icons') return json(res, 200, { icons: await searchSelfhstIcons(url.searchParams.get('q')) });
    if (req.method === 'POST' && url.pathname === '/api/reload') return json(res, 200, await loadConfig());
    if (req.method === 'PUT' && url.pathname === '/api/config') return json(res, 200, await saveConfig(await bodyJson(req)));
    if (req.method === 'POST' && url.pathname === '/api/upload') {
      const { name, data } = await bodyJson(req);
      const match = /^data:(image\/(?:png|jpeg|webp|gif));base64,([a-z0-9+/=]+)$/i.exec(String(data || ''));
      if (!match) return json(res, 400, { error: 'Use a PNG, JPEG, WebP, or GIF image' });
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 2 * 1024 * 1024) return json(res, 413, { error: 'Image must be smaller than 2 MB' });
      const extensions = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' };
      const stem = String(name || 'icon').replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]+/gi, '-').slice(0, 50) || 'icon';
      const filename = `${Date.now()}-${stem}${extensions[match[1].toLowerCase()]}`;
      await writeFile(join(uploadsDir, filename), buffer);
      return json(res, 201, { path: `/uploads/${filename}` });
    }
    if (req.method === 'GET' && url.pathname.startsWith('/uploads/')) {
      if (await serveFile(res, uploadsDir, url.pathname.slice('/uploads/'.length))) return;
    }
    if (req.method === 'GET' && await serveFile(res, publicDir, url.pathname === '/' ? 'index.html' : url.pathname)) return;
    if (req.method === 'GET' && await serveFile(res, publicDir, 'index.html')) return;
    json(res, 404, { error: 'Not found' });
  } catch (error) {
    console.error(error);
    const clientError = error instanceof SyntaxError || /^(Config must|Invalid URL|Request is too large)/.test(error.message);
    json(res, error.message === 'Request is too large' ? 413 : clientError ? 400 : 500, { error: error.message || 'Unexpected error' });
  }
});

await mkdir(uploadsDir, { recursive: true });
try { await access(configPath); } catch { await writeFile(configPath, YAML.stringify(defaults), 'utf8'); }
await loadConfig();
server.listen(port, '0.0.0.0', () => console.log(`Homego listening on http://0.0.0.0:${port}`));
