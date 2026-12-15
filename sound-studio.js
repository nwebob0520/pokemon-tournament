/* Retro Web Audio sound effects + real Pokémon cries. Everything fails silently if audio is unavailable. */
(function () {
  let ctx = null;
  const S = {};

  function init() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) ctx = new C();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, type, dur, delay = 0, vol = 0.08) {
    try {
      const c = init();
      if (!c) return;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      const t0 = c.currentTime + delay;
      o.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur);
    } catch (e) {}
  }

  S.play = function (effect, enabled = true) {
    if (!enabled) return;
    if (effect === 'click') tone(900, 'sine', 0.06, 0, 0.06);
    else if (effect === 'dex') { tone(1200, 'triangle', 0.05, 0, 0.06); tone(1600, 'triangle', 0.08, 0.05, 0.06); }
    else if (effect === 'heal') {
      tone(587.33, 'triangle', 0.14, 0, 0.1); tone(587.33, 'triangle', 0.14, 0.16, 0.1); tone(587.33, 'triangle', 0.14, 0.32, 0.1);
      tone(493.88, 'triangle', 0.18, 0.48, 0.1); tone(783.99, 'triangle', 0.45, 0.68, 0.12);
    } else if (effect === 'score') { tone(523.25, 'square', 0.08, 0, 0.05); tone(659.25, 'square', 0.16, 0.08, 0.06); }
    else if (effect === 'shiny') {
      tone(1046.5, 'sine', 0.09, 0, 0.08); tone(1318.5, 'sine', 0.09, 0.08, 0.08);
      tone(1567.98, 'sine', 0.09, 0.16, 0.08); tone(2093, 'sine', 0.35, 0.24, 0.1);
    } else if (effect === 'fanfare') {
      const notes = [523.25, 523.25, 523.25, 523.25, 415.3, 466.16, 523.25, 466.16, 523.25];
      const times = [0, 0.13, 0.26, 0.39, 0.55, 0.75, 0.95, 1.12, 1.25];
      const durs = [0.1, 0.1, 0.1, 0.14, 0.18, 0.18, 0.14, 0.12, 0.65];
      notes.forEach((n, i) => tone(n, 'square', durs[i], times[i], 0.07));
    } else if (effect === 'timerWarn') { tone(880, 'sine', 0.2, 0, 0.12); tone(660, 'sine', 0.3, 0.25, 0.12); }
    else if (effect === 'timeUp') { [880, 660, 880, 660].forEach((f, i) => tone(f, 'sine', 0.4, i * 0.35, 0.18)); }
  };

  S.playCry = function (pokemonId, enabled = true) {
    if (!enabled || !pokemonId) return;
    try {
      const a = new Audio(`https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${pokemonId}.ogg`);
      a.volume = 0.35;
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) {}
  };

  window.SoundStudio = S;
})();
