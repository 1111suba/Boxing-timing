const canvas = document.querySelector("#arena");
const context = canvas.getContext("2d");
const startButton = document.querySelector("#start-button");
const blockButton = document.querySelector("#block-button");
const punchButton = document.querySelector("#punch-button");
const nextLevelButton = document.querySelector("#next-level-button");
const rematchButton = document.querySelector("#rematch-button");
const chooseLevelButton = document.querySelector("#choose-level-button");
const roundNumberDisplay = document.querySelector("#round-number");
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
const startOverlay = document.querySelector("#start-overlay");
const startScreenButton = document.querySelector("#start-screen-button");
const startLevel2Button = document.querySelector("#start-level2-button");
const transitionOverlay = document.querySelector("#transition-overlay");
const resultOverlay = document.querySelector("#result-overlay");

const ROUND_LENGTH = 105_000;
const PUNCH_TRAVEL = 1_200;
const PUNCH_COOLDOWN = 1_050;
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

const GAME_STATES = {
  START: "start",
  PLAYING: "playing",
  WIN: "win",
  LOSE: "lose",
};

const state = {
  phase: GAME_STATES.START,
  level: 1,
  startedAt: 0,
  nextPunchAt: 0,
  targetAt: 0,
  punchActive: false,
  score: 0,
  attempts: 0,
  hits: 0,
  perfectHits: 0,
  streak: 0,
  bestStreak: 0,
  lastResult: "",
  feedbackUntil: 0,
  fighterPose: 0,
  blockUntil: 0,
  counterWindowUntil: 0,
  countdownUntil: 0,
  impacts: [],
  previousFrame: 0,
  elapsed: 0,
};

let transitionTimer = null;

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

function getPunchTravel() {
  return state.level === 2 ? 980 : PUNCH_TRAVEL;
}

function getPunchCooldown() {
  return state.level === 2 ? 480 : PUNCH_COOLDOWN;
}

function getBlockWindow() {
  return state.level === 2 ? GOOD_WINDOW + 120 : GOOD_WINDOW + 260;
}

function getCounterWindow() {
  return state.level === 2 ? 750 : 1_100;
}

function startRound(level = state.level) {
  if (transitionTimer) {
    clearTimeout(transitionTimer);
    transitionTimer = null;
  }
  state.level = level;
  state.phase = GAME_STATES.PLAYING;
  state.startedAt = performance.now();
  state.countdownUntil = state.startedAt + 3_000;
  state.nextPunchAt = state.countdownUntil + 900;
  state.targetAt = 0;
  state.punchActive = false;
  state.score = 0;
  state.attempts = 0;
  state.hits = 0;
  state.perfectHits = 0;
  state.streak = 0;
  state.bestStreak = 0;
  state.lastResult = "";
  state.feedbackUntil = 0;
  state.fighterPose = 0;
  state.blockUntil = 0;
  state.counterWindowUntil = 0;
  state.impacts = [];
  state.previousFrame = state.startedAt;
  state.elapsed = 0;
  if (transitionOverlay) transitionOverlay.hidden = true;
  if (roundNumberDisplay) roundNumberDisplay.textContent = `LEVEL 0${state.level}`;
  if (startOverlay) startOverlay.hidden = true;
  resultOverlay.hidden = true;
  startButton.hidden = true;
  if (blockButton) blockButton.disabled = false;
  punchButton.disabled = false;
  punchButton.focus({ preventScroll: true });
  timingLabel.textContent = "WATCH THEIR SHOULDERS";
  timingLabel.classList.remove("is-ready");
  timingMarker.classList.add("is-idle");
  lastHitDisplay.textContent = "—";
  coachTip.textContent = "Breathe. Watch for the first opening.";
  timerDisplay.textContent = "01:45";
  updateScoreboard();
}

function showResult(now) {
  const accuracy = state.attempts ? Math.round((state.hits / state.attempts) * 100) : 0;
  const requiredAccuracy = state.level === 2 ? 60 : 50;
  const didWin = state.attempts > 0 && accuracy >= requiredAccuracy;
  state.phase = didWin ? GAME_STATES.WIN : GAME_STATES.LOSE;
  state.punchActive = false;
  state.counterWindowUntil = 0;
  if (blockButton) blockButton.disabled = true;
  punchButton.disabled = true;
  timingMarker.classList.add("is-idle");
  timingLabel.textContent = didWin ? "LEVEL COMPLETE" : "ROUND LOST";
  setStatus(didWin ? "VICTORY" : "DEFEAT");

  const eyebrow = resultOverlay.querySelector(".eyebrow");
  const title = document.querySelector("#result-title");
  if (eyebrow) eyebrow.textContent = didWin ? `LEVEL 0${state.level} COMPLETE` : `LEVEL 0${state.level} DEFEAT`;
  if (title) title.textContent = didWin ? "YOU WIN." : "KNOCKED OUT.";
  document.querySelector("#final-score").textContent = formatScore(state.score);
  document.querySelector("#final-accuracy").textContent = `${accuracy}%`;
  const finalPerfect = document.querySelector("#final-perfect");
  const finalCombo = document.querySelector("#final-combo");
  if (finalPerfect) finalPerfect.textContent = String(state.perfectHits);
  if (finalCombo) finalCombo.textContent = `${state.bestStreak}×`;
  document.querySelector("#result-summary").textContent = didWin
    ? state.score > personalBest
      ? "New personal best. You owned that round."
      : `Sharp timing. You cleared Level 0${state.level} (${requiredAccuracy}%+ accuracy).`
    : `Land at least ${requiredAccuracy}% accuracy to win Level 0${state.level}.`;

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
  if (nextLevelButton) {
    nextLevelButton.disabled = state.level >= 2 && !didWin;
    nextLevelButton.focus();
  }
  state.feedbackUntil = now;
}

function resolvePunch(now) {
  const difference = now - state.targetAt;
  const distance = Math.abs(difference);
  state.attempts += 1;
  state.punchActive = false;
  state.nextPunchAt = now + PUNCH_COOLDOWN;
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

function spawnImpact(x, y, color) {
  state.impacts.push({ x, y, color, bornAt: performance.now() });
}

function drawImpacts(ctx, now) {
  const duration = 260;
  state.impacts = state.impacts.filter((item) => now - item.bornAt < duration);
  for (const item of state.impacts) {
    const t = (now - item.bornAt) / duration;
    const alpha = 1 - t;
    const radius = 12 + t * 44;
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = item.color;
    ctx.lineWidth = 3 * alpha + 1;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i += 1) {
      const angle = (Math.PI * 2 * i) / 6;
      const inner = 8 + t * 18;
      const outer = 20 + t * 48;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
      ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function registerPunch() {
  if (state.phase !== GAME_STATES.PLAYING) return;
  const now = performance.now();
  if (now <= state.counterWindowUntil) {
    state.counterWindowUntil = 0;
    state.attempts += 1;
    state.hits += 1;
    state.perfectHits += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const points = 100 + Math.min(state.streak - 1, 10) * 10;
    state.score += points;
    state.nextPunchAt = now + PUNCH_COOLDOWN;
    state.lastResult = "COUNTER!";
    state.fighterPose = 1;
    state.feedbackUntil = now + 650;
    spawnImpact(545, 290, "#d8fb62");
    timingMarker.classList.add("is-idle");
    timingLabel.textContent = "COUNTER LANDED";
    timingLabel.classList.remove("is-ready");
    lastHitDisplay.textContent = `COUNTER +${points}`;
    coachTip.textContent = "Clean block and counter. Keep that rhythm!";
    setStatus("COUNTER!");
    updateScoreboard();
  } else {
    state.lastResult = "BLOCK FIRST";
    state.feedbackUntil = now + 450;
    setStatus("BLOCK FIRST [B]");
  }
}

function registerBlock() {
  if (state.phase !== GAME_STATES.PLAYING) return;
  const now = performance.now();
  state.blockUntil = now + 450;
  state.fighterPose = 2;
  if (state.punchActive) {
    const distance = Math.abs(now - state.targetAt);
    if (distance <= getBlockWindow()) {
      state.attempts += 1;
      state.hits += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      state.score += 25;
      state.punchActive = false;
      state.counterWindowUntil = now + getCounterWindow();
      state.lastResult = "BLOCKED!";
      state.feedbackUntil = now + getCounterWindow();
      spawnImpact(435, 285, "#eefea6");
      timingMarker.classList.add("is-idle");
      timingLabel.textContent = "COUNTER NOW [SPACE]";
      timingLabel.classList.add("is-ready");
      lastHitDisplay.textContent = "BLOCKED +25";
      coachTip.textContent = "Opening created! Press SPACE to counter before they recover.";
      setStatus("BLOCKED — COUNTER!");
      updateScoreboard();
    } else {
      state.lastResult = "TOO EARLY";
      state.feedbackUntil = now + 450;
      setStatus("HOLD — WAIT FOR STRIKE");
    }
  } else {
    state.lastResult = "GUARD UP";
    state.feedbackUntil = now + 350;
    setStatus("GUARD UP");
  }
}

function updateGame(now) {
  if (state.phase !== GAME_STATES.PLAYING) return;
  if (now < state.countdownUntil) {
    const count = Math.ceil((state.countdownUntil - now) / 1000);
    setStatus(`GET READY · ${count}`);
    timingLabel.textContent = "ROUND STARTS IN " + count;
    return;
  }
  state.elapsed = now - state.countdownUntil;
  const remaining = Math.max(0, ROUND_LENGTH - state.elapsed);
  const totalSeconds = Math.ceil(remaining / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  timerDisplay.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  if (remaining <= 0) {
    showResult(now);
    return;
  }

  if (state.counterWindowUntil && now > state.counterWindowUntil) {
    state.counterWindowUntil = 0;
    state.nextPunchAt = now + PUNCH_COOLDOWN;
    timingLabel.textContent = "WINDOW CLOSED";
    timingLabel.classList.remove("is-ready");
    setStatus("WATCH FOR NEXT ATTACK");
  }

  if (!state.punchActive && !state.counterWindowUntil && now >= state.nextPunchAt) {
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
      state.nextPunchAt = now + PUNCH_COOLDOWN;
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

function drawArena(now) {
  const ctx = context;
  const width = canvas.width;
  const height = canvas.height;
  const background = ctx.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, "#102a43");
  background.addColorStop(.55, "#173a5e");
  background.addColorStop(1, "#0b1e30");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  const spot = ctx.createRadialGradient(width * .5, 110, 8, width * .5, 165, 500);
  spot.addColorStop(0, "rgba(130,200,255,.20)");
  spot.addColorStop(1, "rgba(130,200,255,0)");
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

  const isWinView = state.phase === GAME_STATES.WIN;
  const crowdTop = isWinView ? 195 : 235;
  const crowdHeight = isWinView ? 145 : 105;
  ctx.fillStyle = state.level === 1 ? "#0a1726" : "#240d08";
  ctx.fillRect(0, crowdTop, width, crowdHeight);
  if (isWinView) {
    // Upper audience tier revealed and clapping after winning
    for (let i = 0; i < 32; i += 1) {
      const x = 14 + i * 31;
      const clap = Math.abs(Math.sin(now / 110 + i * 0.9));
      const cheer = clap * 6;
      const headY = crowdTop + 16 + Math.sin(i * 2.1) * 5 - cheer;
      ctx.fillStyle = state.level === 1 ? `rgba(12,29,48,${.78 + Math.sin(i) * .1})` : `rgba(18,20,16,${.68 + Math.sin(i) * .1})`;
      ctx.beginPath();
      ctx.arc(x, headY, 6 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 9, headY + 6, 18, 36);
      // Clapping arms above shoulders
      ctx.strokeStyle = state.level === 1 ? "rgba(180,220,255,0.28)" : "rgba(235,238,220,0.25)";
      ctx.lineWidth = 2.5;
      const spread = 3 + clap * 8;
      ctx.beginPath();
      ctx.moveTo(x - 8, headY + 10);
      ctx.lineTo(x - spread, headY - 8 - clap * 4);
      ctx.moveTo(x + 8, headY + 10);
      ctx.lineTo(x + spread, headY - 8 - clap * 4);
      ctx.stroke();
    }
  }
  for (let i = 0; i < 30; i += 1) {
    const x = 12 + i * 33;
    const clap = isWinView ? Math.abs(Math.sin(now / 120 + i)) : 0;
    const headY = 245 + Math.sin(i * 3) * 8 - clap * 7;
    ctx.fillStyle = state.level === 1 ? `rgba(5,12,22,${.65 + Math.cos(i) * .12})` : `rgba(11,12,10,${.55 + Math.cos(i) * .12})`;
    ctx.beginPath();
    ctx.arc(x, headY, 7 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 10, headY + 7, 20, 42);
    if (isWinView) {
      ctx.strokeStyle = state.level === 1 ? "rgba(180,220,255,0.3)" : "rgba(235,238,220,0.28)";
      ctx.lineWidth = 3;
      const spread = 3 + clap * 9;
      ctx.beginPath();
      ctx.moveTo(x - 9, headY + 11);
      ctx.lineTo(x - spread, headY - 10 - clap * 4);
      ctx.moveTo(x + 9, headY + 11);
      ctx.lineTo(x + spread, headY - 10 - clap * 4);
      ctx.stroke();
    }
  }

  const ringTop = 235 + (state.level === 2 ? Math.sin(now / 650) * 10 : 0);
  const ropeShiftX = state.level === 2 ? Math.sin(now / 900) * 28 : 0;
  ctx.fillStyle = "#b8baac";
  ctx.fillRect(70 + ropeShiftX, ringTop, 820 - ropeShiftX * 0.5, 4);
  ctx.fillStyle = "#777b6e";
  ctx.fillRect(70 + ropeShiftX, ringTop + 20, 820 - ropeShiftX * 0.5, 3);
  ctx.fillStyle = "#d7d8cb";
  ctx.fillRect(70 + ropeShiftX, ringTop + 42, 820 - ropeShiftX * 0.5, 3);
  ctx.fillStyle = "#aaaD9f";
  ctx.fillRect(70 + ropeShiftX, ringTop + 63, 820 - ropeShiftX * 0.5, 4);
  ctx.fillStyle = "rgba(220,223,205,.08)";
  ctx.fillRect(70 + ropeShiftX, ringTop + 4, 820 - ropeShiftX * 0.5, 16);
  ctx.fillRect(70 + ropeShiftX, ringTop + 23, 820 - ropeShiftX * 0.5, 19);
  ctx.fillRect(70 + ropeShiftX, ringTop + 45, 820 - ropeShiftX * 0.5, 18);

  ctx.fillStyle = "#d8fb62";
  ctx.fillRect(70 + ropeShiftX, ringTop - 7, 11, 86);
  ctx.fillStyle = "#ff5d52";
  ctx.fillRect(879 + ropeShiftX * 0.5, ringTop - 7, 11, 86);

  const playerPose = state.fighterPose === 1 ? 1 : state.blockUntil > now ? 2 : 0;
  let opponentPose = 0;
  if (state.punchActive) {
    const progress = Math.min(1, Math.max(0, (now - (state.targetAt - PUNCH_TRAVEL * 0.72)) / PUNCH_TRAVEL));
    opponentPose = progress < 0.62 ? 1 : progress < 0.85 ? 2 : 3;
  } else if (state.counterWindowUntil > now || state.feedbackUntil > now) {
    opponentPose = 3;
  }
  if (state.counterWindowUntil > now) {
    ctx.fillStyle = "rgba(216, 251, 98, 0.1)";
    ctx.fillRect(0, 0, width * 0.5, height);
    ctx.fillStyle = "#d8fb62";
    ctx.font = "800 14px 'Barlow Condensed', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("OPEN! PRESS [SPACE] TO COUNTER", width / 2, 52);
  } else if (opponentPose === 1) {
    const pulse = 0.08 + Math.sin(now / 75) * 0.04;
    ctx.fillStyle = `rgba(255, 93, 82, ${pulse})`;
    ctx.fillRect(width * 0.5, 0, width * 0.5, height);
    ctx.fillStyle = "#ff786e";
    ctx.font = "800 13px 'Barlow Condensed', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("INCOMING · [B] BLOCK / [SPACE] COUNTER", width / 2, 52);
  }
  drawPlayer(ctx, 365, 398, 1.12, playerPose, now);
  drawOpponent(ctx, 610, 397, 1.1, opponentPose, now);
  drawImpacts(ctx, now);

  if (state.lastResult && state.feedbackUntil > now) {
    const color = state.lastResult === "PERFECT" || state.lastResult === "GOOD" ? "#d8fb62" : "#ff786e";
    ctx.globalAlpha = Math.min(1, (state.feedbackUntil - now) / 280);
    ctx.fillStyle = color;
    ctx.font = "800 27px 'Barlow Condensed', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(state.lastResult, width / 2, 82);
    ctx.globalAlpha = 1;
  }

  if (state.phase === GAME_STATES.PLAYING && state.level === 2 && now >= state.countdownUntil) {
    const remaining = Math.max(0, ROUND_LENGTH - state.elapsed);
    if (remaining <= 10_000) {
      const pressure = 0.06 + Math.sin(now / 120) * 0.04;
      ctx.fillStyle = `rgba(255, 93, 82, ${pressure})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  if (state.phase === GAME_STATES.PLAYING && now < state.countdownUntil) {
    const count = Math.ceil((state.countdownUntil - now) / 1000);
    ctx.fillStyle = "rgba(11, 12, 10, 0.35)";
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.fillStyle = "#d8fb62";
    ctx.font = "800 88px 'Barlow Condensed', sans-serif";
    ctx.fillText(String(count), width / 2, height / 2 + 24);
    ctx.fillStyle = "#f1f2e9";
    ctx.font = "700 14px 'Barlow Condensed', sans-serif";
    ctx.fillText(`LEVEL 0${state.level} · GET READY`, width / 2, height / 2 - 48);
  }

  if (state.phase === GAME_STATES.START) {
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
  } else if (state.phase === GAME_STATES.WIN) {
    ctx.fillStyle = "rgba(216,251,98,.08)";
    ctx.fillRect(0, 0, width, height);
  } else if (state.phase === GAME_STATES.LOSE) {
    ctx.fillStyle = "rgba(255,93,82,.09)";
    ctx.fillRect(0, 0, width, height);
  }
}

function frame(now) {
  const delta = Math.min(100, now - state.previousFrame);
  state.previousFrame = now;
  updateGame(now);
  drawArena(now);
  if (state.phase === GAME_STATES.PLAYING) {
    state.elapsed += delta;
  }
  requestAnimationFrame(frame);
}

function openChooseLevel() {
  if (transitionTimer) {
    clearTimeout(transitionTimer);
    transitionTimer = null;
  }
  state.phase = GAME_STATES.START;
  state.punchActive = false;
  state.counterWindowUntil = 0;
  state.impacts = [];
  if (transitionOverlay) transitionOverlay.hidden = true;
  resultOverlay.hidden = true;
  if (blockButton) blockButton.disabled = true;
  punchButton.disabled = true;
  startButton.hidden = false;
  if (startOverlay) {
    startOverlay.hidden = false;
    if (startScreenButton) startScreenButton.focus();
  }
  setStatus("CHOOSE LEVEL");
}

function goToNextLevel() {
  const next = Math.min(2, state.level + 1);
  if (state.level === 1 && next === 2 && transitionOverlay) {
    resultOverlay.hidden = true;
    transitionOverlay.hidden = false;
    transitionTimer = setTimeout(() => {
      transitionTimer = null;
      transitionOverlay.hidden = true;
      startRound(2);
    }, 1500);
  } else {
    startRound(next);
  }
}

startButton.addEventListener("click", () => startRound(1));
if (startScreenButton) startScreenButton.addEventListener("click", () => startRound(1));
if (startLevel2Button) startLevel2Button.addEventListener("click", () => startRound(2));
if (nextLevelButton) nextLevelButton.addEventListener("click", goToNextLevel);
if (rematchButton) rematchButton.addEventListener("click", () => startRound(state.level));
if (chooseLevelButton) chooseLevelButton.addEventListener("click", openChooseLevel);
if (blockButton) blockButton.addEventListener("click", registerBlock);
punchButton.addEventListener("click", registerPunch);
canvas.addEventListener("pointerdown", registerPunch);
function registerHeavyAttack() {
  if (state.phase !== GAME_STATES.PLAYING) return;
  const now = performance.now();
  if (now <= state.counterWindowUntil) {
    state.counterWindowUntil = 0;
    state.attempts += 1;
    state.hits += 1;
    state.perfectHits += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const points = 175 + Math.min(state.streak - 1, 10) * 15;
    state.score += points;
    state.nextPunchAt = now + getPunchCooldown();
    state.lastResult = "HEAVY HIT!";
    state.fighterPose = 1;
    state.feedbackUntil = now + 750;
    spawnImpact(545, 286, "#ff9f43");
    timingMarker.classList.add("is-idle");
    timingLabel.textContent = "HEAVY COUNTER LANDED";
    timingLabel.classList.remove("is-ready");
    lastHitDisplay.textContent = `HEAVY +${points}`;
    coachTip.textContent = "Devastating heavy shot! Stay sharp for the next attack.";
    setStatus("HEAVY HIT!");
    updateScoreboard();
  } else {
    state.lastResult = "BLOCK/SLIP FIRST";
    state.feedbackUntil = now + 450;
    setStatus("BLOCK [B] OR SLIP [S] FIRST");
  }
}

function registerSlip() {
  if (state.phase !== GAME_STATES.PLAYING) return;
  const now = performance.now();
  state.blockUntil = now + 420;
  state.fighterPose = 2;
  if (state.punchActive) {
    const distance = Math.abs(now - state.targetAt);
    if (distance <= getBlockWindow()) {
      state.attempts += 1;
      state.hits += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      state.score += 40;
      state.punchActive = false;
      state.counterWindowUntil = now + getCounterWindow();
      state.lastResult = "SLIPPED!";
      state.feedbackUntil = now + getCounterWindow();
      spawnImpact(420, 290, "#62e6ff");
      timingMarker.classList.add("is-idle");
      timingLabel.textContent = "COUNTER [SPACE] / HEAVY [H]";
      timingLabel.classList.add("is-ready");
      lastHitDisplay.textContent = "SLIPPED +40";
      coachTip.textContent = "Clean slip! Strike back with SPACE or Heavy H.";
      setStatus("SLIPPED — COUNTER!");
      updateScoreboard();
    } else {
      state.lastResult = "TOO EARLY";
      state.feedbackUntil = now + 450;
      setStatus("SLIP AS STRIKE ARRIVES");
    }
  } else {
    state.lastResult = "SLIP";
    state.feedbackUntil = now + 300;
    setStatus("SLIPPED");
  }
}

document.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  if (event.code === "KeyB" || event.code === "ArrowLeft" || event.code === "KeyA") {
    event.preventDefault();
    registerBlock();
    return;
  }
  if (event.code === "KeyS" || event.code === "ArrowDown") {
    event.preventDefault();
    registerSlip();
    return;
  }
  if (event.code === "KeyH" || event.code === "KeyE") {
    event.preventDefault();
    registerHeavyAttack();
    return;
  }
  if (event.code !== "Space" && event.code !== "ArrowRight" && event.code !== "KeyD") return;
  if (event.target instanceof HTMLButtonElement) {
    if (event.target === punchButton) return;
    if (event.target === startButton && !startButton.hidden) return;
    if (event.target === nextLevelButton && !resultOverlay.hidden) return;
  }
  event.preventDefault();
  registerPunch();
});

requestAnimationFrame((now) => {
  state.previousFrame = now;
  frame(now);
});
