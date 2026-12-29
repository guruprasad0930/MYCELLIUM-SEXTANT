import { MyceliumSextantGame } from "./game.js";

const canvas = document.getElementById("gameCanvas");

const ui = {
  hud: document.getElementById("hud"),
  hudTimer: document.getElementById("hudTimer"),
  hudScore: document.getElementById("hudScore"),
  hudAlignment: document.getElementById("hudAlignment"),
  hudLinks: document.getElementById("hudLinks"),
  hudProgressBar: document.getElementById("hudProgressBar"),
  hudHealth: document.getElementById("hudHealth"),
  hudLevel: document.getElementById("hudLevel"),
  tutorialBanner: document.getElementById("tutorialBanner"),
  tutorialTitle: document.getElementById("tutorialTitle"),
  tutorialStep: document.getElementById("tutorialStep"),
  menuOverlay: document.getElementById("menuOverlay"),
  settingsOverlay: document.getElementById("settingsOverlay"),
  howToPlayOverlay: document.getElementById("howToPlayOverlay"),
  pauseOverlay: document.getElementById("pauseOverlay"),
  endOverlay: document.getElementById("endOverlay"),
  endEyebrow: document.getElementById("endEyebrow"),
  endTitle: document.getElementById("endTitle"),
  endSummary: document.getElementById("endSummary"),
  startBtn: document.getElementById("startBtn"),
  settingsBtn: document.getElementById("settingsBtn"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  howToPlayBtn: document.getElementById("howToPlayBtn"),
  closeHowToPlayBtn: document.getElementById("closeHowToPlayBtn"),
  settingGlow: document.getElementById("settingGlow"),
  settingSpores: document.getElementById("settingSpores"),
  settingReducedMotion: document.getElementById("settingReducedMotion"),
  settingVolume: document.getElementById("settingVolume"),
  settingMute: document.getElementById("settingMute"),
  resumeBtn: document.getElementById("resumeBtn"),
  restartFromPauseBtn: document.getElementById("restartFromPauseBtn"),
  menuFromPauseBtn: document.getElementById("menuFromPauseBtn"),
  continueBtn: document.getElementById("continueBtn"),
  retryBtn: document.getElementById("retryBtn"),
  menuFromEndBtn: document.getElementById("menuFromEndBtn"),
};

const game = new MyceliumSextantGame(canvas, ui);
game.start();
