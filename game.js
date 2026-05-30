// game.js
// ドリンクまぜまぜ事件 game34

const GAME_ID = "game34";
const GAME_TITLE = "ドリンクまぜまぜ事件";

const SUPABASE_URL =
  "https://gmncxnybsovlallxgnkd.supabase.co";

const SUPABASE_ANON_KEY =
  "sb_publishable_ly3h5OhL8HDSHhYdmJq_Fw_9pG3mhla";

const kabaDb = supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const titleScreen = document.getElementById("titleScreen");
const stageIntroScreen = document.getElementById("stageIntroScreen");
const gameScreen = document.getElementById("gameScreen");
const resultScreen = document.getElementById("resultScreen");

const titleImage = document.getElementById("titleImage");
const startBtn = document.getElementById("startBtn");
const backTitleBtn = document.getElementById("backTitleBtn");

const stageLabel = document.getElementById("stageLabel");
const stageName = document.getElementById("stageName");
const currentStageText = document.getElementById("currentStageText");
const timeText = document.getElementById("timeText");
const moveText = document.getElementById("moveText");
const stageClearPopup = document.getElementById("stageClearPopup");

const resultTitle = document.getElementById("resultTitle");
const resultImage = document.getElementById("resultImage");
const resultComment = document.getElementById("resultComment");
const resultScore = document.getElementById("resultScore");
const resultTime = document.getElementById("resultTime");
const resultMoves = document.getElementById("resultMoves");
const resultButtons = document.getElementById("resultButtons");

const shareBtn = document.getElementById("shareBtn");
const registerBtn = document.getElementById("registerBtn");
const retryBtn = document.getElementById("retryBtn");
const homeBtn = document.getElementById("homeBtn");

const bgm = document.getElementById("bgm");
const sePour = document.getElementById("sePour");
const seBack = document.getElementById("seBack");
const seClear = document.getElementById("seClear");

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const CUP_CAPACITY = 4;

const JUICES = {
  orange: { color: "#ff9b2f", dark: "#c86a10" },
  melon: { color: "#6ee35f", dark: "#249436" },
  grape: { color: "#9c5cff", dark: "#6230b8" },
  ramune: { color: "#55cfff", dark: "#1a7fb0" },
  strawberry: { color: "#ff5b6c", dark: "#b92338" }
};

const STAGES = [
  {
    name: "うっかり新人",
    colors: ["orange", "melon", "grape"],
    cups: 5
  },
  {
    name: "補充中パニック",
    colors: ["orange", "melon", "grape", "ramune"],
    cups: 6
  },
  {
    name: "伝説のまぜまぜ事件",
    colors: ["orange", "melon", "grape", "ramune", "strawberry"],
    cups: 7
  }
];

let currentStage = 0;
let cups = [];
let selectedCup = null;
let totalMoves = 0;
let startTime = 0;
let elapsedSeconds = 0;
let timerId = null;
let history = [];
let gameFinished = false;
let isClearingStage = false;
let finalScore = 0;
let scoreRegistered = false;

function showScreen(screen) {
  [titleScreen, stageIntroScreen, gameScreen, resultScreen].forEach(s => {
    s.classList.remove("active");
  });
  screen.classList.add("active");
}

function playSe(audio, volume = 0.5) {
  if (!audio) return;

  audio.currentTime = 0;
  audio.volume = volume;
  audio.play().catch(() => {});
}

function playBgm() {
  if (!bgm) return;

  bgm.volume = 0.35;
  bgm.play().catch(() => {});
}

function stopBgm() {
  if (!bgm) return;

  bgm.pause();
  bgm.currentTime = 0;
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;

  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function calcScore(moves) {
  return Math.max(1000, 10000 - moves * 120);
}

function resetRegisterButton() {
  scoreRegistered = false;

  if (!registerBtn) return;

  registerBtn.disabled = false;
  registerBtn.textContent = "記録を登録";
}

function showResultButtonsLater() {
  resultButtons.classList.add("hidden");

  setTimeout(() => {
    resultButtons.classList.remove("hidden");
  }, 1500);
}

function startGame() {
  stopBgm();

  if (bgm) {
    bgm.currentTime = 0;
  }

  playBgm();

  currentStage = 0;
  totalMoves = 0;
  elapsedSeconds = 0;
  finalScore = 0;
  gameFinished = false;
  isClearingStage = false;
  selectedCup = null;
  history = [];

  resetRegisterButton();
  resultButtons.classList.add("hidden");

  startTime = Date.now();
  timeText.textContent = "00:00";
  moveText.textContent = "0";

  startStageIntro();
}

function startStageIntro() {
  clearInterval(timerId);

  isClearingStage = false;
  selectedCup = null;
  stageClearPopup.classList.remove("show");

  const stage = STAGES[currentStage];

  stageLabel.textContent = `ステージ ${currentStage + 1}`;
  stageName.textContent = stage.name;

  showScreen(stageIntroScreen);

  setTimeout(() => {
    setupStage();
    showScreen(gameScreen);
    startTimer();
    draw();
  }, 1200);
}

function setupStage() {
  const stage = STAGES[currentStage];

  currentStageText.textContent = `ステージ ${currentStage + 1}`;
  selectedCup = null;
  history = [];

  cups = generateSolvableCups(stage.colors, stage.cups);

  moveText.textContent = totalMoves;
  draw();
}

function generateSolvableCups(colors, cupCount) {
  const source = [];

  colors.forEach(color => {
    for (let i = 0; i < CUP_CAPACITY; i++) {
      source.push(color);
    }
  });

  shuffle(source);

  const result = [];

  for (let i = 0; i < colors.length; i++) {
    result.push(source.slice(i * CUP_CAPACITY, (i + 1) * CUP_CAPACITY));
  }

  while (result.length < cupCount) {
    result.push([]);
  }

  if (isAlreadySolved(result)) {
    return generateSolvableCups(colors, cupCount);
  }

  return result;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

function startTimer() {
  clearInterval(timerId);

  timerId = setInterval(() => {
    elapsedSeconds = Math.floor((Date.now() - startTime) / 1000);
    timeText.textContent = formatTime(elapsedSeconds);
  }, 250);
}

function saveHistory() {
  history.push({
    cups: cups.map(c => [...c]),
    selectedCup,
    totalMoves
  });
}

function undo() {
  if (history.length === 0 || gameFinished || isClearingStage) return;

  const last = history.pop();

  cups = last.cups.map(c => [...c]);
  selectedCup = last.selectedCup;
  totalMoves = last.totalMoves;

  moveText.textContent = totalMoves;

  playSe(seBack, 0.45);
  draw();
}

function handleCanvasTap(e) {
  if (gameFinished || isClearingStage) return;

  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;

  const x = (e.clientX - rect.left) * scaleX;
  const y = (e.clientY - rect.top) * scaleY;

  const tappedIndex = getCupAt(x, y);
  if (tappedIndex === null) return;

  if (selectedCup === null) {
    if (cups[tappedIndex].length === 0) return;

    selectedCup = tappedIndex;
    draw();
    return;
  }

  if (selectedCup === tappedIndex) {
    selectedCup = null;
    draw();
    return;
  }

  if (canPour(selectedCup, tappedIndex)) {
    saveHistory();
    pour(selectedCup, tappedIndex);

    selectedCup = null;
    totalMoves++;

    moveText.textContent = totalMoves;

    playSe(sePour, 0.45);
    draw();

    setTimeout(() => {
      if (isSolved()) {
        clearStage();
      }
    }, 180);

  } else {
    selectedCup = cups[tappedIndex].length === 0 ? null : tappedIndex;
    draw();
  }
}

function getTopColor(cup) {
  return cup.length ? cup[cup.length - 1] : null;
}

function getTopGroupCount(cup) {
  if (!cup.length) return 0;

  const top = getTopColor(cup);
  let count = 0;

  for (let i = cup.length - 1; i >= 0; i--) {
    if (cup[i] === top) {
      count++;
    } else {
      break;
    }
  }

  return count;
}

function canPour(from, to) {
  const source = cups[from];
  const target = cups[to];

  if (!source.length) return false;
  if (target.length >= CUP_CAPACITY) return false;

  const sourceColor = getTopColor(source);
  const targetColor = getTopColor(target);

  if (targetColor !== null && targetColor !== sourceColor) return false;

  return true;
}

function pour(from, to) {
  const source = cups[from];
  const target = cups[to];

  const groupCount = getTopGroupCount(source);
  const space = CUP_CAPACITY - target.length;
  const pourCount = Math.min(groupCount, space);

  for (let i = 0; i < pourCount; i++) {
    target.push(source.pop());
  }
}

function isSolved() {
  return cups.every(cup => {
    if (cup.length === 0) return true;
    if (cup.length !== CUP_CAPACITY) return false;

    return cup.every(color => color === cup[0]);
  });
}

function isAlreadySolved(checkCups) {
  return checkCups.every(cup => {
    if (cup.length === 0) return true;
    if (cup.length !== CUP_CAPACITY) return false;

    return cup.every(color => color === cup[0]);
  });
}

function clearStage() {
  if (isClearingStage || gameFinished) return;

  isClearingStage = true;

  playSe(seClear, 0.7);

  stageClearPopup.textContent = `ステージ${currentStage + 1}クリア！`;
  stageClearPopup.classList.add("show");

  setTimeout(() => {
    stageClearPopup.classList.remove("show");

    if (currentStage < STAGES.length - 1) {
      currentStage++;

      setTimeout(() => {
        startStageIntro();
      }, 300);

    } else {
      setTimeout(() => {
        finishGame();
      }, 300);
    }
  }, 1200);
}

function finishGame() {
  gameFinished = true;
  isClearingStage = false;

  clearInterval(timerId);
  stopBgm();

  elapsedSeconds = Math.floor((Date.now() - startTime) / 1000);
  finalScore = calcScore(totalMoves);

  let title = "ドリンクバー主任";
  let comment = "補充も整理もおまかせ！";
  let image = "result_normal.png";

  if (finalScore >= 8500) {
    title = "伝説の補充係";
    comment = "もはやシロップの支配者！";
    image = "result_good.png";
  } else if (finalScore < 6000) {
    title = "見習い店員";
    comment = "まずは仕分けから！";
    image = "result_bad.png";
  }

  resultTitle.textContent = title;
  resultComment.textContent = comment;
  resultImage.src = image;
  resultScore.textContent = finalScore;
  resultMoves.textContent = totalMoves;
  resultTime.textContent = formatTime(elapsedSeconds);

  resetRegisterButton();

  showScreen(resultScreen);
  showResultButtonsLater();
}

function shareX() {
  const text =
`ドリンクまぜまぜ事件🥤🧃

${resultTitle.textContent}

${totalMoves}手

無料ブラウザゲーム
「ドリンクまぜまぜ事件」

https://afoolhippo.github.io/game34/

#ドリンクまぜまぜ事件
#カバゲーセン`;

  const url =
    `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;

  window.open(url, "_blank");
}

async function registerScore() {
  if (scoreRegistered) {
    alert("この記録は登録済みです");
    return;
  }

  const nickname = prompt(
    "ニックネームを入力してね",
    "匿名カバ"
  );

  if (!nickname) return;

  registerBtn.disabled = true;
  registerBtn.textContent = "登録中...";

  const { error } = await kabaDb
    .from("kaba_scores")
    .insert({
      game_id: GAME_ID,
      game_title: GAME_TITLE,
      nickname: nickname,
      rank_title: resultTitle.textContent,
      score: finalScore
    });

  if (error) {
    console.error(error);
    registerBtn.disabled = false;
    registerBtn.textContent = "記録を登録";
    alert("登録に失敗しました");
    return;
  }

  scoreRegistered = true;
  registerBtn.textContent = "登録済み";
  alert("記録を登録しました！");
}

function goHome() {
  stopBgm();
  window.location.href = "https://afoolhippo.github.io/home/?skipTitle=1";
}

function backToTitle() {
  clearInterval(timerId);
  stopBgm();

  currentStage = 0;
  totalMoves = 0;
  elapsedSeconds = 0;
  finalScore = 0;

  selectedCup = null;
  history = [];

  gameFinished = false;
  isClearingStage = false;

  stageClearPopup.classList.remove("show");
  resultButtons.classList.add("hidden");
  resetRegisterButton();

  timeText.textContent = "00:00";
  moveText.textContent = "0";

  showScreen(titleScreen);
}

/* =====================
   描画
===================== */

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawBackground();

  const positions = getCupPositions(cups.length);

  positions.forEach((pos, i) => {
    drawCup(cups[i], pos.x, pos.y, i === selectedCup);
  });
}

function drawBackground() {
  ctx.fillStyle = "#eefcff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#d8f7ff";
  for (let y = 0; y < canvas.height; y += 32) {
    ctx.fillRect(0, y, canvas.width, 16);
  }

  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = 0.35;
  ctx.fillRect(24, 24, 120, 12);
  ctx.fillRect(220, 72, 90, 10);
  ctx.fillRect(42, 440, 160, 12);
  ctx.globalAlpha = 1;
}

function getCupPositions(count) {
  const positions = [];

  if (count === 5) {
    [70, 153, 236].forEach(x => {
      positions.push({ x, y: 78 });
    });

    [112, 194].forEach(x => {
      positions.push({ x, y: 292 });
    });
  }

  if (count === 6) {
    [58, 153, 248].forEach(x => {
      positions.push({ x, y: 78 });
    });

    [58, 153, 248].forEach(x => {
      positions.push({ x, y: 292 });
    });
  }

  if (count === 7) {
    [40, 118, 196, 274].forEach(x => {
      positions.push({ x, y: 78 });
    });

    [80, 178, 276].forEach(x => {
      positions.push({ x, y: 292 });
    });
  }

  return positions;
}

function getCupAt(x, y) {
  const positions = getCupPositions(cups.length);

  for (let i = 0; i < positions.length; i++) {
    const p = positions[i];

    if (
      x >= p.x - 8 &&
      x <= p.x + 64 &&
      y >= p.y - 18 &&
      y <= p.y + 170
    ) {
      return i;
    }
  }

  return null;
}

function drawCup(cup, x, y, selected) {
  const w = 56;
  const h = 152;
  const layerH = 31;
  const lift = selected ? -14 : 0;

  y += lift;

  if (selected) {
    ctx.fillStyle = "#fff176";
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 12, w + 20, h + 24, 16);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = "rgba(30,60,80,0.18)";
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h + 12, 28, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  cup.forEach((colorKey, index) => {
    const juice = JUICES[colorKey];

    const liquidX = x + 11 + index * 0.8;
    const liquidY = y + h - 10 - (index + 1) * layerH;
    const liquidW = w - 22 - index * 1.6;

    ctx.fillStyle = juice.color;
    ctx.fillRect(liquidX, liquidY, liquidW, layerH);

    ctx.fillStyle = juice.dark;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(liquidX, liquidY + layerH - 6, liquidW, 6);
    ctx.globalAlpha = 1;

    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(liquidX + 3, liquidY + 4, liquidW - 6, 4);
  });

  ctx.strokeStyle = "#375a78";
  ctx.lineWidth = 4;

  ctx.beginPath();
  ctx.moveTo(x + 5, y);
  ctx.lineTo(x + w - 5, y);
  ctx.lineTo(x + w - 13, y + h);
  ctx.lineTo(x + 13, y + h);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.moveTo(x + 7, y + 4);
  ctx.lineTo(x + 20, y + h - 6);
  ctx.lineTo(x + 13, y + h - 6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 18, y + 16);
  ctx.lineTo(x + 15, y + h - 24);
  ctx.stroke();

  ctx.strokeStyle = "#ffffff";
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 9, y + 6);
  ctx.lineTo(x + w - 9, y + 6);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/* =====================
   イベント
===================== */

startBtn.addEventListener("click", startGame);
titleImage.addEventListener("click", startGame);
canvas.addEventListener("click", handleCanvasTap);

backTitleBtn.addEventListener("click", backToTitle);

shareBtn.addEventListener("click", shareX);
registerBtn.addEventListener("click", registerScore);
retryBtn.addEventListener("click", backToTitle);
homeBtn.addEventListener("click", goHome);

showScreen(titleScreen);