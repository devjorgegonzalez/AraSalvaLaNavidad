import Phaser from "phaser";
import { FONT_ARCADE, FONT_UI, GAME_H, GAME_W, LevelMeta } from "../config/dedication";
import { gameState } from "../config/gameState";

/**
 * Full HD 1920x1080 Modern Arcade HUD:
 * Crystal-clear 120x120 portrait of Ara, glossy 48x44 hearts, crisp telemetry cards,
 * bold 60px golden timer, and safe margins on all 4 edges.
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
      .rectangle(282, 88, 512, 136, 0x0b1220, 0.8)
      .setStrokeStyle(3, 0x90a4ae, 0.85);
    const pFrame = scene.add.rectangle(94, 88, 120, 120, 0x182538).setStrokeStyle(4, 0xffca28);
    const portrait = scene.add.image(94, 88, "portrait_ara").setDisplaySize(112, 112);
    this.container.add([playerPanel, pFrame, portrait]);

    // Score
    this.scoreText = scene.add.text(172, 30, "000000", {
      fontFamily: FONT_ARCADE,
      fontSize: "28px",
      color: "#ffffff",
      stroke: "#000000",
      strokeThickness: 6,
    });
    this.container.add(this.scoreText);

    // 5 Glossy 48x44 Hearts
    for (let i = 0; i < gameState.maxHearts; i++) {
      const h = scene.add.image(196 + i * 56, 90, "hud_heart_full");
      this.heartIcons.push(h);
      this.container.add(h);
    }

    this.livesText = scene.add.text(172, 120, "VIDAS: 3", {
      fontFamily: FONT_UI,
      fontSize: "26px",
      fontStyle: "bold",
      color: "#ffd54f",
      stroke: "#000000",
      strokeThickness: 5,
    });
    this.container.add(this.livesText);

    // Sleek Weapon / Bomb Telemetry Card
    const armsBox = scene.add
      .rectangle(768, 88, 412, 124, 0x0b1220, 0.8)
      .setStrokeStyle(3, 0x4fc3f7, 0.8);
    this.container.add(armsBox);

    this.armsLabel = scene.add.text(590, 40, "PISTOLA", {
      fontFamily: FONT_UI,
      fontSize: "26px",
      fontStyle: "bold",
      color: "#80deea",
      stroke: "#000000",
      strokeThickness: 4,
    });
    this.armsVal = scene.add.text(590, 80, "INF", {
      fontFamily: FONT_ARCADE,
      fontSize: "30px",
      color: "#ffca28",
      stroke: "#000000",
      strokeThickness: 6,
    });

    const bombLabel = scene.add.text(804, 40, level.mode === "sleigh" ? "MEGA" : "GLOBOS", {
      fontFamily: FONT_UI,
      fontSize: "26px",
      fontStyle: "bold",
      color: "#ff8a80",
      stroke: "#000000",
      strokeThickness: 4,
    });
    this.bombVal = scene.add.text(820, 80, "08", {
      fontFamily: FONT_ARCADE,
      fontSize: "30px",
      color: "#ffca28",
      stroke: "#000000",
      strokeThickness: 6,
    });
    this.container.add([this.armsLabel, this.armsVal, bombLabel, this.bombVal]);

    // Bold Golden Countdown Timer
    this.timerText = scene.add
      .text(1080, 88, "99", {
        fontFamily: FONT_ARCADE,
        fontSize: "58px",
        color: "#ffb300",
        stroke: "#2b0d00",
        strokeThickness: 10,
      })
      .setOrigin(0.5);
    this.container.add(this.timerText);

    // Right-side Stage Badge (safely clear of both Timer & top-right SFX/PAD buttons!)
    const badgeBg = scene.add
      .rectangle(1480, 88, 456, 68, 0x0b1220, 0.78)
      .setStrokeStyle(3, 0xffca28, 0.75);
    const stageBadge = scene.add
      .text(1480, 88, `${level.code} • ${level.shortLocation}`, {
        fontFamily: FONT_UI,
        fontSize: "28px",
        fontStyle: "bold",
        color: "#ffe082",
        stroke: "#000000",
        strokeThickness: 5,
      })
      .setOrigin(0.5);
    this.container.add([badgeBg, stageBadge]);

    // Bottom Status Strip
    this.levelText = scene.add
      .text(GAME_W * 0.48, GAME_H - 36, `${level.code}: ${level.name}`, {
        fontFamily: FONT_UI,
        fontSize: "28px",
        fontStyle: "bold",
        color: "#eceff1",
        stroke: "#000000",
        strokeThickness: 6,
      })
      .setOrigin(0.5);
    this.creditText = scene.add
      .text(GAME_W - 44, GAME_H - 36, "CREDITS: 03", {
        fontFamily: FONT_ARCADE,
        fontSize: "24px",
        color: "#ffca28",
        stroke: "#000000",
        strokeThickness: 6,
      })
      .setOrigin(1, 0.5);
    this.container.add([this.levelText, this.creditText]);

    // Boss HP Bar (positioned cleanly below top HUD so it's never clipped at the bottom edge)
    this.bossBarBg = scene.add
      .rectangle(GAME_W / 2, 212, 860, 30, 0x0b101a, 0.92)
      .setStrokeStyle(4, 0xffca28)
      .setVisible(false);
    this.bossBarFill = scene.add
      .rectangle(GAME_W / 2 - 422, 212, 844, 18, 0xe53935)
      .setOrigin(0, 0.5)
      .setVisible(false);
    this.bossNameText = scene.add
      .text(GAME_W / 2, 176, "", {
        fontFamily: FONT_ARCADE,
        fontSize: "24px",
        color: "#ffca28",
        stroke: "#000000",
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setVisible(false);
    this.container.add([this.bossBarBg, this.bossBarFill, this.bossNameText]);

    // Blinking "GO! ▶"
    this.goArrow = scene.add
      .text(GAME_W - 60, 260, "GO! ▶", {
        fontFamily: FONT_ARCADE,
        fontSize: "44px",
        color: "#ffca28",
        stroke: "#3e1100",
        strokeThickness: 9,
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
    this.bossBarFill.width = Math.max(0, 844 * Phaser.Math.Clamp(ratio, 0, 1));
  }

  hideBossBar(): void {
    this.bossBarBg.setVisible(false);
    this.bossBarFill.setVisible(false);
    this.bossNameText.setVisible(false);
  }

  showBanner(title: string, subtitle: string, color = "#ffca28", duration = 2000): void {
    const bg = this.scene.add
      .rectangle(GAME_W / 2, GAME_H / 2 - 40, GAME_W, 228, 0x080d18, 0.84)
      .setScrollFactor(0)
      .setDepth(120);
    const lineTop = this.scene.add
      .rectangle(GAME_W / 2, GAME_H / 2 - 154, GAME_W, 6, 0xffca28, 0.88)
      .setScrollFactor(0)
      .setDepth(121);
    const lineBot = this.scene.add
      .rectangle(GAME_W / 2, GAME_H / 2 + 74, GAME_W, 6, 0xffca28, 0.88)
      .setScrollFactor(0)
      .setDepth(121);

    const t1 = this.scene.add
      .text(GAME_W / 2, GAME_H / 2 - 72, title, {
        fontFamily: FONT_ARCADE,
        fontSize: "56px",
        color,
        stroke: "#111111",
        strokeThickness: 12,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(122);
    const t2 = this.scene.add
      .text(GAME_W / 2, GAME_H / 2 + 24, subtitle, {
        fontFamily: FONT_UI,
        fontSize: "36px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 7,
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
