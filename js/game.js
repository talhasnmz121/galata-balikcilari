// ===== Oyun mantığı: kayıt, balık tutma, martılar, siparişler, defter =====
const BITE_WINDOW = .9, BURST_TIME = .6, BURST_WARN = .45, SAVE_EVERY = 5;
const GULL_TOUCH = 14, SHOO_RADIUS = 34;

let S, mode = 'idle', power = 0, pdir = 1, bob = null, timer = 0, fish = null, fishKg = 0;
let tension = 0, prog = 0, burst = 0, warnT = 0, nextBurst = 0, holding = false;
let gulls = [], gullT = 6, sapanT = 0, shots = [], msgs = [], panel = null, t = 0, saveT = 0;
let ferry = null, ferryT = 15, catchCard = null;

// ----- Kayıt (eski sürümün kaydını da okur) -----
function cleanLv(o) {
  const out = {};
  UPG.forEach(u => { const n = Math.floor(Number(o && o[u.id]) || 0); if (n > 0) out[u.id] = Math.min(u.max, n); });
  return out;
}
function cleanBucket(b) {
  if (!Array.isArray(b)) return [];
  return b.filter(f => f && typeof f.v === 'number').slice(0, 40).map(f => {
    const sp = (f.id && speciesById(f.id)) || ALL_SPECIES.find(s => s.n === f.n) || FISH[1];
    return {id:sp.id, n:sp.n, v:Math.max(0, Math.round(f.v)), kg:typeof f.kg === 'number' ? f.kg : null};
  });
}
function cleanBook(b) {
  const out = {};
  if (!b || typeof b !== 'object') return out;
  ALL_SPECIES.forEach(sp => { const e = b[sp.id]; if (e && typeof e.count === 'number' && e.count > 0) out[sp.id] = {count:Math.floor(e.count), best:Number(e.best) || 0}; });
  return out;
}
function cleanQuest(q) {
  return q && speciesById(q.id) && q.count >= 1 && q.count <= 5 && typeof q.reward === 'number'
    ? {id:q.id, count:Math.floor(q.count), reward:Math.round(q.reward)} : null;
}
function load() {
  const empty = {money:0, lv:{}, bucket:[], book:{}, quest:null, ts:Date.now(), dayT:.05};
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!d || typeof d.money !== 'number') return empty;
    return {
      money:Math.max(0, d.money), lv:cleanLv(d.lv), bucket:cleanBucket(d.bucket), book:cleanBook(d.book),
      quest:cleanQuest(d.quest), ts:typeof d.ts === 'number' ? d.ts : Date.now(),
      dayT:typeof d.dayT === 'number' && Number.isFinite(d.dayT) ? ((d.dayT % 1) + 1) % 1 : .05};
  } catch (e) { console.warn('Kayıt okunamadı, yeni oyun başlıyor', e); return empty; }
}
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify({...S, ts:Date.now()})); } catch (e) { console.warn('Kayıt yazılamadı', e); }
}

// ----- Türetilmiş değerler -----
const lv = id => S.lv[id] || 0;
const cap = () => 8 + 4 * lv('kova');
const range = () => 330 + 90 * lv('olta');
const reelSpeed = () => .35 + .05 * lv('olta');
const stealChance = () => Math.max(.2, 1 - .2 * lv('kapak'));
const sellMult = () => 1 + .25 * lv('tezgah');
const rentRate = () => .5 * lv('kira');
const cost = u => Math.round(u.base * Math.pow(1.8, lv(u.id)));
const fmt = n => Math.floor(n).toLocaleString('tr-TR');
const say = (txt, x = W / 2, y = 310, c = '#fff') => { msgs = [...msgs, {txt, x, y, c, life:1.8}]; };
const dayPhase = () => PHASES[Math.floor(S.dayT * 4) % 4];
const bucketValue = () => Math.round(S.bucket.reduce((a, f) => a + f.v, 0) * sellMult());
const speciesCaught = () => ALL_SPECIES.filter(sp => S.book[sp.id]).length;

// ----- Yokken kazanç -----
function applyOffline() {
  const away = Math.min(OFFLINE_CAP, Math.max(0, (Date.now() - S.ts) / 1000));
  const gain = Math.floor(away * rentRate() * OFFLINE_RATE);
  if (away < 30 || gain <= 0) return 0;
  S = {...S, money:S.money + gain};
  return gain;
}

// ----- Balık seçimi ve değer -----
function biteWeight(f, phase) {
  let w = f.w * ((f.when && f.when[phase]) || 1);
  if (phase === 'gece' && f.v >= 25) w *= 1 + .5 * lv('fener');
  return w;
}
function pickFish(dist) {
  if (dist >= MONSTER.d && Math.random() < .06) return MONSTER;
  const ph = dayPhase().id, pool = FISH.filter(f => f.d <= dist);
  let r = Math.random() * pool.reduce((a, f) => a + biteWeight(f, ph), 0);
  for (const f of pool) { r -= biteWeight(f, ph); if (r <= 0) return f; }
  return pool[0];
}
const rollKg = f => +(f.kg[0] + (f.kg[1] - f.kg[0]) * Math.random() ** 1.4).toFixed(2);
const valueOf = (f, kg) => (f.v ? Math.max(1, Math.round(f.v * (.6 + .8 * (kg - f.kg[0]) / (f.kg[1] - f.kg[0])))) : 0);
const fmtKg = kg => (kg < 1 ? `${Math.round(kg * 1000)} g` : `${kg.toLocaleString('tr-TR', {maximumFractionDigits:1})} kg`);

// ----- Siparişler -----
function newQuest() {
  const reach = 60 + range();
  const pool = FISH.filter(f => !f.junk && f.v > 0 && f.d <= reach * .9);
  const f = pool[Math.floor(Math.random() * pool.length)];
  const count = f.v >= 25 ? 1 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 2);
  return {id:f.id, count, reward:Math.round(f.v * count * 1.5 + 15)};
}
const questHave = () => (S.quest ? S.bucket.filter(b => b.id === S.quest.id).length : 0);

// ----- Olta -----
function startCharge() { mode = 'charge'; power = 0; pdir = 1; }

function startCast() {
  const dist = 60 + power * range();
  const tx = Math.min(W - 30, PX + 40 + dist);
  bob = {sx:PX + 40, sy:DECK - 90, tx, x:PX + 40, y:DECK - 90, k:0, dist};
  mode = 'cast'; Sfx.play('cast');
}

function startReel() {
  fish = pickFish(bob.dist); fishKg = rollKg(fish);
  mode = 'reel'; tension = 0; prog = .1; burst = 0; warnT = 0; nextBurst = 1 + Math.random() * 1.5;
}

function catchFish() {
  const f = fish, kg = fishKg, v = valueOf(f, kg), prev = S.book[f.id], isNew = !prev;
  const book = {...S.book, [f.id]:{count:(prev ? prev.count : 0) + 1, best:Math.max(kg, prev ? prev.best : 0)}};
  const bonus = isNew && !f.junk ? NEW_SPECIES_BONUS : 0, full = S.bucket.length >= cap();
  S = {...S, book, money:S.money + bonus, bucket:full ? S.bucket : [...S.bucket, {id:f.id, n:f.n, v, kg}]};
  catchCard = {f, kg, v, isNew, record:!!prev && kg > prev.best, full, bonus, life:2.4};
  Sfx.play(isNew || v >= 30 ? 'rare' : 'catch');
  FX.splash(bob.x, SEA, 16);
  mode = 'idle'; bob = null; fish = null; save();
}

function loseFish(reason, snapped) {
  let txt = reason;
  if (fish && fish.monster && S.bucket.length) { S = {...S, bucket:S.bucket.slice(0, -1)}; txt += ' Canavar kovadan bir balık kaptı!'; }
  Sfx.play(snapped ? 'snap' : 'lose');
  say(txt, W / 2, 310, '#ff8a80'); mode = 'idle'; bob = null; fish = null;
}

function updateCast(dt) {
  bob.k = Math.min(1, bob.k + dt * 1.6);
  bob.x = bob.sx + (bob.tx - bob.sx) * bob.k;
  bob.y = bob.sy + (SEA - bob.sy) * bob.k - Math.sin(bob.k * Math.PI) * 120;
  if (bob.k < 1) return;
  mode = 'wait'; timer = (1.5 + Math.random() * 3.5) * (1 - .12 * lv('yem'));
  Sfx.play('splash'); FX.splash(bob.x, SEA, 10);
}

function updateReel(dt) {
  const str = fish.monster && !lv('zipkin') ? 3 : fish.str;
  if (burst > 0) { burst -= dt; tension += str * .9 * dt; }
  else if (warnT > 0) { warnT -= dt; if (warnT <= 0) burst = BURST_TIME; }
  else { nextBurst -= dt; if (nextBurst <= 0) { warnT = BURST_WARN; nextBurst = 1 + Math.random() * 2; Sfx.play('warn'); } }
  if (holding) { prog += reelSpeed() * dt * (1.15 - str * .4); tension += (.18 + str * .5) * dt; }
  else { tension -= .85 * dt; prog -= .04 * dt; }
  tension = Math.max(0, tension); prog = Math.max(0, prog);
  bob.x = Math.max(PX + 60, bob.x - (holding ? 60 * dt : 0)) + (burst > 0 ? Math.sin(t * 40) * 3 : 0);
  bob.y = SEA + 8 + Math.sin(t * 12) * 5;
  if (Math.random() < dt * (burst > 0 ? 12 : 3)) FX.splash(bob.x, SEA, 3);
  if (tension >= 1) loseFish(fish.monster && !lv('zipkin') ? 'Misina koptu! Bu canavara zıpkın lazım…' : 'Misina koptu!', true);
  else if (prog >= 1) catchFish();
}

function updateFishing(dt) {
  if (mode === 'charge') {
    power += pdir * dt * 1.1;
    if (power >= 1) { power = 1; pdir = -1; }
    if (power <= 0) { power = 0; pdir = 1; }
  } else if (mode === 'cast') updateCast(dt);
  else if (mode === 'wait') {
    bob.y = SEA + Math.sin(t * 3) * 2; timer -= dt;
    if (timer <= 0) { mode = 'bite'; timer = BITE_WINDOW; Sfx.play('bite'); FX.splash(bob.x, SEA, 5); }
  } else if (mode === 'bite') {
    bob.y = SEA + 6 + Math.sin(t * 30) * 4; timer -= dt;
    if (timer <= 0) loseFish('Kaçırdın, yemi yedi gitti.', false);
  } else if (mode === 'reel') updateReel(dt);
}

// Oyuncunun tek "eylem" tuşu: at / vurduğunda yakala
function action() {
  if (mode === 'idle') startCharge();
  else if (mode === 'bite') startReel();
}

// ----- Martılar -----
function spawnGull() {
  const left = Math.random() < .5;
  gulls = [...gulls, {x:left ? -30 : W + 30, y:50 + Math.random() * 110, state:'in', carry:null, ph:Math.random() * 6}];
  Sfx.play('gull');
}

function shoo(gl, byClick) {
  if (gl.state === 'flee' && !gl.carry) return;
  if (gl.carry && S.bucket.length < cap()) { S = {...S, bucket:[...S.bucket, gl.carry]}; say('Balığı geri kaptın!', gl.x, gl.y + 30, '#8f8'); }
  const bonus = 3 * lv('selfie');
  if (bonus) { S = {...S, money:S.money + bonus}; say(`📸 +${bonus} ₺`, gl.x, gl.y, '#ffd166'); }
  else if (byClick) say('Hoşt!', gl.x, gl.y, '#fff');
  Sfx.play('shoo');
  gulls = gulls.map(o => (o === gl ? {...o, state:'flee', carry:null} : o));
}

function gullStep(gl, dt) {
  const ph = gl.ph + dt * 10;
  if (gl.state !== 'in') {
    const n = {...gl, ph, y:gl.y - 140 * dt, x:gl.x + (gl.x < W / 2 ? -1 : 1) * 160 * dt};
    return n.y < -60 || n.x < -80 || n.x > W + 80 ? {...n, state:'gone'} : n;
  }
  const dx = BX - gl.x, dy = BY - 10 - gl.y, d = Math.hypot(dx, dy), sp = 110 + S.bucket.length * 4;
  const n = {...gl, ph, x:gl.x + dx / d * sp * dt, y:gl.y + dy / d * sp * dt};
  if (d >= GULL_TOUCH) return n;
  if (S.bucket.length && Math.random() < stealChance()) {
    const carry = S.bucket[S.bucket.length - 1];
    S = {...S, bucket:S.bucket.slice(0, -1)};
    say(`Martı ${carry.n} kaptı!`, BX + 40, BY - 60, '#ff8a80'); Sfx.play('gull');
    return {...n, state:'flee', carry};
  }
  if (S.bucket.length) say('Kapak işe yaradı!', BX + 40, BY - 60, '#9cf');
  return {...n, state:'flee'};
}

function updateGulls(dt) {
  gullT -= dt;
  if (gullT <= 0) {
    spawnGull();
    const night = dayPhase().id === 'gece' ? 1.7 : 1;
    gullT = Math.max(2.2, 9 - S.bucket.length * .6) * (.7 + Math.random() * .6) * night;
  }
  gulls = gulls.map(gl => gullStep(gl, dt)).filter(gl => gl.state !== 'gone');
  if (lv('sapan')) {
    sapanT -= dt;
    const tgt = gulls.find(gl => gl.state === 'in' && gl.x > 0 && gl.x < W);
    if (sapanT <= 0 && tgt) { shots = [...shots, {x:tgt.x, y:tgt.y, life:.25}]; shoo(tgt, false); sapanT = 7 - lv('sapan'); }
  }
  shots = shots.map(s => ({...s, life:s.life - dt})).filter(s => s.life > 0);
}

function gullAt(p) { return gulls.find(gl => (gl.state === 'in' || gl.carry) && Math.hypot(gl.x - p.x, gl.y - p.y) < SHOO_RADIUS); }
function nearestGull() { return gulls.filter(gl => gl.state === 'in' || gl.carry).sort((a, b) => Math.hypot(a.x - BX, a.y - BY) - Math.hypot(b.x - BX, b.y - BY))[0]; }

// ----- Vapur (süs) -----
function updateFerry(dt) {
  if (ferry) {
    ferry = {...ferry, x:ferry.x + ferry.dir * 38 * dt};
    if (ferry.x < -260 || ferry.x > W + 260) ferry = null;
    return;
  }
  ferryT -= dt;
  if (ferryT <= 0) { const dir = Math.random() < .5 ? 1 : -1; ferry = {x:dir > 0 ? -240 : W + 240, dir}; ferryT = 35 + Math.random() * 25; }
}

// ----- Dükkan ve satış -----
function sell() {
  if (!S.bucket.length) { Sfx.play('fail'); return say('Kova boş.', W / 2, 310, '#fc8'); }
  let total = bucketValue();
  const q = S.quest, done = q && questHave() >= q.count;
  if (done) total += q.reward;
  S = {...S, money:S.money + total, bucket:[], quest:done ? newQuest() : S.quest};
  Sfx.play(done ? 'quest' : 'sell'); FX.coins(BX, BY - 20, Math.min(12, 3 + Math.floor(total / 40))); FX.bump();
  say(`Balık-ekmekçiye sattın: +${fmt(total)} ₺`, W / 2, 310, '#ffd166');
  if (done) say(`📋 Sipariş tamam! (+${q.reward} ₺)`, W / 2, 340, '#8f8');
  save();
}

function buy(u) {
  if (lv(u.id) >= u.max) return;
  const c = cost(u);
  if (S.money < c) { Sfx.play('fail'); return say('Paran yetmiyor', W / 2, 560, '#ff8a80'); }
  S = {...S, money:S.money - c, lv:{...S.lv, [u.id]:lv(u.id) + 1}};
  Sfx.play('buy'); say(`${u.n} alındı!`, W / 2, 560, '#8f8'); save();
}

// ----- Ana güncelleme -----
function update(dt) {
  t += dt;
  msgs = msgs.map(m => ({...m, life:m.life - dt, y:m.y - 25 * dt})).filter(m => m.life > 0);
  if (catchCard) catchCard = catchCard.life - dt > 0 ? {...catchCard, life:catchCard.life - dt} : null;
  S = {...S, dayT:(S.dayT + dt / DAY_LEN) % 1, money:S.money + rentRate() * dt};
  if (!S.quest) S = {...S, quest:newQuest()};
  if (!panel) { updateFishing(dt); updateGulls(dt); }
  updateFerry(dt);
  saveT += dt;
  if (saveT > SAVE_EVERY) { saveT = 0; save(); }
}
