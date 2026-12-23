import Phaser from "phaser";
import { FONT_ARCADE, FONT_UI, GAME_H, GAME_W, LevelMeta } from "../config/dedication";
import { gameState } from "../config/gameState";

/**
 * Modern HD Arcade HUD (960x540):
 * Crisp high-definition portrait, glossy hearts, sleek weapon/bomb telemetry card,
 * bold golden timer, clear Venezuelan stage badge, and boss health bar.
 */
export class MetalSlugHud {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private scoreText: Phaser.GameObjects.Text;
  private livesText: Phaser.GameObjects.Text;
  private armsLabel: Phaser.GameObjects.Text;
  private armsVal: Phaser.GameObjects.Text;
  private bombVal: Phaser.GameObjects.Text;
  private timerText: Phaser.GameObjects.Text;
  private levelText: Phaser.GameObjects.Text;
  private creditText: Phaser.GameObjects.Text;
  private heartIcons: Phaser.GameObjects.Image[] = [];

  private bossBarBg: Phaser.GameObjects.Rectangle;
  private bossBarFill: Phaser.GameObjects.Rectangle;
  private bossNameText: Phaser.GameObjects.Text;
  private goArrow: Phaser.GameObjects.Text;

  private remainingSeconds = 99;
  private timerAccum = 0;

  constructor(scene: Phaser.Scene, level: LevelMeta) {
    this.scene = scene;
    this.container = scene.add.container(0, 0).setScrollFactor(0).setDepth(100);

    // Top-left Player Card
    const playerPanel = scene.add
      .rectangle(138, 44, 252, 68, 0x0b1220, 0.78)
      .setStrokeStyle(2, 0x90a4ae, 0.8);
    const pFrame = scene.add.rectangle(46, 44, 58, 58, 0x182538).setStrokeStyle(2, 0xffca28);
    const portrait = scene.add.image(46, 44, "portrait_ara").setDisplaySize(54, 54);
    this.container.add([playerPanel, pFrame, portrait]);

    // Score & 1UP
    this.scoreText = scene.add.text(84, 15, "000000", {
      fontFamily: FONT_ARCADE,
      fontSize: "15px",
      color: "#ffffff",
      stroke: "#000000",
      strokeThickness: 3,
    });
    this.container.add(this.scoreText);

    // 5 Glossy Hearts
    for (let i = 0; i < gameState.maxHearts; i++) {
      const h = scene.add.image(96 + i * 28, 45, "hud_heart_full");
      this.heartIcons.push(h);
      this.container.add(h);
    }

    this.livesText = scene.add.text(84, 60, "VIDAS: 3", {
      fontFamily: FONT_UI,
      fontSize: "13px",
      fontStyle: "bold",
      color: "#ffd54f",
      stroke: "#000000",
      strokeThickness: 3,
    });
    this.container.add(this.livesText);

    // Sleek Weapon / Bomb Card
    const armsBox = scene.add
      .rectangle(380, 44, 206, 62, 0x0b1220, 0.78)
      .setStrokeStyle(2, 0x4fc3f7, 0.75);
    this.container.add(armsBox);

    this.armsLabel = scene.add.text(290, 20, "PISTOLA", {
      fontFamily: FONT_UI,
      fontSize: "13px",
      fontStyle: "bold",
      color: "#80deea",
      stroke: "#000000",
      strokeThickness: 2,
    });
    this.armsVal = scene.add.text(290, 40, "∞", {
      fontFamily: FONT_ARCADE,
      fontSize: "16px",
      color: "#ffca28",
      stroke: "#000000",
      strokeThickness: 3,
    });

    const bombLabel = scene.add.text(398, 20, level.mode === "sleigh" ? "MEGA" : "GLOBOS", {
      fontFamily: FONT_UI,
      fontSize: "13px",
      fontStyle: "bold",
      color: "#ff8a80",
      stroke: "#000000",
      strokeThickness: 2,
    });
    this.bombVal = scene.add.text(406, 40, "08", {
      fontFamily: FONT_ARCADE,
      fontSize: "16px",
      color: "#ffca28",
      stroke: "#000000",
      strokeThickness: 3,
    });
    this.container.add([this.armsLabel, this.armsVal, bombLabel, this.bombVal]);

    // Bold Golden Countdown Timer
    this.timerText = scene.add
      .text(534, 44, "99", {
        fontFamily: FONT_ARCADE,
        fontSize: "30px",
        color: "#ffb300",
        stroke: "#2b0d00",
        strokeThickness: 5,
      })
      .setOrigin(0.5);
    this.container.add(this.timerText);

    // Right side Stage Badge Pill (plenty of room away from timer & top-right SFX buttons!)
    const badgeBg = scene.add
      .rectangle(744, 44, 224, 34, 0x0b1220, 0.74)
      .setStrokeStyle(1.5, 0xffca28, 0.7);
    const stageBadge = scene.add
      .text(744, 44, `${level.code} • ${level.shortLocation}`, {
        fontFamily: FONT_UI,
        fontSize: "14px",
        fontStyle: "bold",
        color: "#ffe082",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    this.container.add([badgeBg, stageBadge]);

    // Bottom Status Strip
    this.levelText = scene.add
      .text(GAME_W * 0.48, GAME_H - 18, `${level.code}: ${level.name}`, {
        fontFamily: FONT_UI,
        fontSize: "14px",
        fontStyle: "bold",
        color: "#eceff1",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    this.creditText = scene.add
      .text(GAME_W - 22, GAME_H - 18, "CREDITS: 03", {
        fontFamily: FONT_ARCADE,
        fontSize: "12px",
        color: "#ffca28",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(1, 0.5);
    this.container.add([this.levelText, this.creditText]);

    // Boss HP Bar
    this.bossBarBg = scene.add
      .rectangle(GAME_W / 2, GAME_H - 48, 480, 18, 0x0b101a, 0.9)
      .setStrokeStyle(2, 0xffca28)
      .setVisible(false);
    this.bossBarFill = scene.add
      .rectangle(GAME_W / 2 - 236, GAME_H - 48, 472, 12, 0xe53935)
      .setOrigin(0, 0.5)
      .setVisible(false);
    this.bossNameText = scene.add
      .text(GAME_W / 2, GAME_H - 72, "", {
        fontFamily: FONT_ARCADE,
        fontSize: "14px",
        color: "#ffca28",
        stroke: "#000000",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setVisible(false);
    this.container.add([this.bossBarBg, this.bossBarFill, this.bossNameText]);

    // Classic blinking "GO! ▶" prompt
    this.goArrow = scene.add
      .text(GAME_W - 30, 130, "GO! ▶", {
        fontFamily: FONT_ARCADE,
        fontSize: "22px",
        color: "#ffca28",
        stroke: "#3e1100",
        strokeThickness: 5,
      })
      .setOrigin(1, 0.5)
      .setVisible(false);
    this.container.add(this.goArrow);

    this.refresh(level.mode);
  }

  refresh(mode: "rungun" | "sleigh" = "rungun"): void {
    this.scoreText.setText(String(gameState.score).padStart(6, "0"));
    this.livesText.setText(`VIDAS: ${gameState.lives}`);
    this.creditText.setText(`CREDITS: 0${gameState.credits}`);

    for (let i = 0; i < this.heartIcons.length; i++) {
      this.heartIcons[i].setTexture(i < gameState.hearts ? "hud_heart_full" : "hud_heart_empty");
    }

    if (mode === "sleigh") {
      this.armsLabel.setText("REGALOS");
      this.armsVal.setText(`LV.${gameState.sleighPower}`);
    } else if (gameState.weapon === "pistol") {
      this.armsLabel.setText("PISTOLA");
      this.armsVal.setText("INF");
    } else if (gameState.weapon === "machinegun") {
      this.armsLabel.setText("AMETRAL.");
      this.armsVal.setText(String(gameState.ammo).padStart(3, "0"));
    } else {
      this.armsLabel.setText("LANZA-G");
      this.armsVal.setText(String(gameState.ammo).padStart(3, "0"));
    }

    this.bombVal.setText(String(gameState.balloons).padStart(2, "0"));
  }

  tickTimer(deltaMs: number): void {
    this.timerAccum += deltaMs;
    if (this.timerAccum >= 1800) {
      this.timerAccum = 0;
      if (this.remainingSeconds > 0) {
        this.remainingSeconds -= 1;
        this.timerText.setText(String(this.remainingSeconds).padStart(2, "0"));
      }
    }
  }

  showGoPrompt(): void {
    this.goArrow.setVisible(true);
    this.scene.tweens.killTweensOf(this.goArrow);
    this.scene.tweens.add({
      targets: this.goArrow,
      alpha: { from: 1, to: 0.15 },
      duration: 240,
      yoyo: true,
      repeat: 5,
      onComplete: () => this.goArrow.setVisible(false),
    });
  }

  showBossBar(name: string, ratio: number): void {
    this.bossBarBg.setVisible(true);
    this.bossBarFill.setVisible(true);
    this.bossNameText.setVisible(true).setText(`JEFE: ${name}`);
    this.bossBarFill.width = Math.max(0, 472 * Phaser.Math.Clamp(ratio, 0, 1));
  }

  hideBossBar(): void {
    this.bossBarBg.setVisible(false);
    this.bossBarFill.setVisible(false);
    this.bossNameText.setVisible(false);
  }

  showBanner(title: string, subtitle: string, color = "#ffca28", duration = 2000): void {
    const bg = this.scene.add
      .rectangle(GAME_W / 2, GAME_H / 2 - 20, GAME_W, 114, 0x080d18, 0.82)
      .setScrollFactor(0)
      .setDepth(120);
    const lineTop = this.scene.add
      .rectangle(GAME_W / 2, GAME_H / 2 - 77, GAME_W, 3, 0xffca28, 0.85)
      .setScrollFactor(0)
      .setDepth(121);
    const lineBot = this.scene.add
      .rectangle(GAME_W / 2, GAME_H / 2 + 37, GAME_W, 3, 0xffca28, 0.85)
      .setScrollFactor(0)
      .setDepth(121);

    const t1 = this.scene.add
      .text(GAME_W / 2, GAME_H / 2 - 36, title, {
        fontFamily: FONT_ARCADE,
        fontSize: "28px",
        color,
        stroke: "#111111",
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(122);
    const t2 = this.scene.add
      .text(GAME_W / 2, GAME_H / 2 + 12, subtitle, {
        fontFamily: FONT_UI,
        fontSize: "18px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(122);

    this.scene.time.delayedCall(duration, () => {
      this.scene.tweens.add({
        targets: [bg, lineTop, lineBot, t1, t2],
        alpha: 0,
        duration: 280,
        onComplete: () => {
          bg.destroy();
          lineTop.destroy();
          lineBot.destroy();
          t1.destroy();
          t2.destroy();
        },
      });
    });
  }
}
