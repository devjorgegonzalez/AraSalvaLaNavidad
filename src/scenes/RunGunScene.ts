import Phaser from "phaser";
import { FONT_ARCADE, FONT_UI, GAME_H, GAME_W, LEVELS, LevelMeta } from "../config/dedication";
import { gameState, WeaponType } from "../config/gameState";
import { soundEngine } from "../audio/SoundEngine";
import { InputManager } from "../input/InputManager";
import { MetalSlugHud } from "../ui/MetalSlugHud";
import { spawnExplosion, spawnFloatingText, spawnWaterSplash } from "../effects/PixelFx";

interface EnemyData {
  kind: "soldier" | "charger" | "skater" | "heli";
  hp: number;
  shootTimer: number;
  baseY: number;
  phase: number;
}

interface PickupData {
  kind: "hallaca" | "pandejamon" | "weapon_w" | "weapon_b" | "balloon_pack";
}

interface BossState {
  sprite: Phaser.Physics.Arcade.Sprite;
  hp: number;
  maxHp: number;
  attackTimer: number;
  subTimer: number;
  phase: number;
  defeated: boolean;
}

export class RunGunScene extends Phaser.Scene {
  private level!: LevelMeta;
  private inputMgr!: InputManager;
  private hud!: MetalSlugHud;

  private bgTile!: Phaser.GameObjects.TileSprite;
  private player!: Phaser.Physics.Arcade.Sprite;
  private groundGroup!: Phaser.Physics.Arcade.StaticGroup;
  private crateGroup!: Phaser.Physics.Arcade.StaticGroup;
  private playerBullets!: Phaser.Physics.Arcade.Group;
  private enemyBullets!: Phaser.Physics.Arcade.Group;
  private enemies!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.Group;
  private elves!: Phaser.Physics.Arcade.Group;

  private facing: 1 | -1 = 1;
  private isCrouching = false;
  private isAimingUp = false;
  private fireCooldown = 0;
  private bombCooldown = 0;
  private invulnTimer = 0;
  private paused = false;
  private pauseOverlay?: Phaser.GameObjects.Container;

  private spawnedZones = new Set<number>();
  private bossTriggered = false;
  private boss: BossState | null = null;
  private stageFinished = false;
  private snowParticles: Phaser.GameObjects.Arc[] = [];

  constructor() {
    super("RunGunScene");
  }

  init(data?: { levelId?: 1 | 2 }): void {
    const id = data?.levelId ?? (gameState.currentLevel === 2 ? 2 : 1);
    gameState.currentLevel = id;
    gameState.resetLevelStats();
    this.level = LEVELS.find((l) => l.id === id) ?? LEVELS[0];
    this.spawnedZones.clear();
    this.bossTriggered = false;
    this.boss = null;
    this.stageFinished = false;
    this.paused = false;
    this.invulnTimer = 0;
    this.fireCooldown = 0;
    this.bombCooldown = 0;
    this.facing = 1;
    this.snowParticles = [];
  }

  create(): void {
    const worldW = this.level.lengthPx;
    this.physics.world.setBounds(0, 0, worldW, GAME_H);
    this.cameras.main.setBounds(0, 0, worldW, GAME_H);

    // Seamless HD 960x540 Venezuelan parallax backdrop
    this.bgTile = this.add
      .tileSprite(0, 0, GAME_W, GAME_H, this.level.bgKey)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(0);

    // Subtle festive snow / tropical sparkles
    for (let i = 0; i < 30; i++) {
      const flake = this.add
        .circle(
          Math.random() * GAME_W,
          Math.random() * (GAME_H - 90),
          1.5 + Math.random() * 1.5,
          this.level.id === 1 ? 0xfff8e1 : 0xe3f2fd,
          0.65
        )
        .setScrollFactor(0)
        .setDepth(5);
      this.snowParticles.push(flake);
    }

    // HD Ground tiles (128x84)
    this.groundGroup = this.physics.add.staticGroup();
    const groundKey = this.level.id === 1 ? "ground_l1" : "ground_l2";
    for (let x = 64; x < worldW + 128; x += 128) {
      const tile = this.groundGroup.create(x, this.level.groundY + 42, groundKey) as Phaser.Physics.Arcade.Sprite;
      tile.setDepth(10);
      tile.refreshBody();
    }

    // Decorative sandbags along the stage
    const sandbagXs = [580, 1340, 2120, 2940, 3720, 4340];
    for (const sx of sandbagXs) {
      this.add.image(sx, this.level.groundY - 22, "prop_sandbag").setDepth(12);
    }

    // Destructible Christmas supply crates (also jumpable!)
    this.crateGroup = this.physics.add.staticGroup();
    const crateSpots: Array<{ x: number; drop: PickupData["kind"] }> = [
      { x: 760, drop: "weapon_w" },
      { x: 1640, drop: "hallaca" },
      { x: 2440, drop: "weapon_b" },
      { x: 3320, drop: "pandejamon" },
      { x: 4060, drop: "weapon_w" },
    ];
    for (const c of crateSpots) {
      const crate = this.crateGroup.create(c.x, this.level.groundY - 34, "prop_crate") as Phaser.Physics.Arcade.Sprite;
      crate.setDepth(15);
      crate.setData("hp", 3);
      crate.setData("drop", c.drop);
      crate.refreshBody();
    }

    // Rescuable Santa Elves
    this.elves = this.physics.add.group({ allowGravity: true });
    const elfSpots: Array<{ x: number; drop: PickupData["kind"] }> = [
      { x: 1140, drop: "weapon_w" },
      { x: 2740, drop: "weapon_b" },
      { x: 3880, drop: "pandejamon" },
    ];
    for (const e of elfSpots) {
      const elf = this.elves.create(e.x, this.level.groundY - 46, "elf_tied") as Phaser.Physics.Arcade.Sprite;
      elf.setDepth(20);
      elf.setData("rescued", false);
      elf.setData("drop", e.drop);
      elf.body?.setSize(56, 70);
    }

    // Groups
    this.playerBullets = this.physics.add.group({ allowGravity: false });
    this.enemyBullets = this.physics.add.group({ allowGravity: false });
    this.enemies = this.physics.add.group({ allowGravity: true });
    this.pickups = this.physics.add.group({ allowGravity: true });

    // Player (Ara HD 116x116)
    this.player = this.physics.add.sprite(130, this.level.groundY - 64, "ara_idle").setDepth(30);
    this.player.setCollideWorldBounds(true);
    this.player.body?.setSize(48, 94);
    this.player.body?.setOffset(34, 22);

    // Collisions
    this.physics.add.collider(this.player, this.groundGroup);
    this.physics.add.collider(this.player, this.crateGroup);
    this.physics.add.collider(this.enemies, this.groundGroup);
    this.physics.add.collider(this.elves, this.groundGroup);
    this.physics.add.collider(this.pickups, this.groundGroup);

    this.physics.add.overlap(this.playerBullets, this.crateGroup, (bObj, cObj) => {
      this.hitCrate(bObj as Phaser.Physics.Arcade.Sprite, cObj as Phaser.Physics.Arcade.Sprite);
    });

    this.physics.add.overlap(this.playerBullets, this.enemies, (bObj, eObj) => {
      this.hitEnemy(bObj as Phaser.Physics.Arcade.Sprite, eObj as Phaser.Physics.Arcade.Sprite);
    });

    this.physics.add.collider(this.playerBullets, this.groundGroup, (bObj) => {
      const b = bObj as Phaser.Physics.Arcade.Sprite;
      if (b.getData("isBalloon")) {
        this.detonateBalloon(b);
      } else {
        spawnWaterSplash(this, b.x, b.y, false);
        b.destroy();
      }
    });

    this.physics.add.overlap(this.player, this.elves, (_p, elfObj) => {
      this.rescueElf(elfObj as Phaser.Physics.Arcade.Sprite);
    });

    this.physics.add.overlap(this.player, this.pickups, (_p, itemObj) => {
      this.collectPickup(itemObj as Phaser.Physics.Arcade.Sprite);
    });

    this.physics.add.overlap(this.player, this.enemyBullets, (_p, ebObj) => {
      (ebObj as Phaser.Physics.Arcade.Sprite).destroy();
      this.damagePlayer();
    });
    this.physics.add.overlap(this.player, this.enemies, () => {
      this.damagePlayer();
    });

    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);
    this.cameras.main.setDeadzone(90, 400);

    this.inputMgr = new InputManager(this);
    this.hud = new MetalSlugHud(this, this.level);

    soundEngine.playMusic(this.level.theme);
    soundEngine.announce(`Mission ${this.level.id} Start!`);
    this.hud.showBanner(`MISIÓN ${this.level.id}`, `${this.level.name} — ${this.level.location}`);
    this.time.delayedCall(2100, () => {
      if (!this.bossTriggered && !this.stageFinished) this.hud.showGoPrompt();
    });
  }

  update(_time: number, delta: number): void {
    const ctrl = this.inputMgr.poll();

    if (ctrl.pauseJustPressed && !this.stageFinished) {
      this.togglePause();
      return;
    }
    if (this.paused || this.stageFinished) return;

    this.hud.tickTimer(delta);
    this.fireCooldown = Math.max(0, this.fireCooldown - delta);
    this.bombCooldown = Math.max(0, this.bombCooldown - delta);

    if (this.invulnTimer > 0) {
      this.invulnTimer -= delta;
      this.player.setAlpha(Math.floor(this.invulnTimer / 70) % 2 === 0 ? 0.35 : 1);
      if (this.invulnTimer <= 0) this.player.setAlpha(1);
    }

    // Parallax scrolling HD backdrop
    this.bgTile.tilePositionX = this.cameras.main.scrollX * 0.35;

    for (const f of this.snowParticles) {
      f.y += delta * 0.04;
      f.x -= delta * 0.022;
      if (f.y > GAME_H - 80) f.y = 0;
      if (f.x < 0) f.x = GAME_W;
    }

    this.updatePlayer(ctrl);
    this.checkWaveSpawns();
    this.updateEnemies(delta);
    this.updateBoss(delta);
    this.cleanupProjectiles();
  }

  private togglePause(): void {
    this.paused = !this.paused;
    this.physics.world.isPaused = this.paused;
    if (this.paused) {
      const box = this.add.rectangle(GAME_W / 2, GAME_H / 2, 460, 160, 0x0b101d, 0.92).setStrokeStyle(3, 0xffca28);
      const t1 = this.add
        .text(GAME_W / 2, GAME_H / 2 - 28, "PAUSA", {
          fontFamily: FONT_ARCADE,
          fontSize: "28px",
          color: "#ffca28",
        })
        .setOrigin(0.5);
      const t2 = this.add
        .text(GAME_W / 2, GAME_H / 2 + 28, "PRESIONA ESC O P PARA CONTINUAR", {
          fontFamily: FONT_UI,
          fontSize: "17px",
          fontStyle: "bold",
          color: "#ffffff",
        })
        .setOrigin(0.5);
      this.pauseOverlay = this.add.container(0, 0, [box, t1, t2]).setScrollFactor(0).setDepth(150);
    } else {
      this.pauseOverlay?.destroy();
      this.pauseOverlay = undefined;
    }
  }

  private updatePlayer(ctrl: ReturnType<InputManager["poll"]>): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;

    this.isCrouching = onGround && ctrl.down;
    this.isAimingUp = ctrl.up && !this.isCrouching;

    const speed = this.isCrouching ? 130 : 300;
    if (ctrl.left) {
      body.setVelocityX(-speed);
      this.facing = -1;
      this.player.setFlipX(true);
    } else if (ctrl.right) {
      body.setVelocityX(speed);
      this.facing = 1;
      this.player.setFlipX(false);
    } else {
      body.setVelocityX(0);
    }

    if (this.bossTriggered) {
      const minX = this.level.lengthPx - GAME_W + 42;
      if (this.player.x < minX) this.player.x = minX;
    }

    if (ctrl.jumpJustPressed && onGround) {
      body.setVelocityY(-685);
      soundEngine.sfxJump();
    }

    if (!onGround) {
      this.player.anims.stop();
      this.player.setTexture("ara_jump");
      body.setSize(48, 86);
      body.setOffset(34, 26);
    } else if (this.isCrouching) {
      this.player.anims.stop();
      this.player.setTexture("ara_crouch");
      body.setSize(54, 64);
      body.setOffset(31, 30);
    } else if (this.isAimingUp) {
      this.player.anims.stop();
      this.player.setTexture("ara_aim_up");
      body.setSize(48, 94);
      body.setOffset(34, 30);
    } else if (Math.abs(body.velocity.x) > 15) {
      if (!this.player.anims.isPlaying || this.player.anims.currentAnim?.key !== "ara_run") {
        this.player.play("ara_run", true);
      }
      body.setSize(48, 94);
      body.setOffset(34, 22);
    } else {
      this.player.anims.stop();
      this.player.setTexture("ara_idle");
      body.setSize(48, 94);
      body.setOffset(34, 22);
    }

    const wantsFire = gameState.weapon === "machinegun" ? ctrl.fire : ctrl.fireJustPressed || ctrl.fire;
    if (wantsFire && this.fireCooldown <= 0) {
      this.firePrimaryWeapon();
    }

    if (ctrl.bombJustPressed && this.bombCooldown <= 0 && gameState.balloons > 0) {
      this.throwWaterBalloon();
    }
  }

  private firePrimaryWeapon(): void {
    const weapon = gameState.weapon;
    const ox = this.isAimingUp ? this.player.x + this.facing * 10 : this.player.x + this.facing * 46;
    const oy = this.isAimingUp
      ? this.player.y - 54
      : this.isCrouching
      ? this.player.y + 8
      : this.player.y - 6;

    if (weapon === "pistol") {
      this.fireCooldown = 185;
      const b = this.playerBullets.create(ox, oy, "proj_water_pistol") as Phaser.Physics.Arcade.Sprite;
      b.setDepth(35);
      b.setData("dmg", 1);
      if (this.isAimingUp) {
        b.setAngle(-90);
        b.setVelocity(0, -780);
      } else {
        b.setFlipX(this.facing < 0);
        b.setVelocity(this.facing * 780, 0);
      }
      soundEngine.sfxPistol();
    } else if (weapon === "machinegun") {
      this.fireCooldown = 78;
      const spread = (Math.random() - 0.5) * 95;
      const b = this.playerBullets.create(ox, oy, "proj_water_mg") as Phaser.Physics.Arcade.Sprite;
      b.setDepth(35);
      b.setData("dmg", 1.5);
      if (this.isAimingUp) {
        b.setAngle(-90);
        b.setVelocity(spread, -880);
      } else {
        b.setFlipX(this.facing < 0);
        b.setVelocity(this.facing * 880, spread);
      }
      soundEngine.sfxMachineGun();
      gameState.consumeAmmo();
    } else {
      this.fireCooldown = 310;
      const b = this.playerBullets.create(ox, oy, "proj_balloon") as Phaser.Physics.Arcade.Sprite;
      b.setDepth(36);
      b.setScale(1.15);
      b.setData("dmg", 4);
      b.setData("isBalloon", true);
      const body = b.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(true);
      body.setGravityY(950);
      if (this.isAimingUp) {
        body.setVelocity(this.facing * 110, -700);
      } else {
        body.setVelocity(this.facing * 540, -330);
      }
      soundEngine.sfxBalloonLaunch();
      gameState.consumeAmmo();
    }

    this.hud.refresh("rungun");
  }

  private throwWaterBalloon(): void {
    gameState.balloons -= 1;
    this.bombCooldown = 320;
    const b = this.playerBullets.create(
      this.player.x + this.facing * 32,
      this.player.y - 22,
      "proj_balloon"
    ) as Phaser.Physics.Arcade.Sprite;
    b.setDepth(36);
    b.setScale(1.25);
    b.setData("dmg", 5);
    b.setData("isBalloon", true);
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(true);
    body.setGravityY(1250);
    body.setVelocity(this.facing * 420, -470);
    soundEngine.sfxBalloonLaunch();
    this.hud.refresh("rungun");
  }

  private detonateBalloon(b: Phaser.Physics.Arcade.Sprite): void {
    const bx = b.x;
    const by = b.y;
    const dmg = Number(b.getData("dmg") ?? 4);
    b.destroy();

    soundEngine.sfxBalloonSplash();
    spawnWaterSplash(this, bx, by, true);
    this.cameras.main.shake(90, 0.006);

    for (const obj of this.enemies.getChildren()) {
      const e = obj as Phaser.Physics.Arcade.Sprite;
      if (!e.active) continue;
      if (Phaser.Math.Distance.Between(bx, by, e.x, e.y) <= 155) {
        this.damageEnemy(e, dmg);
      }
    }

    if (this.boss && !this.boss.defeated && this.boss.sprite.active) {
      if (Phaser.Math.Distance.Between(bx, by, this.boss.sprite.x, this.boss.sprite.y) <= 215) {
        this.damageBoss(dmg);
      }
    }
  }

  private checkWaveSpawns(): void {
    const px = this.player.x;
    const zones =
      this.level.id === 1
        ? [
            { x: 350, list: ["soldier", "soldier", "charger"] as const },
            { x: 1180, list: ["soldier", "heli", "charger"] as const },
            { x: 2020, list: ["soldier", "soldier", "heli", "charger"] as const },
            { x: 2900, list: ["charger", "soldier", "heli", "soldier"] as const },
            { x: 3680, list: ["soldier", "charger", "heli", "soldier"] as const },
          ]
        : [
            { x: 350, list: ["skater", "soldier", "skater"] as const },
            { x: 1240, list: ["soldier", "heli", "skater", "charger"] as const },
            { x: 2160, list: ["skater", "skater", "heli", "soldier"] as const },
            { x: 3120, list: ["soldier", "skater", "heli", "charger"] as const },
            { x: 4040, list: ["skater", "heli", "soldier", "skater"] as const },
          ];

    zones.forEach((z, idx) => {
      if (px >= z.x && !this.spawnedZones.has(idx)) {
        this.spawnedZones.add(idx);
        z.list.forEach((kind, i) => {
          this.time.delayedCall(i * 420, () => {
            if (!this.stageFinished) {
              this.spawnEnemy(
                kind,
                Math.min(this.level.lengthPx - 80, this.cameras.main.scrollX + GAME_W + 60 + i * 64)
              );
            }
          });
        });
      }
    });

    const bossLine = this.level.lengthPx - GAME_W + 140;
    if (!this.bossTriggered && px >= bossLine) {
      this.startBossFight();
    }
  }

  private spawnEnemy(kind: EnemyData["kind"], x: number): void {
    const isAir = kind === "heli";
    const y = isAir ? 130 + Math.random() * 75 : this.level.groundY - 56;
    const tex =
      kind === "heli"
        ? "capy_heli"
        : kind === "skater"
        ? "capy_skate"
        : kind === "charger"
        ? "capy_run"
        : "capy_soldier";

    const e = this.enemies.create(x, y, tex) as Phaser.Physics.Arcade.Sprite;
    e.setDepth(28);
    const body = e.body as Phaser.Physics.Arcade.Body;
    if (isAir) {
      body.setAllowGravity(false);
      body.setSize(104, 68);
    } else {
      body.setSize(62, 82);
      body.setOffset(18, 16);
      if (kind === "soldier" || kind === "charger") {
        e.play("capy_walk", true);
      }
    }

    const hp = kind === "heli" ? 5 : kind === "skater" ? 3 : 2;
    const data: EnemyData = {
      kind,
      hp,
      shootTimer: 750 + Math.random() * 700,
      baseY: y,
      phase: Math.random() * Math.PI * 2,
    };
    e.setData("ai", data);
  }

  private updateEnemies(delta: number): void {
    for (const obj of this.enemies.getChildren()) {
      const e = obj as Phaser.Physics.Arcade.Sprite;
      if (!e.active) continue;
      const ai = e.getData("ai") as EnemyData;
      const body = e.body as Phaser.Physics.Arcade.Body;
      const dx = this.player.x - e.x;
      const dist = Math.abs(dx);

      if (ai.kind === "heli") {
        ai.phase += delta * 0.004;
        e.y = ai.baseY + Math.sin(ai.phase) * 30;
        body.setVelocityX(dx < -200 ? -120 : dx > 200 ? 120 : -40);
        e.setFlipX(dx > 0);
      } else if (ai.kind === "skater") {
        body.setVelocityX(dx < 0 ? -220 : 220);
        e.setFlipX(dx > 0);
      } else if (ai.kind === "charger") {
        body.setVelocityX(dx < 0 ? -155 : 155);
        e.setFlipX(dx > 0);
      } else {
        if (dist > 320) {
          body.setVelocityX(dx < 0 ? -96 : 96);
        } else {
          body.setVelocityX(0);
        }
        e.setFlipX(dx > 0);
      }

      ai.shootTimer -= delta;
      if (ai.shootTimer <= 0 && dist < 780) {
        ai.shootTimer = ai.kind === "heli" ? 1350 : 1550 + Math.random() * 500;
        this.fireEnemyBullet(e.x, e.y, ai.kind === "heli");
      }

      if (e.x < this.cameras.main.scrollX - 240) {
        e.destroy();
      }
    }
  }

  private fireEnemyBullet(x: number, y: number, aimed: boolean): void {
    const b = this.enemyBullets.create(x, y, "proj_enemy_snow") as Phaser.Physics.Arcade.Sprite;
    b.setDepth(34);
    if (aimed) {
      const angle = Phaser.Math.Angle.Between(x, y, this.player.x, this.player.y);
      b.setVelocity(Math.cos(angle) * 330, Math.sin(angle) * 330);
    } else {
      const dir = this.player.x < x ? -1 : 1;
      b.setVelocity(dir * 330, -35);
    }
  }

  private startBossFight(): void {
    this.bossTriggered = true;
    const arenaLeft = this.level.lengthPx - GAME_W;
    this.cameras.main.stopFollow();
    this.cameras.main.pan(arenaLeft + GAME_W / 2, GAME_H / 2, 450, "Sine.easeOut");

    soundEngine.playMusic("boss");
    soundEngine.sfxWarning();
    soundEngine.announce("Warning! Boss approaching!");
    this.hud.showBanner("¡ATENCIÓN!", `JEFE: ${this.level.bossName}`, "#ff5252", 2000);

    const bossKey = this.level.id === 1 ? "boss1_boat" : "boss2_mech";
    const maxHp = this.level.id === 1 ? 65 : 85;
    const spawnX = this.level.lengthPx + 170;
    const spawnY = this.level.id === 1 ? this.level.groundY - 116 : this.level.groundY - 124;

    const sprite = this.physics.add.sprite(spawnX, spawnY, bossKey).setDepth(26);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(244, 186);
    body.setOffset(38, 44);

    this.boss = {
      sprite,
      hp: maxHp,
      maxHp,
      attackTimer: 1600,
      subTimer: 3600,
      phase: 0,
      defeated: false,
    };

    this.tweens.add({
      targets: sprite,
      x: this.level.lengthPx - 180,
      duration: 1500,
      ease: "Cubic.easeOut",
    });

    this.physics.add.overlap(this.playerBullets, sprite, (bObj) => {
      const b = bObj as Phaser.Physics.Arcade.Sprite;
      if (!this.boss || this.boss.defeated) return;
      if (b.getData("isBalloon")) {
        this.detonateBalloon(b);
      } else {
        const dmg = Number(b.getData("dmg") ?? 1);
        spawnWaterSplash(this, b.x, b.y, false);
        b.destroy();
        this.damageBoss(dmg);
      }
    });

    this.physics.add.overlap(this.player, sprite, () => {
      if (this.boss && !this.boss.defeated) this.damagePlayer();
    });

    this.hud.showBossBar(this.level.bossName, 1);
  }

  private updateBoss(delta: number): void {
    if (!this.boss || this.boss.defeated) return;
    const bs = this.boss;
    const s = bs.sprite;
    bs.phase += delta * 0.0028;

    if (this.level.id === 1) {
      s.y = this.level.groundY - 118 + Math.sin(bs.phase * 1.4) * 16;
    } else {
      const baseX = this.level.lengthPx - 196;
      s.x = baseX + Math.sin(bs.phase * 0.9) * 72;
    }

    if (bs.hp < bs.maxHp * 0.5 && Math.random() < 0.08) {
      spawnExplosion(this, s.x + (Math.random() - 0.5) * 130, s.y + (Math.random() - 0.5) * 90, false);
    }

    bs.attackTimer -= delta;
    if (bs.attackTimer <= 0) {
      const rage = bs.hp < bs.maxHp * 0.45 ? 0.72 : 1;
      bs.attackTimer = (this.level.id === 1 ? 1450 : 1250) * rage;

      const shell = this.enemyBullets.create(s.x - 116, s.y - 14, "proj_boss_shell") as Phaser.Physics.Arcade.Sprite;
      shell.setDepth(35);
      const angle = Phaser.Math.Angle.Between(shell.x, shell.y, this.player.x, this.player.y - 12);
      shell.setVelocity(Math.cos(angle) * 390, Math.sin(angle) * 390);
      soundEngine.sfxExplosion(false);

      if (bs.hp < bs.maxHp * 0.65) {
        const s2 = this.enemyBullets.create(s.x - 100, s.y - 48, "proj_enemy_snow") as Phaser.Physics.Arcade.Sprite;
        s2.setDepth(35);
        s2.setVelocity(-360, -120);
      }
    }

    bs.subTimer -= delta;
    if (bs.subTimer <= 0) {
      bs.subTimer = 4600;
      if (this.enemies.countActive(true) < 2) {
        this.spawnEnemy(this.level.id === 1 ? "charger" : "skater", s.x - 80);
      }
      if (Math.random() < 0.45) {
        const drop: PickupData["kind"] =
          gameState.hearts <= 2 ? "hallaca" : Math.random() < 0.5 ? "weapon_w" : "weapon_b";
        this.spawnPickup(this.level.lengthPx - GAME_W + 160 + Math.random() * 320, 96, drop);
      }
    }
  }

  private damageBoss(dmg: number): void {
    if (!this.boss || this.boss.defeated) return;
    this.boss.hp -= dmg;
    soundEngine.sfxHit();
    this.boss.sprite.setTintFill(0xffffff);
    this.time.delayedCall(60, () => this.boss?.sprite.clearTint());

    this.hud.showBossBar(this.level.bossName, this.boss.hp / this.boss.maxHp);

    if (this.boss.hp <= 0) {
      this.defeatBoss();
    }
  }

  private defeatBoss(): void {
    if (!this.boss) return;
    this.boss.defeated = true;
    this.stageFinished = true;
    this.enemyBullets.clear(true, true);
    this.enemies.clear(true, true);
    this.hud.hideBossBar();

    gameState.addScore(5000);
    this.hud.refresh("rungun");

    const bx = this.boss.sprite.x;
    const by = this.boss.sprite.y;

    for (let i = 0; i < 8; i++) {
      this.time.delayedCall(i * 220, () => {
        spawnExplosion(
          this,
          bx + (Math.random() - 0.5) * 190,
          by + (Math.random() - 0.5) * 150,
          i === 7
        );
        soundEngine.sfxExplosion(i === 7);
      });
    }

    this.time.delayedCall(1600, () => {
      this.boss?.sprite.destroy();
      soundEngine.playMusic("victory");
      soundEngine.announce("Mission Complete!");
      this.hud.showBanner("¡MISIÓN CUMPLIDA!", `¡${this.level.bossName} DERROTADO!`, "#69f0ae", 2200);
    });

    this.time.delayedCall(3800, () => {
      this.scene.start("MissionCompleteScene", { completedLevel: this.level.id });
    });
  }

  private hitCrate(b: Phaser.Physics.Arcade.Sprite, crate: Phaser.Physics.Arcade.Sprite): void {
    if (b.getData("isBalloon")) {
      this.detonateBalloon(b);
    } else {
      spawnWaterSplash(this, b.x, b.y, false);
      b.destroy();
    }
    const hp = Number(crate.getData("hp") ?? 1) - 1;
    crate.setData("hp", hp);
    crate.setTintFill(0xffffff);
    this.time.delayedCall(60, () => crate.active && crate.clearTint());
    soundEngine.sfxHit();

    if (hp <= 0) {
      const drop = crate.getData("drop") as PickupData["kind"];
      spawnExplosion(this, crate.x, crate.y, false);
      soundEngine.sfxExplosion(false);
      this.spawnPickup(crate.x, crate.y - 18, drop);
      crate.destroy();
    }
  }

  private hitEnemy(b: Phaser.Physics.Arcade.Sprite, e: Phaser.Physics.Arcade.Sprite): void {
    if (b.getData("isBalloon")) {
      this.detonateBalloon(b);
      return;
    }
    const dmg = Number(b.getData("dmg") ?? 1);
    spawnWaterSplash(this, b.x, b.y, false);
    b.destroy();
    this.damageEnemy(e, dmg);
  }

  private damageEnemy(e: Phaser.Physics.Arcade.Sprite, dmg: number): void {
    if (!e.active) return;
    const ai = e.getData("ai") as EnemyData;
    ai.hp -= dmg;
    e.setTintFill(0xffffff);
    this.time.delayedCall(65, () => e.active && e.clearTint());
    soundEngine.sfxHit();

    if (ai.hp <= 0) {
      const pts = ai.kind === "heli" ? 400 : ai.kind === "skater" ? 250 : 150;
      gameState.addScore(pts);
      this.hud.refresh("rungun");
      spawnExplosion(this, e.x, e.y, ai.kind === "heli");
      soundEngine.sfxExplosion(ai.kind === "heli");
      spawnFloatingText(this, e.x, e.y - 28, `+${pts}`);

      if (Math.random() < 0.24) {
        this.spawnPickup(e.x, e.y - 14, Math.random() < 0.5 ? "balloon_pack" : "hallaca");
      }
      e.destroy();
    }
  }

  private rescueElf(elf: Phaser.Physics.Arcade.Sprite): void {
    if (elf.getData("rescued")) return;
    elf.setData("rescued", true);
    elf.setTexture("elf_free");
    gameState.levelElves += 1;
    gameState.totalElves += 1;
    gameState.addScore(500);
    this.hud.refresh("rungun");

    soundEngine.sfxElfRescue();
    soundEngine.announce("Thank you!");
    spawnFloatingText(this, elf.x, elf.y - 46, "¡GRACIAS! +500", "#69f0ae");

    const drop = elf.getData("drop") as PickupData["kind"];
    this.spawnPickup(elf.x + 32, elf.y - 24, drop);

    this.time.delayedCall(750, () => {
      if (!elf.active) return;
      elf.setFlipX(true);
      (elf.body as Phaser.Physics.Arcade.Body).setVelocityX(-240);
      this.time.delayedCall(2500, () => elf.active && elf.destroy());
    });
  }

  private spawnPickup(x: number, y: number, kind: PickupData["kind"]): void {
    const texMap: Record<PickupData["kind"], string> = {
      hallaca: "item_hallaca",
      pandejamon: "item_pandejamon",
      weapon_w: "pickup_w",
      weapon_b: "pickup_b",
      balloon_pack: "proj_balloon",
    };
    const item = this.pickups.create(x, y, texMap[kind]) as Phaser.Physics.Arcade.Sprite;
    item.setDepth(25);
    item.setData("pickup", { kind } as PickupData);
    item.setBounceY(0.35);
    item.setVelocityY(-240);
  }

  private collectPickup(item: Phaser.Physics.Arcade.Sprite): void {
    const data = item.getData("pickup") as PickupData;
    const x = item.x;
    const y = item.y;
    item.destroy();

    if (data.kind === "hallaca") {
      gameState.heal(1);
      gameState.levelHallacas += 1;
      gameState.totalHallacas += 1;
      gameState.addScore(500);
      soundEngine.sfxHeal();
      spawnFloatingText(this, x, y - 22, "HALLACA! +1♥", "#69f0ae");
    } else if (data.kind === "pandejamon") {
      gameState.heal(2);
      gameState.levelHallacas += 1;
      gameState.totalHallacas += 1;
      gameState.addScore(800);
      soundEngine.sfxHeal();
      spawnFloatingText(this, x, y - 22, "PAN DE JAMÓN! +2♥", "#ffd54f");
    } else if (data.kind === "weapon_w") {
      gameState.giveWeapon("machinegun" as WeaponType);
      gameState.addScore(300);
      soundEngine.sfxPickup();
      soundEngine.announce("Water Machine Gun!");
      spawnFloatingText(this, x, y - 22, "AMETRALLADORA [W]!", "#4fc3f7");
    } else if (data.kind === "weapon_b") {
      gameState.giveWeapon("launcher" as WeaponType);
      gameState.addScore(300);
      soundEngine.sfxPickup();
      soundEngine.announce("Water Balloon Launcher!");
      spawnFloatingText(this, x, y - 22, "LANZA GLOBOS [B]!", "#ce93d8");
    } else {
      gameState.balloons = Math.min(20, gameState.balloons + 5);
      gameState.addScore(200);
      soundEngine.sfxPickup();
      spawnFloatingText(this, x, y - 22, "+5 GLOBOS!", "#80deea");
    }
    this.hud.refresh("rungun");
  }

  private damagePlayer(): void {
    if (this.invulnTimer > 0 || this.stageFinished) return;
    this.invulnTimer = 1400;
    soundEngine.sfxHurt();
    this.cameras.main.shake(120, 0.01);

    const outcome = gameState.takeDamage(1);
    this.hud.refresh("rungun");

    if (outcome === "lost_life") {
      spawnFloatingText(this, this.player.x, this.player.y - 54, "¡VIDA PERDIDA!", "#ff5252");
      (this.player.body as Phaser.Physics.Arcade.Body).setVelocityY(-400);
    } else if (outcome === "game_over") {
      this.stageFinished = true;
      soundEngine.stopMusic();
      this.time.delayedCall(700, () => {
        this.scene.start("GameOverScene", { failedLevel: this.level.id });
      });
    }
  }

  private cleanupProjectiles(): void {
    const camL = this.cameras.main.scrollX - 90;
    const camR = this.cameras.main.scrollX + GAME_W + 90;
    for (const grp of [this.playerBullets, this.enemyBullets]) {
      for (const obj of grp.getChildren()) {
        const s = obj as Phaser.Physics.Arcade.Sprite;
        if (s.x < camL || s.x > camR || s.y < -60 || s.y > GAME_H + 60) {
          s.destroy();
        }
      }
    }
  }
}
