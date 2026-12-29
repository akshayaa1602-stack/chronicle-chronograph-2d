/* G0655: Chronical Chronography — 2D HTML5 Canvas Engine (Zero External Libraries) */

(() => {
  "use strict";

  const ROMAN = [
    "XII", "I", "II", "III", "IV", "V",
    "VI", "VII", "VIII", "IX", "X", "XI"
  ];
  const FOLIO_ROMAN = [
    "I", "II", "III", "IV", "V", "VI", "VII", "VIII",
    "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI"
  ];

  // DOM Elements
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const hud = document.getElementById("hud");
  const hudFooter = document.getElementById("hud-footer");
  const hudFolio = document.getElementById("hud-folio");
  const hudScore = document.getElementById("hud-score");
  const hudLives = document.getElementById("hud-lives");
  const hudBeatDot = document.getElementById("hud-beat-dot");
  const hudBeatVal = document.getElementById("hud-beat-val");
  const hudSyncText = document.getElementById("hud-sync-text");
  const hudSyncFill = document.getElementById("hud-sync-fill");
  const hudInkFill = document.getElementById("hud-ink-fill");
  const hudTimer = document.getElementById("hud-timer");
  const hudStatus = document.getElementById("hud-status");
  const hudPos = document.getElementById("hud-pos");
  const tutorialBanner = document.getElementById("tutorial-banner");
  const touchControls = document.getElementById("touch-controls");
  const touchStrikeBtn = document.getElementById("touch-strike-btn");
  const aetherFill = document.getElementById("aether-fill");
  const splitToggle = document.getElementById("split-toggle");
  const soundToggle = document.getElementById("sound-toggle");

  const titleOverlay = document.getElementById("title-overlay");
  const instructionsOverlay = document.getElementById("instructions-overlay");
  const levelOverlay = document.getElementById("level-overlay");
  const victoryOverlay = document.getElementById("victory-overlay");
  const pauseOverlay = document.getElementById("pause-overlay");
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const pauseBtn = document.getElementById("pause-btn");
  const resumeBtn = document.getElementById("resume-btn");
  const pauseRestartBtn = document.getElementById("pause-restart-btn");
  const pauseMenuBtn = document.getElementById("pause-menu-btn");
  const victoryScore = document.getElementById("victory-score");
  const victoryBest = document.getElementById("victory-best");
  const nextFolioBtn = document.getElementById("next-folio-btn");
  const victoryRetryBtn = document.getElementById("victory-retry-btn");
  const titleBest = document.getElementById("title-best");
  const selectedFolioLabel = document.getElementById("selected-folio-label");
  const finalScore = document.getElementById("final-score");
  const finalFolio = document.getElementById("final-folio");
  const finalBest = document.getElementById("final-best");
  const startBtn = document.getElementById("start-btn");
  const levelBtn = document.getElementById("level-btn");
  const instructionsBtn = document.getElementById("instructions-btn");
  const instructionsBackBtn = document.getElementById("instructions-back-btn");
  const levelPlayBtn = document.getElementById("level-play-btn");
  const levelBackBtn = document.getElementById("level-back-btn");
  const folioCards = document.querySelectorAll(".folio-card");
  const restartBtn = document.getElementById("restart-btn");

  const FOLIO_NAMES = {
    1: "Apprentice",
    2: "Scribe",
    3: "Horologist",
    4: "Archivist"
  };
  let selectedFolio = 1;

  // Audio (Web Audio API procedural clockwork sounds)
  let audioCtx = null;
  let soundEnabled = true;
  let soundVolume = 0.75;
  const volumeSlider = document.getElementById("volume-slider");

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playChime(freq, duration = 0.28, type = "triangle", gainVal = 0.14) {
    if (!soundEnabled || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal * soundVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playTick() {
    if (!soundEnabled || !audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(860, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.03);
    gain.gain.setValueAtTime(0.03 * soundVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  function playSuccess(perfect, streak) {
    const base = perfect ? 587.33 : 440;
    const boost = Math.min(streak * 18, 220);
    playChime(base + boost, perfect ? 0.42 : 0.26, "triangle", 0.15);
    if (perfect) {
      playChime((base + boost) * 1.5, 0.5, "sine", 0.09);
    }
  }

  function playMiss() {
    playChime(145, 0.32, "sawtooth", 0.1);
    playChime(108, 0.4, "triangle", 0.08);
  }

  // Offscreen parchment texture cache
  const parchmentCanvas = document.createElement("canvas");
  const pCtx = parchmentCanvas.getContext("2d");

  function buildParchmentTexture(w, h) {
    parchmentCanvas.width = Math.max(1, w);
    parchmentCanvas.height = Math.max(1, h);

    // Base warm parchment gradient
    const grad = pCtx.createRadialGradient(
      w * 0.5, h * 0.48, Math.min(w, h) * 0.12,
      w * 0.5, h * 0.5, Math.max(w, h) * 0.72
    );
    grad.addColorStop(0, "#f7ebd0");
    grad.addColorStop(0.55, "#ead4a4");
    grad.addColorStop(0.88, "#d4b479");
    grad.addColorStop(1, "#ad8648");
    pCtx.fillStyle = grad;
    pCtx.fillRect(0, 0, w, h);

    // Subtle aged speckles & fibers
    const speckleCount = Math.min(900, Math.floor((w * h) / 1400));
    for (let i = 0; i < speckleCount; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = Math.random() * 1.8 + 0.4;
      const alpha = Math.random() * 0.08;
      pCtx.fillStyle = Math.random() > 0.4
        ? `rgba(110, 74, 30, ${alpha})`
        : `rgba(255, 245, 215, ${alpha * 1.2})`;
      pCtx.beginPath();
      pCtx.arc(x, y, r, 0, Math.PI * 2);
      pCtx.fill();
    }

    // Faint manuscript ruled lines in the margins
    pCtx.strokeStyle = "rgba(130, 92, 42, 0.09)";
    pCtx.lineWidth = 1;
    const step = 34;
    for (let y = 50; y < h - 50; y += step) {
      pCtx.beginPath();
      pCtx.moveTo(42, y);
      pCtx.lineTo(w - 42, y);
      pCtx.stroke();
    }
  }

  // Viewport & sizing
  let width = 0;
  let height = 0;
  let cx = 0;
  let cy = 0;
  let radius = 160;
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cx = width / 2;
    cy = height / 2 + 4;
    radius = Math.max(96, Math.min(width, height) * 0.34);

    buildParchmentTexture(width, height);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", () => setTimeout(resize, 120));
  resize();

  const isTouchDevice = () =>
    "ontouchstart" in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 768;

  function updateTouchControls() {
    if (!touchControls) return;
    touchControls.classList.toggle("hidden", !(state.mode === "playing" && isTouchDevice()));
  }

  document.querySelectorAll(".pad-btn").forEach((btn) => {
    const dirKey = btn.dataset.dir;
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      state.keys[dirKey] = true;
      state.player.targetX = null;
      state.player.targetY = null;
    });
    const release = () => { state.keys[dirKey] = false; };
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointerleave", release);
    btn.addEventListener("pointercancel", release);
  });

  if (touchStrikeBtn) {
    touchStrikeBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      attemptStrike();
    });
  }

  // Game State
  let bestScore = Number(localStorage.getItem("g0655_best_score") || 0);
  titleBest.textContent = bestScore.toLocaleString();

  const state = {
    mode: "title", // "title" | "playing" | "gameover"
    score: 0,
    folio: 1,
    sealsInFolio: 0,
    sealsPerFolio: 6,
    lives: 3,
    maxLives: 3,
    streak: 0,
    angle: -Math.PI / 2,
    dir: 1,
    baseSpeed: 1.45, // rad/sec
    aether: 1, // 0..1 sands of time slow gauge
    slowing: false,
    targetAngle: 0,
    targetArc: 0.34, // radians half-width of tolerance
    targetType: "gold", // "gold" | "crimson" | "sapphire"
    splitActive: false,
    splitAngle: Math.PI / 2,
    splitTargetAngle: Math.PI,
    lastTickIndex: -1,
    flashAlpha: 0,
    flashColor: "#f0c954",
    shakeTime: 0,
    shakeMag: 0,
    idleTime: 0,
    elapsedTime: 0,
    inkStability: 100, // 0..100 fading marginalia ink meter
    tutorialStep: 0, // 0=move, 1=split, 2=switch, 3=relay, 4=done
    playerStatus: "Ready",
    statusTimer: 0,
    relays: [
      { id: 0, label: "I", lane: "A", angle: -Math.PI / 2, period: 2.4, phase: 0.0, state: "waiting" },
      { id: 1, label: "II", lane: "B", angle: 0, period: 3.1, phase: 0.9, state: "waiting" },
      { id: 2, label: "III", lane: "A", angle: Math.PI / 2, period: 3.8, phase: 1.8, state: "waiting" },
      { id: 3, label: "IV", lane: "B", angle: Math.PI, period: 4.5, phase: 2.7, state: "waiting" }
    ],
    mirrors: [
      { id: 0, label: "M1", key: "1", anglePos: -Math.PI * 0.78, targetAngle: 0, currentAngle: 0, active: false },
      { id: 1, label: "M2", key: "2", anglePos: -Math.PI * 0.22, targetAngle: Math.PI / 4, currentAngle: Math.PI / 4, active: false },
      { id: 2, label: "M3", key: "3", anglePos: Math.PI * 0.22, targetAngle: Math.PI / 2, currentAngle: Math.PI / 2, active: false },
      { id: 3, label: "M4", key: "4", anglePos: Math.PI * 0.78, targetAngle: Math.PI * 0.75, currentAngle: Math.PI * 0.75, active: false }
    ],
    particles: [],
    floatingTexts: [],
    inscribedMarks: [],
    keys: {},
    mouse: { x: 0, y: 0, hoverClock: false },
    player: {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      speed: 220,
      radius: 14,
      facing: 0,
      walkPhase: 0,
      moving: false,
      targetX: null,
      targetY: null,
      stepTimer: 0,
      inInkZone: false,
      mirrorCooldowns: [0, 0, 0, 0],
      relayCooldowns: [0, 0, 0, 0]
    }
  };

  function getFolioLabel(num) {
    return FOLIO_ROMAN[num - 1] || String(num);
  }

  function normalizeAngle(a) {
    const twoPi = Math.PI * 2;
    return ((a % twoPi) + twoPi) % twoPi;
  }

  function angleDiff(a, b) {
    let d = normalizeAngle(a - b);
    if (d > Math.PI) d -= Math.PI * 2;
    return Math.abs(d);
  }

  function spawnTarget(avoidAngle) {
    const minOffset = Math.PI * 0.45;
    const maxOffset = Math.PI * 1.35;
    const offset = minOffset + Math.random() * (maxOffset - minOffset);
    state.targetAngle = normalizeAngle(avoidAngle + state.dir * offset);

    // Narrow tolerance slightly as Folio increases (extra wide on Folio I tutorial)
    state.targetArc = state.folio === 1
      ? 0.42
      : Math.max(0.16, 0.34 - (state.folio - 1) * 0.02);

    const roll = Math.random();
    if (state.folio >= 2 && roll < 0.28) {
      state.targetType = "sapphire"; // refills extra sands
    } else if (state.folio >= 3 && roll < 0.52) {
      state.targetType = "crimson"; // reverses direction on hit
    } else {
      state.targetType = "gold";
    }
  }

  function addParticles(x, y, color, count = 18) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 145;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        decay: 1.2 + Math.random() * 1.1,
        size: 2 + Math.random() * 3.5,
        color
      });
    }
  }

  function addFloatingText(text, x, y, color) {
    state.floatingTexts.push({
      text,
      x,
      y,
      vy: -42,
      life: 1,
      color
    });
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function setPlayerStatus(text, duration = 1.2) {
    state.playerStatus = text;
    state.statusTimer = duration;
    if (hudStatus) hudStatus.textContent = text;
  }

  function updateHUD() {
    hudFolio.textContent = getFolioLabel(state.folio);
    hudScore.textContent = state.score.toLocaleString();
    let sealsText = "";
    for (let i = 0; i < state.maxLives; i++) {
      sealsText += i < state.lives ? "✦ " : "✧ ";
    }
    hudLives.textContent = sealsText.trim();
    if (hudSyncText) hudSyncText.textContent = `${state.sealsInFolio}/${state.sealsPerFolio}`;
    if (hudSyncFill) hudSyncFill.style.width = `${Math.round((state.sealsInFolio / state.sealsPerFolio) * 100)}%`;
    if (hudInkFill) hudInkFill.style.width = `${Math.round(Math.max(0, Math.min(100, state.inkStability)))}%`;
    if (hudTimer) hudTimer.textContent = formatTime(state.elapsedTime);
    if (hudBeatVal) {
      const bpm = Math.round(72 + (state.baseSpeed / 3.6) * 60);
      hudBeatVal.textContent = `${bpm} BPM`;
    }
    if (hudStatus) hudStatus.textContent = state.playerStatus;
    aetherFill.style.width = `${Math.round(state.aether * 100)}%`;
  }

  function startGame() {
    ensureAudio();
    state.mode = "playing";
    state.score = 0;
    state.folio = selectedFolio;
    state.sealsInFolio = 0;
    state.lives = state.maxLives;
    state.streak = 0;
    state.angle = -Math.PI / 2;
    state.dir = 1;
    state.baseSpeed = selectedFolio === 1
      ? 1.05
      : Math.min(3.6, 1.45 + (selectedFolio - 1) * 0.26);
    state.aether = 1;
    state.slowing = false;
    state.tutorialStep = selectedFolio === 1 ? 0 : 4;
    updateTutorialBanner();
    state.particles = [];
    state.floatingTexts = [];
    state.inscribedMarks = [];
    state.flashAlpha = 0;
    state.shakeTime = 0;
    state.elapsedTime = 0;
    state.inkStability = 100;
    state.splitActive = selectedFolio >= 2;
    state.relays.forEach((r, idx) => {
      r.state = "waiting";
      if (selectedFolio >= 2) {
        r.period = Math.max(1.6, 1.9 + idx * 0.45);
      } else {
        r.period = 2.4 + idx * 0.7;
      }
    });
    state.splitAngle = normalizeAngle(state.angle + Math.PI);
    state.splitTargetAngle = normalizeAngle(state.targetAngle + Math.PI);
    if (splitToggle) {
      splitToggle.textContent = state.splitActive ? "Join Hands (Q)" : "Split Hands (Q)";
      splitToggle.classList.toggle("active", state.splitActive);
    }
    setPlayerStatus(selectedFolio === 2 ? "Dual Lanes Active" : "Inscribing", 1.6);

    // Reset input & collision state cleanly on restart
    state.keys = {};
    state.player.inInkZone = false;
    state.player.mirrorCooldowns = [0, 0, 0, 0];
    state.player.relayCooldowns = [0, 0, 0, 0];

    // Place the Chronicler at the southern edge of the dial
    state.player.x = cx;
    state.player.y = cy + radius * 1.16;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.facing = -Math.PI / 2;
    state.player.targetX = null;
    state.player.targetY = null;
    state.player.moving = false;

    spawnTarget(state.angle);
    updateHUD();

    titleOverlay.classList.add("hidden");
    instructionsOverlay.classList.add("hidden");
    levelOverlay.classList.add("hidden");
    victoryOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    gameoverOverlay.classList.add("hidden");
    hud.classList.remove("hidden");
    hudFooter.classList.remove("hidden");
    updateTouchControls();
    playChime(523.25, 0.35, "triangle", 0.14);
  }

  function showVictory() {
    state.mode = "victory";
    state.slowing = false;
    if (state.score > bestScore) {
      bestScore = state.score;
      localStorage.setItem("g0655_best_score", String(bestScore));
    }
    victoryScore.textContent = state.score.toLocaleString();
    victoryBest.textContent = bestScore.toLocaleString();
    titleBest.textContent = bestScore.toLocaleString();
    const vTitle = victoryOverlay.querySelector(".gameover-title");
    if (vTitle) vTitle.textContent = `Folio ${getFolioLabel(state.folio)} Complete`;
    if (nextFolioBtn) {
      nextFolioBtn.textContent = state.folio < 2 ? "Next Folio" : "Main Menu";
    }
    hud.classList.add("hidden");
    hudFooter.classList.add("hidden");
    if (tutorialBanner) tutorialBanner.classList.add("hidden");
    updateTouchControls();
    victoryOverlay.classList.remove("hidden");
    playChime(659.25, 0.55, "sine", 0.16);
    playChime(783.99, 0.65, "triangle", 0.12);
  }

  function endGame() {
    state.mode = "gameover";
    state.slowing = false;

    if (state.score > bestScore) {
      bestScore = state.score;
      localStorage.setItem("g0655_best_score", String(bestScore));
    }

    finalScore.textContent = state.score.toLocaleString();
    finalFolio.textContent = getFolioLabel(state.folio);
    finalBest.textContent = bestScore.toLocaleString();
    titleBest.textContent = bestScore.toLocaleString();

    hud.classList.add("hidden");
    hudFooter.classList.add("hidden");
    if (tutorialBanner) tutorialBanner.classList.add("hidden");
    updateTouchControls();
    gameoverOverlay.classList.remove("hidden");
  }

  const TUTORIAL_MESSAGES = [
    "Tutorial I/IV · Move the Chronicler with WASD or Arrow Keys",
    "Tutorial II/IV · Press Q or click Split Hands to split the lap-hands",
    "Tutorial III/IV · Press 1–4 or click a Mirror Switch to rotate it 45°",
    "Tutorial IV/IV · Click or walk to a glowing SYNC! relay on the beat"
  ];

  function updateTutorialBanner() {
    if (!tutorialBanner) return;
    if (state.mode === "playing" && state.folio === 1 && state.tutorialStep < 4) {
      tutorialBanner.textContent = TUTORIAL_MESSAGES[state.tutorialStep];
      tutorialBanner.classList.remove("hidden");
    } else {
      tutorialBanner.classList.add("hidden");
    }
  }

  function advanceTutorial(stepCompleted) {
    if (state.folio !== 1 || state.tutorialStep !== stepCompleted) return;
    state.tutorialStep += 1;
    if (state.tutorialStep === 4) {
      addFloatingText("TUTORIAL COMPLETE!", cx, cy - radius * 0.35, "#805c14");
      playChime(659.25, 0.45, "sine", 0.14);
    } else {
      playChime(523.25, 0.2, "triangle", 0.1);
    }
    updateTutorialBanner();
  }

  function toggleSplitHands() {
    if (state.mode !== "playing") return;
    ensureAudio();
    state.splitActive = !state.splitActive;
    advanceTutorial(1);
    if (state.splitActive) {
      state.splitAngle = normalizeAngle(state.angle + Math.PI);
      state.splitTargetAngle = normalizeAngle(state.targetAngle + Math.PI);
      setPlayerStatus("Hands Split", 1.2);
      playChime(698.46, 0.25, "sine", 0.12);
      addParticles(cx, cy, "#4c86b8", 16);
    } else {
      setPlayerStatus("Hands Joined", 1.0);
      playChime(440, 0.2, "triangle", 0.1);
    }
    if (splitToggle) {
      splitToggle.textContent = state.splitActive ? "Join Hands (Q)" : "Split Hands (Q)";
      splitToggle.classList.toggle("active", state.splitActive);
    }
  }

  function attemptStrike() {
    if (state.mode !== "playing") return;
    ensureAudio();

    const diffPrimary = angleDiff(state.angle, state.targetAngle);
    const diffSplit = state.splitActive ? angleDiff(state.splitAngle, state.splitTargetAngle) : Infinity;
    const hitSplit = state.splitActive && diffSplit <= state.targetArc && diffSplit < diffPrimary;
    const activeAngle = hitSplit ? state.splitTargetAngle : state.targetAngle;
    const diff = hitSplit ? diffSplit : diffPrimary;
    const tx = cx + Math.cos(activeAngle) * (radius * 0.84);
    const ty = cy + Math.sin(activeAngle) * (radius * 0.84);

    if (diff <= state.targetArc) {
      const perfect = diff <= state.targetArc * 0.4;
      state.streak += 1;
      const mult = 1 + Math.floor(state.streak / 3);
      const pts = (perfect ? 150 : 100) * mult;
      state.score += pts;

      // Record inscribed golden mark on the dial
      state.inscribedMarks.push({
        angle: state.targetAngle,
        life: 1,
        color: state.targetType === "sapphire" ? "#2e6ca4" : "#c5942d"
      });
      if (state.inscribedMarks.length > 12) state.inscribedMarks.shift();

      if (state.targetType === "sapphire") {
        state.aether = Math.min(1, state.aether + 0.42);
        addFloatingText(`SANDS +${pts}`, tx, ty - 14, "#1e4268");
      } else if (state.targetType === "crimson") {
        state.dir *= -1;
        addFloatingText(`REVERSE +${pts}`, tx, ty - 14, "#8a231c");
      } else {
        state.aether = Math.min(1, state.aether + 0.14);
        addFloatingText(perfect ? `GILDED +${pts}` : `+${pts}`, tx, ty - 14, perfect ? "#805c14" : "#4e3620");
      }

      addParticles(tx, ty, perfect ? "#f0c954" : "#c5942d", perfect ? 26 : 16);
      state.inkStability = Math.min(100, state.inkStability + (perfect ? 14 : 9));
      setPlayerStatus(perfect ? "Gilded Hit!" : "Relay Synced", 1.1);
      state.flashAlpha = perfect ? 0.28 : 0.14;
      state.flashColor = perfect ? "#f0c954" : "#ffffff";
      playSuccess(perfect, state.streak);

      // Folio progression
      state.sealsInFolio += 1;
      if (state.sealsInFolio >= state.sealsPerFolio) {
        state.sealsInFolio = 0;
        state.folio += 1;
        state.baseSpeed = Math.min(3.6, state.baseSpeed + 0.26);
        addFloatingText(`FOLIO ${getFolioLabel(state.folio)}`, cx, cy - radius * 0.28, "#8a231c");
        playChime(659.25, 0.55, "sine", 0.16);
      }

      if (hitSplit) {
        state.splitTargetAngle = normalizeAngle(state.splitAngle + (-state.dir) * (Math.PI * 0.65 + Math.random() * 1.1));
      } else {
        spawnTarget(state.angle);
      }
    } else {
      // Missed strike
      state.streak = 0;
      state.lives -= 1;
      state.shakeTime = 0.24;
      state.shakeMag = 7;
      state.flashAlpha = 0.26;
      state.flashColor = "#8a231c";
      addParticles(
        cx + Math.cos(state.angle) * (radius * 0.84),
        cy + Math.sin(state.angle) * (radius * 0.84),
        "#8a231c",
        14
      );
      addFloatingText("SEAL CRACKED", cx, cy - radius * 0.18, "#8a231c");
      setPlayerStatus("Seal Cracked", 1.4);
      playMiss();

      if (state.lives <= 0) {
        updateHUD();
        endGame();
        return;
      }
    }

    updateHUD();
  }

  function togglePause() {
    if (state.mode === "playing") {
      state.mode = "paused";
      state.slowing = false;
      pauseOverlay.classList.remove("hidden");
      updateTouchControls();
      setPlayerStatus("Paused", 0);
    } else if (state.mode === "paused") {
      state.mode = "playing";
      lastTime = performance.now();
      pauseOverlay.classList.add("hidden");
      updateTouchControls();
      setPlayerStatus("Inscribing", 0);
    }
  }

  function returnToMenu() {
    state.mode = "title";
    state.slowing = false;
    pauseOverlay.classList.add("hidden");
    victoryOverlay.classList.add("hidden");
    gameoverOverlay.classList.add("hidden");
    hud.classList.add("hidden");
    hudFooter.classList.add("hidden");
    if (tutorialBanner) tutorialBanner.classList.add("hidden");
    updateTouchControls();
    titleOverlay.classList.remove("hidden");
  }

  // Input listeners
  startBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", startGame);
  if (pauseBtn) pauseBtn.addEventListener("click", (e) => { e.stopPropagation(); togglePause(); });
  if (resumeBtn) resumeBtn.addEventListener("click", togglePause);
  if (pauseRestartBtn) pauseRestartBtn.addEventListener("click", startGame);
  if (pauseMenuBtn) pauseMenuBtn.addEventListener("click", returnToMenu);
  if (victoryRetryBtn) victoryRetryBtn.addEventListener("click", startGame);
  if (nextFolioBtn) {
    nextFolioBtn.addEventListener("click", () => {
      if (state.folio < 2) {
        selectedFolio = 2;
        startGame();
      } else {
        returnToMenu();
      }
    });
  }

  if (splitToggle) {
    splitToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleSplitHands();
    });
  }

  instructionsBtn.addEventListener("click", () => {
    ensureAudio();
    playTick();
    titleOverlay.classList.add("hidden");
    instructionsOverlay.classList.remove("hidden");
  });

  instructionsBackBtn.addEventListener("click", () => {
    playTick();
    instructionsOverlay.classList.add("hidden");
    titleOverlay.classList.remove("hidden");
  });

  levelBtn.addEventListener("click", () => {
    ensureAudio();
    playTick();
    titleOverlay.classList.add("hidden");
    levelOverlay.classList.remove("hidden");
  });

  levelBackBtn.addEventListener("click", () => {
    playTick();
    levelOverlay.classList.add("hidden");
    titleOverlay.classList.remove("hidden");
  });

  levelPlayBtn.addEventListener("click", startGame);

  folioCards.forEach((card) => {
    card.addEventListener("click", () => {
      ensureAudio();
      playTick();
      selectedFolio = Number(card.dataset.folio) || 1;
      folioCards.forEach((c) => c.classList.toggle("active", c === card));
      selectedFolioLabel.textContent = `Folio ${getFolioLabel(selectedFolio)} — ${FOLIO_NAMES[selectedFolio]}`;
    });
  });

  if (volumeSlider) {
    volumeSlider.addEventListener("input", () => {
      soundVolume = Number(volumeSlider.value) / 100;
      if (soundVolume > 0 && !soundEnabled) {
        soundEnabled = true;
        soundToggle.classList.remove("muted");
      }
    });
  }

  soundToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    soundEnabled = !soundEnabled;
    soundToggle.classList.toggle("muted", !soundEnabled);
  });

  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    state.mouse.x = e.clientX - rect.left;
    state.mouse.y = e.clientY - rect.top;
    const dist = Math.hypot(state.mouse.x - cx, state.mouse.y - cy);
    state.mouse.hoverClock = dist <= radius * 1.05;
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button === 2 || state.mode !== "playing") return;
    ensureAudio();
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const dist = Math.hypot(mx - cx, my - cy);

    if (dist <= radius * 1.06) {
      // Clicking the clock mechanism activates/strikes the seal
      attemptStrike();
    } else {
      // Check if clicking a cardinal relay station
      const rDist = radius * 1.12;
      let hitRelay = null;
      for (const r of state.relays) {
        const rx = cx + Math.cos(r.angle) * rDist;
        const ry = cy + Math.sin(r.angle) * rDist;
        if (Math.hypot(mx - rx, my - ry) <= 28) {
          hitRelay = r;
          break;
        }
      }
      if (hitRelay) {
        trySyncRelay(hitRelay);
      } else {
        // Check if clicking a rotating mirror panel switch
        const mDist = Math.min(width, height) * 0.44;
        let hitMirror = null;
        for (const m of state.mirrors) {
          const mx2 = cx + Math.cos(m.anglePos) * mDist;
          const my2 = cy + Math.sin(m.anglePos) * mDist;
          if (Math.hypot(mx - mx2, my - my2) <= 32) {
            hitMirror = m;
            break;
          }
        }
        if (hitMirror) {
          toggleMirrorPanel(hitMirror);
        } else {
          // Clicking elsewhere moves the Chronicler toward that point
          const pad = 42;
          state.player.targetX = Math.max(pad, Math.min(width - pad, mx));
          state.player.targetY = Math.max(pad + 36, Math.min(height - pad - 36, my));
          addParticles(state.player.targetX, state.player.targetY, "#c5942d", 6);
        }
      }
    }
  });

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(k)) {
      if (state.mode === "playing") e.preventDefault();
      state.keys[k] = true;
      state.player.targetX = null;
      state.player.targetY = null;
    }
    if (e.code === "Space" || e.code === "Enter") {
      if (state.mode === "playing") {
        e.preventDefault();
        if (!e.repeat) attemptStrike();
      } else if (state.mode === "title" && e.code === "Space") {
        e.preventDefault();
        startGame();
      } else if (state.mode === "gameover" && e.code === "Space") {
        e.preventDefault();
        startGame();
      }
    } else if (e.key === "Shift") {
      state.slowing = true;
    } else if (k === "q") {
      if (!e.repeat) toggleSplitHands();
    } else if (["1", "2", "3", "4"].includes(k)) {
      if (state.mode === "playing" && !e.repeat) {
        const m = state.mirrors[Number(k) - 1];
        if (m) toggleMirrorPanel(m);
      }
    } else if (k === "p") {
      if (!e.repeat && (state.mode === "playing" || state.mode === "paused")) togglePause();
    } else if (e.key === "Escape") {
      if (!instructionsOverlay.classList.contains("hidden") || !levelOverlay.classList.contains("hidden")) {
        instructionsOverlay.classList.add("hidden");
        levelOverlay.classList.add("hidden");
        titleOverlay.classList.remove("hidden");
      } else if (state.mode === "playing" || state.mode === "paused") {
        togglePause();
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    state.keys[k] = false;
    if (e.key === "Shift") {
      state.slowing = false;
    }
  });

  // Drawing Helpers
  // Animated interlocking antique clock gears behind the dial
  function drawGear(x, y, outerR, teeth, angle, color, strokeColor) {
    const innerR = outerR * 0.82;
    const hubR = outerR * 0.28;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = a0 + (0.28 / teeth) * Math.PI * 2;
      const a2 = a0 + (0.5 / teeth) * Math.PI * 2;
      const a3 = a0 + (0.78 / teeth) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
      ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner spoke cutout illusion
    ctx.beginPath();
    ctx.arc(0, 0, innerR * 0.72, 0, Math.PI * 2);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    for (let s = 0; s < 5; s++) {
      const sa = (s / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * hubR, Math.sin(sa) * hubR);
      ctx.lineTo(Math.cos(sa) * innerR * 0.72, Math.sin(sa) * innerR * 0.72);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(0, 0, hubR, 0, Math.PI * 2);
    ctx.fillStyle = strokeColor;
    ctx.fill();
    ctx.restore();
  }

  function drawBackgroundGears() {
    const t = state.idleTime;
    const brassFill = "rgba(197, 148, 45, 0.22)";
    const brassEdge = "rgba(128, 92, 20, 0.36)";
    drawGear(cx - radius * 1.15, cy - radius * 0.62, radius * 0.48, 14, t * 0.22, brassFill, brassEdge);
    drawGear(cx + radius * 1.18, cy + radius * 0.52, radius * 0.58, 16, -t * 0.18, brassFill, brassEdge);
    drawGear(cx + radius * 1.05, cy - radius * 0.78, radius * 0.34, 10, t * 0.34, brassFill, brassEdge);
    drawGear(cx - radius * 1.08, cy + radius * 0.72, radius * 0.38, 12, -t * 0.28, brassFill, brassEdge);
  }

  function trySyncRelay(relay) {
    const rDist = radius * 1.12;
    const rx = cx + Math.cos(relay.angle) * rDist;
    const ry = cy + Math.sin(relay.angle) * rDist;

    // Master beat timing window (tighter on Folio II+)
    const beatPhase = (state.idleTime * 1.4) % 1;
    const windowSize = state.folio >= 2 ? 0.24 : 0.30;
    const onBeat = beatPhase <= windowSize || beatPhase >= (1 - windowSize);

    if (relay.state === "active" && onBeat) {
      relay.state = "synced";
      advanceTutorial(3);
      state.streak += 1;
      state.score += 300;
      state.aether = Math.min(1, state.aether + 0.25);
      state.inkStability = Math.min(100, state.inkStability + 24);
      state.flashAlpha = 0.22;
      state.flashColor = "#f0c954";
      addParticles(rx, ry, "#f0c954", 26);
      addFloatingText(`ON BEAT! RELAY ${relay.label} [LANE ${relay.lane}] +300`, rx, ry - 24, "#1e4268");
      setPlayerStatus(`Lane ${relay.lane} Synced!`, 1.3);
      playSuccess(true, state.streak + 2);

      // Dual-lane harmony bonus when both Lane A (Gold) and Lane B (Sapphire) have a synced relay
      const laneASynced = state.relays.some((r) => r.lane === "A" && r.state === "synced");
      const laneBSynced = state.relays.some((r) => r.lane === "B" && r.state === "synced");
      if (laneASynced && laneBSynced && !state.relays.every((r) => r.state === "synced")) {
        state.score += 150;
        addFloatingText("DUAL-LANE HARMONY +150", cx, cy + radius * 0.34, "#1e4268");
      }

      // Check if all 4 relays are synchronized (Win condition for every Folio)
      if (state.relays.every((r) => r.state === "synced")) {
        state.score += 500;
        updateHUD();
        showVictory();
        return;
      }
      updateHUD();
    } else if (relay.state === "active" && !onBeat) {
      state.streak = 0;
      state.shakeTime = 0.16;
      state.shakeMag = 4;
      state.flashAlpha = 0.16;
      state.flashColor = "#8a231c";
      addParticles(rx, ry, "#8a231c", 10);
      addFloatingText("OFF BEAT!", rx, ry - 22, "#8a231c");
      setPlayerStatus("Off Beat", 1.1);
      playMiss();
      updateHUD();
    } else if (relay.state === "waiting") {
      addFloatingText("NOT ACTIVE", rx, ry - 20, "#8a231c");
      setPlayerStatus("Relay Waiting", 0.9);
      playTick();
    }
  }

  function updateRelays() {
    if (state.mode !== "playing") return;
    for (const r of state.relays) {
      if (r.state === "synced") continue;
      const cycle = ((state.elapsedTime + r.phase) % r.period) / r.period;
      // Active window occupies the final 35% of each relay's staggered cycle
      r.state = cycle >= 0.65 ? "active" : "waiting";
      r.progress = cycle;
    }
  }

  // Multiple Staggered Relay Stations positioned around the outer bezel
  function toggleMirrorPanel(mirror) {
    ensureAudio();
    // Flip switch ON/OFF and rotate connected mirror by exactly 45°
    mirror.active = !mirror.active;
    advanceTutorial(2);
    mirror.targetAngle += Math.PI / 4;
    const deg = Math.round(((mirror.targetAngle * 180) / Math.PI) % 360);
    const mDist = Math.min(width, height) * 0.44;
    const mx = cx + Math.cos(mirror.anglePos) * mDist;
    const my = cy + Math.sin(mirror.anglePos) * mDist;
    const stateLabel = mirror.active ? "ON" : "OFF";
    const burstColor = mirror.active ? "#f0c954" : "#8a231c";

    addParticles(mx, my, burstColor, mirror.active ? 14 : 8);
    addFloatingText(`${mirror.label} ${stateLabel} · ${deg}°`, mx, my - 30, mirror.active ? "#1e4268" : "#8a231c");
    setPlayerStatus(`${mirror.label} ${stateLabel} (${deg}°)`, 1.1);

    if (mirror.active) {
      playChime(587.33, 0.16, "triangle", 0.12);
      playChime(880, 0.18, "sine", 0.08);
    } else {
      playChime(320, 0.12, "triangle", 0.1);
    }
  }

  function updateMirrors(dt) {
    for (const m of state.mirrors) {
      const diff = m.targetAngle - m.currentAngle;
      if (Math.abs(diff) > 0.002) {
        m.currentAngle += diff * Math.min(1, dt * 10);
      } else {
        m.currentAngle = m.targetAngle;
      }
    }
  }

  function drawMirrorPanels() {
    const mDist = Math.min(width, height) * 0.44;
    ctx.save();
    for (const m of state.mirrors) {
      const mx = cx + Math.cos(m.anglePos) * mDist;
      const my = cy + Math.sin(m.anglePos) * mDist;
      const deg = Math.round(((m.targetAngle * 180) / Math.PI) % 360);

      // Subtle brass base plate (switch housing)
      ctx.save();
      ctx.translate(mx, my);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(230, 207, 160, 0.78)";
      ctx.fill();
      ctx.strokeStyle = "#805c14";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Rotating mirror panel (smoothly interpolated 45° steps)
      ctx.save();
      ctx.rotate(m.currentAngle);

      // Mirror frame shadow
      ctx.fillStyle = "rgba(43, 29, 14, 0.25)";
      ctx.fillRect(-20, -4, 40, 10);

      // Brass panel backing
      ctx.fillStyle = "#c5942d";
      ctx.strokeStyle = "#2b1d0e";
      ctx.lineWidth = 1.5;
      ctx.fillRect(-22, -6, 44, 12);
      ctx.strokeRect(-22, -6, 44, 12);

      // Reflective silver-sapphire mirror glass strip
      const gGrad = ctx.createLinearGradient(-18, -3, 18, 3);
      gGrad.addColorStop(0, "#d7eeff");
      gGrad.addColorStop(0.5, "#6aa5db");
      gGrad.addColorStop(1, "#eaf6ff");
      ctx.fillStyle = gGrad;
      ctx.fillRect(-19, -3, 38, 6);

      // Corner rivets
      ctx.fillStyle = "#f0c954";
      ctx.beginPath();
      ctx.arc(-19, 0, 2, 0, Math.PI * 2);
      ctx.arc(19, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Label & angle caption
      ctx.fillStyle = "#2b1d0e";
      ctx.font = 'bold 10px "Palatino Linotype", Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const stateLabel = m.active ? "ON" : "OFF";
      ctx.fillText(`${m.label} [${m.key}] ${stateLabel} · ${deg}°`, 0, 35);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawRelayStations() {
    const rDist = radius * 1.12;

    ctx.save();
    ctx.translate(cx, cy);

    // Engraved golden conduit ring linking all relay stations
    ctx.beginPath();
    ctx.arc(0, 0, rDist, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(197, 148, 45, 0.38)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    state.relays.forEach((r) => {
      const sx = Math.cos(r.angle) * rDist;
      const sy = Math.sin(r.angle) * rDist;
      const isSynced = r.state === "synced";
      const isActive = r.state === "active";

      // Conduit spoke to the main bezel
      ctx.beginPath();
      ctx.moveTo(Math.cos(r.angle) * (radius * 1.03), Math.sin(r.angle) * (radius * 1.03));
      ctx.lineTo(sx, sy);
      ctx.strokeStyle = isSynced
        ? "rgba(76, 134, 184, 0.9)"
        : (isActive ? "rgba(240, 201, 84, 0.95)" : "rgba(128, 92, 20, 0.4)");
      ctx.lineWidth = (isSynced || isActive) ? 3 : 2;
      ctx.stroke();

      // Relay outer glow when active or synced
      if (isActive || isSynced) {
        const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, 28);
        glow.addColorStop(0, isSynced ? "rgba(76, 134, 184, 0.65)" : "rgba(240, 201, 84, 0.72)");
        glow.addColorStop(1, "rgba(240, 201, 84, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, sy, 28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Staggered activation progress arc around the housing
      if (!isSynced && typeof r.progress === "number") {
        ctx.beginPath();
        ctx.arc(sx, sy, 16, -Math.PI / 2, -Math.PI / 2 + r.progress * Math.PI * 2);
        ctx.strokeStyle = isActive ? "#f0c954" : "rgba(138, 35, 28, 0.55)";
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Relay brass housing
      ctx.beginPath();
      ctx.arc(sx, sy, 12.5, 0, Math.PI * 2);
      ctx.fillStyle = isSynced ? "#d8ecff" : (isActive ? "#fff3c2" : "#e6cfa0");
      ctx.fill();
      ctx.strokeStyle = isSynced ? "#1e4268" : (isActive ? "#c5942d" : "#805c14");
      ctx.lineWidth = 2;
      ctx.stroke();

      // Relay jewel core / checkmark
      if (isSynced) {
        ctx.fillStyle = "#1e4268";
        ctx.font = 'bold 12px Georgia, serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("✓", sx, sy + 0.5);
      } else {
        ctx.beginPath();
        ctx.arc(sx, sy, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = isActive ? "#f0c954" : "#8a231c";
        ctx.fill();
        ctx.strokeStyle = "#2b1d0e";
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Status caption directly beside each relay
      ctx.fillStyle = isSynced ? "#1e4268" : (isActive ? "#805c14" : "#5e3b10");
      ctx.font = 'bold 10px "Palatino Linotype", Georgia, serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const labelY = sy + (r.angle === -Math.PI / 2 ? -24 : 24);
      const statusText = isSynced ? `${r.label}: SYNCED` : (isActive ? `${r.label}: SYNC!` : `${r.label}: WAIT`);
      ctx.fillText(statusText, sx, labelY);
    });

    ctx.restore();
  }

  function drawClockDecor() {
    drawRelayStations();
    ctx.save();
    ctx.translate(cx, cy);

    // Subtle astrolabe outer rays
    ctx.strokeStyle = "rgba(128, 92, 20, 0.2)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (radius * 1.04), Math.sin(a) * (radius * 1.04));
      ctx.lineTo(Math.cos(a) * (radius * 1.16), Math.sin(a) * (radius * 1.16));
      ctx.stroke();
    }

    // Outer gilt shadow ring
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.05, 0, Math.PI * 2);
    ctx.strokeStyle = "#805c14";
    ctx.lineWidth = 6;
    ctx.stroke();

    // Main antique clock face disc
    const faceGrad = ctx.createRadialGradient(0, -radius * 0.15, radius * 0.08, 0, 0, radius * 1.02);
    faceGrad.addColorStop(0, "#fcf3dc");
    faceGrad.addColorStop(0.68, "#eed8a6");
    faceGrad.addColorStop(1, "#cfa966");
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.02, 0, Math.PI * 2);
    ctx.fillStyle = faceGrad;
    ctx.fill();

    // Double golden bezel
    ctx.strokeStyle = "#c5942d";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.96, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(43, 29, 14, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner track ring where the seal sits
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(128, 92, 20, 0.32)";
    ctx.lineWidth = 16;
    ctx.stroke();

    // Minute / tick marks
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const isHour = i % 5 === 0;
      const r1 = radius * (isHour ? 0.90 : 0.93);
      const r2 = radius * 0.96;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.strokeStyle = isHour ? "#2b1d0e" : "rgba(43, 29, 14, 0.45)";
      ctx.lineWidth = isHour ? 2.5 : 1;
      ctx.stroke();
    }

    // Roman numerals
    ctx.fillStyle = "#2b1d0e";
    ctx.font = `bold ${Math.max(12, Math.round(radius * 0.105))}px "Palatino Linotype", Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI / 2 + (i / 12) * Math.PI * 2;
      const rx = Math.cos(a) * (radius * 0.67);
      const ry = Math.sin(a) * (radius * 0.67);
      ctx.fillText(ROMAN[i], rx, ry);
    }

    // Inner rotating concentric gear ring inside the dial
    drawGear(0, 0, radius * 0.52, 24, -state.idleTime * 0.14, "rgba(197, 148, 45, 0.12)", "rgba(128, 92, 20, 0.28)");

    // Inner ornate compass star
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.5, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(197, 148, 45, 0.65)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.save();
    ctx.rotate(state.idleTime * 0.08);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.46);
      ctx.lineTo(radius * 0.06, -radius * 0.1);
      ctx.lineTo(0, -radius * 0.16);
      ctx.lineTo(-radius * 0.06, -radius * 0.1);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0
        ? "rgba(197, 148, 45, 0.42)"
        : "rgba(138, 35, 28, 0.25)";
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  function drawTargetSeal() {
    if (state.mode !== "playing") return;

    const arcRadius = radius * 0.84;
    const start = state.targetAngle - state.targetArc;
    const end = state.targetAngle + state.targetArc;

    let outerColor = "#c5942d";
    let glowColor = "rgba(240, 201, 84, 0.45)";
    let badgeColor = "#f0c954";
    if (state.targetType === "sapphire") {
      outerColor = "#1e4268";
      glowColor = "rgba(76, 134, 184, 0.45)";
      badgeColor = "#6aa5db";
    } else if (state.targetType === "crimson") {
      outerColor = "#8a231c";
      glowColor = "rgba(184, 51, 42, 0.45)";
      badgeColor = "#d95045";
    }

    ctx.save();
    ctx.translate(cx, cy);

    // Glow arc
    ctx.beginPath();
    ctx.arc(0, 0, arcRadius, start, end);
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 28;
    ctx.lineCap = "round";
    ctx.stroke();

    // Solid target arc
    ctx.beginPath();
    ctx.arc(0, 0, arcRadius, start, end);
    ctx.strokeStyle = outerColor;
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.stroke();

    // Center gilded jewel on the target
    const tx = Math.cos(state.targetAngle) * arcRadius;
    const ty = Math.sin(state.targetAngle) * arcRadius;
    const pulse = 1 + Math.sin(state.idleTime * 6.5) * 0.14;

    ctx.beginPath();
    ctx.arc(tx, ty, 7.5 * pulse, 0, Math.PI * 2);
    ctx.fillStyle = badgeColor;
    ctx.fill();
    ctx.strokeStyle = "#2b1d0e";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Secondary Sapphire Split Target & Relay Connection
    if (state.splitActive) {
      const sStart = state.splitTargetAngle - state.targetArc;
      const sEnd = state.splitTargetAngle + state.targetArc;
      ctx.beginPath();
      ctx.arc(0, 0, arcRadius * 0.86, sStart, sEnd);
      ctx.strokeStyle = "rgba(76, 134, 184, 0.45)";
      ctx.lineWidth = 22;
      ctx.lineCap = "round";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, arcRadius * 0.86, sStart, sEnd);
      ctx.strokeStyle = "#1e4268";
      ctx.lineWidth = 11;
      ctx.lineCap = "round";
      ctx.stroke();

      const stx = Math.cos(state.splitTargetAngle) * (arcRadius * 0.86);
      const sty = Math.sin(state.splitTargetAngle) * (arcRadius * 0.86);
      ctx.beginPath();
      ctx.arc(stx, sty, 6.5 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = "#6aa5db";
      ctx.fill();
      ctx.strokeStyle = "#2b1d0e";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Visual link from primary hand to East relay, split hand to West relay
      const rRelay = radius * 1.12;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.8;

      ctx.beginPath();
      ctx.moveTo(Math.cos(state.angle) * (radius * 0.88), Math.sin(state.angle) * (radius * 0.88));
      ctx.lineTo(rRelay, 0);
      ctx.strokeStyle = "rgba(240, 201, 84, 0.72)";
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(Math.cos(state.splitAngle) * (radius * 0.78), Math.sin(state.splitAngle) * (radius * 0.78));
      ctx.lineTo(-rRelay, 0);
      ctx.strokeStyle = "rgba(76, 134, 184, 0.8)";
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawInscribedMarks() {
    ctx.save();
    ctx.translate(cx, cy);
    for (const m of state.inscribedMarks) {
      const mx = Math.cos(m.angle) * (radius * 0.84);
      const my = Math.sin(m.angle) * (radius * 0.84);
      ctx.beginPath();
      ctx.arc(mx, my, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = m.color;
      ctx.globalAlpha = Math.max(0.18, m.life * 0.65);
      ctx.fill();
    }
    ctx.restore();
  }

  // Fading marginalia ink zones spreading inward as Ink Stability drops
  function drawMarginaliaInkZones() {
    const spread = Math.max(0, Math.min(1, 1 - state.inkStability / 100));
    if (spread <= 0.02) return;

    const maxR = Math.min(width, height) * (0.20 + spread * 0.44);
    const pulse = 1 + Math.sin(state.idleTime * 2.2) * 0.04;
    const corners = [
      [0, 0],
      [width, 0],
      [0, height],
      [width, height]
    ];

    ctx.save();
    for (const [cx0, cy0] of corners) {
      const r = maxR * pulse;
      const g = ctx.createRadialGradient(cx0, cy0, r * 0.12, cx0, cy0, r);
      g.addColorStop(0, `rgba(38, 22, 12, ${0.18 + spread * 0.56})`);
      g.addColorStop(0.65, `rgba(88, 42, 22, ${0.08 + spread * 0.24})`);
      g.addColorStop(1, "rgba(88, 42, 22, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx0, cy0, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawClockHand() {
    const beatPulse = Math.max(0, 1 - ((state.idleTime * 1.4) % 1) * 1.6);

    ctx.save();
    ctx.translate(cx, cy);

    // Secondary slow antique hour hand
    ctx.save();
    ctx.rotate(state.angle * 0.12 - Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(-radius * 0.1, 0);
    ctx.lineTo(radius * 0.42, -3.5);
    ctx.lineTo(radius * 0.52, 0);
    ctx.lineTo(radius * 0.42, 3.5);
    ctx.closePath();
    ctx.fillStyle = "#4e3620";
    ctx.fill();
    ctx.strokeStyle = "#c5942d";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Secondary fine crimson filigree needle
    ctx.save();
    ctx.rotate(-state.angle * 0.5 + Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(-radius * 0.2, 0);
    ctx.lineTo(radius * 0.72, 0);
    ctx.strokeStyle = "rgba(138, 35, 28, 0.65)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // Split Lap-Hand (Sapphire counter-rotating hand)
    if (state.splitActive) {
      ctx.save();
      ctx.rotate(state.splitAngle);
      ctx.beginPath();
      ctx.moveTo(-radius * 0.14, 0);
      ctx.lineTo(radius * 0.56, -3.5);
      ctx.lineTo(radius * 0.78, 0);
      ctx.lineTo(radius * 0.56, 3.5);
      ctx.closePath();
      const sGrad = ctx.createLinearGradient(-radius * 0.12, 0, radius * 0.78, 0);
      sGrad.addColorStop(0, "#102840");
      sGrad.addColorStop(0.5, "#1e4268");
      sGrad.addColorStop(1, "#6aa5db");
      ctx.fillStyle = sGrad;
      ctx.fill();
      ctx.strokeStyle = "#f0c954";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    ctx.rotate(state.angle);

    // Hand shadow
    ctx.save();
    ctx.translate(3, 4);
    ctx.beginPath();
    ctx.moveTo(-radius * 0.16, 0);
    ctx.lineTo(radius * 0.88, 0);
    ctx.strokeStyle = "rgba(43, 29, 14, 0.25)";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();

    // Main antique brass pointer
    ctx.beginPath();
    ctx.moveTo(-radius * 0.18, 0);
    ctx.lineTo(radius * 0.64, -4);
    ctx.lineTo(radius * 0.90, 0);
    ctx.lineTo(radius * 0.64, 4);
    ctx.closePath();
    const handGrad = ctx.createLinearGradient(-radius * 0.15, 0, radius * 0.9, 0);
    handGrad.addColorStop(0, "#5e3b10");
    handGrad.addColorStop(0.5, "#c5942d");
    handGrad.addColorStop(1, "#f0c954");
    ctx.fillStyle = handGrad;
    ctx.fill();
    ctx.strokeStyle = "#2b1d0e";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Center crimson wax pivot cap & Master Beat Indicator
    if (beatPulse > 0.02) {
      ctx.beginPath();
      ctx.arc(0, 0, 12 + (1 - beatPulse) * 24, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(240, 201, 84, ${beatPulse * 0.75})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(0, 0, 12 + beatPulse * 2, 0, Math.PI * 2);
    ctx.fillStyle = "#8a231c";
    ctx.fill();
    ctx.strokeStyle = "#f0c954";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, 4.5 + beatPulse * 1.5, 0, Math.PI * 2);
    ctx.fillStyle = beatPulse > 0.4 ? "#fff4bd" : "#f0c954";
    ctx.fill();

    ctx.restore();
  }

  function drawPlayer() {
    if (state.mode !== "playing") return;
    const p = state.player;
    const bob = p.moving ? Math.sin(p.walkPhase * 12) * 3 : Math.sin(state.idleTime * 2.6) * 1.2;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Subtle target ring if mouse-moving
    if (p.targetX !== null && p.targetY !== null) {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.beginPath();
      ctx.arc(p.targetX, p.targetY, 7 + Math.sin(state.idleTime * 8) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(197, 148, 45, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Ground shadow
    ctx.beginPath();
    ctx.ellipse(0, 12, 11, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(43, 29, 14, 0.28)";
    ctx.fill();

    // Flowing medieval cloak
    ctx.translate(0, bob);
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(13, 0, 11, 12);
    ctx.quadraticCurveTo(0, 15, -11, 12);
    ctx.quadraticCurveTo(-13, 0, 0, -14);
    ctx.closePath();
    ctx.fillStyle = "#1e4268";
    ctx.fill();
    ctx.strokeStyle = "#f0c954";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Hood / head
    ctx.beginPath();
    ctx.arc(0, -11, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = "#8a231c";
    ctx.fill();
    ctx.strokeStyle = "#f0c954";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Golden lantern held toward facing direction
    const lx = Math.cos(p.facing) * 14;
    const ly = Math.sin(p.facing) * 10;
    const lanternGlow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 18);
    lanternGlow.addColorStop(0, "rgba(240, 201, 84, 0.75)");
    lanternGlow.addColorStop(1, "rgba(240, 201, 84, 0)");
    ctx.fillStyle = lanternGlow;
    ctx.beginPath();
    ctx.arc(lx, ly, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(lx, ly, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = "#fff3b8";
    ctx.fill();
    ctx.strokeStyle = "#2b1d0e";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  function updatePlayer(dt) {
    const p = state.player;
    let dx = 0;
    let dy = 0;

    if (state.keys.arrowleft || state.keys.a) dx -= 1;
    if (state.keys.arrowright || state.keys.d) dx += 1;
    if (state.keys.arrowup || state.keys.w) dy -= 1;
    if (state.keys.arrowdown || state.keys.s) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      p.vx = (dx / len) * p.speed;
      p.vy = (dy / len) * p.speed;
      p.facing = Math.atan2(dy, dx);
      p.moving = true;
    } else if (p.targetX !== null && p.targetY !== null) {
      const tx = p.targetX - p.x;
      const ty = p.targetY - p.y;
      const dist = Math.hypot(tx, ty);
      if (dist > 6) {
        p.vx = (tx / dist) * p.speed;
        p.vy = (ty / dist) * p.speed;
        p.facing = Math.atan2(ty, tx);
        p.moving = true;
      } else {
        p.x = p.targetX;
        p.y = p.targetY;
        p.targetX = null;
        p.targetY = null;
        p.vx = 0;
        p.vy = 0;
        p.moving = false;
      }
    } else {
      p.vx = 0;
      p.vy = 0;
      p.moving = false;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Keep player inside single-screen golden border
    const padX = 42;
    const padTop = 86;
    const padBottom = 78;
    p.x = Math.max(padX, Math.min(width - padX, p.x));
    p.y = Math.max(padTop, Math.min(height - padBottom, p.y));

    if (p.moving) {
      advanceTutorial(0);
      p.walkPhase += dt;
      p.stepTimer -= dt;
      if (p.stepTimer <= 0) {
        p.stepTimer = 0.16;
        addParticles(p.x, p.y + 10, "rgba(197, 148, 45, 0.7)", 1);
      }
    }

    if (hudPos) {
      hudPos.textContent = `${Math.round(p.x)}, ${Math.round(p.y)}`;
    }

    checkCollisions(dt);
  }

  function checkCollisions(dt) {
    const p = state.player;
    const pr = p.radius;

    // 1. Central hub pivot solid collision pushback
    const hubDist = Math.hypot(p.x - cx, p.y - cy);
    const minHubDist = pr + 14;
    if (hubDist > 0 && hubDist < minHubDist) {
      const nx = (p.x - cx) / hubDist;
      const ny = (p.y - cy) / hubDist;
      p.x = cx + nx * minHubDist;
      p.y = cy + ny * minHubDist;
    }

    // 2. Player <-> Relay stations collision
    const rDist = radius * 1.12;
    for (let i = 0; i < state.relays.length; i++) {
      if (p.relayCooldowns[i] > 0) p.relayCooldowns[i] -= dt;
      const r = state.relays[i];
      const rx = cx + Math.cos(r.angle) * rDist;
      const ry = cy + Math.sin(r.angle) * rDist;
      if (Math.hypot(p.x - rx, p.y - ry) <= pr + 16 && p.relayCooldowns[i] <= 0) {
        if (r.state === "active") {
          trySyncRelay(r);
          p.relayCooldowns[i] = 0.85;
        }
      }
    }

    // 3. Player <-> Mirror panel switches collision
    const mDist = Math.min(width, height) * 0.44;
    for (let i = 0; i < state.mirrors.length; i++) {
      if (p.mirrorCooldowns[i] > 0) p.mirrorCooldowns[i] -= dt;
      const m = state.mirrors[i];
      const mx = cx + Math.cos(m.anglePos) * mDist;
      const my = cy + Math.sin(m.anglePos) * mDist;
      if (Math.hypot(p.x - mx, p.y - my) <= pr + 22 && p.mirrorCooldowns[i] <= 0) {
        toggleMirrorPanel(m);
        p.mirrorCooldowns[i] = 0.7;
      }
    }

    // 4. Player <-> Marginalia ink zones collision
    const spread = Math.max(0, Math.min(1, 1 - state.inkStability / 100));
    const inkRadius = Math.min(width, height) * (0.20 + spread * 0.44) * 0.78;
    const corners = [
      [0, 0],
      [width, 0],
      [0, height],
      [width, height]
    ];
    p.inInkZone = false;
    if (spread > 0.04) {
      for (const [cx0, cy0] of corners) {
        if (Math.hypot(p.x - cx0, p.y - cy0) < inkRadius) {
          p.inInkZone = true;
          break;
        }
      }
    }
    if (p.inInkZone) {
      state.inkStability = Math.max(0, state.inkStability - 4.2 * dt);
      if (state.statusTimer <= 0 && hudStatus) hudStatus.textContent = "In Ink Zone!";
    }
  }

  function drawParticles() {
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawFloatingTexts() {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const ft of state.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life);
      ctx.font = 'bold 16px "Palatino Linotype", Georgia, serif';
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  // Main Loop
  let lastTime = performance.now();

  function loop(now) {
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = state.mode === "paused" ? 0 : Math.min(rawDt, 0.05);
    state.idleTime += dt;

    // Update
    if (state.mode === "playing") {
      state.elapsedTime += dt;
      if (hudTimer) hudTimer.textContent = formatTime(state.elapsedTime);

      let speedFactor = 1;
      if (state.slowing && state.aether > 0.02) {
        speedFactor = 0.44;
        state.aether = Math.max(0, state.aether - dt * 0.55);
        if (state.statusTimer <= 0 && hudStatus) hudStatus.textContent = "Slowing Time";
      } else {
        state.aether = Math.min(1, state.aether + dt * 0.09);
        if (state.statusTimer > 0) {
          state.statusTimer -= dt;
        } else if (hudStatus) {
          hudStatus.textContent = state.player.moving ? "Moving" : "Inscribing";
        }
      }

      if (hudBeatDot) {
        const beatPhase = (state.idleTime * 1.4) % 1;
        hudBeatDot.classList.toggle("pulse", beatPhase < 0.22);
      }

      state.angle = normalizeAngle(state.angle + state.dir * state.baseSpeed * speedFactor * dt);
      if (state.splitActive) {
        state.splitAngle = normalizeAngle(state.splitAngle - state.dir * state.baseSpeed * speedFactor * 0.92 * dt);
      }

      const tickIndex = Math.floor((state.angle / (Math.PI * 2)) * 12);
      if (tickIndex !== state.lastTickIndex) {
        state.lastTickIndex = tickIndex;
        playTick();
      }

      // Gradually drain ink stability as fading marginalia ink spreads (gentle on Folio I, brisk on Folio II+)
      const drainRate = state.folio === 1
        ? 0.8
        : (state.folio === 2 ? 3.6 : 4.2 + (state.folio - 3) * 0.65);
      state.inkStability = Math.max(0, state.inkStability - drainRate * dt);
      if (hudInkFill) hudInkFill.style.width = `${Math.round(state.inkStability)}%`;
      if (state.inkStability <= 0) {
        setPlayerStatus("Ink Faded!", 0);
        endGame();
        return;
      }

      aetherFill.style.width = `${Math.round(state.aether * 100)}%`;
      updateRelays();
      updateMirrors(dt);
      updatePlayer(dt);
    } else if (state.mode !== "paused") {
      // Gentle ambient sweep on title / gameover / victory
      state.angle = normalizeAngle(state.angle + dt * 0.35);
    }

    // Decay particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= p.decay * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    // Decay floating texts
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt * 1.15;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    // Decay screen flash & shake
    if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 1.2);
    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);

    // Render
    ctx.save();
    if (state.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * state.shakeMag * 2;
      const sy = (Math.random() - 0.5) * state.shakeMag * 2;
      ctx.translate(sx, sy);
    }

    ctx.drawImage(parchmentCanvas, 0, 0, width, height);

    drawMarginaliaInkZones();
    drawBackgroundGears();
    drawMirrorPanels();
    drawClockDecor();
    drawInscribedMarks();
    drawTargetSeal();
    drawClockHand();
    if (state.mode === "playing" && state.mouse.hoverClock) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.06, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(240, 201, 84, 0.6)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
    drawPlayer();
    drawParticles();
    drawFloatingTexts();

    if (state.flashAlpha > 0) {
      ctx.fillStyle = state.flashColor;
      ctx.globalAlpha = state.flashAlpha;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.restore();
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
