// Exercise the packaged NDJSON backend in an isolated theme store, never the live store.
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

const workspace = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(workspace, 'outputs/HQY-Codex-Background');
const sandbox = path.join(workspace, '.verification');
const data = path.join(sandbox, 'CodexDreamSkin');
const theme = JSON.parse(await fs.readFile(path.join(root, 'windows/assets/theme.json'), 'utf8'));
const media = path.join(sandbox, 'media');
const themeDir = path.join(data, 'themes', theme.id);
await fs.mkdir(themeDir, { recursive: true });
await fs.mkdir(media, { recursive: true });
await fs.copyFile(path.join(root, 'windows/assets', theme.image), path.join(themeDir, theme.image));
await fs.writeFile(path.join(themeDir, 'theme.json'), JSON.stringify(theme));
const child = spawn(path.join(root, 'runtime/node/node.exe'), [path.join(root, 'shared/core/main.mjs'),
  '--application-root', root, '--resource-directory', media, '--media-origin', 'https://media.dreamskin.invalid', '--mode', 'manager'],
  { env: { ...process.env, LOCALAPPDATA: sandbox }, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
let buffer = '', stderr = '';
const pending = new Map();
child.stderr.on('data', bytes => { stderr += bytes; });
child.stdout.on('data', bytes => {
  buffer += bytes;
  while (buffer.includes('\n')) {
    const i = buffer.indexOf('\n'), line = buffer.slice(0, i); buffer = buffer.slice(i + 1);
    const result = JSON.parse(line);
    if (pending.has(result.requestId)) { pending.get(result.requestId)(result); pending.delete(result.requestId); }
  }
});
let sequence = 0;
function call(method, params = {}) {
  const requestId = 'verify:' + ++sequence;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(method + ' timed out: ' + stderr)), 15000);
    pending.set(requestId, value => { clearTimeout(timeout); value.error ? reject(new Error(JSON.stringify(value.error))) : resolve(value.result); });
    child.stdin.write(JSON.stringify({ protocol: 'dreamskin.manager/1', kind: 'request', requestId, method, params }) + '\n');
  });
}
try {
  const hello = await call('system.hello');
  assert(hello.capabilities.methods.includes('themes.create'));
  assert(hello.capabilities.methods.includes('skin.apply'));
  assert(!hello.capabilities.methods.some(method => method.startsWith('community.') || method.startsWith('updates.')));
  const library = await call('themes.list', { limit: 100 });
  assert.equal(library.themes.length, 1);
  assert(library.themes.every(item => item.ref.source === 'saved'));
  assert.equal(library.themes[0].name, 'HQY · 2K 60 帧');
  const details = await call('themes.get', { theme: library.themes[0].ref });
  assert.equal(details.mediaKind, 'video');
  let current = details;
  async function saveParameters(parameters) {
    const operationId = `${hello.backendSessionId}:${randomUUID()}`;
    let result = await call('themes.update', { operationId, theme: current.ref, expectedRevision: current.revision,
      patch: { parameters } });
    const deadline = Date.now() + 30000;
    while (['queued', 'running'].includes(result.state) && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 100));
      result = await call('operations.get', { operationId });
    }
    assert.equal(result.state, 'succeeded', JSON.stringify(result.error));
    current = await call('themes.get', { theme: current.ref });
  }
  const legacyOpacity = details.previewParameters.surfaceOpacity;
  await saveParameters({ surfaceOpacity: 0.82 });
  assert.equal(current.previewParameters.composerOpacity, legacyOpacity);
  await saveParameters({ composerOpacity: 0.17 });
  assert.equal(current.storedParameters.surfaceOpacity, 0.82);
  assert.equal(current.storedParameters.composerOpacity, 0.17);
  await saveParameters({ surfaceOpacity: 0.64 });
  assert.equal(current.storedParameters.composerOpacity, 0.17);
  assert.equal(current.storedParameters.surfaceOpacity, 0.64);
  const bundle = await fs.readFile(path.join(root, 'ui/manager/manager.js'), 'utf8');
  assert(bundle.includes('输入框不透明度') && bundle.includes('工具面板不透明度'));
  const presets = await fs.readdir(path.join(root, 'windows/presets'));
  assert.deepEqual(presets, ['README.md']);
  const { readImageMetadata, readImageAnimation } = await import(pathToFileURL(path.join(root, 'windows/scripts/image-metadata.mjs')).href);
  const bytes = await fs.readFile(path.join(themeDir, theme.image));
  const metadata = readImageMetadata(bytes, '.mp4'), animation = readImageAnimation(bytes, '.mp4');
  assert.equal(metadata.width, 2560); assert.equal(metadata.height, 1440);
  assert.equal(animation.fps, 60);
  const receipt = JSON.parse(await fs.readFile(path.join(root, 'shared-resource-inventory.json'), 'utf8'));
  assert(!receipt.files.some(file => /avatar\.jpg|artwork\.jpg|dream-reference/.test(file.target)));
  console.log(JSON.stringify({ passed: true, mode: 'isolated packaged backend', personalThemes: library.themes.length,
    independentOpacity: { composer: current.storedParameters.composerOpacity, tools: current.storedParameters.surfaceOpacity },
    communityAndUpdates: 'disabled', bundledPresetMedia: 0, metadata, animation }, null, 2));
} finally {
  child.stdin.end();
  const timer = setTimeout(() => child.kill(), 3000); timer.unref();
}
