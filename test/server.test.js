import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

async function waitFor(url, attempts = 40) {
  for (let i = 0; i < attempts; i++) {
    try { const response = await fetch(url); if (response.ok) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('Server did not start');
}

test('config can be loaded, saved, and reloaded from YAML', async t => {
  const dataDir = await mkdtemp(join(tmpdir(), 'homego-'));
  const port = 33117;
  const child = spawn(process.execPath, ['server.js'], { cwd: process.cwd(), env: { ...process.env, DATA_DIR: dataDir, PORT: String(port) }, stdio: 'ignore' });
  t.after(async () => { child.kill('SIGTERM'); await rm(dataDir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${port}`;
  await waitFor(`${base}/api/health`);

  let response = await fetch(`${base}/api/config`);
  const initial = await response.json();
  assert.equal(initial.title, 'Home');
  assert.ok(initial.groups.length > 0);

  response = await fetch(`${base}/api/icons?q=a`);
  assert.deepEqual(await response.json(), { icons: [] });

  initial.title = 'My LAN';
  initial.logoText = 'HOMELAB';
  initial.cardSize = 'compact';
  initial.groups[0].services[0].icon = 'sh:immich';
  delete initial.groups[0].services[0].iconVariant;
  initial.groups[0].services[0].iconBackground = false;
  response = await fetch(`${base}/api/config`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(initial) });
  assert.equal(response.status, 200);
  const saved = await response.json();
  assert.equal(saved.title, 'My LAN');
  assert.equal(saved.groups[0].services[0].iconVariant, 'original');
  assert.equal(saved.groups[0].services[0].iconBackground, false);
  const savedYaml = await readFile(join(dataDir, 'config.yaml'), 'utf8');
  assert.match(savedYaml, /title: My LAN/);
  assert.match(savedYaml, /logoText: HOMELAB/);
  assert.match(savedYaml, /cardSize: compact/);
  assert.match(savedYaml, /iconVariant: original/);
  assert.match(savedYaml, /iconBackground: false/);

  response = await fetch(`${base}/api/reload`, { method: 'POST' });
  assert.equal((await response.json()).title, 'My LAN');
});

test('invalid service URLs are rejected', async t => {
  const dataDir = await mkdtemp(join(tmpdir(), 'homego-'));
  const port = 33118;
  const child = spawn(process.execPath, ['server.js'], { cwd: process.cwd(), env: { ...process.env, DATA_DIR: dataDir, PORT: String(port) }, stdio: 'ignore' });
  t.after(async () => { child.kill('SIGTERM'); await rm(dataDir, { recursive: true, force: true }); });
  const base = `http://127.0.0.1:${port}`;
  await waitFor(`${base}/api/health`);
  const bad = { title: 'Test', groups: [{ name: 'Bad', services: [{ name: 'Nope', url: 'javascript:alert(1)' }] }] };
  const response = await fetch(`${base}/api/config`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(bad) });
  assert.equal(response.status, 400);
});
