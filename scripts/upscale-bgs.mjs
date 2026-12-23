import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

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
  console.error("Missing GEMINI_API_KEY");
  process.exit(1);
}

const RAW_DIR = path.resolve("raw_assets/generated");
const UP_DIR = path.resolve("raw_assets/upscaled");
mkdirSync(UP_DIR, { recursive: true });

const BGS = [
  "bg_title.png",
  "bg_l1_playa.png",
  "bg_l2_caracas.png",
  "bg_l3_sabana.png",
  "bg_victory.png",
];

async function upscaleOne(name) {
  const outPath = path.join(UP_DIR, name);
  if (existsSync(outPath)) {
    console.log(`[SKIP] ${name}`);
    return;
  }
  const srcPath = path.join(RAW_DIR, name);
  const b64 = readFileSync(srcPath).toString("base64");

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "gemini-nano-banana-3",
          input: [{ type: "image", mime_type: "image/png", data: b64 }],
          response_modalities: ["image"],
          generation_config: { image_config: { task: "upscale" } },
          response_format: {
            type: "image",
            image_size: "2K",
            mime_type: "image/png",
          },
        }),
      }
    );

    if (!res.ok) {
      console.warn(`[WARN] upscale ${name} HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      return;
    }

    const data = await res.json();
    for (const step of data.steps ?? []) {
      if (step.type === "model_output") {
        for (const item of step.content ?? []) {
          if (item.type === "image" && item.data) {
            writeFileSync(outPath, Buffer.from(item.data, "base64"));
            console.log(`[OK 2K] ${name}`);
            return;
          }
        }
      }
    }
    console.warn(`[WARN] upscale ${name} returned no image`);
  } catch (e) {
    console.warn(`[WARN] upscale ${name}: ${e.message}`);
  }
}

await Promise.all(BGS.map(upscaleOne));
