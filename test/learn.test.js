const test = require('node:test');
const assert = require('node:assert');
const L = require('../js/learn.js');

const g = 9.8;
// a repeatable stand-in for Math.random
function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
}
const close = (a, b) => Math.abs(a - b) <= 0.01 * Math.abs(b);
const byKind = (kind, seed = 1) => {
  const rand = seeded(seed);
  for (let i = 0; i < 500; i++) { const p = L.problem(rand); if (p.kind === kind) return p; }
  throw new Error('never made a ' + kind + ' problem');
};

test('every problem has a question, an answer and worked steps that use its numbers', () => {
  const rand = seeded(7);
  for (let i = 0; i < 60; i++) {
    const p = L.problem(rand);
    assert.ok(p.title && p.text && p.answer, p.kind);
    assert.ok(p.steps.length >= 2, p.kind);
    for (const v of Object.values(p.given)) assert.ok(p.text.includes(String(v)), p.kind + ' text shows ' + v);
    assert.ok(Number.isFinite(p.value), p.kind);
    assert.ok(p.answer.includes(L.fmt(p.value)), p.kind + ' answer shows the value');
  }
});

test('the generator covers every kind of rotation problem', () => {
  const rand = seeded(3);
  const seen = new Set();
  for (let i = 0; i < 300; i++) seen.add(L.problem(rand).kind);
  assert.deepStrictEqual([...seen].sort(), [...L.KINDS].sort());
});

test('rolling: the speed at the bottom puts all of mgh into kinetic energy', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const p = byKind('rolling', seed);
    const { h } = p.given, v = p.value, beta = { 'solid sphere': 0.4, 'solid cylinder': 0.5, 'thin hoop': 1 }[p.shape];
    // per unit mass: g h = v²/2 + (β m r²)(v/r)²/2 / m
    assert.ok(close(0.5 * v * v * (1 + beta), g * h), p.text);
  }
});

test('pulley: the hanging mass and the disk agree on the string tension', () => {
  const p = byKind('pulley');
  const { m, M, R } = p.given, a = p.value;
  const T = m * (g - a);                         // Newton on the block
  assert.ok(close(T * R, 0.5 * M * R * R * (a / R)), p.text); // torque on the pulley gives the same a
});

test('torque: the angular speed matches the angular impulse', () => {
  const p = byKind('torque');
  const { tau, M, R, t } = p.given;
  assert.ok(close(0.5 * M * R * R * p.value, tau * t), p.text);
});

test('turntable: angular momentum is the same before and after', () => {
  const p = byKind('turntable');
  const { I, w, m, r } = p.given;
  assert.ok(close((I + m * r * r) * p.value, I * w), p.text);
});

test('rod: the angular speed at the bottom matches the drop of its centre', () => {
  const p = byKind('rod');
  const { M, L: len } = p.given;
  assert.ok(close(0.5 * (M * len * len / 3) * p.value ** 2, M * g * len / 2), p.text);
});

test('kinematics: the revolutions count matches the average angular speed', () => {
  const p = byKind('kinematics');
  const { w0, alpha, t } = p.given;
  const wEnd = w0 + alpha * t;
  assert.ok(close(p.value * 2 * Math.PI, (w0 + wEnd) / 2 * t), p.text);
});

test('fmt rounds to three significant figures', () => {
  assert.strictEqual(L.fmt(3.14159), '3.14');
  assert.strictEqual(L.fmt(0.012345), '0.0123');
  assert.strictEqual(L.fmt(20), '20.0');
});

// the last worked step's arithmetic, done with the numbers it shows, gives the answer it shows
test('worked steps show exact in-between numbers, so their arithmetic gives the answer', () => {
  for (const kind of ['torque', 'turntable', 'kinematics']) {
    for (let seed = 1; seed <= 40; seed++) {
      const p = byKind(kind, seed);
      const last = p.steps[p.steps.length - 1];
      const before = last.slice(0, last.indexOf('≈'));
      const expr = before.slice(before.lastIndexOf('=') + 1).replace(/·/g, '*').replace(/2π/g, '(2 * Math.PI)');
      const shown = Number(eval(expr));
      assert.strictEqual(L.fmt(shown), L.fmt(p.value), kind + ': ' + last);
    }
  }
});

test('next draws again when it would repeat the problem it was given', () => {
  const p = L.problem(() => 0);
  let n = 0;
  const rand = () => (n++ < 3 ? 0 : 0.5); // the first draw is the same problem again
  const q = L.next(p, rand);
  assert.notStrictEqual(q.text, p.text);
});
