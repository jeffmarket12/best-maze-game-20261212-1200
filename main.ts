import { cpSync, mkdirSync, rmSync, existsSync, writeFileSync, readdirSync, chmodSync } from 'fs';
import { join } from 'path';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const repoRoot = import.meta.dirname;

console.log(`Building dossier and packaging game to ${outDir}...`);

// FIX 1: Remove contents instead of the root directory
if (existsSync(outDir)) {
  for (const entry of readdirSync(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }
} else {
  mkdirSync(outDir, { recursive: true });
}

// Copy game and screenshots
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}
if (existsSync(join(repoRoot, 'shots.json'))) {
  cpSync(join(repoRoot, 'shots.json'), join(outDir, 'shots.json'));
}

// FIX: Set permissions on output files
function setRecursivePermissions(dir: string) {
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      chmodSync(fullPath, 0o755);
      setRecursivePermissions(fullPath);
    } else {
      chmodSync(fullPath, 0o644);
    }
  }
}
import { statSync } from 'fs';
setRecursivePermissions(outDir);

// Build dossier
try {
  const dossierContent = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000
  });
  
  writeFileSync(join(outDir, 'dossier.json'), dossierContent);
  chmodSync(join(outDir, 'dossier.json'), 0o644);
  console.log('Dossier built successfully.');
} catch (err: any) {
  console.error('DossierError:', err.message);
  process.exit(1);
}
