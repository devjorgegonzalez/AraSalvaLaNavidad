export const GAME_W = 1920;
export const GAME_H = 1080;

export const ASSET_VERSION = "1080p_v3";

export const FONT_ARCADE = '"Press Start 2P", monospace';
export const FONT_UI = '"Chakra Petch", sans-serif';

export const DEDICATION = {
  title: "¡FELIZ NAVIDAD, ARACELIS!",
  subtitle: "SALVASTE LA NAVIDAD EN TODA VENEZUELA",
  message:
    "Desde las playas de Los Roques hasta la Cruz del Ávila y el Salto Ángel,\nningún capibara malvado pudo contra ti.\n¡Que tengas una Navidad llena de alegría, hallacas y momentos inolvidables!",
  signature: "Con mucho cariño — Misión Cumplida, Ara",
};

export interface LevelMeta {
  id: 1 | 2 | 3;
  code: string;
  name: string;
  location: string;
  shortLocation: string;
  bossName: string;
  mode: "rungun" | "sleigh";
  bgKey: string;
  lengthPx: number;
  groundY: number;
  theme: "level1" | "level2" | "level3";
}

export const LEVELS: LevelMeta[] = [
  {
    id: 1,
    code: "NIVEL 1",
    name: "PLAYAS NAVIDEÑAS",
    location: "LOS ROQUES / MARGARITA",
    shortLocation: "LOS ROQUES",
    bossName: "CAPITÁN CAPIBARA",
    mode: "rungun",
    bgKey: "bg_level1",
    lengthPx: 10200,
    groundY: 924,
    theme: "level1",
  },
  {
    id: 2,
    code: "NIVEL 2",
    name: "EL ÁVILA ILUMINADO",
    location: "CARACAS DE NOCHE",
    shortLocation: "CARACAS • ÁVILA",
    bossName: "MECH-CHIGÜIRE",
    mode: "rungun",
    bgKey: "bg_level2",
    lengthPx: 11000,
    groundY: 924,
    theme: "level2",
  },
  {
    id: 3,
    code: "NIVEL 3",
    name: "CIELOS EN TRINEO",
    location: "LA GRAN SABANA • SALTO ÁNGEL",
    shortLocation: "LA GRAN SABANA",
    bossName: "GRAN REY CAPIBARA",
    mode: "sleigh",
    bgKey: "bg_level3",
    lengthPx: 0,
    groundY: 1000,
    theme: "level3",
  },
];
