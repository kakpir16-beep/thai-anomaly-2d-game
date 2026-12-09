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
    "-1": "หันซ้าย (หน้าต่าง/พัดลม)",
    "0": "มองตรงไปตามชานเรือน",
    "1": "หันขวา (ระเบียง)"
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
  showPrompt(nowEnabled ? "เปิดเสียงแล้ว" : "ปิดเสียงแล้ว");
};

window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "a" || e.key === "ArrowLeft") turn(-1);
  if (k === "d" || e.key === "ArrowRight") turn(1);
  if (k === "w" || e.key === "ArrowUp") moveStep(10);
  if (k === "s" || e.key === "ArrowDown") moveStep(-10);
});

function drawScene(time) {
  const w = canvas.width;
  const h = canvas.height;
  const depthShift = (walkPos - 15) * 1.4;
  const panShift = -lookDir * 140;

  ctx.clearRect(0, 0, w, h);

  // เพดานและผนังหลัง
  ctx.fillStyle = "#14100c";
  ctx.fillRect(0, 0, w, h * 0.56);

  // พื้นไม้กระดานชานเรือน
  const floorGrad = ctx.createLinearGradient(0, h * 0.56, 0, h);
  floorGrad.addColorStop(0, "#1c1510");
  floorGrad.addColorStop(1, "#0d0907");
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, h * 0.56, w, h * 0.44);

  // เส้นร่องไม้พื้นตามมุมมองลึก
  ctx.strokeStyle = "rgba(95, 70, 45, 0.25)";
  ctx.lineWidth = 1.5;
  for (let i = -6; i <= 6; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + i * 26 + panShift * 0.5, h * 0.56);
    ctx.lineTo(w * 0.5 + i * 130 + panShift, h);
    ctx.stroke();
  }

  // เสาไม้เรียงตามระยะทางเดิน
  const postPositions = [0.25, 0.52, 0.82];
  postPositions.forEach((p, idx) => {
    const scale = 0.45 + p * 0.85 - (walkPos - 50) * 0.004;
    const clampedScale = Math.max(0.25, Math.min(1.6, scale));
    const postW = 28 * clampedScale;
    const postH = 340 * clampedScale;
    const yTop = h * 0.56 - postH * 0.65;

    const leftX = w * (0.5 - 0.34 * clampedScale) + panShift * clampedScale;
    const rightX = w * (0.5 + 0.34 * clampedScale) - postW + panShift * clampedScale;

    ctx.fillStyle = idx % 2 === 0 ? "#241b14" : "#1c140e";
    ctx.fillRect(leftX, yTop, postW, postH);
    ctx.fillRect(rightX, yTop, postW, postH);
  });

  // ป้ายเลขรอบตรงกลางฉาก
  const signW = 130;
  const signH = 74;
  const signX = w * 0.5 - signW * 0.5 + panShift * 0.6;
  const signY = h * 0.33 + depthShift * 0.15;

  ctx.fillStyle = "#2b2016";
  ctx.strokeStyle = "#6e5338";
  ctx.lineWidth = 2;
  ctx.fillRect(signX, signY, signW, signH);
  ctx.strokeRect(signX, signY, signW, signH);

  ctx.fillStyle = "#e6d8be";
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const signText = isAnomaly && activeAnomalyId === "sign_text"
    ? "??"
    : String(currentLoop);
  ctx.fillText(signText, signX + signW * 0.5, signY + signH * 0.52);

  // พัดลมตั้งพื้น (เด่นขึ้นเมื่อหันซ้าย)
  const fanX = w * 0.24 + panShift * 1.1;
  const fanY = h * 0.64;
  ctx.strokeStyle = "#5c4d3c";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(fanX, fanY + 45);
  ctx.lineTo(fanX, fanY - 25);
  ctx.stroke();

  const bladeAngle = isAnomaly && activeAnomalyId === "fan_spin"
    ? time * 0.025
    : time * 0.002;
  ctx.save();
  ctx.translate(fanX, fanY - 25);
  ctx.rotate(bladeAngle);
  ctx.fillStyle = "#8c7a65";
  for (let b = 0; b < 3; b++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.fillRect(-3, -24, 6, 22);
  }
  ctx.restore();

  // Anomaly: ขันน้ำทองเหลืองวางขวางทาง
  if (isAnomaly && activeAnomalyId === "basin_prop") {
    const bx = w * 0.54 + panShift * 0.85;
    const by = h * 0.74;
    ctx.fillStyle = "#b88a3b";
    ctx.beginPath();
    ctx.ellipse(bx, by, 34, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // แสงไฟและบรรยากาศมืดสลัว
  const isDarkAnomaly = isAnomaly && activeAnomalyId === "light_flicker";
  const lightRadius = isDarkAnomaly ? 150 : 320;
  const lightGrad = ctx.createRadialGradient(
    w * 0.5 + panShift * 0.5,
    h * 0.42,
    20,
    w * 0.5 + panShift * 0.5,
    h * 0.42,
    lightRadius
  );
  lightGrad.addColorStop(0, isDarkAnomaly ? "rgba(140, 170, 210, 0.14)" : "rgba(255, 195, 120, 0.18)");
  lightGrad.addColorStop(1, "rgba(0, 0, 0, 0.82)");
  ctx.fillStyle = lightGrad;
  ctx.fillRect(0, 0, w, h);

  // แถบความคืบหน้าเดินหน้า/ถอยหลังด้านล่าง
  const progressRatio = Math.max(0, Math.min(1, (walkPos + 30) / 130));
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(w * 0.3, h - 14, w * 0.4, 5);
  ctx.fillStyle = "#c49662";
  ctx.fillRect(w * 0.3, h - 14, w * 0.4 * progressRatio, 5);

  if (flashAlpha > 0) {
    ctx.fillStyle = `rgba(${flashColor}, ${flashAlpha})`;
    ctx.fillRect(0, 0, w, h);
    flashAlpha = Math.max(0, flashAlpha - 0.025);
  }

  requestAnimationFrame(drawScene);
}

anomalyPool = createAnomalyPool();
setupLoop(true);
showPrompt("รอบที่ 0 — สังเกตชานเรือนให้ดี");
requestAnimationFrame(drawScene);
