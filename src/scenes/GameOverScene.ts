import Phaser from "phaser";
import { FONT_ARCADE, FONT_UI, GAME_H, GAME_W } from "../config/dedication";
import { gameState } from "../config/gameState";
import { soundEngine } from "../audio/SoundEngine";

export class GameOverScene extends Phaser.Scene {
  private failedLevel: 1 | 2 | 3 = 1;
  private countdown = 9;
  private countText!: Phaser.GameObjects.Text;
  private tickEvent?: Phaser.Time.TimerEvent;

  constructor() {
    super("GameOverScene");
  }

  init(data?: { failedLevel?: 1 | 2 | 3 }): void {
    this.failedLevel = data?.failedLevel ?? gameState.currentLevel;
    this.countdown = 9;
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#0a0608");
    gameState.saveHighScore("ARA");

    const canContinue = gameState.credits > 0;

    this.add
      .text(GAME_W / 2, 184, canContinue ? "CONTINUE?" : "GAME OVER", {
        fontFamily: FONT_ARCADE,
        fontSize: "76px",
        color: "#ff5252",
        stroke: "#2b0000",
        strokeThickness: 14,
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME_W / 2,
        304,
        `PUNTAJE: ${String(gameState.score).padStart(6, "0")}   •   CREDITS: ${gameState.credits}`,
        {
          fontFamily: FONT_UI,
          fontSize: "38px",
          fontStyle: "bold",
          color: "#ffd54f",
        }
      )
      .setOrigin(0.5);

    if (canContinue) {
      this.countText = this.add
        .text(GAME_W / 2, 532, String(this.countdown), {
          fontFamily: FONT_ARCADE,
          fontSize: "152px",
          color: "#ffca28",
          stroke: "#3e1100",
          strokeThickness: 18,
        })
        .setOrigin(0.5);

      const contBtn = this.add
        .text(GAME_W / 2, 772, "▶ CONTINUAR MISIÓN (ENTER / CLIC)", {
          fontFamily: FONT_ARCADE,
          fontSize: "32px",
          color: "#69f0ae",
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      this.tweens.add({ targets: contBtn, alpha: 0.3, duration: 420, yoyo: true, repeat: -1 });

      const doContinue = () => {
        if (!gameState.continueGame()) return;
        this.tickEvent?.remove();
        soundEngine.sfxPickup();
        if (this.failedLevel === 3) {
          this.scene.start("SleighScene");
        } else {
          this.scene.start("RunGunScene", { levelId: this.failedLevel });
        }
      };

      contBtn.on("pointerdown", doContinue);
      this.input.keyboard?.once("keydown-ENTER", doContinue);
      this.input.keyboard?.once("keydown-Z", doContinue);

      this.tickEvent = this.time.addEvent({
        delay: 1000,
        repeat: 9,
        callback: () => {
          this.countdown -= 1;
          soundEngine.sfxHit();
          if (this.countdown < 0) {
            this.scene.start("TitleScene");
          } else {
            this.countText.setText(String(this.countdown));
          }
        },
      });
    } else {
      this.add
        .text(GAME_W / 2, 552, "¡LOS CAPIBARAS ESCAPARON POR AHORA!\n¡INTÉNTALO DE NUEVO, ARA!", {
          fontFamily: FONT_UI,
          fontSize: "44px",
          fontStyle: "bold",
          color: "#eceff1",
          align: "center",
          lineSpacing: 24,
        })
        .setOrigin(0.5);
    }

    const menuBtn = this.add
      .text(GAME_W / 2, 928, "★ VOLVER AL MENÚ PRINCIPAL", {
        fontFamily: FONT_ARCADE,
        fontSize: "28px",
        color: "#90caf9",
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    menuBtn.on("pointerdown", () => {
      this.tickEvent?.remove();
      this.scene.start("TitleScene");
    });
  }
}
