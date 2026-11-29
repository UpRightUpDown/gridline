/* Appearance presets: named copies of the Appearance panel's settings, saved in the
 * gridline-settings worker so every device sees the same list. Works in the browser
 * (window.GPresets) and in Node. */
(function (root) {
  'use strict';
  const { call } = typeof module !== 'undefined' && module.exports ? require('./references.js') : root.GRefs;
  const URL = 'https://gridline-settings.uprightupdown.workers.dev/presets';
  const at = id => URL + '/' + encodeURIComponent(id);

  const list = async fetchImpl => (await call(URL, { cache: 'no-store' }, fetchImpl)).json();
  const save = async (name, settings, fetchImpl) => (await call(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, settings }) }, fetchImpl)).json();
  const get = async (id, fetchImpl) => (await call(at(id), { cache: 'no-store' }, fetchImpl)).json();
  const remove = async (id, fetchImpl) => { await call(at(id), { method: 'DELETE' }, fetchImpl); };

  const api = { URL, list, save, get, remove };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GPresets = api;
})(typeof window !== 'undefined' ? window : globalThis);
