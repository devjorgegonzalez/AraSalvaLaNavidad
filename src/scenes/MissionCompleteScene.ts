import Phaser from "phaser";
import { FONT_ARCADE, FONT_UI, GAME_H, GAME_W, LEVELS } from "../config/dedication";
import { gameState } from "../config/gameState";
import { soundEngine } from "../audio/SoundEngine";

export class MissionCompleteScene extends Phaser.Scene {
  private completedLevel: 1 | 2 = 1;

  constructor() {
    super("MissionCompleteScene");
  }

  init(data?: { completedLevel?: 1 | 2 }): void {
    this.completedLevel = data?.completedLevel ?? 1;
  }

  create(): void {
    const lvl = LEVELS[this.completedLevel - 1];
    this.cameras.main.setBackgroundColor("#0a1120");

    const noDeathBonus = gameState.levelDeaths === 0 ? 2000 : 0;
    const elfBonus = gameState.levelElves * 500;
    const hallacaBonus = gameState.levelHallacas * 300;
    gameState.addScore(noDeathBonus + elfBonus + hallacaBonus);

    this.add
      .rectangle(GAME_W / 2, GAME_H / 2, 1600, 860, 0x101a2d, 0.96)
      .setStrokeStyle(6, 0xffca28);

    this.add
      .text(GAME_W / 2, 204, `¡${lvl.code} COMPLETADO!`, {
        fontFamily: FONT_ARCADE,
        fontSize: "52px",
        color: "#69f0ae",
        stroke: "#000000",
        strokeThickness: 10,
      })
      .setOrigin(0.5);

    this.add.rectangle(392, 500, 304, 304, 0x1a283e).setStrokeStyle(6, 0xffca28);
    this.add.image(392, 500, "portrait_ara").setDisplaySize(288, 288);

    const summary = [
      `DUENDES RESCATADOS :  ${gameState.levelElves}   (+${elfBonus})`,
      `HALLACAS / COMIDA  :  ${gameState.levelHallacas}   (+${hallacaBonus})`,
      `BONUS SIN MORIR    :  +${noDeathBonus}`,
      "",
      `PUNTAJE TOTAL      :  ${String(gameState.score).padStart(6, "0")}`,
    ].join("\n");

    this.add.text(604, 356, summary, {
      fontFamily: FONT_UI,
      fontSize: "42px",
      fontStyle: "bold",
      color: "#fff8e1",
      lineSpacing: 24,
    });

    const nextName =
      this.completedLevel === 1
        ? "SIGUIENTE MISIÓN: NIVEL 2 — CARACAS & EL ÁVILA ILUMINADO"
        : "MISIÓN FINAL: NIVEL 3 — TRINEO VOLADOR EN LA GRAN SABANA";

    this.add
      .text(GAME_W / 2, 748, nextName, {
        fontFamily: FONT_UI,
        fontSize: "34px",
        fontStyle: "bold",
        color: "#4fc3f7",
      })
      .setOrigin(0.5);

    const contBtn = this.add
      .text(GAME_W / 2, 872, "▶ CONTINUAR (ENTER / CLIC)", {
        fontFamily: FONT_ARCADE,
        fontSize: "34px",
        color: "#ffca28",
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    this.tweens.add({ targets: contBtn, alpha: 0.35, duration: 500, yoyo: true, repeat: -1 });

    const goNext = () => {
      soundEngine.sfxPickup();
      if (this.completedLevel === 1) {
        this.scene.start("RunGunScene", { levelId: 2 });
      } else {
        this.scene.start("SleighScene");
      }
    };

    contBtn.on("pointerdown", goNext);
    this.input.keyboard?.once("keydown-ENTER", goNext);
    this.input.keyboard?.once("keydown-SPACE", goNext);
    this.input.keyboard?.once("keydown-Z", goNext);
  }
}
