import Phaser from "phaser";
import { DEDICATION, GAME_H, GAME_W } from "../config/dedication";
import { gameState } from "../config/gameState";
import { soundEngine } from "../audio/SoundEngine";
import { spawnExplosion } from "../effects/PixelFx";

export class VictoryScene extends Phaser.Scene {
  private fireworkTimer = 0;

  constructor() {
    super("VictoryScene");
  }

  create(): void {
    this.fireworkTimer = 300;
    gameState.saveHighScore("ARA");
    soundEngine.playMusic("victory");

    // Celebratory pixel-art ending scene
    this.add.image(GAME_W / 2, GAME_H / 2, "bg_victory").setDisplaySize(GAME_W, GAME_H);
    this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 0x060a14, 0.56);

    // Festive Frame
    this.add
      .rectangle(GAME_W / 2, 120, 368, 198, 0x0b1120, 0.86)
      .setStrokeStyle(2, 0xffca28);

    this.add
      .text(GAME_W / 2, 42, DEDICATION.title, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "12px",
        color: "#ffca28",
        stroke: "#4a0e0e",
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_W / 2, 60, DEDICATION.subtitle, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "6px",
        color: "#69f0ae",
      })
      .setOrigin(0.5);

    // Ara Portrait
    this.add.rectangle(58, 114, 54, 54, 0x1a2638).setStrokeStyle(2, 0xff5252);
    this.add.image(58, 114, "portrait_ara").setDisplaySize(50, 50);

    // Dedication message
    this.add.text(94, 82, DEDICATION.message, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: "5px",
      color: "#ffffff",
      lineSpacing: 7,
      wordWrap: { width: 278 },
    });

    this.add
      .text(GAME_W / 2, 146, DEDICATION.signature, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "6px",
        color: "#ff8a80",
      })
      .setOrigin(0.5);

    // Final Arcade Stats
    this.add
      .text(
        GAME_W / 2,
        168,
        `SCORE: ${String(gameState.score).padStart(6, "0")}  •  DUENDES: ${gameState.totalElves}  •  HALLACAS: ${gameState.totalHallacas}`,
        {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: "6px",
          color: "#ffe082",
        }
      )
      .setOrigin(0.5);

    const replayBtn = this.add
      .text(GAME_W / 2 - 76, 198, "▶ JUGAR OTRA VEZ", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
        color: "#69f0ae",
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    const titleBtn = this.add
      .text(GAME_W / 2 + 88, 198, "★ MENÚ PRINCIPAL", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
        color: "#4fc3f7",
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    replayBtn.on("pointerdown", () => {
      soundEngine.sfxPickup();
      gameState.resetCampaign(1);
      this.scene.start("RunGunScene", { levelId: 1 });
    });

    titleBtn.on("pointerdown", () => {
      soundEngine.sfxPickup();
      this.scene.start("TitleScene");
    });

    this.input.keyboard?.once("keydown-ENTER", () => {
      this.scene.start("TitleScene");
    });
  }

  update(_time: number, delta: number): void {
    this.fireworkTimer -= delta;
    if (this.fireworkTimer <= 0) {
      this.fireworkTimer = 700 + Math.random() * 700;
      spawnExplosion(this, 30 + Math.random() * (GAME_W - 60), 22 + Math.random() * 56, false);
    }
  }
}
