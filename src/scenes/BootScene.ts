import Phaser from "phaser";
import { ASSET_VERSION, FONT_ARCADE, FONT_UI, GAME_H, GAME_W } from "../config/dedication";
import { registerProceduralTextures } from "../effects/PixelFx";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload(): void {
    const v = `?v=${ASSET_VERSION}`;

    this.cameras.main.setBackgroundColor("#080c14");
    this.add
      .text(GAME_W / 2, GAME_H / 2 - 104, "ARA SALVANDO LA NAVIDAD", {
        fontFamily: FONT_ARCADE,
        fontSize: "44px",
        color: "#ffca28",
        stroke: "#4a0e0e",
        strokeThickness: 10,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_W / 2, GAME_H / 2 - 28, "CARGANDO GRÁFICOS FULL HD 1080p...", {
        fontFamily: FONT_UI,
        fontSize: "30px",
        fontStyle: "bold",
        color: "#80deea",
      })
      .setOrigin(0.5);

    const barBg = this.add
      .rectangle(GAME_W / 2, GAME_H / 2 + 48, 920, 44, 0x162033)
      .setStrokeStyle(4, 0x90a4ae);
    const barFill = this.add
      .rectangle(GAME_W / 2 - 452, GAME_H / 2 + 48, 0, 28, 0xe53935)
      .setOrigin(0, 0.5);

    this.load.on("progress", (p: number) => {
      barFill.width = 904 * p;
    });

    this.load.on("complete", () => {
      barBg.destroy();
      barFill.destroy();
    });

    // Full HD 1920x1080 Backgrounds (cache-busted!)
    this.load.image("bg_title", `./assets/bg/title.png${v}`);
    this.load.image("bg_level1", `./assets/bg/level1.png${v}`);
    this.load.image("bg_level2", `./assets/bg/level2.png${v}`);
    this.load.image("bg_level3", `./assets/bg/level3.png${v}`);
    this.load.image("bg_victory", `./assets/bg/victory.png${v}`);

    // Ultra-crisp 320x320 Portraits
    this.load.image("portrait_ara", `./assets/portraits/ara.png${v}`);
    this.load.image("portrait_capy_king", `./assets/portraits/capy_king.png${v}`);

    // Full HD 1080p Ara Sprites
    this.load.image("ara_idle", `./assets/sprites/ara_idle.png${v}`);
    this.load.image("ara_run1", `./assets/sprites/ara_run1.png${v}`);
    this.load.image("ara_run2", `./assets/sprites/ara_run2.png${v}`);
    this.load.image("ara_jump", `./assets/sprites/ara_jump.png${v}`);
    this.load.image("ara_crouch", `./assets/sprites/ara_crouch.png${v}`);
    this.load.image("ara_aim_up", `./assets/sprites/ara_aim_up.png${v}`);
    this.load.image("ara_sleigh", `./assets/sprites/ara_sleigh.png${v}`);

    // Full HD 1080p Enemies
    this.load.image("capy_soldier", `./assets/sprites/capy_soldier.png${v}`);
    this.load.image("capy_run", `./assets/sprites/capy_run.png${v}`);
    this.load.image("capy_skate", `./assets/sprites/capy_skate.png${v}`);
    this.load.image("capy_plane", `./assets/sprites/capy_plane.png${v}`);
    this.load.image("capy_heli", `./assets/sprites/capy_heli.png${v}`);

    // Full HD 1080p Bosses
    this.load.image("boss1_boat", `./assets/sprites/boss1_boat.png${v}`);
    this.load.image("boss2_mech", `./assets/sprites/boss2_mech.png${v}`);
    this.load.image("boss3_blimp", `./assets/sprites/boss3_blimp.png${v}`);

    // Full HD 1080p Elves & Props
    this.load.image("elf_tied", `./assets/sprites/elf_tied.png${v}`);
    this.load.image("elf_free", `./assets/sprites/elf_free.png${v}`);
    this.load.image("item_hallaca", `./assets/sprites/item_hallaca.png${v}`);
    this.load.image("item_pandejamon", `./assets/sprites/item_pandejamon.png${v}`);
    this.load.image("prop_crate", `./assets/sprites/prop_crate.png${v}`);
    this.load.image("prop_sandbag", `./assets/sprites/prop_sandbag.png${v}`);
  }

  create(): void {
    registerProceduralTextures(this);

    if (!this.anims.exists("ara_run")) {
      this.anims.create({
        key: "ara_run",
        frames: [{ key: "ara_run1" }, { key: "ara_idle" }, { key: "ara_run2" }, { key: "ara_idle" }],
        frameRate: 10,
        repeat: -1,
      });
    }

    if (!this.anims.exists("capy_walk")) {
      this.anims.create({
        key: "capy_walk",
        frames: [{ key: "capy_soldier" }, { key: "capy_run" }],
        frameRate: 6,
        repeat: -1,
      });
    }

    this.scene.start("TitleScene");
  }
}
