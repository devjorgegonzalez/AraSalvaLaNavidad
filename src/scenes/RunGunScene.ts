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
  entered: boolean;
  targetX: number;
  defeated: boolean;
}

export class RunGunScene extends Phaser.Scene {
  private level!: LevelMeta;
  private inputMgr!: InputManager;
  private hud!: MetalSlugHud;

  private bgTile!: Phaser.GameObjects.TileSprite;
  private player!: Phaser.Physics.Arcade.Sprite;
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
    // Lock physics floor directly to level.groundY so NOTHING can ever fall out of the map!
    this.physics.world.setBounds(0, 0, worldW, this.level.groundY);
    this.cameras.main.setBounds(0, 0, worldW, GAME_H);

    // Native 1920x1080 seamless panorama + safety tileScale lock so it can NEVER repeat vertically!
    this.bgTile = this.add
      .tileSprite(0, 0, GAME_W, GAME_H, this.level.bgKey)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(0);
    const bgSource = this.textures.get(this.level.bgKey).getSourceImage() as HTMLImageElement;
    if (bgSource?.height) {
      const scaleY = GAME_H / bgSource.height;
      this.bgTile.setTileScale(scaleY, scaleY);
    }

    for (let i = 0; i < 34; i++) {
      const flake = this.add
        .circle(
          Math.random() * GAME_W,
          Math.random() * (GAME_H - 180),
          2.5 + Math.random() * 2.5,
          this.level.id === 1 ? 0xfff8e1 : 0xe3f2fd,
          0.65
        )
        .setScrollFactor(0)
        .setDepth(5);
      this.snowParticles.push(flake);
    }

    // Visual Ground TileSprite spanning the full level cleanly (no segmented tile collider seams!)
    const groundKey = this.level.id === 1 ? "ground_l1" : "ground_l2";
    this.add
      .tileSprite(0, this.level.groundY, worldW, GAME_H - this.level.groundY + 16, groundKey)
      .setOrigin(0, 0)
      .setDepth(10);

    // Decorative sandbags
    const sandbagXs = [1160, 2680, 4240, 5880, 7440, 8680];
    for (const sx of sandbagXs) {
      this.add.image(sx, this.level.groundY - 44, "prop_sandbag").setDepth(12);
    }

    // Destructible Christmas supply crates
    this.crateGroup = this.physics.add.staticGroup();
    const crateSpots: Array<{ x: number; drop: PickupData["kind"] }> = [
      { x: 1520, drop: "weapon_w" },
      { x: 3280, drop: "hallaca" },
      { x: 4880, drop: "weapon_b" },
      { x: 6640, drop: "pandejamon" },
      { x: 8120, drop: "weapon_w" },
    ];
    for (const c of crateSpots) {
      const crate = this.crateGroup.create(c.x, this.level.groundY - 74, "prop_crate") as Phaser.Physics.Arcade.Sprite;
      crate.setDepth(15);
      crate.setData("hp", 3);
      crate.setData("drop", c.drop);
      crate.refreshBody();
    }

    // Rescuable Santa Elves
    this.elves = this.physics.add.group({ allowGravity: true, collideWorldBounds: true });
    const elfSpots: Array<{ x: number; drop: PickupData["kind"] }> = [
      { x: 2280, drop: "weapon_w" },
      { x: 5480, drop: "weapon_b" },
      { x: 7760, drop: "pandejamon" },
    ];
    for (const e of elfSpots) {
      const elf = this.elves.create(e.x, this.level.groundY - 84, "elf_tied") as Phaser.Physics.Arcade.Sprite;
      elf.setDepth(20);
      elf.setCollideWorldBounds(true);
      elf.setData("rescued", false);
      elf.setData("drop", e.drop);
      elf.body?.setSize(112, 148);
      elf.body?.setOffset(28, 20);
    }

    this.playerBullets = this.physics.add.group({ allowGravity: false });
    this.enemyBullets = this.physics.add.group({ allowGravity: false });
    this.enemies = this.physics.add.group({ allowGravity: true });
    this.pickups = this.physics.add.group({ allowGravity: true, collideWorldBounds: true });

    // Player (Ara uniform 260x260 bottom-aligned sprite with ONE FIXED hitbox — ZERO glitch/tunneling!)
    this.player = this.physics.add
      .sprite(260, this.level.groundY, "ara_idle")
      .setOrigin(0.5, 1)
      .setDepth(30);
    this.player.setCollideWorldBounds(true);
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    pBody.setSize(92, 192);
    pBody.setOffset(84, 68); // 68 + 192 = 260 (exact bottom of ALL 6 uniform Ara frames)

    // Collisions (world bottom = groundY acts as rock-solid floor!)
    this.physics.add.collider(this.player, this.crateGroup);

    this.physics.add.overlap(this.playerBullets, this.crateGroup, (bObj, cObj) => {
      this.hitCrate(bObj as Phaser.Physics.Arcade.Sprite, cObj as Phaser.Physics.Arcade.Sprite);
    });

    this.physics.add.overlap(this.playerBullets, this.enemies, (bObj, eObj) => {
      this.hitEnemy(bObj as Phaser.Physics.Arcade.Sprite, eObj as Phaser.Physics.Arcade.Sprite);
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
    this.cameras.main.setDeadzone(180, 800);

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

    this.bgTile.tilePositionX = this.cameras.main.scrollX * 0.35;

    for (const f of this.snowParticles) {
      f.y += delta * 0.08;
      f.x -= delta * 0.044;
      if (f.y > GAME_H - 160) f.y = 0;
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
      const box = this.add.rectangle(GAME_W / 2, GAME_H / 2, 920, 320, 0x0b101d, 0.92).setStrokeStyle(6, 0xffca28);
      const t1 = this.add
        .text(GAME_W / 2, GAME_H / 2 - 56, "PAUSA", {
          fontFamily: FONT_ARCADE,
          fontSize: "56px",
          color: "#ffca28",
        })
        .setOrigin(0.5);
      const t2 = this.add
        .text(GAME_W / 2, GAME_H / 2 + 56, "PRESIONA ESC O P PARA CONTINUAR", {
          fontFamily: FONT_UI,
          fontSize: "34px",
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

    // Hard safety clamp so Ara can NEVER leave the map vertically or horizontally
    if (this.player.y > this.level.groundY) {
      this.player.y = this.level.groundY;
      if (body.velocity.y > 0) body.setVelocityY(0);
    }
    const minX = this.bossTriggered ? this.level.lengthPx - GAME_W + 70 : 60;
    const maxX = this.level.lengthPx - 60;
    if (this.player.x < minX) this.player.x = minX;
    if (this.player.x > maxX) this.player.x = maxX;

    const onGround =
      body.blocked.down ||
      body.touching.down ||
      (this.player.y >= this.level.groundY - 2 && body.velocity.y >= 0);

    this.isCrouching = onGround && ctrl.down;
    this.isAimingUp = ctrl.up && !this.isCrouching;

    const speed = this.isCrouching ? 260 : 600;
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

    if (ctrl.jumpJustPressed && onGround) {
      body.setVelocityY(-1370);
      soundEngine.sfxJump();
    }

    // Switch ONLY texture/animation (NEVER resize or re-offset hitbox mid-frame!)
    if (!onGround) {
      this.player.anims.stop();
      if (this.player.texture.key !== "ara_jump") this.player.setTexture("ara_jump");
    } else if (this.isCrouching) {
      this.player.anims.stop();
      if (this.player.texture.key !== "ara_crouch") this.player.setTexture("ara_crouch");
    } else if (this.isAimingUp) {
      this.player.anims.stop();
      if (this.player.texture.key !== "ara_aim_up") this.player.setTexture("ara_aim_up");
    } else if (Math.abs(body.velocity.x) > 30) {
      if (!this.player.anims.isPlaying || this.player.anims.currentAnim?.key !== "ara_run") {
        this.player.play("ara_run", true);
      }
    } else {
      this.player.anims.stop();
      if (this.player.texture.key !== "ara_idle") this.player.setTexture("ara_idle");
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
    // player.y is feet (origin 0.5, 1), so muzzle height is measured up from feet!
    const ox = this.isAimingUp ? this.player.x + this.facing * 24 : this.player.x + this.facing * 94;
    const oy = this.isAimingUp
      ? this.player.y - 235
      : this.isCrouching
      ? this.player.y - 102
      : this.player.y - 134;

    if (weapon === "pistol") {
      this.fireCooldown = 185;
      const b = this.playerBullets.create(ox, oy, "proj_water_pistol") as Phaser.Physics.Arcade.Sprite;
      b.setDepth(35);
      b.setData("dmg", 1);
      if (this.isAimingUp) {
        b.setAngle(-90);
        b.setVelocity(0, -1560);
      } else {
        b.setFlipX(this.facing < 0);
        b.setVelocity(this.facing * 1560, 0);
      }
      soundEngine.sfxPistol();
    } else if (weapon === "machinegun") {
      this.fireCooldown = 78;
      const spread = (Math.random() - 0.5) * 190;
      const b = this.playerBullets.create(ox, oy, "proj_water_mg") as Phaser.Physics.Arcade.Sprite;
      b.setDepth(35);
      b.setData("dmg", 1.5);
      if (this.isAimingUp) {
        b.setAngle(-90);
        b.setVelocity(spread, -1760);
      } else {
        b.setFlipX(this.facing < 0);
        b.setVelocity(this.facing * 1760, spread);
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
      body.setGravityY(1900);
      if (this.isAimingUp) {
        body.setVelocity(this.facing * 220, -1400);
      } else {
        body.setVelocity(this.facing * 1080, -660);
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
      this.player.x + this.facing * 64,
      this.player.y - 156,
      "proj_balloon"
    ) as Phaser.Physics.Arcade.Sprite;
    b.setDepth(36);
    b.setScale(1.25);
    b.setData("dmg", 5);
    b.setData("isBalloon", true);
    const body = b.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(true);
    body.setGravityY(2500);
    body.setVelocity(this.facing * 840, -940);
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
      if (Phaser.Math.Distance.Between(bx, by, e.x, e.y) <= 310) {
        this.damageEnemy(e, dmg);
      }
    }

    if (this.boss && !this.boss.defeated && this.boss.sprite.active) {
      if (Phaser.Math.Distance.Between(bx, by, this.boss.sprite.x, this.boss.sprite.y) <= 430) {
        this.damageBoss(dmg);
      }
    }
  }

  private checkWaveSpawns(): void {
    const px = this.player.x;
    const zones =
      this.level.id === 1
        ? [
            { x: 700, list: ["soldier", "soldier", "charger"] as const },
            { x: 2360, list: ["soldier", "heli", "charger"] as const },
            { x: 4040, list: ["soldier", "soldier", "heli", "charger"] as const },
            { x: 5800, list: ["charger", "soldier", "heli", "soldier"] as const },
            { x: 7360, list: ["soldier", "charger", "heli", "soldier"] as const },
          ]
        : [
            { x: 700, list: ["skater", "soldier", "skater"] as const },
            { x: 2480, list: ["soldier", "heli", "skater", "charger"] as const },
            { x: 4320, list: ["skater", "skater", "heli", "soldier"] as const },
            { x: 6240, list: ["soldier", "skater", "heli", "charger"] as const },
            { x: 8080, list: ["skater", "heli", "soldier", "skater"] as const },
          ];

    zones.forEach((z, idx) => {
      if (px >= z.x && !this.spawnedZones.has(idx)) {
        this.spawnedZones.add(idx);
        z.list.forEach((kind, i) => {
          this.time.delayedCall(i * 420, () => {
            if (!this.stageFinished) {
              this.spawnEnemy(
                kind,
                Math.min(this.level.lengthPx - 160, this.cameras.main.scrollX + GAME_W + 120 + i * 128)
              );
            }
          });
        });
      }
    });

    const bossLine = this.level.lengthPx - GAME_W + 280;
    if (!this.bossTriggered && px >= bossLine) {
      this.startBossFight();
    }
  }

  private spawnEnemy(kind: EnemyData["kind"], x: number): void {
    const isAir = kind === "heli";
    const y = isAir ? 260 + Math.random() * 150 : this.level.groundY - 112;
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
      body.setSize(212, 136);
    } else {
      e.setCollideWorldBounds(true);
      body.setSize(128, 170);
      body.setOffset(38, 34);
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
        body.setVelocityY(Math.cos(ai.phase) * 190);
        body.setVelocityX(dx < -400 ? -240 : dx > 400 ? 240 : -80);
        e.setFlipX(dx > 0);
      } else if (ai.kind === "skater") {
        body.setVelocityX(dx < 0 ? -440 : 440);
        e.setFlipX(dx > 0);
      } else if (ai.kind === "charger") {
        body.setVelocityX(dx < 0 ? -310 : 310);
        e.setFlipX(dx > 0);
      } else {
        if (dist > 640) {
          body.setVelocityX(dx < 0 ? -192 : 192);
        } else {
          body.setVelocityX(0);
        }
        e.setFlipX(dx > 0);
      }

      ai.shootTimer -= delta;
      if (ai.shootTimer <= 0 && dist < 1560) {
        ai.shootTimer = ai.kind === "heli" ? 1350 : 1550 + Math.random() * 500;
        this.fireEnemyBullet(e.x, e.y, ai.kind === "heli");
      }

      if (e.x < this.cameras.main.scrollX - 480) {
        e.destroy();
      }
    }
  }

  private fireEnemyBullet(x: number, y: number, aimed: boolean): void {
    const b = this.enemyBullets.create(x, y, "proj_enemy_snow") as Phaser.Physics.Arcade.Sprite;
    b.setDepth(34);
    if (aimed) {
      const angle = Phaser.Math.Angle.Between(x, y, this.player.x, this.player.y - 110);
      b.setVelocity(Math.cos(angle) * 660, Math.sin(angle) * 660);
    } else {
      const dir = this.player.x < x ? -1 : 1;
      b.setVelocity(dir * 660, -70);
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
    const spawnX = this.level.lengthPx + 180;
    const targetX = this.level.lengthPx - 460;
    const spawnY = this.level.id === 1 ? this.level.groundY - 232 : this.level.groundY - 248;

    const sprite = this.physics.add
      .sprite(spawnX, spawnY, bossKey)
      .setDepth(26)
      .setVisible(true)
      .setAlpha(1);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.moves = false;
    body.setSize(488, 372);
    body.setOffset(76, 88);

    this.boss = {
      sprite,
      hp: maxHp,
      maxHp,
      attackTimer: 1600,
      subTimer: 3600,
      phase: 0,
      entered: false,
      targetX,
      defeated: false,
    };

    // IMPORTANT: Put single Sprite first and Group second so Phaser passes (bossSprite, bullet)!
    this.physics.add.overlap(sprite, this.playerBullets, (_bossObj, bObj) => {
      const b = bObj as Phaser.Physics.Arcade.Sprite;
      if (!this.boss || this.boss.defeated || !b || !b.active || b === sprite) return;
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
    if (!s || !s.active || !s.body) return;

    // Smooth dramatic entrance into the right side of the boss arena
    if (!bs.entered) {
      s.x -= delta * 0.5;
      if (s.x <= bs.targetX) {
        s.x = bs.targetX;
        bs.entered = true;
      }
    } else {
      bs.phase += delta * 0.0028;
      if (this.level.id === 1) {
        s.y = this.level.groundY - 236 + Math.sin(bs.phase * 1.4) * 28;
      } else {
        s.x = bs.targetX + Math.sin(bs.phase * 0.9) * 140;
      }
    }
    (s.body as Phaser.Physics.Arcade.Body).updateFromGameObject();

    if (bs.hp < bs.maxHp * 0.5 && Math.random() < 0.08) {
      spawnExplosion(this, s.x + (Math.random() - 0.5) * 260, s.y + (Math.random() - 0.5) * 180, false);
    }

    bs.attackTimer -= delta;
    if (bs.attackTimer <= 0) {
      const rage = bs.hp < bs.maxHp * 0.45 ? 0.72 : 1;
      bs.attackTimer = (this.level.id === 1 ? 1450 : 1250) * rage;

      const shell = this.enemyBullets.create(s.x - 232, s.y - 28, "proj_boss_shell") as Phaser.Physics.Arcade.Sprite;
      shell.setDepth(35);
      const angle = Phaser.Math.Angle.Between(shell.x, shell.y, this.player.x, this.player.y - 110);
      shell.setVelocity(Math.cos(angle) * 780, Math.sin(angle) * 780);
      soundEngine.sfxExplosion(false);

      if (bs.hp < bs.maxHp * 0.65) {
        const s2 = this.enemyBullets.create(s.x - 200, s.y - 96, "proj_enemy_snow") as Phaser.Physics.Arcade.Sprite;
        s2.setDepth(35);
        s2.setVelocity(-720, -240);
      }
    }

    bs.subTimer -= delta;
    if (bs.subTimer <= 0) {
      bs.subTimer = 4600;
      if (this.enemies.countActive(true) < 2) {
        this.spawnEnemy(this.level.id === 1 ? "charger" : "skater", s.x - 160);
      }
      if (Math.random() < 0.45) {
        const drop: PickupData["kind"] =
          gameState.hearts <= 2 ? "hallaca" : Math.random() < 0.5 ? "weapon_w" : "weapon_b";
        this.spawnPickup(this.level.lengthPx - GAME_W + 320 + Math.random() * 640, 192, drop);
      }
    }
  }

  private damageBoss(dmg: number): void {
    if (!this.boss || this.boss.defeated) return;
    this.boss.hp -= dmg;
    soundEngine.sfxHit();
    this.boss.sprite.setTintFill(0xffffff);
    this.time.delayedCall(60, () => {
      if (this.boss?.sprite?.active) this.boss.sprite.clearTint();
    });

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
          bx + (Math.random() - 0.5) * 380,
          by + (Math.random() - 0.5) * 300,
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
      this.spawnPickup(crate.x, crate.y - 36, drop);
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
      spawnFloatingText(this, e.x, e.y - 56, `+${pts}`);

      if (Math.random() < 0.24) {
        this.spawnPickup(e.x, e.y - 28, Math.random() < 0.5 ? "balloon_pack" : "hallaca");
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
    spawnFloatingText(this, elf.x, elf.y - 92, "¡GRACIAS! +500", "#69f0ae");

    const drop = elf.getData("drop") as PickupData["kind"];
    this.spawnPickup(elf.x + 64, elf.y - 48, drop);

    this.time.delayedCall(750, () => {
      if (!elf.active) return;
      elf.setFlipX(true);
      (elf.body as Phaser.Physics.Arcade.Body).setVelocityX(-480);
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
    item.setCollideWorldBounds(true);
    item.setData("pickup", { kind } as PickupData);
    item.setBounceY(0.35);
    item.setVelocityY(-480);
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
      spawnFloatingText(this, x, y - 44, "HALLACA! +1♥", "#69f0ae");
    } else if (data.kind === "pandejamon") {
      gameState.heal(2);
      gameState.levelHallacas += 1;
      gameState.totalHallacas += 1;
      gameState.addScore(800);
      soundEngine.sfxHeal();
      spawnFloatingText(this, x, y - 44, "PAN DE JAMÓN! +2♥", "#ffd54f");
    } else if (data.kind === "weapon_w") {
      gameState.giveWeapon("machinegun" as WeaponType);
      gameState.addScore(300);
      soundEngine.sfxPickup();
      soundEngine.announce("Water Machine Gun!");
      spawnFloatingText(this, x, y - 44, "AMETRALLADORA [W]!", "#4fc3f7");
    } else if (data.kind === "weapon_b") {
      gameState.giveWeapon("launcher" as WeaponType);
      gameState.addScore(300);
      soundEngine.sfxPickup();
      soundEngine.announce("Water Balloon Launcher!");
      spawnFloatingText(this, x, y - 44, "LANZA GLOBOS [B]!", "#ce93d8");
    } else {
      gameState.balloons = Math.min(20, gameState.balloons + 5);
      gameState.addScore(200);
      soundEngine.sfxPickup();
      spawnFloatingText(this, x, y - 44, "+5 GLOBOS!", "#80deea");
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
      spawnFloatingText(this, this.player.x, this.player.y - 220, "¡VIDA PERDIDA!", "#ff5252");
      (this.player.body as Phaser.Physics.Arcade.Body).setVelocityY(-800);
    } else if (outcome === "game_over") {
      this.stageFinished = true;
      soundEngine.stopMusic();
      this.time.delayedCall(700, () => {
        this.scene.start("GameOverScene", { failedLevel: this.level.id });
      });
    }
  }

  private cleanupProjectiles(): void {
    const camL = this.cameras.main.scrollX - 180;
    const camR = this.cameras.main.scrollX + GAME_W + 180;
    for (const obj of [...this.playerBullets.getChildren()]) {
      const s = obj as Phaser.Physics.Arcade.Sprite;
      if (!s.active) continue;
      if (s.getData("isBalloon") && s.y >= this.level.groundY - 14) {
        this.detonateBalloon(s);
        continue;
      }
      if (s.x < camL || s.x > camR || s.y < -120 || s.y > this.level.groundY + 20) {
        s.destroy();
      }
    }
    for (const obj of [...this.enemyBullets.getChildren()]) {
      const s = obj as Phaser.Physics.Arcade.Sprite;
      if (!s.active) continue;
      if (s.x < camL || s.x > camR || s.y < -120 || s.y > this.level.groundY + 20) {
        s.destroy();
      }
    }
  }
}
