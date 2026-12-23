import Phaser from "phaser";
import { FONT_ARCADE } from "../config/dedication";

/**
 * Native 1920x1080 Full HD procedural textures:
 * glowing projectiles, textured boardwalk & Caracas street tiles,
 * glossy hearts, and crisp weapon badges.
 */
export function registerProceduralTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists("proj_water_pistol")) return;

  const makeTex = (key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void) => {
    const g = scene.add.graphics();
    draw(g);
    g.generateTexture(key, w, h);
    g.destroy();
  };

  // Water Pistol glossy hydro bolt (56x24)
  makeTex("proj_water_pistol", 56, 24, (g) => {
    g.fillStyle(0x01579b, 0.85);
    g.fillRoundedRect(0, 4, 52, 16, 8);
    g.fillStyle(0x29b6f6);
    g.fillRoundedRect(6, 4, 46, 16, 8);
    g.fillStyle(0xb3e5fc);
    g.fillRoundedRect(20, 8, 30, 8, 4);
    g.fillStyle(0xffffff);
    g.fillRoundedRect(34, 8, 16, 8, 4);
  });

  // Water Machine Gun pressurized stream (80x32)
  makeTex("proj_water_mg", 80, 32, (g) => {
    g.fillStyle(0x006064, 0.72);
    g.fillRoundedRect(0, 4, 76, 24, 12);
    g.fillStyle(0x00e5ff);
    g.fillRoundedRect(6, 6, 70, 20, 10);
    g.fillStyle(0xe0f7fa);
    g.fillRoundedRect(24, 10, 48, 12, 6);
    g.fillStyle(0xffffff);
    g.fillRoundedRect(48, 12, 26, 8, 4);
  });

  // Giant Glossy Water Balloon (60x60)
  makeTex("proj_balloon", 60, 60, (g) => {
    g.fillStyle(0x01579b);
    g.fillCircle(32, 30, 26);
    g.fillStyle(0x29b6f6);
    g.fillCircle(32, 30, 22);
    g.fillStyle(0x81d4fa);
    g.fillCircle(26, 22, 10);
    g.fillStyle(0xffffff);
    g.fillCircle(22, 18, 5);
    g.fillStyle(0xffd54f);
    g.fillTriangle(2, 24, 10, 30, 2, 36);
  });

  // Colorful Christmas Gift Projectiles (60x60)
  const giftColors = [
    { key: "proj_gift_red", box: 0xe53935, dark: 0x9a0007, ribbon: 0xffd54f },
    { key: "proj_gift_green", box: 0x2e7d32, dark: 0x1b5e20, ribbon: 0xff5252 },
    { key: "proj_gift_blue", box: 0x1976d2, dark: 0x0d47a1, ribbon: 0xffe082 },
  ];
  for (const gc of giftColors) {
    makeTex(gc.key, 60, 60, (g) => {
      g.fillStyle(0x111111);
      g.fillRoundedRect(4, 10, 52, 46, 6);
      g.fillStyle(gc.box);
      g.fillRoundedRect(8, 14, 44, 38, 4);
      g.fillStyle(gc.dark);
      g.fillRect(8, 42, 44, 10);
      g.fillStyle(gc.ribbon);
      g.fillRect(26, 14, 8, 38);
      g.fillRect(8, 28, 44, 8);
      g.fillCircle(22, 10, 6);
      g.fillCircle(38, 10, 6);
    });
  }

  // Mega-Gift special bomb (92x92)
  makeTex("proj_mega_gift", 92, 92, (g) => {
    g.fillStyle(0x111111);
    g.fillRoundedRect(6, 16, 80, 70, 10);
    g.fillStyle(0xe53935);
    g.fillRoundedRect(10, 20, 72, 62, 8);
    g.fillStyle(0xb71c1c);
    g.fillRect(10, 66, 72, 16);
    g.fillStyle(0xffd54f);
    g.fillRect(40, 20, 12, 62);
    g.fillRect(10, 44, 72, 12);
    g.fillCircle(32, 14, 10);
    g.fillCircle(60, 14, 10);
  });

  // Enemy Fiery Snow/Coal Bullet (40x40)
  makeTex("proj_enemy_snow", 40, 40, (g) => {
    g.fillStyle(0x263238);
    g.fillCircle(20, 20, 18);
    g.fillStyle(0xff5722);
    g.fillCircle(20, 20, 14);
    g.fillStyle(0xffca28);
    g.fillCircle(18, 18, 8);
    g.fillStyle(0xffffff);
    g.fillCircle(16, 16, 4);
  });

  // Boss Heavy Artillery Shell (64x44)
  makeTex("proj_boss_shell", 64, 44, (g) => {
    g.fillStyle(0x1a1a1a);
    g.fillRoundedRect(0, 4, 64, 36, 16);
    g.fillStyle(0xd84315);
    g.fillRoundedRect(4, 8, 48, 28, 12);
    g.fillStyle(0xffab00);
    g.fillRoundedRect(8, 14, 32, 16, 8);
    g.fillStyle(0xffffff);
    g.fillRect(12, 18, 16, 8);
  });

  // Glossy 1080p HUD Hearts (48x44)
  makeTex("hud_heart_full", 48, 44, (g) => {
    g.fillStyle(0x210707);
    g.fillCircle(14, 14, 13);
    g.fillCircle(34, 14, 13);
    g.fillTriangle(2, 18, 46, 18, 24, 42);
    g.fillStyle(0xe53935);
    g.fillCircle(15, 14, 10);
    g.fillCircle(33, 14, 10);
    g.fillTriangle(5, 18, 43, 18, 24, 38);
    g.fillStyle(0xff8a80);
    g.fillCircle(12, 11, 4.5);
  });

  makeTex("hud_heart_empty", 48, 44, (g) => {
    g.fillStyle(0x121822);
    g.fillCircle(14, 14, 13);
    g.fillCircle(34, 14, 13);
    g.fillTriangle(2, 18, 46, 18, 24, 42);
    g.fillStyle(0x37474f);
    g.fillCircle(15, 14, 9);
    g.fillCircle(33, 14, 9);
    g.fillTriangle(6, 18, 42, 18, 24, 37);
  });

  // Crisp 1080p Power-Up Badges (76x76)
  const makeBadge = (key: string, bg: number, border: number, letter: string) => {
    const rt = scene.make.renderTexture({ width: 76, height: 76 }, false);
    const g = scene.add.graphics();
    g.fillStyle(0x0b101a);
    g.fillRoundedRect(0, 0, 76, 76, 14);
    g.fillStyle(border);
    g.fillRoundedRect(4, 4, 68, 68, 12);
    g.fillStyle(bg);
    g.fillRoundedRect(10, 10, 56, 56, 8);
    rt.draw(g, 0, 0);
    g.destroy();

    const t = scene.add
      .text(38, 40, letter, {
        fontFamily: FONT_ARCADE,
        fontSize: "30px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 6,
      })
      .setOrigin(0.5);
    rt.draw(t);
    t.destroy();
    rt.saveTexture(key);
    rt.destroy();
  };

  makeBadge("pickup_w", 0x0288d1, 0xffd54f, "W");
  makeBadge("pickup_b", 0x8e24aa, 0x80deea, "B");
  makeBadge("pickup_g", 0xd32f2f, 0xffd54f, "G");

  // 1080p Level 1 Ground: Sunlit Venezuelan Wooden Boardwalk + Golden Beach Sand (256x168)
  makeTex("ground_l1", 256, 168, (g) => {
    g.fillStyle(0xd4b074);
    g.fillRect(0, 52, 256, 116);
    g.fillStyle(0xc29958);
    g.fillRect(0, 96, 256, 72);
    g.fillStyle(0xab8144);
    g.fillRect(0, 136, 256, 32);

    g.fillStyle(0xe5c890);
    for (let x = 8; x < 256; x += 44) {
      g.fillRoundedRect(x, 68 + (x % 10), 28, 6, 2);
    }
    g.fillStyle(0x9b7238);
    for (let x = 20; x < 256; x += 36) {
      g.fillCircle(x, 108 + (x % 18), 4);
      g.fillCircle(x + 14, 144 + (x % 8), 3);
    }

    g.fillStyle(0x5d4037, 0.55);
    g.fillRect(0, 48, 256, 14);

    g.fillStyle(0x3e2723);
    g.fillRect(0, 0, 256, 52);
    for (let x = 0; x < 256; x += 64) {
      g.fillStyle(0x8d6e63);
      g.fillRoundedRect(x + 4, 4, 56, 40, 4);
      g.fillStyle(0xa88a7d);
      g.fillRect(x + 6, 6, 52, 12);
      g.fillStyle(0x6d4c41);
      g.fillRect(x + 6, 30, 52, 12);
      g.fillStyle(0x4e342e);
      g.fillRect(x + 12, 20, 36, 4);
      g.fillCircle(x + 12, 10, 3);
      g.fillCircle(x + 52, 10, 3);
      g.fillCircle(x + 12, 36, 3);
      g.fillCircle(x + 52, 36, 3);
    }
  });

  // 1080p Level 2 Ground: Caracas Christmas Night Avenue (256x168)
  makeTex("ground_l2", 256, 168, (g) => {
    g.fillStyle(0x232934);
    g.fillRect(0, 36, 256, 132);
    g.fillStyle(0x1b2029);
    g.fillRect(0, 112, 256, 56);

    g.fillStyle(0x323a48);
    for (let x = 12; x < 256; x += 40) {
      g.fillRect(x, 56 + (x % 14), 20, 4);
      g.fillRect(x + 10, 128 + (x % 10), 16, 4);
    }

    g.fillStyle(0xffca28);
    g.fillRoundedRect(32, 88, 96, 12, 4);
    g.fillStyle(0xffe082);
    g.fillRect(36, 90, 88, 4);

    g.fillStyle(0x0d1016, 0.7);
    g.fillRect(0, 36, 256, 10);

    g.fillStyle(0x141922);
    g.fillRect(0, 0, 256, 38);
    g.fillStyle(0x78909c);
    g.fillRect(0, 4, 256, 28);
    g.fillStyle(0xcfd8dc);
    g.fillRect(0, 4, 256, 8);
    g.fillStyle(0x546e7a);
    g.fillRect(0, 24, 256, 8);
    for (let x = 0; x < 256; x += 64) {
      g.fillStyle(0x263238);
      g.fillRect(x, 4, 4, 28);
    }
  });
}

export function spawnExplosion(scene: Phaser.Scene, x: number, y: number, big = false): void {
  const count = big ? 28 : 14;
  const colors = [0xffffff, 0xfff176, 0xff9800, 0xf44336, 0x4e342e];

  const flash = scene.add.circle(x, y, big ? 88 : 48, 0xfff9c4, 0.92).setDepth(60);
  scene.tweens.add({
    targets: flash,
    scale: big ? 2.2 : 1.6,
    alpha: 0,
    duration: big ? 280 : 160,
    onComplete: () => flash.destroy(),
  });

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (big ? 180 : 110) + Math.random() * (big ? 420 : 260);
    const size = big ? 16 + Math.random() * 24 : 12 + Math.random() * 16;
    const p = scene.add.circle(x, y, size * 0.5, colors[i % colors.length]).setDepth(59);
    scene.tweens.add({
      targets: p,
      x: x + Math.cos(angle) * speed * 0.42,
      y: y + Math.sin(angle) * speed * 0.42 - 36,
      alpha: 0,
      scale: 0.2,
      duration: (big ? 420 : 260) + Math.random() * 140,
      ease: "Quad.easeOut",
      onComplete: () => p.destroy(),
    });
  }

  if (big) {
    scene.cameras.main.shake(190, 0.012);
  }
}

export function spawnWaterSplash(scene: Phaser.Scene, x: number, y: number, big = false): void {
  const count = big ? 24 : 10;
  const colors = [0xffffff, 0xe1f5fe, 0x4fc3f7, 0x0288d1];
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI + Math.random() * Math.PI * 2;
    const dist = (big ? 116 : 52) + Math.random() * (big ? 144 : 68);
    const rad = big ? 10 : 7;
    const drop = scene.add.circle(x, y, rad, colors[i % colors.length]).setDepth(58);
    scene.tweens.add({
      targets: drop,
      x: x + Math.cos(angle) * dist,
      y: y + Math.sin(angle) * dist + (big ? 48 : 20),
      alpha: 0,
      scale: 0.3,
      duration: big ? 340 : 180,
      ease: "Quad.easeOut",
      onComplete: () => drop.destroy(),
    });
  }
}

export function spawnFloatingText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  color = "#ffd54f"
): void {
  const label = scene.add
    .text(x, y, text, {
      fontFamily: FONT_ARCADE,
      fontSize: "24px",
      color,
      stroke: "#090d16",
      strokeThickness: 7,
    })
    .setOrigin(0.5)
    .setDepth(80);

  scene.tweens.add({
    targets: label,
    y: y - 96,
    alpha: 0,
    duration: 740,
    ease: "Cubic.easeOut",
    onComplete: () => label.destroy(),
  });
}
