/* Copies a finished build to the top folder, which is what GitHub Pages serves. Run with: npm run release */
import { cpSync, rmSync } from "node:fs";
rmSync("../assets", { recursive: true, force: true });
cpSync("dist/assets", "../assets", { recursive: true });
cpSync("dist/index.html", "../index.html");
