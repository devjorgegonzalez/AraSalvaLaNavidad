import Phaser from "phaser";
import { GAME_H, GAME_W } from "../config/dedication";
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
    text: "¡MUAJAJA! ¡Nos robamos TODOS los regalos,\nlas hallacas y el trineo desde Los Roques\nhasta Caracas y La Gran Sabana!",
  },
  {
    speaker: "ARACELIS (ARA)",
    portrait: "portrait_ara",
    color: "#4fc3f7",
    text: "¡Ni lo sueñen, capibaras malvados!\n¡Con mi pistola de agua, ametralladora\ny globos voy a salvar la Navidad!",
  },
  {
    speaker: "ARACELIS (ARA)",
    portrait: "portrait_ara",
    color: "#ffca28",
    text: "¡Primera parada: las Playas Navideñas\nde Los Roques y Margarita! ¡Vamos!",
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
    this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 0x050810, 0.65);

    this.add
      .text(GAME_W / 2, 26, "BRIEFING DE MISIÓN", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "10px",
        color: "#ffca28",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    // Classic Metal Slug Dialog Frame
    this.add
      .rectangle(GAME_W / 2, 126, 356, 114, 0x101826, 0.92)
      .setStrokeStyle(2, 0xcfd8dc);
    this.add
      .rectangle(66, 126, 66, 66, 0x1e2c40)
      .setStrokeStyle(2, 0xffca28);

    this.portraitImg = this.add.image(66, 126, "portrait_capy_king").setDisplaySize(60, 60);

    this.speakerText = this.add.text(110, 84, "", {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: "8px",
      color: "#ff5252",
      stroke: "#000000",
      strokeThickness: 2,
    });

    this.dialogText = this.add.text(110, 106, "", {
      fontFamily: '"Press Start 2P", monospace',
      fontSize: "6px",
      color: "#ffffff",
      lineSpacing: 8,
    });

    const hint = this.add
      .text(GAME_W / 2, 206, "CLIC / ENTER / Z PARA CONTINUAR", {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: "6px",
        color: "#ffd54f",
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: hint, alpha: 0.3, duration: 480, yoyo: true, repeat: -1 });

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
