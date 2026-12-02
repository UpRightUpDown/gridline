const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const { pathToFileURL } = require('url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'worker', 'index.js')).href).then(m => m.default);
const fakeKV = require('./kv.js');
const url = 'https://example.test/branding';

test('worker returns {} before anything is saved, then what was saved', async () => {
  const worker = await load();
  const env = { SETTINGS: fakeKV() };
  let res = await worker.fetch(new Request(url), env);
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(await res.json(), {});
  assert.strictEqual(res.headers.get('Access-Control-Allow-Origin'), '*');
  res = await worker.fetch(new Request(url, { method: 'PUT', body: JSON.stringify({ barColor: '#123456' }) }), env);
  assert.strictEqual(res.status, 204);
  res = await worker.fetch(new Request(url), env);
  assert.deepStrictEqual(await res.json(), { barColor: '#123456' });
});

test('worker rejects bad bodies and unknown paths', async () => {
  const worker = await load();
  const env = { SETTINGS: fakeKV() };
  const put = body => worker.fetch(new Request(url, { method: 'PUT', body }), env);
  assert.strictEqual((await put('nope')).status, 400);
  assert.strictEqual((await put('[1,2]')).status, 400);
  assert.strictEqual((await put('x'.repeat(4 * 1024 * 1024 + 1))).status, 413);
  assert.strictEqual((await worker.fetch(new Request('https://example.test/other'), env)).status, 404);
  assert.deepStrictEqual(await (await worker.fetch(new Request(url), env)).json(), {});
});

const refs = 'https://example.test/references';
const post = (worker, env, body) => worker.fetch(new Request(refs, { method: 'POST', body: JSON.stringify(body) }), env);
const names = async (worker, env) => (await (await worker.fetch(new Request(refs), env)).json()).map(r => r.name);

test('worker adds, lists and removes reference files', async () => {
  const worker = await load();
  const env = { SETTINGS: fakeKV() };
  assert.deepStrictEqual(await names(worker, env), []);
  let res = await post(worker, env, { name: 'notes.pdf', kind: 'pdf', mediaType: 'application/pdf', data: 'JVBERi0=' });
  assert.strictEqual(res.status, 201);
  const added = await res.json();
  assert.deepStrictEqual(Object.keys(added).sort(), ['id', 'kind', 'name', 'size']);
  // a second upload straight after the first: KV allows one write a second to a key
  res = await post(worker, env, { name: 'steps.txt', kind: 'text', mediaType: 'text/plain', data: 'Complete the square.' });
  assert.strictEqual(res.status, 201);
  const listed = await (await worker.fetch(new Request(refs), env)).json();
  assert.deepStrictEqual(listed.map(r => r.name), ['notes.pdf', 'steps.txt'], 'listed in upload order');
  assert.strictEqual(listed[0].data, undefined, 'the list leaves out file contents');
  res = await worker.fetch(new Request(refs + '/' + added.id, { method: 'DELETE' }), env);
  assert.strictEqual(res.status, 204);
  assert.deepStrictEqual(await names(worker, env), ['steps.txt']);
});

test('worker rejects bad reference files', async () => {
  const worker = await load();
  const env = { SETTINGS: fakeKV() };
  assert.strictEqual((await post(worker, env, { name: 'a', kind: 'video', mediaType: 'video/mp4', data: 'x' })).status, 400);
  assert.strictEqual((await post(worker, env, { name: 'a.png', kind: 'image', mediaType: 'image/bmp', data: 'x' })).status, 400);
  assert.strictEqual((await post(worker, env, { name: 'a.txt', kind: 'text', mediaType: 'text/plain', data: '' })).status, 400);
  assert.strictEqual((await post(worker, env, { name: 'a.txt', kind: 'text', mediaType: 'text/plain', data: ' \n ' })).status, 400);
  assert.deepStrictEqual(await names(worker, env), []);
});

test('worker caps all reference files together at 15 MB, counted in bytes', async () => {
  const worker = await load();
  const env = { SETTINGS: fakeKV() };
  const six = 'x'.repeat(6 * 1000 * 1000);
  // two files that the old 5 MB cap turned away
  assert.strictEqual((await post(worker, env, { name: 'a.pdf', kind: 'pdf', mediaType: 'application/pdf', data: six })).status, 201);
  assert.strictEqual((await post(worker, env, { name: 'b.pdf', kind: 'pdf', mediaType: 'application/pdf', data: six })).status, 201);
  let res = await post(worker, env, { name: 'c.pdf', kind: 'pdf', mediaType: 'application/pdf', data: six });
  assert.strictEqual(res.status, 413);
  assert.match(await res.text(), /full \(15 MB in all\)/i);
  // 1.2 million characters fit in the 3 MB left, but 3.6 million bytes in UTF-8 do not
  res = await post(worker, env, { name: 'd.txt', kind: 'text', mediaType: 'text/plain', data: '中'.repeat(1.2 * 1000 * 1000) });
  assert.strictEqual(res.status, 413);
  assert.deepStrictEqual(await names(worker, env), ['a.pdf', 'b.pdf']);
});

test('a store that fails leaves the saved files alone and says so', async () => {
  const worker = await load();
  const kv = fakeKV();
  const env = { SETTINGS: kv };
  await post(worker, env, { name: 'keep.txt', kind: 'text', mediaType: 'text/plain', data: 'Keep me.' });
  const list = kv.list;
  kv.list = async () => { throw new Error('KV down'); };
  const res = await post(worker, env, { name: 'new.txt', kind: 'text', mediaType: 'text/plain', data: 'New.' });
  assert.strictEqual(res.status, 500);
  assert.strictEqual(res.headers.get('Access-Control-Allow-Origin'), '*');
  kv.list = list;
  assert.deepStrictEqual(await names(worker, env), ['keep.txt']);
});

const presets = 'https://example.test/presets';
const savePreset = (worker, env, body) => worker.fetch(new Request(presets, { method: 'POST', body: JSON.stringify(body) }), env);
const presetNames = async (worker, env) => (await (await worker.fetch(new Request(presets), env)).json()).map(p => p.name);

test('worker saves, lists, returns and deletes appearance presets', async () => {
  const worker = await load();
  const env = { SETTINGS: fakeKV() };
  assert.deepStrictEqual(await presetNames(worker, env), []);
  let res = await savePreset(worker, env, { name: ' Red ', settings: { barColor: '#ff0000', logo: 'data:image/png;base64,AAA' } });
  assert.strictEqual(res.status, 201);
  const red = await res.json();
  assert.deepStrictEqual(red, { id: red.id, name: 'Red' });
  res = await savePreset(worker, env, { name: 'Blue', settings: { barColor: '#0000ff' } });
  assert.strictEqual(res.status, 201);
  const listed = await (await worker.fetch(new Request(presets), env)).json();
  assert.deepStrictEqual(listed.map(p => p.name), ['Red', 'Blue'], 'listed in the order saved');
  assert.strictEqual(listed[0].settings, undefined, 'the list leaves out the settings');
  res = await worker.fetch(new Request(presets + '/' + red.id), env);
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(await res.json(), { barColor: '#ff0000', logo: 'data:image/png;base64,AAA' });
  res = await worker.fetch(new Request(presets + '/' + red.id, { method: 'DELETE' }), env);
  assert.strictEqual(res.status, 204);
  assert.deepStrictEqual(await presetNames(worker, env), ['Blue']);
  assert.strictEqual((await worker.fetch(new Request(presets + '/' + red.id), env)).status, 404);
});

test('worker rejects presets without a name or settings, or too large', async () => {
  const worker = await load();
  const env = { SETTINGS: fakeKV() };
  assert.strictEqual((await savePreset(worker, env, { name: '  ', settings: {} })).status, 400);
  assert.strictEqual((await savePreset(worker, env, { name: 'A', settings: [1] })).status, 400);
  assert.strictEqual((await savePreset(worker, env, { name: 'A' })).status, 400);
  const big = await worker.fetch(new Request(presets, { method: 'POST', body: 'x'.repeat(4 * 1024 * 1024 + 1) }), env);
  assert.strictEqual(big.status, 413);
  assert.deepStrictEqual(await presetNames(worker, env), []);
});
