// Everything CI checks, on this machine: pnpm check
// The update test starts from origin/develop (what is deployed), or from HEAD^ if nothing differs from it.
import { execFileSync, execSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const run = (command, cwd) => {
  console.log(`\n> ${command}`);
  execSync(command, { cwd, stdio: "inherit" });
};

git("fetch", "--quiet", "origin", "develop");
// Through a git alias, so that Git's own sh runs the script, also on Windows
run('git -c "alias.check-commits=!sh tools/check_commits.sh" check-commits origin/develop..HEAD');
run("pnpm test");
run("pnpm build");
run("node tests/splash.mjs");
run("node tests/a11y.mjs");
run("node tests/e2e.mjs");
run("node tests/walk.mjs");

const unchanged =
  git("status", "--porcelain") === "" && git("rev-parse", "HEAD") === git("rev-parse", "origin/develop");
// The long form of the path: Windows may hand out TEMP as a short 8.3 name
const previous = mkdtempSync(join(realpathSync.native(tmpdir()), "mighty-previous-"));
try {
  git("-c", "core.longpaths=true", "worktree", "add", "--detach", previous, unchanged ? "HEAD^" : "origin/develop");
  // Commits from before the Windows path fix do not build here without it
  const plugin = join(previous, "src/splash/plugin.ts");
  const source = readFileSync(plugin, "utf8");
  const broken = 'new URL("splash.scss", import.meta.url).pathname';
  if (source.includes(broken)) {
    const fixed = `decodeURIComponent(${broken}).slice(process.platform === "win32" ? 1 : 0)`;
    writeFileSync(plugin, source.replace(broken, fixed));
  }
  run("pnpm install --frozen-lockfile", previous);
  run("pnpm build", previous);
  run(`node tests/update.mjs "${join(previous, "dist")}" dist`);
} finally {
  try {
    git("-c", "core.longpaths=true", "worktree", "remove", "--force", previous);
  } catch {
    rmSync(previous, { recursive: true, force: true });
    git("worktree", "prune");
  }
}
console.log("\nAll checks passed.");
