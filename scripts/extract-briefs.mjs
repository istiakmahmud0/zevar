// Extracts per-package briefs from the implementation plan into the SDD workspace.
import { readFileSync, writeFileSync } from "node:fs";

const plan = readFileSync("docs/superpowers/plans/2026-11-07-zevar-ecommerce-build.md", "utf8");
const gc = plan.match(/## Global Constraints[\s\S]*?(?=\n## Current State)/)[0];
const cs = plan.match(/## Current State[\s\S]*?(?=\n---\n\n## File Structure)/)[0];
const packages = plan.split(/\n(?=### Package )/).filter((s) => s.startsWith("### Package "));

for (const pkgText of packages) {
  const titleLine = pkgText.match(/### Package ([A-E]) \((WP[A-Z0-9]+)\): (.+)/);
  if (!titleLine) continue;
  const [, letter, code, title] = titleLine;
  const body = pkgText.split("\n---\n")[0];
  const file = `.superpowers/sdd/2026-11-07-zevar-ecommerce-build/pkg${letter}-brief.md`;
  writeFileSync(file, `# WAVE 2 BRIEF — Package ${letter} (${code}): ${title}\n\n${gc}\n\n${cs}\n\n${body}\n`);
  console.log("written:", file);
}
