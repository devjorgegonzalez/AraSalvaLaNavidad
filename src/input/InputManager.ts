import Phaser from "phaser";

export interface ControlState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire: boolean;
  fireJustPressed: boolean;
  jump: boolean;
  jumpJustPressed: boolean;
  bomb: boolean;
  bombJustPressed: boolean;
  pauseJustPressed: boolean;
}

interface VirtualState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire: boolean;
  jump: boolean;
  bomb: boolean;
}

const virtual: VirtualState = {
  left: false,
  right: false,
  up: false,
  down: false,
  fire: false,
  jump: false,
  bomb: false,
};

let domWired = false;

export function wireTouchControls(onToggleMute: () => boolean): void {
  if (domWired) return;
  domWired = true;

  const touchEl = document.getElementById("touch-controls");
  const touchToggle = document.getElementById("btn-touch-toggle");
  const muteBtn = document.getElementById("btn-mute");

  const isTouchDevice =
    "ontouchstart" in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 860;
  if (isTouchDevice && touchEl) {
    touchEl.classList.add("active");
  }

  touchToggle?.addEventListener("click", () => {
    touchEl?.classList.toggle("active");
  });

  muteBtn?.addEventListener("click", () => {
    const muted = onToggleMute();
    muteBtn.textContent = muted ? "🔇 MUTE" : "🔊 SFX";
  });

  const bindBtn = (id: string, key: keyof VirtualState) => {
    const el = document.getElementById(id);
    if (!el) return;
    const down = (e: Event) => {
      e.preventDefault();
      virtual[key] = true;
      el.classList.add("pressed");
    };
    const up = (e: Event) => {
      e.preventDefault();
      virtual[key] = false;
      el.classList.remove("pressed");
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", up);
  };

  bindBtn("btn-left", "left");
  bindBtn("btn-right", "right");
  bindBtn("btn-up", "up");
  bindBtn("btn-down", "down");
  bindBtn("btn-fire", "fire");
  bindBtn("btn-jump", "jump");
  bindBtn("btn-bomb", "bomb");
}

export class InputManager {
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private prevFire = false;
  private prevJump = false;
  private prevBomb = false;
  private prevPause = false;

  constructor(scene: Phaser.Scene) {
    const kb = scene.input.keyboard;
    if (kb) {
      this.keys = {
        left: kb.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
        right: kb.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
        up: kb.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        down: kb.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
        a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
        w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        z: kb.addKey(Phaser.Input.Keyboard.KeyCodes.Z),
        j: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J),
        x: kb.addKey(Phaser.Input.Keyboard.KeyCodes.X),
        k: kb.addKey(Phaser.Input.Keyboard.KeyCodes.K),
        space: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        c: kb.addKey(Phaser.Input.Keyboard.KeyCodes.C),
        l: kb.addKey(Phaser.Input.Keyboard.KeyCodes.L),
        shift: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
        p: kb.addKey(Phaser.Input.Keyboard.KeyCodes.P),
        esc: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      };
    }
  }

  poll(): ControlState {
    // Poll HTML5 Gamepad if connected
    let gpLeft = false;
    let gpRight = false;
    let gpUp = false;
    let gpDown = false;
    let gpFire = false;
    let gpJump = false;
    let gpBomb = false;
    let gpPause = false;

    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      const axX = pad.axes[0] ?? 0;
      const axY = pad.axes[1] ?? 0;
      gpLeft = axX < -0.35 || Boolean(pad.buttons[14]?.pressed);
      gpRight = axX > 0.35 || Boolean(pad.buttons[15]?.pressed);
      gpUp = axY < -0.35 || Boolean(pad.buttons[12]?.pressed);
      gpDown = axY > 0.35 || Boolean(pad.buttons[13]?.pressed);
      gpFire = Boolean(pad.buttons[2]?.pressed || pad.buttons[0]?.pressed);
      gpJump = Boolean(pad.buttons[1]?.pressed || pad.buttons[0]?.pressed);
      gpBomb = Boolean(pad.buttons[3]?.pressed || pad.buttons[5]?.pressed);
      gpPause = Boolean(pad.buttons[9]?.pressed);
    }

    const left = Boolean(this.keys.left?.isDown || this.keys.a?.isDown || virtual.left || gpLeft);
    const right = Boolean(this.keys.right?.isDown || this.keys.d?.isDown || virtual.right || gpRight);
    const up = Boolean(this.keys.up?.isDown || this.keys.w?.isDown || virtual.up || gpUp);
    const down = Boolean(this.keys.down?.isDown || this.keys.s?.isDown || virtual.down || gpDown);

    const fire = Boolean(this.keys.z?.isDown || this.keys.j?.isDown || virtual.fire || gpFire);
    const jump = Boolean(
      this.keys.x?.isDown || this.keys.k?.isDown || this.keys.space?.isDown || virtual.jump || gpJump
    );
    const bomb = Boolean(
      this.keys.c?.isDown || this.keys.l?.isDown || this.keys.shift?.isDown || virtual.bomb || gpBomb
    );
    const pause = Boolean(this.keys.p?.isDown || this.keys.esc?.isDown || gpPause);

    const state: ControlState = {
      left,
      right,
      up,
      down,
      fire,
      fireJustPressed: fire && !this.prevFire,
      jump,
      jumpJustPressed: jump && !this.prevJump,
      bomb,
      bombJustPressed: bomb && !this.prevBomb,
      pauseJustPressed: pause && !this.prevPause,
    };

    this.prevFire = fire;
    this.prevJump = jump;
    this.prevBomb = bomb;
    this.prevPause = pause;
    return state;
  }
}
