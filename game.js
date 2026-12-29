// Main game controller for Monsoon Quadrupole (1280x720 logical viewport)
(function () {
  const BASE_WIDTH = 1280;
  const BASE_HEIGHT = 720;

  const gameFrame = document.getElementById("gameFrame");
  const canvas = document.getElementById("gameCanvas");
  const hud = document.getElementById("hud");
  const hudFooter = document.getElementById("hudFooter");
  const hudLevel = document.getElementById("hudLevel");
  const hudSector = document.getElementById("hudSector");
  const hudCores = document.getElementById("hudCores");
  const hudIons = document.getElementById("hudIons");
  const hudStability = document.getElementById("hudStability");
  const hudCombo = document.getElementById("hudCombo");
  const hudScore = document.getElementById("hudScore");
  const hudPolarity = document.getElementById("hudPolarity");
  const hudPinch = document.getElementById("hudPinch");
  const hudTide = document.getElementById("hudTide");

  const menuOverlay = document.getElementById("menuOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const levelOverlay = document.getElementById("levelOverlay");
  const victoryOverlay = document.getElementById("victoryOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");

  const levelOverlayTitle = document.getElementById("levelOverlayTitle");
  const levelOverlayStats = document.getElementById("levelOverlayStats");
  const victoryStats = document.getElementById("victoryStats");
  const gameOverStats = document.getElementById("gameOverStats");

  const btnPlay = document.getElementById("btnPlay");
  const btnResume = document.getElementById("btnResume");
  const btnPause = document.getElementById("btnPause");
  const btnPauseRestart = document.getElementById("btnPauseRestart");
  const btnNextLevel = document.getElementById("btnNextLevel");
  const btnPlayAgain = document.getElementById("btnPlayAgain");
  const btnRetry = document.getElementById("btnRetry");
  const btnGameOverMenu = document.getElementById("btnGameOverMenu");
  const btnMute = document.getElementById("btnMute");
  const btnMenuBGM = document.getElementById("btnMenuBGM");
  const btnMenuSFX = document.getElementById("btnMenuSFX");
  const levelButtons = Array.from(document.querySelectorAll(".lvl-btn"));
  const btnRestart = document.getElementById("btnRestart");

  const audio = new window.MonsoonAudio();
  const renderer = new window.MonsoonRenderer(canvas);

  const state = {
    mode: "menu", // menu | playing | paused | levelComplete | victory
    levelIndex: 0,
    level: null,
    player: null,
    ions: [],
    ionSpawnTimer: 0,
    pinchMode: "x-pinch", // x-pinch (cyan) | z-pinch (amber)
    tidePhase: "calm", // calm | rising | crest | draining
    tideLevel: 0, // 0..1 flood depth
    tideTimer: 0,
    combo: 1,
    comboTimer: 0,
    capturedIons: 0,
    lostIons: 0,
    splitterMode: "upper", // upper | lower (toggled with F)
    spillwayOpen: false, // Level 3 spillway diversion gate (toggled with F)
    unlockedLevel: Number(localStorage.getItem("mq_unlocked_level") || 1),
    levelTime: 0,
    hudTick: 0,
    score: 0,
    nextIonPolarity: 1,
    allCoresCollected: false,
    width: BASE_WIDTH,
    height: BASE_HEIGHT,
    scale: 1,
    time: 0,
    nextLightning: 5 + Math.random() * 6,
  };

  const keys = new Set();

  function resize() {
    // Fit 1280x720 stage cleanly inside the viewport while preserving 16:9
    const pad = window.innerWidth <= 720 ? 0 : 24;
    const availW = Math.max(320, window.innerWidth - pad);
    const availH = Math.max(180, window.innerHeight - pad);
    const scale = Math.min(availW / BASE_WIDTH, availH / BASE_HEIGHT);

    state.scale = scale;
    const displayW = Math.floor(BASE_WIDTH * scale);
    const displayH = Math.floor(BASE_HEIGHT * scale);

    if (gameFrame) {
      gameFrame.style.width = `${displayW}px`;
      gameFrame.style.height = `${displayH}px`;
    }

    // Back the canvas with crisp DPR pixels mapped to logical 1280x720 space
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const backingW = Math.floor(BASE_WIDTH * dpr);
    const backingH = Math.floor(BASE_HEIGHT * dpr);

    if (canvas.width !== backingW || canvas.height !== backingH) {
      canvas.width = backingW;
      canvas.height = backingH;
    }

    renderer.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createPlayer(x, y) {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      r: 14,
      polarity: 1, // 1 = positive (+), -1 = negative (-)
      trail: [],
    };
  }

  function loadLevel(index) {
    state.levelIndex = index;
    state.level = window.buildLevel(index, BASE_WIDTH, BASE_HEIGHT);
    state.player = createPlayer(state.level.spawn.x, state.level.spawn.y);
    state.ions = [];
    state.ionSpawnTimer = 0.25;
    state.pinchMode = "x-pinch";
    state.tidePhase = "calm";
    state.tideLevel = 0;
    state.tideTimer = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.capturedIons = 0;
    state.lostIons = 0;
    state.splitterMode = "upper";
    state.spillwayOpen = false;
    state.levelTime = 0;
    state.allCoresCollected = false;
    state.nextIonPolarity = 1;
    // Seed initial ions so the storm feels alive immediately
    for (let i = 0; i < 8; i++) {
      spawnIon(true, i % 2 === 0 ? 1 : -1, i);
    }
    updateHUD();
  }

  function togglePole(index) {
    if (state.mode !== "playing" || !state.level || !state.level.poles[index]) return;
    const pole = state.level.poles[index];
    pole.polarity *= -1;
    pole.flipAnim = 1.0;
    const color = pole.polarity > 0 ? "#38e8ff" : "#ffb84d";
    renderer.spawnRipple(pole.x, pole.y, color, 92);
    renderer.spawnBurst(pole.x, pole.y, color, 10);
    audio.playFlip(pole.polarity);
    updateHUD();
  }

  function toggleSplitter() {
    if (state.mode !== "playing") return;
    if (state.level && state.level.index === 2) {
      state.spillwayOpen = !state.spillwayOpen;
      audio.playFlip(state.spillwayOpen ? 1 : -1);
      renderer.spawnRipple(
        BASE_WIDTH * 0.78,
        BASE_HEIGHT * 0.5,
        state.spillwayOpen ? "#34d399" : "#f59e0b",
        86
      );
      return;
    }
    state.splitterMode = state.splitterMode === "upper" ? "lower" : "upper";
    const isUp = state.splitterMode === "upper";
    audio.playFlip(isUp ? 1 : -1);
    renderer.spawnRipple(BASE_WIDTH * 0.45, BASE_HEIGHT * 0.5, isUp ? "#38e8ff" : "#ffb84d", 68);
  }

  function togglePinchMode() {
    if (state.mode !== "playing" || !state.level) return;
    state.pinchMode = state.pinchMode === "x-pinch" ? "z-pinch" : "x-pinch";
    const isZ = state.pinchMode === "z-pinch";
    const rippleColor = isZ ? "#ff9f1c" : "#38e8ff";

    // Invert all four quadrupole pole polarities simultaneously
    for (let i = 0; i < state.level.poles.length; i++) {
      const pole = state.level.poles[i];
      pole.polarity *= -1;
      pole.flipAnim = 1.0;
      renderer.spawnRipple(pole.x, pole.y, rippleColor, 92);
      renderer.spawnBurst(pole.x, pole.y, rippleColor, 8);
    }

    audio.playFlip(isZ ? -1 : 1);
    updateHUD();
  }

  function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * BASE_WIDTH,
      y: ((clientY - rect.top) / rect.height) * BASE_HEIGHT,
    };
  }

  function findPoleAt(x, y) {
    if (!state.level || !state.level.poles) return -1;
    for (let i = 0; i < state.level.poles.length; i++) {
      const pole = state.level.poles[i];
      if (Math.hypot(x - pole.x, y - pole.y) <= 32) {
        return i;
      }
    }
    return -1;
  }

  function spawnIon(randomizeX = false, forcedPolarity = null, laneIndex = null) {
    if (!state.level || state.ions.length >= 24) return;
    const wind = state.level.wind || { x: 20, y: 0 };
    const fromLeft = wind.x >= 0;
    const polarity = forcedPolarity || state.nextIonPolarity;
    state.nextIonPolarity *= -1;
    const speedBoost = state.levelIndex >= 2 ? 42 : state.levelIndex === 1 ? 18 : 0;
    const speed = 75 + speedBoost + Math.random() * 95;
    const baseAngle = fromLeft ? 0 : Math.PI;
    const angle = baseAngle + (Math.random() - 0.5) * 0.45;
    const x = randomizeX
      ? 60 + Math.random() * (BASE_WIDTH - 120)
      : fromLeft
      ? -18
      : BASE_WIDTH + 18;
    const y = laneIndex !== null
      ? 100 + laneIndex * ((BASE_HEIGHT - 200) / 7)
      : 70 + Math.random() * (BASE_HEIGHT - 140);

    state.ions.push({
      x,
      y,
      vx: Math.cos(angle) * speed + wind.x * 0.4,
      vy: Math.sin(angle) * speed + wind.y * 0.4,
      r: 8,
      polarity,
      speed,
      trail: [],
      phase: Math.random() * Math.PI * 2,
      life: 14,
      stability: 0.6,
      focused: false,
    });
  }

  function updateIons(dt) {
    state.ionSpawnTimer -= dt;
    if (state.ionSpawnTimer <= 0) {
      spawnIon(false);
      state.ionSpawnTimer = Math.max(0.45, 1.05 - state.levelIndex * 0.15);
    }

    // Stronger water surge drift on ions during rising/crest tides
    const surgeBoost = state.tidePhase === "crest" ? 95 : state.tidePhase === "rising" ? 45 : 0;

    for (let i = state.ions.length - 1; i >= 0; i--) {
      const ion = state.ions[i];
      ion.life -= dt;

      if (surgeBoost > 0) {
        ion.vx += surgeBoost * dt;
      }

      const result = window.Physics.stepIon(
        ion,
        state.level,
        state.pinchMode,
        { width: BASE_WIDTH, height: BASE_HEIGHT },
        dt
      );

      // Splitter routing near center fork (toggled with F on Level 2)
      if (state.level.index === 1 && ion.x > BASE_WIDTH * 0.3 && ion.x < BASE_WIDTH * 0.52) {
        const dirY = state.splitterMode === "upper" ? -1 : 1;
        ion.vy += dirY * 85 * dt;
      }

      // Curvature compensation on Level 3 Horseshoe Bend apex
      if (state.level.index === 2 && ion.x > BASE_WIDTH * 0.6) {
        const cx = BASE_WIDTH * 0.48;
        const cy = BASE_HEIGHT * 0.5;
        const dx = cx - ion.x;
        const dy = cy - ion.y;
        const d = Math.hypot(dx, dy) || 1;
        const comp = state.spillwayOpen ? 105 : 70;
        ion.vx += (dx / d) * comp * dt;
        ion.vy += (dy / d) * comp * dt;
      }

      // Muddy runoff hazard check (spreading with tide level -> ion loss)
      let lost = false;
      if (state.level.hazards) {
        for (let h = 0; h < state.level.hazards.length; h++) {
          const hz = state.level.hazards[h];
          const hr = hz.currentR || hz.r;
          if (window.Physics.circlesOverlap(ion.x, ion.y, ion.r, hz.x, hz.y, hr)) {
            state.lostIons += 1;
            state.combo = 1;
            state.comboTimer = 0;
            audio.playBounce();
            renderer.spawnBurst(ion.x, ion.y, "#b45309", 10);
            renderer.spawnRipple(hz.x, hz.y, "#d97706", hz.r + 18);
            lost = true;
            break;
          }
        }
      }
      if (lost) {
        state.ions.splice(i, 1);
        updateHUD();
        // Trigger Game Over if too many ions are lost to runoff hazards
        if (state.lostIons >= 8) {
          if (gameOverStats) {
            gameOverStats.innerHTML =
              `<strong>${state.level.name}</strong> lost containment.<br>` +
              `Score: <strong>${state.score}</strong> • Ions Lost: <strong>${state.lostIons}/8</strong> • Captured: <strong>${state.capturedIons}</strong>`;
          }
          setMode("gameover");
          return;
        }
        continue;
      }

      if (result.captured) {
        state.capturedIons += 1;
        state.combo = Math.min(8, state.combo + 1);
        state.comboTimer = 4.5;
        const bonus = (result.stability >= 0.6 ? 50 : 25) * state.combo;
        state.score += bonus;
        audio.playCollect();
        renderer.spawnBurst(
          ion.x,
          ion.y,
          ion.polarity > 0 ? "#38e8ff" : "#ffb84d",
          12
        );
        renderer.spawnRipple(
          state.level.goal.x,
          state.level.goal.y,
          "#34d399",
          68
        );
        state.ions.splice(i, 1);
        updateHUD();
        continue;
      }

      ion.trail.push({ x: ion.x, y: ion.y });
      if (ion.trail.length > 10) ion.trail.shift();

      const outOfBounds =
        ion.x < -50 ||
        ion.x > BASE_WIDTH + 50 ||
        ion.y < -50 ||
        ion.y > BASE_HEIGHT + 50;

      if (ion.life <= 0 || outOfBounds) {
        state.ions.splice(i, 1);
      }
    }
  }

  function updateHUD() {
    if (!state.level || !state.player) return;
    const total = state.level.cores.length;
    const got = state.level.cores.filter((c) => c.collected).length;
    hudLevel.textContent = `${state.levelIndex + 1} / ${window.LEVEL_DEFS.length}`;
    if (hudSector) hudSector.textContent = state.level.name;
    hudCores.textContent = `${got} / ${total}`;
    if (hudIons) hudIons.textContent = `${state.ions.length} (${state.capturedIons})`;
    if (hudStability) {
      let avg = 1;
      if (state.ions.length > 0) {
        let sum = 0;
        for (let i = 0; i < state.ions.length; i++) {
          sum += state.ions[i].stability ?? 0.6;
        }
        avg = sum / state.ions.length;
      }
      hudStability.textContent = `${Math.round(avg * 100)}%`;
    }
    if (hudCombo) hudCombo.textContent = `×${state.combo}`;
    hudScore.textContent = String(state.score);

    const isPos = state.player.polarity > 0;
    hudPolarity.textContent = isPos ? "+ POS" : "− NEG";
    hudPolarity.className = `hud-badge ${isPos ? "positive" : "negative"}`;

    if (hudPinch) {
      const isZ = state.pinchMode === "z-pinch";
      hudPinch.textContent = isZ ? "Z-PINCH" : "X-PINCH";
      hudPinch.className = `hud-badge ${isZ ? "z-pinch" : "x-pinch"}`;
    }

    if (hudTide) {
      const secsLeft = Math.max(1, Math.ceil(7 - (state.tideTimer % 7)));
      hudTide.textContent = `${state.tidePhase.toUpperCase()} ${secsLeft}s`;
      hudTide.className = `hud-badge tide-${state.tidePhase}`;
    }
  }

  function updateTide(dt) {
    const cycle = 28; // 7s per phase: calm, rising, crest, draining
    state.tideTimer = (state.tideTimer + dt) % cycle;
    const prevPhase = state.tidePhase;
    const p = state.tideTimer / 7;

    if (p < 1) {
      state.pinchMode = "x-pinch";
    state.tidePhase = "calm";
      state.tideLevel = 0.08 + Math.sin(p * Math.PI) * 0.05;
    } else if (p < 2) {
      state.tidePhase = "rising";
      state.tideLevel = 0.1 + (p - 1) * 0.85;
    } else if (p < 3) {
      state.tidePhase = "crest";
      state.tideLevel = 0.95 - Math.sin((p - 2) * Math.PI) * 0.06;
    } else {
      state.tidePhase = "draining";
      state.tideLevel = 0.95 - (p - 3) * 0.85;
    }

    // Mark lower poles/control levers as submerged when tide rises high
    if (state.level && state.level.poles) {
      const waterLineY = BASE_HEIGHT - state.tideLevel * (BASE_HEIGHT * 0.42);
      for (let i = 0; i < state.level.poles.length; i++) {
        state.level.poles[i].submerged = state.level.poles[i].y >= waterLineY;
      }
    }

    // Spread muddy runoff hazards during rising/crest tide (reduced when spillway is open)
    if (state.level && state.level.hazards) {
      const relief = state.spillwayOpen ? 0.5 : 1;
      const spreadFactor = 1 + state.tideLevel * 0.45 * relief;
      for (let i = 0; i < state.level.hazards.length; i++) {
        state.level.hazards[i].currentR = state.level.hazards[i].r * spreadFactor;
      }
    }

    if (prevPhase !== state.tidePhase) {
      updateHUD();
    }
  }

  function refreshLevelSelect() {
    levelButtons.forEach((btn) => {
      const idx = Number(btn.dataset.level || 0);
      btn.disabled = idx + 1 > state.unlockedLevel;
    });
  }

  function setMode(mode) {
    state.mode = mode;
    menuOverlay.classList.toggle("hidden", mode !== "menu");
    pauseOverlay.classList.toggle("hidden", mode !== "paused");
    levelOverlay.classList.toggle("hidden", mode !== "levelComplete");
    victoryOverlay.classList.toggle("hidden", mode !== "victory");
    if (gameOverOverlay) gameOverOverlay.classList.toggle("hidden", mode !== "gameover");
    hud.classList.toggle("hidden", mode === "menu");
    if (hudFooter) hudFooter.classList.toggle("hidden", mode === "menu");
    if (mode === "menu") refreshLevelSelect();
  }

  function startGame() {
    audio.unlock();
    state.score = 0;
    loadLevel(0);
    setMode("playing");
    renderer.spawnRipple(state.player.x, state.player.y, "#38e8ff", 80);
  }

  function togglePause() {
    if (state.mode === "playing") setMode("paused");
    else if (state.mode === "paused") setMode("playing");
  }

  function flipPolarity() {
    if (state.mode !== "playing" || !state.player) return;
    state.player.polarity *= -1;
    audio.playFlip(state.player.polarity);
    renderer.spawnRipple(
      state.player.x,
      state.player.y,
      state.player.polarity > 0 ? "#38e8ff" : "#ffb84d",
      72
    );
    updateHUD();
  }

  function getInputVector() {
    let x = 0;
    let y = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) x -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) x += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) y -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) y += 1;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  function updateMovers(dt) {
    if (!state.level || !state.level.movers) return;
    for (let i = 0; i < state.level.movers.length; i++) {
      const m = state.level.movers[i];
      const t = state.time * m.speed + m.phase;
      m.x = m.baseX + Math.sin(t) * m.ampX;
      m.y = m.baseY + Math.sin(t * 2) * m.ampY;
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 14) m.trail.shift();
    }
  }

  function update(dt) {
    state.time += dt;

    // Occasional ambient lightning
    state.nextLightning -= dt;
    if (state.nextLightning <= 0) {
      renderer.triggerLightning();
      if (state.mode === "playing") audio.playThunder();
      state.nextLightning = 7 + Math.random() * 9;
    }

    renderer.updateEffects(
      dt,
      BASE_WIDTH,
      BASE_HEIGHT,
      state.level ? state.level.wind : null
    );

    // Decay pole flip animations
    if (state.level && state.level.poles) {
      for (let i = 0; i < state.level.poles.length; i++) {
        const pole = state.level.poles[i];
        if (pole.flipAnim > 0) {
          pole.flipAnim = Math.max(0, pole.flipAnim - dt * 3.2);
        }
      }
    }

    if (state.mode !== "playing" || !state.level || !state.player) return;

    state.levelTime += dt;
    updateTide(dt);
    updateMovers(dt);
    updateIons(dt);

    // Decay combo timer
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 1;
        state.comboTimer = 0;
      }
    }

    // Periodic lightweight HUD refresh for stability, ions, and tide countdown
    state.hudTick += dt;
    if (state.hudTick >= 0.25) {
      state.hudTick = 0;
      updateHUD();
    }

    const input = getInputVector();
    const { bounced } = window.Physics.stepPlayer(
      state.player,
      input,
      state.level,
      { width: BASE_WIDTH, height: BASE_HEIGHT },
      dt
    );

    if (bounced) {
      audio.playBounce();
      renderer.spawnRipple(state.player.x, state.player.y, "#93c5fd", 34);
    }

    // Update trail
    state.player.trail.push({ x: state.player.x, y: state.player.y });
    if (state.player.trail.length > 18) state.player.trail.shift();

    // Check core collection
    let collectedAny = false;
    for (let i = 0; i < state.level.cores.length; i++) {
      const c = state.level.cores[i];
      if (c.collected) continue;
      if (window.Physics.circlesOverlap(state.player.x, state.player.y, state.player.r, c.x, c.y, c.r + 4)) {
        c.collected = true;
        state.score += 100;
        collectedAny = true;
        audio.playCollect();
        renderer.spawnBurst(c.x, c.y, "#34d399", 16);
      }
    }

    if (collectedAny) {
      state.allCoresCollected = state.level.cores.every((c) => c.collected);
      updateHUD();
    }

    // Check goal portal
    if (
      state.allCoresCollected &&
      window.Physics.circlesOverlap(
        state.player.x,
        state.player.y,
        state.player.r,
        state.level.goal.x,
        state.level.goal.y,
        state.level.goal.r
      )
    ) {
      state.score += 250;
      audio.playLevelComplete();
      renderer.spawnBurst(state.level.goal.x, state.level.goal.y, "#38e8ff", 28);
      updateHUD();

      if (state.levelIndex + 1 < window.LEVEL_DEFS.length) {
        const nextNum = state.levelIndex + 2;
        if (nextNum > state.unlockedLevel) {
          state.unlockedLevel = nextNum;
          try {
            localStorage.setItem("mq_unlocked_level", String(state.unlockedLevel));
          } catch (_) {
            // Ignore storage errors
          }
        }
        const secs = state.levelTime.toFixed(1);
        const coresGot = state.level.cores.filter((c) => c.collected).length;
        const coresTotal = state.level.cores.length;
        levelOverlayTitle.textContent = `LEVEL ${state.levelIndex + 1} CLEAR`;
        levelOverlayStats.innerHTML =
          `<strong>${state.level.name}</strong> conquered in <strong>${secs}s</strong><br>` +
          `Score: <strong>${state.score}</strong> • Cores: <strong>${coresGot}/${coresTotal}</strong> • Ions Captured: <strong>${state.capturedIons}</strong><br>` +
          `Combo: <strong>×${state.combo}</strong> • <span style="color:#38e8ff;">Level ${nextNum} Unlocked!</span>`;
        setMode("levelComplete");
      } else {
        victoryStats.innerHTML =
          `All <strong>${window.LEVEL_DEFS.length}</strong> sectors cleared!<br>` +
          `Final Score: <strong>${state.score}</strong> • Captured: <strong>${state.capturedIons}</strong> • Lost: <strong>${state.lostIons}</strong><br>` +
          `Final Sector Time: <strong>${state.levelTime.toFixed(1)}s</strong>`;
        setMode("victory");
      }
    }
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    update(dt);
    renderer.render(state, BASE_WIDTH, BASE_HEIGHT, state.time);
    requestAnimationFrame(loop);
  }

  // Event listeners
  window.addEventListener("resize", resize);

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);

    if (e.repeat) return;

    if (e.code === "Space") {
      if (state.mode === "playing") flipPolarity();
    } else if (e.code === "KeyF") {
      toggleSplitter();
    } else if (e.code === "KeyE" || e.code === "KeyQ") {
      if (state.mode === "playing") togglePinchMode();
    } else if (e.code === "Digit1" || e.code === "Numpad1") {
      togglePole(0);
    } else if (e.code === "Digit2" || e.code === "Numpad2") {
      togglePole(1);
    } else if (e.code === "Digit3" || e.code === "Numpad3") {
      togglePole(2);
    } else if (e.code === "Digit4" || e.code === "Numpad4") {
      togglePole(3);
    } else if (e.code === "KeyR") {
      if (state.mode === "playing" || state.mode === "paused") {
        loadLevel(state.levelIndex);
        setMode("playing");
      }
    } else if (e.code === "KeyP" || e.code === "Escape") {
      togglePause();
    } else if (e.code === "KeyM") {
      audio.unlock();
      const muted = audio.toggleMute();
      btnMute.textContent = muted ? "SFX: OFF" : "SFX: ON";
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  canvas.addEventListener("mousemove", (e) => {
    if (state.mode !== "playing") {
      canvas.style.cursor = "default";
      return;
    }
    const pt = getCanvasCoords(e.clientX, e.clientY);
    canvas.style.cursor = findPoleAt(pt.x, pt.y) >= 0 ? "pointer" : "crosshair";
  });

  canvas.addEventListener("mousedown", (e) => {
    if (state.mode !== "playing") return;
    audio.unlock();
    if (e.button === 2) {
      flipPolarity();
      return;
    }
    if (e.shiftKey) {
      togglePinchMode();
      return;
    }
    const pt = getCanvasCoords(e.clientX, e.clientY);
    const poleIdx = findPoleAt(pt.x, pt.y);
    if (poleIdx >= 0) {
      togglePole(poleIdx);
    } else {
      flipPolarity();
    }
  });

  canvas.addEventListener("contextmenu", (e) => {
    if (state.mode === "playing") e.preventDefault();
  });

  btnPlay.addEventListener("click", startGame);
  btnResume.addEventListener("click", () => setMode("playing"));
  if (btnPause) btnPause.addEventListener("click", togglePause);
  btnPauseRestart.addEventListener("click", () => {
    loadLevel(state.levelIndex);
    setMode("playing");
  });
  btnRestart.addEventListener("click", () => {
    loadLevel(state.levelIndex);
    setMode("playing");
  });
  btnNextLevel.addEventListener("click", () => {
    loadLevel(state.levelIndex + 1);
    setMode("playing");
  });
  btnPlayAgain.addEventListener("click", startGame);
  if (btnRetry) {
    btnRetry.addEventListener("click", () => {
      loadLevel(state.levelIndex);
      setMode("playing");
    });
  }
  if (btnGameOverMenu) {
    btnGameOverMenu.addEventListener("click", () => setMode("menu"));
  }
  btnMute.addEventListener("click", () => {
    audio.unlock();
    const muted = audio.toggleMute();
    btnMute.textContent = muted ? "SFX: OFF" : "SFX: ON";
    if (btnMenuSFX) btnMenuSFX.textContent = muted ? "SFX: OFF" : "SFX: ON";
  });
  if (btnMenuSFX) {
    btnMenuSFX.addEventListener("click", () => {
      audio.unlock();
      const muted = audio.toggleMute();
      btnMute.textContent = muted ? "SFX: OFF" : "SFX: ON";
      btnMenuSFX.textContent = muted ? "SFX: OFF" : "SFX: ON";
    });
  }
  if (btnMenuBGM) {
    btnMenuBGM.addEventListener("click", () => {
      audio.unlock();
      const off = audio.toggleBGM();
      btnMenuBGM.textContent = off ? "BGM: OFF" : "BGM: ON";
    });
  }
  levelButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.level || 0);
      if (idx + 1 > state.unlockedLevel) return;
      audio.unlock();
      state.score = 0;
      loadLevel(idx);
      setMode("playing");
    });
  });

  resize();
  setMode("menu");
  requestAnimationFrame(loop);
})();
