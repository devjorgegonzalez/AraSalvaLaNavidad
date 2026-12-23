import Phaser from "phaser";
import { GAME_H, GAME_W, LEVELS } from "../config/dedication";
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
    this.cameras.main.setBackgroundColor("#0c1322");

    const noDeathBonus = gameState.levelDeaths === 0 ? 2000 : 0;
    const elfBonus = gameState.levelElves * 500;
    const hallacaBonus = gameState.levelHallacas * 300;
    gameState.addScore(noDeathBonus + elfBonus + hallacaBonus);

    this.add
      .rectangle(GAME_W / 2, GAME_H / 2, 348, 198, 0x121c2e, 0.95)
      .setStrokeStyle(2, 0xffca28);

    this.add
      .text(GAME_W / 2, 42, `MISSION ${lvl.id} COMPLETE!`, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "12px",
        color: "#69f0ae",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    this.add.image(66, 108, "portrait_ara").setDisplaySize(54, 54);
    this.add.rectangle(66, 108, 56, 56).setStrokeStyle(2, 0xffca28);

    const summary = [
      `DUENDES RESCATADOS : ${gameState.levelElves}  (+${elfBonus})`,
      `HALLACAS / COMIDA  : ${gameState.levelHallacas}  (+${hallacaBonus})`,
      `BONUS SIN MORIR    : +${noDeathBonus}`,
      "",
      `PUNTAJE TOTAL      : ${String(gameState.score).padStart(6, "0")}`,
    ].join("\n");

    this.add.text(106, 78, summary, {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: "6px",
      color: "#fff8e1",
      lineSpacing: 10,
    });

    const nextName =
      this.completedLevel === 1
        ? "SIGUIENTE: NIVEL 2 — CARACAS & EL ÁVILA"
        : "SIGUIENTE: NIVEL 3 — TRINEO EN LA GRAN SABANA";

    this.add
      .text(GAME_W / 2, 168, nextName, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "6px",
        color: "#4fc3f7",
      })
      .setOrigin(0.5);

    const contBtn = this.add
      .text(GAME_W / 2, 196, "▶ CONTINUAR (ENTER / CLIC)", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "8px",
        color: "#ffca28",
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    this.tweens.add({ targets: contBtn, alpha: 0.35, duration: 480, yoyo: true, repeat: -1 });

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
