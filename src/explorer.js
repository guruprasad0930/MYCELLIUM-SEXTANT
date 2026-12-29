import { COLORS } from "./config.js";

export function updateExplorerAnimation(player, speed, isRunning, dt) {
  if (player.interactTimer > 0) {
    player.interactTimer = Math.max(0, player.interactTimer - dt);
    player.animState = "interact";
    player.animTime += dt * 10;
    return;
  }

  if (speed > 28) {
    player.animState = isRunning && speed > 160 ? "run" : "walk";
    const cadence = player.animState === "run" ? 13 : 8;
    player.animTime += dt * cadence;
  } else {
    player.animState = "idle";
    player.animTime += dt * 2.6;
  }
}

export function drawExplorer(ctx, player, time) {
  const state = player.animState || "idle";
  const t = player.animTime || 0;
  const facing = player.facing < 0 ? -1 : 1;

  if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) {
    ctx.globalAlpha = 0.42;
  }

  const isIdle = state === "idle";
  const isWalk = state === "walk";
  const isRun = state === "run";
  const isInteract = state === "interact";

  const bob = isIdle
    ? Math.sin(t) * 2.2
    : isWalk
      ? Math.abs(Math.sin(t)) * -3.5
      : isRun
        ? Math.abs(Math.sin(t)) * -5.8
        : -2;

  const lean = isRun ? 0.16 : isWalk ? 0.06 : isInteract ? 0.08 : 0;
  const stride = isRun ? 11 : isWalk ? 7 : 0;
  const legSwing = Math.sin(t) * stride;
  const armSwing = Math.sin(t + Math.PI) * (stride * 0.8);
  const cloakWave = isRun ? 10 : isWalk ? 5 : 2 + Math.sin(t * 1.4) * 1.5;

  ctx.save();
  ctx.translate(player.x, player.y);

  // Soft ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(0, 20, isRun ? 15 : 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Interaction pulse ring
  if (isInteract) {
    const progress = 1 - Math.max(0, player.interactTimer / 0.38);
    ctx.strokeStyle = `rgba(94, 242, 182, ${0.85 * (1 - progress)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -2, 18 + progress * 34, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.scale(facing, 1);
  ctx.rotate(lean);
  ctx.translate(0, bob);

  // Fluttering cloak cape
  ctx.fillStyle = "#163d34";
  ctx.beginPath();
  ctx.moveTo(-4, -8);
  ctx.quadraticCurveTo(-18 - cloakWave * 0.4, 4, -14 - cloakWave, 15);
  ctx.lineTo(2, 12);
  ctx.closePath();
  ctx.fill();

  // Back leg
  ctx.strokeStyle = "#0e221d";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-3, 8);
  ctx.lineTo(-3 - legSwing, 19);
  ctx.stroke();

  // Front leg
  ctx.strokeStyle = "#1d4238";
  ctx.beginPath();
  ctx.moveTo(3, 8);
  ctx.lineTo(3 + legSwing, 19);
  ctx.stroke();

  // Tunic / torso
  ctx.fillStyle = "#225245";
  ctx.beginPath();
  ctx.roundRect(-8, -8, 16, 19, 6);
  ctx.fill();

  // Brass sextant strap across chest
  ctx.strokeStyle = "#f6c453";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -6);
  ctx.lineTo(7, 8);
  ctx.stroke();

  // Back arm
  ctx.strokeStyle = "#183c33";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-4, -4);
  ctx.lineTo(-6 - armSwing * 0.6, 7);
  ctx.stroke();

  // Head & explorer hood
  ctx.fillStyle = "#1b4439";
  ctx.beginPath();
  ctx.arc(0, -16, 10, 0, Math.PI * 2);
  ctx.fill();

  // Hood tip
  ctx.beginPath();
  ctx.moveTo(-9, -18);
  ctx.quadraticCurveTo(-12, -26, -2, -28);
  ctx.lineTo(5, -24);
  ctx.closePath();
  ctx.fill();

  // Glowing visor eyes
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath();
  ctx.arc(4.5, -15.5, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Front arm + glowing sextant staff
  const staffRaise = isInteract ? -10 : 0;
  const handX = 8 + armSwing * 0.45;
  const handY = 2 + staffRaise;

  ctx.strokeStyle = "#2a6253";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(5, -4);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  // Staff shaft
  ctx.strokeStyle = "#c9a452";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(handX + 2, handY + 13);
  ctx.lineTo(handX + 7, handY - 14);
  ctx.stroke();

  // Glowing lantern tip
  const tipX = handX + 7;
  const tipY = handY - 16;
  const glowR = isInteract ? 18 : 11;
  const halo = ctx.createRadialGradient(tipX, tipY, 1, tipX, tipY, glowR);
  halo.addColorStop(0, "rgba(246, 196, 83, 0.95)");
  halo.addColorStop(0.5, "rgba(94, 242, 182, 0.45)");
  halo.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(tipX, tipY, glowR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#fff4cc";
  ctx.beginPath();
  ctx.arc(tipX, tipY, isInteract ? 4.2 : 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.globalAlpha = 1;
}
