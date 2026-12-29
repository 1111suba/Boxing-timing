const canvas = document.querySelector("#arena");
const context = canvas.getContext("2d");
const startButton = document.querySelector("#start-button");
const punchButton = document.querySelector("#punch-button");
const againButton = document.querySelector("#again-button");
const timerDisplay = document.querySelector("#timer");
const statusDisplay = document.querySelector("#fight-status");
const timingLabel = document.querySelector("#timing-label");
const timingMarker = document.querySelector("#timing-marker");
const scoreDisplay = document.querySelector("#score");
const accuracyDisplay = document.querySelector("#accuracy");
const bestStreakDisplay = document.querySelector("#best-streak");
const personalBestDisplay = document.querySelector("#personal-best");
const lastHitDisplay = document.querySelector("#last-hit");
const coachTip = document.querySelector("#coach-tip");
const resultOverlay = document.querySelector("#result-overlay");

const ROUND_LENGTH = 45_000;
const PUNCH_TRAVEL = 1_200;
const PERFECT_WINDOW = 75;
const GOOD_WINDOW = 180;
const STORAGE_KEY = "ringtime-personal-best";
const tips = [
  "Stay loose. Watch their shoulders — the punch is coming.",
  "Don't chase the punch. Let the timing come to you.",
  "A calm fighter sees the opening before it appears.",
  "Find your rhythm. The best counter is a patient one.",
  "Breathe, focus, and trust your instincts.",
];

const state = {
  active: false,
  startedAt: 0,
  nextPunchAt: 0,
  targetAt: 0,
  punchActive: false,
  score: 0,
  attempts: 0,
  hits: 0,
  streak: 0,
  bestStreak: 0,
  lastResult: "",
  feedbackUntil: 0,
  fighterPose: 0,
  previousFrame: 0,
  elapsed: 0,
};

function readPersonalBest() {
  try {
    const value = Number.parseInt(localStorage.getItem(STORAGE_KEY) ?? "0", 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch (error) {
    console.warn("Could not read the saved personal best.", error);
    return 0;
  }
}

let personalBest = readPersonalBest();
personalBestDisplay.textContent = formatScore(personalBest);

function formatScore(value) {
  return String(value).padStart(4, "0");
}

function setStatus(message) {
  statusDisplay.textContent = message;
}

function updateScoreboard() {
  scoreDisplay.textContent = formatScore(state.score);
  accuracyDisplay.innerHTML = `${state.attempts ? Math.round((state.hits / state.attempts) * 100) : "—"}<small>%</small>`;
  bestStreakDisplay.innerHTML = `${state.bestStreak}<small>×</small>`;
  personalBestDisplay.textContent = formatScore(personalBest);
}

function startRound() {
  state.active = true;
  state.startedAt = performance.now();
  state.nextPunchAt = state.startedAt + 1_350;
  state.targetAt = 0;
  state.punchActive = false;
  state.score = 0;
  state.attempts = 0;
  state.hits = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.lastResult = "";
  state.feedbackUntil = 0;
  state.fighterPose = 0;
  state.previousFrame = state.startedAt;
  state.elapsed = 0;
  resultOverlay.hidden = true;
  startButton.hidden = true;
  punchButton.disabled = false;
  punchButton.focus({ preventScroll: true });
  timingLabel.textContent = "WATCH THEIR SHOULDERS";
  timingLabel.classList.remove("is-ready");
  timingMarker.classList.add("is-idle");
  lastHitDisplay.textContent = "—";
  coachTip.textContent = "Breathe. Watch for the first opening.";
  timerDisplay.textContent = "00:45";
  updateScoreboard();
}

function showResult(now) {
  state.active = false;
  state.punchActive = false;
  punchButton.disabled = true;
  timingMarker.classList.add("is-idle");
  timingLabel.textContent = "ROUND COMPLETE";
  setStatus("TIME");
  const accuracy = state.attempts ? Math.round((state.hits / state.attempts) * 100) : 0;
  document.querySelector("#final-score").textContent = formatScore(state.score);
  document.querySelector("#final-accuracy").textContent = `${accuracy}%`;
  document.querySelector("#result-summary").textContent =
    state.score > personalBest ? "New personal best. You owned that round." : "You showed up and went the distance.";

  if (state.score > personalBest) {
    personalBest = state.score;
    personalBestDisplay.textContent = formatScore(personalBest);
    try {
      localStorage.setItem(STORAGE_KEY, String(personalBest));
    } catch (error) {
      console.warn("Could not save the personal best.", error);
    }
  }

  updateScoreboard();
  resultOverlay.hidden = false;
  againButton.focus();
  state.feedbackUntil = now;
}

function resolvePunch(now) {
  const difference = now - state.targetAt;
  const distance = Math.abs(difference);
  state.attempts += 1;
  state.punchActive = false;
  state.nextPunchAt = now + 850 + Math.random() * 450;
  timingMarker.classList.add("is-idle");

  if (distance <= PERFECT_WINDOW) {
    state.hits += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const points = 100 + Math.min(state.streak - 1, 10) * 10;
    state.score += points;
    state.lastResult = "PERFECT";
    state.fighterPose = 1;
    lastHitDisplay.textContent = `PERFECT +${points}`;
    coachTip.textContent = "Beautiful timing. Keep that rhythm going.";
    setStatus("PERFECT COUNTER");
  } else if (distance <= GOOD_WINDOW) {
    state.hits += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.score += 50;
    state.lastResult = "GOOD";
    state.fighterPose = 1;
    lastHitDisplay.textContent = "GOOD +50";
    coachTip.textContent = difference < 0 ? "A little patient — let the marker travel further." : "Nice counter. Hold your timing just a beat longer.";
    setStatus("GOOD COUNTER");
  } else {
    state.streak = 0;
    state.lastResult = difference < 0 ? "EARLY" : "LATE";
    state.fighterPose = -1;
    lastHitDisplay.textContent = state.lastResult;
    coachTip.textContent = difference < 0 ? "Too eager. Wait for the opening to come to you." : "That one got away. Stay sharp for the next punch.";
    setStatus(difference < 0 ? "TOO EARLY" : "TOO LATE");
  }

  state.feedbackUntil = now + 650;
  updateScoreboard();
}

function registerPunch() {
  if (!state.active || !state.punchActive) return;
  resolvePunch(performance.now());
}

function updateGame(now) {
  if (!state.active) return;
  state.elapsed = now - state.startedAt;
  const remaining = Math.max(0, ROUND_LENGTH - state.elapsed);
  const seconds = Math.ceil(remaining / 1000);
  timerDisplay.textContent = `00:${String(seconds).padStart(2, "0")}`;

  if (remaining <= 0) {
    showResult(now);
    return;
  }

  if (!state.punchActive && now >= state.nextPunchAt) {
    state.punchActive = true;
    state.targetAt = now + PUNCH_TRAVEL * 0.72;
    state.feedbackUntil = 0;
    state.fighterPose = 0;
    timingLabel.textContent = "COUNTER NOW";
    timingLabel.classList.add("is-ready");
    timingMarker.classList.remove("is-idle");
    coachTip.textContent = "Here it comes. Find the green and counter.";
    setStatus("INCOMING");
  }

  if (state.punchActive) {
    const progress = Math.min(1, Math.max(0, (now - (state.targetAt - PUNCH_TRAVEL * 0.72)) / PUNCH_TRAVEL));
    timingMarker.style.left = `${progress * 100}%`;
    if (now > state.targetAt + GOOD_WINDOW) {
      state.attempts += 1;
      state.streak = 0;
      state.punchActive = false;
      state.nextPunchAt = now + 850 + Math.random() * 450;
      state.fighterPose = -1;
      state.lastResult = "MISSED";
      state.feedbackUntil = now + 650;
      timingMarker.classList.add("is-idle");
      timingLabel.textContent = "MISSED — RESET";
      timingLabel.classList.remove("is-ready");
      lastHitDisplay.textContent = "MISSED";
      coachTip.textContent = "No counter that time. Reset your stance and watch closely.";
      setStatus("MISSED");
      updateScoreboard();
    }
  } else if (state.feedbackUntil && now >= state.feedbackUntil) {
    state.fighterPose = 0;
    state.feedbackUntil = 0;
    timingLabel.textContent = "WATCH THEIR SHOULDERS";
    timingLabel.classList.remove("is-ready");
    setStatus("STAY FOCUSED");
  }

  if (!state.punchActive && now >= state.nextPunchAt && state.nextPunchAt < now) {
    state.nextPunchAt = now + 1_200 + Math.random() * 500;
  }
}

function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function drawFighter(ctx, x, y, scale, isPlayer, pose, now) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const idle = Math.sin(now / 210 + (isPlayer ? 0 : 1.6)) * 2;
  const glove = isPlayer ? "#d8fb62" : "#ff5d52";
  const suit = isPlayer ? "#d6d8ca" : "#343831";
  const punch = pose === (isPlayer ? 1 : 2);

  ctx.fillStyle = "rgba(0,0,0,.24)";
  ctx.beginPath();
  ctx.ellipse(0, 1, 57, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isPlayer ? "#c9cbbd" : "#54584e";
  ctx.lineWidth = 13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-12, -68 + idle);
  ctx.lineTo(-17, -22);
  ctx.lineTo(-22, 0);
  ctx.moveTo(12, -68 + idle);
  ctx.lineTo(18, -23);
  ctx.lineTo(23, 0);
  ctx.stroke();

  ctx.fillStyle = isPlayer ? "#34372f" : "#22241f";
  ctx.fillRect(-34, -31, 68, 12);
  ctx.fillStyle = isPlayer ? "#d8fb62" : "#ff5d52";
  ctx.fillRect(-34, -30, 68, 4);

  ctx.fillStyle = suit;
  ctx.beginPath();
  ctx.moveTo(-29, -99 + idle);
  ctx.lineTo(29, -99 + idle);
  ctx.lineTo(35, -34);
  ctx.lineTo(-35, -34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = isPlayer ? "#aeb0a2" : "#4b4f45";
  ctx.fillRect(-7, -97 + idle, 14, 36);

  ctx.strokeStyle = isPlayer ? "#bfc1b4" : "#4a4e44";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(-25, -90 + idle);
  ctx.lineTo(-43, -72 + idle);
  ctx.lineTo(-35, -53);
  ctx.moveTo(25, -90 + idle);
  ctx.lineTo(44, punch ? -91 : -71 + idle);
  ctx.lineTo(34, punch ? -93 : -53);
  ctx.stroke();

  ctx.fillStyle = glove;
  ctx.beginPath();
  ctx.arc(-35, -54, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(punch ? 61 : 34, punch ? -96 : -54, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isPlayer ? "#b98d6d" : "#916e59";
  ctx.beginPath();
  ctx.arc(0, -115 + idle, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isPlayer ? "#22251e" : "#292b26";
  ctx.beginPath();
  ctx.arc(0, -122 + idle, 22, Math.PI, Math.PI * 2);
  ctx.lineTo(20, -114 + idle);
  ctx.lineTo(-20, -114 + idle);
  ctx.fill();
  ctx.fillStyle = "#201f1a";
  ctx.beginPath();
  ctx.arc(isPlayer ? 7 : -7, -115 + idle, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawArena(now) {
  const ctx = context;
  const width = canvas.width;
  const height = canvas.height;
  const background = ctx.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, "#252820");
  background.addColorStop(.56, "#1d201a");
  background.addColorStop(1, "#171914");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  const spot = ctx.createRadialGradient(width * .5, 100, 5, width * .5, 150, 480);
  spot.addColorStop(0, "rgba(223,235,181,.105)");
  spot.addColorStop(1, "rgba(223,235,181,0)");
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < 15; i += 1) {
    const x = 27 + i * 66;
    const glow = .12 + Math.sin(now / 460 + i) * .035;
    ctx.fillStyle = `rgba(237,240,214,${glow})`;
    ctx.beginPath();
    ctx.ellipse(x, 18, 17, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(229,235,201,${glow * .13})`;
    ctx.beginPath();
    ctx.moveTo(x - 10, 21);
    ctx.lineTo(x + 10, 21);
    ctx.lineTo(x + 64, 284);
    ctx.lineTo(x - 68, 284);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = "#20221d";
  ctx.fillRect(0, 235, width, 105);
  for (let i = 0; i < 30; i += 1) {
    const x = 12 + i * 33;
    const headY = 245 + Math.sin(i * 3) * 8;
    ctx.fillStyle = `rgba(11,12,10,${.55 + Math.cos(i) * .12})`;
    ctx.beginPath();
    ctx.arc(x, headY, 7 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 10, headY + 7, 20, 42);
  }

  const ringTop = 235;
  ctx.fillStyle = "#b8baac";
  ctx.fillRect(70, ringTop, 820, 4);
  ctx.fillStyle = "#777b6e";
  ctx.fillRect(70, ringTop + 20, 820, 3);
  ctx.fillStyle = "#d7d8cb";
  ctx.fillRect(70, ringTop + 42, 820, 3);
  ctx.fillStyle = "#aaaD9f";
  ctx.fillRect(70, ringTop + 63, 820, 4);
  ctx.fillStyle = "rgba(220,223,205,.08)";
  ctx.fillRect(70, ringTop + 4, 820, 16);
  ctx.fillRect(70, ringTop + 23, 820, 19);
  ctx.fillRect(70, ringTop + 45, 820, 18);

  ctx.fillStyle = "#d8fb62";
  ctx.fillRect(70, ringTop - 7, 11, 86);
  ctx.fillStyle = "#ff5d52";
  ctx.fillRect(879, ringTop - 7, 11, 86);

  const playerPose = state.fighterPose === 1 ? 1 : state.fighterPose === -1 ? 0 : 0;
  const opponentPose = state.punchActive ? 2 : state.fighterPose === -1 ? 2 : 0;
  drawFighter(ctx, 365, 398, 1.12, true, playerPose, now);
  drawFighter(ctx, 610, 397, 1.1, false, opponentPose, now);

  if (state.lastResult && state.feedbackUntil > now) {
    const color = state.lastResult === "PERFECT" || state.lastResult === "GOOD" ? "#d8fb62" : "#ff786e";
    ctx.globalAlpha = Math.min(1, (state.feedbackUntil - now) / 280);
    ctx.fillStyle = color;
    ctx.font = "800 27px 'Barlow Condensed', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(state.lastResult, width / 2, 82);
    ctx.globalAlpha = 1;
  }

  if (!state.active && resultOverlay.hidden) {
    ctx.fillStyle = "rgba(11,12,10,.44)";
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.fillStyle = "#f1f2e9";
    ctx.font = "700 20px 'Barlow Condensed', sans-serif";
    ctx.letterSpacing = "3px";
    ctx.fillText("STEP INTO THE RING", width / 2, 103);
    ctx.fillStyle = "#a7aa9d";
    ctx.font = "500 11px 'DM Sans', sans-serif";
    ctx.letterSpacing = "1px";
    ctx.fillText("READ THE CUE. TIME YOUR COUNTER.", width / 2, 124);
  }
}

function frame(now) {
  const delta = Math.min(100, now - state.previousFrame);
  state.previousFrame = now;
  updateGame(now);
  drawArena(now);
  if (state.active) {
    state.elapsed += delta;
  }
  requestAnimationFrame(frame);
}

startButton.addEventListener("click", startRound);
againButton.addEventListener("click", startRound);
punchButton.addEventListener("click", registerPunch);
canvas.addEventListener("pointerdown", registerPunch);
document.addEventListener("keydown", (event) => {
  if (event.code !== "Space" || event.repeat) return;
  if (event.target instanceof HTMLButtonElement) {
    if (event.target === punchButton) return;
    if (event.target === startButton && !startButton.hidden) return;
    if (event.target === againButton && !resultOverlay.hidden) return;
  }
  event.preventDefault();
  registerPunch();
});

requestAnimationFrame((now) => {
  state.previousFrame = now;
  frame(now);
});
