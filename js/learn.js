/* "Learn" button in the top bar. It opens a popup with a practice problem on rotation,
 * at the level of AP Physics C: Mechanics, built from a template with random numbers,
 * and a worked solution the student can reveal. g = 9.8 m/s². */
(function (root) {
  'use strict';

  const g = 9.8;
  const SHAPES = { 'solid sphere': ['2/5', 0.4], 'solid cylinder': ['1/2', 0.5], 'thin hoop': ['1', 1] };
  const KINDS = ['rolling', 'pulley', 'torque', 'turntable', 'rod', 'kinematics'];

  // three significant figures; every answer here is under 1000, so no exponent form
  const fmt = x => x.toPrecision(3);
  // an in-between value in full, so the shown arithmetic gives the shown answer
  const exact = x => String(+x.toFixed(6));

  const MAKERS = {
    rolling(pick) {
      const shape = pick(Object.keys(SHAPES)), [frac, beta] = SHAPES[shape];
      const h = pick([1.2, 1.5, 2, 2.5, 3, 4]);
      const v = Math.sqrt(2 * g * h / (1 + beta));
      return {
        shape, given: { h }, value: v, answer: 'v ≈ ' + fmt(v) + ' m/s',
        title: 'Rolling down a ramp',
        text: 'A ' + shape + ' starts from rest and rolls without slipping down a ramp, dropping a vertical height of ' + h + ' m. How fast is its centre moving when it reaches the bottom?',
        steps: [
          'For a ' + shape + ', I = (' + frac + ')mr².',
          'Rolling without slipping means ω = v/r, so the rotational energy is ½Iω² = ½(' + frac + ')mv².',
          'Energy is conserved: mgh = ½mv² + ½(' + frac + ')mv², so v = √(2gh / (1 + ' + frac + ')).',
          'v = √(2 · 9.8 · ' + h + ' / ' + (1 + beta) + ') ≈ ' + fmt(v) + ' m/s. The mass and radius cancel.'
        ]
      };
    },
    pulley(pick) {
      const m = pick([0.5, 1, 1.5, 2]), M = pick([2, 3, 4, 5]), R = pick([0.1, 0.15, 0.2, 0.25]);
      const a = m * g / (m + M / 2);
      return {
        given: { m, M, R }, value: a, answer: 'a ≈ ' + fmt(a) + ' m/s²',
        title: 'Block on a heavy pulley',
        text: 'A block of mass ' + m + ' kg hangs from a light string wrapped around a pulley. The pulley is a uniform disk of mass ' + M + ' kg and radius ' + R + ' m that turns without friction on its axle. The block is released from rest. What is its acceleration?',
        steps: [
          'Block: mg − T = ma.',
          'Pulley: TR = Iα, with I = ½MR² and α = a/R, so T = ½Ma.',
          'Add them: mg = (m + ½M)a, so a = mg / (m + ½M).',
          'a = ' + m + ' · 9.8 / (' + m + ' + ' + M / 2 + ') ≈ ' + fmt(a) + ' m/s². The radius cancels.'
        ]
      };
    },
    torque(pick) {
      const tau = pick([0.5, 1.2, 2, 3]), M = pick([2, 4, 5, 8]), R = pick([0.2, 0.3, 0.4, 0.5]), t = pick([2, 3, 4, 5]);
      const I = +(0.5 * M * R * R).toFixed(6), w = tau * t / I;
      return {
        given: { tau, M, R, t }, value: w, answer: 'ω ≈ ' + fmt(w) + ' rad/s',
        title: 'Spinning up a disk',
        text: 'A constant torque of ' + tau + ' N·m acts on a uniform solid disk of mass ' + M + ' kg and radius ' + R + ' m, which starts from rest and turns about its central axis. What is its angular speed after ' + t + ' s?',
        steps: [
          'I = ½MR² = ½ · ' + M + ' · ' + R + '² = ' + exact(I) + ' kg·m².',
          'α = τ / I = ' + tau + ' / ' + exact(I) + ' ≈ ' + fmt(tau / I) + ' rad/s².',
          'Starting from rest, ω = αt = τt / I = ' + tau + ' · ' + t + ' / ' + exact(I) + ' ≈ ' + fmt(w) + ' rad/s.'
        ]
      };
    },
    turntable(pick) {
      const I = pick([0.5, 0.8, 1.2, 2]), w = pick([2, 3, 4, 5]), m = pick([0.2, 0.3, 0.5]), r = pick([0.3, 0.4, 0.6]);
      const Iend = +(I + m * r * r).toFixed(6), w2 = I * w / Iend;
      return {
        given: { I, w, m, r }, value: w2, answer: 'ω ≈ ' + fmt(w2) + ' rad/s',
        title: 'Clay on a turntable',
        text: 'A turntable with moment of inertia ' + I + ' kg·m² spins freely at ' + w + ' rad/s. A ' + m + ' kg lump of clay is dropped straight down onto it and sticks ' + r + ' m from the axis. What is the new angular speed?',
        steps: [
          'No outside torque acts about the axis, so angular momentum is conserved: Iω = (I + mr²)ω′.',
          'The clay adds mr² = ' + m + ' · ' + r + '² = ' + exact(m * r * r) + ' kg·m², so the total is ' + exact(Iend) + ' kg·m².',
          'ω′ = ' + I + ' · ' + w + ' / ' + exact(Iend) + ' ≈ ' + fmt(w2) + ' rad/s.'
        ]
      };
    },
    rod(pick) {
      const M = pick([1, 2, 3]), L = pick([0.8, 1.2, 1.5, 2]);
      const w = Math.sqrt(3 * g / L);
      return {
        given: { M, L }, value: w, answer: 'ω ≈ ' + fmt(w) + ' rad/s',
        title: 'Swinging rod',
        text: 'A uniform rod of mass ' + M + ' kg and length ' + L + ' m is pivoted at one end. It is held horizontal and released from rest. What is its angular speed as it swings through the vertical?',
        steps: [
          'About the end, I = ⅓ML² (parallel axis: 1/12 ML² + M(L/2)²).',
          'The centre of mass drops L/2, so Mg(L/2) = ½(⅓ML²)ω².',
          'ω = √(3g / L) = √(3 · 9.8 / ' + L + ') ≈ ' + fmt(w) + ' rad/s. The mass cancels.'
        ]
      };
    },
    kinematics(pick) {
      const w0 = pick([2, 4, 5, 6]), alpha = pick([0.5, 1.5, 2, 3]), t = pick([3, 4, 5, 6]);
      const theta = w0 * t + 0.5 * alpha * t * t, revs = theta / (2 * Math.PI);
      return {
        given: { w0, alpha, t }, value: revs, answer: '≈ ' + fmt(revs) + ' revolutions',
        title: 'Speeding-up wheel',
        text: 'A wheel spinning at ' + w0 + ' rad/s speeds up with a constant angular acceleration of ' + alpha + ' rad/s² for ' + t + ' s. How many revolutions does it make in that time?',
        steps: [
          'θ = ω₀t + ½αt² = ' + w0 + ' · ' + t + ' + ½ · ' + alpha + ' · ' + t + '² = ' + exact(theta) + ' rad.',
          'One revolution is 2π rad, so θ / 2π = ' + exact(theta) + ' / 2π ≈ ' + fmt(revs) + ' revolutions.'
        ]
      };
    }
  };

  function problem(rand = Math.random) {
    const pick = list => list[Math.floor(rand() * list.length)];
    const kind = pick(KINDS);
    return Object.assign({ kind }, MAKERS[kind](pick));
  }

  // a problem whose question differs from the one on screen
  function next(prev, rand = Math.random) {
    let p;
    do p = problem(rand); while (prev && p.text === prev.text);
    return p;
  }

  const api = { problem, next, fmt, KINDS };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  const btn = document.getElementById('btn-learn');
  const dlg = document.getElementById('learn-dialog');
  const sol = dlg.querySelector('.ld-solution');
  const showBtn = dlg.querySelector('.ld-show');

  let current = null;
  function fill() {
    const p = current = next(current);
    dlg.querySelector('.ld-title').textContent = p.title;
    dlg.querySelector('.ld-text').textContent = p.text;
    sol.querySelector('ol').replaceChildren(...p.steps.map(s => { const li = document.createElement('li'); li.textContent = s; return li; }));
    sol.querySelector('.ld-answer').textContent = p.answer;
    sol.hidden = true;
    showBtn.hidden = false;
  }
  btn.addEventListener('click', () => { fill(); dlg.showModal(); showBtn.focus(); });
  showBtn.addEventListener('click', () => { sol.hidden = false; showBtn.hidden = true; dlg.querySelector('.ld-new').focus(); });
  dlg.querySelector('.ld-new').addEventListener('click', () => { fill(); showBtn.focus(); });
  dlg.querySelector('.dd-x').addEventListener('click', () => dlg.close());
})(typeof window !== 'undefined' ? window : globalThis);
