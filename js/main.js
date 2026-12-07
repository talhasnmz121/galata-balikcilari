// ===== Giriş ve ana döngü =====
const MAX_DT = .05;

function canvasPoint(e) {
  const r = cv.getBoundingClientRect();
  return {x:(e.clientX - r.left) * W / r.width, y:(e.clientY - r.top) * H / r.height};
}

// p: tıklanan nokta (klavyede null)
function press(p) {
  Sfx.unlock();
  if (p && hitUI(p)) return;
  if (panel) return;
  const gl = p && gullAt(p);
  if (gl) return shoo(gl, true);
  holding = true;
  action();
}

function release() {
  holding = false;
  if (mode === 'charge') startCast();
}

cv.addEventListener('pointerdown', e => { e.preventDefault(); press(canvasPoint(e)); });
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);
cv.addEventListener('contextmenu', e => e.preventDefault());

const KEYS = {
  KeyS: () => sell(),
  KeyD: () => { panel = panel === 'shop' ? null : 'shop'; Sfx.play('click'); },
  KeyB: () => { panel = panel === 'book' ? null : 'book'; Sfx.play('click'); },
  KeyF: () => { const gl = nearestGull(); if (gl) shoo(gl, true); },
  Escape: () => { panel = null; },
  KeyM: () => { const m = Sfx.toggle(); say(m ? '🔇 Ses kapalı' : '🔊 Ses açık'); }};

window.addEventListener('keydown', e => {
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat && !holding) press(null); return; }
  const fn = KEYS[e.code];
  if (fn && !e.repeat) { Sfx.unlock(); fn(); }
});
window.addEventListener('keyup', e => { if (e.code === 'Space') release(); });
window.addEventListener('beforeunload', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

// ----- Başlat -----
S = load();
const awayGain = applyOffline();
if (awayGain > 0) say(`Yokken turistler olta kiraladı: +${fmt(awayGain)} ₺`, W / 2, 340, '#ffd166');

let last = performance.now(), crashed = false;
function frame(now) {
  const dt = Math.min(MAX_DT, Math.max(0, (now - last) / 1000)); last = now;
  try {
    update(dt); FX.update(dt); draw();
  } catch (err) {
    if (!crashed) { crashed = true; console.error('Oyun döngüsü hatası', err); }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
