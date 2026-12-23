import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const RAW_DIR = path.resolve("raw_assets/generated");
const OUT_DIR = path.resolve("public/assets");

mkdirSync(path.join(OUT_DIR, "bg"), { recursive: true });
mkdirSync(path.join(OUT_DIR, "portraits"), { recursive: true });
mkdirSync(path.join(OUT_DIR, "sprites"), { recursive: true });

/**
 * Clean semi-transparent alpha fringe for crisp 1-bit pixel art transparency,
 * trim empty margins, and resize with nearest-neighbor.
 */
async function processTransparentSprite(srcName, destRel, targetW, targetH, options = {}) {
  const srcPath = path.join(RAW_DIR, srcName);
  const destPath = path.join(OUT_DIR, destRel);
  if (!existsSync(srcPath)) {
    console.warn(`[MISSING] ${srcName}`);
    return;
  }

  // Ensure RGBA & clean alpha threshold (< 40 -> 0, >= 40 -> 255)
  const { data, info } = await sharp(srcPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Also check if top-left corner pixel is opaque (fallback chroma-key if model returned solid bg)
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
    data[i + 3] = data[i + 3] < 48 ? 0 : 255;
  }

  // Trim transparent bounding box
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

  // Downscale to crisp Neo Geo pixel resolution using nearest neighbor (or lanczos2 then threshold alpha)
  const resized = await sharp(trimmed)
    .resize(targetW, targetH, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
      position: options.alignBottom ? "south" : "centre",
      kernel: sharp.kernel.nearest,
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Final crisp 1-bit alpha pass
  for (let i = 0; i < resized.data.length; i += 4) {
    resized.data[i + 3] = resized.data[i + 3] < 128 ? 0 : 255;
  }

  await sharp(resized.data, {
    raw: { width: resized.info.width, height: resized.info.height, channels: 4 },
  })
    .png({ palette: false, compressionLevel: 9 })
    .toFile(destPath);

  console.log(`[SPRITE] ${destRel} (${targetW}x${targetH})`);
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
      kernel: sharp.kernel.nearest,
    })
    .png({ compressionLevel: 9 })
    .toFile(destPath);

  console.log(`[OPAQUE] ${destRel} (${targetW}x${targetH})`);
}

async function processSeamlessBg(srcName, destRel, halfW, targetH) {
  const srcPath = path.join(RAW_DIR, srcName);
  const destPath = path.join(OUT_DIR, destRel);
  if (!existsSync(srcPath)) {
    console.warn(`[MISSING] ${srcName}`);
    return;
  }

  // Create left half + horizontally mirrored right half so TileSprite loops with zero hard seam!
  const leftBuf = await sharp(srcPath)
    .resize(halfW, targetH, {
      fit: "cover",
      position: "centre",
      kernel: sharp.kernel.nearest,
    })
    .png()
    .toBuffer();

  const rightBuf = await sharp(leftBuf).flop().png().toBuffer();

  await sharp({
    create: {
      width: halfW * 2,
      height: targetH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 1 },
    },
  })
    .composite([
      { input: leftBuf, left: 0, top: 0 },
      { input: rightBuf, left: halfW, top: 0 },
    ])
    .png({ compressionLevel: 9 })
    .toFile(destPath);

  console.log(`[SEAMLESS BG] ${destRel} (${halfW * 2}x${targetH})`);
}

const jobs = [
  // Backgrounds (authentic Neo Geo pixel resolution; seamless mirrored panoramas for scrolling stages)
  processOpaque("bg_title.png", "bg/title.png", 400, 240),
  processSeamlessBg("bg_l1_playa.png", "bg/level1.png", 426, 240),
  processSeamlessBg("bg_l2_caracas.png", "bg/level2.png", 426, 240),
  processSeamlessBg("bg_l3_sabana.png", "bg/level3.png", 426, 240),
  processOpaque("bg_victory.png", "bg/victory.png", 400, 240),

  // Portraits
  processOpaque("portrait_ara.png", "portraits/ara.png", 48, 48),
  processOpaque("portrait_capy_king.png", "portraits/capy_king.png", 48, 48),

  // Ara sprites (feet aligned to bottom on uniform 52x52 canvas!)
  processTransparentSprite("ara_idle.png", "sprites/ara_idle.png", 52, 52, { alignBottom: true }),
  processTransparentSprite("ara_run1.png", "sprites/ara_run1.png", 52, 52, { alignBottom: true }),
  processTransparentSprite("ara_run2.png", "sprites/ara_run2.png", 52, 52, { alignBottom: true }),
  processTransparentSprite("ara_jump.png", "sprites/ara_jump.png", 52, 52, { alignBottom: true }),
  processTransparentSprite("ara_crouch.png", "sprites/ara_crouch.png", 52, 42, { alignBottom: true }),
  processTransparentSprite("ara_aim_up.png", "sprites/ara_aim_up.png", 52, 56, { alignBottom: true }),
  processTransparentSprite("ara_sleigh.png", "sprites/ara_sleigh.png", 76, 54),

  // Enemies
  processTransparentSprite("capy_soldier.png", "sprites/capy_soldier.png", 44, 44, { alignBottom: true }),
  processTransparentSprite("capy_run.png", "sprites/capy_run.png", 44, 44, { alignBottom: true }),
  processTransparentSprite("capy_skate.png", "sprites/capy_skate.png", 46, 46, { alignBottom: true }),
  processTransparentSprite("capy_plane.png", "sprites/capy_plane.png", 64, 44),
  processTransparentSprite("capy_heli.png", "sprites/capy_heli.png", 68, 46),

  // Bosses
  processTransparentSprite("boss1_boat.png", "sprites/boss1_boat.png", 148, 112, { alignBottom: true }),
  processTransparentSprite("boss2_mech.png", "sprites/boss2_mech.png", 156, 120, { alignBottom: true }),
  processTransparentSprite("boss3_blimp.png", "sprites/boss3_blimp.png", 168, 126),

  // Elves & Props
  processTransparentSprite("elf_tied.png", "sprites/elf_tied.png", 36, 36, { alignBottom: true }),
  processTransparentSprite("elf_free.png", "sprites/elf_free.png", 36, 38, { alignBottom: true }),
  processTransparentSprite("item_hallaca.png", "sprites/item_hallaca.png", 26, 20),
  processTransparentSprite("item_pandejamon.png", "sprites/item_pandejamon.png", 28, 20),
  processTransparentSprite("prop_crate.png", "sprites/prop_crate.png", 32, 32, { alignBottom: true }),
  processTransparentSprite("prop_sandbag.png", "sprites/prop_sandbag.png", 44, 24, { alignBottom: true }),
];

await Promise.all(jobs);
console.log("\nAll assets processed cleanly into public/assets/!");
