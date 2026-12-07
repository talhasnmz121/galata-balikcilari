// ===== Parçacık efektleri, ekran sarsıntısı ve skor zıplaması =====
const FX = (() => {
  const SCORE_TARGET = {x:60, y:34};
  const SPARK_COLS = ['#ffd166', '#ff9f1c', '#fff3b0', '#7bd389'];
  let parts = [], shakeT = 0, shakeA = 0, bumpT = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);

  function sparkle(x, y) {
    const add = Array.from({length:14}, () => {
      const a = rnd(0, Math.PI * 2), s = rnd(60, 200);
      return {k:'star', x, y, vx:Math.cos(a) * s, vy:Math.sin(a) * s - 60, life:.7, max:.7, size:rnd(2.5, 5), col:SPARK_COLS[Math.floor(rnd(0, 4))]};
    });
    parts = [...parts, ...add];
  }
  function coins(x, y, n) {
    const add = Array.from({length:n}, (_, i) => ({k:'coin', x:x + rnd(-15, 15), y, vx:rnd(-120, 120), vy:rnd(-260, -160), life:1.3 + i * .04, max:1.3 + i * .04, size:7}));
    parts = [...parts, ...add];
  }
  const smoke = (x, y) => { parts = [...parts, {k:'smoke', x:x + rnd(-6, 6), y, vx:rnd(-12, 12), vy:rnd(-45, -25), life:1.5, max:1.5, size:rnd(5, 8)}]; };
  const steam = (x, y) => { parts = [...parts, {k:'steam', x:x + rnd(-8, 8), y, vx:rnd(-6, 6), vy:rnd(-35, -20), life:1.1, max:1.1, size:rnd(3, 5)}]; };
  function splash(x, y, n = 12) {
    const add = Array.from({length:n}, () => ({k:'drop', x:x + rnd(-6, 6), y, vx:rnd(-90, 90), vy:rnd(-220, -90), life:.8, max:.8, size:rnd(2, 4)}));
    parts = [...parts, ...add];
  }
  const shake = a => { shakeA = Math.max(shakeA, a); shakeT = .3; };
  const bump = () => { bumpT = .3; };

  function step(p, dt) {
    const age = p.max - p.life;
    if (p.k === 'coin' && age > .35) {           // önce zıpla, sonra kasaya uç
      const k = Math.min(1, dt * 7);
      return {...p, x:p.x + (SCORE_TARGET.x - p.x) * k, y:p.y + (SCORE_TARGET.y - p.y) * k, life:Math.hypot(SCORE_TARGET.x - p.x, SCORE_TARGET.y - p.y) < 12 ? 0 : p.life - dt};
    }
    const grav = p.k === 'star' || p.k === 'coin' || p.k === 'drop' ? 420 : 0;
    return {...p, x:p.x + p.vx * dt, y:p.y + p.vy * dt, vy:p.vy + grav * dt, life:p.life - dt};
  }

  function update(dt) {
    parts = parts.map(p => step(p, dt)).filter(p => p.life > 0);
    if (parts.length > 400) parts = parts.slice(-400);
    shakeT = Math.max(0, shakeT - dt); bumpT = Math.max(0, bumpT - dt);
    if (!shakeT) shakeA = 0;
  }

  function draw(g) {
    for (const p of parts) {
      const t = p.life / p.max;
      g.globalAlpha = Math.max(0, Math.min(1, t * 1.5));
      if (p.k === 'drop') { g.fillStyle = '#d6f0ff'; g.beginPath(); g.arc(p.x, p.y, p.size, 0, 7); g.fill(); }
      else if (p.k === 'star') { g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.size * t + .5, 0, 7); g.fill(); }
      else if (p.k === 'coin') {
        g.fillStyle = '#f5b700'; g.beginPath(); g.ellipse(p.x, p.y, p.size, p.size * (.6 + .4 * Math.abs(Math.sin(p.life * 12))), 0, 0, 7); g.fill();
        g.strokeStyle = '#a77a00'; g.lineWidth = 1.5; g.stroke(); g.lineWidth = 1;
      } else {
        const grow = p.size * (1 + (1 - t) * 2.2);
        g.globalAlpha *= p.k === 'smoke' ? .55 : .35;
        g.fillStyle = p.k === 'smoke' ? '#3a3a3a' : '#ffffff';
        g.beginPath(); g.arc(p.x, p.y, grow, 0, 7); g.fill();
      }
    }
    g.globalAlpha = 1;
  }

  const offset = () => shakeT > 0 ? [rnd(-1, 1) * shakeA * shakeT / .3, rnd(-1, 1) * shakeA * shakeT / .3] : [0, 0];
  const scoreScale = () => 1 + bumpT * 1.1;
  const clear = () => { parts = []; shakeT = 0; bumpT = 0; };

  return {sparkle, coins, smoke, steam, splash, shake, bump, update, draw, offset, scoreScale, clear};
})();
