const test = require('node:test');
const assert = require('node:assert');
const P = require('../js/presets.js');

const fakeFetch = (status, body) => {
  const calls = [];
  const fn = async (url, opts) => { calls.push({ url, opts }); return { ok: status < 400, status, json: async () => body, text: async () => String(body) }; };
  fn.calls = calls;
  return fn;
};

test('list, save, get and remove talk to the settings worker', async () => {
  let f = fakeFetch(200, [{ id: 'a', name: 'Red' }]);
  assert.deepStrictEqual(await P.list(f), [{ id: 'a', name: 'Red' }]);
  assert.strictEqual(f.calls[0].url, P.URL);

  f = fakeFetch(201, { id: 'b', name: 'Blue' });
  assert.deepStrictEqual(await P.save('Blue', { barColor: '#0000ff' }, f), { id: 'b', name: 'Blue' });
  assert.strictEqual(f.calls[0].opts.method, 'POST');
  assert.deepStrictEqual(JSON.parse(f.calls[0].opts.body), { name: 'Blue', settings: { barColor: '#0000ff' } });

  f = fakeFetch(200, { barColor: '#0000ff' });
  assert.deepStrictEqual(await P.get('b', f), { barColor: '#0000ff' });
  assert.strictEqual(f.calls[0].url, P.URL + '/b');

  f = fakeFetch(204, '');
  await P.remove('b', f);
  assert.strictEqual(f.calls[0].url, P.URL + '/b');
  assert.strictEqual(f.calls[0].opts.method, 'DELETE');
});

test('a refusal or no connection comes back as a message a person can read', async () => {
  await assert.rejects(P.get('gone', fakeFetch(404, 'That preset was deleted.')), /That preset was deleted\./);
  await assert.rejects(P.list(async () => { throw new TypeError('Failed to fetch'); }), /Could not reach the settings store/);
});
