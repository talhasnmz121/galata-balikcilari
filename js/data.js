// ===== Sabitler, balıklar, yükseltmeler =====
const W = 960, H = 600, DECK = 300, SEA = 345, PX = 170, BX = 110, BY = DECK - 18;
const SAVE_KEY = 'galata-save';
const DAY_LEN = 180;               // bir tam gün (sn)
const OFFLINE_CAP = 2 * 3600;      // yokken en fazla 2 saatlik kira
const OFFLINE_RATE = .5;           // yokken kira yarı hızla işler
const NEW_SPECIES_BONUS = 20;
const EMOJI = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

const PHASES = [
  {id:'sabah', n:'Sabah', e:'🌅'},
  {id:'ogle',  n:'Öğle',  e:'☀️'},
  {id:'aksam', n:'Akşam', e:'🌇'},
  {id:'gece',  n:'Gece',  e:'🌙'}];

// v: ortalama boy için fiyat, kg: boy aralığı, when: günün saatine göre vurma çarpanı
const FISH = [
  {id:'hamsi',    n:'Hamsi',         v:4,  str:.2,  d:0,   w:30, kg:[.02, .05], col:'#a9c1d1', col2:'#3d5a80', len:.7,  when:{sabah:1.6, gece:.6}},
  {id:'istavrit', n:'İstavrit',      v:6,  str:.3,  d:0,   w:30, kg:[.08, .2],  col:'#c9d6df', col2:'#52796f', len:.85},
  {id:'ayakkabi', n:'Eski ayakkabı', v:0,  str:.1,  d:0,   w:6,  kg:[.4, .6],   junk:true},
  {id:'balon',    n:'Balon balığı',  v:2,  str:.4,  d:120, w:6,  kg:[.3, .8],   col:'#e9c46a', col2:'#a68a3d', puffer:true},
  {id:'cipura',   n:'Çipura',        v:15, str:.5,  d:180, w:18, kg:[.3, .9],   col:'#dcdcdc', col2:'#c9a227', len:1,    when:{ogle:1.4}},
  {id:'palamut',  n:'Palamut',       v:25, str:.6,  d:250, w:14, kg:[1, 2.5],   col:'#7d9aa8', col2:'#2b4a5e', len:1.2,  when:{sabah:1.5, aksam:1.3}},
  {id:'lufer',    n:'Lüfer',         v:35, str:.75, d:320, w:10, kg:[1, 3],     col:'#8fb3a8', col2:'#2d6a4f', len:1.25, when:{aksam:2.5, ogle:.5}},
  {id:'kalamar',  n:'Kalamar',       v:45, str:.85, d:400, w:7,  kg:[.5, 1.5],  col:'#f4a6a6', col2:'#c06c84', squid:true, when:{gece:3, ogle:.2, sabah:.3}}];
const MONSTER = {id:'canavar', n:'Haliç Canavarı', v:400, str:1.25, d:430, kg:[80, 150], col:'#7b5ea7', col2:'#3c1f5c', squid:true, monster:true};
const ALL_SPECIES = [...FISH, MONSTER];
const speciesById = id => ALL_SPECIES.find(f => f.id === id);

// Kayıt uyumu için id'ler eski sürümle aynı
const UPG = [
  {id:'olta',   n:'Karbon Olta',          desc:'Daha uzağa at, daha hızlı sar',            base:40,  max:5},
  {id:'yem',    n:'Simit Yemi',           desc:'Balıklar daha çabuk vurur',                base:30,  max:5},
  {id:'kova',   n:'Büyük Kova',           desc:'Kova +4 balık alır',                       base:50,  max:5},
  {id:'kapak',  n:'Kova Kapağı',          desc:'Martıların çalma şansı azalır',            base:80,  max:4},
  {id:'sapan',  n:'Sapan',                desc:'Martıları otomatik kovalar',               base:150, max:5},
  {id:'fener',  n:'Gece Feneri',          desc:'Gece büyük balıklar daha sık vurur',       base:110, max:3},
  {id:'zipkin', n:'Zıpkın',               desc:'Haliç Canavarı ile dövüşebilirsin',        base:400, max:1},
  {id:'tezgah', n:'Balık-Ekmek Tezgahı',  desc:'Satış fiyatı +%25',                        base:120, max:5},
  {id:'selfie', n:'Martı Selfie Turu',    desc:'Kovaladığın her martı turistten ₺ getirir', base:90, max:5},
  {id:'kira',   n:'Turiste Olta Kirala',  desc:'Sen dururken (ve yokken) para gelir',      base:200, max:5}];
