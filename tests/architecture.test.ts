/**
 * 構造テスト — レイヤー依存方向の機械的強制
 *
 * レイヤー順序（上→下のみ依存可）:
 *   Types(0) → Config(1) → Repo(2) → Service(3) → Runtime/Actions(4) → UI/App(5)
 *
 * 違反例: types/ が repo/ を import する → NG
 */
import { describe, it, expect } from "vitest";
import * as fs from "fs";
import * as path from "path";

const SRC_DIR = path.resolve(__dirname, "../src");

/** レイヤー定義（数値が小さいほど下位） */
const LAYERS: Record<string, number> = {
  types: 0,
  config: 1,
  repo: 2,
  service: 3,
  actions: 4,
  hooks: 5,
  components: 5,
  app: 5,
};

/** lib/ は横断的関心事のためレイヤーチェック対象外 */
const CROSS_CUTTING = ["lib"];

/**
 * 指定ディレクトリ内の全 .ts/.tsx ファイルを再帰取得
 */
function getFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...getFiles(fullPath));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }
  return files;
}

/**
 * ファイルが属するレイヤーを判定
 */
function getLayer(filePath: string): { name: string; level: number } | null {
  const rel = path.relative(SRC_DIR, filePath);
  const topDir = rel.split(path.sep)[0];
  if (CROSS_CUTTING.includes(topDir)) return null;
  if (topDir in LAYERS) return { name: topDir, level: LAYERS[topDir] };
  return null;
}

/**
 * ファイル内の @/ import からターゲットレイヤーを抽出
 */
function getImportedLayers(
  filePath: string
): { target: string; level: number; line: string }[] {
  const content = fs.readFileSync(filePath, "utf-8");
  const importRegex = /from\s+["']@\/([^"']+)["']/g;
  const results: { target: string; level: number; line: string }[] = [];

  let match;
  while ((match = importRegex.exec(content)) !== null) {
    const importPath = match[1];
    const topDir = importPath.split("/")[0];
    if (CROSS_CUTTING.includes(topDir)) continue;
    if (topDir in LAYERS) {
      results.push({
        target: topDir,
        level: LAYERS[topDir],
        line: match[0],
      });
    }
  }
  return results;
}

describe("アーキテクチャ: レイヤー依存方向", () => {
  const layerDirs = Object.keys(LAYERS);

  for (const layerName of layerDirs) {
    const layerDir = path.join(SRC_DIR, layerName);
    const files = getFiles(layerDir);

    for (const file of files) {
      const source = getLayer(file);
      if (!source) continue;
      const imports = getImportedLayers(file);

      for (const imp of imports) {
        it(`${path.relative(SRC_DIR, file)}: ${source.name}(${source.level}) → ${imp.target}(${imp.level}) は上→下方向`, () => {
          expect(
            imp.level,
            `レイヤー違反: ${source.name} (レベル${source.level}) が ${imp.target} (レベル${imp.level}) をimport\n` +
              `  ファイル: ${path.relative(SRC_DIR, file)}\n` +
              `  ${imp.line}\n` +
              `  下位レイヤーから上位レイヤーへのimportは禁止です`
          ).toBeLessThanOrEqual(source.level);
        });
      }
    }
  }
});
