import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

// Load .env locally without external deps
const envPath = path.resolve(".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m && !process.env[m[1].trim()]) {
      process.env[m[1].trim()] = m[2].trim();
    }
  }
}

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error("Missing GEMINI_API_KEY in .env or environment.");
  process.exit(1);
}

const RAW_DIR = path.resolve("raw_assets/generated");
mkdirSync(RAW_DIR, { recursive: true });

const refAraPhoto = readFileSync(path.resolve("raw_assets/refs/ara_photo.jpg")).toString("base64");
const refMslug = readFileSync(path.resolve("raw_assets/refs/mslug_ref.jpg")).toString("base64");
const refAraSheet = readFileSync(path.resolve("raw_assets/refs/ara_sheet_v2.jpg")).toString("base64");

const STYLE_CORE = `AUTHENTIC 1996 SNK / NAZCA NEO GEO METAL SLUG PIXEL ART (304x224 arcade resolution feel). Chunky crisp hand-placed pixels, rich gritty retro pixel shading and dithering, bold dark pixel outlines on foreground characters/vehicles, zero blur, zero anti-aliasing, zero smooth vector look, zero text or letters unless explicitly requested.`;

const ARA_LOCK = `Match the EXACT compact, stocky ~2.5-head-tall Metal Slug Fio-style character design of Ara from the character reference sheet (Image 3) and face likeness from Image 1: warm tan skin, big black-rimmed glasses, long dark hair with subtle burgundy/reddish tint and wispy bangs peeking under a red-and-white Santa hat, red tactical Santa jacket with white fur trim, brown backpack, khaki tactical shorts with knee pads, chunky red-and-white combat boots.`;

const ASSETS = [
  // === BACKGROUNDS & PORTRAITS ===
  {
    name: "bg_title.png",
    aspect: "16:9",
    transparent: false,
    refs: ["mslug", "araSheet"],
    prompt: `${STYLE_CORE} Dramatic festive Venezuelan Christmas arcade title-screen backdrop (NO TEXT, NO LOGO, NO HUD). Wide scenic view of Caracas & El Ávila mountain at twilight with the glowing bright white Cruz del Ávila cross shining on the mountain peak, festive fireworks bursting in the starry night sky, palm trees wrapped in colorful Christmas lights in the lower corners, and empty starry sky in the upper center for a title logo.`,
  },
  {
    name: "bg_l1_playa.png",
    aspect: "16:9",
    transparent: false,
    refs: ["mslug"],
    prompt: `${STYLE_CORE} Pure 2D side-scrolling game parallax background ONLY (NO characters, NO enemies, NO HUD, NO text, NO foreground ground tiles). Venezuelan tropical beach "Los Roques / Margarita Navideña": bright tropical sky with chunky pixel clouds, misty Caribbean islands in the distance, turquoise ocean with gentle pixel waves, sandy beach lined with palm trees wrapped in colorful Christmas lights, and colorful weathered wooden Venezuelan fishing boats (peñeros) resting near the shore. Seamless horizontal composition.`,
  },
  {
    name: "bg_l2_caracas.png",
    aspect: "16:9",
    transparent: false,
    refs: ["mslug"],
    prompt: `${STYLE_CORE} Pure 2D side-scrolling game parallax background ONLY (NO characters, NO enemies, NO HUD, NO text, NO foreground asphalt road). Atmospheric Christmas night in Caracas, Venezuela: starry deep indigo sky, the massive towering dark-green El Ávila mountain range across the horizon with the iconic bright glowing white Cruz del Ávila illuminated on the peak, layered weathered Caracas buildings and hillside houses with warm lit windows and festive Christmas garlands. Seamless horizontal composition.`,
  },
  {
    name: "bg_l3_sabana.png",
    aspect: "16:9",
    transparent: false,
    refs: ["mslug"],
    prompt: `${STYLE_CORE} Pure 2D side-scrolling aerial shoot-em-up background ONLY (NO planes, NO helicopters, NO sleigh, NO characters, NO HUD, NO text). Breathtaking Venezuelan Gran Sabana at golden-amber Christmas sunset: towering weathered flat-topped tepuy cliffs (Auyán-tepui) with the majestic misty Angel Falls (Salto Ángel) waterfall cascading down into dense jungle canopy and drifting golden clouds below. Authentic 1996 Neo Geo painterly pixel art depth.`,
  },
  {
    name: "bg_victory.png",
    aspect: "16:9",
    transparent: false,
    refs: ["araPhoto", "mslug", "araSheet"],
    prompt: `${STYLE_CORE} Joyful 1996 Neo Geo Metal Slug ending illustration (NO TEXT, NO HUD). ${ARA_LOCK} Ara stands triumphantly waving and smiling brightly on a festive hilltop overlooking illuminated Caracas and the glowing Cruz del Ávila with colorful Christmas fireworks exploding in the starry sky, surrounded by cheerful rescued Santa elves and piles of saved Christmas gifts and hallacas.`,
  },
  {
    name: "portrait_ara.png",
    aspect: "1:1",
    transparent: false,
    refs: ["araPhoto", "mslug", "araSheet"],
    prompt: `${STYLE_CORE} Authentic 1996 Neo Geo SNK Metal Slug character-select bust portrait ONLY (NO text, NO letters, NO numbers). Close-up portrait of Ara closely resembling Image 1's face and smile: warm tan skin, big black-rimmed glasses, long dark-reddish hair with wispy bangs, wearing her red-and-white Santa hat and tactical red Santa jacket with fur collar, smiling confidently against a dark steel-teal Metal Slug portrait grid background.`,
  },
  {
    name: "portrait_capy_king.png",
    aspect: "1:1",
    transparent: false,
    refs: ["mslug", "araSheet"],
    prompt: `${STYLE_CORE} Authentic 1996 Neo Geo SNK Metal Slug villain boss bust portrait ONLY (NO text, NO letters). Evil Capybara King: a chubby menacing capybara wearing a crooked gold crown, dark black sunglasses, a red fur-trimmed royal villain cape, smirking evilly against a dark olive-red steel portrait grid background.`,
  },

  // === ARA TRANSPARENT SPRITES (FACING RIGHT) ===
  {
    name: "ara_idle.png",
    aspect: "1:1",
    transparent: true,
    refs: ["araPhoto", "mslug", "araSheet"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D game sprite on a completely transparent background (NO floor, NO shadow, NO text, NO border). ${ARA_LOCK} Side-view profile facing RIGHT, standing in ready arcade combat stance holding a chunky blue-and-steel Metal Slug water pistol aimed horizontally to the right. Full body head-to-boots centered cleanly.`,
  },
  {
    name: "ara_run1.png",
    aspect: "1:1",
    transparent: true,
    refs: ["araPhoto", "mslug", "araSheet"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D game sprite on a completely transparent background (NO floor, NO shadow, NO text, NO border). ${ARA_LOCK} Side-view profile facing RIGHT, dynamic mid-run stride frame 1 (front leg stretched forward, back leg kicked back, hair flowing back) firing a chunky steel-and-blue Metal Slug water rifle horizontally to the right. Full body head-to-boots.`,
  },
  {
    name: "ara_run2.png",
    aspect: "1:1",
    transparent: true,
    refs: ["araPhoto", "mslug", "araSheet"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D game sprite on a completely transparent background (NO floor, NO shadow, NO text, NO border). ${ARA_LOCK} Side-view profile facing RIGHT, dynamic mid-run stride frame 2 (legs passing/crossed underneath body, bouncy arcade run pose, hair flowing) holding a chunky steel-and-blue Metal Slug water rifle aimed right. Full body head-to-boots.`,
  },
  {
    name: "ara_jump.png",
    aspect: "1:1",
    transparent: true,
    refs: ["araPhoto", "mslug", "araSheet"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D game sprite on a completely transparent background (NO floor, NO shadow, NO text, NO border). ${ARA_LOCK} Side-view profile facing RIGHT, energetic Metal Slug mid-air jump pose (knees tucked slightly, boots off ground, long hair streaming) holding her chunky water gun aimed right. Full body head-to-boots.`,
  },
  {
    name: "ara_crouch.png",
    aspect: "1:1",
    transparent: true,
    refs: ["araPhoto", "mslug", "araSheet"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D game sprite on a completely transparent background (NO floor, NO shadow, NO text, NO border). ${ARA_LOCK} Side-view profile facing RIGHT, low kneeling/crouching Metal Slug combat pose aiming a chunky water gun horizontally to the right. Full body head-to-boots.`,
  },
  {
    name: "ara_aim_up.png",
    aspect: "1:1",
    transparent: true,
    refs: ["araPhoto", "mslug", "araSheet"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D game sprite on a completely transparent background (NO floor, NO shadow, NO text, NO border). ${ARA_LOCK} Side-view profile facing RIGHT, standing firmly and looking UP while pointing her chunky water gun straight UP vertically toward the sky (90 degrees up). Full body head-to-boots.`,
  },
  {
    name: "ara_sleigh.png",
    aspect: "4:3",
    transparent: true,
    refs: ["araPhoto", "mslug", "araSheet"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D side-view vehicle sprite on a completely transparent background (NO sky, NO background, NO fire trail extending off edge, NO text). ${ARA_LOCK} Ara sitting joyfully inside a chunky, heavily-riveted Metal Slug style red-and-gold mechanical Rocket Santa Sleigh facing RIGHT, with a big stuffed brown sack of Christmas gifts in the back, a sleek jet thruster nozzle on the rear, and a chunky Vulcan gift-launcher cannon mounted on the front nose.`,
  },

  // === ENEMIES TRANSPARENT SPRITES (FACING LEFT) ===
  {
    name: "capy_soldier.png",
    aspect: "1:1",
    transparent: true,
    refs: ["mslug", "araSheet"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D game sprite on a completely transparent background (NO floor, NO shadow, NO text). Compact stocky Metal Slug style Evil Capybara Rebel Soldier facing LEFT: chubby brown capybara standing upright on two legs wearing an olive-green military helmet, cool black sunglasses, olive tactical ammo vest, aiming a comical chunky snowball/water rifle to the LEFT.`,
  },
  {
    name: "capy_run.png",
    aspect: "1:1",
    transparent: true,
    refs: ["mslug", "araSheet"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D game sprite on a completely transparent background (NO floor, NO shadow, NO text). Compact stocky Metal Slug style Evil Capybara Rebel Soldier facing LEFT in an energetic running/charging stride, wearing olive military helmet, black sunglasses, ammo pack, carrying a comical chunky blaster aimed LEFT.`,
  },
  {
    name: "capy_skate.png",
    aspect: "1:1",
    transparent: true,
    refs: ["mslug", "araSheet"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D game sprite on a completely transparent background (NO floor, NO shadow, NO text). Compact stocky Metal Slug style Evil Capybara Rebel Soldier riding a wooden skateboard to the LEFT, wearing an olive helmet or red Santa hat and black sunglasses, aiming a chunky mini-bazooka to the LEFT.`,
  },
  {
    name: "capy_plane.png",
    aspect: "4:3",
    transparent: true,
    refs: ["mslug"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D side-view enemy aircraft sprite on a completely transparent background (NO sky, NO clouds, NO text). Chunky riveted 1996 Metal Slug style olive-green and red military biplane flying to the LEFT, with a comical Evil Capybara pilot wearing aviator goggles and a scarf peeking out of the open cockpit.`,
  },
  {
    name: "capy_heli.png",
    aspect: "4:3",
    transparent: true,
    refs: ["mslug"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D side-view enemy helicopter sprite on a completely transparent background (NO sky, NO clouds, NO text). Chunky riveted 1996 Metal Slug style olive-green military attack helicopter facing LEFT with stubby nose cannon, side rocket pod, spinning top rotor blades, and a grinning Evil Capybara pilot in aviator goggles visible in the glass canopy.`,
  },

  // === BOSSES TRANSPARENT SPRITES (FACING LEFT) ===
  {
    name: "boss1_boat.png",
    aspect: "4:3",
    transparent: true,
    refs: ["mslug", "araSheet"],
    prompt: `${STYLE_CORE} SINGLE isolated massive 2D Metal Slug boss vehicle sprite on a completely transparent background (NO water, NO sky, NO text). Heavily-riveted weathered armored Venezuelan wooden/steel fishing boat (peñero) retrofitted as a Metal Slug pirate warship facing LEFT, draped in glowing colorful Christmas lights, equipped with a huge chunky bow naval cannon, wheelhouse, and an Evil Pirate Capybara Captain wearing a tricorn hat and eyepatch standing on top waving a cutlass.`,
  },
  {
    name: "boss2_mech.png",
    aspect: "4:3",
    transparent: true,
    refs: ["mslug", "araSheet"],
    prompt: `${STYLE_CORE} SINGLE isolated massive 2D Metal Slug boss tank sprite on a completely transparent background (NO road, NO explosions, NO text). "MECH-CHIGÜIRE": a colossal heavily-riveted rusty olive-green and red Metal Slug style armored tank sculpted like a menacing giant mechanical capybara head on heavy steel tank treads, with huge main turret cannon, dual side blasters, smoky exhaust pipes, and stolen colorful Christmas lights tangled around its armor, facing LEFT.`,
  },
  {
    name: "boss3_blimp.png",
    aspect: "4:3",
    transparent: true,
    refs: ["mslug", "araSheet"],
    prompt: `${STYLE_CORE} SINGLE isolated massive 2D Metal Slug final boss aircraft sprite on a completely transparent background (NO sky, NO clouds, NO explosions, NO text). Colossal heavily-riveted steampunk-military Metal Slug armored war Zeppelin / helicopter fortress facing LEFT, painted weathered olive-steel with red holiday stripes, top helicopter rotor, multiple heavy turret cannons, a giant stolen Santa gift sack strapped underneath, and the Evil Capybara King wearing a gold crown visible inside the armored glass cockpit.`,
  },

  // === POW ELF & COLLECTIBLES/PROPS (TRANSPARENT) ===
  {
    name: "elf_tied.png",
    aspect: "1:1",
    transparent: true,
    refs: ["mslug"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D game sprite on a completely transparent background (NO floor, NO shadow, NO text). Cute compact Metal Slug POW-style Santa Elf prisoner in green holiday tunic and pointy red-and-green hat, sitting tied up with thick ropes waiting to be rescued.`,
  },
  {
    name: "elf_free.png",
    aspect: "1:1",
    transparent: true,
    refs: ["mslug"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D game sprite on a completely transparent background (NO floor, NO shadow, NO text). Cute compact Metal Slug POW-style Santa Elf in green holiday tunic and pointy hat standing happily, saluting / cheering with gratitude after being rescued.`,
  },
  {
    name: "item_hallaca.png",
    aspect: "1:1",
    transparent: true,
    refs: ["mslug"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D arcade food pickup item icon on a completely transparent background (NO shadow, NO text). Traditional Venezuelan Christmas Hallaca: rectangular parcel wrapped in glossy green plantain/banana leaves neatly tied with white twine string, rendered in chunky high-contrast Metal Slug food item pixel art.`,
  },
  {
    name: "item_pandejamon.png",
    aspect: "1:1",
    transparent: true,
    refs: ["mslug"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D arcade food pickup item icon on a completely transparent background (NO shadow, NO text). Traditional Venezuelan Christmas Pan de Jamón: golden-brown glazed holiday bread loaf with a visible cut spiral end showing ham, raisins, and green olives, rendered in chunky high-contrast Metal Slug food item pixel art.`,
  },
  {
    name: "prop_crate.png",
    aspect: "1:1",
    transparent: true,
    refs: ["mslug"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D game prop sprite on a completely transparent background (NO floor, NO shadow, NO text). Classic weathered Metal Slug wooden military supply crate tied with a bright red Christmas ribbon bow on top.`,
  },
  {
    name: "prop_sandbag.png",
    aspect: "4:3",
    transparent: true,
    refs: ["mslug"],
    prompt: `${STYLE_CORE} SINGLE isolated 2D game prop sprite on a completely transparent background (NO floor, NO shadow, NO text). Classic Metal Slug stacked military burlap sandbags barricade pile, gritty warm khaki pixel shading.`,
  },
];

function getRefImages(refNames) {
  const map = {
    araPhoto: refAraPhoto,
    mslug: refMslug,
    araSheet: refAraSheet,
  };
  return refNames.map((k) => ({
    type: "image",
    mime_type: "image/jpeg",
    data: map[k],
  }));
}

async function generateOne(spec) {
  const outPath = path.join(RAW_DIR, spec.name);
  if (existsSync(outPath)) {
    console.log(`[SKIP] ${spec.name} already exists`);
    return true;
  }

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const input = [...getRefImages(spec.refs), { type: "text", text: spec.prompt }];
      const response_format = {
        type: "image",
        aspect_ratio: spec.aspect,
        image_size: "1K",
        mime_type: "image/png",
      };
      if (spec.transparent) {
        response_format.background = "transparent";
      }

      const body = {
        model: "gemini-nano-banana-3",
        input,
        response_modalities: ["text", "image"],
        generation_config: { thinking_level: "medium" },
        response_format,
      };

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(API_KEY)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );

      if (!res.ok) {
        const err = await res.text();
        console.warn(`[WARN] ${spec.name} attempt ${attempt} HTTP ${res.status}: ${err.slice(0, 220)}`);
        await new Promise((r) => setTimeout(r, 2000 * attempt));
        continue;
      }

      const data = await res.json();
      let imgB64 = null;
      for (const step of data.steps ?? []) {
        if (step.type === "model_output") {
          for (const item of step.content ?? []) {
            if (item.type === "image" && item.data) {
              imgB64 = item.data;
            }
          }
        }
      }

      if (!imgB64) {
        console.warn(`[WARN] ${spec.name} attempt ${attempt} returned no image`);
        continue;
      }

      writeFileSync(outPath, Buffer.from(imgB64, "base64"));
      console.log(`[OK] ${spec.name}`);
      return true;
    } catch (e) {
      console.warn(`[WARN] ${spec.name} attempt ${attempt} error: ${e.message}`);
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
  console.error(`[FAIL] ${spec.name}`);
  return false;
}

// Run with concurrency 6
const CONCURRENCY = 6;
let idx = 0;
let okCount = 0;

async function worker() {
  while (idx < ASSETS.length) {
    const spec = ASSETS[idx++];
    const ok = await generateOne(spec);
    if (ok) okCount++;
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
console.log(`\nDone! Generated ${okCount}/${ASSETS.length} assets.`);
if (okCount < ASSETS.length) process.exit(1);
