const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const promptEl = document.getElementById("promptBanner");
const viewEl = document.getElementById("viewText");
const targetEl = document.getElementById("targetText");
const bestEl = document.querySelector("#bestText strong");

const TARGET_LOOPS = 8;
const BEST_STORAGE_KEY = "thai_anomaly_2d_best_loop";
targetEl.textContent = TARGET_LOOPS;

let bestLoop = Number(localStorage.getItem(BEST_STORAGE_KEY) || "0");
bestEl.textContent = bestLoop;

// -1 = ซ้าย, 0 = ตรง, 1 = ขวา
let lookDir = 0;
// ตำแหน่งผู้เล่นตามแนวทางเดิน (0 = ต้นทาง, 100 = ประตูหน้า, -30 = ประตูหลัง)
let walkPos = 15;
let currentLoop = 0;
let isAnomaly = false;
let activeAnomalyId = null;
let anomalyPool = [];
let locked = false;
let flashAlpha = 0;
let flashColor = "180, 30, 30";
let stepAccumulator = 0;

function updateBestLoop(loopValue) {
  if (loopValue > bestLoop) {
    bestLoop = loopValue;
    bestEl.textContent = bestLoop;
    localStorage.setItem(BEST_STORAGE_KEY, String(bestLoop));
  }
}

function showPrompt(text, danger = false) {
  promptEl.textContent = text;
  promptEl.classList.toggle("danger", danger);
  promptEl.classList.add("show");
  clearTimeout(showPrompt._t);
  showPrompt._t = setTimeout(() => promptEl.classList.remove("show"), 2000);
}

function setupLoop(forceNormal = false) {
  if (forceNormal || currentLoop === 0 || Math.random() < 0.35) {
    isAnomaly = false;
    activeAnomalyId = null;
  } else {
    isAnomaly = true;
    if (anomalyPool.length === 0) anomalyPool = createAnomalyPool();
    const picked = anomalyPool.pop();
    activeAnomalyId = picked.id;
  }
  walkPos = 15;
  lookDir = 0;
  updateViewLabel();
}

function updateViewLabel() {
  const labels = {
    "-1": "หันซ้าย (หน้าต่างไม้/พัดลม)",
    "0": "มองตรงไปตามชานเรือน",
    "1": "หันขวา (ราวระเบียงไม้)"
  };
  viewEl.textContent = "มุมมอง: " + labels[String(lookDir)];
}

function advanceLoop() {
  locked = true;
  currentLoop += 1;
  updateBestLoop(currentLoop);

  if (currentLoop > TARGET_LOOPS) {
    SoundSystem.playWin();
    showPrompt("คุณผ่านครบทั้ง 8 รอบ — ทางออกเปิดแล้ว!");
    locked = false;
    return;
  }

  SoundSystem.playPass();
  showPrompt("ผ่านเข้าสู่รอบที่ " + currentLoop);
  setupLoop(false);
  setTimeout(() => {
    locked = false;
  }, 220);
}

function failLoop(reason) {
  locked = true;
  flashColor = "170, 25, 25";
  flashAlpha = 0.75;
  SoundSystem.playFail();
  showPrompt(reason + " — เริ่มรอบ 0 ใหม่", true);

  setTimeout(() => {
    currentLoop = 0;
    anomalyPool = createAnomalyPool();
    setupLoop(true);
    locked = false;
  }, 950);
}

function moveStep(delta) {
  if (locked || currentLoop > TARGET_LOOPS) return;
  walkPos += delta;
  stepAccumulator += Math.abs(delta);
  if (stepAccumulator >= 14) {
    SoundSystem.playFootstep();
    stepAccumulator = 0;
  }

  if (walkPos >= 100) {
    if (!isAnomaly) {
      advanceLoop();
    } else {
      failLoop("มีสิ่งผิดปกติ... คุณเดินผ่านไปได้ไง");
    }
  } else if (walkPos <= -30) {
    if (isAnomaly) {
      advanceLoop();
    } else {
      failLoop("ไม่มีสิ่งผิดปกติ... ย้อนกลับมาทำไม");
    }
  }
}

function turn(dirDelta) {
  if (locked) return;
  lookDir = Math.max(-1, Math.min(1, lookDir + dirDelta));
  SoundSystem.playTurn();
  updateViewLabel();
}

document.getElementById("btnLeft").onclick = () => turn(-1);
document.getElementById("btnRight").onclick = () => turn(1);
document.getElementById("btnForward").onclick = () => moveStep(12);
document.getElementById("btnBack").onclick = () => moveStep(-12);
document.getElementById("btnSound").onclick = () => {
  const nowEnabled = SoundSystem.toggle();
  showPrompt(nowEnabled ?