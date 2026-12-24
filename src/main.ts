import Phaser from "phaser";
import { GAME_H, GAME_W } from "./config/dedication";
import { soundEngine } from "./audio/SoundEngine";
import { wireTouchControls } from "./input/InputManager";
import { BootScene } from "./scenes/BootScene";
import { TitleScene } from "./scenes/TitleScene";
import { IntroScene } from "./scenes/IntroScene";
import { RunGunScene } from "./scenes/RunGunScene";
import { SleighScene } from "./scenes/SleighScene";
import { MissionCompleteScene } from "./scenes/MissionCompleteScene";
import { VictoryScene } from "./scenes/VictoryScene";
import { GameOverScene } from "./scenes/GameOverScene";

wireTouchControls(() => soundEngine.toggleMute());

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: "game-container",
  width: GAME_W,
  height: GAME_H,
  pixelArt: false,
  antialias: true,
  roundPixels: true,
  backgroundColor: "#080b12",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  physics: {
    default: "arcade",
    arcade: {
      gravity: { x: 0, y: 3500 },
      debug: false,
    },
  },
  scene: [
    BootScene,
    TitleScene,
    IntroScene,
    RunGunScene,
    SleighScene,
    MissionCompleteScene,
    VictoryScene,
    GameOverScene,
  ],
};

const game = new Phaser.Game(config);
(window as unknown as { __GAME__?: Phaser.Game }).__GAME__ = game;

// Refresh Phaser scale cleanly on mobile orientation changes, fullscreen, or PAD dock toggle
const refreshScale = () => {
  requestAnimationFrame(() => game.scale.refresh());
};
window.addEventListener("resize", refreshScale);
window.addEventListener("orientationchange", () => setTimeout(refreshScale, 150));
document.getElementById("btn-touch-toggle")?.addEventListener("click", () => setTimeout(refreshScale, 50));

// Fullscreen toggle button (targets #game-wrapper so canvas + touch pad stay in fullscreen)
const fsBtn = document.getElementById("btn-fullscreen") as HTMLButtonElement | null;
const fsTarget = document.getElementById("game-wrapper") as
  | (HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void })
  | null;
const docFs = document as Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

const isFullscreen = () => Boolean(document.fullscreenElement || docFs.webkitFullscreenElement);

const syncFullscreenBtn = () => {
  if (!fsBtn) return;
  const active = isFullscreen();
  fsBtn.textContent = active ? "✕ SALIR" : "⛶ FULL";
  fsBtn.title = active ? "Salir de pantalla completa" : "Pantalla completa";
  setTimeout(refreshScale, 80);
};

if (fsBtn && fsTarget) {
  const supported = Boolean(fsTarget.requestFullscreen || fsTarget.webkitRequestFullscreen);
  if (!supported) {
    fsBtn.style.display = "none";
  } else {
    fsBtn.addEventListener("click", async () => {
      try {
        if (isFullscreen()) {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (docFs.webkitExitFullscreen) await docFs.webkitExitFullscreen();
        } else {
          if (fsTarget.requestFullscreen) await fsTarget.requestFullscreen();
          else if (fsTarget.webkitRequestFullscreen) await fsTarget.webkitRequestFullscreen();
        }
      } catch {
        // Ignore gesture/permission rejections cleanly
      } finally {
        syncFullscreenBtn();
      }
    });
    document.addEventListener("fullscreenchange", syncFullscreenBtn);
    document.addEventListener("webkitfullscreenchange", syncFullscreenBtn);
  }
}
