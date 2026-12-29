import { SoundEngine } from "./audio.js";
import {
  bounceCircleOffBounds,
  circlesOverlap,
  clampCircleToBounds,
  distance,
  resolveCircleSegmentCollision,
} from "./collision.js";
import { COLORS, GAMEPLAY, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from "./config.js";
import {
  createAmbientSpores,
  createBurstParticles,
  createHazards,
  createNodes,
  createPlayer,
} from "./entities.js";
import { updateExplorerAnimation } from "./explorer.js";
import { applyLaneGameplay, createSeaLanes, updateSeaLanes } from "./lanes.js";
import {
  createSextantMechanism,
  findMirrorNearPoint,
  rotateSelectedMirror,
  traceSextantBeam,
} from "./sextant.js";
import {
  checkSporeDeadEndCollisions,
  createSporeDeadEnds,
  updateSporeDeadEnds,
} from "./sporeVents.js";
import { InputManager } from "./input.js";
import { GameLoop } from "./loop.js";
import { Renderer } from "./renderer.js";
import { GAME_STATES, StateManager } from "./state.js";
import { ViewportScaler } from "./viewport.js";

export class MyceliumSextantGame {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ui = ui;

    this.state = new StateManager(GAME_STATES.MENU);
    this.audio = new SoundEngine();
    this.viewport = new ViewportScaler(canvas);
    this.input = new InputManager(canvas, this.viewport);
    this.renderer = new Renderer(this.viewport);
    this.loop = new GameLoop({
      update: (dt) => this.update(dt),
      render: () => this.render(),
    });

    this.world = {
      time: 0,
      runTime: 0,
      sectorTimeLeft: 60,
      level: 1,
      score: 0,
      isMenu: true,
      settings: {
        glow: 1,
        sporeCount: 60,
        reducedMotion: false,
      },
      player: createPlayer(),
      nodes: [],
      links: [],
      hazards: [],
      particles: [],
      spores: createAmbientSpores(60),
      sextant: createSextantMechanism(),
      lanes: createSeaLanes(),
      sporeVents: createSporeDeadEnds(),
      activeNode: null,
      targetNode: null,
    };

    this.setupSector(1);
    this.bindUI();
    this.state.subscribe((next) => this.syncUI(next));
    this.syncUI(this.state.current);
  }

  bindUI() {
    this.ui.startBtn.addEventListener("click", () => this.startNewRun());
    this.ui.resumeBtn.addEventListener("click", () => this.resume());
    this.ui.restartFromPauseBtn.addEventListener("click", () => this.startNewRun());
    this.ui.menuFromPauseBtn.addEventListener("click", () => this.returnToMenu());
    this.ui.continueBtn.addEventListener("click", () => this.continueNextSector());
    this.ui.retryBtn.addEventListener("click", () => this.startNewRun());
    this.ui.menuFromEndBtn.addEventListener("click", () => this.returnToMenu());

    this.ui.settingsBtn.addEventListener("click", () => {
      this.ui.settingsOverlay.hidden = false;
    });
    this.ui.closeSettingsBtn.addEventListener("click", () => {
      this.ui.settingsOverlay.hidden = true;
    });
    this.ui.howToPlayBtn.addEventListener("click", () => {
      this.ui.howToPlayOverlay.hidden = false;
    });
    this.ui.closeHowToPlayBtn.addEventListener("click", () => {
      this.ui.howToPlayOverlay.hidden = true;
    });

    this.ui.settingGlow.addEventListener("input", (event) => {
      this.world.settings.glow = Number(event.target.value);
    });
    this.ui.settingSpores.addEventListener("input", (event) => {
      const count = Number(event.target.value);
      this.world.settings.sporeCount = count;
      this.world.spores = createAmbientSpores(count);
    });
    this.ui.settingReducedMotion.addEventListener("change", (event) => {
      this.world.settings.reducedMotion = event.target.checked;
    });
    this.ui.settingVolume.addEventListener("input", (event) => {
      this.audio.unlock();
      this.audio.setVolume(Number(event.target.value));
    });
    this.ui.settingMute.addEventListener("change", (event) => {
      this.audio.unlock();
      this.audio.setMuted(event.target.checked);
    });
  }

  start() {
    this.viewport.attach();
    this.input.attach();
    this.loop.start();
  }

  destroy() {
    this.loop.stop();
    this.input.detach();
    this.viewport.detach();
  }

  returnToMenu() {
    this.state.transition(GAME_STATES.MENU);
  }

  continueNextSector() {
    this.setupSector(this.world.level + 1);
    this.state.transition(GAME_STATES.PLAYING);
    this.updateHUD();
  }

  startNewRun() {
    this.audio.unlock();
    this.world.score = 0;
    this.world.runTime = 0;
    this.world.level = 1;
    this.world.player = createPlayer();
    this.world.particles = [];
    this.setupSector(1);
    this.state.transition(GAME_STATES.PLAYING);
    this.updateHUD();
  }

  setupSector(level) {
    const nodeCount = GAMEPLAY.baseNodesPerLevel + Math.min(level - 1, 5);
    const hazardCount = level === 1 ? 2 : GAMEPLAY.baseHazardsPerLevel + Math.min(level - 1, 6);

    this.world.level = level;
    this.world.sectorTimeLeft = Math.max(35, 65 - (level - 1) * 5);
    this.world.nodes = createNodes(nodeCount);
    this.world.links = [];
    this.world.hazards = createHazards(hazardCount, level);
    this.world.activeNode = null;
    this.world.targetNode = null;

    // Gradually introduce new mirror puzzle angles and faster shoals per sector
    if (this.world.sextant) {
      this.world.sextant.mirrors.forEach((m, idx) => {
        const base = idx === 0 ? 0.62 : -0.58;
        m.angle = base + (level - 1) * (idx === 0 ? 0.14 : -0.16);
      });
    }
    if (this.world.lanes) {
      const shoalScale = 1 + (level - 1) * 0.22;
      this.world.lanes.shoals.forEach((s, idx) => {
        const dir = idx % 2 === 0 ? 1 : -1;
        s.vx = dir * (72 + idx * 14) * shoalScale;
      });
    }

    this.world.player.x = VIRTUAL_WIDTH * 0.5;
    this.world.player.y = VIRTUAL_HEIGHT * 0.5;
    this.world.player.vx = 0;
    this.world.player.vy = 0;
    this.world.player.invulnerable = 1.0;
  }

  togglePause() {
    if (this.state.is(GAME_STATES.PLAYING)) {
      this.state.transition(GAME_STATES.PAUSED);
    } else if (this.state.is(GAME_STATES.PAUSED)) {
      this.state.transition(GAME_STATES.PLAYING);
    }
  }

  resume() {
    if (this.state.is(GAME_STATES.PAUSED)) {
      this.state.transition(GAME_STATES.PLAYING);
    }
  }

  update(dt) {
    this.world.time += dt;
    this.updateAmbientSpores(dt);
    this.updateParticles(dt);

    if (this.input.consumeKeyPress("KeyP") || this.input.consumeKeyPress("Escape")) {
      this.togglePause();
    }

    if (this.state.is(GAME_STATES.PLAYING)) {
      this.updatePlaying(dt);
    } else if (this.state.is(GAME_STATES.MENU)) {
      // Gentle living background on menu screen
      this.updateHazards(dt);
      this.world.player.angle = this.world.time * 0.35;
    }

    this.input.endFrame();
  }

  updatePlaying(dt) {
    this.world.runTime += dt;
    this.world.sectorTimeLeft = Math.max(0, this.world.sectorTimeLeft - dt);
    if (this.world.sectorTimeLeft <= 0) {
      this.state.transition(GAME_STATES.GAME_OVER);
      return;
    }
    const player = this.world.player;
    const move = this.input.getMovementVector();
    const running = this.input.isRunning();
    const laneBoost = player.inSafeLane ? 1.22 : 1;
    const speedMultiplier = (running ? 1.5 : 1) * laneBoost;

    player.vx += move.x * GAMEPLAY.playerSpeed * speedMultiplier * 6.5 * dt;
    player.vy += move.y * GAMEPLAY.playerSpeed * speedMultiplier * 6.5 * dt;

    const drag = Math.exp(-GAMEPLAY.playerDrag * dt);
    player.vx *= drag;
    player.vy *= drag;

    player.x += player.vx * dt;
    player.y += player.vy * dt;
    clampCircleToBounds(player, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, 10);
    for (const b of this.world.sextant.bumpers) {
      resolveCircleSegmentCollision(player, b.x1, b.y1, b.x2, b.y2, 0.35);
    }

    updateSeaLanes(this.world.lanes, dt, this.world.time);
    applyLaneGameplay(this.world.lanes, player, () => {
      player.health -= 1;
      player.invulnerable = GAMEPLAY.invulnerableTime;
      this.world.particles.push(...createBurstParticles(player.x, player.y, COLORS.hazard, 16));
      if (player.health <= 0) {
        this.state.transition(GAME_STATES.GAME_OVER);
      }
    });

    if (this.input.pointer.active) {
      player.angle = Math.atan2(this.input.pointer.y - player.y, this.input.pointer.x - player.x);
      if (Math.abs(this.input.pointer.x - player.x) > 4) {
        player.facing = this.input.pointer.x >= player.x ? 1 : -1;
      }
    } else if (Math.hypot(move.x, move.y) > 0.01) {
      player.angle = Math.atan2(move.y, move.x);
      if (Math.abs(move.x) > 0.05) {
        player.facing = move.x >= 0 ? 1 : -1;
      }
    }

    const currentSpeed = Math.hypot(player.vx, player.vy);
    updateExplorerAnimation(player, currentSpeed, running, dt);

    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (player.tetherCooldown > 0) player.tetherCooldown = Math.max(0, player.tetherCooldown - dt);

    this.updateTargetNode();
    // Interactive central sextant alignment (aim with mouse or Q/E)
    if (this.input.pointer.active) {
      const dx = this.input.pointer.x - this.world.sextant.x;
      const dy = this.input.pointer.y - this.world.sextant.y;
      if (Math.hypot(dx, dy) > 10) {
        this.world.sextant.armAngle = Math.atan2(dy, dx);
      }
    }
    if (this.input.keys.has("KeyQ")) this.world.sextant.armAngle -= 1.8 * dt;
    if (this.input.keys.has("KeyE")) this.world.sextant.armAngle += 1.8 * dt;
    if (this.input.keys.has("KeyZ") || this.input.keys.has("BracketLeft")) {
      rotateSelectedMirror(this.world.sextant, -1.6 * dt);
      this.audio.playMirrorRotate();
    }
    if (this.input.keys.has("KeyX") || this.input.keys.has("BracketRight")) {
      rotateSelectedMirror(this.world.sextant, 1.6 * dt);
      this.audio.playMirrorRotate();
    }
    if (this.input.pointer.active) {
      const hoveredMirror = findMirrorNearPoint(
        this.world.sextant,
        this.input.pointer.x,
        this.input.pointer.y,
        58
      );
      if (hoveredMirror) {
        this.world.sextant.selectedMirrorId = hoveredMirror.id;
      }
    }
    const beamTarget = traceSextantBeam(this.world.sextant, this.world.nodes);
    if (beamTarget && !beamTarget.linked) {
      this.world.targetNode = beamTarget;
    }

    if (this.input.consumeAction() && player.tetherCooldown <= 0) {
      player.interactTimer = 0.38;
      this.tryLinkTargetNode();
    }

    this.updateHazards(dt);
    this.checkHazardCollisions();
    updateSporeDeadEnds(this.world.sporeVents, dt, this.world.time, this.world.level);
    checkSporeDeadEndCollisions(this.world.sporeVents, player, (vent, nx, ny) => {
      player.health -= 1;
      player.invulnerable = GAMEPLAY.invulnerableTime;
      player.vx += nx * 320;
      player.vy += ny * 320;
      this.world.particles.push(...createBurstParticles(vent.x, vent.y, COLORS.hazard, 18));
      if (player.health <= 0) {
        this.state.transition(GAME_STATES.GAME_OVER);
      }
    });
    this.updateHUD();
  }

  updateTargetNode() {
    const player = this.world.player;
    let best = null;
    let bestDist = GAMEPLAY.tetherRange;

    for (const node of this.world.nodes) {
      if (node.linked) continue;
      const d = distance(player.x, player.y, node.x, node.y);
      if (d <= bestDist) {
        bestDist = d;
        best = node;
      }
    }

    this.world.targetNode = best;
  }

  tryLinkTargetNode() {
    const target = this.world.targetNode;
    if (!target || target.linked) return;

    const prev = this.world.activeNode;
    target.linked = true;
    this.world.player.tetherCooldown = GAMEPLAY.tetherCooldown;

    if (prev && prev.id !== target.id) {
      this.world.links.push({
        ax: prev.x,
        ay: prev.y,
        bx: target.x,
        by: target.y,
        phase: Math.random() * Math.PI * 2,
      });
    } else {
      this.world.links.push({
        ax: this.world.player.x,
        ay: this.world.player.y,
        bx: target.x,
        by: target.y,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.world.activeNode = target;
    this.world.score += GAMEPLAY.scorePerLink;
    this.audio.playTargetActivate();
    this.world.particles.push(...createBurstParticles(target.x, target.y, COLORS.hypha, 16));

    const allLinked = this.world.nodes.every((n) => n.linked);
    if (allLinked) {
      this.world.score += GAMEPLAY.scorePerSector;
      this.audio.playVictory();
      this.state.transition(GAME_STATES.VICTORY);
    }
  }

  updateHazards(dt) {
    for (const hazard of this.world.hazards) {
      hazard.x += hazard.vx * dt;
      hazard.y += hazard.vy * dt;
      bounceCircleOffBounds(hazard, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, 6);
      for (const b of this.world.sextant.bumpers) {
        resolveCircleSegmentCollision(hazard, b.x1, b.y1, b.x2, b.y2, 1.0);
      }
    }
  }

  checkHazardCollisions() {
    const player = this.world.player;
    if (player.invulnerable > 0) return;

    for (const hazard of this.world.hazards) {
      if (circlesOverlap(player, hazard)) {
        player.health -= 1;
        player.invulnerable = GAMEPLAY.invulnerableTime;
        this.audio.playHazard();
        this.world.particles.push(...createBurstParticles(player.x, player.y, COLORS.hazard, 18));

        // Knockback away from the hazard
        const dx = player.x - hazard.x;
        const dy = player.y - hazard.y;
        const dist = Math.hypot(dx, dy) || 1;
        player.vx += (dx / dist) * 280;
        player.vy += (dy / dist) * 280;

        if (player.health <= 0) {
          this.audio.playFailure();
          this.state.transition(GAME_STATES.GAME_OVER);
        }
        break;
      }
    }
  }

  updateAmbientSpores(dt) {
    for (const spore of this.world.spores) {
      spore.x += spore.vx * dt;
      spore.y += spore.vy * dt;
      if (spore.x < 0) spore.x += VIRTUAL_WIDTH;
      if (spore.x > VIRTUAL_WIDTH) spore.x -= VIRTUAL_WIDTH;
      if (spore.y < 0) spore.y += VIRTUAL_HEIGHT;
      if (spore.y > VIRTUAL_HEIGHT) spore.y -= VIRTUAL_HEIGHT;
    }
  }

  updateParticles(dt) {
    for (let i = this.world.particles.length - 1; i >= 0; i -= 1) {
      const p = this.world.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.exp(-3.5 * dt);
      p.vy *= Math.exp(-3.5 * dt);
      p.life -= dt;
      if (p.life <= 0) {
        this.world.particles.splice(i, 1);
      }
    }
  }

  updateHUD() {
    const total = Math.max(1, this.world.nodes.length);
    const linkedCount = this.world.nodes.filter((n) => n.linked).length;
    const timeRemaining = Math.ceil(this.world.sectorTimeLeft);
    const mins = Math.floor(timeRemaining / 60);
    const secs = Math.floor(timeRemaining % 60);
    const formattedTime = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    const isAligned = Boolean(this.world.sextant.lastHitTarget && !this.world.sextant.lastHitTarget.linked);

    this.ui.hudTimer.textContent = formattedTime;
    this.ui.hudTimer.style.color = timeRemaining <= 12 ? "#ff6b8a" : "";
    this.ui.hudScore.textContent = String(this.world.score);
    this.ui.hudLinks.textContent = `${linkedCount} / ${this.world.nodes.length}`;
    this.ui.hudProgressBar.style.width = `${Math.round((linkedCount / total) * 100)}%`;
    this.ui.hudHealth.textContent = "♥".repeat(Math.max(0, this.world.player.health)) || "—";
    this.ui.hudLevel.textContent = String(this.world.level);

    this.ui.hudAlignment.textContent = isAligned ? "LOCKED" : "SEEKING";
    this.ui.hudAlignment.classList.toggle("aligned", isAligned);

    // Guided tutorial banner for Level 1: The Hidden Grove
    const showTutorial = this.state.is(GAME_STATES.PLAYING) && this.world.level === 1;
    this.ui.tutorialBanner.hidden = !showTutorial;
    if (showTutorial) {
      this.ui.tutorialTitle.textContent = "LEVEL 1 · THE HIDDEN GROVE";
      if (linkedCount === 0 && !isAligned) {
        this.ui.tutorialStep.textContent =
          "Aim with your mouse (or Q/E) to bounce the sextant beam off a mirror onto a golden node.";
      } else if (linkedCount === 0 && isAligned) {
        this.ui.tutorialStep.textContent =
          "Signal LOCKED! Press Space or Click to link the nutrient node.";
      } else if (linkedCount < this.world.nodes.length) {
        this.ui.tutorialStep.textContent =
          "Great! Use safe emerald lanes, avoid red shoals, and link the remaining nodes.";
      }
    }
  }

  syncUI(state) {
    this.world.isMenu = state === GAME_STATES.MENU;
    this.ui.menuOverlay.hidden = state !== GAME_STATES.MENU;
    this.ui.pauseOverlay.hidden = state !== GAME_STATES.PAUSED;
    this.ui.endOverlay.hidden = state !== GAME_STATES.GAME_OVER && state !== GAME_STATES.VICTORY;
    this.ui.hud.hidden = state !== GAME_STATES.PLAYING && state !== GAME_STATES.PAUSED;

    if (state !== GAME_STATES.MENU) {
      this.ui.settingsOverlay.hidden = true;
      this.ui.howToPlayOverlay.hidden = true;
    }

    if (state === GAME_STATES.VICTORY) {
      const mins = Math.floor(this.world.runTime / 60);
      const secs = Math.floor(this.world.runTime % 60);
      const clock = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      this.ui.endEyebrow.textContent = `LEVEL ${this.world.level} COMPLETE`;
      this.ui.endTitle.textContent = "YOU WIN";
      this.ui.endSummary.textContent = `Route: ${this.world.nodes.length}/${this.world.nodes.length} · Score: ${this.world.score} · Time: ${clock} · Lives: ${this.world.player.health}`;
      this.ui.continueBtn.hidden = false;
      this.ui.continueBtn.textContent = `Continue to Level ${this.world.level + 1}`;
      this.ui.retryBtn.textContent = "Restart";
    } else if (state === GAME_STATES.GAME_OVER) {
      this.ui.endEyebrow.textContent = "OUT / GAME OVER";
      this.ui.endTitle.textContent = "Blight Overtook the Root";
      this.ui.endSummary.textContent = `Score: ${this.world.score} · Sector reached: ${this.world.level}`;
      this.ui.continueBtn.hidden = true;
      this.ui.retryBtn.textContent = "Restart";
    }
  }

  render() {
    this.renderer.render(this.world);
  }
}
