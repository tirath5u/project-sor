import { execFileSync } from "node:child_process";
import { HOST_GENERATED_FILE } from "./source-fingerprint.mjs";

const SHA_PATTERN = /^[0-9a-f]{40}$/i;

const WATCHED = [
  "src", "public", "package.json", "bun.lock", "vite.config.ts", "scripts",
  ":(exclude)src/routeTree.gen.ts",
];

/**
 * Explains a fingerprint that differs from the reviewed commit: the commit the
 * build started from and the public repository paths that were changed after it.
 * Paths only, never contents.
 */
export function buildSourceChanges() {
  const git = (...args) =>
    execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  try {
    const base = git("rev-parse", "--verify", "HEAD").trim();
    if (!SHA_PATTERN.test(base)) return { baseCommit: null, changedFiles: [] };
    const tracked = git("diff", "--name-only", "-z", "HEAD", "--", ...WATCHED);
    const added = git("ls-files", "--others", "--exclude-standard", "-z", "--", ...WATCHED);
    const files = [...new Set((tracked + added).split("\0").filter(Boolean))].sort();
    return { baseCommit: base.toLowerCase(), changedFiles: files.slice(0, 50) };
  } catch {
    return { baseCommit: null, changedFiles: [] };
  }
}

export function buildSourceCommit({ env = process.env, gitHead, gitDirty } = {}) {
  let checkoutHead = gitHead;
  let dirty = gitDirty;
  if (checkoutHead === undefined) {
    try {
      checkoutHead = execFileSync("git", ["rev-parse", "--verify", "HEAD"], {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      }).trim();
      const status = execFileSync("git", [
        "status", "--porcelain=v1", "-z", "--untracked-files=all", "--",
        ...WATCHED, `:(exclude)${HOST_GENERATED_FILE}`,
      ], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
      dirty = status.length > 0;
      if (dirty) {
        // Log only porcelain status and paths, never file contents or environment values.
        console.warn(`[sor-build] uncommitted_source: ${JSON.stringify(status.split("\0").filter(Boolean))}`);
      }
    } catch {
      checkoutHead = null;
    }
  }

  if (dirty) return { commit: null, status: "uncommitted_source" };

  if (typeof checkoutHead === "string" && SHA_PATTERN.test(checkoutHead)) {
    return { commit: checkoutHead.toLowerCase(), status: "build_git_checkout" };
  }

  for (const name of ["GITHUB_SHA", "CF_PAGES_COMMIT_SHA"]) {
    const value = env[name];
    if (typeof value === "string" && SHA_PATTERN.test(value)) {
      return { commit: value.toLowerCase(), status: "build_environment" };
    }
  }

  return { commit: null, status: "not_available_in_lovable_build" };
}
