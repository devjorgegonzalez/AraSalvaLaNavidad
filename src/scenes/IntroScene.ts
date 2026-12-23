import Phaser from "phaser";
import { FONT_ARCADE, FONT_UI, GAME_H, GAME_W } from "../config/dedication";
import { soundEngine } from "../audio/SoundEngine";

interface DialogBeat {
  speaker: string;
  portrait: "portrait_ara" | "portrait_capy_king";
  color: string;
  text: string;
}

const BEATS: DialogBeat[] = [
  {
    speaker: "GRAN REY CAPIBARA",
    portrait: "portrait_capy_king",
    color: "#ff5252",
    text: "¡MUAJAJA! ¡Nos robamos TODOS los regalos, las hallacas y el trineo desde Los Roques hasta Caracas y La Gran Sabana!",
  },
  {
    speaker: "ARACELIS (ARA)",
    portrait: "portrait_ara",
    color: "#4fc3f7",
    text: "¡Ni lo sueñen, capibaras malvados! ¡Con mi pistola de agua, ametralladora y globos voy a salvar la Navidad de Venezuela!",
  },
  {
    speaker: "ARACELIS (ARA)",
    portrait: "portrait_ara",
    color: "#ffca28",
    text: "¡Primera parada: las Playas Navideñas de Los Roques y Margarita! ¡Prepárense para empaparse!",
  },
];

export class IntroScene extends Phaser.Scene {
  private beatIdx = 0;
  private portraitImg!: Phaser.GameObjects.Image;
  private speakerText!: Phaser.GameObjects.Text;
  private dialogText!: Phaser.GameObjects.Text;

  constructor() {
    super("IntroScene");
  }

  create(): void {
    this.beatIdx = 0;
    this.add.image(GAME_W / 2, GAME_H / 2, "bg_title").setDisplaySize(GAME_W, GAME_H);
    this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 0x050812, 0.62);

    this.add
      .text(GAME_W / 2, 136, "BRIEFING DE MISIÓN", {
        fontFamily: FONT_ARCADE,
        fontSize: "48px",
        color: "#ffca28",
        stroke: "#000000",
        strokeThickness: 12,
      })
      .setOrigin(0.5);

    // Full HD 1080p Dialog Box with massive 300x300 crisp portrait
    this.add
      .rectangle(GAME_W / 2, 552, 1640, 448, 0x0d1524, 0.94)
      .setStrokeStyle(6, 0xb0bec5);
    this.add
      .rectangle(336, 552, 312, 312, 0x1a283d)
      .setStrokeStyle(6, 0xffca28);

    this.portraitImg = this.add.image(336, 552, "portrait_capy_king").setDisplaySize(296, 296);

    this.speakerText = this.add.text(548, 396, "", {
      fontFamily: FONT_ARCADE,
      fontSize: "34px",
      color: "#ff5252",
      stroke: "#000000",
      strokeThickness: 8,
    });

    this.dialogText = this.add.text(548, 472, "", {
      fontFamily: FONT_UI,
      fontSize: "40px",
      fontStyle: "bold",
      color: "#ffffff",
      lineSpacing: 20,
      wordWrap: { width: 1152 },
    });

    const hint = this.add
      .text(GAME_W / 2, 928, "CLIC / ENTER / Z PARA CONTINUAR   •   ESC PARA SALTAR", {
        fontFamily: FONT_UI,
        fontSize: "30px",
        fontStyle: "bold",
        color: "#ffd54f",
        stroke: "#000000",
        strokeThickness: 6,
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });

    this.showBeat();

    const advance = () => {
      soundEngine.sfxHit();
      this.beatIdx += 1;
      if (this.beatIdx >= BEATS.length) {
        this.scene.start("RunGunScene", { levelId: 1 });
      } else {
        this.showBeat();
      }
    };

    this.input.on("pointerdown", advance);
    this.input.keyboard?.on("keydown", (ev: KeyboardEvent) => {
      if (["Enter", "Space", "KeyZ", "KeyJ"].includes(ev.code)) {
        advance();
      } else if (ev.code === "Escape") {
        this.scene.start("RunGunScene", { levelId: 1 });
      }
    });
  }

  private showBeat(): void {
    const b = BEATS[this.beatIdx];
    this.portraitImg.setTexture(b.portrait);
    this.speakerText.setText(b.speaker).setColor(b.color);
    this.dialogText.setText(b.text);
  }
}
