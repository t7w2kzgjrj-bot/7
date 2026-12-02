// ==========================================
// 0. リアル効果音エンジン（Web Audio API）
// ==========================================
let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}

// ⭕️ 正解音（ピンポーン♪）
function playCorrectSound() {
  try {
    const ctx = getAudioCtx();
    const now = ctx.currentTime;
    const notes = [880, 1174.66]; // ラ5 -> レ6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.28, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.36);
    });
  } catch (e) {}
}

// ❌ 不正解音（ブブーッ！）
function playWrongSound() {
  try {
    const ctx = getAudioCtx();
    const now = ctx.currentTime;
    [0, 0.16].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(135, now + offset);
      osc.frequency.linearRampToValueAtTime(110, now + offset + 0.13);
      gain.gain.setValueAtTime(0.25, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    });
  } catch (e) {}
}

// ⚔️ 敵への斬撃・攻撃ヒット音（シュバッ！ドゴォン！）
function playAttackSound() {
  try {
    const ctx = getAudioCtx();
    const now = ctx.currentTime;

    // 斬撃の高周波スイープ
    const slashOsc = ctx.createOscillator();
    const slashGain = ctx.createGain();
    slashOsc.type = "sawtooth";
    slashOsc.frequency.setValueAtTime(1400, now);
    slashOsc.frequency.exponentialRampToValueAtTime(160, now + 0.18);
    slashGain.gain.setValueAtTime(0.3, now);
    slashGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    slashOsc.connect(slashGain);
    slashGain.connect(ctx.destination);
    slashOsc.start(now);
    slashOsc.stop(now + 0.21);

    // 重低音インパクト
    const impactOsc = ctx.createOscillator();
    const impactGain = ctx.createGain();
    impactOsc.type = "sine";
    impactOsc.frequency.setValueAtTime(150, now + 0.05);
    impactOsc.frequency.exponentialRampToValueAtTime(38, now + 0.35);
    impactGain.gain.setValueAtTime(0.45, now + 0.05);
    impactGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    impactOsc.connect(impactGain);
    impactGain.connect(ctx.destination);
    impactOsc.start(now + 0.05);
    impactOsc.stop(now + 0.37);
  } catch (e) {}
}

// ==========================================
// 1. キャラクター3体（上園・福島・遠山）＆塔データ
// ==========================================
const heroesMaster = {
  uezono: {
    name: "上園",
    attr: "fire",
    icon: "🔥",
    img: "char_uezono.jpg",
    quote: "上園：「呼吸するように勉強せよ!! 積分も呼吸と同じだ！」"
  },
  fukushima: {
    name: "福島",
    attr: "wood",
    icon: "🍃",
    img: "char_fukushima.jpg",
    quote: "福島：「電池でデンチ（ピンチ）！コンデンサーは混んでんさー！笑」"
  },
  tohyama: {
    name: "遠山",
    attr: "water",
    icon: "💧",
    img: "char_tohyama.jpg",
    quote: "遠山：「数式と筋肉は裏切らない。さあ不定積分を解き明かそう！」"
  }
};

let selectedLeaderKey = localStorage.getItem("selectedLeaderKey") || "uezono";

const playerData = {
  name: "プレイヤー太郎",
  staminaCurrent: 200,
  staminaMax: 335,
  fame: 120,
  orbs: 218,
  coins: 23704550
};

let clearedFloor = Number(localStorage.getItem("towerClearedFloor") || 0);
const MAX_FLOOR = 20;

const floorMasterData = {
  1:  { title: "始まりの試練", stamina: 10, enemyStars: [1, 2, 2], boss: "火の番人", reward: "オーブ ×1" },
  2:  { title: "蒼き水流の回廊", stamina: 12, enemyStars: [2, 2, 3], boss: "水霊の騎士", reward: "オーブ ×1" },
  3:  { title: "翠風の迷宮", stamina: 14, enemyStars: [2, 3, 3], boss: "樹海の守護者", reward: "オーブ ×1" },
  4:  { title: "閃光の祭壇", stamina: 16, enemyStars: [2, 3, 4], boss: "光翼の使徒", reward: "オーブ ×1" },
  5:  { title: "常闇の深淵", stamina: 18, enemyStars: [3, 3, 5], boss: "冥府の魔導師", reward: "オーブ ×2" },
  6:  { title: "紅蓮の溶岩洞", stamina: 20, enemyStars: [3, 4, 5], boss: "炎帝イフリート", reward: "オーブ ×1" },
  7:  { title: "氷結の聖域", stamina: 22, enemyStars: [3, 4, 6], boss: "氷姫フリージア", reward: "オーブ ×1" },
  8:  { title: "暴風の尖塔", stamina: 24, enemyStars: [4, 4, 6], boss: "風神シルフィード", reward: "オーブ ×1" },
  9:  { title: "聖なる審判の間", stamina: 26, enemyStars: [4, 5, 7], boss: "大天使ミカエル", reward: "オーブ ×2" },
  10: { title: "封印の破壊神 -序-", stamina: 30, enemyStars: [4, 5, 8], boss: "破壊神バベル（序）", reward: "オーブ ×5" },
  11: { title: "非天の迷宮", stamina: 35, enemyStars: [5, 5, 7], boss: "幻影の魔獣", reward: "オーブ ×2" },
  12: { title: "蒼天の凍獄", stamina: 35, enemyStars: [5, 6, 7], boss: "絶対零度の竜", reward: "オーブ ×2" },
  13: { title: "翠緑の魔境", stamina: 35, enemyStars: [5, 6, 8], boss: "古代樹の覇王", reward: "オーブ ×2" },
  14: { title: "白銀の聖城", stamina: 35, enemyStars: [6, 6, 8], boss: "聖騎士団長", reward: "オーブ ×2" },
  15: { title: "漆黒の煉獄", stamina: 35, enemyStars: [6, 7, 9], boss: "暗黒竜バハムート", reward: "オーブ ×3" },
  16: { title: "灼熱の戦場", stamina: 40, enemyStars: [6, 7, 9], boss: "戦神アレス", reward: "オーブ ×2" },
  17: { title: "深海の神殿", stamina: 40, enemyStars: [7, 7, 9], boss: "海神ポセイドン", reward: "オーブ ×2" },
  18: { title: "天衝く雷鳴", stamina: 40, enemyStars: [7, 8, 10], boss: "雷帝ゼウス", reward: "オーブ ×3" },
  19: { title: "終焉への序曲", stamina: 45, enemyStars: [8, 8, 10], boss: "虚無の使者", reward: "オーブ ×3" },
  20: { title: "覇者の頂・破壊神", stamina: 50, enemyStars: [8, 9, 10], boss: "真・破壊神バベル", reward: "オーブ ×10" }
};

// ==========================================
// 2. 不定積分問題データベース（★1〜★5）
// ==========================================
function frac(top, bottom) {
  return '<span class="frac"><span class="frac-top">' + top + '</span><span class="frac-bottom">' + bottom + '</span></span>';
}
const intSign = '<span class="math-int">∫</span>';

const TIME_LIMIT_BY_STAR = { 1: 15, 2: 22, 3: 30, 4: 40, 5: 50 };

const integralQuestions = {
  1: [
    { q: intSign + ' x<sup>2</sup> dx', choices: [frac(1, 3) + 'x<sup>3</sup> + C', '2x + C', frac(1, 2) + 'x<sup>3</sup> + C', '3x<sup>3</sup> + C'], ans: 0 },
    { q: intSign + ' (3x<sup>2</sup> - 4x + 1) dx', choices: ['6x - 4 + C', 'x<sup>3</sup> - 2x<sup>2</sup> + x + C', 'x<sup>3</sup> - 4x<sup>2</sup> + x + C', frac(1, 3) + 'x<sup>3</sup> - 2x<sup>2</sup> + C'], ans: 1 },
    { q: intSign + ' cos x dx', choices: ['-sin x + C', 'tan x + C', 'sin x + C', '-cos x + C'], ans: 2 },
    { q: intSign + ' sin x dx', choices: ['cos x + C', '-cos x + C', '-sin x + C', frac(1, 2) + 'sin<sup>2</sup>x + C'], ans: 1 },
    { q: intSign + ' e<sup>x</sup> dx', choices: ['xe<sup>x-1</sup> + C', 'log|x| + C', 'e<sup>x</sup> + C', frac('e<sup>x+1</sup>', 'x+1') + ' + C'], ans: 2 },
    { q: intSign + ' ' + frac(1, 'x') + ' dx', choices: ['-' + frac(1, 'x<sup>2</sup>') + ' + C', 'log|x| + C', 'e<sup>x</sup> + C', frac(1, 2) + 'x<sup>2</sup> + C'], ans: 1 }
  ],
  2: [
    { q: intSign + ' √x dx', choices: [frac(2, 3) + 'x√x + C', frac(1, '2√x') + ' + C', frac(3, 2) + 'x√x + C', '2√x + C'], ans: 0 },
    { q: intSign + ' ' + frac('dx', 'x<sup>2</sup>'), choices: ['log(x<sup>2</sup>) + C', '-' + frac(1, 'x') + ' + C', frac(1, 'x') + ' + C', '-' + frac(2, 'x<sup>3</sup>') + ' + C'], ans: 1 },
    { q: intSign + ' ' + frac(1, 'cos<sup>2</sup>(x/2)') + ' dx', choices: [frac(1, 2) + 'tan(' + frac('x', 2) + ') + C', '2tan(' + frac('x', 2) + ') + C', 'tan(' + frac('x', 2) + ') + C', '-2tan(' + frac('x', 2) + ') + C'], ans: 1 },
    { q: intSign + ' sin πx dx', choices: ['-π cos πx + C', frac(1, 'π') + 'cos πx + C', '-' + frac(1, 'π') + 'cos πx + C', '-cos πx + C'], ans: 2 },
    { q: intSign + ' 2<sup>x</sup> dx', choices: ['2<sup>x</sup> log 2 + C', frac('2<sup>x</sup>', 'log 2') + ' + C', frac('2<sup>x+1</sup>', 'x+1') + ' + C', '2<sup>x</sup> + C'], ans: 1 },
    { q: intSign + ' tan<sup>2</sup>x dx', choices: ['tan x - x + C', 'tan x + x + C', frac(1, 3) + 'tan<sup>3</sup>x + C', frac(2, 'cos<sup>2</sup>x') + ' + C'], ans: 0 },
    { q: intSign + ' ' + frac('e<sup>2x</sup> - 1', 'e<sup>x</sup> - 1') + ' dx', choices: ['e<sup>x</sup> - x + C', 'e<sup>x</sup> + x + C', 'e<sup>2x</sup> + x + C', 'log|e<sup>x</sup> - 1| + C'], ans: 1 }
  ],
  3: [
    { q: intSign + ' x<sup>2</sup>(x<sup>3</sup> + 1)<sup>4</sup> dx', choices: [frac(1, 5) + '(x<sup>3</sup> + 1)<sup>5</sup> + C', frac(1, 15) + '(x<sup>3</sup> + 1)<sup>5</sup> + C', frac(1, 3) + '(x<sup>3</sup> + 1)<sup>5</sup> + C', '12x(x<sup>3</sup> + 1)<sup>3</sup> + C'], ans: 1 },
    { q: intSign + ' ' + frac('2x + 1', 'x<sup>2</sup> + x + 1') + ' dx', choices: ['log(x<sup>2</sup> + x + 1) + C', '-' + frac(1, '(x<sup>2</sup>+x+1)<sup>2</sup>') + ' + C', '2log(x<sup>2</sup> + x + 1) + C', frac(1, 2) + 'log(x<sup>2</sup> + x + 1) + C'], ans: 0 },
    { q: intSign + ' tan x dx', choices: ['log|cos x| + C', '-log|cos x| + C', 'log|sin x| + C', frac(1, 'cos<sup>2</sup>x') + ' + C'], ans: 1 },
    { q: intSign + ' ' + frac('dx', 'x log x'), choices: ['log|log x| + C', frac(1, 2) + '(log x)<sup>2</sup> + C', '-' + frac(1, '(log x)<sup>2</sup>') + ' + C', 'x log x - x + C'], ans: 0 },
    { q: intSign + ' cos<sup>2</sup>θ sin θ dθ', choices: [frac(1, 3) + 'cos<sup>3</sup>θ + C', '-' + frac(1, 3) + 'cos<sup>3</sup>θ + C', frac(1, 3) + 'sin<sup>3</sup>θ + C', '-cos<sup>3</sup>θ + C'], ans: 1 },
    { q: intSign + ' ' + frac('e<sup>x</sup>', '(e<sup>x</sup> + 1)<sup>2</sup>') + ' dx', choices: ['log(e<sup>x</sup> + 1) + C', '-' + frac(1, 'e<sup>x</sup> + 1') + ' + C', frac(1, 'e<sup>x</sup> + 1') + ' + C', '-' + frac(1, '2(e<sup>x</sup>+1)<sup>2</sup>') + ' + C'], ans: 1 }
  ],
  4: [
    { q: intSign + ' x e<sup>x</sup> dx', choices: ['(x + 1)e<sup>x</sup> + C', '(x - 1)e<sup>x</sup> + C', 'x e<sup>x</sup> - 1 + C', frac(1, 2) + 'x<sup>2</sup>e<sup>x</sup> + C'], ans: 1 },
    { q: intSign + ' x log x dx', choices: [frac(1, 2) + 'x<sup>2</sup>log x - ' + frac(1, 4) + 'x<sup>2</sup> + C', frac(1, 2) + 'x<sup>2</sup>log x + ' + frac(1, 4) + 'x<sup>2</sup> + C', 'x log x - x + C', frac(1, 2) + 'x<sup>2</sup>log x - ' + frac(1, 2) + 'x<sup>2</sup> + C'], ans: 0 },
    { q: intSign + ' x√(x + 1) dx', choices: [frac(2, 5) + '(x+1)<sup>2</sup>√(x+1) - ' + frac(2, 3) + '(x+1)√(x+1) + C', frac(2, 3) + 'x(x+1)√(x+1) + C', frac(2, 5) + '(x+1)<sup>2</sup>√(x+1) + ' + frac(2, 3) + '(x+1)√(x+1) + C', frac(1, 2) + 'x<sup>2</sup>√(x+1) + C'], ans: 0 },
    { q: intSign + ' ' + frac(1, '1 + e<sup>x</sup>') + ' dx', choices: ['log(1 + e<sup>x</sup>) + C', 'x - log(1 + e<sup>x</sup>) + C', 'x + log(1 + e<sup>x</sup>) + C', '-log(1 + e<sup>-x</sup>) + C'], ans: 1 },
    { q: intSign + ' e<sup>x</sup> cos x dx', choices: [frac(1, 2) + 'e<sup>x</sup>(sin x + cos x) + C', frac(1, 2) + 'e<sup>x</sup>(sin x - cos x) + C', 'e<sup>x</sup>(sin x + cos x) + C', frac(1, 2) + 'e<sup>x</sup>(cos x - sin x) + C'], ans: 0 }
  ],
  5: [
    { q: intSign + ' ' + frac('dx', 'cos x'), choices: [frac(1, 2) + 'log|' + frac('1 + sin x', '1 - sin x') + '| + C', 'log|tan x| + C', '-' + frac(1, 'sin x') + ' + C', 'log|1 + cos x| + C'], ans: 0 },
    { q: intSign + ' ' + frac('dx', 'sin x cos x'), choices: ['log|tan x| + C', '-log|tan x| + C', frac(1, 2) + 'log|sin 2x| + C', 'tan x - cot x + C'], ans: 0 },
    { q: intSign + ' (cos x - x sin x) dx', choices: ['x cos x + C', 'x sin x + C', '-x cos x + C', 'sin x + x cos x + C'], ans: 0 },
    { q: intSign + ' ' + frac(1, '1 + e<sup>-x</sup>') + ' dx', choices: ['log(e<sup>x</sup> + 1) + C', 'log(1 + e<sup>-x</sup>) + C', 'x - log(e<sup>x</sup> + 1) + C', '-' + frac(1, '1+e<sup>-x</sup>') + ' + C'], ans: 0 },
    { q: intSign + ' √(x<sup>2</sup> + 1) dx', choices: [frac(1, 2) + '{x√(x<sup>2</sup>+1) + log(x + √(x<sup>2</sup>+1))} + C', 'x√(x<sup>2</sup>+1) + log(x + √(x<sup>2</sup>+1)) + C', frac(2, 3) + '(x<sup>2</sup>+1)√(x<sup>2</sup>+1) + C', frac(1, 2) + '{x√(x<sup>2</sup>+1) - log(x + √(x<sup>2</sup>+1))} + C'], ans: 0 }
  ]
};
// 3. 画面要素の取得と基本ナビゲーション
const screens = {
  home: document.getElementById("homeScreen"),
  quest: document.getElementById("questScreen"),
  towerArea: document.getElementById("towerAreaScreen"),
  towerFloor: document.getElementById("towerFloorScreen"),
  battle: document.getElementById("battleScreen")
};
const bgLayer = document.getElementById("bgLayer");
const globalHeader = document.getElementById("globalHeader");
const globalFooter = document.getElementById("globalFooter");

function renderHeader() {
  document.getElementById("userName").textContent = playerData.name;
  document.getElementById("fameValue").textContent = playerData.fame;
  document.getElementById("orbCount").textContent = playerData.orbs.toLocaleString();
  document.getElementById("coinCount").textContent = playerData.coins.toLocaleString();

  const staminaPercent = Math.min(100, (playerData.staminaCurrent / playerData.staminaMax) * 100);
  document.getElementById("staminaBar").style.width = staminaPercent + "%";
  document.getElementById("staminaText").textContent = playerData.staminaCurrent + "/" + playerData.staminaMax;
}

function updateLeaderDisplay(charKey) {
  selectedLeaderKey = charKey;
  localStorage.setItem("selectedLeaderKey", charKey);
  const hero = heroesMaster[charKey] || heroesMaster.uezono;

  document.getElementById("leaderImg").src = hero.img;
  document.getElementById("leaderAttrDot").textContent = hero.icon;
  document.getElementById("leaderNameText").textContent = hero.name;

  const aura = document.getElementById("leaderAura");
  aura.className = "char-aura " + hero.attr + "-aura";

  const frame = document.getElementById("leaderFrame");
  frame.className = "leader-frame " + hero.attr + "-frame";

  document.querySelectorAll(".char-select-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.char === charKey);
  });
}

function switchScreen(targetKey) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[targetKey].classList.add("active");

  bgLayer.classList.remove("quest-bg", "tower-bg", "battle-bg");

  if (targetKey === "battle") {
    globalHeader.style.display = "none";
    globalFooter.style.display = "none";
    bgLayer.classList.add("battle-bg");
  } else {
    globalHeader.style.display = "flex";
    globalFooter.style.display = "grid";
    if (targetKey === "quest") bgLayer.classList.add("quest-bg");
    if (targetKey === "towerArea" || targetKey === "towerFloor") bgLayer.classList.add("tower-bg");
  }
}

// 4. 覇者の塔（エリア選択 & 階層リスト）
function renderTowerAreas() {
  const lowerClearedCount = Math.min(10, clearedFloor);
  const isLowerAllCleared = clearedFloor >= 10;

  const lowerBadge = document.getElementById("lowerBadge");
  const lowerSubText = document.getElementById("lowerSubText");
  if (isLowerAllCleared) {
    lowerBadge.textContent = "突破!";
    lowerBadge.className = "banner-badge clear";
    lowerSubText.textContent = "全10階突破済み！";
  } else {
    lowerBadge.textContent = "NEW";
    lowerBadge.className = "banner-badge new";
    lowerSubText.textContent = "クリア状況: " + lowerClearedCount + " / 10 階";
  }

  const upperBanner = document.getElementById("areaUpperBanner");
  const upperBadge = document.getElementById("upperBadge");
  const upperSubText = document.getElementById("upperSubText");
  const upperLockOverlay = document.getElementById("upperLockOverlay");

  if (isLowerAllCleared) {
    upperBanner.classList.remove("locked");
    upperLockOverlay.style.display = "none";
    upperBadge.textContent = clearedFloor >= MAX_FLOOR ? "突破!" : "NEW";
    upperBadge.className = clearedFloor >= MAX_FLOOR ? "banner-badge clear" : "banner-badge new";
    upperSubText.textContent = "クリア状況: " + (clearedFloor - 10) + " / " + (MAX_FLOOR - 10) + " 階";
  } else {
    upperBanner.classList.add("locked");
    upperLockOverlay.style.display = "flex";
    upperBadge.textContent = "🔒 LOCKED";
    upperBadge.className = "banner-badge";
    upperSubText.textContent = "※1階〜10階をすべてクリアで解放";
  }
}

function openDetailModal(floor) {
  const info = floorMasterData[floor];
  document.getElementById("detailModalTitle").textContent = floor + "階 " + info.title;
  document.getElementById("detailModalBody").innerHTML =
    "<div><strong>消費スタミナ：</strong>" + info.stamina + "</div>" +
    "<div><strong>出現敵（全3体）：</strong>★" + info.enemyStars.join(" → ★") + "</div>" +
    "<div><strong>最奥ボス：</strong>" + info.boss + "</div>" +
    "<div><strong>初クリア報酬：</strong>" + info.reward + "</div>";
  document.getElementById("detailModal").classList.add("open");
}

document.getElementById("closeDetailModalBtn").addEventListener("click", () => {
  document.getElementById("detailModal").classList.remove("open");
});

let currentAreaParams = { start: 1, end: 10, title: "覇者の塔（1階〜10階）", isUpper: false };

function openFloorList(startFloor, endFloor, areaTitle, isUpper) {
  currentAreaParams = { start: startFloor, end: endFloor, title: areaTitle, isUpper: isUpper };
  const totalInArea = endFloor - startFloor + 1;
  const clearedInArea = Math.max(0, Math.min(totalInArea, clearedFloor - (startFloor - 1)));
  const isAreaAllCleared = clearedInArea >= totalInArea;

  const areaBadge = document.getElementById("selectedAreaBadge");
  areaBadge.textContent = isAreaAllCleared ? "突破!" : "NEW";
  areaBadge.className = isAreaAllCleared ? "banner-badge clear" : "banner-badge new";

  document.getElementById("selectedAreaTitle").textContent = areaTitle;
  document.getElementById("selectedAreaSub").textContent = "クリア状況: " + clearedInArea + " / " + totalInArea + " 階";

  const thumb = document.getElementById("selectedAreaThumb");
  thumb.className = isUpper ? "banner-thumb upper-thumb" : "banner-thumb lower-thumb";
  thumb.textContent = isUpper ? "⚡🗼⚡" : "🗼";

  const container = document.getElementById("floorListContainer");
  container.innerHTML = "";

  for (let floor = endFloor; floor >= startFloor; floor--) {
    const info = floorMasterData[floor];
    const isCleared = floor <= clearedFloor;
    const isCurrentChallenge = floor === clearedFloor + 1;
    const isUnlocked = isCleared || isCurrentChallenge;

    const plate = document.createElement("div");
    plate.className = "floor-plate";
    if (!isUnlocked) plate.classList.add("floor-locked");

    let badgeHTML = "";
    if (isCleared) badgeHTML = '<span class="banner-badge clear">突破!</span>';
    else if (isCurrentChallenge) badgeHTML = '<span class="banner-badge new">NEW</span>';

    plate.innerHTML =
      badgeHTML +
      '<div class="floor-plate-left">' +
        '<div class="floor-plate-title">' + floor + '階 ' + info.title + '</div>' +
        '<div class="floor-plate-stamina">' +
          '消費 <span class="stamina-orb-icon">🔥</span>：<span class="stamina-num">' + info.stamina + '</span>' +
        '</div>' +
      '</div>' +
      '<button class="detail-btn" type="button">詳細</button>';

    plate.querySelector(".detail-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      openDetailModal(floor);
    });

    plate.addEventListener("click", () => {
      if (!isUnlocked) {
        alert("先に " + (floor - 1) + "階 をクリアしてください！");
        return;
      }
      startBattle(floor);
    });

    container.appendChild(plate);
  }

  switchScreen("towerFloor");
  requestAnimationFrame(() => {
    container.scrollTop = container.scrollHeight;
  });
}

// ==========================================
// 5. リアルモンスターSVG＆バトルシステム
// ==========================================
const monsterSVGs = [
  // 0: 古代の石像ゴーレム（ルーン発光）
  '<svg viewBox="0 0 120 120" width="110" height="110">' +
    '<defs><radialGradient id="gCore" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#0284c7" stop-opacity="0"/></radialGradient></defs>' +
    '<circle cx="60" cy="60" r="48" fill="url(#gCore)"/>' +
    '<polygon points="35,25 85,25 98,55 85,98 35,98 22,55" fill="#334155" stroke="#94a3b8" stroke-width="3"/>' +
    '<polygon points="42,32 78,32 88,55 78,90 42,90 32,55" fill="#1e293b"/>' +
    '<polygon points="40,48 54,52 44,58" fill="#38bdf8"/><polygon points="80,48 66,52 76,58" fill="#38bdf8"/>' +
    '<circle cx="60" cy="72" r="10" fill="#0ea5e9" stroke="#bae6fd" stroke-width="2"/>' +
    '<path d="M25,40 L12,30 L18,65 Z M95,40 L108,30 L102,65 Z" fill="#475569" stroke="#cbd5e1" stroke-width="2"/>' +
  '</svg>',
  // 1: 深淵の紅蓮ドラゴン
  '<svg viewBox="0 0 120 120" width="110" height="110">' +
    '<path d="M15,35 Q35,10 50,45 L20,65 Z M105,35 Q85,10 70,45 L100,65 Z" fill="#991b1b" stroke="#f87171" stroke-width="2"/>' +
    '<path d="M40,25 L32,8 L48,22 Z M80,25 L88,8 L72,22 Z" fill="#fde047"/>' +
    '<ellipse cx="60" cy="62" rx="28" ry="34" fill="#7f1d1d" stroke="#ef4444" stroke-width="3"/>' +
    '<polygon points="45,52 55,56 47,61" fill="#facc15"/><polygon points="75,52 65,56 73,61" fill="#facc15"/>' +
    '<path d="M46,76 L53,84 L60,76 L67,84 L74,76" fill="none" stroke="#fef08a" stroke-width="2.5"/>' +
  '</svg>',
  // 2: 冥界の魔導騎士
  '<svg viewBox="0 0 120 120" width="110" height="110">' +
    '<path d="M30,95 L22,35 L60,15 L98,35 L90,95 Z" fill="#312e81" stroke="#a855f7" stroke-width="3"/>' +
    '<polygon points="60,22 42,48 60,82 78,48" fill="#0f172a" stroke="#e879f9" stroke-width="2"/>' +
    '<circle cx="52" cy="48" r="4" fill="#f43f5e"/><circle cx="68" cy="48" r="4" fill="#f43f5e"/>' +
    '<line x1="96" y1="15" x2="96" y2="105" stroke="#e2e8f0" stroke-width="4"/>' +
    '<circle cx="96" cy="18" r="7" fill="#a855f7"/>' +
  '</svg>',
  // 3: 破壊神バベル（ボス専用）
  '<svg viewBox="0 0 120 120" width="115" height="115">' +
    '<circle cx="60" cy="60" r="52" fill="none" stroke="#facc15" stroke-width="2" stroke-dasharray="6 4"/>' +
    '<polygon points="60,8 95,38 85,102 35,102 25,38" fill="#1e1b4b" stroke="#f59e0b" stroke-width="3"/>' +
    '<path d="M22,32 L8,12 L34,24 Z M98,32 L112,12 L86,24 Z" fill="#ef4444" stroke="#fde047" stroke-width="1.5"/>' +
    '<polygon points="42,46 56,52 44,58" fill="#fde047"/><polygon points="78,46 64,52 76,58" fill="#fde047"/>' +
    '<circle cx="60" cy="36" r="5" fill="#ef4444" stroke="#fde047" stroke-width="1.5"/>' +
    '<path d="M44,75 Q60,92 76,75" fill="none" stroke="#ef4444" stroke-width="3"/>' +
  '</svg>'
];

const enemyNamesList = ["古代のルーンゴーレム", "深淵の紅蓮竜", "冥界の魔導騎士"];

let battleState = {
  floor: 1,
  waveIndex: 0,
  enemyStars: 3,
  partyMaxHp: 100,
  partyHp: 100,
  selectedStar: 1,
  currentQuestion: null,
  timerInterval: null,
  timeLeft: 15,
  timeMax: 15,
  isAnswering: false
};

function rollDifficultyForFloor(floor) {
  const r = Math.random() * 100;
  if (floor <= 3) {
    if (r < 65) return 1;
    if (r < 90) return 2;
    return 3;
  } else if (floor <= 7) {
    if (r < 25) return 1;
    if (r < 65) return 2;
    if (r < 90) return 3;
    return 4;
  } else if (floor <= 12) {
    if (r < 10) return 1;
    if (r < 35) return 2;
    if (r < 75) return 3;
    if (r < 95) return 4;
    return 5;
  } else if (floor <= 16) {
    if (r < 15) return 2;
    if (r < 45) return 3;
    if (r < 80) return 4;
    return 5;
  } else {
    if (r < 20) return 3;
    if (r < 60) return 4;
    return 5;
  }
}

function showBattleToast(text) {
  const toast = document.getElementById("battleToast");
  toast.textContent = text;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1100);
}

// ⭕️正解 / ❌（青色）不正解 カットイン演出
function showJudgeCutin(isCorrect) {
  const overlay = document.getElementById("judgeOverlay");
  const symbol = document.getElementById("judgeSymbol");
  const label = document.getElementById("judgeLabel");

  overlay.classList.remove("show", "wrong");
  void overlay.offsetWidth;

  if (isCorrect) {
    symbol.textContent = "⭕️";
    label.textContent = "正解！";
  } else {
    overlay.classList.add("wrong");
    symbol.textContent = "✕";
    label.textContent = "不正解…";
  }
  overlay.classList.add("show");
  setTimeout(() => overlay.classList.remove("show"), 850);
}

function updatePartyHpUI() {
  const pct = Math.max(0, (battleState.partyHp / battleState.partyMaxHp) * 100);
  document.getElementById("partyHpText").textContent = "PARTY HP: " + battleState.partyHp + " / " + battleState.partyMaxHp;
  for (let i = 0; i < 3; i++) {
    const allyCard = document.getElementById("ally" + i);
    allyCard.querySelector(".ally-hp-fill").style.width = pct + "%";
  }
}

function spawnWaveEnemy() {
  const info = floorMasterData[battleState.floor];
  const waveNum = battleState.waveIndex + 1;
  battleState.enemyStars = info.enemyStars[battleState.waveIndex];

  document.getElementById("battleWaveText").textContent = "WAVE " + waveNum + " / 3";
  document.getElementById("enemyStars").textContent = battleState.enemyStars;

  if (waveNum === 3) {
    document.getElementById("enemyName").textContent = "BOSS: " + info.boss;
    document.getElementById("enemySprite").innerHTML = monsterSVGs[3];
  } else {
    const idx = (battleState.floor + waveNum) % 3;
    document.getElementById("enemyName").textContent = enemyNamesList[idx];
    document.getElementById("enemySprite").innerHTML = monsterSVGs[idx];
  }

  renderDifficultyPanels();
}

const crystalByStar = { 1: "💧", 2: "🍃", 3: "⚡", 4: "🔥", 5: "🔮" };

function renderDifficultyPanels() {
  clearInterval(battleState.timerInterval);
  battleState.isAnswering = false;

  document.getElementById("difficultyPanelView").style.display = "grid";
  document.getElementById("quizPanelView").style.display = "none";

  const grid = document.getElementById("difficultyPanelView");
  grid.innerHTML = "";

  const starsList = [];
  for (let i = 0; i < 4; i++) {
    starsList.push(rollDifficultyForFloor(battleState.floor));
  }
  starsList.sort((a, b) => a - b);

  starsList.forEach((star) => {
    const btn = document.createElement("button");
    btn.className = "diff-panel-btn star-" + star;
    const starSymbols = "★".repeat(star);
    btn.innerHTML =
      '<div class="diff-crystal-icon">' + crystalByStar[star] + '</div>' +
      '<div class="diff-stars-display">' + starSymbols + '</div>' +
      '<div class="diff-power-text">攻撃力：★' + star + ' 削る</div>';
    btn.addEventListener("click", () => {
      getAudioCtx();
      startQuiz(star);
    });
    grid.appendChild(btn);
  });
}

function startQuiz(starLevel) {
  battleState.selectedStar = starLevel;
  battleState.isAnswering = true;

  const pool = integralQuestions[starLevel];
  const qObj = pool[Math.floor(Math.random() * pool.length)];
  battleState.currentQuestion = qObj;

  document.getElementById("difficultyPanelView").style.display = "none";
  document.getElementById("quizPanelView").style.display = "flex";

  document.getElementById("quizDiffLabel").textContent = "難易度：" + "★".repeat(starLevel) + "（正解で★" + starLevel + "減少）";
  document.getElementById("questionFormula").innerHTML = qObj.q;

  const indexedChoices = qObj.choices.map((text, idx) => ({ text: text, isCorrect: idx === qObj.ans }));
  indexedChoices.sort(() => Math.random() - 0.5);

  const choicesList = document.getElementById("choicesList");
  choicesList.innerHTML = "";

  indexedChoices.forEach((choice, i) => {
    const btn = document.createElement("button");
    btn.className = "choice-btn";
    btn.innerHTML =
      '<span class="choice-num c' + (i + 1) + '">' + (i + 1) + '</span>' +
      '<span class="choice-formula">' + choice.text + '</span>';
    btn.addEventListener("click", () => handleAnswer(choice.isCorrect, false));
    choicesList.appendChild(btn);
  });

  battleState.timeMax = TIME_LIMIT_BY_STAR[starLevel];
  battleState.timeLeft = battleState.timeMax;
  updateTimerUI();

  clearInterval(battleState.timerInterval);
  battleState.timerInterval = setInterval(() => {
    battleState.timeLeft = Math.max(0, battleState.timeLeft - 0.1);
    updateTimerUI();
    if (battleState.timeLeft <= 0) {
      clearInterval(battleState.timerInterval);
      handleAnswer(false, true);
    }
  }, 100);
}

function updateTimerUI() {
  document.getElementById("quizTimerText").textContent = "残り " + battleState.timeLeft.toFixed(1) + "秒";
  const pct = (battleState.timeLeft / battleState.timeMax) * 100;
  const fill = document.getElementById("timerBarFill");
  fill.style.width = pct + "%";
  if (pct <= 25) fill.classList.add("danger");
  else fill.classList.remove("danger");
}

function handleAnswer(isCorrect, isTimeout) {
  if (!battleState.isAnswering) return;
  battleState.isAnswering = false;
  clearInterval(battleState.timerInterval);

  if (isCorrect) {
    // 1. ⭕️正解カットイン & 正解音
    playCorrectSound();
    showJudgeCutin(true);

    // 2. 少し間を置いて敵へ斬撃攻撃音 & ヒット演出
    setTimeout(() => {
      playAttackSound();
      const dmg = battleState.selectedStar;
      battleState.enemyStars = Math.max(0, battleState.enemyStars - dmg);
      document.getElementById("enemyStars").textContent = battleState.enemyStars;

      const enemyCard = document.getElementById("enemyCard");
      enemyCard.classList.remove("hit-shake");
      void enemyCard.offsetWidth;
      enemyCard.classList.add("hit-shake");

      const slashFx = document.getElementById("slashFx");
      slashFx.classList.remove("active");
      void slashFx.offsetWidth;
      slashFx.classList.add("active");

      showBattleToast("敵の★を " + dmg + " 削った！");
    }, 350);

    setTimeout(() => {
      if (battleState.enemyStars <= 0) {
        if (battleState.waveIndex < 2) {
          battleState.waveIndex++;
          showBattleToast("撃破！ 次の敵が現れた！");
          spawnWaveEnemy();
        } else {
          finishBattle(true);
        }
      } else {
        renderDifficultyPanels();
      }
    }, 1150);
  } else {
    // ❌（青色）不正解カットイン & ブザー音
    playWrongSound();
    showJudgeCutin(false);

    const penalty = Math.ceil(battleState.partyMaxHp / 5);
    battleState.partyHp = Math.max(0, battleState.partyHp - penalty);
    updatePartyHpUI();

    for (let i = 0; i < 3; i++) {
      const card = document.getElementById("ally" + i);
      card.classList.add("damage-flash");
      setTimeout(() => card.classList.remove("damage-flash"), 450);
    }

    showBattleToast(isTimeout ? "時間切れ！ HPが20%減少！" : "不正解… HPが20%減少！");

    setTimeout(() => {
      if (battleState.partyHp <= 0) {
        finishBattle(false);
      } else {
        renderDifficultyPanels();
      }
    }, 1050);
  }
}

function startBattle(floor) {
  const info = floorMasterData[floor];
  battleState.floor = floor;
  battleState.waveIndex = 0;
  battleState.partyMaxHp = 100;
  battleState.partyHp = 100;

  document.getElementById("battleFloorName").textContent = floor + "階 " + info.title;
  updatePartyHpUI();
  switchScreen("battle");
  spawnWaveEnemy();
}

function finishBattle(isWin) {
  clearInterval(battleState.timerInterval);
  const header = document.getElementById("resultModalHeader");
  const title = document.getElementById("resultModalTitle");
  const body = document.getElementById("resultModalBody");

  if (isWin) {
    const floor = battleState.floor;
    const info = floorMasterData[floor];
    const isFirstClear = floor > clearedFloor;
    if (isFirstClear) {
      clearedFloor = floor;
      localStorage.setItem("towerClearedFloor", clearedFloor);
    }

    header.style.background = "linear-gradient(90deg, #eab308, #b45309)";
    title.textContent = "🎉 STAGE CLEAR! 🎉";
    let html = '<p style="font-size:16px; font-weight:bold; color:#fde047;">「' + floor + '階 ' + info.title + '」突破！</p>';
    html += '<p>' + (isFirstClear ? '初クリア報酬：<strong>' + info.reward + '</strong> を獲得！' : 'クリア済みステージです！') + '</p>';
    if (floor === 10 && isFirstClear) {
      html += '<p style="color:#38bdf8; font-weight:bold;">🔓 「覇者の塔（11階〜最上階）」が解放されました！</p>';
    }
    body.innerHTML = html;
  } else {
    header.style.background = "linear-gradient(90deg, #dc2626, #7f1d1d)";
    title.textContent = "💀 GAME OVER 💀";
    body.innerHTML =
      '<p style="font-size:15px; font-weight:bold; color:#fca5a5;">パーティのHPが0になってしまった…</p>' +
      '<p style="font-size:12px; color:#94a3b8;">不定積分の計算を見直して再挑戦しよう！</p>';
  }

  document.getElementById("resultModal").classList.add("open");
}

// ==========================================
// 6. ボタンイベント登録
// ==========================================
document.querySelectorAll(".char-select-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    getAudioCtx();
    updateLeaderDisplay(btn.dataset.char);
  });
});

document.getElementById("leaderFrame").addEventListener("click", () => {
  getAudioCtx();
  const hero = heroesMaster[selectedLeaderKey];
  alert(hero.quote);
});

document.getElementById("openQuestBtn").addEventListener("click", () => {
  getAudioCtx();
  switchScreen("quest");
});

document.getElementById("openTowerBtn").addEventListener("click", () => {
  renderTowerAreas();
  switchScreen("towerArea");
});

document.getElementById("openTrainingBtn").addEventListener("click", () => {
  alert("「訓練場」は今後実装予定です！");
});

document.getElementById("areaLowerBanner").addEventListener("click", () => {
  openFloorList(1, 10, "覇者の塔（1階〜10階）", false);
});

document.getElementById("areaUpperBanner").addEventListener("click", () => {
  if (clearedFloor < 10) {
    alert("🔒 「1階〜10階」をすべてクリアすると挑戦できます！");
    return;
  }
  openFloorList(11, MAX_FLOOR, "覇者の塔（11階〜最上階）", true);
});

document.getElementById("backToQuestBtn").addEventListener("click", () => switchScreen("quest"));

document.getElementById("backToTowerAreaBtn").addEventListener("click", () => {
  renderTowerAreas();
  switchScreen("towerArea");
});

document.getElementById("resetTowerBtn").addEventListener("click", () => {
  if (confirm("覇者の塔のクリア状況を0階にリセットしますか？")) {
    clearedFloor = 0;
    localStorage.setItem("towerClearedFloor", 0);
    renderTowerAreas();
  }
});

document.getElementById("openRetireModalBtn").addEventListener("click", () => {
  document.getElementById("retireModal").classList.add("open");
});

document.getElementById("cancelRetireBtn").addEventListener("click", () => {
  document.getElementById("retireModal").classList.remove("open");
});

document.getElementById("confirmRetireBtn").addEventListener("click", () => {
  clearInterval(battleState.timerInterval);
  document.getElementById("retireModal").classList.remove("open");
  openFloorList(currentAreaParams.start, currentAreaParams.end, currentAreaParams.title, currentAreaParams.isUpper);
});

document.getElementById("closeResultModalBtn").addEventListener("click", () => {
  document.getElementById("resultModal").classList.remove("open");
  openFloorList(currentAreaParams.start, currentAreaParams.end, currentAreaParams.title, currentAreaParams.isUpper);
});

document.querySelectorAll(".action-btn[data-action]").forEach((btn) => {
  btn.addEventListener("click", () => {
    alert("「" + btn.dataset.action + "」画面へ移動します（今後実装予定）");
  });
});

document.querySelectorAll(".nav-item").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");

    const tabName = tab.dataset.tab;
    if (tabName === "ホーム") {
      switchScreen("home");
    } else {
      alert("「" + tabName + "」タブを選択しました（今後実装予定）");
    }
  });
});

// 初期描画
renderHeader();
updateLeaderDisplay(selectedLeaderKey);
