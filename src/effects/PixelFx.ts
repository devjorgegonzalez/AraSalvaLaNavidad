import Phaser from "phaser";
import { FONT_ARCADE } from "../config/dedication";

/**
 * High-definition modern pixel-art procedural textures (960x540 scale):
 * glowing projectiles, richly textured boardwalk & Caracas street tiles,
 * glossy hearts, and crisp weapon power-up badges.
 */
export function registerProceduralTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists("proj_water_pistol")) return;

  const makeTex = (key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void) => {
    const g = scene.add.graphics();
    draw(g);
    g.generateTexture(key, w, h);
    g.destroy();
  };

  // Water Pistol glossy energy-water bolt
  makeTex("proj_water_pistol", 28, 12, (g) => {
    g.fillStyle(0x01579b, 0.85);
    g.fillRoundedRect(0, 2, 26, 8, 4);
    g.fillStyle(0x29b6f6);
    g.fillRoundedRect(3, 2, 23, 8, 4);
    g.fillStyle(0xb3e5fc);
    g.fillRoundedRect(10, 4, 15, 4, 2);
    g.fillStyle(0xffffff);
    g.fillRoundedRect(17, 4, 8, 4, 2);
  });

  // Water Machine Gun pressurized hydro-stream
  makeTex("proj_water_mg", 40, 16, (g) => {
    g.fillStyle(0x006064, 0.7);
    g.fillRoundedRect(0, 2, 38, 12, 6);
    g.fillStyle(0x00e5ff);
    g.fillRoundedRect(3, 3, 35, 10, 5);
    g.fillStyle(0xe0f7fa);
    g.fillRoundedRect(12, 5, 24, 6, 3);
    g.fillStyle(0xffffff);
    g.fillRoundedRect(24, 6, 13, 4, 2);
  });

  // Giant Glossy Water Balloon
  makeTex("proj_balloon", 30, 30, (g) => {
    g.fillStyle(0x01579b);
    g.fillCircle(16, 15, 13);
    g.fillStyle(0x29b6f6);
    g.fillCircle(16, 15, 11);
    g.fillStyle(0x81d4fa);
    g.fillCircle(13, 11, 5);
    g.fillStyle(0xffffff);
    g.fillCircle(11, 9, 2.5);
    // Balloon knot
    g.fillStyle(0xffd54f);
    g.fillTriangle(1, 12, 5, 15, 1, 18);
  });

  // Colorful Christmas Gift Projectiles (Level 3 Sleigh)
  const giftColors = [
    { key: "proj_gift_red", box: 0xe53935, dark: 0x9a0007, ribbon: 0xffd54f },
    { key: "proj_gift_green", box: 0x2e7d32, dark: 0x1b5e20, ribbon: 0xff5252 },
    { key: "proj_gift_blue", box: 0x1976d2, dark: 0x0d47a1, ribbon: 0xffe082 },
  ];
  for (const gc of giftColors) {
    makeTex(gc.key, 30, 30, (g) => {
      g.fillStyle(0x111111);
      g.fillRoundedRect(2, 5, 26, 23, 3);
      g.fillStyle(gc.box);
      g.fillRoundedRect(4, 7, 22, 19, 2);
      g.fillStyle(gc.dark);
      g.fillRect(4, 21, 22, 5);
      // Ribbon
      g.fillStyle(gc.ribbon);
      g.fillRect(13, 7, 4, 19);
      g.fillRect(4, 14, 22, 4);
      // Bow loops
      g.fillCircle(11, 5, 3);
      g.fillCircle(19, 5, 3);
    });
  }

  // Mega-Gift special bomb (Level 3)
  makeTex("proj_mega_gift", 46, 46, (g) => {
    g.fillStyle(0x111111);
    g.fillRoundedRect(3, 8, 40, 35, 5);
    g.fillStyle(0xe53935);
    g.fillRoundedRect(5, 10, 36, 31, 4);
    g.fillStyle(0xb71c1c);
    g.fillRect(5, 33, 36, 8);
    g.fillStyle(0xffd54f);
    g.fillRect(20, 10, 6, 31);
    g.fillRect(5, 22, 36, 6);
    g.fillCircle(16, 7, 5);
    g.fillCircle(30, 7, 5);
  });

  // Enemy Snowball / Fiery Coal Shot
  makeTex("proj_enemy_snow", 20, 20, (g) => {
    g.fillStyle(0x263238);
    g.fillCircle(10, 10, 9);
    g.fillStyle(0xff5722);
    g.fillCircle(10, 10, 7);
    g.fillStyle(0xffca28);
    g.fillCircle(9, 9, 4);
    g.fillStyle(0xffffff);
    g.fillCircle(8, 8, 2);
  });

  // Boss heavy artillery shell
  makeTex("proj_boss_shell", 32, 22, (g) => {
    g.fillStyle(0x1a1a1a);
    g.fillRoundedRect(0, 2, 32, 18, 8);
    g.fillStyle(0xd84315);
    g.fillRoundedRect(2, 4, 24, 14, 6);
    g.fillStyle(0xffab00);
    g.fillRoundedRect(4, 7, 16, 8, 4);
    g.fillStyle(0xffffff);
    g.fillRect(6, 9, 8, 4);
  });

  // Glossy HD HUD Hearts (Full & Empty)
  makeTex("hud_heart_full", 24, 22, (g) => {
    g.fillStyle(0x210707);
    g.fillCircle(7, 7, 6.5);
    g.fillCircle(17, 7, 6.5);
    g.fillTriangle(1, 9, 23, 9, 12, 21);
    g.fillStyle(0xe53935);
    g.fillCircle(7.5, 7, 5);
    g.fillCircle(16.5, 7, 5);
    g.fillTriangle(2.5, 9, 21.5, 9, 12, 19);
    g.fillStyle(0xff8a80);
    g.fillCircle(6, 5.5, 2.2);
  });

  makeTex("hud_heart_empty", 24, 22, (g) => {
    g.fillStyle(0x121822);
    g.fillCircle(7, 7, 6.5);
    g.fillCircle(17, 7, 6.5);
    g.fillTriangle(1, 9, 23, 9, 12, 21);
    g.fillStyle(0x37474f);
    g.fillCircle(7.5, 7, 4.5);
    g.fillCircle(16.5, 7, 4.5);
    g.fillTriangle(3, 9, 21, 9, 12, 18.5);
  });

  // Crisp Glowing Power-Up Badges [W], [B], [G]
  const makeBadge = (key: string, bg: number, border: number, letter: string) => {
    const rt = scene.make.renderTexture({ width: 38, height: 38 }, false);
    const g = scene.add.graphics();
    g.fillStyle(0x0b101a);
    g.fillRoundedRect(0, 0, 38, 38, 7);
    g.fillStyle(border);
    g.fillRoundedRect(2, 2, 34, 34, 6);
    g.fillStyle(bg);
    g.fillRoundedRect(5, 5, 28, 28, 4);
    rt.draw(g, 0, 0);
    g.destroy();

    const t = scene.add
      .text(19, 20, letter, {
        fontFamily: FONT_ARCADE,
        fontSize: "15px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 3,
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

  // HD Level 1 Ground: Textured sunlit Venezuelan wooden coastal boardwalk + sandy shore
  makeTex("ground_l1", 128, 84, (g) => {
    // Rich warm Caribbean sand base
    g.fillStyle(0xd4b074);
    g.fillRect(0, 26, 128, 58);
    g.fillStyle(0xc29958);
    g.fillRect(0, 48, 128, 36);
    g.fillStyle(0xab8144);
    g.fillRect(0, 68, 128, 16);

    // Subtle sand ripples and pebbles
    g.fillStyle(0xe5c890);
    for (let x = 4; x < 128; x += 22) {
      g.fillRoundedRect(x, 34 + (x % 5), 14, 3, 1);
    }
    g.fillStyle(0x9b7238);
    for (let x = 10; x < 128; x += 18) {
      g.fillCircle(x, 54 + (x % 9), 2);
      g.fillCircle(x + 7, 72 + (x % 4), 1.5);
    }

    // Soft cast shadow under boardwalk
    g.fillStyle(0x5d4037, 0.55);
    g.fillRect(0, 24, 128, 7);

    // Detailed weathered wooden boardwalk planks
    g.fillStyle(0x3e2723);
    g.fillRect(0, 0, 128, 26);
    for (let x = 0; x < 128; x += 32) {
      g.fillStyle(0x8d6e63);
      g.fillRoundedRect(x + 2, 2, 28, 20, 2);
      g.fillStyle(0xa88a7d);
      g.fillRect(x + 3, 3, 26, 6);
      g.fillStyle(0x6d4c41);
      g.fillRect(x + 3, 15, 26, 6);
      // Wood grain highlight & nails
      g.fillStyle(0x4e342e);
      g.fillRect(x + 6, 10, 18, 2);
      g.fillCircle(x + 6, 5, 1.5);
      g.fillCircle(x + 26, 5, 1.5);
      g.fillCircle(x + 6, 18, 1.5);
      g.fillCircle(x + 26, 18, 1.5);
    }
  });

  // HD Level 2 Ground: Caracas Christmas Night Avenue (curb + festive asphalt + road dashes)
  makeTex("ground_l2", 128, 84, (g) => {
    // Deep night asphalt
    g.fillStyle(0x232934);
    g.fillRect(0, 18, 128, 66);
    g.fillStyle(0x1b2029);
    g.fillRect(0, 56, 128, 28);

    // Asphalt texture & subtle warm streetlamp sheen
    g.fillStyle(0x323a48);
    for (let x = 6; x < 128; x += 20) {
      g.fillRect(x, 28 + (x % 7), 10, 2);
      g.fillRect(x + 5, 64 + (x % 5), 8, 2);
    }

    // Crisp yellow road lane stripe
    g.fillStyle(0xffca28);
    g.fillRoundedRect(16, 44, 48, 6, 2);
    g.fillStyle(0xffe082);
    g.fillRect(18, 45, 44, 2);

    // Shadow under curb
    g.fillStyle(0x0d1016, 0.7);
    g.fillRect(0, 18, 128, 5);

    // Concrete sidewalk curb with subtle festive red/gold accents
    g.fillStyle(0x141922);
    g.fillRect(0, 0, 128, 19);
    g.fillStyle(0x78909c);
    g.fillRect(0, 2, 128, 14);
    g.fillStyle(0xcfd8dc);
    g.fillRect(0, 2, 128, 4);
    g.fillStyle(0x546e7a);
    g.fillRect(0, 12, 128, 4);
    for (let x = 0; x < 128; x += 32) {
      g.fillStyle(0x263238);
      g.fillRect(x, 2, 2, 14);
    }
  });
}

export function spawnExplosion(scene: Phaser.Scene, x: number, y: number, big = false): void {
  const count = big ? 26 : 14;
  const colors = [0xffffff, 0xfff176, 0xff9800, 0xf44336, 0x4e342e];

  const flash = scene.add.circle(x, y, big ? 44 : 24, 0xfff9c4, 0.92).setDepth(60);
  scene.tweens.add({
    targets: flash,
    scale: big ? 2.2 : 1.6,
    alpha: 0,
    duration: big ? 280 : 160,
    onComplete: () => flash.destroy(),
  });

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (big ? 90 : 55) + Math.random() * (big ? 210 : 130);
    const size = big ? 8 + Math.random() * 12 : 6 + Math.random() * 8;
    const p = scene.add.circle(x, y, size * 0.5, colors[i % colors.length]).setDepth(59);
    scene.tweens.add({
      targets: p,
      x: x + Math.cos(angle) * speed * 0.42,
      y: y + Math.sin(angle) * speed * 0.42 - 18,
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
  const count = big ? 22 : 9;
  const colors = [0xffffff, 0xe1f5fe, 0x4fc3f7, 0x0288d1];
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI + Math.random() * Math.PI * 2;
    const dist = (big ? 58 : 26) + Math.random() * (big ? 72 : 34);
    const rad = big ? 5 : 3.5;
    const drop = scene.add.circle(x, y, rad, colors[i % colors.length]).setDepth(58);
    scene.tweens.add({
      targets: drop,
      x: x + Math.cos(angle) * dist,
      y: y + Math.sin(angle) * dist + (big ? 24 : 10),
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
      fontSize: "13px",
      color,
      stroke: "#090d16",
      strokeThickness: 4,
    })
    .setOrigin(0.5)
    .setDepth(80);

  scene.tweens.add({
    targets: label,
    y: y - 48,
    alpha: 0,
    duration: 720,
    ease: "Cubic.easeOut",
    onComplete: () => label.destroy(),
  });
}
