import Phaser from "phaser";
import { GAME_H, GAME_W, LEVELS } from "../config/dedication";
import { gameState } from "../config/gameState";
import { soundEngine } from "../audio/SoundEngine";

type MenuAction = "play" | "select" | "controls" | "scores";

export class TitleScene extends Phaser.Scene {
  private snow: Phaser.GameObjects.Rectangle[] = [];
  private selectedIdx = 0;
  private menuTexts: Phaser.GameObjects.Text[] = [];
  private modal?: Phaser.GameObjects.Container;

  private readonly items: Array<{ label: string; action: MenuAction }> = [
    { label: "▶ JUGAR CAMPAÑA", action: "play" },
    { label: "★ ELEGIR NIVEL (1-3)", action: "select" },
    { label: "🎮 CONTROLES", action: "controls" },
    { label: "🏆 HIGH SCORES", action: "scores" },
  ];

  constructor() {
    super("TitleScene");
  }

  create(): void {
    this.snow = [];
    this.menuTexts = [];
    this.selectedIdx = 0;
    this.modal = undefined;

    // Scenic Caracas + Cruz del Ávila backdrop
    this.add.image(GAME_W / 2, GAME_H / 2, "bg_title").setDisplaySize(GAME_W, GAME_H);
    this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 0x060a12, 0.34);

    // Falling snow
    for (let i = 0; i < 32; i++) {
      this.snow.push(
        this.add.rectangle(Math.random() * GAME_W, Math.random() * GAME_H, 2, 2, 0xffffff, 0.85)
      );
    }

    // Arcade Metal Slug Title Logo
    this.add
      .text(GAME_W / 2, 28, "ARA SALVANDO", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "19px",
        color: "#ffca28",
        stroke: "#4a0e0e",
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_W / 2, 52, "LA NAVIDAD", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "20px",
        color: "#ff5252",
        stroke: "#1b0000",
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_W / 2, 70, "EDICIÓN VENEZUELA • ARCADE PIXEL ART", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "6px",
        color: "#80deea",
        stroke: "#000000",
        strokeThickness: 2,
      })
      .setOrigin(0.5);

    // Hero & Villain Showcase Sprites flanking the menu
    const araSpr = this.add.image(62, 146, "ara_idle").setScale(1.35);
    this.tweens.add({ targets: araSpr, y: 142, duration: 750, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    const capySpr = this.add.image(GAME_W - 60, 150, "capy_soldier").setScale(1.3);
    this.tweens.add({ targets: capySpr, y: 146, duration: 820, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });

    // Menu Panel
    this.add
      .rectangle(GAME_W / 2, 146, 198, 96, 0x0b101a, 0.84)
      .setStrokeStyle(2, 0xffca28);

    this.items.forEach((item, idx) => {
      const txt = this.add
        .text(GAME_W / 2, 114 + idx * 21, item.label, {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: "8px",
          color: "#ffffff",
          stroke: "#000000",
          strokeThickness: 2,
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });

      txt.on("pointerover", () => {
        if (this.modal) return;
        this.selectedIdx = idx;
        this.refreshMenu();
      });
      txt.on("pointerdown", () => {
        if (this.modal) return;
        soundEngine.unlock();
        soundEngine.playMusic("title");
        this.selectedIdx = idx;
        this.refreshMenu();
        this.triggerMenu(item.action);
      });

      this.menuTexts.push(txt);
    });

    this.refreshMenu();

    // Bottom insert coin / copyright style footer
    const insertCoin = this.add
      .text(GAME_W / 2, GAME_H - 14, "PRESS ENTER / Z O HAZ CLIC PARA COMENZAR", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "6px",
        color: "#ffd54f",
        stroke: "#000000",
        strokeThickness: 2,
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: insertCoin, alpha: 0.25, duration: 500, yoyo: true, repeat: -1 });

    // Unlock audio on first pointer or key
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
      s.y += delta * 0.028;
      s.x -= delta * 0.008;
      if (s.y > GAME_H) {
        s.y = -2;
        s.x = Math.random() * GAME_W;
      }
      if (s.x < 0) s.x = GAME_W;
    }
  }

  private refreshMenu(): void {
    this.menuTexts.forEach((t, i) => {
      const active = i === this.selectedIdx;
      t.setColor(active ? "#ffca28" : "#cfd8dc");
      t.setScale(active ? 1.07 : 1);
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
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, 336, 174, 0x0b101a, 0.96).setStrokeStyle(2, 0xffca28);
    const title = this.add
      .text(GAME_W / 2, 50, "SELECCIONAR MISIÓN", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "10px",
        color: "#ffca28",
      })
      .setOrigin(0.5);

    const nodes: Phaser.GameObjects.GameObject[] = [bg, title];

    LEVELS.forEach((lvl, idx) => {
      const y = 84 + idx * 34;
      const btnBg = this.add
        .rectangle(GAME_W / 2, y, 296, 26, 0x1a2638)
        .setStrokeStyle(1, 0x64b5f6)
        .setInteractive({ useHandCursor: true });
      const label = this.add
        .text(GAME_W / 2, y - 4, `${lvl.code}: ${lvl.name}`, {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: "7px",
          color: "#ffffff",
        })
        .setOrigin(0.5);
      const sub = this.add
        .text(GAME_W / 2, y + 6, `${lvl.location}  •  JEFE: ${lvl.bossName}`, {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: "5px",
          color: "#ffe082",
        })
        .setOrigin(0.5);

      btnBg.on("pointerover", () => btnBg.setFillStyle(0x283a54));
      btnBg.on("pointerout", () => btnBg.setFillStyle(0x1a2638));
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

    const closeBtn = this.makeCloseButton(190);
    nodes.push(closeBtn);

    this.modal = this.add.container(0, 0, nodes).setDepth(50);
  }

  private openControlsModal(): void {
    this.closeModal();
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, 344, 176, 0x0b101a, 0.96).setStrokeStyle(2, 0x4fc3f7);
    const title = this.add
      .text(GAME_W / 2, 48, "CONTROLES ARCADE", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "10px",
        color: "#4fc3f7",
      })
      .setOrigin(0.5);

    const lines = [
      "MOVER / APUNTAR : FLECHAS o W A S D",
      "DISPARAR AGUA   : Z  o  J",
      "SALTAR          : X  o  K  o  ESPACIO",
      "GLOBO / MEGA    : C  o  L  o  SHIFT",
      "PAUSA           : P  o  ESC",
      "",
      "MÓVIL / TABLET  : Botón 🎮 PAD arriba",
      "GAMEPAD         : Soporte automático",
    ].join("\n");

    const body = this.add
      .text(GAME_W / 2, 118, lines, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "6px",
        color: "#eceff1",
        lineSpacing: 7,
        align: "center",
      })
      .setOrigin(0.5);

    this.modal = this.add.container(0, 0, [bg, title, body, this.makeCloseButton(192)]).setDepth(50);
  }

  private openScoresModal(): void {
    this.closeModal();
    const bg = this.add.rectangle(GAME_W / 2, GAME_H / 2, 310, 170, 0x0b101a, 0.96).setStrokeStyle(2, 0xffca28);
    const title = this.add
      .text(GAME_W / 2, 50, "🏆 MEJORES PUNTAJES", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "9px",
        color: "#ffca28",
      })
      .setOrigin(0.5);

    const scores = gameState.getHighScores();
    const rows = scores
      .map(
        (s, i) =>
          `${i + 1}. ${s.name.padEnd(4, " ")}  ${String(s.score).padStart(6, "0")}  LV-${s.level}`
      )
      .join("\n");

    const body = this.add
      .text(GAME_W / 2, 118, rows, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
        color: "#fff8e1",
        lineSpacing: 11,
        align: "center",
      })
      .setOrigin(0.5);

    this.modal = this.add.container(0, 0, [bg, title, body, this.makeCloseButton(188)]).setDepth(50);
  }

  private makeCloseButton(y: number): Phaser.GameObjects.Text {
    const btn = this.add
      .text(GAME_W / 2, y, "[ CERRAR / ESC ]", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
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
