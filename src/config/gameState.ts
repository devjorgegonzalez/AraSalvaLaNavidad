export type WeaponType = "pistol" | "machinegun" | "launcher";

export interface HighScoreEntry {
  name: string;
  score: number;
  level: number;
  date: string;
}

const STORAGE_KEY = "ara_salvando_navidad_highscores_v1";

export class GameState {
  score = 0;
  lives = 3;
  hearts = 5;
  maxHearts = 5;
  credits = 3;
  weapon: WeaponType = "pistol";
  ammo = 0; // 0 = infinite for pistol
  balloons = 8; // quick water balloon grenades (or mega-gifts in level 3)
  sleighPower = 1; // 1, 2, or 3 gift streams in Level 3
  currentLevel: 1 | 2 | 3 = 1;
  levelHallacas = 0;
  levelElves = 0;
  levelDeaths = 0;
  totalHallacas = 0;
  totalElves = 0;

  resetCampaign(startLevel: 1 | 2 | 3 = 1): void {
    this.score = 0;
    this.lives = 3;
    this.hearts = this.maxHearts;
    this.credits = 3;
    this.weapon = "pistol";
    this.ammo = 0;
    this.balloons = 8;
    this.sleighPower = 1;
    this.currentLevel = startLevel;
    this.resetLevelStats();
    this.totalHallacas = 0;
    this.totalElves = 0;
  }

  resetLevelStats(): void {
    this.levelHallacas = 0;
    this.levelElves = 0;
    this.levelDeaths = 0;
  }

  continueGame(): boolean {
    if (this.credits <= 0) return false;
    this.credits -= 1;
    this.lives = 3;
    this.hearts = this.maxHearts;
    this.balloons = Math.max(this.balloons, 6);
    this.score = Math.floor(this.score * 0.5);
    return true;
  }

  addScore(pts: number): void {
    this.score += pts;
  }

  giveWeapon(type: WeaponType): void {
    if (type === "machinegun") {
      this.weapon = "machinegun";
      this.ammo = Math.min(250, (this.weapon === "machinegun" ? this.ammo : 0) + 120);
    } else if (type === "launcher") {
      this.weapon = "launcher";
      this.ammo = Math.min(60, (this.weapon === "launcher" ? this.ammo : 0) + 25);
    } else {
      this.weapon = "pistol";
      this.ammo = 0;
    }
  }

  consumeAmmo(): void {
    if (this.weapon === "pistol") return;
    this.ammo -= 1;
    if (this.ammo <= 0) {
      this.weapon = "pistol";
      this.ammo = 0;
    }
  }

  heal(amount: number): void {
    this.hearts = Math.min(this.maxHearts, this.hearts + amount);
  }

  takeDamage(amount = 1): "damaged" | "lost_life" | "game_over" {
    this.hearts -= amount;
    if (this.hearts > 0) return "damaged";
    this.lives -= 1;
    this.levelDeaths += 1;
    if (this.lives > 0) {
      this.hearts = this.maxHearts;
      this.weapon = "pistol";
      this.ammo = 0;
      this.balloons = Math.max(this.balloons, 5);
      return "lost_life";
    }
    this.hearts = 0;
    return "game_over";
  }

  getHighScores(): HighScoreEntry[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return this.defaultScores();
      const parsed = JSON.parse(raw) as HighScoreEntry[];
      if (!Array.isArray(parsed) || parsed.length === 0) return this.defaultScores();
      return parsed.slice(0, 5);
    } catch {
      return this.defaultScores();
    }
  }

  saveHighScore(name = "ARA"): HighScoreEntry[] {
    const list = this.getHighScores();
    const today = new Date().toISOString().slice(0, 10);
    list.push({ name, score: this.score, level: this.currentLevel, date: today });
    list.sort((a, b) => b.score - a.score);
    const trimmed = list.slice(0, 5);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore storage errors
    }
    return trimmed;
  }

  private defaultScores(): HighScoreEntry[] {
    return [
      { name: "ARA", score: 25000, level: 3, date: "2026-12-24" },
      { name: "SNK", score: 15000, level: 2, date: "2026-12-24" },
      { name: "CCS", score: 8500, level: 1, date: "2026-12-24" },
    ];
  }
}

export const gameState = new GameState();
