// Hands the game in: copies game/ and screenshots/ to the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json
// with the kit's buildDossier, held to this bounty's caps.
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outputDir, { recursive: true });
for (const name of ["game", "screenshots"]) {
  rmSync(join(outputDir, name), { recursive: true, force: true });
  cpSync(join(root, name), join(outputDir, name), { recursive: true });
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log(`STARFALL CARTOGRAPHER: game, screenshots and dossier.json (${dossier.length} bytes) written to ${outputDir}`);
