// ===== Arayüz: HUD, butonlar, dükkan, defter, yakalama kartı =====
const cv = document.getElementById('c'), g = cv.getContext('2d');
const UPG_ICON = {olta:'🎣', yem:'🥯', kova:'🪣', kapak:'🛡️', sapan:'🪃', fener:'🏮', zipkin:'🔱', tezgah:'🥪', selfie:'📸', kira:'🧳'};
const BTN = [
  {id:'sell', x:20,  y:548, w:150, h:40, label:'💰 Sat (S)'},
  {id:'shop', x:180, y:548, w:150, h:40, label:'🛒 Dükkan (D)'},
  {id:'book', x:340, y:548, w:150, h:40, label:'📖 Defter (B)'}];
const PANEL = {x:150, y:60, w:660, h:480};
const CLOSE = {x:PANEL.x + PANEL.w - 46, y:PANEL.y + 12, w:34, h:34};
const SHOP_ROW = i => ({x:PANEL.x + 20 + (i % 2) * 315, y:PANEL.y + 70 + Math.floor(i / 2) * 78, w:305, h:70});
const inR = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

// ----- Çizim yardımcıları -----
function text(s, x, y, size, col = '#fff', align = 'left', weight = '700') {
  g.font = `${weight} ${size}px system-ui, sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y);
}
function textS(s, x, y, size, col = '#fff', align = 'left', weight = '700') {
  g.font = `${weight} ${size}px system-ui, sans-serif`; g.textAlign = align; g.textBaseline = 'middle';
  g.lineWidth = Math.max(3, size / 6); g.strokeStyle = '#0009'; g.lineJoin = 'round'; g.strokeText(s, x, y);
  g.fillStyle = col; g.fillText(s, x, y); g.lineWidth = 1;
}
function emoji(e, x, y, size) { g.font = `${size}px ${EMOJI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(e, x, y); }
function rrect(x, y, w, h, r, fill, stroke) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); g.lineWidth = 1; }
}
function bar(x, y, w, h, k, col, label) {
  rrect(x, y, w, h, h / 2, '#0008');
  if (k > 0) rrect(x + 2, y + 2, Math.max(h - 4, (w - 4) * Math.min(1, k)), h - 4, (h - 4) / 2, col);
  if (label) textS(label, x + w / 2, y + h / 2, 12, '#fff', 'center');
}

// ----- HUD -----
function drawMoney() {
  rrect(12, 12, 220, 46, 12, '#0d1b2acc');
  emoji('💰', 36, 34, 24);
  g.save(); const s = FX.scoreScale(); g.translate(60, 34); g.scale(s, s);
  textS(`${fmt(S.money)} ₺`, 0, 0, 24, '#ffd166', 'left', '900'); g.restore();
  const r = rentRate();
  textS(`🪣 ${S.bucket.length}/${cap()} · ${fmt(bucketValue())} ₺${r ? ` · +${r.toFixed(1)}/sn` : ''}`, 16, 74, 13, '#e0e1dd', 'left', '600');
}

function drawClock() {
  const ph = dayPhase(), x = W - 170;
  rrect(x, 12, 158, 46, 12, '#0d1b2acc');
  emoji(ph.e, x + 26, 35, 24);
  text(ph.n, x + 48, 27, 16, '#fff');
  bar(x + 48, 40, 98, 9, (S.dayT * 4) % 1, '#ffd166');
}

function drawQuest() {
  const q = S.quest; if (!q) return;
  const sp = speciesById(q.id), have = Math.min(q.count, questHave()), done = have >= q.count, x = W - 250, y = 68;
  rrect(x, y, 238, 62, 12, done ? '#1b4332dd' : '#0d1b2acc', done ? '#8f8' : null);
  text('📋 Lokanta siparişi', x + 12, y + 14, 12, '#adb5bd', 'left', '600');
  drawFish(sp, x + 34, y + 40, .75, 0);
  text(`${sp.n}  ${have}/${q.count}`, x + 66, y + 34, 15, '#fff');
  text(done ? 'Satınca ödül!' : `Ödül +${q.reward} ₺`, x + 66, y + 50, 12, done ? '#8f8' : '#ffd166', 'left', '600');
}

function drawButtons() {
  BTN.forEach(b => {
    const on = panel === b.id;
    rrect(b.x, b.y, b.w, b.h, 10, on ? '#e9c46a' : '#1d3557ee', '#ffffff40');
    textS(b.label, b.x + b.w / 2, b.y + b.h / 2, 15, on ? '#1d3557' : '#fff', 'center');
  });
}

function drawFishingUI() {
  if (mode === 'charge') {
    bar(PX - 60, DECK - 150, 140, 16, power, power > .85 ? '#e63946' : '#f4a261', 'Güç');
  } else if (mode === 'reel') {
    const x = 520, y = 470;
    rrect(x - 10, y - 30, 300, 80, 12, '#0d1b2acc');
    text(fish.monster ? '⚠️ Dev bir şey vurdu!' : 'Sar! (basılı tut)', x, y - 14, 14, fish.monster ? '#ff8a80' : '#fff');
    bar(x, y, 280, 16, tension, tension > .75 ? '#e63946' : '#f4a261', 'Gerginlik');
    bar(x, y + 22, 280, 16, prog, '#52b788', 'Mesafe');
    if (warnT > 0 || burst > 0) textS(burst > 0 ? 'ÇEKİYOR! Bırak!' : 'Çekecek…', bob.x, bob.y - 40, 22, burst > 0 ? '#ff4d4d' : '#ffe066', 'center', '900');
  }
}

function drawHint() {
  const h = {idle:'Basılı tut → bırak: olta at · Martılara tıkla', charge:'Bırak ve at!', wait:'Bekle…', bite:'ŞİMDİ tıkla!', cast:''}[mode];
  if (h && !panel) textS(h, W - 20, H - 30, 14, '#fff', 'right', '600');
}

// ----- Yakalama kartı -----
function drawCatchCard() {
  const c = catchCard; if (!c) return;
  const a = Math.max(0, Math.min(1, c.life * 3, (2.4 - c.life) * 6)), x = W / 2, y = 190;
  g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(.85 + .15 * a, .85 + .15 * a);
  rrect(-170, -80, 340, 160, 18, '#fdf6e3', c.isNew ? '#e9c46a' : '#cbb994');
  drawFish(c.f, 0, -28, c.f.monster ? 1.6 : 2, 0);
  text(c.f.n, 0, 22, 22, '#1d3557', 'center', '900');
  text(`${fmtKg(c.kg)}  ·  ${c.v} ₺`, 0, 48, 16, '#6c584c', 'center', '700');
  if (c.isNew) { rrect(-160, -72, 76, 24, 12, '#e76f51'); text('YENİ!', -122, -60, 13, '#fff', 'center', '900'); }
  else if (c.record) { rrect(-160, -72, 84, 24, 12, '#2a9d8f'); text('REKOR!', -118, -60, 13, '#fff', 'center', '900'); }
  if (c.full) text('Kova dolu, balığı geri attın!', 0, 68, 12, '#e63946', 'center', '700');
  else if (c.bonus) text(`Defter bonusu +${c.bonus} ₺`, 0, 68, 12, '#2a9d8f', 'center', '700');
  g.restore();
}

// ----- Paneller -----
function panelFrame(title) {
  g.fillStyle = '#0008'; g.fillRect(0, 0, W, H);
  rrect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 20, '#fdf6e3', '#cbb994');
  text(title, PANEL.x + 24, PANEL.y + 32, 24, '#1d3557', 'left', '900');
  rrect(CLOSE.x, CLOSE.y, CLOSE.w, CLOSE.h, 10, '#e63946'); text('✕', CLOSE.x + 17, CLOSE.y + 18, 18, '#fff', 'center', '900');
}

function drawShop() {
  panelFrame(`🛒 Olta Dükkanı   ${fmt(S.money)} ₺`);
  UPG.forEach((u, i) => {
    const r = SHOP_ROW(i), l = lv(u.id), maxed = l >= u.max, c = cost(u), afford = S.money >= c;
    rrect(r.x, r.y, r.w, r.h, 12, maxed ? '#e9f5db' : afford ? '#fff' : '#efe7da', '#d6ccc2');
    emoji(UPG_ICON[u.id] || '⭐', r.x + 30, r.y + 35, 28);
    text(u.n, r.x + 56, r.y + 18, 15, '#1d3557', 'left', '800');
    text(u.desc, r.x + 56, r.y + 38, 11, '#6c584c', 'left', '500');
    for (let k = 0; k < u.max; k++) rrect(r.x + 56 + k * 14, r.y + 52, 10, 8, 3, k < l ? '#2a9d8f' : '#d6ccc2');
    text(maxed ? 'TAM' : `${fmt(c)} ₺`, r.x + r.w - 12, r.y + 56, 14, maxed ? '#2a9d8f' : afford ? '#e76f51' : '#a8a29e', 'right', '900');
  });
}

function drawBook() {
  panelFrame(`📖 Balık Defteri   ${speciesCaught()}/${ALL_SPECIES.length}`);
  ALL_SPECIES.forEach((sp, i) => {
    const x = PANEL.x + 24 + (i % 3) * 206, y = PANEL.y + 66 + Math.floor(i / 3) * 134, e = S.book[sp.id];
    rrect(x, y, 196, 124, 14, e ? '#fff' : '#e7e0d4', '#d6ccc2');
    g.save(); if (!e) g.filter = 'brightness(0) opacity(.35)';
    drawFish(sp, x + 98, y + 44, sp.monster ? 1 : 1.4, 0); g.restore();
    text(e ? sp.n : '???', x + 98, y + 88, 15, '#1d3557', 'center', '800');
    text(e ? `${e.count} adet · en iyi ${fmtKg(e.best)}` : sp.monster ? 'Derinlerde bir şey var…' : 'Henüz tutulmadı', x + 98, y + 108, 11, '#6c584c', 'center', '600');
  });
}

// ----- Ana çizim -----
function draw() {
  const [ox, oy] = FX.offset();
  g.save(); g.translate(ox, oy);
  drawScene();
  FX.draw(g);
  g.restore();
  drawMoney(); drawClock(); drawQuest(); drawFishingUI(); drawButtons(); drawHint();
  msgs.forEach(m => { g.globalAlpha = Math.min(1, m.life * 2); textS(m.txt, m.x, m.y, 18, m.c, 'center', '800'); g.globalAlpha = 1; });
  drawCatchCard();
  if (panel === 'shop') drawShop();
  else if (panel === 'book') drawBook();
}

// Arayüz tıklaması: işlendiyse true
function hitUI(p) {
  if (panel) {
    if (inR(p, CLOSE) || !inR(p, PANEL)) { panel = null; Sfx.play('click'); return true; }
    if (panel === 'shop') UPG.forEach((u, i) => { if (inR(p, SHOP_ROW(i))) buy(u); });
    return true;
  }
  const b = BTN.find(r => inR(p, r));
  if (!b) return false;
  if (b.id === 'sell') sell(); else { panel = b.id; Sfx.play('click'); }
  return true;
}
