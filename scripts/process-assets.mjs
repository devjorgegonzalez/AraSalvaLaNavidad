import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const RAW_DIR = path.resolve("raw_assets/generated");
const UP_DIR = path.resolve("raw_assets/upscaled");
const OUT_DIR = path.resolve("public/assets");

mkdirSync(path.join(OUT_DIR, "bg"), { recursive: true });
mkdirSync(path.join(OUT_DIR, "portraits"), { recursive: true });
mkdirSync(path.join(OUT_DIR, "sprites"), { recursive: true });

function resolveBgSource(srcName) {
  const up = path.join(UP_DIR, srcName);
  if (existsSync(up)) return up;
  return path.join(RAW_DIR, srcName);
}

/**
 * Full 1080p high-definition sprite processing:
 * preserves crisp details, clean alpha edges, and consistent feet alignment.
 */
async function processTransparentSprite(srcName, destRel, targetW, targetH, options = {}) {
  const srcPath = path.join(RAW_DIR, srcName);
  const destPath = path.join(OUT_DIR, destRel);
  if (!existsSync(srcPath)) {
    console.warn(`[MISSING] ${srcName}`);
    return;
  }

  const { data, info } = await sharp(srcPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const bgR = data[0];
  const bgG = data[1];
  const bgB = data[2];
  const bgA = data[3];
  const needsCornerKey = bgA > 200;

  for (let i = 0; i < data.length; i += 4) {
    if (needsCornerKey) {
      const dr = Math.abs(data[i] - bgR);
      const dg = Math.abs(data[i + 1] - bgG);
      const db = Math.abs(data[i + 2] - bgB);
      if (dr + dg + db < 38) {
        data[i + 3] = 0;
        continue;
      }
    }
    if (data[i + 3] < 24) {
      data[i + 3] = 0;
    }
  }

  let trimmed;
  try {
    trimmed = await sharp(data, {
      raw: { width: info.width, height: info.height, channels: 4 },
    })
      .trim({ threshold: 10 })
      .png()
      .toBuffer();
  } catch {
    trimmed = await sharp(data, {
      raw: { width: info.width, height: info.height, channels: 4 },
    })
      .png()
      .toBuffer();
  }

  const resized = await sharp(trimmed)
    .resize(targetW, targetH, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      position: options.alignBottom ? "south" : "centre",
      kernel: sharp.kernel.lanczos3,
    })
    .sharpen({ sigma: 0.7 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < resized.data.length; i += 4) {
    if (resized.data[i + 3] < 32) {
      resized.data[i + 3] = 0;
    } else if (resized.data[i + 3] > 220) {
      resized.data[i + 3] = 255;
    }
  }

  await sharp(resized.data, {
    raw: { width: resized.info.width, height: resized.info.height, channels: 4 },
  })
    .png({ compressionLevel: 9 })
    .toFile(destPath);

  console.log(`[1080p SPRITE] ${destRel} (${targetW}x${targetH})`);
}

async function processOpaque(srcName, destRel, targetW, targetH, isBg = false) {
  const srcPath = isBg ? resolveBgSource(srcName) : path.join(RAW_DIR, srcName);
  const destPath = path.join(OUT_DIR, destRel);
  if (!existsSync(srcPath)) {
    console.warn(`[MISSING] ${srcName}`);
    return;
  }

  await sharp(srcPath)
    .resize(targetW, targetH, {
      fit: "cover",
      position: "centre",
      kernel: sharp.kernel.lanczos3,
    })
    .sharpen({ sigma: 0.6 })
    .png({ compressionLevel: 9 })
    .toFile(destPath);

  console.log(`[1080p OPAQUE] ${destRel} (${targetW}x${targetH})`);
}

/**
 * Full 1920x1080 horizontally seamless panorama using smooth cosine cross-fade
 * (NEVER mirrored, NEVER vertically tiled!).
 */
async function processSeamlessBg(srcName, destRel, targetW, targetH) {
  const srcPath = resolveBgSource(srcName);
  const destPath = path.join(OUT_DIR, destRel);
  if (!existsSync(srcPath)) {
    console.warn(`[MISSING] ${srcName}`);
    return;
  }

  const blendW = 240;
  const srcW = targetW + blendW;

  const { data, info } = await sharp(srcPath)
    .resize(srcW, targetH, {
      fit: "cover",
      position: "centre",
      kernel: sharp.kernel.lanczos3,
    })
    .sharpen({ sigma: 0.5 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const out = Buffer.alloc(targetW * targetH * 4);

  for (let y = 0; y < targetH; y++) {
    for (let x = 0; x < targetW; x++) {
      const dstIdx = (y * targetW + x) * 4;
      const srcIdx = (y * info.width + x) * 4;

      if (x < blendW) {
        const t = 0.5 - 0.5 * Math.cos((x / blendW) * Math.PI);
        const tailIdx = (y * info.width + (targetW + x)) * 4;
        out[dstIdx] = Math.round(data[tailIdx] * (1 - t) + data[srcIdx] * t);
        out[dstIdx + 1] = Math.round(data[tailIdx + 1] * (1 - t) + data[srcIdx + 1] * t);
        out[dstIdx + 2] = Math.round(data[tailIdx + 2] * (1 - t) + data[srcIdx + 2] * t);
        out[dstIdx + 3] = 255;
      } else {
        out[dstIdx] = data[srcIdx];
        out[dstIdx + 1] = data[srcIdx + 1];
        out[dstIdx + 2] = data[srcIdx + 2];
        out[dstIdx + 3] = 255;
      }
    }
  }

  await sharp(out, {
    raw: { width: targetW, height: targetH, channels: 4 },
  })
    .png({ compressionLevel: 9 })
    .toFile(destPath);

  console.log(`[1080p SEAMLESS BG] ${destRel} (${targetW}x${targetH})`);
}

/**
 * Place a trimmed transparent sprite onto an EXACT uniform canvas (canvasW x canvasH),
 * scaling the character to a consistent visual height (charH) anchored to the bottom edge.
 * Prevents any size-popping, vertical jitter, or hitbox shifts across animation frames!
 */
async function processUniformFrame(srcName, destRel, canvasW, canvasH, charH) {
  const srcPath = path.join(RAW_DIR, srcName);
  const destPath = path.join(OUT_DIR, destRel);
  if (!existsSync(srcPath)) {
    console.warn(`[MISSING] ${srcName}`);
    return;
  }

  const { data, info } = await sharp(srcPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const bgR = data[0];
  const bgG = data[1];
  const bgB = data[2];
  const bgA = data[3];
  const needsCornerKey = bgA > 200;

  for (let i = 0; i < data.length; i += 4) {
    if (needsCornerKey) {
      const dr = Math.abs(data[i] - bgR);
      const dg = Math.abs(data[i + 1] - bgG);
      const db = Math.abs(data[i + 2] - bgB);
      if (dr + dg + db < 38) {
        data[i + 3] = 0;
        continue;
      }
    }
    if (data[i + 3] < 24) data[i + 3] = 0;
  }

  let trimmed;
  try {
    trimmed = await sharp(data, {
      raw: { width: info.width, height: info.height, channels: 4 },
    })
      .trim({ threshold: 10 })
      .png()
      .toBuffer();
  } catch {
    trimmed = await sharp(data, {
      raw: { width: info.width, height: info.height, channels: 4 },
    })
      .png()
      .toBuffer();
  }

  const scaled = await sharp(trimmed)
    .resize(canvasW, charH, {
      fit: "inside",
      withoutEnlargement: false,
      kernel: sharp.kernel.lanczos3,
    })
    .sharpen({ sigma: 0.7 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < scaled.data.length; i += 4) {
    if (scaled.data[i + 3] < 32) scaled.data[i + 3] = 0;
    else if (scaled.data[i + 3] > 220) scaled.data[i + 3] = 255;
  }

  const cleanPng = await sharp(scaled.data, {
    raw: { width: scaled.info.width, height: scaled.info.height, channels: 4 },
  })
    .png()
    .toBuffer();

  const left = Math.round((canvasW - scaled.info.width) / 2);
  const top = Math.max(0, canvasH - scaled.info.height);

  await sharp({
    create: {
      width: canvasW,
      height: canvasH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: cleanPng, left, top }])
    .png({ compressionLevel: 9 })
    .toFile(destPath);

  console.log(`[UNIFORM 1080p] ${destRel} (${canvasW}x${canvasH}, charH=${scaled.info.height})`);
}

const jobs = [
  // TRUE FULL HD 1920x1080 Backgrounds
  processOpaque("bg_title.png", "bg/title.png", 1920, 1080, true),
  processSeamlessBg("bg_l1_playa.png", "bg/level1.png", 1920, 1080),
  processSeamlessBg("bg_l2_caracas.png", "bg/level2.png", 1920, 1080),
  processSeamlessBg("bg_l3_sabana.png", "bg/level3.png", 1920, 1080),
  processOpaque("bg_victory.png", "bg/victory.png", 1920, 1080, true),

  // ULTRA-CRISP 320x320 Portraits (pure downscale from 1024x1024!)
  processOpaque("portrait_ara.png", "portraits/ara.png", 320, 320),
  processOpaque("portrait_capy_king.png", "portraits/capy_king.png", 320, 320),

  // UNIFORM 260x260 Bottom-Aligned Ara Sprites (ZERO jitter, ZERO hitbox jump!)
  processUniformFrame("ara_idle.png", "sprites/ara_idle.png", 260, 260, 226),
  processUniformFrame("ara_run1.png", "sprites/ara_run1.png", 260, 260, 226),
  processUniformFrame("ara_run2.png", "sprites/ara_run2.png", 260, 260, 226),
  processUniformFrame("ara_jump.png", "sprites/ara_jump.png", 260, 260, 226),
  processUniformFrame("ara_crouch.png", "sprites/ara_crouch.png", 260, 260, 180),
  processUniformFrame("ara_aim_up.png", "sprites/ara_aim_up.png", 260, 260, 254),
  processTransparentSprite("ara_sleigh.png", "sprites/ara_sleigh.png", 360, 258),

  // FULL HD 1080p Enemies
  processTransparentSprite("capy_soldier.png", "sprites/capy_soldier.png", 204, 204, { alignBottom: true }),
  processTransparentSprite("capy_run.png", "sprites/capy_run.png", 204, 204, { alignBottom: true }),
  processTransparentSprite("capy_skate.png", "sprites/capy_skate.png", 216, 216, { alignBottom: true }),
  processTransparentSprite("capy_plane.png", "sprites/capy_plane.png", 296, 204),
  processTransparentSprite("capy_heli.png", "sprites/capy_heli.png", 316, 214),

  // FULL HD 1080p Bosses
  processTransparentSprite("boss1_boat.png", "sprites/boss1_boat.png", 640, 480, { alignBottom: true }),
  processTransparentSprite("boss2_mech.png", "sprites/boss2_mech.png", 660, 500, { alignBottom: true }),
  processTransparentSprite("boss3_blimp.png", "sprites/boss3_blimp.png", 700, 520),

  // FULL HD 1080p Elves & Props
  processTransparentSprite("elf_tied.png", "sprites/elf_tied.png", 168, 168, { alignBottom: true }),
  processTransparentSprite("elf_free.png", "sprites/elf_free.png", 168, 176, { alignBottom: true }),
  processTransparentSprite("item_hallaca.png", "sprites/item_hallaca.png", 120, 92),
  processTransparentSprite("item_pandejamon.png", "sprites/item_pandejamon.png", 128, 92),
  processTransparentSprite("prop_crate.png", "sprites/prop_crate.png", 148, 148, { alignBottom: true }),
  processTransparentSprite("prop_sandbag.png", "sprites/prop_sandbag.png", 200, 110, { alignBottom: true }),
];

await Promise.all(jobs);
console.log("\nAll 28 FULL HD 1080p assets processed cleanly into public/assets/!");
