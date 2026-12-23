import Phaser from "phaser";
import { FONT_ARCADE, FONT_UI, GAME_H, GAME_W, LEVELS } from "../config/dedication";
import { gameState } from "../config/gameState";
import { soundEngine } from "../audio/SoundEngine";

type MenuAction = "play" | "select" | "controls" | "scores";

export class TitleScene extends Phaser.Scene {
  private snow: Phaser.GameObjects.Arc[] = [];
  private selectedIdx = 0;
  private menuButtons: Array<{ bg: Phaser.GameObjects.Rectangle; txt: Phaser.GameObjects.Text }> = [];
  private modal?: Phaser.GameObjects.Container;

  private readonly items: Array<{ label: string; action: MenuAction }> = [
    { label: "▶  JUGAR CAMPAÑA", action: "play" },
    { label: "★  ELEGIR NIVEL (1 - 3)", action: "select" },
    { label: "🎮  CONTROLES", action: "controls" },
    { label: "🏆  MEJORES PUNTAJES", action: "scores" },
  ];

  constructor() {
    super("TitleScene");
  }

  create(): void {
    this.snow = [];
    this.menuButtons = [];
    this.selectedIdx = 0;
    this.modal = undefined;

    // Native 1920x1080 Caracas + Cruz del Ávila backdrop
    this.add.image(GAME_W / 2, GAME_H / 2, "bg_title").setDisplaySize(GAME_W, GAME_H);
    this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 0x060a14, 0.36);

    for (let i = 0; i < 48; i++) {
      this.snow.push(
        this.add.circle(Math.random() * GAME_W, Math.random() * GAME_H, 2.5 + Math.random() * 3.5, 0xffffff, 0.85)
      );
    }

    // Native 1080p Arcade Title Header
    this.add
      .text(GAME_W / 2, 124, "ARA SALVANDO", {
        fontFamily: FONT_ARCADE,
        fontSize: "80px",
        color: "#ffca28",
        stroke: "#4a0e0e",
        strokeThickness: 18,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_W / 2, 228, "LA NAVIDAD", {
        fontFamily: FONT_ARCADE,
        fontSize: "84px",
        color: "#ff5252",
        stroke: "#1f0000",
        strokeThickness: 18,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_W / 2, 308, "EDICIÓN VENEZUELA  •  ARCADE FULL HD 1080p", {
        fontFamily: FONT_UI,
        fontSize: "32px",
        fontStyle: "bold",
        color: "#80deea",
        stroke: "#000000",
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    // Large, crystal-clear 1080p Hero & Villain Showcase flanking the menu
    const araSpr = this.add.image(310, 690, "ara_idle").setScale(1.4);
    this.tweens.add({ targets: araSpr, y: 672, duration: 800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    const capySpr = this.add.image(GAME_W - 300, 706, "capy_soldier").setScale(1.45);
    this.tweens.add({ targets: capySpr, y: 688, duration: 860, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    // Sleek Translucent Menu Card
    this.add
      .rectangle(GAME_W / 2, 664, 840, 480, 0x09101d, 0.88)
      .setStrokeStyle(5, 0xffca28, 0.92);

    this.items.forEach((item, idx) => {
      const y = 496 + idx * 108;
      const bg = this.add
        .rectangle(GAME_W / 2, y, 728, 84, 0x152236, 0.92)
        .setStrokeStyle(3, 0x3b4d68)
        .setInteractive({ useHandCursor: true });

      const txt = this.add
        .text(GAME_W / 2, y, item.label, {
          fontFamily: FONT_UI,
          fontSize: "40px",
          fontStyle: "bold",
          color: "#eceff1",
          stroke: "#000000",
          strokeThickness: 6,
        })
        .setOrigin(0.5);

      bg.on("pointerover", () => {
        if (this.modal) return;
        this.selectedIdx = idx;
        this.refreshMenu();
      });
      bg.on("pointerdown", () => {
        if (this.modal) return;
        soundEngine.unlock();
        soundEngine.playMusic("title");
        this.selectedIdx = idx;
        this.refreshMenu();
        this.triggerMenu(item.action);
      });

      this.menuButtons.push({ bg, txt });
    });

    this.refreshMenu();

    const insertCoin = this.add
      .text(GAME_W / 2, GAME_H - 60, "PRESIONA ENTER / Z O HAZ CLIC PARA COMENZAR", {
        fontFamily: FONT_UI,
        fontSize: "30px",
        fontStyle: "bold",
        color: "#ffd54f",
        stroke: "#000000",
        strokeThickness: 8,
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: insertCoin, alpha: 0.3, duration: 540, yoyo: true, repeat: -1 });

    this.input.once("pointerdown", () => {
      soundEngine.unlock();
      soundEngine.playMusic("title");
    });

    this.input.keyboard?.on("keydown", (ev: KeyboardEvent) => {
      soundEngine.unlock();
      soundEngine.playMusic("title");

      if (this.modal) {
        if (ev.code === "Escape" || ev.code === "Backspace") {
          this.closeModal();
        }
        return;
      }

      if (ev.code === "ArrowUp" || ev.code === "KeyW") {
        this.selectedIdx = (this.selectedIdx + this.items.length - 1) % this.items.length;
        soundEngine.sfxHit();
        this.refreshMenu();
      } else if (ev.code === "ArrowDown" || ev.code === "KeyS") {
        this.selectedIdx = (this.selectedIdx + 1) % this.items.length;
        soundEngine.sfxHit();
        this.refreshMenu();
      } else if (ev.code === "Enter" || ev.code === "KeyZ" || ev.code === "Space") {
        this.triggerMenu(this.items[this.selectedIdx].action);
      }
    });
  }

  update(_time: number, delta: number): void {
    for (const s of this.snow) {
      s.y += delta * 0.11;
      s.x -= delta * 0.032;
      if (s.y > GAME_H) {
        s.y = -8;
        s.x = Math.random() * GAME_W;
      }
      if (s.x < 0) s.x = GAME_W;
    }
  }

  private refreshMenu(): void {
    this.menuButtons.forEach((btn, i) => {
      const active = i === this.selectedIdx;
      btn.bg.setFillStyle(active ? 0x263c5e : 0x131e30, 0.95);
      btn.bg.setStrokeStyle(active ? 4 : 3, active ? 0xffca28 : 0x364966);
      btn.txt.setColor(active ? "#ffca28" : "#cfd8dc");
    });
  }

  private triggerMenu(action: MenuAction): void {
    soundEngine.sfxPickup();
    if (action === "play") {
      gameState.resetCampaign(1);
      this.scene.start("IntroScene");
    } else if (action === "select") {
      this.openLevelSelectModal();
    } else if (action === "controls") {
      this.openControlsModal();
    } else if (action === "scores") {
      this.openScoresModal();
    }
  }

  private openLevelSelectModal(): void {
    this.closeModal();
    const dim = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 0x04070e, 0.68);
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, 1440, 780, 0x0b1220, 0.97).setStrokeStyle(5, 0xffca28);
    const title = this.add
      .text(GAME_W / 2, 228, "SELECCIONAR MISIÓN", {
        fontFamily: FONT_ARCADE,
        fontSize: "40px",
        color: "#ffca28",
      })
      .setOrigin(0.5);

    const nodes: Phaser.GameObjects.GameObject[] = [dim, bg, title];

    LEVELS.forEach((lvl, idx) => {
      const y = 388 + idx * 156;
      const btnBg = this.add
        .rectangle(GAME_W / 2, y, 1272, 124, 0x16243a)
        .setStrokeStyle(4, 0x4fc3f7)
        .setInteractive({ useHandCursor: true });
      const label = this.add
        .text(GAME_W / 2, y - 20, `${lvl.code}: ${lvl.name}`, {
          fontFamily: FONT_ARCADE,
          fontSize: "28px",
          color: "#ffffff",
        })
        .setOrigin(0.5);
      const sub = this.add
        .text(GAME_W / 2, y + 28, `${lvl.location}   •   JEFE: ${lvl.bossName}`, {
          fontFamily: FONT_UI,
          fontSize: "30px",
          fontStyle: "bold",
          color: "#ffe082",
        })
        .setOrigin(0.5);

      btnBg.on("pointerover", () => btnBg.setFillStyle(0x233859));
      btnBg.on("pointerout", () => btnBg.setFillStyle(0x16243a));
      btnBg.on("pointerdown", () => {
        soundEngine.sfxPickup();
        gameState.resetCampaign(lvl.id);
        if (lvl.id === 3) {
          this.scene.start("SleighScene");
        } else {
          this.scene.start("RunGunScene", { levelId: lvl.id });
        }
      });

      nodes.push(btnBg, label, sub);
    });

    nodes.push(this.makeCloseButton(860));
    this.modal = this.add.container(0, 0, nodes).setDepth(50);
  }

  private openControlsModal(): void {
    this.closeModal();
    const dim = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 0x04070e, 0.68);
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, 1400, 780, 0x0b1220, 0.97).setStrokeStyle(5, 0x4fc3f7);
    const title = this.add
      .text(GAME_W / 2, 228, "CONTROLES", {
        fontFamily: FONT_ARCADE,
        fontSize: "40px",
        color: "#4fc3f7",
      })
      .setOrigin(0.5);

    const lines = [
      "MOVER / APUNTAR ARRIBA / AGACHARSE  :  Flechas o W A S D",
      "DISPARAR AGUA / REGALOS              :  Z  o  J",
      "SALTAR                               :  X, K o Espacio",
      "GLOBO DE AGUA / MEGA-REGALO          :  C, L o Shift",
      "PAUSA                                :  P  o  ESC",
      "",
      "MÓVIL / TABLET  :  Botón 🎮 PAD arriba a la derecha",
      "GAMEPAD         :  Detección automática",
    ].join("\n");

    const body = this.add
      .text(GAME_W / 2, 536, lines, {
        fontFamily: FONT_UI,
        fontSize: "36px",
        fontStyle: "bold",
        color: "#eceff1",
        lineSpacing: 20,
        align: "center",
      })
      .setOrigin(0.5);

    this.modal = this.add.container(0, 0, [dim, bg, title, body, this.makeCloseButton(860)]).setDepth(50);
  }

  private openScoresModal(): void {
    this.closeModal();
    const dim = this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 0x04070e, 0.68);
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, 1240, 760, 0x0b1220, 0.97).setStrokeStyle(5, 0xffca28);
    const title = this.add
      .text(GAME_W / 2, 232, "🏆 MEJORES PUNTAJES", {
        fontFamily: FONT_ARCADE,
        fontSize: "36px",
        color: "#ffca28",
      })
      .setOrigin(0.5);

    const scores = gameState.getHighScores();
    const rows = scores
      .map(
        (s, i) =>
          `${i + 1}.  ${s.name.padEnd(4, " ")}    ${String(s.score).padStart(6, "0")}    NIVEL ${s.level}`
      )
      .join("\n");

    const body = this.add
      .text(GAME_W / 2, 528, rows, {
        fontFamily: FONT_ARCADE,
        fontSize: "30px",
        color: "#fff8e1",
        lineSpacing: 44,
        align: "center",
      })
      .setOrigin(0.5);

    this.modal = this.add.container(0, 0, [dim, bg, title, body, this.makeCloseButton(852)]).setDepth(50);
  }

  private makeCloseButton(y: number): Phaser.GameObjects.Text {
    const btn = this.add
      .text(GAME_W / 2, y, "[ CERRAR / ESC ]", {
        fontFamily: FONT_ARCADE,
        fontSize: "26px",
        color: "#ff8a80",
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    btn.on("pointerdown", () => this.closeModal());
    return btn;
  }

  private closeModal(): void {
    this.modal?.destroy();
    this.modal = undefined;
  }
}
