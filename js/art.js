// ===== Sanat: günün saatine göre sahne, balıkçı, balıklar, martılar =====
const BRIDGE_END = 380;
const SKY_KEYS = [            // her evrenin ortası (.125 + .25·i): sabah, öğle, akşam, gece
  {top:'#f6a6a0', bot:'#ffe0b5', sea1:'#4d8fb8', sea2:'#0f4c75', city:'#9c6b63', night:0},
  {top:'#4ea8de', bot:'#cfe8fc', sea1:'#2a7fb0', sea2:'#014f86', city:'#a8766c', night:0},
  {top:'#d1495b', bot:'#f8a65b', sea1:'#3d6a8a', sea2:'#1b3a57', city:'#7a4e55', night:.3},
  {top:'#0b132b', bot:'#28345a', sea1:'#16304a', sea2:'#06121f', city:'#2c2a3f', night:1}];
const srand = s => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ----- Renk yardımcıları -----
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lerpCol = (a, b, k) => { const A = hexRgb(a), B = hexRgb(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
function skyAt(d) {
  const pos = (((d - .125) % 1) + 1) % 1 * 4, i = Math.floor(pos) % 4, k = pos - Math.floor(pos);
  const a = SKY_KEYS[i], b = SKY_KEYS[(i + 1) % 4], mix = key => lerpCol(a[key], b[key], k);
  return {top:mix('top'), bot:mix('bot'), sea1:mix('sea1'), sea2:mix('sea2'), city:mix('city'), night:a.night + (b.night - a.night) * k};
}
const nightCol = (day, c) => lerpCol(day, '#2a2838', c.night);
const lit = c => `rgba(255,214,120,${c.night})`;

function ellipse(x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }

// ----- Gökyüzü, güneş, ay, yıldızlar -----
function drawSky(c) {
  const sky = g.createLinearGradient(0, 0, 0, SEA); sky.addColorStop(0, c.top); sky.addColorStop(1, c.bot);
  g.fillStyle = sky; g.fillRect(0, 0, W, SEA);
  if (c.night > .2) {
    g.fillStyle = '#fff';
    for (let i = 0; i < 60; i++) {
      g.globalAlpha = (c.night - .2) * (.4 + .6 * Math.abs(Math.sin(t * 1.5 + i)));
      g.fillRect(srand(i) * W, srand(i + 50) * (SEA - 120), 2, 2);
    }
    g.globalAlpha = 1;
  }
  const d = S.dayT;
  if (d < .62) {                                         // güneş: doğudan batıya
    const k = d / .62, x = 60 + k * 840, y = SEA - Math.sin(k * Math.PI) * 270;
    const glow = g.createRadialGradient(x, y, 10, x, y, 90); glow.addColorStop(0, '#fff6d5cc'); glow.addColorStop(1, '#fff6d500');
    g.fillStyle = glow; g.fillRect(x - 90, y - 90, 180, 180);
    ellipse(x, y, 26, 26, k > .75 || k < .15 ? '#ffb36b' : '#fff1b8');
  }
  if (d > .55 || d < .05) {                              // hilal ay
    const k = (((d - .55) % 1) + 1) % 1 / .5, x = 80 + k * 800, y = SEA - Math.sin(Math.min(1, k) * Math.PI) * 250;
    ellipse(x, y, 20, 20, '#f4f1de'); ellipse(x + 8, y - 4, 17, 17, c.top);
  }
}

// ----- Karşı kıyı ve Galata Kulesi -----
function drawCity(c) {
  g.fillStyle = lerpCol('#b8a4a0', '#1e2033', c.night);          // uzak tepeler
  g.beginPath(); g.moveTo(0, SEA); g.quadraticCurveTo(200, SEA - 70, 420, SEA - 30); g.lineTo(420, SEA); g.fill();
  g.fillStyle = c.city;
  g.beginPath(); g.moveTo(400, SEA); g.quadraticCurveTo(700, 190, 960, 230); g.lineTo(960, SEA); g.fill();
  for (let i = 0; i < 15; i++) {                                    // evler
    const hx = 450 + i * 34, hy = 255 - Math.sin(i) * 20 - (i > 6 ? 18 : 0) + (i > 11 ? 10 : 0);
    g.fillStyle = nightCol(i % 2 ? '#c99787' : '#b58474', c); g.fillRect(hx, hy, 28, SEA - hy);
    g.fillStyle = nightCol('#8c4f42', c); g.beginPath(); g.moveTo(hx - 3, hy); g.lineTo(hx + 14, hy - 10); g.lineTo(hx + 31, hy); g.fill();
    for (let wy = hy + 10; wy < SEA - 10; wy += 18) for (let wx = hx + 5; wx < hx + 24; wx += 11) {
      g.fillStyle = c.night > .3 && srand(hx * 3 + wy) > .45 ? lit(c) : '#00000030'; g.fillRect(wx, wy, 6, 8);
    }
  }
  const tx = 690, tw = 46;                                          // kule gövdesi
  g.fillStyle = lerpCol('#e0cba8', '#4a4458', c.night); g.fillRect(tx, 150, tw, SEA - 150);
  g.fillStyle = '#00000022'; g.fillRect(tx + tw * .62, 150, tw * .38, SEA - 150);
  g.fillStyle = lerpCol('#c4ab86', '#3a3548', c.night); g.fillRect(tx - 4, 146, tw + 8, 8); g.fillRect(tx - 6, 228, tw + 12, 5);
  g.fillStyle = c.night > .3 ? lit(c) : '#5a4545';
  for (let i = 0; i < 4; i++) g.fillRect(tx + 5 + i * 10, 160, 6, 14);
  for (let i = 0; i < 3; i++) g.fillRect(tx + 9 + i * 12, 196, 5, 10);
  g.fillStyle = lerpCol('#5a6b8c', '#1c2340', c.night); g.beginPath(); g.moveTo(tx - 6, 148); g.lineTo(tx + tw / 2, 88); g.lineTo(tx + tw + 6, 148); g.fill();
  g.fillStyle = '#c9a24a'; g.fillRect(tx + tw / 2 - 1, 78, 2, 12);
}

// ----- Vapur -----
function drawFerry(c) {
  if (!ferry) return;
  const x = ferry.x, y = SEA - 4;
  g.fillStyle = lerpCol('#f4f1ea', '#5d6275', c.night);
  g.beginPath(); g.moveTo(x - 110, y - 18); g.lineTo(x + 110, y - 18); g.lineTo(x + 96, y); g.lineTo(x - 96, y); g.closePath(); g.fill();
  g.fillStyle = '#1d3557'; g.fillRect(x - 100, y - 8, 200, 5);
  g.fillStyle = lerpCol('#ffffff', '#6a7089', c.night); g.fillRect(x - 60, y - 32, 120, 14);
  g.fillStyle = c.night > .3 ? '#ffd678' : '#2b4a6b';
  for (let i = 0; i < 9; i++) g.fillRect(x - 54 + i * 13, y - 28, 7, 6);
  g.fillStyle = '#f2c94c'; g.fillRect(x - 6, y - 50, 14, 18); g.fillStyle = '#222'; g.fillRect(x - 6, y - 52, 14, 4);
  if (Math.random() < .2) FX.smoke(x + 1, y - 54);
}

// ----- Deniz -----
function drawSea(c) {
  const sea = g.createLinearGradient(0, SEA, 0, H); sea.addColorStop(0, c.sea1); sea.addColorStop(1, c.sea2);
  g.fillStyle = sea; g.fillRect(0, SEA, W, H - SEA);
  g.strokeStyle = '#ffffff30';
  for (let i = 0; i < 8; i++) {
    g.beginPath();
    for (let x = 0; x <= W; x += 20) g.lineTo(x, SEA + 20 + i * 32 + Math.sin(x / 40 + t * 1.5 + i) * 3);
    g.stroke();
  }
  if (c.night > .3) {                                               // kıyı ışıklarının yansıması
    g.fillStyle = `rgba(255,214,120,${.25 * c.night})`;
    for (let i = 0; i < 30; i++) { const x = 450 + srand(i) * 480, y = SEA + 6 + srand(i + 9) * 60; g.fillRect(x + Math.sin(t * 2 + i) * 4, y, 14, 2); }
  }
}

// ----- Köprü ve diğer balıkçılar -----
function lamp(x, c) {
  g.fillStyle = '#2b2d42'; g.fillRect(x - 2, DECK - 70, 4, 70); g.fillRect(x - 10, DECK - 72, 20, 4);
  ellipse(x, DECK - 64, 6, 6, c.night > .3 ? '#ffe9a8' : '#d9d9d9');
  if (c.night <= .3) return;
  const gl = g.createRadialGradient(x, DECK - 64, 4, x, DECK - 64, 60);
  gl.addColorStop(0, `rgba(255,220,140,${.5 * c.night})`); gl.addColorStop(1, 'rgba(255,220,140,0)');
  g.fillStyle = gl; g.fillRect(x - 60, DECK - 124, 120, 120);
}

function silhouette(x, phase) {
  g.strokeStyle = '#1b1b24'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x, DECK); g.lineTo(x + 3, DECK - 30); g.lineTo(x + 6, DECK); g.moveTo(x + 3, DECK - 30); g.lineTo(x + 3, DECK - 56); g.stroke();
  ellipse(x + 3, DECK - 64, 7, 7, '#1b1b24');
  g.lineWidth = 2; g.beginPath(); g.moveTo(x + 3, DECK - 44); g.lineTo(x + 60, DECK - 90 + Math.sin(t + phase) * 2); g.stroke();
  g.strokeStyle = '#ffffff60'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 60, DECK - 90); g.lineTo(x + 64, SEA + 10); g.stroke();
  g.lineCap = 'butt';
}

function drawBridge(c) {
  g.fillStyle = '#5c5c5c'; g.fillRect(0, DECK, BRIDGE_END, 22); g.fillStyle = '#3d3d3d'; g.fillRect(0, DECK + 22, BRIDGE_END, 8);
  for (let x = 30; x < BRIDGE_END; x += 110) { g.fillStyle = '#444'; g.fillRect(x, DECK + 30, 26, SEA - DECK); }
  g.strokeStyle = '#2b2d42'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, DECK - 40); g.lineTo(BRIDGE_END, DECK - 40); g.stroke();
  for (let x = 10; x < BRIDGE_END; x += 30) { g.beginPath(); g.moveTo(x, DECK - 40); g.lineTo(x, DECK); g.stroke(); }
  g.lineWidth = 1;
  silhouette(268, 0); silhouette(326, 2);
  lamp(40, c); lamp(240, c);
}

// ----- Balıkçı ve kova -----
function drawBucket() {
  ellipse(BX, BY + 20, 24, 5, '#0004');
  g.fillStyle = '#457b9d'; g.beginPath(); g.moveTo(BX - 20, BY - 18); g.lineTo(BX + 20, BY - 18); g.lineTo(BX + 15, BY + 18); g.lineTo(BX - 15, BY + 18); g.fill();
  g.fillStyle = '#1d3557'; g.fillRect(BX - 18, BY - 4, 36, 3);
  const shown = Math.min(S.bucket.length, 4);
  for (let i = 0; i < shown; i++) {                    // kovadan taşan kuyruklar
    const sp = speciesById(S.bucket[S.bucket.length - 1 - i].id);
    if (!sp.junk) drawFish(sp, BX - 10 + i * 7, BY - 22 - (i % 2) * 3, .45, -1.2 + i * .5);
  }
  if (lv('kapak')) { g.fillStyle = '#1d3557'; g.fillRect(BX - 22, BY - 22, 44, 5); }
  text(`${S.bucket.length}/${cap()}`, BX, BY + 6, 12, '#fff', 'center', '800');
}

function rodTip() {
  const bend = mode === 'reel' ? .3 + tension * .4 : mode === 'charge' ? -power * .6 : 0;
  return {x:PX + 6 + Math.cos(-1.0 + bend) * 90, y:DECK - 70 + Math.sin(-1.0 + bend) * 90};
}

function drawAngler() {
  g.lineCap = 'round';
  g.strokeStyle = '#2b2d42'; g.lineWidth = 6;                                     // bacaklar
  g.beginPath(); g.moveTo(PX, DECK); g.lineTo(PX + 6, DECK - 38); g.lineTo(PX + 12, DECK); g.stroke();
  g.fillStyle = '#3a5a40'; g.beginPath(); g.roundRect(PX - 8, DECK - 84, 28, 50, 8); g.fill();   // mont
  g.fillStyle = '#2d4632'; g.fillRect(PX + 5, DECK - 84, 2, 46);
  ellipse(PX + 6, DECK - 94, 12, 12, '#e9b98a');                                  // yüz
  g.fillStyle = '#3a2a1e'; g.beginPath(); g.ellipse(PX + 9, DECK - 88, 6, 2.2, 0, 0, Math.PI); g.fill();   // bıyık
  ellipse(PX + 10, DECK - 96, 1.6, 1.6, '#111');
  g.fillStyle = '#264653'; g.beginPath(); g.roundRect(PX - 7, DECK - 108, 26, 9, 4); g.fill(); g.fillRect(PX + 12, DECK - 102, 12, 3);   // kasket
  const tip = rodTip();
  g.strokeStyle = '#6b3e26'; g.lineWidth = 3; g.beginPath(); g.moveTo(PX + 2, DECK - 56); g.lineTo(tip.x, tip.y); g.stroke();
  ellipse(PX + 12, DECK - 60, 5, 5, '#9aa3aa');                                   // makara
  g.strokeStyle = '#3a5a40'; g.lineWidth = 6; g.beginPath(); g.moveTo(PX + 6, DECK - 74); g.lineTo(PX + 14, DECK - 60); g.stroke();   // kol
  g.lineWidth = 1; g.lineCap = 'butt';
  return tip;
}

function drawFisher() {
  drawBucket();
  const tip = drawAngler();
  if (!bob) return;
  g.strokeStyle = mode === 'reel' && tension > .8 ? '#ff4d4d' : '#ffffffb0';
  g.beginPath(); g.moveTo(tip.x, tip.y); g.quadraticCurveTo((tip.x + bob.x) / 2, Math.max(tip.y, bob.y) + (mode === 'reel' ? 0 : 40), bob.x, bob.y); g.stroke();
  ellipse(bob.x, bob.y, 5, 5, '#e63946'); ellipse(bob.x, bob.y - 3, 4, 2.5, '#fff');
  if (mode === 'bite') textS('!', bob.x, bob.y - 32 + Math.sin(t * 20) * 3, 38, '#ffe066', 'center', '900');
}

// ----- Balıklar -----
function drawSquid(sp) {
  g.strokeStyle = sp.col2; g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-6 + i * 2.4, 10); g.quadraticCurveTo(-10 + i * 4, 22, -6 + i * 3 + Math.sin(t * 6 + i) * 3, 30); g.stroke(); }
  g.lineCap = 'butt'; g.lineWidth = 1;
  const gr = g.createLinearGradient(0, -24, 0, 12); gr.addColorStop(0, sp.col2); gr.addColorStop(1, sp.col);
  g.fillStyle = gr; g.beginPath(); g.moveTo(0, -26); g.quadraticCurveTo(14, -6, 9, 12); g.lineTo(-9, 12); g.quadraticCurveTo(-14, -6, 0, -26); g.fill();
  ellipse(-4, 4, 3, 3, '#fff'); ellipse(4, 4, 3, 3, '#fff'); ellipse(-4, 4, 1.5, 1.5, '#111'); ellipse(4, 4, 1.5, 1.5, '#111');
}

function drawPuffer(sp) {
  g.strokeStyle = sp.col2; g.lineWidth = 2;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); g.lineTo(Math.cos(a) * 17, Math.sin(a) * 17); g.stroke(); }
  g.lineWidth = 1; ellipse(0, 0, 13, 13, sp.col); ellipse(0, 4, 9, 6, '#fff6d5'); ellipse(6, -3, 3, 3, '#fff'); ellipse(7, -3, 1.5, 1.5, '#111');
}

function drawRegular(sp) {
  const L = 18 * (sp.len || 1), Hh = 7 + 3 * (sp.len || 1);
  g.fillStyle = sp.col2; g.beginPath(); g.moveTo(-L + 2, 0); g.lineTo(-L - 10, -Hh); g.lineTo(-L - 7, 0); g.lineTo(-L - 10, Hh); g.closePath(); g.fill();   // kuyruk
  const gr = g.createLinearGradient(0, -Hh, 0, Hh); gr.addColorStop(0, sp.col2); gr.addColorStop(.55, sp.col); gr.addColorStop(1, '#f5f7fa');
  g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, L, Hh, 0, 0, 7); g.fill();
  g.fillStyle = sp.col2; g.beginPath(); g.moveTo(-4, -Hh + 1); g.lineTo(4, -Hh - 6); g.lineTo(8, -Hh + 2); g.fill();      // sırt yüzgeci
  g.strokeStyle = '#ffffff70'; g.beginPath(); g.moveTo(-L * .6, 1); g.lineTo(L * .5, 1); g.stroke();
  ellipse(L * .6, -2, 2.6, 2.6, '#fff'); ellipse(L * .65, -2, 1.3, 1.3, '#111');
}

function drawFish(sp, x, y, s = 1, ang = 0) {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
  if (sp.junk) emoji('👞', 0, 0, 30);
  else if (sp.squid) drawSquid(sp);
  else if (sp.puffer) drawPuffer(sp);
  else drawRegular(sp);
  g.restore();
}

// ----- Martılar -----
function drawGull(gl) {
  const f = Math.sin(gl.ph) * 10, dir = gl.state === 'in' ? Math.sign(BX - gl.x) || 1 : (gl.x < W / 2 ? -1 : 1);
  if (gl.carry) drawFish(speciesById(gl.carry.id), gl.x, gl.y + 14, .5, dir > 0 ? 0 : Math.PI);
  g.strokeStyle = '#8d99ae'; g.lineWidth = 4; g.lineCap = 'round';
  g.beginPath(); g.moveTo(gl.x - 24, gl.y - f); g.quadraticCurveTo(gl.x - 10, gl.y - 12, gl.x, gl.y); g.quadraticCurveTo(gl.x + 10, gl.y - 12, gl.x + 24, gl.y - f); g.stroke();
  g.strokeStyle = '#2b2d42'; g.lineWidth = 2;                                    // kanat uçları
  g.beginPath(); g.moveTo(gl.x - 24, gl.y - f); g.lineTo(gl.x - 19, gl.y - f * .8 - 2); g.moveTo(gl.x + 24, gl.y - f); g.lineTo(gl.x + 19, gl.y - f * .8 - 2); g.stroke();
  g.lineWidth = 1; g.lineCap = 'butt';
  ellipse(gl.x, gl.y + 2, 12, 6, '#fff');
  ellipse(gl.x + dir * 9, gl.y - 1, 5, 5, '#fff'); ellipse(gl.x + dir * 11, gl.y - 2, 1.2, 1.2, '#111');
  g.fillStyle = '#f4a300'; g.beginPath(); g.moveTo(gl.x + dir * 13, gl.y - 1); g.lineTo(gl.x + dir * 21, gl.y + 1); g.lineTo(gl.x + dir * 13, gl.y + 3); g.fill();
}

// ----- Tüm sahne -----
function drawScene() {
  const c = skyAt(S.dayT);
  drawSky(c); drawCity(c); drawFerry(c); drawSea(c); drawBridge(c);
  drawFisher();
  gulls.forEach(drawGull);
  shots.forEach(s => { g.strokeStyle = '#ffde59'; g.lineWidth = 2; g.beginPath(); g.moveTo(PX, DECK - 80); g.lineTo(s.x, s.y); g.stroke(); g.lineWidth = 1; });
}
