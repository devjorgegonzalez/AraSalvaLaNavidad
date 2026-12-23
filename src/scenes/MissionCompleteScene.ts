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
      .rectangle(GAME_W / 2, GAME_H / 2, 800, 430, 0x101a2d, 0.96)
      .setStrokeStyle(3, 0xffca28);

    this.add
      .text(GAME_W / 2, 102, `¡${lvl.code} COMPLETADO!`, {
        fontFamily: FONT_ARCADE,
        fontSize: "26px",
        color: "#69f0ae",
        stroke: "#000000",
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.add.rectangle(196, 250, 148, 148, 0x1a283e).setStrokeStyle(3, 0xffca28);
    this.add.image(196, 250, "portrait_ara").setDisplaySize(140, 140);

    const summary = [
      `DUENDES RESCATADOS :  ${gameState.levelElves}   (+${elfBonus})`,
      `HALLACAS / COMIDA  :  ${gameState.levelHallacas}   (+${hallacaBonus})`,
      `BONUS SIN MORIR    :  +${noDeathBonus}`,
      "",
      `PUNTAJE TOTAL      :  ${String(gameState.score).padStart(6, "0")}`,
    ].join("\n");

    this.add.text(302, 178, summary, {
      fontFamily: FONT_UI,
      fontSize: "21px",
      fontStyle: "bold",
      color: "#fff8e1",
      lineSpacing: 12,
    });

    const nextName =
      this.completedLevel === 1
        ? "SIGUIENTE MISIÓN: NIVEL 2 — CARACAS & EL ÁVILA ILUMINADO"
        : "MISIÓN FINAL: NIVEL 3 — TRINEO VOLADOR EN LA GRAN SABANA";

    this.add
      .text(GAME_W / 2, 374, nextName, {
        fontFamily: FONT_UI,
        fontSize: "17px",
        fontStyle: "bold",
        color: "#4fc3f7",
      })
      .setOrigin(0.5);

    const contBtn = this.add
      .text(GAME_W / 2, 436, "▶ CONTINUAR (ENTER / CLIC)", {
        fontFamily: FONT_ARCADE,
        fontSize: "17px",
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
