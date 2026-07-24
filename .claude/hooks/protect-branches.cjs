#!/usr/bin/env node
'use strict';

const path = require('path');
const { execSync } = require('child_process');
const { readPayload, block, allow, extractFileEdit } = require('./_util.cjs');

let PROTECTED = [];
try {
  PROTECTED = require('./protected-paths.cjs');
} catch {
  void 0;
}
const DEFAULT_BRANCHES = new Set(['main', 'master']);

const GIT = String.raw`\bgit\s+(?:-C\s+(?:'[^']*'|"[^"]*"|\S+)\s+|-c\s+\S+\s+|-p\s+|--no-pager\s+)*`;
const GIT_OP = new RegExp(GIT + String.raw`(?:commit|merge|rebase|reset)\b`);

function targetDir(cmd, baseDir) {
  let dir = baseDir;
  for (const seg of cmd.split(/&&|\|\||;|\n/)) {
    const cd = seg.match(/^[\s(]*cd\s+(?:(['"])(.*?)\1|(\S+))/);
    if (cd) dir = path.resolve(dir, cd[2] != null ? cd[2] : cd[3]);
    const gitC = seg.match(/\bgit\s+(?:-c\s+\S+\s+)*-C\s+(?:(['"])(.*?)\1|(\S+))/);
    if (gitC) dir = path.resolve(dir, gitC[2] != null ? gitC[2] : gitC[3]);
    if (GIT_OP.test(seg)) break;
  }
  return dir;
}

function currentBranch(cwd) {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

(async () => {
  const payload = await readPayload();
  const tool = payload.tool_name || '';

  if (tool === 'Bash') {
    const cmd = String((payload.tool_input && payload.tool_input.command) || '');
    const advancesBranch = new RegExp(GIT + String.raw`(?:commit|merge)\b`).test(cmd);
    const rewritesHistory =
      new RegExp(GIT + String.raw`rebase\b`).test(cmd) || new RegExp(GIT + String.raw`reset\s+--hard\b`).test(cmd);
    const branch = currentBranch(targetDir(cmd, payload.cwd || process.cwd()));
    if ((advancesBranch || rewritesHistory) && DEFAULT_BRANCHES.has(branch)) {
      return block(
        `You are on '${branch}', which must stay releasable — no commits, merges, or ` +
          `history rewrites here. Every change lands via a PR from a branch. Create one first ` +
          `(see .claude/conventions/git-hygiene.md for the naming), then work there:  ` +
          `git switch -c <branch>`
      );
    }
    return allow();
  }

  const { filePath } = extractFileEdit(payload);
  const hit = filePath && PROTECTED.find((p) => p.re.test(filePath));
  if (hit) {
    return allow(`NOTE: ${hit.message}`);
  }
  return allow();
})();
