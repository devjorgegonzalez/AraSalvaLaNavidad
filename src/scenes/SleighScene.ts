import Phaser from "phaser";
import { GAME_H, GAME_W, LEVELS, LevelMeta } from "../config/dedication";
import { gameState } from "../config/gameState";
import { soundEngine } from "../audio/SoundEngine";
import { InputManager } from "../input/InputManager";
import { MetalSlugHud } from "../ui/MetalSlugHud";
import { spawnExplosion, spawnFloatingText } from "../effects/PixelFx";

interface AirEnemyData {
  kind: "plane" | "heli";
  hp: number;
  baseY: number;
  phase: number;
  shootTimer: number;
}

interface AirBossState {
  sprite: Phaser.Physics.Arcade.Sprite;
  hp: number;
  maxHp: number;
  attackTimer: number;
  escortTimer: number;
  phase: number;
  defeated: boolean;
}

export class SleighScene extends Phaser.Scene {
  private level!: LevelMeta;
  private inputMgr!: InputManager;
  private hud!: MetalSlugHud;

  private bgTile!: Phaser.GameObjects.TileSprite;
  private clouds: Phaser.GameObjects.Rectangle[] = [];
  private sleigh!: Phaser.Physics.Arcade.Sprite;
  private playerBullets!: Phaser.Physics.Arcade.Group;
  private enemyBullets!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;

  private fireCooldown = 0;
  private bombCooldown = 0;
  private invulnTimer = 0;
  private elapsedMs = 0;
  private waveTimer = 0;
  private bossTriggered = false;
  private boss: AirBossState | null = null;
  private stageFinished = false;
  private paused = false;
  private pauseOverlay?: Phaser.GameObjects.Container;
  private giftIdx = 0;

  constructor() {
    super("SleighScene");
  }

  init(): void {
    gameState.currentLevel = 3;
    gameState.resetLevelStats();
    gameState.balloons = Math.max(gameState.balloons, 5);
    this.level = LEVELS[2];
    this.fireCooldown = 0;
    this.bombCooldown = 0;
    this.invulnTimer = 0;
    this.elapsedMs = 0;
    this.waveTimer = 900;
    this.bossTriggered = false;
    this.boss = null;
    this.stageFinished = false;
    this.paused = false;
    this.clouds = [];
  }

  create(): void {
    this.physics.world.setBounds(0, 34, GAME_W, GAME_H - 54);

    // Majestic La Gran Sabana + Salto Ángel parallax scrolling backdrop!
    this.bgTile = this.add
      .tileSprite(0, 0, GAME_W, GAME_H, "bg_level3")
      .setOrigin(0, 0)
      .setDepth(0);

    // Drifting golden-hour pixel cloud streaks for aerial speed sensation
    for (let i = 0; i < 16; i++) {
      const c = this.add
        .rectangle(
          Math.random() * GAME_W,
          36 + Math.random() * (GAME_H - 60),
          14 + Math.random() * 24,
          3,
          0xffe0b2,
          0.35
        )
        .setDepth(4);
      this.clouds.push(c);
    }

    this.playerBullets = this.physics.add.group({ allowGravity: false });
    this.enemyBullets = this.physics.add.group({ allowGravity: false });
    this.enemies = this.physics.add.group({ allowGravity: false });
    this.pickups = this.physics.add.group({ allowGravity: false });

    // Ara in the Rocket Santa Sleigh!
    this.sleigh = this.physics.add.sprite(74, GAME_H / 2 + 6, "ara_sleigh").setDepth(30);
    this.sleigh.setCollideWorldBounds(true);
    this.sleigh.body?.setSize(48, 28);
    this.sleigh.body?.setOffset(14, 16);

    // Collisions
    this.physics.add.overlap(this.playerBullets, this.enemies, (bObj, eObj) => {
      this.hitAirEnemy(bObj as Phaser.Physics.Arcade.Sprite, eObj as Phaser.Physics.Arcade.Sprite);
    });
    this.physics.add.overlap(this.sleigh, this.enemyBullets, (_s, ebObj) => {
      (ebObj as Phaser.Physics.Arcade.Sprite).destroy();
      this.damagePlayer();
    });
    this.physics.add.overlap(this.sleigh, this.enemies, (_s, eObj) => {
      const e = eObj as Phaser.Physics.Arcade.Sprite;
      spawnExplosion(this, e.x, e.y, false);
      e.destroy();
      this.damagePlayer();
    });
    this.physics.add.overlap(this.sleigh, this.pickups, (_s, pObj) => {
      this.collectAirPickup(pObj as Phaser.Physics.Arcade.Sprite);
    });

    this.inputMgr = new InputManager(this);
    this.hud = new MetalSlugHud(this, this.level);

    soundEngine.playMusic("level3");
    soundEngine.announce("Final Mission! Fly the Christmas Sleigh!");
    this.hud.showBanner("FINAL MISSION!", "TRINEO SOBRE LA GRAN SABANA • ¡DISPARA REGALOS!", "#ffca28", 2400);
  }

  update(_time: number, delta: number): void {
    const ctrl = this.inputMgr.poll();

    if (ctrl.pauseJustPressed && !this.stageFinished) {
      this.togglePause();
      return;
    }
    if (this.paused || this.stageFinished) return;

    this.elapsedMs += delta;
    this.hud.tickTimer(delta);
    this.fireCooldown = Math.max(0, this.fireCooldown - delta);
    this.bombCooldown = Math.max(0, this.bombCooldown - delta);

    if (this.invulnTimer > 0) {
      this.invulnTimer -= delta;
      this.sleigh.setAlpha(Math.floor(this.invulnTimer / 70) % 2 === 0 ? 0.35 : 1);
      if (this.invulnTimer <= 0) this.sleigh.setAlpha(1);
    }

    // Smooth aerial scrolling
    this.bgTile.tilePositionX += delta * 0.055;
    for (const c of this.clouds) {
      c.x -= delta * 0.14;
      if (c.x < -30) {
        c.x = GAME_W + 20;
        c.y = 36 + Math.random() * (GAME_H - 60);
      }
    }

    // Jet thruster flame particle behind sleigh
    if (Math.random() < 0.6) {
      const flame = this.add
        .rectangle(
          this.sleigh.x - 36,
          this.sleigh.y + 4 + (Math.random() - 0.5) * 6,
          6,
          4,
          Math.random() < 0.5 ? 0xffeb3b : 0xff5722
        )
        .setDepth(28);
      this.tweens.add({
        targets: flame,
        x: flame.x - 24,
        alpha: 0,
        scale: 0.2,
        duration: 160,
        onComplete: () => flame.destroy(),
      });
    }

    this.updateSleigh(ctrl);
    this.updateWaves(delta);
    this.updateAirEnemies(delta);
    this.updateFinalBoss(delta);
    this.cleanupOffscreen();
  }

  private togglePause(): void {
    this.paused = !this.paused;
    this.physics.world.isPaused = this.paused;
    if (this.paused) {
      const box = this.add.rectangle(GAME_W / 2, GAME_H / 2, 220, 76, 0x0b0e14, 0.9).setStrokeStyle(2, 0xffca28);
      const t1 = this.add
        .text(GAME_W / 2, GAME_H / 2 - 14, "PAUSA", {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: "13px",
          color: "#ffca28",
        })
        .setOrigin(0.5);
      const t2 = this.add
        .text(GAME_W / 2, GAME_H / 2 + 12, "ESC / P PARA CONTINUAR", {
          fontFamily: '"Press Start 2P", monospace',
          fontSize: "6px",
          color: "#ffffff",
        })
        .setOrigin(0.5);
      this.pauseOverlay = this.add.container(0, 0, [box, t1, t2]).setDepth(150);
    } else {
      this.pauseOverlay?.destroy();
      this.pauseOverlay = undefined;
    }
  }

  private updateSleigh(ctrl: ReturnType<InputManager["poll"]>): void {
    const body = this.sleigh.body as Phaser.Physics.Arcade.Body;
    const spd = 162;
    let vx = 0;
    let vy = 0;
    if (ctrl.left) vx = -spd;
    else if (ctrl.right) vx = spd;
    if (ctrl.up) vy = -spd;
    else if (ctrl.down) vy = spd;

    body.setVelocity(vx, vy);
    // Keep sleigh in playable flight zone
    if (this.sleigh.x > GAME_W - 88) this.sleigh.x = GAME_W - 88;
    if (this.sleigh.x < 36) this.sleigh.x = 36;

    // Slight banking tilt
    this.sleigh.setAngle(vy < 0 ? -5 : vy > 0 ? 5 : 0);

    // Fire wrapped Christmas Presents!
    if (ctrl.fire && this.fireCooldown <= 0) {
      this.fireGifts();
    }

    // Mega-Regalo Special Bomb (C / L / Shift)
    if (ctrl.bombJustPressed && this.bombCooldown <= 0 && gameState.balloons > 0) {
      this.fireMegaGift();
    }
  }

  private fireGifts(): void {
    this.fireCooldown = 145;
    const keys = ["proj_gift_red", "proj_gift_green", "proj_gift_blue"];
    const spawnGift = (dy: number, vy: number) => {
      const k = keys[this.giftIdx++ % keys.length];
      const g = this.playerBullets.create(this.sleigh.x + 34, this.sleigh.y + 4 + dy, k) as Phaser.Physics.Arcade.Sprite;
      g.setDepth(35);
      g.setVelocity(340, vy);
      g.setAngularVelocity(260);
      g.setData("dmg", 1.5);
    };

    if (gameState.sleighPower === 1) {
      spawnGift(0, 0);
    } else if (gameState.sleighPower === 2) {
      spawnGift(-7, -14);
      spawnGift(7, 14);
    } else {
      spawnGift(0, 0);
      spawnGift(-8, -52);
      spawnGift(8, 52);
    }
    soundEngine.sfxGiftFire();
  }

  private fireMegaGift(): void {
    gameState.balloons -= 1;
    this.bombCooldown = 750;
    this.hud.refresh("sleigh");

    const mega = this.add.image(this.sleigh.x + 30, this.sleigh.y, "proj_mega_gift").setDepth(45);
    soundEngine.sfxBalloonLaunch();

    this.tweens.add({
      targets: mega,
      x: Math.min(GAME_W - 70, this.sleigh.x + 160),
      angle: 360,
      scale: 1.5,
      duration: 380,
      onComplete: () => {
        const mx = mega.x;
        const my = mega.y;
        mega.destroy();
        spawnExplosion(this, mx, my, true);
        soundEngine.sfxExplosion(true);
        spawnFloatingText(this, mx, my - 18, "¡MEGA-REGALO!", "#ffca28");

        // Clear enemy bullets & deal massive damage to all airborne enemies + boss
        this.enemyBullets.clear(true, true);
        for (const obj of this.enemies.getChildren()) {
          const e = obj as Phaser.Physics.Arcade.Sprite;
          if (e.active) this.damageAirEnemy(e, 8);
        }
        if (this.boss && !this.boss.defeated) {
          this.damageBoss(12);
        }
      },
    });
  }

  private updateWaves(delta: number): void {
    if (this.bossTriggered) return;

    // Trigger Final Boss after 34 seconds of exhilarating aerial combat!
    if (this.elapsedMs >= 34000) {
      this.startFinalBoss();
      return;
    }

    this.waveTimer -= delta;
    if (this.waveTimer <= 0) {
      this.waveTimer = 1850;
      const roll = Math.random();
      if (roll < 0.55) {
        // Biplane squadron (2-3 planes!)
        const count = this.elapsedMs > 15000 ? 3 : 2;
        const startY = 64 + Math.random() * 90;
        for (let i = 0; i < count; i++) {
          this.time.delayedCall(i * 320, () => {
            if (!this.stageFinished) this.spawnAirEnemy("plane", startY + (i - 1) * 26);
          });
        }
      } else {
        // Attack helicopter pair
        this.spawnAirEnemy("heli", 62 + Math.random() * 45);
        if (this.elapsedMs > 12000) {
          this.spawnAirEnemy("heli", 136 + Math.random() * 45);
        }
      }

      // Drop aerial Christmas upgrades periodically
      if (Math.random() < 0.34) {
        const kind =
          gameState.sleighPower < 3 && Math.random() < 0.55
            ? "gift_up"
            : Math.random() < 0.5
            ? "hallaca"
            : "mega_pack";
        this.spawnAirPickup(GAME_W + 20, 66 + Math.random() * 110, kind);
      }
    }
  }

  private spawnAirEnemy(kind: "plane" | "heli", y: number): void {
    const e = this.enemies.create(GAME_W + 34, Phaser.Math.Clamp(y, 54, GAME_H - 42), kind === "plane" ? "capy_plane" : "capy_heli") as Phaser.Physics.Arcade.Sprite;
    e.setDepth(26);
    (e.body as Phaser.Physics.Arcade.Body).setSize(46, 28);
    const data: AirEnemyData = {
      kind,
      hp: kind === "heli" ? 5 : 3,
      baseY: e.y,
      phase: Math.random() * Math.PI * 2,
      shootTimer: 750 + Math.random() * 650,
    };
    e.setData("ai", data);
  }

  private updateAirEnemies(delta: number): void {
    for (const obj of this.enemies.getChildren()) {
      const e = obj as Phaser.Physics.Arcade.Sprite;
      if (!e.active) continue;
      const ai = e.getData("ai") as AirEnemyData;
      const body = e.body as Phaser.Physics.Arcade.Body;
      ai.phase += delta * 0.0045;

      if (ai.kind === "plane") {
        body.setVelocityX(-105);
        e.y = ai.baseY + Math.sin(ai.phase) * 26;
      } else {
        // Helicopter hovers near right side then strafes
        if (e.x > GAME_W - 110) {
          body.setVelocityX(-70);
        } else {
          body.setVelocityX(-26);
        }
        e.y = ai.baseY + Math.cos(ai.phase * 0.8) * 18;
      }

      ai.shootTimer -= delta;
      if (ai.shootTimer <= 0 && e.x < GAME_W - 10 && e.x > 60) {
        ai.shootTimer = ai.kind === "heli" ? 1300 : 1550;
        const b = this.enemyBullets.create(e.x - 24, e.y + 4, "proj_enemy_snow") as Phaser.Physics.Arcade.Sprite;
        b.setDepth(34);
        const angle = Phaser.Math.Angle.Between(b.x, b.y, this.sleigh.x, this.sleigh.y);
        b.setVelocity(Math.cos(angle) * 155, Math.sin(angle) * 155);
      }
    }
  }

  private startFinalBoss(): void {
    this.bossTriggered = true;
    soundEngine.playMusic("boss");
    soundEngine.sfxWarning();
    soundEngine.announce("Final Boss! The Evil Capybara King!");
    this.hud.showBanner("WARNING!", "JEFE FINAL: GRAN REY CAPIBARA", "#ff5252", 2200);

    const maxHp = 110;
    const sprite = this.physics.add.sprite(GAME_W + 96, GAME_H / 2 + 4, "boss3_blimp").setDepth(27);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(124, 92);
    body.setOffset(20, 18);

    this.boss = {
      sprite,
      hp: maxHp,
      maxHp,
      attackTimer: 1600,
      escortTimer: 4500,
      phase: 0,
      defeated: false,
    };

    this.tweens.add({
      targets: sprite,
      x: GAME_W - 86,
      duration: 1700,
      ease: "Cubic.easeOut",
    });

    this.physics.add.overlap(this.playerBullets, sprite, (bObj) => {
      const b = bObj as Phaser.Physics.Arcade.Sprite;
      if (!this.boss || this.boss.defeated) return;
      const dmg = Number(b.getData("dmg") ?? 1.5);
      spawnExplosion(this, b.x, b.y, false);
      b.destroy();
      this.damageBoss(dmg);
    });

    this.physics.add.overlap(this.sleigh, sprite, () => {
      if (this.boss && !this.boss.defeated) this.damagePlayer();
    });

    this.hud.showBossBar(this.level.bossName, 1);
  }

  private updateFinalBoss(delta: number): void {
    if (!this.boss || this.boss.defeated) return;
    const bs = this.boss;
    const s = bs.sprite;
    bs.phase += delta * 0.0022;
    s.y = GAME_H / 2 + 4 + Math.sin(bs.phase) * 44;

    if (bs.hp < bs.maxHp * 0.5 && Math.random() < 0.1) {
      spawnExplosion(this, s.x + (Math.random() - 0.5) * 80, s.y + (Math.random() - 0.5) * 55, false);
    }

    bs.attackTimer -= delta;
    if (bs.attackTimer <= 0) {
      const enraged = bs.hp < bs.maxHp * 0.45;
      bs.attackTimer = enraged ? 950 : 1280;

      // Twin cannons + spread coal barrage!
      const angles = enraged ? [-0.36, -0.14, 0, 0.14, 0.36] : [-0.24, 0, 0.24];
      const baseAngle = Phaser.Math.Angle.Between(s.x - 58, s.y, this.sleigh.x, this.sleigh.y);
      angles.forEach((a, i) => {
        const key = i === Math.floor(angles.length / 2) ? "proj_boss_shell" : "proj_enemy_snow";
        const proj = this.enemyBullets.create(s.x - 58, s.y - 6, key) as Phaser.Physics.Arcade.Sprite;
        proj.setDepth(35);
        proj.setVelocity(Math.cos(baseAngle + a) * 165, Math.sin(baseAngle + a) * 165);
      });
      soundEngine.sfxExplosion(false);
    }

    bs.escortTimer -= delta;
    if (bs.escortTimer <= 0) {
      bs.escortTimer = 4600;
      if (this.enemies.countActive(true) < 2) {
        this.spawnAirEnemy(Math.random() < 0.5 ? "plane" : "heli", 64 + Math.random() * 110);
      }
      if (Math.random() < 0.5) {
        const drop = gameState.hearts <= 2 ? "hallaca" : gameState.sleighPower < 3 ? "gift_up" : "mega_pack";
        this.spawnAirPickup(GAME_W + 16, 66 + Math.random() * 100, drop);
      }
    }
  }

  private damageBoss(dmg: number): void {
    if (!this.boss || this.boss.defeated) return;
    this.boss.hp -= dmg;
    soundEngine.sfxHit();
    this.boss.sprite.setTintFill(0xffffff);
    this.time.delayedCall(55, () => this.boss?.sprite.clearTint());
    this.hud.showBossBar(this.level.bossName, this.boss.hp / this.boss.maxHp);

    if (this.boss.hp <= 0) {
      this.defeatFinalBoss();
    }
  }

  private defeatFinalBoss(): void {
    if (!this.boss) return;
    this.boss.defeated = true;
    this.stageFinished = true;
    this.enemyBullets.clear(true, true);
    this.enemies.clear(true, true);
    this.hud.hideBossBar();

    gameState.addScore(10000);
    this.hud.refresh("sleigh");

    const bx = this.boss.sprite.x;
    const by = this.boss.sprite.y;

    // Massive grand finale chain explosion!
    for (let i = 0; i < 12; i++) {
      this.time.delayedCall(i * 210, () => {
        spawnExplosion(
          this,
          bx + (Math.random() - 0.5) * 110,
          by + (Math.random() - 0.5) * 80,
          i >= 9
        );
        soundEngine.sfxExplosion(i >= 9);
      });
    }

    this.time.delayedCall(2200, () => {
      this.boss?.sprite.destroy();
      soundEngine.playMusic("victory");
      soundEngine.announce("All Missions Complete! Merry Christmas Aracelis!");
      this.hud.showBanner("¡NAVIDAD SALVADA!", "¡EL GRAN REY CAPIBARA FUE DERROTADO!", "#69f0ae", 2500);
    });

    this.time.delayedCall(4800, () => {
      this.scene.start("VictoryScene");
    });
  }

  private hitAirEnemy(b: Phaser.Physics.Arcade.Sprite, e: Phaser.Physics.Arcade.Sprite): void {
    const dmg = Number(b.getData("dmg") ?? 1.5);
    spawnExplosion(this, b.x, b.y, false);
    b.destroy();
    this.damageAirEnemy(e, dmg);
  }

  private damageAirEnemy(e: Phaser.Physics.Arcade.Sprite, dmg: number): void {
    if (!e.active) return;
    const ai = e.getData("ai") as AirEnemyData;
    ai.hp -= dmg;
    e.setTintFill(0xffffff);
    this.time.delayedCall(60, () => e.active && e.clearTint());
    soundEngine.sfxHit();

    if (ai.hp <= 0) {
      const pts = ai.kind === "heli" ? 450 : 300;
      gameState.addScore(pts);
      this.hud.refresh("sleigh");
      spawnExplosion(this, e.x, e.y, true);
      soundEngine.sfxExplosion(false);
      spawnFloatingText(this, e.x, e.y - 10, `+${pts}`);
      e.destroy();
    }
  }

  private spawnAirPickup(x: number, y: number, kind: "gift_up" | "hallaca" | "mega_pack"): void {
    const tex = kind === "gift_up" ? "pickup_g" : kind === "hallaca" ? "item_hallaca" : "proj_mega_gift";
    const p = this.pickups.create(x, y, tex) as Phaser.Physics.Arcade.Sprite;
    p.setDepth(28);
    p.setVelocityX(-72);
    p.setData("kind", kind);
  }

  private collectAirPickup(p: Phaser.Physics.Arcade.Sprite): void {
    const kind = p.getData("kind") as "gift_up" | "hallaca" | "mega_pack";
    const x = p.x;
    const y = p.y;
    p.destroy();

    if (kind === "gift_up") {
      gameState.sleighPower = Math.min(3, gameState.sleighPower + 1);
      gameState.addScore(500);
      soundEngine.sfxPickup();
      soundEngine.announce("Gift Cannon Power Up!");
      spawnFloatingText(this, x, y - 10, `CAÑÓN REGALOS LV.${gameState.sleighPower}!`, "#ffca28");
    } else if (kind === "hallaca") {
      gameState.heal(2);
      gameState.levelHallacas += 1;
      gameState.totalHallacas += 1;
      gameState.addScore(600);
      soundEngine.sfxHeal();
      spawnFloatingText(this, x, y - 10, "HALLACA AÉREA +2♥!", "#69f0ae");
    } else {
      gameState.balloons = Math.min(15, gameState.balloons + 3);
      gameState.addScore(400);
      soundEngine.sfxPickup();
      spawnFloatingText(this, x, y - 10, "+3 MEGA-REGALOS!", "#ff8a80");
    }
    this.hud.refresh("sleigh");
  }

  private damagePlayer(): void {
    if (this.invulnTimer > 0 || this.stageFinished) return;
    this.invulnTimer = 1400;
    soundEngine.sfxHurt();
    this.cameras.main.shake(140, 0.012);

    const outcome = gameState.takeDamage(1);
    this.hud.refresh("sleigh");

    if (outcome === "lost_life") {
      gameState.sleighPower = Math.max(1, gameState.sleighPower - 1);
      spawnFloatingText(this, this.sleigh.x, this.sleigh.y - 24, "¡VIDA PERDIDA!", "#ff5252");
      this.hud.refresh("sleigh");
    } else if (outcome === "game_over") {
      this.stageFinished = true;
      soundEngine.stopMusic();
      this.time.delayedCall(700, () => {
        this.scene.start("GameOverScene", { failedLevel: 3 });
      });
    }
  }

  private cleanupOffscreen(): void {
    for (const grp of [this.playerBullets, this.enemyBullets, this.enemies, this.pickups]) {
      for (const obj of grp.getChildren()) {
        const s = obj as Phaser.Physics.Arcade.Sprite;
        if (s.x < -70 || s.x > GAME_W + 90 || s.y < -50 || s.y > GAME_H + 50) {
          s.destroy();
        }
      }
    }
  }
}
