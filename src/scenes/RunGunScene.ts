import Phaser from "phaser";
import { GAME_H, GAME_W, LEVELS, LevelMeta } from "../config/dedication";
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
  private snowParticles: Phaser.GameObjects.Rectangle[] = [];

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

    // Parallax Venezuelan backdrop
    this.bgTile = this.add
      .tileSprite(0, 0, GAME_W, GAME_H, this.level.bgKey)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(0);

    // Subtle festive snow / coastal sparkles
    for (let i = 0; i < 24; i++) {
      const flake = this.add
        .rectangle(
          Math.random() * GAME_W,
          Math.random() * (GAME_H - 40),
          2,
          2,
          this.level.id === 1 ? 0xfff8e1 : 0xe3f2fd,
          0.65
        )
        .setScrollFactor(0)
        .setDepth(5);
      this.snowParticles.push(flake);
    }

    // Ground floor tiles
    this.groundGroup = this.physics.add.staticGroup();
    const groundKey = this.level.id === 1 ? "ground_l1" : "ground_l2";
    for (let x = 32; x < worldW + 64; x += 64) {
      const tile = this.groundGroup.create(x, this.level.groundY + 18, groundKey) as Phaser.Physics.Arcade.Sprite;
      tile.setDepth(10);
      tile.refreshBody();
    }

    // Decorative sandbags along the stage
    const sandbagXs = [260, 620, 980, 1340, 1700, 1980];
    for (const sx of sandbagXs) {
      this.add.image(sx, this.level.groundY - 9, "prop_sandbag").setDepth(12);
    }

    // Destructible Christmas supply crates (also jumpable!)
    this.crateGroup = this.physics.add.staticGroup();
    const crateSpots: Array<{ x: number; drop: PickupData["kind"] }> = [
      { x: 340, drop: "weapon_w" },
      { x: 760, drop: "hallaca" },
      { x: 1120, drop: "weapon_b" },
      { x: 1520, drop: "pandejamon" },
      { x: 1860, drop: "weapon_w" },
    ];
    for (const c of crateSpots) {
      const crate = this.crateGroup.create(c.x, this.level.groundY - 14, "prop_crate") as Phaser.Physics.Arcade.Sprite;
      crate.setDepth(15);
      crate.setData("hp", 3);
      crate.setData("drop", c.drop);
      crate.refreshBody();
    }

    // Rescuable Santa Elves (Metal Slug POWs!)
    this.elves = this.physics.add.group({ allowGravity: true });
    const elfSpots: Array<{ x: number; drop: PickupData["kind"] }> = [
      { x: 520, drop: "weapon_w" },
      { x: 1260, drop: "weapon_b" },
      { x: 1790, drop: "pandejamon" },
    ];
    for (const e of elfSpots) {
      const elf = this.elves.create(e.x, this.level.groundY - 22, "elf_tied") as Phaser.Physics.Arcade.Sprite;
      elf.setDepth(20);
      elf.setData("rescued", false);
      elf.setData("drop", e.drop);
      elf.body?.setSize(26, 32);
    }

    // Groups
    this.playerBullets = this.physics.add.group({ allowGravity: false });
    this.enemyBullets = this.physics.add.group({ allowGravity: false });
    this.enemies = this.physics.add.group({ allowGravity: true });
    this.pickups = this.physics.add.group({ allowGravity: true });

    // Player (Ara!)
    this.player = this.physics.add.sprite(56, this.level.groundY - 30, "ara_idle").setDepth(30);
    this.player.setCollideWorldBounds(true);
    this.player.body?.setSize(22, 42);
    this.player.body?.setOffset(15, 10);

    // Collisions
    this.physics.add.collider(this.player, this.groundGroup);
    this.physics.add.collider(this.player, this.crateGroup);
    this.physics.add.collider(this.enemies, this.groundGroup);
    this.physics.add.collider(this.elves, this.groundGroup);
    this.physics.add.collider(this.pickups, this.groundGroup);

    // Player projectiles vs Crates
    this.physics.add.overlap(this.playerBullets, this.crateGroup, (bObj, cObj) => {
      this.hitCrate(bObj as Phaser.Physics.Arcade.Sprite, cObj as Phaser.Physics.Arcade.Sprite);
    });

    // Player projectiles vs Enemies
    this.physics.add.overlap(this.playerBullets, this.enemies, (bObj, eObj) => {
      this.hitEnemy(bObj as Phaser.Physics.Arcade.Sprite, eObj as Phaser.Physics.Arcade.Sprite);
    });

    // Player projectiles vs Ground (for arcing water balloons!)
    this.physics.add.collider(this.playerBullets, this.groundGroup, (bObj) => {
      const b = bObj as Phaser.Physics.Arcade.Sprite;
      if (b.getData("isBalloon")) {
        this.detonateBalloon(b);
      } else {
        spawnWaterSplash(this, b.x, b.y, false);
        b.destroy();
      }
    });

    // Player rescues Elves on touch
    this.physics.add.overlap(this.player, this.elves, (_p, elfObj) => {
      this.rescueElf(elfObj as Phaser.Physics.Arcade.Sprite);
    });

    // Player collects Pickups
    this.physics.add.overlap(this.player, this.pickups, (_p, itemObj) => {
      this.collectPickup(itemObj as Phaser.Physics.Arcade.Sprite);
    });

    // Enemy bullets & enemies hurt player
    this.physics.add.overlap(this.player, this.enemyBullets, (_p, ebObj) => {
      const eb = ebObj as Phaser.Physics.Arcade.Sprite;
      eb.destroy();
      this.damagePlayer();
    });
    this.physics.add.overlap(this.player, this.enemies, () => {
      this.damagePlayer();
    });

    // Camera follow
    this.cameras.main.startFollow(this.player, true, 0.14, 0.14);
    this.cameras.main.setDeadzone(40, 200);

    // HUD & Input
    this.inputMgr = new InputManager(this);
    this.hud = new MetalSlugHud(this, this.level);

    // Music + Mission Start Banner
    soundEngine.playMusic(this.level.theme);
    soundEngine.announce(`Mission ${this.level.id} Start!`);
    this.hud.showBanner(`MISSION ${this.level.id} START!`, `${this.level.name} — ${this.level.location}`);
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

    // Parallax scrolling backdrop
    this.bgTile.tilePositionX = this.cameras.main.scrollX * 0.35;

    // Gentle snow/sparkle drift
    for (const f of this.snowParticles) {
      f.y += delta * 0.018;
      f.x -= delta * 0.01;
      if (f.y > GAME_H - 36) f.y = 0;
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

    // Horizontal movement
    const speed = this.isCrouching ? 56 : 132;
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

    // Keep player inside locked boss arena
    if (this.bossTriggered) {
      const minX = this.level.lengthPx - GAME_W + 18;
      if (this.player.x < minX) this.player.x = minX;
    }

    // Jump
    if (ctrl.jumpJustPressed && onGround) {
      body.setVelocityY(-305);
      soundEngine.sfxJump();
    }

    // Sprite Pose & Hitbox
    if (!onGround) {
      this.player.anims.stop();
      this.player.setTexture("ara_jump");
      body.setSize(22, 38);
      body.setOffset(15, 12);
    } else if (this.isCrouching) {
      this.player.anims.stop();
      this.player.setTexture("ara_crouch");
      body.setSize(24, 28);
      body.setOffset(14, 14);
    } else if (this.isAimingUp) {
      this.player.anims.stop();
      this.player.setTexture("ara_aim_up");
      body.setSize(22, 42);
      body.setOffset(15, 14);
    } else if (Math.abs(body.velocity.x) > 10) {
      if (!this.player.anims.isPlaying || this.player.anims.currentAnim?.key !== "ara_run") {
        this.player.play("ara_run", true);
      }
      body.setSize(22, 42);
      body.setOffset(15, 10);
    } else {
      this.player.anims.stop();
      this.player.setTexture("ara_idle");
      body.setSize(22, 42);
      body.setOffset(15, 10);
    }

    // Primary Water Weapon Fire
    const wantsFire = gameState.weapon === "machinegun" ? ctrl.fire : ctrl.fireJustPressed || ctrl.fire;
    if (wantsFire && this.fireCooldown <= 0) {
      this.firePrimaryWeapon();
    }

    // Quick Water Balloon Grenade (C / L / Shift)
    if (ctrl.bombJustPressed && this.bombCooldown <= 0 && gameState.balloons > 0) {
      this.throwWaterBalloon();
    }
  }

  private firePrimaryWeapon(): void {
    const weapon = gameState.weapon;
    const ox = this.isAimingUp ? this.player.x + this.facing * 4 : this.player.x + this.facing * 20;
    const oy = this.isAimingUp
      ? this.player.y - 24
      : this.isCrouching
      ? this.player.y + 4
      : this.player.y - 3;

    if (weapon === "pistol") {
      this.fireCooldown = 185;
      const b = this.playerBullets.create(ox, oy, "proj_water_pistol") as Phaser.Physics.Arcade.Sprite;
      b.setDepth(35);
      b.setData("dmg", 1);
      if (this.isAimingUp) {
        b.setAngle(-90);
        b.setVelocity(0, -340);
      } else {
        b.setFlipX(this.facing < 0);
        b.setVelocity(this.facing * 340, 0);
      }
      soundEngine.sfxPistol();
    } else if (weapon === "machinegun") {
      this.fireCooldown = 78;
      const spread = (Math.random() - 0.5) * 44;
      const b = this.playerBullets.create(ox, oy, "proj_water_mg") as Phaser.Physics.Arcade.Sprite;
      b.setDepth(35);
      b.setData("dmg", 1.5);
      if (this.isAimingUp) {
        b.setAngle(-90);
        b.setVelocity(spread, -390);
      } else {
        b.setFlipX(this.facing < 0);
        b.setVelocity(this.facing * 390, spread);
      }
      soundEngine.sfxMachineGun();
      gameState.consumeAmmo();
    } else {
      // Heavy Water Balloon Launcher [B]
      this.fireCooldown = 310;
      const b = this.playerBullets.create(ox, oy, "proj_balloon") as Phaser.Physics.Arcade.Sprite;
      b.setDepth(36);
      b.setScale(1.15);
      b.setData("dmg", 4);
      b.setData("isBalloon", true);
      const body = b.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(true);
      body.setGravityY(420);
      if (this.isAimingUp) {
        body.setVelocity(this.facing * 50, -310);
      } else {
        body.setVelocity(this.facing * 240, -145);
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
      this.player.x + this.facing * 14,
      this.player.y - 10,
      "proj_balloon"
    ) as Phaser.Physics.Arcade.Sprite;
    b.setDepth(36);
    b.setScale(1.25);
    b.setData("dmg", 5);
    b.setData("isBalloon", true);
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(true);
    body.setGravityY(560);
    body.setVelocity(this.facing * 185, -210);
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

    // AoE Splash Damage to enemies
    for (const obj of this.enemies.getChildren()) {
      const e = obj as Phaser.Physics.Arcade.Sprite;
      if (!e.active) continue;
      if (Phaser.Math.Distance.Between(bx, by, e.x, e.y) <= 68) {
        this.damageEnemy(e, dmg);
      }
    }

    // AoE Splash Damage to boss
    if (this.boss && !this.boss.defeated && this.boss.sprite.active) {
      if (Phaser.Math.Distance.Between(bx, by, this.boss.sprite.x, this.boss.sprite.y) <= 95) {
        this.damageBoss(dmg);
      }
    }
  }

  private checkWaveSpawns(): void {
    const px = this.player.x;
    const zones =
      this.level.id === 1
        ? [
            { x: 160, list: ["soldier", "soldier", "charger"] as const },
            { x: 540, list: ["soldier", "heli", "charger"] as const },
            { x: 920, list: ["soldier", "soldier", "heli", "charger"] as const },
            { x: 1320, list: ["charger", "soldier", "heli", "soldier"] as const },
            { x: 1680, list: ["soldier", "charger", "heli", "soldier"] as const },
          ]
        : [
            { x: 160, list: ["skater", "soldier", "skater"] as const },
            { x: 560, list: ["soldier", "heli", "skater", "charger"] as const },
            { x: 980, list: ["skater", "skater", "heli", "soldier"] as const },
            { x: 1420, list: ["soldier", "skater", "heli", "charger"] as const },
            { x: 1840, list: ["skater", "heli", "soldier", "skater"] as const },
          ];

    zones.forEach((z, idx) => {
      if (px >= z.x && !this.spawnedZones.has(idx)) {
        this.spawnedZones.add(idx);
        z.list.forEach((kind, i) => {
          this.time.delayedCall(i * 420, () => {
            if (!this.stageFinished) {
              this.spawnEnemy(kind, Math.min(this.level.lengthPx - 36, this.cameras.main.scrollX + GAME_W + 24 + i * 28));
            }
          });
        });
      }
    });

    // Boss Lock-In Trigger
    const bossLine = this.level.lengthPx - GAME_W + 60;
    if (!this.bossTriggered && px >= bossLine) {
      this.startBossFight();
    }
  }

  private spawnEnemy(kind: EnemyData["kind"], x: number): void {
    const isAir = kind === "heli";
    const y = isAir ? 54 + Math.random() * 34 : this.level.groundY - 26;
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
      body.setSize(46, 30);
    } else {
      body.setSize(28, 36);
      body.setOffset(8, 8);
      if (kind === "soldier" || kind === "charger") {
        e.play("capy_walk", true);
      }
    }

    const hp = kind === "heli" ? 5 : kind === "skater" ? 3 : 2;
    const data: EnemyData = {
      kind,
      hp,
      shootTimer: 700 + Math.random() * 700,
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
        e.y = ai.baseY + Math.sin(ai.phase) * 14;
        body.setVelocityX(dx < -90 ? -52 : dx > 90 ? 52 : -18);
        e.setFlipX(dx > 0);
      } else if (ai.kind === "skater") {
        body.setVelocityX(dx < 0 ? -98 : 98);
        e.setFlipX(dx > 0);
      } else if (ai.kind === "charger") {
        body.setVelocityX(dx < 0 ? -68 : 68);
        e.setFlipX(dx > 0);
      } else {
        // Soldier stops at medium range and shoots
        if (dist > 140) {
          body.setVelocityX(dx < 0 ? -42 : 42);
        } else {
          body.setVelocityX(0);
        }
        e.setFlipX(dx > 0);
      }

      ai.shootTimer -= delta;
      if (ai.shootTimer <= 0 && dist < 340) {
        ai.shootTimer = ai.kind === "heli" ? 1350 : 1550 + Math.random() * 500;
        this.fireEnemyBullet(e.x, e.y, ai.kind === "heli");
      }

      if (e.x < this.cameras.main.scrollX - 120) {
        e.destroy();
      }
    }
  }

  private fireEnemyBullet(x: number, y: number, aimed: boolean): void {
    const b = this.enemyBullets.create(x, y, "proj_enemy_snow") as Phaser.Physics.Arcade.Sprite;
    b.setDepth(34);
    if (aimed) {
      const angle = Phaser.Math.Angle.Between(x, y, this.player.x, this.player.y);
      b.setVelocity(Math.cos(angle) * 145, Math.sin(angle) * 145);
    } else {
      const dir = this.player.x < x ? -1 : 1;
      b.setVelocity(dir * 145, -18);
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
    this.hud.showBanner("WARNING!", `JEFE: ${this.level.bossName}`, "#ff5252", 2000);

    const bossKey = this.level.id === 1 ? "boss1_boat" : "boss2_mech";
    const maxHp = this.level.id === 1 ? 65 : 85;
    const spawnX = this.level.lengthPx + 70;
    const spawnY = this.level.id === 1 ? this.level.groundY - 52 : this.level.groundY - 56;

    const sprite = this.physics.add.sprite(spawnX, spawnY, bossKey).setDepth(26);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.setSize(112, 84);
    body.setOffset(18, 22);

    this.boss = {
      sprite,
      hp: maxHp,
      maxHp,
      attackTimer: 1600,
      subTimer: 3600,
      phase: 0,
      defeated: false,
    };

    // Slide boss dramatically into arena
    this.tweens.add({
      targets: sprite,
      x: this.level.lengthPx - 78,
      duration: 1500,
      ease: "Cubic.easeOut",
    });

    // Player bullets hit Boss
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

    // Boss contact hurts player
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
      // Pirate Peñero bobs on the Caribbean waves!
      s.y = this.level.groundY - 54 + Math.sin(bs.phase * 1.4) * 7;
    } else {
      // Mech-Chigüire marches forward & back on heavy treads!
      const baseX = this.level.lengthPx - 86;
      s.x = baseX + Math.sin(bs.phase * 0.9) * 32;
    }

    // Smoke sparks when damaged below 50%
    if (bs.hp < bs.maxHp * 0.5 && Math.random() < 0.08) {
      spawnExplosion(this, s.x + (Math.random() - 0.5) * 60, s.y + (Math.random() - 0.5) * 40, false);
    }

    bs.attackTimer -= delta;
    if (bs.attackTimer <= 0) {
      const rage = bs.hp < bs.maxHp * 0.45 ? 0.72 : 1;
      bs.attackTimer = (this.level.id === 1 ? 1450 : 1250) * rage;

      // Main heavy cannon shot!
      const shell = this.enemyBullets.create(s.x - 52, s.y - 6, "proj_boss_shell") as Phaser.Physics.Arcade.Sprite;
      shell.setDepth(35);
      const angle = Phaser.Math.Angle.Between(shell.x, shell.y, this.player.x, this.player.y - 6);
      shell.setVelocity(Math.cos(angle) * 170, Math.sin(angle) * 170);
      soundEngine.sfxExplosion(false);

      // Second spread shot when enraged
      if (bs.hp < bs.maxHp * 0.65) {
        const s2 = this.enemyBullets.create(s.x - 46, s.y - 22, "proj_enemy_snow") as Phaser.Physics.Arcade.Sprite;
        s2.setDepth(35);
        s2.setVelocity(-155, -55);
      }
    }

    // Periodically summon capybara helper or drop ammo crate!
    bs.subTimer -= delta;
    if (bs.subTimer <= 0) {
      bs.subTimer = 4600;
      if (this.enemies.countActive(true) < 2) {
        this.spawnEnemy(this.level.id === 1 ? "charger" : "skater", s.x - 36);
      }
      // Drop helpful weapon/heal occasionally so boss fight stays super fun
      if (Math.random() < 0.45) {
        const drop: PickupData["kind"] =
          gameState.hearts <= 2 ? "hallaca" : Math.random() < 0.5 ? "weapon_w" : "weapon_b";
        this.spawnPickup(this.level.lengthPx - GAME_W + 70 + Math.random() * 140, 40, drop);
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

    // Classic Metal Slug chain-reaction boss explosion!
    for (let i = 0; i < 8; i++) {
      this.time.delayedCall(i * 220, () => {
        spawnExplosion(
          this,
          bx + (Math.random() - 0.5) * 90,
          by + (Math.random() - 0.5) * 70,
          i === 7
        );
        soundEngine.sfxExplosion(i === 7);
      });
    }

    this.time.delayedCall(1600, () => {
      this.boss?.sprite.destroy();
      soundEngine.playMusic("victory");
      soundEngine.announce("Mission Complete!");
      this.hud.showBanner("MISSION COMPLETE!", `¡${this.level.bossName} DERROTADO!`, "#69f0ae", 2200);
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
      this.spawnPickup(crate.x, crate.y - 8, drop);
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
      spawnFloatingText(this, e.x, e.y - 12, `+${pts}`);

      // Chance to drop balloon pack or hallaca
      if (Math.random() < 0.22) {
        this.spawnPickup(e.x, e.y - 6, Math.random() < 0.5 ? "balloon_pack" : "hallaca");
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
    spawnFloatingText(this, elf.x, elf.y - 22, "¡GRACIAS! +500", "#69f0ae");

    const drop = elf.getData("drop") as PickupData["kind"];
    this.spawnPickup(elf.x + 14, elf.y - 12, drop);

    // Elf celebrates and runs happily offscreen
    this.time.delayedCall(750, () => {
      if (!elf.active) return;
      elf.setFlipX(true);
      (elf.body as Phaser.Physics.Arcade.Body).setVelocityX(-110);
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
    item.setVelocityY(-110);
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
      spawnFloatingText(this, x, y - 10, "HALLACA! +1♥", "#69f0ae");
    } else if (data.kind === "pandejamon") {
      gameState.heal(2);
      gameState.levelHallacas += 1;
      gameState.totalHallacas += 1;
      gameState.addScore(800);
      soundEngine.sfxHeal();
      spawnFloatingText(this, x, y - 10, "PAN DE JAMÓN! +2♥", "#ffd54f");
    } else if (data.kind === "weapon_w") {
      gameState.giveWeapon("machinegun" as WeaponType);
      gameState.addScore(300);
      soundEngine.sfxPickup();
      soundEngine.announce("Water Machine Gun!");
      spawnFloatingText(this, x, y - 10, "AMETRALLADORA [W]!", "#4fc3f7");
    } else if (data.kind === "weapon_b") {
      gameState.giveWeapon("launcher" as WeaponType);
      gameState.addScore(300);
      soundEngine.sfxPickup();
      soundEngine.announce("Water Balloon Launcher!");
      spawnFloatingText(this, x, y - 10, "LANZA GLOBOS [B]!", "#ce93d8");
    } else {
      gameState.balloons = Math.min(20, gameState.balloons + 5);
      gameState.addScore(200);
      soundEngine.sfxPickup();
      spawnFloatingText(this, x, y - 10, "+5 GLOBOS!", "#80deea");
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
      spawnFloatingText(this, this.player.x, this.player.y - 24, "¡VIDA PERDIDA!", "#ff5252");
      (this.player.body as Phaser.Physics.Arcade.Body).setVelocityY(-180);
    } else if (outcome === "game_over") {
      this.stageFinished = true;
      soundEngine.stopMusic();
      this.time.delayedCall(700, () => {
        this.scene.start("GameOverScene", { failedLevel: this.level.id });
      });
    }
  }

  private cleanupProjectiles(): void {
    const camL = this.cameras.main.scrollX - 40;
    const camR = this.cameras.main.scrollX + GAME_W + 40;
    for (const grp of [this.playerBullets, this.enemyBullets]) {
      for (const obj of grp.getChildren()) {
        const s = obj as Phaser.Physics.Arcade.Sprite;
        if (s.x < camL || s.x > camR || s.y < -30 || s.y > GAME_H + 30) {
          s.destroy();
        }
      }
    }
  }
}
