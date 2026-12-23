import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const RAW_DIR = path.resolve("raw_assets/generated");
const OUT_DIR = path.resolve("public/assets");

mkdirSync(path.join(OUT_DIR, "bg"), { recursive: true });
mkdirSync(path.join(OUT_DIR, "portraits"), { recursive: true });
mkdirSync(path.join(OUT_DIR, "sprites"), { recursive: true });

/**
 * Clean transparent background and downscale using high-quality lanczos3
 * for crisp, high-definition modern pixel art (zero jagged nearest-neighbor destruction).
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

  // Smooth high-definition lanczos3 downscale with subtle sharpening for crisp modern pixel-art clarity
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

  // Clean subtle alpha fringe while keeping clean anti-aliased silhouettes
  for (let i = 0; i < resized.data.length; i += 4) {
    if (resized.data[i + 3] < 36) {
      resized.data[i + 3] = 0;
    } else if (resized.data[i + 3] > 210) {
      resized.data[i + 3] = 255;
    }
  }

  await sharp(resized.data, {
    raw: { width: resized.info.width, height: resized.info.height, channels: 4 },
  })
    .png({ compressionLevel: 9 })
    .toFile(destPath);

  console.log(`[HD SPRITE] ${destRel} (${targetW}x${targetH})`);
}

async function processOpaque(srcName, destRel, targetW, targetH) {
  const srcPath = path.join(RAW_DIR, srcName);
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

  console.log(`[HD OPAQUE] ${destRel} (${targetW}x${targetH})`);
}

/**
 * Create a high-definition horizontally seamless background by cross-fading the wrap overlap
 * (eliminating both hard vertical seams AND unnatural mirrored twin objects!).
 */
async function processSeamlessBg(srcName, destRel, targetW, targetH) {
  const srcPath = path.join(RAW_DIR, srcName);
  const destPath = path.join(OUT_DIR, destRel);
  if (!existsSync(srcPath)) {
    console.warn(`[MISSING] ${srcName}`);
    return;
  }

  const blendW = 140;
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
        // Smooth cosine cross-fade between right tail [targetW..srcW) and left edge [0..blendW)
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

  console.log(`[HD SEAMLESS BG] ${destRel} (${targetW}x${targetH})`);
}

const jobs = [
  // Full HD-2D 960x540 (16:9) backgrounds
  processOpaque("bg_title.png", "bg/title.png", 960, 540),
  processSeamlessBg("bg_l1_playa.png", "bg/level1.png", 960, 540),
  processSeamlessBg("bg_l2_caracas.png", "bg/level2.png", 960, 540),
  processSeamlessBg("bg_l3_sabana.png", "bg/level3.png", 960, 540),
  processOpaque("bg_victory.png", "bg/victory.png", 960, 540),

  // Crisp HD Portraits (144x144)
  processOpaque("portrait_ara.png", "portraits/ara.png", 144, 144),
  processOpaque("portrait_capy_king.png", "portraits/capy_king.png", 144, 144),

  // Ara HD Sprites (feet aligned to bottom on uniform 116x116 canvas)
  processTransparentSprite("ara_idle.png", "sprites/ara_idle.png", 116, 116, { alignBottom: true }),
  processTransparentSprite("ara_run1.png", "sprites/ara_run1.png", 116, 116, { alignBottom: true }),
  processTransparentSprite("ara_run2.png", "sprites/ara_run2.png", 116, 116, { alignBottom: true }),
  processTransparentSprite("ara_jump.png", "sprites/ara_jump.png", 116, 116, { alignBottom: true }),
  processTransparentSprite("ara_crouch.png", "sprites/ara_crouch.png", 116, 94, { alignBottom: true }),
  processTransparentSprite("ara_aim_up.png", "sprites/ara_aim_up.png", 116, 124, { alignBottom: true }),
  processTransparentSprite("ara_sleigh.png", "sprites/ara_sleigh.png", 176, 126),

  // Enemies HD Sprites
  processTransparentSprite("capy_soldier.png", "sprites/capy_soldier.png", 98, 98, { alignBottom: true }),
  processTransparentSprite("capy_run.png", "sprites/capy_run.png", 98, 98, { alignBottom: true }),
  processTransparentSprite("capy_skate.png", "sprites/capy_skate.png", 104, 104, { alignBottom: true }),
  processTransparentSprite("capy_plane.png", "sprites/capy_plane.png", 146, 100),
  processTransparentSprite("capy_heli.png", "sprites/capy_heli.png", 156, 106),

  // Bosses HD Sprites
  processTransparentSprite("boss1_boat.png", "sprites/boss1_boat.png", 320, 240, { alignBottom: true }),
  processTransparentSprite("boss2_mech.png", "sprites/boss2_mech.png", 336, 256, { alignBottom: true }),
  processTransparentSprite("boss3_blimp.png", "sprites/boss3_blimp.png", 360, 268),

  // Elves & Props HD Sprites
  processTransparentSprite("elf_tied.png", "sprites/elf_tied.png", 82, 82, { alignBottom: true }),
  processTransparentSprite("elf_free.png", "sprites/elf_free.png", 82, 86, { alignBottom: true }),
  processTransparentSprite("item_hallaca.png", "sprites/item_hallaca.png", 60, 46),
  processTransparentSprite("item_pandejamon.png", "sprites/item_pandejamon.png", 64, 46),
  processTransparentSprite("prop_crate.png", "sprites/prop_crate.png", 72, 72, { alignBottom: true }),
  processTransparentSprite("prop_sandbag.png", "sprites/prop_sandbag.png", 98, 54, { alignBottom: true }),
];

await Promise.all(jobs);
console.log("\nAll 28 HD assets processed cleanly into public/assets/!");
