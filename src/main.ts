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
  pixelArt: true,
  antialias: false,
  roundPixels: true,
  backgroundColor: "#0b0e14",
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: "arcade",
    arcade: {
      gravity: { x: 0, y: 780 },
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

new Phaser.Game(config);
