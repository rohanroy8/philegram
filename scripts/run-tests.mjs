import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const testsDir = join(root, "tests");
const entries = readdirSync(testsDir)
  .filter((name) => name.endsWith(".test.ts"))
  .sort()
  .map((name) => join(testsDir, name));

if (entries.length === 0) {
  console.error("No test files found in tests/");
  process.exit(1);
}

const outDir = mkdtempSync(join(tmpdir(), "philegram-tests-"));
const rolldownBin = join(root, "node_modules", ".bin", process.platform === "win32" ? "rolldown.cmd" : "rolldown");

try {
  execFileSync(rolldownBin, [...entries, "--dir", outDir, "--format", "esm", "--platform", "node"], {
    cwd: root,
    stdio: "inherit",
  });
  const built = readdirSync(outDir)
    .filter((name) => name.endsWith(".test.js"))
    .sort()
    .map((name) => join(outDir, name));
  execFileSync(process.execPath, ["--test", ...built], {
    cwd: root,
    stdio: "inherit",
  });
} finally {
  rmSync(outDir, { recursive: true, force: true });
}
