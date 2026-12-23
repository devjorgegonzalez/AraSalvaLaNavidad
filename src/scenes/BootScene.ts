import Phaser from "phaser";
import { FONT_ARCADE, FONT_UI, GAME_H, GAME_W } from "../config/dedication";
import { registerProceduralTextures } from "../effects/PixelFx";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload(): void {
    this.cameras.main.setBackgroundColor("#080c14");
    this.add
      .text(GAME_W / 2, GAME_H / 2 - 52, "ARA SALVANDO LA NAVIDAD", {
        fontFamily: FONT_ARCADE,
        fontSize: "22px",
        color: "#ffca28",
        stroke: "#4a0e0e",
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_W / 2, GAME_H / 2 - 14, "CARGANDO GRÁFICOS HD...", {
        fontFamily: FONT_UI,
        fontSize: "15px",
        fontStyle: "bold",
        color: "#80deea",
      })
      .setOrigin(0.5);

    const barBg = this.add
      .rectangle(GAME_W / 2, GAME_H / 2 + 24, 460, 22, 0x162033)
      .setStrokeStyle(2, 0x90a4ae);
    const barFill = this.add
      .rectangle(GAME_W / 2 - 226, GAME_H / 2 + 24, 0, 14, 0xe53935)
      .setOrigin(0, 0.5);

    this.load.on("progress", (v: number) => {
      barFill.width = 452 * v;
    });

    this.load.on("complete", () => {
      barBg.destroy();
      barFill.destroy();
    });

    // Backgrounds
    this.load.image("bg_title", "./assets/bg/title.png");
    this.load.image("bg_level1", "./assets/bg/level1.png");
    this.load.image("bg_level2", "./assets/bg/level2.png");
    this.load.image("bg_level3", "./assets/bg/level3.png");
    this.load.image("bg_victory", "./assets/bg/victory.png");

    // Portraits
    this.load.image("portrait_ara", "./assets/portraits/ara.png");
    this.load.image("portrait_capy_king", "./assets/portraits/capy_king.png");

    // Ara Sprites
    this.load.image("ara_idle", "./assets/sprites/ara_idle.png");
    this.load.image("ara_run1", "./assets/sprites/ara_run1.png");
    this.load.image("ara_run2", "./assets/sprites/ara_run2.png");
    this.load.image("ara_jump", "./assets/sprites/ara_jump.png");
    this.load.image("ara_crouch", "./assets/sprites/ara_crouch.png");
    this.load.image("ara_aim_up", "./assets/sprites/ara_aim_up.png");
    this.load.image("ara_sleigh", "./assets/sprites/ara_sleigh.png");

    // Enemies
    this.load.image("capy_soldier", "./assets/sprites/capy_soldier.png");
    this.load.image("capy_run", "./assets/sprites/capy_run.png");
    this.load.image("capy_skate", "./assets/sprites/capy_skate.png");
    this.load.image("capy_plane", "./assets/sprites/capy_plane.png");
    this.load.image("capy_heli", "./assets/sprites/capy_heli.png");

    // Bosses
    this.load.image("boss1_boat", "./assets/sprites/boss1_boat.png");
    this.load.image("boss2_mech", "./assets/sprites/boss2_mech.png");
    this.load.image("boss3_blimp", "./assets/sprites/boss3_blimp.png");

    // Elves & Items
    this.load.image("elf_tied", "./assets/sprites/elf_tied.png");
    this.load.image("elf_free", "./assets/sprites/elf_free.png");
    this.load.image("item_hallaca", "./assets/sprites/item_hallaca.png");
    this.load.image("item_pandejamon", "./assets/sprites/item_pandejamon.png");
    this.load.image("prop_crate", "./assets/sprites/prop_crate.png");
    this.load.image("prop_sandbag", "./assets/sprites/prop_sandbag.png");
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
