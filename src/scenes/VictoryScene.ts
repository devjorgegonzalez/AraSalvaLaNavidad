import Phaser from "phaser";
import { DEDICATION, FONT_ARCADE, FONT_UI, GAME_H, GAME_W } from "../config/dedication";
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

    this.add.image(GAME_W / 2, GAME_H / 2, "bg_victory").setDisplaySize(GAME_W, GAME_H);
    this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 0x050914, 0.54);

    // Celebratory Frame
    this.add
      .rectangle(GAME_W / 2, GAME_H / 2, 850, 444, 0x0a1120, 0.88)
      .setStrokeStyle(3, 0xffca28);

    this.add
      .text(GAME_W / 2, 96, DEDICATION.title, {
        fontFamily: FONT_ARCADE,
        fontSize: "26px",
        color: "#ffca28",
        stroke: "#4a0e0e",
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_W / 2, 134, DEDICATION.subtitle, {
        fontFamily: FONT_UI,
        fontSize: "18px",
        fontStyle: "bold",
        color: "#69f0ae",
      })
      .setOrigin(0.5);

    // Crisp HD Ara Portrait
    this.add.rectangle(168, 250, 148, 148, 0x1a2638).setStrokeStyle(3, 0xff5252);
    this.add.image(168, 250, "portrait_ara").setDisplaySize(140, 140);

    // Dedication Message
    this.add.text(266, 184, DEDICATION.message, {
      fontFamily: FONT_UI,
      fontSize: "19px",
      fontStyle: "bold",
      color: "#ffffff",
      lineSpacing: 10,
      wordWrap: { width: 600 },
    });

    this.add
      .text(GAME_W / 2, 344, DEDICATION.signature, {
        fontFamily: FONT_UI,
        fontSize: "18px",
        fontStyle: "bold",
        color: "#ff8a80",
      })
      .setOrigin(0.5);

    // Final Stats
    this.add
      .text(
        GAME_W / 2,
        388,
        `PUNTAJE: ${String(gameState.score).padStart(6, "0")}   •   DUENDES: ${gameState.totalElves}   •   HALLACAS: ${gameState.totalHallacas}`,
        {
          fontFamily: FONT_ARCADE,
          fontSize: "13px",
          color: "#ffe082",
        }
      )
      .setOrigin(0.5);

    const replayBtn = this.add
      .text(GAME_W / 2 - 180, 448, "▶ JUGAR OTRA VEZ", {
        fontFamily: FONT_ARCADE,
        fontSize: "14px",
        color: "#69f0ae",
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    const titleBtn = this.add
      .text(GAME_W / 2 + 190, 448, "★ MENÚ PRINCIPAL", {
        fontFamily: FONT_ARCADE,
        fontSize: "14px",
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
      spawnExplosion(this, 60 + Math.random() * (GAME_W - 120), 40 + Math.random() * 120, false);
    }
  }
}
