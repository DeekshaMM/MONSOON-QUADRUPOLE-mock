// Main game controller for Monsoon Quadrupole
(function () {
  const canvas = document.getElementById("gameCanvas");
  const hud = document.getElementById("hud");
  const hudLevel = document.getElementById("hudLevel");
  const hudCores = document.getElementById("hudCores");
  const hudScore = document.getElementById("hudScore");
  const hudPolarity = document.getElementById("hudPolarity");

  const menuOverlay = document.getElementById("menuOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const levelOverlay = document.getElementById("levelOverlay");
  const victoryOverlay = document.getElementById("victoryOverlay");

  const levelOverlayTitle = document.getElementById("levelOverlayTitle");
  const levelOverlayStats = document.getElementById("levelOverlayStats");
  const victoryStats = document.getElementById("victoryStats");

  const btnPlay = document.getElementById("btnPlay");
  const btnResume = document.getElementById("btnResume");
  const btnPauseRestart = document.getElementById("btnPauseRestart");
  const btnNextLevel = document.getElementById("btnNextLevel");
  const btnPlayAgain = document.getElementById("btnPlayAgain");
  const btnMute = document.getElementById("btnMute");
  const btnRestart = document.getElementById("btnRestart");

  const audio = new window.MonsoonAudio();
  const renderer = new window.MonsoonRenderer(canvas);

  const state = {
    mode: "menu", // menu | playing | paused | levelComplete | victory
    levelIndex: 0,
    level: null,
    player: null,
    score: 0,
    allCoresCollected: false,
    width: window.innerWidth,
    height: window.innerHeight,
    time: 0,
    nextLightning: 5 + Math.random() * 6,
  };

  const keys = new Set();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    canvas.width = Math.floor(state.width * dpr);
    canvas.height = Math.floor(state.height * dpr);
    renderer.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (state.level && state.mode === "playing") {
      loadLevel(state.levelIndex, false);
    }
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

  function loadLevel(index, keepScore = true) {
    state.levelIndex = index;
    state.level = window.buildLevel(index, state.width, state.height);
    state.player = createPlayer(state.level.spawn.x, state.level.spawn.y);
    state.allCoresCollected = false;
    if (!keepScore) {
      // keep score on resize? keep existing score unchanged
    }
    updateHUD();
  }

  function updateHUD() {
    if (!state.level || !state.player) return;
    const total = state.level.cores.length;
    const got = state.level.cores.filter((c) => c.collected).length;
    hudLevel.textContent = `${state.levelIndex + 1} / ${window.LEVEL_DEFS.length}`;
    hudCores.textContent = `${got} / ${total}`;
    hudScore.textContent = String(state.score);

    const isPos = state.player.polarity > 0;
    hudPolarity.textContent = isPos ? "+ POS" : "− NEG";
    hudPolarity.className = `hud-badge ${isPos ? "positive" : "negative"}`;
  }

  function setMode(mode) {
    state.mode = mode;
    menuOverlay.classList.toggle("hidden", mode !== "menu");
    pauseOverlay.classList.toggle("hidden", mode !== "paused");
    levelOverlay.classList.toggle("hidden", mode !== "levelComplete");
    victoryOverlay.classList.toggle("hidden", mode !== "victory");
    hud.classList.toggle("hidden", mode === "menu");
  }

  function startGame() {
    audio.unlock();
    state.score = 0;
    loadLevel(0, false);
    setMode("playing");
    renderer.spawnRipple(state.player.x, state.player.y, "#38e8ff", 80);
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
      state.width,
      state.height,
      state.level ? state.level.wind : null
    );

    if (state.mode !== "playing" || !state.level || !state.player) return;

    const input = getInputVector();
    const { bounced } = window.Physics.stepPlayer(
      state.player,
      input,
      state.level,
      { width: state.width, height: state.height },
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
        levelOverlayTitle.textContent = `LEVEL ${state.levelIndex + 1} CLEAR`;
        levelOverlayStats.textContent = `${state.level.name} conquered. Score: ${state.score}`;
        setMode("levelComplete");
      } else {
        victoryStats.textContent = `All ${window.LEVEL_DEFS.length} sectors cleared. Final score: ${state.score}`;
        setMode("victory");
      }
    }
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    update(dt);
    renderer.render(state, state.width, state.height, state.time);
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
    } else if (e.code === "KeyR") {
      if (state.mode === "playing" || state.mode === "paused") {
        loadLevel(state.levelIndex, true);
        setMode("playing");
      }
    } else if (e.code === "KeyP" || e.code === "Escape") {
      if (state.mode === "playing") setMode("paused");
      else if (state.mode === "paused") setMode("playing");
    } else if (e.code === "KeyM") {
      audio.unlock();
      const muted = audio.toggleMute();
      btnMute.textContent = muted ? "SFX: OFF" : "SFX: ON";
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  btnPlay.addEventListener("click", startGame);
  btnResume.addEventListener("click", () => setMode("playing"));
  btnPauseRestart.addEventListener("click", () => {
    loadLevel(state.levelIndex, true);
    setMode("playing");
  });
  btnRestart.addEventListener("click", () => {
    loadLevel(state.levelIndex, true);
    setMode("playing");
  });
  btnNextLevel.addEventListener("click", () => {
    loadLevel(state.levelIndex + 1, true);
    setMode("playing");
  });
  btnPlayAgain.addEventListener("click", startGame);
  btnMute.addEventListener("click", () => {
    audio.unlock();
    const muted = audio.toggleMute();
    btnMute.textContent = muted ? "SFX: OFF" : "SFX: ON";
  });

  resize();
  setMode("menu");
  requestAnimationFrame(loop);
})();
