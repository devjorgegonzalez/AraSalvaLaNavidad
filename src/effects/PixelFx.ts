import Phaser from "phaser";

/**
 * Generates crisp pixel-art procedural textures (projectiles, HUD icons, badges,
 * tiles, explosions) so combat visuals pop with authentic 1996 Neo Geo crunch.
 */
export function registerProceduralTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists("proj_water_pistol")) return;

  const makeTex = (key: string, w: number, h: number, draw: (g: Phaser.GameObjects.Graphics) => void) => {
    const g = scene.add.graphics();
    draw(g);
    g.generateTexture(key, w, h);
    g.destroy();
  };

  // Water Pistol shot
  makeTex("proj_water_pistol", 12, 6, (g) => {
    g.fillStyle(0x0277bd);
    g.fillRect(0, 1, 10, 4);
    g.fillStyle(0x29b6f6);
    g.fillRect(2, 1, 9, 4);
    g.fillStyle(0xe1f5fe);
    g.fillRect(6, 2, 6, 2);
  });

  // Water Machine Gun heavy stream bolt
  makeTex("proj_water_mg", 18, 8, (g) => {
    g.fillStyle(0x01579b);
    g.fillRect(0, 1, 16, 6);
    g.fillStyle(0x00e5ff);
    g.fillRect(2, 2, 14, 4);
    g.fillStyle(0xffffff);
    g.fillRect(8, 3, 9, 2);
  });

  // Giant Water Balloon (launcher / grenade)
  makeTex("proj_balloon", 14, 14, (g) => {
    g.fillStyle(0x01579b);
    g.fillCircle(7, 7, 6);
    g.fillStyle(0x29b6f6);
    g.fillCircle(7, 7, 5);
    g.fillStyle(0x81d4fa);
    g.fillCircle(5, 5, 2);
    g.fillStyle(0xffffff);
    g.fillRect(4, 4, 2, 2);
    g.fillStyle(0xffeb3b);
    g.fillRect(1, 6, 2, 2);
  });

  // Christmas Gift projectiles (Level 3 Sleigh!)
  const giftColors = [
    { key: "proj_gift_red", box: 0xd32f2f, ribbon: 0xffd54f },
    { key: "proj_gift_green", box: 0x2e7d32, ribbon: 0xff5252 },
    { key: "proj_gift_blue", box: 0x1565c0, ribbon: 0xffe082 },
  ];
  for (const gc of giftColors) {
    makeTex(gc.key, 14, 14, (g) => {
      g.fillStyle(0x111111);
      g.fillRect(1, 2, 12, 11);
      g.fillStyle(gc.box);
      g.fillRect(2, 3, 10, 9);
      g.fillStyle(gc.ribbon);
      g.fillRect(6, 3, 2, 9);
      g.fillRect(2, 6, 10, 2);
      g.fillRect(4, 1, 2, 2);
      g.fillRect(8, 1, 2, 2);
    });
  }

  // Mega-Gift special bomb (Level 3)
  makeTex("proj_mega_gift", 22, 22, (g) => {
    g.fillStyle(0x111111);
    g.fillRect(1, 3, 20, 18);
    g.fillStyle(0xe53935);
    g.fillRect(2, 4, 18, 16);
    g.fillStyle(0xffd54f);
    g.fillRect(9, 4, 4, 16);
    g.fillRect(2, 10, 18, 4);
    g.fillRect(6, 1, 4, 3);
    g.fillRect(12, 1, 4, 3);
  });

  // Enemy Snowball / Coal bullet
  makeTex("proj_enemy_snow", 9, 9, (g) => {
    g.fillStyle(0x263238);
    g.fillCircle(4, 4, 4);
    g.fillStyle(0xff7043);
    g.fillCircle(4, 4, 3);
    g.fillStyle(0xfff9c4);
    g.fillRect(3, 3, 2, 2);
  });

  // Boss heavy cannonball / missile
  makeTex("proj_boss_shell", 14, 10, (g) => {
    g.fillStyle(0x1b1b1b);
    g.fillRoundedRect(0, 1, 14, 8, 3);
    g.fillStyle(0xff3d00);
    g.fillRect(2, 3, 8, 4);
    g.fillStyle(0xffeb3b);
    g.fillRect(1, 4, 5, 2);
  });

  // HUD Heart (Full & Empty)
  makeTex("hud_heart_full", 11, 10, (g) => {
    g.fillStyle(0x1a0808);
    g.fillRect(1, 1, 4, 4);
    g.fillRect(6, 1, 4, 4);
    g.fillRect(0, 2, 11, 4);
    g.fillRect(1, 5, 9, 2);
    g.fillRect(3, 7, 5, 2);
    g.fillRect(5, 9, 1, 1);
    g.fillStyle(0xe53935);
    g.fillRect(2, 2, 3, 3);
    g.fillRect(6, 2, 3, 3);
    g.fillRect(1, 3, 9, 3);
    g.fillRect(2, 6, 7, 1);
    g.fillRect(4, 7, 3, 1);
    g.fillStyle(0xff8a80);
    g.fillRect(2, 2, 2, 1);
  });

  makeTex("hud_heart_empty", 11, 10, (g) => {
    g.fillStyle(0x181c24);
    g.fillRect(1, 1, 4, 4);
    g.fillRect(6, 1, 4, 4);
    g.fillRect(0, 2, 11, 4);
    g.fillRect(1, 5, 9, 2);
    g.fillRect(3, 7, 5, 2);
    g.fillStyle(0x455a64);
    g.fillRect(2, 2, 3, 2);
    g.fillRect(6, 2, 3, 2);
    g.fillRect(2, 4, 7, 2);
    g.fillRect(4, 6, 3, 1);
  });

  // Power-up weapon badges [W], [B], [G]
  const badges = [
    { key: "pickup_w", bg: 0x0288d1, border: 0xffd54f },
    { key: "pickup_b", bg: 0x7b1fa2, border: 0x80deea },
    { key: "pickup_g", bg: 0xd32f2f, border: 0xffd54f },
  ];
  for (const b of badges) {
    makeTex(b.key, 18, 18, (g) => {
      g.fillStyle(0x111111);
      g.fillRect(0, 0, 18, 18);
      g.fillStyle(b.border);
      g.fillRect(1, 1, 16, 16);
      g.fillStyle(b.bg);
      g.fillRect(3, 3, 12, 12);
    });
  }

  // Pixel particle square
  makeTex("px_white", 4, 4, (g) => {
    g.fillStyle(0xffffff);
    g.fillRect(0, 0, 4, 4);
  });

  // Ground tiles for Level 1 (weathered wooden beach boardwalk + sand)
  makeTex("ground_l1", 64, 40, (g) => {
    // Sand underneath
    g.fillStyle(0xc8a165);
    g.fillRect(0, 12, 64, 28);
    g.fillStyle(0xa67c46);
    for (let x = 0; x < 64; x += 8) {
      g.fillRect(x, 18 + (x % 3), 4, 2);
      g.fillRect(x + 3, 28, 5, 2);
    }
    // Weathered Metal Slug wooden boardwalk planks on top
    g.fillStyle(0x3e2723);
    g.fillRect(0, 0, 64, 14);
    for (let x = 0; x < 64; x += 16) {
      g.fillStyle(0x8d6e63);
      g.fillRect(x + 1, 1, 14, 10);
      g.fillStyle(0xa1887f);
      g.fillRect(x + 2, 2, 12, 3);
      g.fillStyle(0x5d4037);
      g.fillRect(x + 2, 8, 12, 2);
    }
  });

  // Ground tiles for Level 2 (Caracas Christmas asphalt & curb)
  makeTex("ground_l2", 64, 40, (g) => {
    // Asphalt
    g.fillStyle(0x2c323b);
    g.fillRect(0, 8, 64, 32);
    g.fillStyle(0x3e4652);
    for (let x = 2; x < 64; x += 12) {
      g.fillRect(x, 14 + (x % 5), 6, 2);
      g.fillRect(x + 4, 29, 5, 2);
    }
    // Yellow road stripe
    g.fillStyle(0xffca28);
    g.fillRect(8, 22, 22, 3);
    // Concrete sidewalk curb
    g.fillStyle(0x1b2028);
    g.fillRect(0, 0, 64, 9);
    g.fillStyle(0x78909c);
    g.fillRect(0, 1, 64, 6);
    g.fillStyle(0xb0bec5);
    g.fillRect(0, 1, 64, 2);
    g.fillStyle(0x455a64);
    for (let x = 0; x < 64; x += 16) {
      g.fillRect(x, 1, 1, 6);
    }
  });
}

export function spawnExplosion(scene: Phaser.Scene, x: number, y: number, big = false): void {
  const count = big ? 22 : 11;
  const colors = [0xffffff, 0xfff176, 0xff9800, 0xf44336, 0x4e342e];

  // Flash core
  const flash = scene.add.circle(x, y, big ? 20 : 11, 0xfff9c4, 0.95).setDepth(60);
  scene.tweens.add({
    targets: flash,
    scale: big ? 2.2 : 1.6,
    alpha: 0,
    duration: big ? 260 : 150,
    onComplete: () => flash.destroy(),
  });

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (big ? 45 : 30) + Math.random() * (big ? 110 : 70);
    const size = big ? 4 + Math.random() * 6 : 3 + Math.random() * 4;
    const p = scene.add
      .rectangle(x, y, size, size, colors[i % colors.length])
      .setDepth(59);
    scene.tweens.add({
      targets: p,
      x: x + Math.cos(angle) * speed * 0.4,
      y: y + Math.sin(angle) * speed * 0.4 - 10,
      alpha: 0,
      scale: 0.2,
      duration: (big ? 380 : 240) + Math.random() * 140,
      ease: "Quad.easeOut",
      onComplete: () => p.destroy(),
    });
  }

  if (big) {
    scene.cameras.main.shake(180, 0.012);
  }
}

export function spawnWaterSplash(scene: Phaser.Scene, x: number, y: number, big = false): void {
  const count = big ? 18 : 7;
  const colors = [0xffffff, 0xe1f5fe, 0x4fc3f7, 0x0288d1];
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI + Math.random() * Math.PI * 2;
    const dist = (big ? 28 : 12) + Math.random() * (big ? 34 : 16);
    const sz = big ? 4 : 3;
    const drop = scene.add.rectangle(x, y, sz, sz, colors[i % colors.length]).setDepth(58);
    scene.tweens.add({
      targets: drop,
      x: x + Math.cos(angle) * dist,
      y: y + Math.sin(angle) * dist + (big ? 12 : 4),
      alpha: 0,
      duration: big ? 320 : 170,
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
      fontFamily: '"Press Start 2P", monospace',
      fontSize: "7px",
      color,
      stroke: "#111111",
      strokeThickness: 2,
    })
    .setOrigin(0.5)
    .setDepth(80);

  scene.tweens.add({
    targets: label,
    y: y - 22,
    alpha: 0,
    duration: 650,
    ease: "Cubic.easeOut",
    onComplete: () => label.destroy(),
  });
}
