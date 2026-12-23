import Phaser from "phaser";
import { GAME_H, GAME_W, LevelMeta } from "../config/dedication";
import { gameState } from "../config/gameState";

/**
 * Authentic 1996 Neo Geo Metal Slug Arcade HUD:
 * Top-left: Ara Portrait + Score + 5 Hearts + 1UP lives
 * Top-center: Metallic beveled ARMS & BOMB boxes + Golden Timer
 * Bottom: LEVEL-X and CREDIT 0X
 * Plus Boss Health Bar & GO! / WARNING! / MISSION START banners.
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

    // Portrait frame (top-left)
    const pFrame = scene.add.rectangle(19, 19, 30, 30, 0x1b2638).setStrokeStyle(2, 0xb0bec5);
    const portrait = scene.add.image(19, 19, "portrait_ara").setDisplaySize(26, 26);
    this.container.add([pFrame, portrait]);

    // Score & 1UP
    this.scoreText = scene.add.text(38, 5, "000000", {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: "8px",
      color: "#ffffff",
      stroke: "#000000",
      strokeThickness: 2,
    });
    this.container.add(this.scoreText);

    // 5 Pixel Hearts
    for (let i = 0; i < gameState.maxHearts; i++) {
      const h = scene.add.image(43 + i * 12, 20, "hud_heart_full");
      this.heartIcons.push(h);
      this.container.add(h);
    }

    this.livesText = scene.add.text(38, 28, "1UP=3", {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: "7px",
      color: "#ffd54f",
      stroke: "#000000",
      strokeThickness: 2,
    });
    this.container.add(this.livesText);

    // Beveled Metal Slug ARMS / BOMB box
    const armsBox = scene.add
      .rectangle(154, 17, 100, 26, 0x263238, 0.82)
      .setStrokeStyle(1, 0xcfd8dc);
    this.container.add(armsBox);

    this.armsLabel = scene.add.text(109, 7, "ARMS", {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: "7px",
      color: "#eceff1",
      stroke: "#000000",
      strokeThickness: 2,
    });
    this.armsVal = scene.add.text(109, 18, "INF", {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: "8px",
      color: "#ffca28",
      stroke: "#000000",
      strokeThickness: 2,
    });

    const bombLabel = scene.add.text(162, 7, level.mode === "sleigh" ? "MEGA" : "GLOB", {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: "7px",
      color: "#eceff1",
      stroke: "#000000",
      strokeThickness: 2,
    });
    this.bombVal = scene.add.text(168, 18, "08", {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: "8px",
      color: "#ffca28",
      stroke: "#000000",
      strokeThickness: 2,
    });
    this.container.add([this.armsLabel, this.armsVal, bombLabel, this.bombVal]);

    // Big yellow-orange Metal Slug countdown timer
    this.timerText = scene.add
      .text(230, 17, "99", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "15px",
        color: "#ffb300",
        stroke: "#210c00",
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    this.container.add(this.timerText);

    // Right side stage badge (compact so it never touches the timer)
    const stageBadge = scene.add
      .text(GAME_W - 8, 12, level.shortLocation, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
        color: "#ffe082",
        stroke: "#000000",
        strokeThickness: 2,
      })
      .setOrigin(1, 0);
    this.container.add(stageBadge);

    // Bottom arcade status bar (LEVEL-X / CREDIT)
    this.levelText = scene.add
      .text(GAME_W * 0.45, GAME_H - 11, level.code, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
        color: "#eceff1",
        stroke: "#000000",
        strokeThickness: 2,
      })
      .setOrigin(0.5);
    this.creditText = scene.add
      .text(GAME_W - 10, GAME_H - 11, "CREDIT 03", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
        color: "#eceff1",
        stroke: "#000000",
        strokeThickness: 2,
      })
      .setOrigin(1, 0.5);
    this.container.add([this.levelText, this.creditText]);

    // Boss HP Bar (hidden until boss starts)
    this.bossBarBg = scene.add
      .rectangle(GAME_W / 2, GAME_H - 25, 220, 9, 0x111111, 0.85)
      .setStrokeStyle(1, 0xffd54f)
      .setVisible(false);
    this.bossBarFill = scene.add
      .rectangle(GAME_W / 2 - 108, GAME_H - 25, 216, 5, 0xe53935)
      .setOrigin(0, 0.5)
      .setVisible(false);
    this.bossNameText = scene.add
      .text(GAME_W / 2, GAME_H - 35, "", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
        color: "#ffca28",
        stroke: "#000000",
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setVisible(false);
    this.container.add([this.bossBarBg, this.bossBarFill, this.bossNameText]);

    // Classic blinking "GO! ->" prompt
    this.goArrow = scene.add
      .text(GAME_W - 14, 58, "GO! ▶", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "10px",
        color: "#ffca28",
        stroke: "#3e1100",
        strokeThickness: 3,
      })
      .setOrigin(1, 0.5)
      .setVisible(false);
    this.container.add(this.goArrow);

    this.refresh(level.mode);
  }

  refresh(mode: "rungun" | "sleigh" = "rungun"): void {
    this.scoreText.setText(String(gameState.score).padStart(6, "0"));
    this.livesText.setText(`1UP=${gameState.lives}`);
    this.creditText.setText(`CREDIT 0${gameState.credits}`);

    for (let i = 0; i < this.heartIcons.length; i++) {
      this.heartIcons[i].setTexture(i < gameState.hearts ? "hud_heart_full" : "hud_heart_empty");
    }

    if (mode === "sleigh") {
      this.armsLabel.setText("GIFT");
      this.armsVal.setText(`LV.${gameState.sleighPower}`);
    } else if (gameState.weapon === "pistol") {
      this.armsLabel.setText("PIST");
      this.armsVal.setText("INF");
    } else if (gameState.weapon === "machinegun") {
      this.armsLabel.setText("W-MG");
      this.armsVal.setText(String(gameState.ammo).padStart(3, "0"));
    } else {
      this.armsLabel.setText("GLOB");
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
    this.bossNameText.setVisible(true).setText(`BOSS: ${name}`);
    this.bossBarFill.width = Math.max(0, 216 * Phaser.Math.Clamp(ratio, 0, 1));
  }

  hideBossBar(): void {
    this.bossBarBg.setVisible(false);
    this.bossBarFill.setVisible(false);
    this.bossNameText.setVisible(false);
  }

  showBanner(title: string, subtitle: string, color = "#ffca28", duration = 2000): void {
    const bg = this.scene.add
      .rectangle(GAME_W / 2, GAME_H / 2 - 12, GAME_W, 54, 0x0b0e14, 0.78)
      .setScrollFactor(0)
      .setDepth(120);
    const t1 = this.scene.add
      .text(GAME_W / 2, GAME_H / 2 - 20, title, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "14px",
        color,
        stroke: "#111111",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(121);
    const t2 = this.scene.add
      .text(GAME_W / 2, GAME_H / 2 + 2, subtitle, {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "7px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(121);

    this.scene.time.delayedCall(duration, () => {
      this.scene.tweens.add({
        targets: [bg, t1, t2],
        alpha: 0,
        duration: 250,
        onComplete: () => {
          bg.destroy();
          t1.destroy();
          t2.destroy();
        },
      });
    });
  }
}
